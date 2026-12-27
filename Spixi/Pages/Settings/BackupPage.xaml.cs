using IXICore;
using IXICore.Meta;
using Microsoft.Maui.ApplicationModel;   // ★ H-13 (#1245): MainThread for the native "Did you save the backup?" alert
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using Microsoft.Maui.Storage;
using Spixi;
using SPIXI.Lang;
using SPIXI.Meta;
using System;
using System.IO;
using System.IO.Compression;
using System.Text;
using System.Threading;   // ★ H-13 r1: the one pending question (CancellationTokenSource)
using System.Threading.Tasks;
using System.Web;

namespace SPIXI
{
    [XamlCompilation(XamlCompilationOptions.Compile)]
	public partial class BackupPage : SpixiContentPage
	{
		public BackupPage ()
		{
			InitializeComponent ();
            NavigationPage.SetHasNavigationBar(this, false);
            loadPage(webView, "settings_backup.html");
        }

        private void onNavigated(object sender, WebNavigatedEventArgs e)
        {
            // Deprecated due to WPF, use onLoad
        }

        private void onLoad()
        {
            // ★ S2 (loop m3): the standalone Backup page (the home nudge, the mobile takeover)
            // must open with the recorded stamp, not "not backed up yet"
            pushBackupStatus(this);
        }


        private void onNavigating(object sender, WebNavigatingEventArgs e)
        {
            string current_url = HttpUtility.UrlDecode(e.Url);
            // #797: cancel first. A throw in a branch must not leave an ixian: navigation for the WebView to load.
            e.Cancel = true;

            if (onNavigatingGlobal(current_url))
            {
                e.Cancel = true;
                return;
            }

            if (current_url.Equals("ixian:onload", StringComparison.Ordinal))
            {
                onLoad();
            }
            else if (current_url.Equals("ixian:back", StringComparison.Ordinal))
            {
                popPageAsync();
            }
            else if (current_url.Equals("ixian:error", StringComparison.Ordinal))
            {
                displaySpixiAlert(SpixiLocalization._SL("settings-backup-invalidpassword-title"), SpixiLocalization._SL("settings-backup-invalidpassword-text"), SpixiLocalization._SL("global-dialog-ok"));
            }
            else if (current_url.Equals("ixian:backupAccount", StringComparison.Ordinal))
            {
                onBackupAccount();
            }
            else if (current_url.Equals("ixian:backupWallet", StringComparison.Ordinal))
            {
                onBackupWallet();
            }
            else if (current_url.Trim().StartsWith("file:", StringComparison.OrdinalIgnoreCase))
            {
                // allow normal navigation only for local files
                e.Cancel = false;
                return;
            }
            e.Cancel = true;

        }

        private async void onBackupWallet()
        {
            await backupWallet();
            pushBackupStatus(this);   // ★ S2: the standalone page's own row
        }

        private async void onBackupAccount()
        {
            if (!await backupAccount())
            {
                alertBackupRefused(this);   // ★ S16 #46 r1 (R2 MAJOR-1)
            }
            pushBackupStatus(this);   // ★ S2
        }

        /** ★ S16 #46 r1 (R2 MAJOR-1): the shells morph "Backed up" optimistically (no completion push exists, and none is
         *  added) — a REFUSED backup (no stored password that opens the wallet) says so natively. Both callers
         *  (onBackupAccount here, SettingsPage's ixian:backupAccount) call this on a false return. The status line stays
         *  honest by itself: nothing is recorded, so setLastBackup re-pushes the old stamp. */
        public static void alertBackupRefused(SpixiContentPage page)
        {
            _ = page.displaySpixiAlert(SpixiLocalization._SL("settings-backup-refused-title") ?? "Backup not made",
                backupThrew ? SpixiLocalization._SL("settings-backup-failed-text") ?? BackupFailedText
                    : SpixiLocalization._SL("settings-backup-refused-text") ?? "Spixi could not read your saved password, so no backup was made. Restart Spixi, enter your password if asked, then back up again.",
                SpixiLocalization._SL("global-dialog-ok") ?? "OK");
        }

