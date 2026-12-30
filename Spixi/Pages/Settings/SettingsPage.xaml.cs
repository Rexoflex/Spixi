using IXICore;
using IXICore.Meta;
using IXICore.Network;
using IXICore.Streaming;
using Microsoft.Maui.ApplicationModel;   // MainThread
using Microsoft.Maui.ApplicationModel.DataTransfer;   // Share.RequestAsync
using System.Collections.Generic;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using Microsoft.Maui.Storage;
using Spixi;
using SPIXI.Interfaces;
using SPIXI.Lang;
using SPIXI.Meta;
using System;
using System.IO;
using System.Linq;   // NavigationStack.Contains is Enumerable's, and this project has no implicit usings
using System.Net;   // kept until a build shows that nothing here needs it
using System.Threading.Tasks;
using System.Web;

namespace SPIXI
{
    [XamlCompilation(XamlCompilationOptions.Compile)]
    public partial class SettingsPage : SpixiContentPage
    {
        /* What is under the status bar: 0 = the page surface, 1 = the About header, 2 = the Contributors header
         * (ixian:topsurface:). onLoad sets 0: a new document starts on the hub. */
        private int topSurfaceKind = 0;

        protected override string systemBarSurfaceColorString()
        {
            string? c = SpixiFlags.S17Bridge ? S17Rules.topSurfaceColor(topSurfaceKind, ThemeManager.getResolvedAppearanceName() == "light") : null;
            return c ?? base.systemBarSurfaceColorString();
        }

        string selectedLanguage = null;
        ThemeAppearance selectedAppearance = ThemeAppearance.automatic;

        bool lockEnabled = false;

        // paneMode: HomePage hosts this page as the Account pane of a wide window, not as a full-window page. Display
        // only. masterWidth is the width that HomePage gives for the hub column. At each onLoad a pane page sends the
        // window state (setPaneMode) and, when it is known, the width (setPaneMetrics).
        bool paneMode = false;
        double masterWidth = 0;

        // HomePage reads it before it shows a parked page again: a page built for one mode is not shown in the other.
        public bool isPaneMode { get { return paneMode; } }

        /* A page built as a pane follows the window across the breakpoint: narrow = the full-window layout, wide = the
         * pane again. paneMode stays what the page was built as. windowWide is the last state that was sent, so that a
         * reload sends the truth and a resize inside one state sends nothing. */
        bool windowWide = true;

        public void applyWindowWide(bool wide)
        {
            if (!paneMode)
            {
                return;
            }
            if (wide == windowWide)
            {
                return;
            }
            windowWide = wide;
            Utils.sendUiCommand(this, "setPaneMode", wide ? "1" : "0");
        }

        /* Opens Settings on one screen; today only "privacy". The id is a constant of C#. A loaded Settings page gets the
         * push (openScreen) at once, a new one at its load. A request older than 15 s is dropped. */
        private static string pendingScreen = "";
        private static long pendingScreenAt = 0;
        private bool shellLoaded = false;
        /* True while this page is on the screen: HomePage sets it when it presents the page (a parked one too) and clears
         * it when it closes the page. HomePage sets it only with the switches S17Moments and S20AddrHelp on; else it
         * stays false. A load alone does not count: a page can be loaded while it is hidden. SMoments reads it for the
         * "How people find you" moment (S20IRules). */
        public volatile bool shownToUser = false;

        internal static void openAt(string screen)
        {
            if (screen != "privacy") return;
            pendingScreen = screen;
            pendingScreenAt = Environment.TickCount64;
            try
            {
                HomePage? home = HomePage.InstanceOrNull();
                if (home != null) home.onSettings(home, EventArgs.Empty);
                foreach (SpixiContentPage p in SpixiContentPage.getOverlayPages())
                {
                    if (p is SettingsPage sp && sp.shellLoaded) sp.pushPendingScreen();
                }
            }
            catch (Exception e)
            {
                Logging.warn("SettingsPage: openAt failed (" + e.GetType().Name + ")");
            }
        }

        private void pushPendingScreen()
        {
            shellLoaded = true;
            if (pendingScreen.Length == 0) return;
            string s = pendingScreen;
            pendingScreen = "";
            if (Environment.TickCount64 - pendingScreenAt > 15000) return;
            Utils.sendUiCommand(this, "openScreen", s);
        }

        public SettingsPage(bool pane_mode = false, double master_width = 0)
        {
            paneMode = pane_mode;
            masterWidth = master_width;

            InitializeComponent();

            NavigationPage.SetHasNavigationBar(this, false);

            loadPage(webView, "settings.html");
        }

        private void onNavigated(object sender, WebNavigatedEventArgs e)
        {
            // Deprecated due to WPF, use onLoad
        }

        // This page draws its own bottom bar, so it needs the unread count too. The count is sent when it changed;
        // -1 = send it at the next tick (onLoad sets that: a new document has no count).
        int lastPushedUnread = -1;
        public override void updateScreen()
        {
            base.updateScreen();

            int unread = SChatPrefs.unreadTotalForBadge();   // muted chats are not counted
            if (unread != lastPushedUnread)
            {
                Utils.sendUiCommand(this, "setUnreadIndicator", unread.ToString());
                lastPushedUnread = unread;
            }
        }

#if SPIXI_DEV_COEXIST
        /// <summary>`ixian:devseed`, `ixian:devseed:heavy`, `ixian:devunseed` (developer builds only): no payload; the
        /// status that goes back is a fixed English sentence.</summary>
        private bool handleDevSeedVerb(string current_url)
        {
            bool seed = current_url.Equals("ixian:devseed", StringComparison.Ordinal);
            // `ixian:devseed:heavy` makes the large set; the bare word makes the small one
            bool heavy = current_url.Equals("ixian:devseed:heavy", StringComparison.Ordinal);
            bool unseed = current_url.Equals("ixian:devunseed", StringComparison.Ordinal);
            if (!seed && !heavy && !unseed)
            {
                return false;
            }
            SDevSeedGuard.Shared.tryStart(unseed, s => Utils.sendUiCommand(this, "setDevSeed", s), () =>   // one gate for the three words: a press while a run holds it starts nothing (Utils/SDevSeedGuard.cs)
            {
                string status;
                try { status = unseed ? SDevSeed.unseed() : SDevSeed.seed(heavy ? "heavy" : "light"); }
                catch (Exception ex) { status = (unseed ? "Remove" : "Seed") + " failed: " + ex.GetType().Name; Logging.error("[DEVSEED] " + ex.GetType().Name); }   // the type only: the message of an IO exception holds a path
                return status;   // the guard pushes it with setDevSeed, after its in-progress text
            });
            return true;
        }
#endif

