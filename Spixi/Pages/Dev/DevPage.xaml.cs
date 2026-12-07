using IXICore.Meta;                                   // #321: Logging (sendlog failure path)
using Microsoft.Maui.ApplicationModel.DataTransfer;   // #321: Share.RequestAsync (log share sheet)
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using Microsoft.Maui.Storage;                         // ★ S11 C (#1262): Preferences (the flash switches)
using SPIXI.Meta;
using System;
using System.IO;
using System.Web;

namespace SPIXI
{
    [XamlCompilation(XamlCompilationOptions.Compile)]
    public partial class DevPage : SpixiContentPage
    {
        public DevPage()
        {
            InitializeComponent();

            NavigationPage.SetHasNavigationBar(this, false);

            loadPage(webView, "dev.html");
        }

        public override void recalculateLayout()
        {
            ForceLayout();
        }

        protected override void OnAppearing()
        {
            base.OnAppearing();

            onLoad();
        }


        protected override void OnDisappearing()
        {
            webView = null;
            base.OnDisappearing();
        }

        private void onNavigating(object sender, WebNavigatingEventArgs e)
        {
            string current_url = HttpUtility.UrlDecode(e.Url);
            e.Cancel = true;

            if (onNavigatingGlobal(current_url))
            {
                return;
            }

            if (current_url.StartsWith("ixian:onload", StringComparison.Ordinal))
            {
                onLoad();
            }
            else if (current_url.Equals("ixian:sendlog", StringComparison.Ordinal))
            {
                // #321 (R5 parity, Damir 2026-08-10): legacy dev mode could SEND the
                // log. Mobile/Catalyst = OS share sheet with the file attached;
                // Windows = a "Save as" dialog (★ S15 O-19: was a silent write into
                // Downloads). C# names every path itself — nothing WebView-supplied
                // touches the filesystem (§3). ★ S15 O-19: refused unless dev mode is on.
                onSendLog();
            }
            else if (current_url.Equals("ixian:back", StringComparison.Ordinal))
            {
                onBack();
            }
            else if (current_url.Equals(S17MomentRules.DevResetVerb, StringComparison.Ordinal))
            {
                /* ★ S18 D3 (#1312 rule 1, P28, dev surface): `ixian:devmoments:reset` (exact, no argument) — Developer › Reset
                 * moment sheets: SMoments.resetForDev clears the three seen keys + the session bits. Dev mode on, or nothing. */
                try
                {
                    if (Preferences.Default.Get("devMode", false)) SMoments.resetForDev();
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: moments reset failed: " + ex.GetType().Name);
                }
            }
            else if (current_url.StartsWith("ixian:devflash:s20size:", StringComparison.Ordinal))
            {
                /* ★ S20 E (#1312 rule 1, P29, dev surface): `ixian:devflash:s20size:<0|1>` — SpixiFlags.S20FileSize (the file size
                 * in both directions); the S16 switches' rules exactly: dev mode on and "0" / "1", or nothing is stored; acts
                 * at the next start. */
                try
                {
                    if (Preferences.Default.Get("devMode", false)
                        && S16PassRules.parseFlagTail(current_url.Substring("ixian:devflash:s20size:".Length), out int value))
                    {
                        Preferences.Default.Set(SpixiFlags.S20FileSizeKey, value);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: flag switch failed: " + ex.GetType().Name);
                }
                pushFlagsDev();
            }
            else if (current_url.StartsWith("ixian:devflash:s20g:", StringComparison.Ordinal))
            {
                /* ★ S20G #46 r1 (A-4, #1312 rule 1, P30, dev surface): `ixian:devflash:s20g:<0|1>` — SpixiFlags.S20G (Account
                 * closes the open chat, the restore keeps the replaced contacts + asks first); the s20size switch's rules
                 * exactly: dev mode on and "0" / "1", or nothing is stored; acts at the next start. */
                try
                {
                    if (Preferences.Default.Get("devMode", false)
                        && S16PassRules.parseFlagTail(current_url.Substring("ixian:devflash:s20g:".Length), out int value))
                    {
                        Preferences.Default.Set(SpixiFlags.S20GKey, value);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: flag switch failed: " + ex.GetType().Name);
                }
                pushFlagsDev();
            }
            else if (current_url.StartsWith("ixian:devflash:v1ixihelp:", StringComparison.Ordinal))
            {
                /* ★ V1A-M M1 (#1312 rule 1, P31, dev surface): `ixian:devflash:v1ixihelp:<0|1>` — SpixiFlags.V1IxiHelp (the
                 * "What is IXI?" moment); the s20g switch's rules exactly: dev mode on and "0" / "1", or nothing is stored;
                 * acts at the next start. */
                try
                {
                    if (Preferences.Default.Get("devMode", false)
                        && S16PassRules.parseFlagTail(current_url.Substring("ixian:devflash:v1ixihelp:".Length), out int value))
                    {
                        Preferences.Default.Set(SpixiFlags.V1IxiHelpKey, value);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: flag switch failed: " + ex.GetType().Name);
                }
                pushFlagsDev();
            }
            else if (safetySwitchKey(current_url, out string safetyKey, out string safetyTail))
            {
                /* ★ Session Safety (#1312 rule 1, P33–P37, dev surface): `ixian:devflash:<name>:<0|1>` for the six names in
                 * SafetyRules.DevSwitchNames (safeappid · safestorage · safepick · nativeconfirm · historylock · winappmarker) —
                 * the v1hints switch's rules exactly: dev mode on and "0" / "1", or nothing is stored; acts at the next start. */
                try
                {
                    if (Preferences.Default.Get("devMode", false) && S16PassRules.parseFlagTail(safetyTail, out int value))
                    {
                        Preferences.Default.Set(safetyKey, value);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: flag switch failed: " + ex.GetType().Name);
                }
                pushFlagsDev();
            }
            else if (PerfB1Rules.devSwitchVerb(current_url, out int perfIndex, out string perfTail))
            {
                /* ★ perfb1 (#1312 rule 1 / #1478, P38–P41, dev surface): `ixian:devflash:<name>:<0|1>` for the four names in
                 * PerfB1Rules.DevSwitchNames (warmidle · sparerearm · sparekeep · noemptydetail) → SpixiFlags.PerfB1DevKeys —
                 * the safety switches' rules exactly: dev mode on and "0" / "1", or nothing is stored; acts at the next start.
                 * No push of its own in this batch (the bridge is frozen): the echo is the existing pushFlagsDev. */
                try
                {
                    if (Preferences.Default.Get("devMode", false) && perfIndex < SpixiFlags.PerfB1DevKeys.Length
                        && S16PassRules.parseFlagTail(perfTail, out int value))
                    {
                        Preferences.Default.Set(SpixiFlags.PerfB1DevKeys[perfIndex], value);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: flag switch failed: " + ex.GetType().Name);
                }
                pushFlagsDev();
            }
            else if (current_url.StartsWith("ixian:devflash:v1hints:", StringComparison.Ordinal))
            {
                /* ★ V1A-M M2 (#1312 rule 1, P31, dev surface): `ixian:devflash:v1hints:<0|1>` — SpixiFlags.V1Hints (the word
                 * tips); the same rules: dev mode on and "0" / "1", or nothing is stored; acts at the next start. */
                try
                {
                    if (Preferences.Default.Get("devMode", false)
                        && S16PassRules.parseFlagTail(current_url.Substring("ixian:devflash:v1hints:".Length), out int value))
                    {
                        Preferences.Default.Set(SpixiFlags.V1HintsKey, value);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: flag switch failed: " + ex.GetType().Name);
                }
                pushFlagsDev();
            }
            else if (current_url.StartsWith("ixian:devflash:s17m:", StringComparison.Ordinal))
            {
                /* ★ S17 F (#1312 rule 1, P28, dev surface): `ixian:devflash:s17m:<0|1>` — SpixiFlags.S17Moments (the Moment
                 * sheets); the same rules: dev mode on and "0" / "1", or nothing is stored; acts at the next start. */
                try
                {
                    if (Preferences.Default.Get("devMode", false)
                        && S16PassRules.parseFlagTail(current_url.Substring("ixian:devflash:s17m:".Length), out int value))
                    {
                        Preferences.Default.Set(SpixiFlags.S17MomentsKey, value);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: flag switch failed: " + ex.GetType().Name);
                }
                pushFlagsDev();
            }
            else if (current_url.StartsWith("ixian:devflash:s17:", StringComparison.Ordinal))
            {
                /* ★ S17 (#1312 rule 1, P26, dev surface): `ixian:devflash:s17:<0|1>` — SpixiFlags.S17Bridge (What's new + the bar
                 * ink); the S16 switches' rules exactly: dev mode on and "0" / "1", or nothing is stored; acts at the next start. */
                try
                {
                    if (Preferences.Default.Get("devMode", false)
                        && S16PassRules.parseFlagTail(current_url.Substring("ixian:devflash:s17:".Length), out int value))
                    {
                        Preferences.Default.Set(SpixiFlags.S17BridgeKey, value);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: flag switch failed: " + ex.GetType().Name);
                }
                pushFlagsDev();
            }
            else if (current_url.StartsWith("ixian:devflash:securepass:", StringComparison.Ordinal)
                || current_url.StartsWith("ixian:devflash:mediagate:", StringComparison.Ordinal))
            {
                /* ★ S16 (#1312 rule 1, dev surface, the devflash verb's own tail): `ixian:devflash:<securepass|mediagate>:<0|1>`
                 * — the SpixiFlags switches (1 = the S16 path ON, the default). Exactly "0" or "1" and dev mode on, or nothing
                 * is stored; then echo. SpixiFlags reads them ONCE per start, so a change acts at the NEXT start. */
                bool secure = current_url.StartsWith("ixian:devflash:securepass:", StringComparison.Ordinal);
                string prefix = secure ? "ixian:devflash:securepass:" : "ixian:devflash:mediagate:";
                try
                {
                    if (Preferences.Default.Get("devMode", false)
                        && S16PassRules.parseFlagTail(current_url.Substring(prefix.Length), out int value))
                    {
                        Preferences.Default.Set(secure ? SpixiFlags.SecureWalletPassKey : SpixiFlags.MediaInputGateKey, value);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: flag switch failed: " + ex.GetType().Name);
                }
                pushFlagsDev();
            }
            else if (current_url.StartsWith("ixian:devflash:container:", StringComparison.Ordinal))
            {
                /* ★ S14 (#1282, dev surface, the devflash verb's own tail): `ixian:devflash:container:<clip|shadow|none>` — the
                 * Android overlay-stage container probe. One of three fixed words (S11ChatRules.parseContainerVerb) and dev mode
                 * on, or nothing is stored; then echo. Its own int preference; the flash bits are untouched.
                 * #46 fix r1 (R1 MINOR-1/-2) — what None does, for the walk sheet: it acts ONLY on an overlay that slides in (chat
                 * info, the mobile subscreens); every other stage keeps the clip. ⚠ Probe-only hazard: a None stage is input-live
                 * while it stages invisibly and while it closes (a tap can land on it), and a None chat info does not ride the
                 * chat → group swap (it closes first, the pre-#1283 way). Leave the switch on Clip outside a measure run. */
                try
                {
                    if (Preferences.Default.Get("devMode", false)
                        && S11ChatRules.parseContainerVerb(current_url.Substring("ixian:devflash:container:".Length), out int mode))
                    {
                        Preferences.Default.Set(S11ChatRules.ContainerPrefKey, mode);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: container switch failed: " + ex.GetType().Name);
                }
                pushContainerDev();
            }
            else if (SwitchRowRules.devSwitchVerb(current_url, out string rowKey, out string rowTail))
            {
                /* `ixian:devflash:<name>:<0|1>` for the names of SwitchRowRules.Rows → the key of the same row;
                 * no earlier branch takes one of the names. The safety switches' rules exactly: dev mode on and "0" / "1", or
                 * nothing is stored; acts at the next start. The echo is the existing pushFlagsDev (its second argument). */
                try { if (Preferences.Default.Get("devMode", false) && S16PassRules.parseFlagTail(rowTail, out int value)) Preferences.Default.Set(rowKey, value); }
                catch (Exception ex) { Logging.warn("DevPage: flag switch failed: " + ex.GetType().Name); }
                pushFlagsDev();
            }
            else if (current_url.StartsWith("ixian:devflash:", StringComparison.Ordinal))
            {
                /* ★ S11 C (#1262, 🟡 new verb, dev surface): `ixian:devflash:<candidate|grounds|input>:<0|1>` — the 10-FLASH
                 * probe switches (1 = that action OFF). Exact grammar (S11ChatRules.applyFlashVerb) and dev mode on, or
                 * nothing is stored; then echo the stored positions. One int preference; fixed words only. */
                try
                {
                    int stored = Preferences.Default.Get(S11ChatRules.FlashPrefKey, 0);
                    if (Preferences.Default.Get("devMode", false)
                        && S11ChatRules.applyFlashVerb(current_url.Substring("ixian:devflash:".Length), stored, out int next))
                    {
                        Preferences.Default.Set(S11ChatRules.FlashPrefKey, next);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("DevPage: flash switch failed: " + ex.GetType().Name);
                }
                pushFlashDev();
            }
            else if (current_url.Trim().StartsWith("file:", StringComparison.OrdinalIgnoreCase))
            {
                // allow normal navigation only for local files
                e.Cancel = false;
                return;
            }
            e.Cancel = true;
        }

        private void onNavigated(object sender, WebNavigatedEventArgs e)
        {
            // Deprecated due to WPF, use onLoad
        }

        private void onLoad()
        {
            // #321: declare the sendlog verb BEFORE the log lands (dev.html rebuilds
            // its screen with the Send button when the cap arrives; an old shell
            // ignores the unknown push).
            Utils.sendUiCommand(this, "setCaps", "sendlog");
            pushFlashDev();   // ★ S11 C (#1262): the flash switches' positions
            pushContainerDev();   // ★ S14 (#1282): the overlay-container probe (Android only)
            pushFlagsDev();   // ★ S16 (#1312): the SpixiFlags switches (stored values; they act at the next start)
            // ★ S18 D3: the Reset moment sheets row shows only for an exe that has `ixian:devmoments:reset` (no dead row)
            Utils.sendUiCommand(this, "setCaps", "devmoments");

            string srcLogPath = Path.Combine(Config.spixiUserFolder, "ixian.log");
            string destLogPath = Path.Combine(Config.spixiUserFolder, "ixian.log.tmp");
            /* ★ #1153 (#46 r1 C-n3): onLoad runs on EVERY OnAppearing (also the return from a call over this modal). A
             * file error here (the log locked or rotating) was an uncaught exception on the UI thread — a candidate for
             * the Windows UnhandledException break. Log its type only and show no log rather than crash. */
            string logContents = "";
            try
            {
                if (File.Exists(destLogPath))
                {
                    File.Delete(destLogPath);
                }

                File.Copy(srcLogPath, destLogPath);
                logContents = File.ReadAllText(destLogPath);
                File.Delete(destLogPath);
            }
            catch (Exception ex)
            {
                Logging.warn("DevPage: log read failed: " + ex.GetType().Name);
            }

            Utils.sendUiCommand(this, "setLog", logContents);
            // Execute timer-related functionality immediately
            updateScreen();
        }

        /** ★ S11 C (#1262, 🟡 new push): the 10-FLASH switch positions ("1,1,1" = the defaults). `window.setFlashDev` = a
         *  guarded reference: an older dev shell without the handler ignores it (executeUiCommand: not a function). */
        private void pushFlashDev()
        {
            int bits = 0;
            try
            {
                bits = Preferences.Default.Get(S11ChatRules.FlashPrefKey, 0);
            }
            catch (Exception)
            {
            }
            Utils.sendUiCommand(this, "window.setFlashDev", S11ChatRules.flashSwitchesArg(bits));
        }

        /** ★ S14 (#1282): the overlay-container mode as a fixed word (clip | shadow | none). Android only — it acts nowhere
         *  else, so no other platform shows the row (the "no dead switch" rule). Guarded reference like setFlashDev. */
        private void pushContainerDev()
        {
#if ANDROID
            int mode = 0;
            try
            {
                mode = Preferences.Default.Get(S11ChatRules.ContainerPrefKey, 0);
            }
            catch (Exception)
            {
            }
            Utils.sendUiCommand(this, "window.setContainerDev", S11ChatRules.containerWord(mode));
#endif
        }

        /** ★ S16 (#1312, 🟡 new push): the STORED SpixiFlags switches "<securepass 0|1>,<mediagate 0|1>" (absent = 1). What
         *  acts in THIS run is SpixiFlags (read at start); the row says a change acts after a restart. Guarded reference. */
        private void pushFlagsDev()
        {
            int sp = 1, mg = 1, sb = 1, sm = 1, fs = 1, sg = 1;
            int vi = 1, vh = 1;   // ★ V1A-M M1 / M2
            try
            {
                sp = Preferences.Default.Get(SpixiFlags.SecureWalletPassKey, 1);
                mg = Preferences.Default.Get(SpixiFlags.MediaInputGateKey, 1);
                sb = Preferences.Default.Get(SpixiFlags.S17BridgeKey, 1);
                sm = Preferences.Default.Get(SpixiFlags.S17MomentsKey, 1);
                fs = Preferences.Default.Get(SpixiFlags.S20FileSizeKey, 1);
                sg = Preferences.Default.Get(SpixiFlags.S20GKey, 1);
                vi = Preferences.Default.Get(SpixiFlags.V1IxiHelpKey, 1);
                vh = Preferences.Default.Get(SpixiFlags.V1HintsKey, 1);
            }
            catch (Exception)
            {
            }
            // ★ S17: a third digit (the S17 bridge); an older dev.html reads the first two only
            // ★ S17 F: a fourth digit (the Moment sheets); an older dev.html reads what it knows
            Utils.sendUiCommand(this, "window.setFlagsDev", (sp == 0 ? "0" : "1") + "," + (mg == 0 ? "0" : "1") + "," + (sb == 0 ? "0" : "1") + "," + (sm == 0 ? "0" : "1"));
            /* ★ S20 E (P29): the S20 switch rides its OWN guarded push "<s20size 0|1>" — dev.html's setFlagsDev regex is
             * anchored at four digits, so a fifth would hide the whole card; a shell without the handler ignores this push
             * (executeUiCommand: not a function). The dev.html row is a request (S20 S report). */
            Utils.sendUiCommand(this, "window.setFlagsDevS20", fs == 0 ? "0" : "1");
            // ★ S20G #46 r1 (A-4, P30): the S20G switch, its own guarded push the same way (an older dev.html ignores it)
            Utils.sendUiCommand(this, "window.setFlagsDevS20G", sg == 0 ? "0" : "1");
            // ★ V1A-M (P31): the two V1A-M switches, their own guarded push "<ixihelp 0|1>,<hints 0|1>" after the S20G one (an
            //   older dev.html ignores it)
            Utils.sendUiCommand(this, "window.setFlagsDevV1", V1AMRules.devFlagsArg(vi, vh));
            // ★ Session Safety (P33–P37): the six safety switches, their own guarded push after the V1A-M one (an older dev.html
            //   ignores it)
            int xi = 1, xs = 1, xp = 1, xc = 1, xh = 1, xw = 1;
            // the SwitchRowRules rows ride the second argument, one 0|1 per row (absent = the default, NetPauseFlags.rowAbsent; positionsArg catches each read: a
            //   read that throws = 1)
            string rows = SwitchRowRules.positionsArg(k => Preferences.Default.Get(k, NetPauseFlags.rowAbsent(k)));
            try
            {
                xi = Preferences.Default.Get(SpixiFlags.SafeAppIdKey, 1);
                xs = Preferences.Default.Get(SpixiFlags.SafeStorageKey, 1);
                xp = Preferences.Default.Get(SpixiFlags.SafePickKey, 1);
                xc = Preferences.Default.Get(SpixiFlags.NativeConfirmKey, 1);
                xh = Preferences.Default.Get(SpixiFlags.HistoryLockKey, 1);
                xw = Preferences.Default.Get(SpixiFlags.WinAppMarkerKey, 1);
            }
            catch (Exception)
            {
            }
            Utils.sendUiCommand(this, "window.setFlagsDevSafety", SafetyRules.devFlagsArg(xi, xs, xp, xc, xh, xw), rows);
        }

        /** ★ Session Safety (P33–P37): `ixian:devflash:<name>:<tail>` for a name in SafetyRules.DevSwitchNames → the matching
         *  SpixiFlags key (same order) and the tail; any other verb → false. */
        private static bool safetySwitchKey(string url, out string key, out string tail)
        {
            string[] keys = { SpixiFlags.SafeAppIdKey, SpixiFlags.SafeStorageKey, SpixiFlags.SafePickKey,
                SpixiFlags.NativeConfirmKey, SpixiFlags.HistoryLockKey, SpixiFlags.WinAppMarkerKey };
            for (int i = 0; i < SafetyRules.DevSwitchNames.Length && i < keys.Length; i++)
            {
                string prefix = "ixian:devflash:" + SafetyRules.DevSwitchNames[i] + ":";
                if (url.StartsWith(prefix, StringComparison.Ordinal))
                {
                    key = keys[i];
                    tail = url.Substring(prefix.Length);
                    return true;
                }
            }
            key = "";
            tail = "";
            return false;
        }

        // #321 (R5 parity): share/save the CURRENT log. The share copy is a stable
        // C#-named snapshot (spixi-log.txt — .txt so mail/share targets accept it;
        // overwritten per send, never deleted mid-share: the sheet reads it async).
        private async void onSendLog()
        {
            try
            {
                /* ★ S15 (O-19, #1293): the log leaves the device ONLY from dev mode. `ixian:dev` opens this page with no
                 * dev-mode test and the ten-tap gate lives in the home shell, so C# asks its own record of that gate — the
                 * "devMode" preference HomePage writes on ixian:enableDevMode / ixian:disableDevMode — before any copy. */
                if (!S15SecRules.devLogExportAllowed(Preferences.Default.Get("devMode", false)))
                {
                    Logging.warn("DevPage: sendlog refused, dev mode is off");
                    return;
                }
                string srcLogPath = Path.Combine(Config.spixiUserFolder, "ixian.log");
                string shareLogPath = Path.Combine(Config.spixiUserFolder, "spixi-log.txt");
                File.Copy(srcLogPath, shareLogPath, true);
#if WINDOWS
                /* Desktop dial (Damir 2026-08-10): SAVE, not share. ★ S15 (O-19, #1293): the user picks the destination in
                 * the FileSaver "Save as" dialog — the app's one Windows save helper (SFileOperations.saveAs: share-tolerant
                 * open, the dialog on the UI thread; the backup and the photo Save use it) — never a silent copy into
                 * Downloads. Saved = the dialog was the confirmation (the backup's precedent); a cancel says nothing; a
                 * failure keeps saveAs's own toast and type-only warn. */
                await Spixi.SFileOperations.saveAs(shareLogPath);
#else
                await Share.RequestAsync(new ShareFileRequest
                {
                    Title = "Spixi log",
                    File = new ShareFile(shareLogPath)
                });
#endif
            }
            catch (Exception e)
            {
                Logging.error("Exception in onSendLog: " + e);
            }
        }

        // Executed every second
        public override void updateScreen()
        {

        }

        private void onBack()
        {
            Navigation.PopModalAsync();
        }

        protected override bool OnBackButtonPressed()
        {
            onBack();

            return true;
        }
    }
}