        /* The last account backup ended with an exception, not with the refused password: another text, the same alert. */
        private static bool backupThrew = false;
        private const string BackupFailedText = "Something went wrong, so no backup was made. Check the free space on this device, then try again.";
        private const string NotSavedText = "The backup was not saved. A backup file from this try can be empty or incomplete, so do not use it. Check the free space, then back up again.";

        /* #243: the two backup operations are SELF-CONTAINED (no page state; C#
         * names every path, the WebView only sends the bare trigger verb) — static
         * so SettingsPage can forward ixian:backupAccount/backupWallet and render
         * the backup screen as a SUBLEVEL inside the Account pane (be-cutover S15).
         * Bodies unchanged from the instance handlers they replace. */

        /* ★ S2 (Session AD): the LAST-BACKUP stamp is C#-OWNED: the shells keep nothing. It is the moment a backup was seen
         * whole on its place, or the user's own yes (BackupSaveRules.after); a cancel, a failure or a throw records
         * nothing. It carries the address of the account that was open at the tap, so no other account shows it.
         * The stamp reaches the shells as ONE push, `setLastBackup(<unix seconds>)`, while the
         * home nudge reads the preference directly (HomePage.displayBackupReminder). */
        private const string LAST_BACKUP_PREF = "lastBackupTimestamp";

        public static long lastBackupTimestamp()
        {
            try
            {
                string stored = Preferences.Default.Get(LAST_BACKUP_PREF, "0"), account = openAccount();
                long date = BackupSaveRules.dateOf(stored, account);
                if (date > 0 && account != "" && !stored.Contains(' '))
                {
                    Preferences.Default.Set(LAST_BACKUP_PREF, BackupSaveRules.stamp(date, account));   // a date of an older version belongs to the account that is open
                }
                return date;
            }
            catch (Exception)
            {
                return 0;
            }
        }

        /** "" = no wallet is open. */
        internal static string openAccount()
        {
            return IxianHandler.getWalletList().Count > 0 ? IxianHandler.getWalletStorage().getPrimaryAddress().ToString() : "";
        }

        /** An account that takes the place of another one starts with no date. Never throws. */
        public static void forgetDate()
        {
            try { Preferences.Default.Remove(LAST_BACKUP_PREF); } catch (Exception ex) { Logging.warn("forgetDate failed: " + ex.GetType().Name); }
        }

        private static void recordBackup(string account)
        {
            try
            {
                if (account != openAccount())
                {
                    Logging.info("backup: another account is open now - no stamp");
                    return;
                }
                Preferences.Default.Set(LAST_BACKUP_PREF, BackupSaveRules.stamp(Clock.getTimestamp(), account));
            }
            catch (Exception ex)
            {
                Logging.warn("recordBackup failed: " + ex.GetType().Name);
            }
        }

        /* ★ H-13 (#1245, Damir): a CANCELLED share used to count as a backup. Now the outcome decides where a platform
         * reports one, and a NATIVE alert asks where it does not:
         *   · Windows — FileSaver's own result · Android, Save — the picker's answer and the app's own copy: saved =
         *     stamp (no question), cancelled = nothing, failed = an alert and no stamp;
         *   · Android, Share — the chooser that follows reports nothing: ask;
         *   · iOS — share() returns while the sheet is still open: wait for it to close, then ask;
         *   · Mac — the save panel's cancel = nothing, a failure = the alert, anything else: ask.
         * "Yes" stamps, "No" (or a failed alert) does not. No verb, no WebView text: the strings are C#'s own
         * (Resources/Raw/lang, with ?? fallbacks). The root page hosts it (the displaySpixiAlert rule), main thread.
         * ★ #46 r1 (R1-B): ONE pending question at a time — a new backup cancels the previous wait / question, and
         * BackupPage leaving the screen cancels it (cancelPendingAsk); a cancelled question asks nothing and stamps
         * nothing. */
        private static readonly object askGate = new object();
        private static CancellationTokenSource? askCts;