        private void onLoad()
        {
            // Each ixian:onload is a new document: its unread badge and its exit latch start again.
            lastPushedUnread = -1;
            exitLatchTick = 0;

            // The pane state goes first, before the data.
            if (paneMode)
            {
                Utils.sendUiCommand(this, "setPaneMode", windowWide ? "1" : "0");   // a reload in a narrow window stays narrow
                if (masterWidth > 0)
                {
                    // invariant digits
                    Utils.sendUiCommand(this, "setPaneMetrics", masterWidth.ToString("0", System.Globalization.CultureInfo.InvariantCulture));
                }
            }

            /* The caps say what this build can do; the page shows a row, or takes a route, only with its cap:
             * settingsApply (ixian:apply:, save and stay) · backupInline, downloadsInline, encpassInline (the three
             * screens are parts of this page; their words are taken below) · encpass (ixian:encpass) ·
             * globalNotifications (the Notifications screen) · ignoredRequests (the list of declined requests) ·
             * callRingtone. A cap is not given where its row would do nothing (paymentAuth, pushProvider, rate). */
            string caps = "settingsApply,backupInline,downloadsInline,encpass,encpassInline,globalNotifications,ignoredRequests,callRingtone";
            if (SPayments.paymentAuthSupported())
            {
                caps += ",paymentAuth";
            }
            // pushProvider: only where a push provider exists, and with the switch PushRowFlags on (PushRowRules).
            if (PushRowRules.capGiven(SPushService.pushProviderSupported(), PushRowFlags.On))
            {
                caps += ",pushProvider";
            }
            // The three Privacy switches.
            caps += ",readReceipts,typing,hideOnline";
            // photoAutoDl: the Privacy row "Download photos automatically" (ixian:photoAutoDl:).
            caps += ",photoAutoDl";
            // rate: the About row "Rate Spixi" (ixian:rating:yes), only where a store page exists (Android, iOS).
            if (Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.Android
                || Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.iOS)
            {
                caps += ",rate";
            }
            // hints: the switch "Tips on the Chats screen" (ixian:hintsoff:). Tests read the order of the cap lines from
            // here to the setCaps push (scripts/pins-s4/nav.mjs, scripts/pins-s11/a-cs.mjs): keep it.
            caps += ",hints";
            // photoPreviews: the Privacy row "Show photo previews in chats" (ixian:photoPreviews:).
            caps += ",photoPreviews";
            // whatsnew, topsurface: the About row "What's new" and the colour under a full-width header (S17Bridge).
            if (SpixiFlags.S17Bridge)
            {
                caps += ",whatsnew,topsurface";
            }
            // moments: the question about AI translation (S17Moments).
            if (SpixiFlags.S17Moments)
            {
                caps += ",moments";
                // addrhelp: "How people find you", one time for each account (S20IRules)
                if (SpixiFlags.S20AddrHelp)
                {
                    caps += ",addrhelp";
                }
            }
            topSurfaceKind = 0;
            // dev: the Developer row, only while developer mode is on (the preference devMode, set from Home).
            if (Preferences.Default.Get("devMode", false))
            {
                caps += ",dev";
            }
            caps += mediaWordCap(); Utils.sendUiCommand(this, "setCaps", caps);   // mediaWordCap (the MediaWord partial): the word mediaAutoOn / mediaAutoOff of the stored picture setting; none with its switch off
            HomePage.pushWhatsNewTo(this);   // the "New" mark of the About row (nothing with the switch off)
            SMoments.pushTo(this);   // a pending moment (nothing with the switch off)
            BackupPage.pushBackupStatus(this);   // the date of the last backup, for the Backup row
            pushIgnoredRequests();   // the list of declined requests
            pushPendingScreen();   // a screen that another page asked for (openAt)

            // The stored values, so that each switch starts in its true position.
            Utils.sendUiCommand(this, "setNotifEnabled", SNotificationPrefs.notificationsEnabled.ToString());
            Utils.sendUiCommand(this, "setNotifSenderName", SNotificationPrefs.showSenderName.ToString());
            Utils.sendUiCommand(this, "setNotifSounds", SNotificationPrefs.inAppSounds.ToString());
            Utils.sendUiCommand(this, "setCallRingtone", SNotificationPrefs.callRingtone.ToString());
            Utils.sendUiCommand(this, "setPhotoPreviews", SChatPrefs.photoPreviews.ToString());
            Utils.sendUiCommand(this, "setHintsOff", SHints.off.ToString());   // True = the tips are off
            pushPrivacySwitches();
            Utils.sendUiCommand(this, "setPhotoAutoDl", SAutoDownload.setting);
            if (PushRowRules.capGiven(SPushService.pushProviderSupported(), PushRowFlags.On))
            {
                Utils.sendUiCommand(this, "setNotifPushProvider", SNotificationPrefs.pushProviderEnabled.ToString());
            }
            if (SPayments.paymentAuthSupported())
            {
                Utils.sendUiCommand(this, "setPaymentAuth", SPayments.paymentAuthEnabled().ToString());   // no value where there is no row
            }

            Utils.sendUiCommand(this, "setNickname", IxianHandler.localStorage.nickname);
            selectedAppearance = ThemeManager.getActiveAppearance();
            Utils.sendUiCommand(this, "setAppearance", ((int)selectedAppearance).ToString());
            Utils.sendUiCommand(this, "setTheme", ThemeManager.getResolvedAppearanceName());   // after the choice: with "System" the document can be an older file, made in another theme

            if (Preferences.Default.ContainsKey("lockenabled"))
            {
                lockEnabled = (bool)Preferences.Default.Get("lockenabled",false);
            }
            Utils.sendUiCommand(this, "setLockEnabled", lockEnabled.ToString());

            // the app version, for the About row
            Utils.sendUiCommand(this, "setVersion", Config.version);
#if SPIXI_DEV_COEXIST
            // Developer builds only: the About screen shows the seed card when this push arrives (Utils/SDevSeed.cs).
            Utils.sendUiCommand(this, "setDevSeed", SDevSeedGuard.Shared.watch(s => Utils.sendUiCommand(this, "setDevSeed", s)) ?? SDevSeed.status());
#endif

            // The account's own address for the QR and address block: the plain form, not the payment form with its suffix.
            Utils.sendUiCommand(this, "setAddress", IxianHandler.getWalletStorage().getPrimaryAddress().ToString());

            // The language that is loaded now (SpixiLocalization), which can differ from the stored preference.
            Utils.sendUiCommand(this, "setLanguage", SPIXI.Lang.SpixiLocalization.getCurrentLanguage());

            var filePath = IxianHandler.localStorage.getOwnAvatarPath();
            if (filePath.Equals("img/spixiavatar.png", StringComparison.Ordinal))
            {
                // No custom avatar has been chosen
            }
            else
            {
                // A custom avatar has been chosen previously
                Utils.sendUiCommand(this, "showRemoveAvatar", "1");
            }

            Utils.sendUiCommand(this, "loadAvatar", Utils.imageToDataUri(filePath));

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

#if SPIXI_DEV_COEXIST
            /* The seed words of developer builds (Utils/SDevSeed.cs). A statement of its own, not a branch of the chain
             * below: cs-syntax-check (tree-sitter) cannot read a preprocessor block between two else-if. */
            if (handleDevSeedVerb(current_url))
            {
                e.Cancel = true;
                return;
            }
#endif
            if (current_url.Equals("ixian:onload", StringComparison.Ordinal))
            {
                onLoad();
            }
            // The whole word: `ixian:devseed` must not come here.
            else if (current_url.Equals("ixian:dev", StringComparison.Ordinal))
            {
                openDevPage();
            }
            else if (current_url.StartsWith("ixian:landtab:", StringComparison.Ordinal))
            {
                landOnTabThenExit(current_url);
            }
            else if (current_url.Equals("ixian:back", StringComparison.Ordinal)
                || current_url.Equals("ixian:handoff", StringComparison.Ordinal))
            {
                /* `ixian:handoff` is the exit to Contacts of an older page: the same cleanup as ixian:back, but the pop
                 * waits until Home has painted its cover (popOnCoverPainted). The page of today sends ixian:landtab:. */
                if (claimExit())
                {
                    exitCleanup(current_url.Equals("ixian:handoff", StringComparison.Ordinal));
                }
            }
            else if (current_url.Equals("ixian:error", StringComparison.Ordinal))
            {
                displaySpixiAlert(SpixiLocalization._SL("settings-emptynick-title"), SpixiLocalization._SL("settings-emptynick-text"), SpixiLocalization._SL("global-dialog-ok"));
            }

            else if (current_url.Equals("ixian:share", StringComparison.Ordinal))
            {
                // The native share sheet with the account's address, the same text that setAddress gave the page.
#if MACCATALYST
                if (MacShareFlags.NoItemsHandler) { _ = Spixi.SFileOperations.shareText(IxianHandler.getWalletStorage().getPrimaryAddress().ToString()); return; }
#endif
                Share.RequestAsync(new ShareTextRequest { Text = IxianHandler.getWalletStorage().getPrimaryAddress().ToString(), });
            }
            // `ixian:delete` was "delete the wallet" of an older page. It is the same full wipe, behind the same lock page.
            else if (current_url.Equals("ixian:deletea", StringComparison.Ordinal)
                     || current_url.Equals("ixian:delete", StringComparison.Ordinal))
            {
                var lockPage = new LockPage(true);
                lockPage.authSucceeded += onDeleteAccount;
                pushModalLoaded(lockPage);   // loads the lock page, then presents it on the root navigation
            }
            else if (current_url.Equals("ixian:deleteh", StringComparison.Ordinal))
            {
                // With the switch HistoryLock on, the lock page asks first (deleteAllBehindLock); off = at once.
                if (SafetyRules.needsLock(SpixiFlags.HistoryLock))
                {
                    deleteAllBehindLock(true);
                }
                else
                {
                    onDeleteHistory();
                }
            }
            else if (S17Rules.isDoneVerb(current_url))
            {
                HomePage.markWhatsNewSeen();   // "What's new" was opened from About: the same mark as when Home shows it by itself
            }
            else if (current_url.StartsWith(S17Rules.TopSurfacePrefix, StringComparison.Ordinal))
            {
                // plain | about | contrib: which colour is behind the status bar (constants of S17Rules). Another tail
                // does nothing.
                if (SpixiFlags.S17Bridge && S17Rules.parseTopSurface(current_url, out int topKind) && topKind != topSurfaceKind)
                {
                    topSurfaceKind = topKind;
                    repaintOwnSystemBars();
                }
            }
            else if (current_url.Equals("ixian:deleted", StringComparison.Ordinal))
            {
                // Delete all downloads: the same rule as ixian:deleteh above.
                if (SafetyRules.needsLock(SpixiFlags.HistoryLock))
                {
                    deleteAllBehindLock(false);
                }
                else
                {
                    onDeleteDownloads();
                }
            }
            else if (current_url.Equals("ixian:rating:yes", StringComparison.Ordinal))
            {
                openStorePage();
            }
            else if (current_url.StartsWith("ixian:reportTranslation:", StringComparison.Ordinal))
            {
                // "Report a translation problem": the page sends a language code only. C# checks it and makes the mailto
                // address itself (Utils.openTranslationReport); no link from the WebView is opened.
                Utils.openTranslationReport(current_url.Substring("ixian:reportTranslation:".Length));
            }
            else if (current_url.StartsWith("ixian:aboutLink:", StringComparison.Ordinal))
            {
                openAboutLink(current_url);
            }
            else if (current_url.Equals("ixian:encpass", StringComparison.Ordinal))
            {
                /* Change the wallet password on the page EncryptionPassword. Only a page with no `encpassInline` cap sends
                 * this word. A page that has not got its caps yet has none of them, so the page of today can send this
                 * word, and ixian:backup and ixian:downloads below: do not delete the three branches. The new page covers
                 * this one exactly (column -1, this page's own stage margin), and closeSublevelOverlays closes it with the
                 * Account. */
                pushPageLoaded(new EncryptionPassword(), 4000, null, -1, null,
                    getOverlayStageMargin(this), revealDelayMs: 0);   // load, then move in; a form gets nothing after its load, so it shows with no delay
            }
            else if (current_url.StartsWith("ixian:changepass:", StringComparison.Ordinal))
            {
                /* Change the wallet password from the screen inside this page (cap encpassInline): the same word, delimiter
                 * and checks as EncryptionPassword.xaml.cs. The answer is the push setEncPassResult: "1" = changed, "0" = the
                 * current password is wrong, "2" = the request cannot be used, or the write failed.
                 * SECURITY: split_url[1] and [2] are wallet passwords in plain text. Never log them, never send them back to
                 * the WebView, never give this word more to carry. The try is required, and everything that reads split_url
                 * stays inside it: no exception may leave this branch. */
                string encResult = "2";
                try
                {
                    string[] split_url = current_url.Split(new string[] { "--1ec4ce59e0535704d4--" }, StringSplitOptions.None);
                    // EXACTLY 3 parts: more parts mean that the delimiter stood inside a password, and split_url[2] would
                    // be a cut password that the user cannot type again. C# also refuses a new password under 10 signs by
                    // itself (the same limit as ENC_MIN in src/components/lock-shell.js).
                    if (split_url.Length == 3 && split_url[2].Length >= 10)
                    {
                        if (IxianHandler.getWalletStorage().isValidPassword(split_url[1]))
                        {
                            // The write is confirmed from the DISK. Core sets its password in memory before it writes, so
                            // its isValidPassword is true after a failed write too. False = the file and the memory are as before.
                            if (!EncryptionPassword.changeWalletPassword(split_url[1], split_url[2]))
                            {
                                encResult = "2";
                            }
                            else
                            {
                            // The stored copy of the password follows (WalletPassStore): the wallet is opened with it at a
                            // start of the app, and BackupPage encrypts the account backup with it. A store that fails
                            // still answers "1": the wallet IS encrypted with the new password. WalletPassStore.write
                            // logs its own failure.
                            WalletPassStore.write(split_url[2]);
                            encResult = "1";
                            }
                        }
                        else
                        {
                            encResult = "0";
                        }
                    }
                }
                catch (Exception ex)
                {
                    // The exception only: never the address, never a password.
                    Logging.error("Exception occured while changing the wallet password: {0}", ex);
                    encResult = "2";
                }
                // No native alert: the screen shows the result itself.
                Utils.sendUiCommand(this, "setEncPassResult", encResult);
            }
            else if (current_url.Equals("ixian:backup", StringComparison.Ordinal))
            {
                // Only a page with no `backupInline` cap sends this word. In a pane, BackupPage takes the detail column.
                // Home has its own ixian:backup branch (the backup reminder): BackupPage serves both. Do not delete the
                // branch (see ixian:encpass).
                pushPageLoaded(new BackupPage(), 4000, null, paneMode ? 1 : -1);   // load, then move in
            }
            else if (current_url.Equals("ixian:downloads", StringComparison.Ordinal))
            {
                // Only a page with no `downloadsInline` cap sends this word. DownloadsPage is a page of its own. Do not
                // delete the branch (see ixian:encpass).
                pushPageLoaded(DownloadsPage.create());
            }
            else if (current_url.Equals("ixian:loadDownloads", StringComparison.Ordinal))
            {
                // The Downloads screen asks for its list: clearFiles, then one addFile for each file.
                loadDownloads();
            }
            else if (current_url.StartsWith("ixian:unignore:", StringComparison.Ordinal))
            {
                // Takes an address off the list of declined requests. The address is one that this page was sent
                // (setIgnoredRequests); SRequestIgnore.remove parses it. The list is sent again in each case.
                SRequestIgnore.remove(current_url.Substring("ixian:unignore:".Length));
                pushIgnoredRequests();
            }
            else if (current_url.StartsWith("ixian:openDownload:", StringComparison.Ordinal))
            {
                openDownload(downloadNameFromUrl(e.Url, current_url, "ixian:openDownload:"));
            }
            else if (current_url.StartsWith("ixian:showDownloadInChat:", StringComparison.Ordinal))
            {
                showDownloadInChat(downloadNameFromUrl(e.Url, current_url, "ixian:showDownloadInChat:"));
            }
            else if (current_url.StartsWith("ixian:deleteDownload:", StringComparison.Ordinal))
            {
                deleteDownload(downloadNameFromUrl(e.Url, current_url, "ixian:deleteDownload:"));
            }
            else if (current_url.StartsWith("ixian:save:", StringComparison.Ordinal))
            {
                // The START of the address, not any place in it: a nickname or a file name can hold this text.
                string nick = current_url.Substring("ixian:save:".Length);
                if (claimExit())   // save and leave is an exit too
                {
                    onSaveSettings(nick);
                }
            }
            else if (current_url.StartsWith("ixian:apply:", StringComparison.Ordinal))
            {
                // Save and stay on the page. The start of the address, as above.
                onApplySettings(current_url.Substring("ixian:apply:".Length));
            }
            else if (current_url.Equals("ixian:backupAccount", StringComparison.Ordinal))
            {
                // The Backup screen inside this page: the same backup that BackupPage runs (static; C# names every path).
                // A backup that was not made is told by a native alert. The page gets the stored date after each end.
                runBackupThenPush(async () =>
                {
                    BackupPage.BackupResult result = await BackupPage.backupAccount();
                    if (result != BackupPage.BackupResult.Made)
                    {
                        BackupPage.alertBackupNotMade(this, result);
                    }
                });
            }
            else if (current_url.Equals("ixian:backupWallet", StringComparison.Ordinal))
            {
                runBackupThenPush(BackupPage.backupWallet);
            }
            // "Join the Spixi community" on How to use: the same static method that Home's ixian:joinBot calls. Nothing
            // happens before the tap. joinCommunity sets UIHelpers.shouldRefreshContacts, so the chat list follows.
            else if (current_url.Equals("ixian:joinBot", StringComparison.Ordinal))
            {
                HomePage.joinCommunity();
            }
            else if (current_url.Equals("ixian:avatar", StringComparison.Ordinal))
            {
#pragma warning disable CS4014 // Because this call is not awaited, execution of the current method continues before the call is completed
                onChangeAvatarAsync(sender, e);
#pragma warning restore CS4014 // Because this call is not awaited, execution of the current method continues before the call is completed
            }
            else if (current_url.Equals("ixian:remove", StringComparison.Ordinal))
            {
                onRemoveAvatar();
            }
            else if (current_url.StartsWith("ixian:language:", StringComparison.Ordinal))
            {
                string lang = current_url.Substring("ixian:language:".Length);
                // Everything below depends on this answer.
                bool languageLoaded = SpixiLocalization.loadLanguage(lang);
                // langForLog: the code as this handler logs it (safeForLog). Log langForLog, never lang.
                string langForLog = safeForLog(lang);
                Logging.info("Language pick: requested '" + langForLog + "', loaded=" + languageLoaded
                    + ", active now '" + SpixiLocalization.getCurrentLanguage() + "'");
                /* Always, after a refusal too: the page moves its check mark at the tap, before C# answers. setLanguage
                 * carries the language that IS loaded, never the one asked for, so the row and the mark follow C#. */
                Utils.sendUiCommand(this, "setLanguage", SpixiLocalization.getCurrentLanguage());
                if (languageLoaded)
                {
                    selectedLanguage = lang;
                    Preferences.Default.Set("language", selectedLanguage);
                    // setLocale: the page takes the new language in place. The reloads below are for the pages whose
                    // texts are made at generatePage.
                    Utils.sendUiCommand(this, "setLocale", lang);
                    // After setLocale, so that a moment opens in the new language. SMoments.noteLanguage decides whether
                    // the language asks.
                    SMoments.noteLanguage(SpixiLocalization.getCurrentLanguage());
                    SMoments.pushTo(this);
                    // The other live pages get the language now, not at a save. Only the shell of Home is reloaded:
                    // HomePage.reload() would take down the detail pane, and this page can be in it.
                    HomePage.Instance()?.reloadShell();
                    // The spare chat page has its texts from generatePage and is in no reload list: drop it. The next
                    // one is made in the new language.
                    SpixiContentPage.dropSpareChat("language");
                    // The resting detail pane of a desktop window is in neither list. Not reloadAllPages: it would
                    // reload this page too.
                    HomePage.Instance()?.reloadDefaultDetail();
                    // One page that throws must not keep the later pages in the old language, and must not throw out of
                    // the handler.
                    foreach (var chat_page in Utils.getChatPages())
                    {
                        try { chat_page.reload(); }
                        catch (Exception ex) { Logging.warn("language reload (chat page): " + ex.GetType().Name); }
                    }
                }
                else
                {
                    // The language stays as it was. Say so in the log.
                    Logging.error("Language pick '" + langForLog + "' was refused by loadLanguage; the app language is unchanged.");
                    selectedLanguage = null;
                    // And tell the page: setLocale with the language that is loaded moves the picker back.
                    Utils.sendUiCommand(this, "setLocale", SpixiLocalization.getCurrentLanguage());
                }
            }
            /* The notification switches: each one writes a preference and sends back the value that is stored. The page
             * moves its switch at the tap and waits for that answer. */
            else if (current_url.StartsWith("ixian:notifEnabled:", StringComparison.Ordinal))
            {
                string status = current_url.Substring("ixian:notifEnabled:".Length);
                SNotificationPrefs.notificationsEnabled = status.Equals("on", StringComparison.Ordinal);
                Utils.sendUiCommand(this, "setNotifEnabled", SNotificationPrefs.notificationsEnabled.ToString());
            }
            else if (current_url.StartsWith("ixian:notifSenderName:", StringComparison.Ordinal))
            {
                string status = current_url.Substring("ixian:notifSenderName:".Length);
                SNotificationPrefs.showSenderName = status.Equals("on", StringComparison.Ordinal);
                Utils.sendUiCommand(this, "setNotifSenderName", SNotificationPrefs.showSenderName.ToString());
            }
            else if (current_url.StartsWith("ixian:notifPushProvider:", StringComparison.Ordinal))
            {
                // Store, apply it to the push SDK, then send back the stored value.
                if (!PushRowRules.verbTaken(PushRowFlags.On)) { Logging.info(PushRowRules.RefusedLine); return; }   // the row is out: nothing stored, applied or echoed
                string status = current_url.Substring("ixian:notifPushProvider:".Length);
                SNotificationPrefs.pushProviderEnabled = status.Equals("on", StringComparison.Ordinal);
                SPushService.applyPushProviderPreference();
                Utils.sendUiCommand(this, "setNotifPushProvider", SNotificationPrefs.pushProviderEnabled.ToString());
            }
            else if (current_url.StartsWith("ixian:callRingtone:", StringComparison.Ordinal))
            {
                // Store, then send back the stored value. "on" or not "on".
                string status = current_url.Substring("ixian:callRingtone:".Length);
                SNotificationPrefs.callRingtone = status.Equals("on", StringComparison.Ordinal);
                Utils.sendUiCommand(this, "setCallRingtone", SNotificationPrefs.callRingtone.ToString());
            }
            else if (current_url.StartsWith("ixian:hintsoff:", StringComparison.Ordinal))
            {
                // "1" = the tips are off, "0" = on, nothing else (S11HintRules.parseOff). Store, send back the stored
                // value, then tell Home (pushHints).
                if (S11HintRules.parseOff(current_url.Substring("ixian:hintsoff:".Length), out bool hintsOff))
                {
                    SHints.off = hintsOff;
                }
                Utils.sendUiCommand(this, "setHintsOff", SHints.off.ToString());
                HomePage.InstanceOrNull()?.pushHints();
            }
            else if (current_url.StartsWith("ixian:notifSounds:", StringComparison.Ordinal))
            {
                string status = current_url.Substring("ixian:notifSounds:".Length);
                SNotificationPrefs.inAppSounds = status.Equals("on", StringComparison.Ordinal);
                Utils.sendUiCommand(this, "setNotifSounds", SNotificationPrefs.inAppSounds.ToString());
            }
            else if (current_url.StartsWith("ixian:photoPreviews:", StringComparison.Ordinal))
            {
                // Store, then send back the stored value. "on" or not "on".
                string status = current_url.Substring("ixian:photoPreviews:".Length);
                SChatPrefs.photoPreviews = status.Equals("on", StringComparison.Ordinal);
                Utils.sendUiCommand(this, "setPhotoPreviews", SChatPrefs.photoPreviews.ToString());
                foreach (var chat_page in Utils.getChatPages()) chat_page.onPhotoPreviewsChanged();   // a chat that lives under Account gets no OnAppearing: tell it now (each page catches its own failure)
                if (!SChatPrefs.photoPreviews) ChatMediaStore.wipeThumbs();   // off: no kept thumbnail stays (the peaks stay)
            }
            /* `ixian:photoAutoDl:<off|wifi|always>:<0|1>`: the auto-download setting, and one bit for
             * "Load pictures and GIFs", which C# stores as its copy. The exact form (S11ChatRules.parseAutoDownloadVerb)
             * or nothing is stored; then the STORED setting goes back. Nothing of the word is logged. */
            else if (current_url.StartsWith("ixian:photoAutoDl:", StringComparison.Ordinal))
            {
                if (S11ChatRules.parseAutoDownloadVerb(current_url.Substring("ixian:photoAutoDl:".Length), out string autoDl, out bool autoDlPictures))
                {
                    SAutoDownload.setting = autoDl;
                    writeLoadPictures(autoDlPictures);   // the MediaWord partial: the write, then the open chat pages hear a changed copy
                }
                Utils.sendUiCommand(this, "setPhotoAutoDl", SAutoDownload.setting);
            }
            // The three Privacy switches: store, then send back the stored value. "on" or not "on".
            else if (current_url.StartsWith("ixian:readReceipts:", StringComparison.Ordinal))
            {
                SPrivacyPrefs.readReceipts = current_url.Substring("ixian:readReceipts:".Length).Equals("on", StringComparison.Ordinal);
                Utils.sendUiCommand(this, "setReadReceipts", SPrivacyPrefs.readReceipts.ToString());
                UIHelpers.shouldRefreshContacts = true;   // the ticks of the chat rows follow at the next refresh
                foreach (var chat_page in Utils.getChatPages()) chat_page.onPrivacyChanged();   // the live chats show their ticks again now
            }
            else if (current_url.StartsWith("ixian:typingIndicators:", StringComparison.Ordinal))
            {
                SPrivacyPrefs.typingIndicators = current_url.Substring("ixian:typingIndicators:".Length).Equals("on", StringComparison.Ordinal);
                Utils.sendUiCommand(this, "setTypingIndicators", SPrivacyPrefs.typingIndicators.ToString());
                foreach (var chat_page in Utils.getChatPages()) chat_page.onPrivacyChanged();   // a typing mark that is shown goes
            }
            else if (current_url.StartsWith("ixian:hideOnline:", StringComparison.Ordinal))
            {
                SPrivacyPrefs.hideOnline = current_url.Substring("ixian:hideOnline:".Length).Equals("on", StringComparison.Ordinal);
                Utils.sendUiCommand(this, "setHideOnline", SPrivacyPrefs.hideOnline.ToString());
                SpixiProtocols.resetAsks();   // the next chat open asks each contact again (claimAsk)
                UIHelpers.shouldRefreshContacts = true;   // the presence dots follow at the next refresh
                foreach (var chat_page in Utils.getChatPages()) chat_page.onPrivacyChanged();   // every live chat hears every switch
            }
            else if (current_url.StartsWith("ixian:lock:", StringComparison.Ordinal))
            {
                string status = current_url.Substring("ixian:lock:".Length);
                if (status.Equals("on", StringComparison.Ordinal))
                {
                    // Turn on lock
                    lockEnabled = true;
                    // lockEnabled is a field only: saveSettingsCore writes it to the preference `lockenabled`. The page
                    // sends its save (ixian:apply:) when this push arrives with a changed value, so the push must stay.
                    Utils.sendUiCommand(this, "setLockEnabled", lockEnabled.ToString());
                }
                else
                {
                    // Turn off lock
                    // Show authentication screen
                    var lockPage = new LockPage(true);
                    lockPage.authSucceeded += HandleAuthSucceeded;
                    pushModalLoaded(lockPage);   // loads the lock page, then presents it on the root navigation
                }
            }
            else if (current_url.StartsWith("ixian:paymentAuth:", StringComparison.Ordinal))
            {
                switchPaymentAuth(current_url.Substring("ixian:paymentAuth:".Length));
            }
            else if (current_url.StartsWith("ixian:appearance:", StringComparison.Ordinal))
            {
                string appearanceString = current_url.Substring("ixian:appearance:".Length);
                // The value comes from the WebView: TryParse, so that a bad value cannot throw out of the handler.
                if (!int.TryParse(appearanceString, out var appearanceInt))
                {
                    Logging.warn("SettingsPage: appearance verb carried a non-integer value — ignored");
                    return;
                }
                selectedAppearance = (ThemeAppearance)appearanceInt;

                if (ThemeManager.changeAppearance(selectedAppearance))
                {
                    // The colour of the system bars follows the page that is on the screen (repaintSystemBarsFor).
                    SpixiContentPage.repaintSystemBarsFor(null);
                    // No reload of this page: it changed its theme itself at the pick. The other live WebViews, and
                    // this one, get the theme from the one shared sweep.
                    UIHelpers.pushThemeToAllPages();
                }
            }
            else if (current_url.Trim().StartsWith("file:", StringComparison.OrdinalIgnoreCase))
            {
                // allow normal navigation only for local files
                e.Cancel = false;
                return;
            }
            e.Cancel = true;
        }

