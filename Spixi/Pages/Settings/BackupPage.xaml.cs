using IXICore;
using IXICore.Meta;
using Microsoft.Maui.ApplicationModel;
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
using System.Threading;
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
            pushBackupStatus(this);
        }


        private void onNavigating(object sender, WebNavigatingEventArgs e)
        {
            string current_url = HttpUtility.UrlDecode(e.Url);
            // Cancel first: a throw in a branch must not leave an ixian: navigation for the WebView to load.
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
            pushBackupStatus(this);
        }

        private async void onBackupAccount()
        {
            BackupResult result = await backupAccount();
            if (result != BackupResult.Made)
            {
                alertBackupNotMade(this, result);
            }
            pushBackupStatus(this);
        }

        /** What became of an account backup. Made: the archive was built and given to the save or share step; that step
         *  tells its own end (recordBackupIfSaved), so Made does not say that a file was saved. Refused: no stored password
         *  opens the wallet, and nothing was written. Failed: an exception. */
        public enum BackupResult { Made, Refused, Failed }

        /** The page gets one thing at the end of a backup, the stored date (setLastBackup): the same date as before
         *  says "no new backup", not why. So a backup that was not made is told by a native alert, with the text for its
         *  word. Both callers (onBackupAccount here, SettingsPage's ixian:backupAccount) call this for Refused and Failed. */
        public static void alertBackupNotMade(SpixiContentPage page, BackupResult result)
        {
            _ = page.displaySpixiAlert(SpixiLocalization._SL("settings-backup-refused-title") ?? "Backup not made",
                result == BackupResult.Failed ? SpixiLocalization._SL("settings-backup-failed-text") ?? BackupFailedText
                    : SpixiLocalization._SL("settings-backup-refused-text") ?? "Spixi could not read your saved password, so no backup was made. Restart Spixi, enter your password if asked, then back up again.",
                SpixiLocalization._SL("global-dialog-ok") ?? "OK");
        }

        private const string BackupFailedText = "Something went wrong, so no backup was made. Check the free space on this device, then try again.";
        private const int AlertWaitMs = 15 * 60 * 1000;   // how long alertBackupFailed waits for a moment in which it can show its alert
        private const string NotSavedText = "The backup was not saved. A backup file from this try can be empty or incomplete, so do not use it. Check the free space, then back up again.";

        /* The two backups use no page state: C# names every path, and the page sends only the bare verb. They are static
         * so that SettingsPage can run them for the backup screen inside its Account pane. */

        /* The date of the last backup is kept by C#; the pages keep nothing. It is the moment a backup was seen whole on
         * its place, or the user's own yes (BackupSaveRules.after). A cancel, a failure or a throw records nothing; a
         * failed save after which the older file is gone, or can be gone, also REMOVES the date (BackupSaveRules.Lost →
         * forgetDate). The date carries the address of the account that was open when the save began (Android, when the
         * app was ended behind the picker: the account that is open when the picker answers), and only that account
         * shows it. A date with no address (of an older version, or of a save that ended while no wallet was open) goes
         * to the account that reads it first. The pages get it as one push, `setLastBackup(<unix seconds>)`; the home
         * reminder reads the preference itself (HomePage.displayBackupReminder). */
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

        /* A cancelled share is not a backup. Where a platform reports the outcome, the outcome decides: saved = the date
         * (no question), cancelled = nothing, failed = an alert and no new date (and no date at all when the failed save
         * can have taken the older file with it). Where it does not, a native alert asks:
         *   · Windows: FileSaver's own result;
         *   · Android, Save: the picker's answer and the app's own copy;
         *   · Android, Share: the chooser that follows reports nothing: ask;
         *   · iOS: share() returns while the sheet is still open: wait for it to close, then ask;
         *   · Mac: the save panel's cancel = nothing, a failure = the alert, anything else: wait as on iOS, then ask.
         * "Yes" records the date; "No" (or a failed alert) does not. The texts of the question are C#'s own
         * (Resources/Raw/lang, with ?? fallbacks), none comes from the WebView; the root page shows it, on the main thread.
         * One pending question at a time: a new backup cancels the wait or question before it, and so does BackupPage
         * when it leaves the screen (cancelPendingAsk). A cancelled question asks nothing and records nothing. */
        private static readonly object askGate = new object();
        private static CancellationTokenSource? askCts;

        /// <summary>Drops the pending "Did you save the backup?" wait or question; no date is recorded.</summary>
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
        /* On iOS and Mac `SFileOperations.share` returns as soon as it PRESENTS the activity sheet, so the question would
         * open on top of the sheet before the user acted. Wait until no UIActivityViewController is presented: asked on
         * the main thread every 300 ms, 3000 times (15 minutes; then the question is asked anyway). The wait would not
         * be needed if SFileOperations.share returned only when the sheet is closed. */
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
                await Task.Delay(300, ct);   // a newer backup or the page leaving cancels the wait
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
                await recordBackupIfSaved(outcome, account);   // after the sheet returned: its outcome, or the user's "Yes"
            }
            catch (Exception ex)
            {
                Logging.error("Exception backing up wallet: " + ex.ToString());
                alertBackupFailed("settings-backup-failed-text", BackupFailedText);
            }
        }

        /** A save that failed is told by a native alert on the root page: the page gets only the stored date, which
         *  does not say why there is no new one. The alert waits for a moment in which there is a root page, the app is not locked (the answer of
         *  the picker can have started the app again) and no native confirm is open: it looks every 500 ms. When the
         *  waits add up to AlertWaitMs it is dropped, with one log line. A page shows the stored date (pushed at the end
         *  of the save, read at its load): the date of before, or no date when the older file can be gone. */
        private static void alertBackupFailed(string key, string english)
        {
            MainThread.BeginInvokeOnMainThread(async () =>
            {
                try
                {
                    int waited = 0;
                    while (Application.Current?.MainPage == null || (Application.Current as App)?.isAppLockActive == true || SConfirm.isOpen)
                    {
                        if (waited >= AlertWaitMs)
                        {
                            Logging.warn("backup: the alert was dropped (no page, a lock or a question for too long)");
                            return;
                        }
                        await Task.Delay(500);
                        waited += 500;
                    }
                    await Application.Current.MainPage.DisplayAlert(SpixiLocalization._SL("settings-backup-refused-title") ?? "Backup not made", SpixiLocalization._SL(key) ?? english, SpixiLocalization._SL("global-dialog-ok") ?? "OK");
                }
                catch (Exception e)
                {
                    Logging.warn("backup: the alert failed (" + e.GetType().Name + ")");
                }
            });
        }

        /** Made = the archive was built and given to the save or share step, also when the user closed the sheet or the
         *  save failed (each platform reports that as a value, not as an exception; recordBackupIfSaved reads it and tells
         *  a save that failed itself). Refused = no stored password that opens the wallet: nothing was written. Failed =
         *  an exception. The caller alerts for Refused and Failed (alertBackupNotMade). */
        public static async Task<BackupResult> backupAccount()
        {
            try
            {
                /* The archive is encrypted with the STORED password: read it first (off the UI thread; the store bounds
                 * its own wait) and refuse unless it opens this wallet. A missing or stale password would make a backup
                 * that nobody can open. Refusing before the zip is built also leaves no unencrypted archive behind. */
                string? password = await Task.Run(() => WalletPassStore.read());
                if (string.IsNullOrEmpty(password) || !IxianHandler.getWalletStorage().isValidPassword(password))
                {
                    Logging.error("Backup refused: no stored password that opens the wallet.");
                    return BackupResult.Refused;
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
                            /* Zip entry names take FORWARD slashes (the zip format, APPNOTE 4.4.17, asks for "/").
                               With the platform separator a backup made on Windows carries entries named
                               "Acc\\xxx\\file"; Android and iOS extract those as FILES with backslashes in their
                               names, so the restore finds no Acc folder and brings back the wallet with no contacts. */
                            archive.CreateEntryFromFile(file, "Acc/" + file.Substring(file.IndexOf(root_path) + root_path.Length + 1).Replace('\\', '/'));
                        }
                    }
                    if (File.Exists(Path.Combine(Config.spixiUserFolder, "account.ixi")))
                    {
                        archive.CreateEntryFromFile(Path.Combine(Config.spixiUserFolder, "account.ixi"), "account.ixi");
                    }
                    /* The own avatar is Core's getOwnAvatarPath(false) (= html/Avatars/avatar.jpg). It goes in under the entry
                     * name RestoreMoves.OwnAvatarEntry ("own_avatar.jpg"), the only entry that the restore puts back there.
                     * The "avatar.jpg" entry of an older backup is a stale file of the user folder's root (a removed avatar,
                     * or another account's): the restore ignores it, so it is never served to peers. */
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
                await recordBackupIfSaved(outcome, account);   // after the sheet returned: its outcome, or the user's "Yes"
            }
            catch (Exception ex)
            {
                Logging.error("Exception backing up account: " + ex.ToString());
                return BackupResult.Failed;
            }
            return BackupResult.Made;
        }

        // The question belongs to this screen: leaving it drops a pending wait or question.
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