        /// <summary>★ H-13 r1: drops the pending "Did you save the backup?" wait / question (no stamp).</summary>
        public static void cancelPendingAsk()
        {
            lock (askGate)
            {
                askCts?.Cancel();
                askCts = null;
            }
        }

        /** `outcome` = the word of SFileOperations.shareBackup; `account` = whose backup it is. Android calls it too when the app was
         *  ended while the picker was open (MainActivity). */
        internal static async Task recordBackupIfSaved(string outcome, string account)
        {
            switch (BackupSaveRules.after(outcome))
            {
                case BackupSaveRules.Then.Stamp:
                    recordBackup(account);   // the app saw the file written — that IS the confirmation
                    return;
                case BackupSaveRules.Then.Nothing:
                    Logging.info("backup: the share was cancelled - no stamp");
                    return;
                case BackupSaveRules.Then.AlertAndForget:
                    forgetDate();
                    goto case BackupSaveRules.Then.Alert;
                case BackupSaveRules.Then.Alert:
                    Logging.warn("backup: the file was not saved - no stamp");
                    alertBackupFailed("settings-backup-notsaved-text", NotSavedText);
                    return;
            }
            CancellationTokenSource mine = new CancellationTokenSource();
            lock (askGate)
            {
                askCts?.Cancel();
                askCts = mine;
            }
            CancellationToken ct = mine.Token;
            bool saved = false;
            try
            {
                string title = SpixiLocalization._SL("settings-backup-saved-title") ?? "Did you save the backup?";
                string text = SpixiLocalization._SL("settings-backup-saved-text") ?? "Choose Yes only if the backup file is now saved or sent somewhere safe.";
                string yes = SpixiLocalization._SL("settings-backup-saved-yes") ?? "Yes";
                string no = SpixiLocalization._SL("settings-backup-saved-no") ?? "No";
#if IOS || MACCATALYST
                await waitForAppleShareSheet(ct);
#endif
                ct.ThrowIfCancellationRequested();
                saved = await MainThread.InvokeOnMainThreadAsync(async () =>
                {
                    Page? host = Application.Current?.MainPage;
                    if (host == null || ct.IsCancellationRequested)
                    {
                        return false;
                    }
                    return await host.DisplayAlert(title, text, yes, no);
                });
            }
            catch (OperationCanceledException)
            {
                Logging.info("backup: the saved question was dropped - no stamp");
                saved = false;
            }
            catch (Exception ex)
            {
                Logging.warn("backup: the saved question failed (" + ex.GetType().Name + ")");
            }
            finally
            {
                lock (askGate)
                {
                    if (ReferenceEquals(askCts, mine))
                    {
                        askCts = null;
                    }
                }
                mine.Dispose();
            }
            if (saved)
            {
                recordBackup(account);
            }
            else
            {
                Logging.info("backup: not confirmed as saved - no stamp");
            }
        }

#if IOS || MACCATALYST
        /* ★ H-13: on iOS / Mac `SFileOperations.share` returns as soon as it PRESENTS the activity sheet (it does not
         * await its dismissal), so the question would open on top of the sheet before the user acted. Wait until no
         * UIActivityViewController is presented any more: polled on the main thread every 300 ms, bounded at 15 min
         * (after that the question is asked anyway). The better fix is a completion-awaiting share (reported). */
        private static async Task waitForAppleShareSheet(CancellationToken ct)
        {
            await Task.Delay(500, ct);   // the sheet's present animation was not awaited by share()
            for (int i = 0; i < 3000; i++)
            {
                bool open = await MainThread.InvokeOnMainThreadAsync(() => appleShareSheetOpen());
                if (!open)
                {
                    return;
                }
                await Task.Delay(300, ct);   // ★ H-13 r1: a newer backup / the page leaving cancels the wait
            }
        }