        // The Developer row: opens DevPage (the page that Home's ixian:dev opens) while the preference devMode is on; else
        // one log line.
        private void openDevPage()
        {
            if (Preferences.Default.Get("devMode", false))
            {
                // DevPage is a modal page. It is pushed through HomePage, which is in the navigation tree; this page
                // can be an overlay, which is not.
                HomePage.InstanceOrNull()?.Navigation.PushModalAsync(new DevPage());
            }
            else
            {
                Logging.warn("ixian:dev refused: developer mode is off");
            }
        }

        /* `ixian:landtab:<id>` or `ixian:landtab:<id>:<nick>`: go to a tab of Home and leave Account, in ONE word. The id is
         * the text before the first ':' behind the word; the rest (it can hold ':') is the nickname, saved as ixian:apply:
         * saves it. HomePage drops an id outside its fixed set, and the exit still runs. Order: land, save, exit. */
        private void landOnTabThenExit(string current_url)
        {
            if (claimExit())   // one exit for each time the page is shown
            {
                string landRest = current_url.Substring("ixian:landtab:".Length);
                int landSep = landRest.IndexOf(':');
                string landId = landSep < 0 ? landRest : landRest.Substring(0, landSep);
                HomePage.InstanceOrNull()?.landOnTab(landId);
                if (landSep >= 0)
                {
                    saveSettingsCore(landRest.Substring(landSep + 1));   // the same save as ixian:apply:
                }
                exitCleanup(true);
            }
        }

        /* About › Rate Spixi (ixian:rating:yes, the whole word: no tail is read): the store page of this platform
         * (constants of Config), opened through Utils.openExternal. It does not write the preference `rating_action`,
         * which is the state of Home's own question. Other platforms open nothing (and get no `rate` cap). */
        private void openStorePage()
        {
            string? rateUrl = null;
            if (Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.Android)
            {
                rateUrl = Config.ratingAndroidUrl;
            }
            else if (Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.iOS)
            {
                rateUrl = Config.ratingiOSUrl;
            }
            if (rateUrl != null)
            {
                Utils.openExternal(rateUrl);
            }
        }

        // The About and How-to rows send a fixed id, never an address: C# owns the addresses (aboutLinkUrl). An unknown id
        // is logged as a fixed word and ignored.
        private void openAboutLink(string current_url)
        {
            string? aboutUrl = aboutLinkUrl(current_url.Substring("ixian:aboutLink:".Length));
            if (aboutUrl == null)
            {
                Logging.warn("aboutLink: unknown id (other) — ignored");
            }
            else
            {
                Utils.openExternal(aboutUrl);
            }
        }

        // Opens a downloaded file. The page sends a file NAME (downloadNameFromUrl); TransferManager.resolveDownloadPath
        // makes the path and answers null for a name that it refuses. The words are openDownload / deleteDownload, not
        // open / delete, so that a test by the start of the word cannot meet the delete words of the account.
        private void openDownload(string file_name)
        {
            string path = TransferManager.resolveDownloadPath(file_name);
            if (path != null && File.Exists(path))
            {
                // A file that is in use, or that the app may not read, must not throw out of the handler.
                try
                {
                    SFileOperations.open(path);
                }
                catch (Exception ex)
                {
                    Logging.warn("Exception while opening a download: " + ex.GetType().Name);   // the type only: the message can hold the path
                }
            }
        }