        private static bool appleShareSheetOpen()
        {
            try
            {
                foreach (UIKit.UIScene scene in UIKit.UIApplication.SharedApplication.ConnectedScenes)
                {
                    if (scene is not UIKit.UIWindowScene windowScene)
                    {
                        continue;
                    }
                    foreach (UIKit.UIWindow window in windowScene.Windows)
                    {
                        UIKit.UIViewController? vc = window.RootViewController;
                        while (vc != null)
                        {
                            if (vc is UIKit.UIActivityViewController)
                            {
                                return true;
                            }
                            vc = vc.PresentedViewController;
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                Logging.warn("backup: the share sheet check failed (" + ex.GetType().Name + ")");
            }
            return false;
        }
#endif

        /// <summary>The push every backup surface renders its status from ("" = never).</summary>
        public static void pushBackupStatus(SpixiContentPage page)
        {
            // fenced HERE, once: two of its callers are `async void` handlers (onBackupWallet /
            // onBackupAccount), where a throw is an unobserved crash, not a caught exception
            try
            {
                long ts = lastBackupTimestamp();
                Utils.sendUiCommand(page, "setLastBackup", ts > 0 ? ts.ToString() : "");
            }
            catch (Exception e)
            {
                Logging.warn("pushBackupStatus: " + e.GetType().Name);
            }
        }

        public static async Task backupWallet()
        {
            try
            {
                // TODO add file header
                string docpath = Config.spixiUserFolder;
                string filepath = Path.Combine(docpath, Config.walletFile);
                string account = openAccount();
                string outcome = await SFileOperations.shareBackup(filepath, "Backup Spixi Wallet");
                await recordBackupIfSaved(outcome, account);   // ★ H-13: AFTER the sheet returned; the outcome or the user's "Yes"
            }
            catch (Exception ex)
            {
                Logging.error("Exception backing up wallet: " + ex.ToString());
                alertBackupFailed("settings-backup-failed-text", BackupFailedText);
            }
        }

        /** The shell says "Backed up" at the tap, and the save has no page and no result there: the root page says the truth, when there is one, the
         *  app is not locked (the answer of the picker can have started it again) and no native confirm stands. */
        private static void alertBackupFailed(string key, string english)
        {
            MainThread.BeginInvokeOnMainThread(async () =>
            {
                try
                {
                    while (Application.Current?.MainPage == null || (Application.Current as App)?.isAppLockActive == true || SConfirm.isOpen) await Task.Delay(500);
                    await Application.Current.MainPage.DisplayAlert(SpixiLocalization._SL("settings-backup-refused-title") ?? "Backup not made", SpixiLocalization._SL(key) ?? english, SpixiLocalization._SL("global-dialog-ok") ?? "OK");
                }
                catch (Exception e)
                {
                    Logging.warn("backup: the alert failed (" + e.GetType().Name + ")");
                }
            });
        }

        /** false = no backup: REFUSED (no stored password that opens the wallet — nothing written) or an exception; the
         *  caller alerts. true = it went ahead, also when the user closed the share sheet (each platform reports that as a value, not
         *  as an exception; recordBackupIfSaved reads it). */
        public static async Task<bool> backupAccount()
        {
            try
            {
                backupThrew = false;
                /* ★ S16 L8 (#1312, P03): the archive is encrypted with the STORED password — read it FIRST (off the UI
                 * thread; the store bounds its own wait) and refuse unless it opens this wallet. Legacy read the plaintext
                 * preference with a "" default and encrypted with whatever came back: a missing or stale value made a
                 * backup nobody can open. Refusing before the zip is built also leaves no unencrypted archive behind. */
                string? password = await Task.Run(() => WalletPassStore.read());
                if (string.IsNullOrEmpty(password) || !IxianHandler.getWalletStorage().isValidPassword(password))
                {
                    Logging.error("Backup refused: no stored password that opens the wallet.");
                    return false;
                }

                // TODO add file header
                string backup_file_name = Path.Combine(Config.spixiUserFolder, "spixi.account.backup.ixi");
                if (File.Exists(backup_file_name))
                {
                    File.Delete(backup_file_name);
                }

                using (ZipArchive archive = ZipFile.Open(backup_file_name, ZipArchiveMode.Create))
                {
                    string root_path = Path.Combine(Config.spixiUserFolder, "Acc");
                    var directories = Directory.Exists(root_path) ? Directory.GetDirectories(root_path) : Array.Empty<string>();   // no folder = no contacts yet
                    foreach (var dir in directories)
                    {
                        var files = Directory.EnumerateFiles(dir);
                        foreach (var file in files)
                        {
                            /* ★ #565 (Damir, A2 walk 2026-08-25): FORWARD slashes in zip entry names.
                               Path.Combine used the PLATFORM separator, so a backup made on Windows
                               carried entries named "Acc\\xxx\\file" — and extracting that on
                               Android/iOS creates FILES with backslashes in their names instead of
                               the Acc directory tree. The restore then found no Acc folder and
                               silently degraded to a wallet-only restore (no contacts). The zip
                               spec (APPNOTE 4.4.17) mandates "/" — write it explicitly. */
                            archive.CreateEntryFromFile(file, "Acc/" + file.Substring(file.IndexOf(root_path) + root_path.Length + 1).Replace('\\', '/'));
                        }
                    }
                    if (File.Exists(Path.Combine(Config.spixiUserFolder, "account.ixi")))
                    {
                        archive.CreateEntryFromFile(Path.Combine(Config.spixiUserFolder, "account.ixi"), "account.ixi");
                    }
                    /* ★ S15 (#1297, Damir 2026-10-10): the REAL own avatar. The legacy line packed <user>/avatar.jpg (the root),
                     * a path only a restore ever wrote and nothing ever read — so a backup carried a stale avatar or none.
                     * The app's own avatar is Core's getOwnAvatarPath(false) (= html/Avatars/avatar.jpg).
                     * ★ S15 #46 r1 (MINOR-1): under a NEW entry name, RestoreMoves.OwnAvatarEntry ("own_avatar.jpg"), the only
                     * entry the restore puts back there. A legacy backup's "avatar.jpg" entry is the stale root file (a removed
                     * avatar, another account's) — the restore ignores it, as before S15, so it is never served to peers. */
                    string ownAvatar = IxianHandler.localStorage.getOwnAvatarPath(false);
                    if (File.Exists(ownAvatar))
                    {
                        archive.CreateEntryFromFile(ownAvatar, RestoreMoves.OwnAvatarEntry);
                    }
                    archive.CreateEntryFromFile(Path.Combine(Config.spixiUserFolder, Config.walletFile), "wallet.ixi");
                }

                byte[] backup_file_bytes = File.ReadAllBytes(backup_file_name);
                byte[] header = UTF8Encoding.UTF8.GetBytes("SPIXIACCB1");
                byte[] bytes_to_encrypt = new byte[header.Length + backup_file_bytes.Length];
                Array.Copy(header, bytes_to_encrypt, header.Length);
                Array.Copy(backup_file_bytes, 0, bytes_to_encrypt, header.Length, backup_file_bytes.Length);

                byte[] encrypted_backup = CryptoManager.lib.encryptWithPassword(bytes_to_encrypt, password, true);
                File.Delete(backup_file_name);
                File.WriteAllBytes(backup_file_name, encrypted_backup);
                string account = openAccount();
                string outcome = await SFileOperations.shareBackup(backup_file_name, "Share Spixi Account Backup File");
                await recordBackupIfSaved(outcome, account);   // ★ H-13: AFTER the sheet returned; the outcome or the user's "Yes"
            }
            catch (Exception ex)
            {
                Logging.error("Exception backing up account: " + ex.ToString());
                backupThrew = true;
                return false;
            }
            return true;
        }

        // ★ H-13 r1 (R1-B): the question belongs to this screen — leaving it drops a pending wait / question.
        protected override void OnDisappearing()
        {
            cancelPendingAsk();
            base.OnDisappearing();
        }

        protected override bool OnBackButtonPressed()
        {
            popPageAsync();

            return true;
        }
    }
}