        // "Show in chat" for a downloaded file: the same rule for the name as openDownload. The sender comes from C#'s
        // own index (DownloadsIndex): no entry, no jump.
        private void showDownloadInChat(string file_name)
        {
            string? path = TransferManager.resolveDownloadPath(file_name);
            DownloadSource? src = path != null ? DownloadsIndex.sourceOf(path) : null;
            if (src == null)
            {
                Logging.warn("showDownloadInChat: no sender is known for this file");
            }
            else
            {
                SingleChatPage.requestJump(src.friend, src.idHex, src.depth, src.channel);
                HomePage.Instance()?.exitAccountForChat();   // in a wide window the conversation can be open under this pane
                HomePage.Instance()?.onChat(src.friend.walletAddress, null);
            }
        }

        // Deletes one downloaded file: the same rule for the name as openDownload. The list is sent again in each case.
        private void deleteDownload(string file_name)
        {
            string path = TransferManager.resolveDownloadPath(file_name);
            /* An open chat that holds the row of this file is told. The row is looked up BEFORE File.Delete:
             * DownloadsIndex.sourceOf checks the file on the disk against its message, so after the delete it can answer
             * null. After a delete that happened, the chat page of that conversation sends that one row again
             * (refreshHeldFileRow). No entry in the index: nothing to tell. */
            DownloadSource? deletedSrc = null;
            if (path != null && File.Exists(path))
            {
                try
                {
                    deletedSrc = DownloadsIndex.sourceOf(path);
                }
                catch (Exception)
                {
                    deletedSrc = null;
                }
                // A locked or read-only file must not throw out of the handler.
                try
                {
                    File.Delete(path);
                    SingleChatPage.noteFileDeleted();   // a chat load that runs now checks its file rows again
                    ChatMediaStore.deleteSource(path);   // what was kept from this file (thumbnail, peaks) goes too
                }
                catch (Exception ex)
                {
                    deletedSrc = null;   // not deleted: the row stays as it is
                    Logging.warn("Exception while deleting a download: " + ex.GetType().Name);   // the type only: the message can hold the path
                }
            }
            if (deletedSrc != null && path != null && !File.Exists(path))
            {
                try
                {
                    Utils.getChatPage(deletedSrc.friend)?.refreshHeldFileRow(deletedSrc.message);
                }
                catch (Exception ex)
                {
                    Logging.warn("deleteDownload: chat row " + ex.GetType().Name);   // the type only
                }
            }
            // Always: after a refused name or a failed delete the list must show what is on the disk.
            loadDownloads(false);   // false: the index of senders is used again (a delete only removes a file)
        }

        // "Confirm payments" (ixian:paymentAuth:on / :off): stored at once, not with Save. The answer is the stored value,
        // read again.
        private void switchPaymentAuth(string status)
        {
            if (status.Equals("on", StringComparison.Ordinal))
            {
                // On makes the setting stronger: no question.
                Preferences.Default.Set(SPayments.PAYMENT_AUTH_PREF, true);
                Utils.sendUiCommand(this, "setPaymentAuth", SPayments.paymentAuthEnabled().ToString());
            }
            else
            {
                // Off makes a security setting weaker: the lock page asks first, as for ixian:lock:off. Both ends
                // answer (HandlePaymentAuthOffAuth).
                var authPage = new LockPage(true);
                authPage.authSucceeded += HandlePaymentAuthOffAuth;
                pushModalLoaded(authPage);
            }
        }

        /* The fixed map from an id of ixian:aboutLink: to its address. Anything else = null. */
        internal static string? aboutLinkUrl(string id)
        {
            switch (id)
            {
                case "website": return Config.aboutUrl;
                case "network": return Config.aboutNetworkUrl;
                case "source": return Config.sourceCodeUrl;
                case "help": return Config.guideUrl;
                default: return null;
            }
        }

        public void onSaveSettings(string nick)
        {
            saveSettingsCore(nick);

            // Pop the current page from the stack
            closeSublevelOverlays();
            popPageAsync();
        }

        /* Closes every EncryptionPassword, BackupPage and DownloadsPage (the pages that the Account opens over itself), so
         * that none outlives the Account: the open overlays, and the one that still loads (popPageAsync on it cancels the load).
         * Only a page with no inline caps opens them, so this is idle most of the time; it must stay for that page.
         * The list names types on purpose: the slot of a loading page is shared with pushModalLoaded, so a sweep of
         * "whatever loads" would cancel a lock page. Add a type when the Account opens another page over itself. */
        internal void closeSublevelOverlays()
        {
            foreach (SpixiContentPage p in getOverlayPages())
            {
                if (p is EncryptionPassword || p is BackupPage || p is DownloadsPage)
                {
                    removePage(p);   // removing an open overlay closes it
                }
            }
            // and the one that is not presented yet
            SpixiContentPage? staging = getStagingPage();
            if (staging is EncryptionPassword || staging is BackupPage || staging is DownloadsPage)
            {
                staging.popPageAsync();   // cancels its load
            }
        }

        /* One exit for each time the page is shown: the first exit word (landtab, back, handoff, save) runs the cleanup
         * and the pop; a later one inside ExitLatchMs is ignored with a fixed log line. onLoad and onRepresentedNative
         * clear the latch. ExitLatchMs is under EXIT_HEAL_MS (2500 ms, in settings.html): after that time a page whose
         * exit did not close it (a pane) takes an exit request again, and that word must be heard. UI thread only. */
        private long exitLatchTick = 0;
        private const int ExitLatchMs = 2000;
        private bool claimExit()
        {
            long now = Environment.TickCount64;
            if (exitLatchTick != 0 && now - exitLatchTick < ExitLatchMs)
            {
                Logging.warn("Settings exit: a second exit verb in one present (other) — ignored");
                return false;
            }
            exitLatchTick = now;
            return true;
        }

        /* The cleanup of an exit: drop the picked avatar that was not saved, load the stored language again, close the
         * pages opened over this one, then pop. deferPop = the pop waits for Home's cover (popOnCoverPainted). */
        private void exitCleanup(bool deferPop)
        {
            var source_file_path = Path.Combine(IxianHandler.localStorage.avatarsPath, "avatar-tmp.jpg");
            // Delete the temporary avatar image
            if (File.Exists(source_file_path))
            {
                File.Delete(source_file_path);
            }
            resetLanguage();
            closeSublevelOverlays();
            if (deferPop)
            {
                popOnCoverPainted();
            }
            else
            {
                popPageAsync();
            }
        }

        // Save and stay on the page (ixian:apply:).
        public void onApplySettings(string nick)
        {
            saveSettingsCore(nick);
        }

        private void saveSettingsCore(string nick)
        {
            if (selectedLanguage != null)
            {
                Preferences.Default.Set("language", selectedLanguage);
                // The live pages got the language at the pick (ixian:language:): nothing is reloaded here.
                selectedLanguage = null;
            }
            else
            {
                resetLanguage();
            }

            Preferences.Default.Set("lockenabled", lockEnabled);

            if (IxianHandler.localStorage.nickname != nick)
            {
                IxianHandler.localStorage.nickname = nick;
                FriendList.broadcastNicknameChange();
                // [NICK], a temporary log line: how many approved contacts there are for the change. A count only.
                int approved = 0;
                lock (FriendList.friends)
                {
                    foreach (Friend f in FriendList.friends)
                    {
                        if (f.approved)
                        {
                            approved++;
                        }
                    }
                }
                Logging.info("[NICK] broadcast to {0}", approved);
            }
            IxianHandler.localStorage.writeAccountFile();
            Node.changedSettings = true;
            applyAvatar();

            // The appearance was applied at the pick (ixian:appearance:): nothing to do here.
        }

        /* Runs a backup, then sends the stored date to this page. async void, so the try keeps a throw inside: the
         * backups catch their own failures, this one covers the push. */
        private async void runBackupThenPush(Func<Task> backup)
        {
            try
            {
                await backup();
                BackupPage.pushBackupStatus(this);
            }
            catch (Exception ex)
            {
                Logging.warn("backup push failed: " + ex.GetType().Name);
            }
        }

        /* A parked page is shown again with no onLoad: what can have changed meanwhile is sent again. */
        protected internal override void onRepresentedNative()
        {
            BackupPage.pushBackupStatus(this);
            exitLatchTick = 0;   // a page that is shown again may exit again
            pushIgnoredRequests(); resendSettingsWord();   // a request declined meanwhile; the word of the picture setting again (the MediaWord partial)
            // Developer mode is set on Home: the Developer row follows the preference each time the page is shown.
            try
            {
                Utils.sendUiCommand(this, "setCapDev", Preferences.Default.Get("devMode", false) ? "1" : "0");
            }
            catch (Exception ex)
            {
                Logging.warn("setCapDev: " + ex.GetType().Name);
            }
        }

        // A value from a WebView address goes to the log only through this method: 32 signs at most; letters, digits,
        // '-' and '_' stay, every other sign becomes '?'.
        private static string safeForLog(string value)
        {
            if (value == null)
            {
                return "";
            }
            if (value.Length > 32)
            {
                value = value.Substring(0, 32);
            }
            var sb = new System.Text.StringBuilder(value.Length);
            foreach (char c in value)
            {
                sb.Append(char.IsLetterOrDigit(c) || c == '-' || c == '_' ? c : '?');
            }
            return sb.ToString();
        }

        private void resetLanguage()
        {
            string lang = "en-us";
            if (Preferences.Default.ContainsKey("language"))
            {
                lang = Preferences.Default.Get("language", "") as string;
            }
            SpixiLocalization.loadLanguage(lang);
        }

        /* The answer of the lock page for ixian:lock:off. A cancel is safe on that page: this handler reads e.Value, so
         * a cancel leaves the lock on. The push goes out in both cases, with the value that C# holds: the page moved its
         * switch at the tap, and a cancel must move it back. After a yes the field is false, and the preference follows
         * at the page's save, which this push starts (as for ixian:lock:on). */
        private void HandleAuthSucceeded(object sender, EventArgs<bool> e)
        {
            bool succeeded = e.Value;

            if (succeeded)
            {
                lockEnabled = false;
            }

            Utils.sendUiCommand(this, "setLockEnabled", lockEnabled.ToString());
        }

        // The answer of the lock page for ixian:paymentAuth:off. Both ends send the stored value, read again: a cancel
        // moves the switch back.
        private void HandlePaymentAuthOffAuth(object sender, EventArgs<bool> e)
        {
            if (e.Value)
            {
                Preferences.Default.Set(SPayments.PAYMENT_AUTH_PREF, false);
            }
            Utils.sendUiCommand(this, "setPaymentAuth", SPayments.paymentAuthEnabled().ToString());
        }

        /* True from the moment a wipe of the account is accepted: a second answer of a lock page starts no second wipe on
         * this page. Nothing clears it. */
        private bool deleteInFlight = false;

        /* Go to the welcome page. Every delete of the account ends here. */
        private void goToWelcome()
        {
            try
            {
                // Take the whole navigation stack BEFORE the pop. When this page is an overlay, the pop does not touch
                // the native stack, and every page of the wiped account must go from it (below), not only the first.
                var stalePages = new List<Page>(hostNav.NavigationStack);
                popToRootAsync();
                // After the pop, not before: the pop can PARK this page, and only then is there a parked page to
                // dispose. A parked page would keep the document of the wiped account, and its deleteInFlight.
                SpixiContentPage.disposeParkedOverlay();
                var launch = new LaunchPage();
                hostNav.PushAsync(launch, Config.defaultXamarinAnimations);   // the root navigation
                /* The pages of the wiped account are removed, not left under LaunchPage, where a back could show them.
                 * RemovePage AFTER the push, when the old root is no longer the page that is shown.
                 * Inside its own try: a failure must not lose the welcome page that the user already sees. */
                int dropped = 0;
                foreach (Page stale in stalePages)
                {
                    // Remove AND dispose: Dispose takes the WebView off the page. Each page in its own try.
                    try
                    {
                        if (stale == null || stale == launch || !hostNav.NavigationStack.Contains(stale))
                        {
                            continue;
                        }
                        hostNav.RemovePage(stale);
                        dropped++;
                        if (stale is SpixiContentPage staleContent)
                        {
                            try { staleContent.Dispose(); } catch (Exception dex) { Logging.warn("W14: stale page dispose threw (#585): " + dex.GetType().Name); }
                        }
                    }
                    catch (Exception rex)
                    {
                        Logging.error("W14: could not remove a wiped-account page (#585): " + rex.GetType().Name);
                    }
                }
                Logging.info("W14: removed {0} wiped-account page(s) from the stack (#585).", dropped);
            }
            catch (Exception ex)
            {
                Logging.error("W14: could not route to the welcome screen: " + ex.GetType().Name);
            }
        }

        public void onDeleteAccount(object sender, EventArgs<bool> e)
        {
            bool succeeded = e.Value;
            if (!succeeded)
            {
                return;
            }
            if (deleteInFlight)
            {
                return;
            }
            deleteInFlight = true;

            // The wipe and goToWelcome run on the main thread and must stay there: IxianHandler.shutdown() calls
            // HomePage.stop(), which changes the view tree, and goToWelcome changes the navigation. On the main thread
            // BeginInvokeOnMainThread runs its action at once; from another thread it posts it.
            MainThread.BeginInvokeOnMainThread(() =>
            {
                MainThread.BeginInvokeOnMainThread(() =>
                {
                try
                {
                    wipeEverything();
                }
                catch (Exception ex)
                {
                    Logging.error("W14: account wipe threw: " + ex.GetType().Name);
                }
                finally
                {
                    // After a throw too: the user lands on the welcome page, and that is the confirmation. No alert, and
                    // nothing here reads the account again.
                    goToWelcome();
                }
                });
            });
        }

        /* Delete account: everything goes; the caller then shows the welcome page. The order is part of the work:
         * first the push to the page, then the network and the node are stopped BEFORE a file is deleted, then the chain
         * caches, the account data, the wallet, the preferences and the stores beside them. Each step has its own try,
         * here or inside the method that it calls: one failure must not skip the rest, and a new step needs one of the
         * two. A log line holds the type of the exception only (a path can hold an address or a file name). */
        private void wipeEverything()
        {
            // 0. The app's keys of the WebView store (spixi.* and the one key of the scanner), first: the push needs this
            // page alive. NO platform file separates one SPIXI SHELL from another, so this page clears the keys of all; a
            // page with a store of its own would need its own step here. On Android the mini-app WebView has DOM storage
            // off (DomStorageEnabled), and on iOS its data store is in memory only (a NonPersistentDataStore).
            try { Utils.sendUiCommand(this, "wipeLocalState"); } catch (Exception ex) { Logging.error("wipe: local state push threw: " + ex.GetType().Name); }

            // 1. stop everything that holds files open. The wipe pauses the two client managers, the connections that this app
            // makes; Node.connectToNetwork resumes them for the next account.
            try { NetworkClientManager.pause(); } catch (Exception ex) { Logging.error("wipe: network pause threw: " + ex.GetType().Name); }
            try { StreamClientManager.pause(); } catch (Exception ex) { Logging.error("wipe: stream pause threw: " + ex.GetType().Name); }
            try { IxianHandler.shutdown(); } catch (Exception ex) { Logging.error("wipe: shutdown threw: " + ex.GetType().Name); }

            // 2. the chain caches. The two stores are stopped here too, before their folders are deleted: step 1 does
            // not stop them when the node did not run.
            try { PendingTransactions.clear(); } catch (Exception ex) { Logging.error("wipe: pending tx threw: " + ex.GetType().Name); }
            try { Node.storage.stopStorage(); } catch (Exception ex) { Logging.error("wipe: block storage stop threw: " + ex.GetType().Name); }
            try { Node.activityStorage.stopStorage(); } catch (Exception ex) { Logging.error("wipe: activity storage stop threw: " + ex.GetType().Name); }
            try { Node.storage.deleteData(); } catch (Exception ex) { Logging.error("wipe: block storage threw: " + ex.GetType().Name); }
            try { Node.activityStorage.deleteData(); } catch (Exception ex) { Logging.error("wipe: activity storage threw: " + ex.GetType().Name); }
            try { Node.tiv.clearCache(); } catch (Exception ex) { Logging.error("wipe: tiv threw: " + ex.GetType().Name); }

            // 3. the account. Each call in its own try: one open file must not skip the friend list.
            try { IxianHandler.localStorage.deleteAllAvatars(); } catch (Exception ex) { Logging.error("wipe: avatars threw: " + ex.GetType().Name); }
            try { IxianHandler.localStorage.deleteAccountFile(); } catch (Exception ex) { Logging.error("wipe: account file threw: " + ex.GetType().Name); }
            // What a restore writes outside Core's own folders goes too: the named files of the user folder, the
            // folder of the unpacked archive, the folder where a restore put the account of before, and (below) the
            // Acc root with the folders of contacts that are in no friend list.
            WipeRest.namedFiles(Config.spixiUserFolder, Config.walletFile, type => Logging.error("wipe: restore leftover threw: " + type));   // and the last account backup
            foreach (string staleDir in new[] { "tmp_zip", LaunchPage.RestoreStashFolder })
            {
                try { string sd = Path.Combine(Config.spixiUserFolder, staleDir); if (Directory.Exists(sd)) { Directory.Delete(sd, true); } } catch (Exception ex) { Logging.error("wipe: restore scratch threw: " + ex.GetType().Name); }
            }
            // The contact lists that a restore kept go with the account, by their exact names (S20GRules), then their
            // parent when it is empty. Not behind a switch: a folder kept while the switch was on must not stay.
            foreach (string keptDir in S20GRules.keptFolders(Config.spixiUserFolder))
            {
                try { Directory.Delete(keptDir, true); } catch (Exception ex) { Logging.error("wipe: kept contact list threw: " + ex.GetType().Name); }
            }
            try { string kp = Path.Combine(Config.spixiUserFolder, S20GRules.KeptParent); if (Directory.Exists(kp) && !Directory.EnumerateFileSystemEntries(kp).Any()) { Directory.Delete(kp, false); } } catch (Exception ex) { Logging.error("wipe: kept parent threw: " + ex.GetType().Name); }
            try { IxianHandler.localStorage.deleteAllDownloads(); } catch (Exception ex) { Logging.error("wipe: downloads threw: " + ex.GetType().Name); }   // the type only: an IOException holds the path (a file name from a peer)
            // The installed mini apps are account data too: removed after the stop of step 1, before the wallet.
            try { Node.MiniAppManager.removeAllApps(); } catch (Exception ex) { Logging.error("wipe: mini apps threw: " + ex.GetType().Name); }
            try { CoreStreamProcessor.deletePendingMessages(); } catch (Exception ex) { Logging.error("wipe: pending messages threw: " + ex.GetType().Name); }
            try { FriendList.deleteEntireHistory(); } catch (Exception ex) { Logging.error("wipe: history threw: " + ex.GetType().Name); }
            try { FriendList.deleteAccounts(); } catch (Exception ex) { Logging.error("wipe: accounts threw: " + ex.GetType().Name); }
            try { FriendList.clear(); } catch (Exception ex) { Logging.error("wipe: friend list threw: " + ex.GetType().Name); }
            // What mini apps stored, first the copy in memory (its write loop would put it back), and the folders of chats, own voice
            // recordings and mini-app data: also what belongs to a contact or an app that is in no list now.
            try { Node.MiniAppStorage.forget(); } catch (Exception ex) { Logging.error("wipe: mini app storage threw: " + ex.GetType().Name); }
            WipeRest.accountFolders(Config.spixiUserFolder, type => Logging.error("wipe: an account folder threw: " + type));
            try { string accRoot = Path.Combine(Config.spixiUserFolder, "Acc"); if (Directory.Exists(accRoot)) { Directory.Delete(accRoot, true); } } catch (Exception ex) { Logging.error("wipe: Acc root threw: " + ex.GetType().Name); }
#if IOS
            // The copy of the contact list for the notification extension goes too, AFTER FriendList.clear(): a sync
            // that still runs then finds an empty list.
            try { Spixi.SPushPrefsShare.clear(); } catch (Exception ex) { Logging.error("wipe: push store threw: " + ex.GetType().Name); }
#endif

            // 4. the wallet — file, list, balances (the balances too: a restore in this process adds the same address again)
            try
            {
                var ws = IxianHandler.getWalletStorage();
                if (ws != null && !ws.deleteWallet())
                {
                    Logging.error("wipe: deleteWallet returned false");
                }
            }
            catch (Exception ex) { Logging.error("wipe: deleteWallet threw: " + ex.GetType().Name); }
            WipeRest.walletCopies(Config.spixiUserFolder, Config.walletFile, type => Logging.error("wipe: a copy of the wallet file threw: " + type));   // Core keeps some beside it
            try { IxianHandler.wallets.Clear(); } catch (Exception ex) { Logging.error("wipe: wallet list threw: " + ex.GetType().Name); }
            try { IxianHandler.balances.Clear(); } catch (Exception ex) { Logging.error("wipe: balances threw: " + ex.GetType().Name); } WebViewStoreWipe.run();   // after the wallet: the WebView store folder this run does not use
            // The node goes back to the launch flow: with the counter at 0, App.EnsureNodeRunning does not start it.
            Node.startCounter = 0;

            // 5. every native preference — a fresh-install state
            try { Preferences.Default.Clear(); } catch (Exception ex) { Logging.error("wipe: preferences threw: " + ex.GetType().Name); }
            WalletPassStore.clear();   // the secure store is its own container: Clear() above does not reach it
            SpixiFlags.leaveDevMode();   // developer mode is gone with the preferences, and this process goes on: off now, not at the next start
            try { SRequestIgnore.clear(); } catch (Exception ex) { Logging.error("wipe: ignore list threw: " + ex.GetType().Name); }   // the copy in memory too
            try { SSightingStore.clear(); } catch (Exception ex) { Logging.error("wipe: sightings threw: " + ex.GetType().Name); }   // the copy in memory too
            try { SReactionFlags.clearAll(); } catch (Exception ex) { Logging.error("wipe: reaction flags threw: " + ex.GetType().Name); }
            try { SAppDeclines.clearAll(); } catch (Exception ex) { Logging.error("wipe: app declines threw: " + ex.GetType().Name); }   // the copy in memory too
            try { SThreads.forget(null); SAppJoins.clearAll(); SVoicePlayed.clearAll(); SPhotoGroups.clearAll(); SLocalOnlyStore.clearAll(); } catch (Exception ex) { Logging.error("wipe: app joins / voice played threw: " + ex.GetType().Name); }
            try { SContacts.deleteAllSentCopies(); } catch (Exception ex) { Logging.error("wipe: sent copies threw: " + ex.GetType().Name); }   // my kept copies of sent files
            ChatMediaStore.wipe();   // every kept thumbnail and peaks file, of every account. AFTER step 4: with no wallet in the list, a decode that still runs writes nothing
            try { CoreMessageWriter.arrivals.clear(); } catch (Exception ex) { Logging.error("wipe: arrivals threw: " + ex.GetType().Name); } forgetChatsInMemory(); forgetCacheCopies(); SPushService.forgetAccount();   // then SettingsPage.Forget.cs. forgetAccount is LAST: it writes marks into the preferences that step 5 emptied
        }

        /** The stored values of the three Privacy switches (onLoad; each word sends back its own). */
        private void pushPrivacySwitches()
        {
            Utils.sendUiCommand(this, "setReadReceipts", SPrivacyPrefs.readReceipts.ToString());
            Utils.sendUiCommand(this, "setTypingIndicators", SPrivacyPrefs.typingIndicators.ToString());
            Utils.sendUiCommand(this, "setHideOnline", SPrivacyPrefs.hideOnline.ToString());
        }

        /// <summary>The list of declined requests as ONE argument, joined by commas (an address holds no comma). A throw
        /// leaves the page with its last list.</summary>
        private void pushIgnoredRequests()
        {
            try
            {
                Utils.sendUiCommand(this, "setIgnoredRequests", string.Join(",", SRequestIgnore.list()));
            }
            catch (Exception ex)
            {
                Logging.warn("setIgnoredRequests push failed: " + ex.GetType().Name);
            }
        }

        /* The account data of a wipe as one list. Nothing calls it: wipeEverything runs these steps itself. Tests read
         * this method by its head and its lines (scripts/smoke-test.mjs, pins-revfix12, pins-photo1a): take it out only
         * together with them. */
        private void wipeAccountData()
        {
            IxianHandler.localStorage.deleteAllAvatars();
            IxianHandler.localStorage.deleteAccountFile();
            IxianHandler.localStorage.deleteAllDownloads();
            CoreStreamProcessor.deletePendingMessages();
            FriendList.deleteEntireHistory();
            FriendList.deleteAccounts();
            FriendList.clear();
            SRequestIgnore.clear();   // a declined requester belongs to the account that declined
            SSightingStore.clear();   // a sighting belongs to the account that made it
            SReactionFlags.clearAll();   // so does a reaction mark
            SAppDeclines.clearAll();   // and a declined app invite
            SThreads.forget(null); SAppJoins.clearAll(); SVoicePlayed.clearAll(); SPhotoGroups.clearAll();
            SContacts.deleteAllSentCopies();   // my kept copies of sent files: no history names them now
            ChatMediaStore.wipe();   // and every kept thumbnail and peaks file
            CoreMessageWriter.arrivals.clear(); forgetChatsInMemory();   // every kept arrival; then SettingsPage.Forget.cs
        }

        /* Delete all history, or all downloads, behind the lock page: the form of ixian:deletea (LockPage(true), then
         * authSucceeded). Only an answer of true acts; a cancel changes nothing. A second word while a lock page for it is
         * up is ignored. The latch is a time, not a flag: a lock page that went away with no answer blocks the word for
         * DeleteLockLatchMs at most, and a present that throws clears it. A throw in the work is caught (the type only).
         * Downloads: the list is sent again after the delete, with no new scan (the Downloads screen asked for it before
         * the lock; a page that is not on its Downloads screen drops it). */
        private long historyLockUp = 0;   // when the lock page for ixian:deleteh went up; 0 = none (UI thread only)
        private long downloadsLockUp = 0;   // the same for ixian:deleted
        private const long DeleteLockLatchMs = 120000;

        private void deleteAllBehindLock(bool history)
        {
            long upAt = history ? historyLockUp : downloadsLockUp;
            if (upAt != 0 && Environment.TickCount64 - upAt < DeleteLockLatchMs)
            {
                Logging.warn("SettingsPage: a delete-all lock is already up - the verb is ignored");
                return;
            }
            if (history) { historyLockUp = Environment.TickCount64; } else { downloadsLockUp = Environment.TickCount64; }
            var lockPage = new LockPage(true);
            lockPage.authSucceeded += (s, e) =>
            {
                if (history) { historyLockUp = 0; } else { downloadsLockUp = 0; }
                if (e == null || !e.Value)
                {
                    return;
                }
                MainThread.BeginInvokeOnMainThread(() =>
                {
                    MainThread.BeginInvokeOnMainThread(() =>
                    {
                        try
                        {
                            if (history)
                            {
                                onDeleteHistory();
                            }
                            else
                            {
                                onDeleteDownloads();
                                loadDownloads(false);
                            }
                        }
                        catch (Exception ex)
                        {
                            Logging.error("SettingsPage: delete-all after the lock threw (" + ex.GetType().Name + ")");
                        }
                    });
                });
            };
            try
            {
                pushModalLoaded(lockPage);   // loads the lock page, then presents it on the root navigation
            }
            catch (Exception ex)
            {
                if (history) { historyLockUp = 0; } else { downloadsLockUp = 0; }
                Logging.error("SettingsPage: the delete-all lock did not present (" + ex.GetType().Name + ")");
            }
        }

        public void onDeleteHistory()
        {
            FriendList.deleteEntireHistory();
            SReactionFlags.clearAll();   // every conversation is gone, and so is every reaction mark
            SAppDeclines.clearAll();   // and every declined app invite
            SThreads.forget(null); SAppJoins.clearAll(); SVoicePlayed.clearAll(); SPhotoGroups.clearAll();
            SContacts.deleteAllSentCopies();   // my kept copies of sent files: no history names them now
            ChatMediaStore.wipe();   // every kept thumbnail and peaks file
            CoreMessageWriter.arrivals.clear(); forgetChatsInMemory();   // every kept arrival; then SettingsPage.Forget.cs
            /* The page drops the keys that it keeps for each conversation (removeHistoryResult). This delete is for every
             * conversation, so the address is empty, and this page's handler sweeps all of them. The contacts stay, and
             * so does what the page keeps for a contact. The page is not popped (an alert follows), so the push arrives. */
            try { Utils.sendUiCommand(this, "removeHistoryResult", "", "ok"); } catch (Exception) { }
            // The chat list must drop the rows whose history is gone: the next refresh of Home does it.
            UIHelpers.shouldRefreshContacts = true;
            // And every live chat page shows its history again, which is empty now.
            foreach (var chat_page in Utils.getChatPages())
            {
                chat_page.loadCleared(); chat_page.pushVoiceRecAsItIs();
            }
            displaySpixiAlert(SpixiLocalization._SL("settings-deletedh-title"), SpixiLocalization._SL("settings-deletedh-text"), SpixiLocalization._SL("global-dialog-ok"));
        }

        // The file name of a download word. It is taken from the RAW address and unescaped exactly ONE time (%xx only),
        // not from the decoded address: that one is form-decoded ('+' is a space there), and the name must be the one
        // that the page showed. The page sends the name with encodeURIComponent: the two halves belong together. The
        // decoded address is the fallback when the raw one does not start with the word, or when the unescape fails.
        // TransferManager.resolveDownloadPath still checks the result.
        private static string downloadNameFromUrl(string raw_url, string decoded_url, string prefix)
        {
            if (raw_url != null && raw_url.StartsWith(prefix, StringComparison.Ordinal))
            {
                try
                {
                    return Uri.UnescapeDataString(raw_url.Substring(prefix.Length));
                }
                catch (Exception ex)
                {
                    Logging.warn("Could not unescape a download file name: " + ex.GetType().Name);   // the type only: the message can hold the name
                }
            }
            return decoded_url.Substring(prefix.Length);
        }

        // Sends the list of downloads to this page: name, creation time, size. No Downloads folder = the empty list.
        // rescan = build the index of senders again (the list was asked for); after a delete the index is used again.
        private volatile bool downloadsSendersReady = false;   // the sender scan of THIS screen has answered
        private int downloadsScreen = 0;   // a late answer of an earlier screen's scan does not count (UI thread only)

        private void loadDownloads(bool rescan = true)
        {
            if (rescan)
            {
                downloadsSendersReady = false;
                downloadsScreen++;
            }
            int screen = downloadsScreen;
            Utils.sendUiCommand(this, "clearFiles");

            if (!Directory.Exists(TransferManager.downloadsPath))
            {
                return;
            }

            // Newest first (EnumerateFiles gives no order), with the size as the last argument. Then, off the UI thread,
            // the sender of each file as ONE push (DownloadsIndex).
            List<(string path, long ctime, long size)> files = new List<(string, long, long)>();
            foreach (var path in Directory.EnumerateFiles(TransferManager.downloadsPath))
            {
                long size = 0;
                try { size = new FileInfo(path).Length; } catch (Exception) { }
                // seconds since 1970: the page formats the time, in the language of the app
                files.Add((path, new DateTimeOffset(File.GetCreationTime(path)).ToUnixTimeSeconds(), size));
            }
            foreach (var f in files.OrderByDescending(x => x.ctime))
            {
                Utils.sendUiCommand(this, "addFile", Path.GetFileName(f.path), f.ctime.ToString(System.Globalization.CultureInfo.InvariantCulture), f.size.ToString(System.Globalization.CultureInfo.InvariantCulture));
            }
            if (files.Count > 0)
            {
                SettingsPage page = this;
                List<string> paths = files.Select(x => x.path).ToList();
                if (!rescan)
                {
                    if (downloadsSendersReady)   // before the scan answers, the index is that of the screen before: send nothing
                    {
                        pushDownloadSenders(paths, screen);   // off the UI thread, one snapshot
                    }
                    return;
                }
                System.Threading.Tasks.Task.Run(() =>
                {
                    try
                    {
                        if (DownloadsIndex.build() == null)
                        {
                            return;   // a newer build of the index took over: that one sends
                        }
                        DownloadsIndex.pushJson(paths, out string json, out string avatars);   // one snapshot, off the UI thread
                        MainThread.BeginInvokeOnMainThread(() =>
                        {
                            if (screen != page.downloadsScreen)
                            {
                                return;   // the scan of an earlier screen: this screen's own scan answers
                            }
                            page.downloadsSendersReady = true;
                            Utils.sendUiCommand(page, "setDownloadSenders", json);
                            Utils.sendUiCommand(page, "setDownloadAvatars", avatars);   // right after the senders
                        });
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("loadDownloads: the sender scan failed (" + ex.GetType().Name + ")");   // the type only
                    }
                });
            }
        }

        /** After a delete (no new scan): senders and avatars from ONE snapshot of the index, made off the UI thread, sent
         *  on the main thread only if the screen is still this one. */
        private void pushDownloadSenders(List<string> paths, int screen)
        {
            SettingsPage page = this;
            System.Threading.Tasks.Task.Run(() =>
            {
                try
                {
                    DownloadsIndex.pushJson(paths, out string json, out string avatars);
                    MainThread.BeginInvokeOnMainThread(() =>
                    {
                        if (screen != page.downloadsScreen || !page.downloadsSendersReady)
                        {
                            return;
                        }
                        Utils.sendUiCommand(page, "setDownloadSenders", json);
                        Utils.sendUiCommand(page, "setDownloadAvatars", avatars);   // right after the senders
                    });
                }
                catch (Exception ex)
                {
                    Logging.warn("loadDownloads: the sender push failed (" + ex.GetType().Name + ")");   // the type only
                }
            });
        }

        public void onDeleteDownloads()
        {
            try
            {
                TransferManager.resetIncomingTransfers();
                TransferManager.deleteAllPartFiles();   // the part files of unfinished downloads go too (not counted)
                int file_count = 0;
                foreach (var file in Directory.EnumerateFiles(Path.Combine(Config.spixiUserFolder, "Downloads")))
                {
                    File.Delete(file);
                    SingleChatPage.noteFileDeleted();   // for each file: a chat load that checks during the loop checks its rows again
                    file_count++;
                }
                displaySpixiAlert(SpixiLocalization._SL("settings-deletedd-title"), string.Format(SpixiLocalization._SL("settings-deletedd-text"), file_count), SpixiLocalization._SL("global-dialog-ok"));
            }
            catch (Exception e)
            {
                Logging.error("Exception while deleting downloads: " + e);
                displaySpixiAlert(SpixiLocalization._SL("settings-deleted-error-title"), SpixiLocalization._SL("settings-deleted-error-text"), SpixiLocalization._SL("global-dialog-ok"));
            }
            ChatMediaStore.wipe();   // what was kept from the files goes (all, or some before a failure); the rest is made again
            SingleChatPage.noteFileDeleted();   // a chat load that runs now checks its file rows again (after a failure too)
        }

        public async Task onChangeAvatarAsync(object sender, EventArgs e)
        {
            SpixiImageData? spixi_img_data = await SFilePicker.PickImageAsync();
            if (spixi_img_data == null)
                return;

            Stream? stream = spixi_img_data.stream;
            if (stream == null)
                return;          

            var file_path = Path.Combine(IxianHandler.localStorage.avatarsPath, "avatar-tmp.jpg");
            try
            {
                byte[] image_bytes = null;
                using (MemoryStream ms = new MemoryStream())
                {
                    stream.CopyTo(ms);
                    stream.Close();
                    image_bytes = SFilePicker.ResizeImage(ms.ToArray(), 960, 960, 80);
                    if (image_bytes == null)
                    {
                        return;
                    }
                }

                FileStream fs = new FileStream(file_path, FileMode.OpenOrCreate, FileAccess.Write);
                fs.Write(image_bytes, 0, image_bytes.Length);
                fs.Close();
            }
            catch (Exception ex)
            {
                await displaySpixiAlert(SpixiLocalization._SL("intro-new-avatarerror-title"), ex.ToString(), SpixiLocalization._SL("global-dialog-ok"));
                return;
            }

            Utils.sendUiCommand(this, "loadAvatar", Utils.imageToDataUri(file_path));
            Node.changedSettings = true;
        }

        // Applies the avatar image once the user chooses to Save changes
        public void applyAvatar()
        {
            var file_path = IxianHandler.localStorage.getOwnAvatarPath(false);
            var source_file_path = Path.Combine(IxianHandler.localStorage.avatarsPath, "avatar-tmp.jpg");

            // Check if the source file exists before proceeding
            if (!File.Exists(source_file_path))
            {
                return;
            }

            // Remove the avatar image first
            if (File.Exists(file_path))
            {
                File.Delete(file_path);
            }

            File.Copy(source_file_path, file_path);

            // Delete the temporary avatar image if the copy was successfull
            if (File.Exists(file_path))
            {
                File.Delete(source_file_path);
            }

            FriendList.broadcastAvatarChange();
            // After the contacts were told: the small picture is made one time, off the main thread (warmSelfAvatar),
            // then every live chat gets it. A failure here never breaks the save.
            try
            {
                SingleChatPage.warmSelfAvatar();
                foreach (var chat_page in Utils.getChatPages()) chat_page.onSelfAvatarChanged();
            }
            catch (Exception e)
            {
                Logging.warn("applyAvatar: telling the chats failed (" + e.GetType().Name + ")");   // a type only
            }
        }

        public void onRemoveAvatar()
        {
            if (IxianHandler.localStorage.deleteOwnAvatar())
            {
                Utils.sendUiCommand(this, "showRemoveAvatar", "0");
                Utils.sendUiCommand(this, "loadAvatar", Utils.imageToDataUri(IxianHandler.localStorage.getOwnAvatarPath()));
                Node.changedSettings = true;
                try
                {
                    foreach (var chat_page in Utils.getChatPages()) chat_page.onSelfAvatarChanged();   // my avatar is gone: every live chat is told
                }
                catch (Exception e)
                {
                    Logging.warn("onRemoveAvatar: telling the chats failed (" + e.GetType().Name + ")");   // a type only
                }
            }
        }

        protected override bool OnBackButtonPressed()
        {
            Utils.sendUiCommand(this, "onBack");
            return true;
        }
    }
}