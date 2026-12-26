using IXICore;
using IXICore.Meta;
using IXICore.Network;
using IXICore.Streaming;
using Microsoft.Maui.ApplicationModel;    // MainThread (★ S14 #46 r1 NIT-9: Browser.Default left with the openLink branch, #1285)
using Microsoft.Maui.ApplicationModel.DataTransfer;   // #455 G5: Share.RequestAsync (HomePage:10 precedent)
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
using System.Linq;                 // ★ #593: NavigationStack is IReadOnlyList<Page>, whose Contains is Enumerable's — and this project sets <ImplicitUsings>disable</ImplicitUsings>, so it must be imported by hand (47 other files already do)
using System.Net;                 // ⚠ sweep A-7: the openLink branch no longer decodes (★ S14 #1285: the branch is gone). WebUtility was this file's only System.Net user. The import stays until a build can prove it is safe to delete.
using System.Threading.Tasks;
using System.Web;

namespace SPIXI
{
    [XamlCompilation(XamlCompilationOptions.Compile)]
    public partial class SettingsPage : SpixiContentPage
    {
        /* ★ S17 (#1339): 0 = the page surface decides the bar ink; 1 = the About header, 2 = the Contributors header is under
         * the status bar (ixian:topsurface:*). Reset on every load (a fresh document starts on the hub). */
        private int topSurfaceKind = 0;

        protected override string systemBarSurfaceColorString()
        {
            string? c = SpixiFlags.S17Bridge ? S17Rules.topSurfaceColor(topSurfaceKind, ThemeManager.getResolvedAppearanceName() == "light") : null;
            return c ?? base.systemBarSurfaceColorString();
        }

        string selectedLanguage = null;
        ThemeAppearance selectedAppearance = ThemeAppearance.automatic;

        bool lockEnabled = false;

        // Unit 2 (#240, reshaped #245): true when HomePage hosts this page as the
        // Account PEER PANE (wide window, spans the grid minus the rail strip)
        // instead of a full-window takeover. Display-only: the shell hides its own
        // rail, renders the hub in the LIST-column slot (masterWidth, pushed as
        // setPaneMetrics so it aligns with the native chats column) and opens
        // sublevels in the detail region. Fields (not one-shots) so the
        // language-change reload's re-onLoad re-pushes them.
        bool paneMode = false;
        double masterWidth = 0;

        // #315: HomePage's park/re-present guard reads the hosting mode — a parked
        // NON-pane page must never be re-presented into a WIDE window (and vice versa).
        public bool isPaneMode { get { return paneMode; } }

        /* ★ #1080 F7: a pane-built Account page follows the window across the breakpoint — narrow shows the
         * full-window layout (the shell's own rail), wide the pane again. Only a page BUILT as a pane ever
         * carries the stage margin that brings it here; `paneMode` stays the construction truth (it routes
         * the BackupPage column), this only moves what the shell draws. */
        // (#46 r1) the LAST width state, so a reload's onLoad pushes the truth (not the construction mode)
        // and a resize that does not cross the breakpoint pushes nothing.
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

        /* ★ S17 F (#1340, #46 security r1, 🟡 NEW push `openScreen`): open Settings ON one screen — today only "privacy" (the
         * chat's auto-download offer). The id is C#'s own constant; the shell accepts the exact id only. A live Settings page
         * gets the push at once; a new one at its load. */
        private static string pendingScreen = "";
        private static long pendingScreenAt = 0;   // #46 security r2 NIT-1: a pending screen older than 15 s is dropped (a refused push)
        private bool shellLoaded = false;
        /* ★ S20I (P32): true while this Account page is really on screen — set by HomePage.onOverlayPresented (the fresh
         * present AND the parked re-present), cleared by HomePage.onOverlayClosed (#46 r1: a closed page is parked HIDDEN).
         * The phone warms Account HIDDEN at start (warmParkedOverlay), so a load alone is not "the user opened Account":
         * the address moment (S20IRules) is granted only on a page the user sees. The legacy push fallback never sets it
         * (fails closed: no moment there). */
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

        // #334 iOS-61: the Account peer tab draws its OWN bottom-nav replica
        // (settings.html) — it was blind to unread because the count was only
        // ever pushed to the home WebView. This override rides the EXISTING tick
        // plumbing for free: presented → HomePage.OnUpdateUI ticks the top
        // overlay; parked → no ticks (hidden, fine); warm re-present →
        // representParkedOverlay calls updateScreen() = instant refresh, no
        // staleness window. VALUE-latched deliberately — NOT the SingleChatPage
        // edge-latch, whose number is documented-dishonest (chat.html:2745).
        // Known dial (DECISIONS #334): getUnreadMessageCount is mute-BLIND while
        // the home badge is mute-aware (CH4 FE-interim) → the two can differ
        // while a muted chat holds unread; accepted until CH4 lands C#-side.
        int lastPushedUnread = -1;
        public override void updateScreen()
        {
            base.updateScreen();

            int unread = SChatPrefs.unreadTotalForBadge();   // ★ CH4 (Session AD): mute-aware, one predicate
            if (unread != lastPushedUnread)
            {
                Utils.sendUiCommand(this, "setUnreadIndicator", unread.ToString());
                lastPushedUnread = unread;
            }
        }

#if SPIXI_DEV_COEXIST
        /// <summary>★ Session I ②: `ixian:devseed` / `ixian:devunseed` — no payload; the
        /// status pushed back is a fixed English sentence (dev-only, #301 precedent).</summary>
        private bool handleDevSeedVerb(string current_url)
        {
            bool seed = current_url.Equals("ixian:devseed", StringComparison.Ordinal);
            // ★ Session J: the count dial — `ixian:devseed:heavy` (10 × 1000 + 40 × 40); the bare verb stays light
            bool heavy = current_url.Equals("ixian:devseed:heavy", StringComparison.Ordinal);
            bool unseed = current_url.Equals("ixian:devunseed", StringComparison.Ordinal);
            if (!seed && !heavy && !unseed)
            {
                return false;
            }
            SDevSeedGuard.Shared.tryStart(unseed, s => Utils.sendUiCommand(this, "setDevSeed", s), () =>   // ONE gate for the three verbs: a press while a run holds it starts nothing (Utils/SDevSeedGuard.cs)
            {
                string status;
                try { status = unseed ? SDevSeed.unseed() : SDevSeed.seed(heavy ? "heavy" : "light"); }
                catch (Exception ex) { status = (unseed ? "Remove" : "Seed") + " failed: " + ex.GetType().Name; Logging.error("[DEVSEED] " + ex.GetType().Name); }   // ★ #46 r1 S-1: the TYPE only — an IO message holds a full path
                return status;   // the guard pushes it with setDevSeed, after its in-progress text
            });
            return true;
        }
#endif

        private void onLoad()
        {
            // #334 loop MINOR-1: every ixian:onload = a FRESH document (reloadAllPages
            // on the OS theme flip reboots the shell with its badge state gone) — the
            // value latch must reset or the unread badge stays silently absent until
            // the count CHANGES.
            lastPushedUnread = -1;
            exitLatchTick = 0;   // ★ S14 #46 r1 (MIN-1): a fresh document may exit again

            // Unit 2 (#240): tell the shell it is pane-hosted BEFORE the data burst —
            // all onLoad pushes coalesce ahead of the overlay present, so the pane
            // lays out master-detail before it ever becomes visible.
            if (paneMode)
            {
                Utils.sendUiCommand(this, "setPaneMode", windowWide ? "1" : "0");   // #1080 F7 (#46 r1): a reload in a narrow window stays narrow
                if (masterWidth > 0)
                {
                    // #245: hub column width = native list column − rail (invariant digits)
                    Utils.sendUiCommand(this, "setPaneMetrics", masterWidth.ToString("0", System.Globalization.CultureInfo.InvariantCulture));
                }
            }

            // #242 (S14): this build dispatches ixian:apply (save WITHOUT popping) —
            // declare it so the shell's Save stays on the page + toasts instead of
            // falling back to the frozen persist-and-pop.
            // #243: + backupInline — ixian:backupAccount/backupWallet are forwarded
            // below, so the shell renders Backup as a SUBLEVEL instead of pushing
            // BackupPage over itself.
            // Q1-② (#267, S16a): + downloadsInline — the downloads list/open/delete
            // verbs are dispatched HERE (loadDownloads/openDownload/deleteDownload),
            // so the shell renders Downloads as a true hub SUBLEVEL instead of the
            // #265 full-window DownloadsPage takeover.
            // ★★ Session Q (#804): these three caps were ALWAYS pushed on every form
            // factor — this line sits outside the `if (paneMode)` block above, and
            // always has. Only the SHELL gated the inline route on paneMode, so
            // mobile pushed three pages and paid three cold WebView boots for them
            // (#803: 12.19 % janky frames on an account with no data at all). The
            // shell now routes inline wherever the cap is present. Nothing changed
            // here; the comments did, because they described a pane-only route that
            // no longer exists.
            // iOS-20 (#283, S7 LANDED): + encpass — ixian:encpass is dispatched below
            // (→ EncryptionPassword, the redesigned settings_encryption.html lock
            // shell), so the hub shows the Change-wallet-password row. An old exe
            // never pushes the cap → the row stays hidden (no dead tap).
            // #341 (Damir F5 item (a)): + encpassInline — ixian:changepass: is dispatched
            // below, so the shell renders Change password as a true hub SUBLEVEL instead of
            // the EncryptionPassword page covering the whole Account. An old exe
            // never pushes this cap, so a new shell falls back to ixian:encpass.
            // ★ Session Q (#804): mobile takes the inline route too. The password
            // transport is unchanged — same frozen verb, same delimiter, same
            // cancel-first navigation — but the form now lives in a document that
            // PARKS instead of a page that is popped and disposed.
            // ⚠ SAY THE COST OUT LOUD (the loop's auditor B): closing the Account used
            // to destroy that WebView, so closeSublevelOverlays was a C#-side BELT
            // under the shell's own scrub. On the phone route there is no belt left —
            // the shell's releaseEncpass IS the guarantee, on every leave path, and
            // this file cannot enforce it. Two smoke pins run the built shell and
            // assert the scrub behaviourally (#804 PIN 5 / 5b) precisely because a
            // comment here could not. Desktop has shipped this same property since
            // #341; the phone is new.
            // ★ NOTIF-2 (Damir's 2026-08-21 block): + globalNotifications. The
            // Notifications SCREEN and its hub row have been built since #147 and gated on
            // this exact capability, which the production shell has never set — a screen
            // that has shipped DARK for months (createNotificationsScreen,
            // settings-screens.js:551-582; the hub row, settings-shell.js:793-797). The
            // same gate hides the "In-app sounds" switch, which is why the notifications
            // block and the sound-effects block are one wiring job.
            // ★ PA1 (#525): + paymentAuth — the "Confirm payments" toggle. The verb
            // persists immediately; setPaymentAuth below seeds the switch position.
            // ★ W-g (Damir F5 2026-08-23, items 18-19; amends #525): NOT on Windows.
            // SPayments.confirmAndAuth returns before the biometric gate on WinUI
            // (Plugin.Fingerprint is skipped there — the LockPage:382 rule), so the
            // toggle changes nothing on that platform. A no-op switch is a lie; the cap
            // is withheld and the shell never renders the row. Android/iOS keep it.
            // ★ #978 (#970): + ignoredRequests — the Declined-requests sublevel (the un-block path).
            string caps = "settingsApply,backupInline,downloadsInline,encpass,encpassInline,globalNotifications,ignoredRequests,callRingtone";   // ★ E-W4: + callRingtone (this exe handles ixian:callRingtone)
            if (SPayments.paymentAuthSupported())
            {
                caps += ",paymentAuth";
            }
            // ★★ P2 (#708): + pushProvider — ONLY where a push provider exists (Windows and Mac
            // Catalyst carry a stub SPushService: the W-g rule, a no-op switch is a lie) and with
            // the switch PushRowFlags ON (PushRowRules: the row is out of v1). The shell never
            // renders the row without this cap.
            if (PushRowRules.capGiven(SPushService.pushProviderSupported(), PushRowFlags.On))
            {
                caps += ",pushProvider";
            }
            // ★ S8 (#1234): the three Privacy switches — this exe handles ixian:readReceipts / typingIndicators / hideOnline
            // (kept ABOVE photoPreviews: pins-s4/nav.mjs reads photoPreviews as the last cap before the dev cap)
            caps += ",readReceipts,typing,hideOnline";
            // ★ S11 C (#1262): the Privacy "Download photos automatically" row — this exe handles ixian:photoAutoDl.
            caps += ",photoAutoDl";
            // ★ S12 B (#1267): the About "Rate Spixi" row — this exe handles ixian:rating:yes. ONLY where a store page
            // exists (Android, iOS): elsewhere the shell never renders the row (the W-g rule: no row that does nothing).
            // (kept ABOVE hints: pins-s11/a-cs.mjs reads hints directly above photoPreviews, and pins-s4/nav.mjs photoPreviews last before dev)
            if (Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.Android
                || Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.iOS)
            {
                caps += ",rate";
            }
            // ★ S11 A (#1262): the "Tips on the Chats screen" switch — this exe handles ixian:hintsoff (setHintsOff seeds it).
            // (kept ABOVE photoPreviews: pins-s4/nav.mjs reads photoPreviews as the last cap before the dev cap)
            caps += ",hints";
            // ★ #1133 (A5 #1124): the Privacy "Show photo previews in chats" row — this exe handles ixian:photoPreviews.
            caps += ",photoPreviews";
            // ★ S17 (#1338 / #1339, P26): the About "What's new" row (setWhatsNew + ixian:whatsnew:done) and the bar ink under a
            // full-bleed header (ixian:topsurface:*) — flag SpixiFlags.S17Bridge. (Kept ABOVE the dev cap: pins-s4/nav.mjs.)
            if (SpixiFlags.S17Bridge)
            {
                caps += ",whatsnew,topsurface";
            }
            // ★ S17 F (#1340, P28): the AI translation moment (setMoments + momentAnswer, ixian:moment:lang:<code>) — flag S17Moments
            if (SpixiFlags.S17Moments)
            {
                caps += ",moments";
                // ★ S20I (P32): the "How people find you" moment on the Account hub's first ON-SCREEN open — every account, once (S20IRules)
                if (SpixiFlags.S20AddrHelp)
                {
                    caps += ",addrhelp";
                }
            }
            topSurfaceKind = 0;   // ★ S17 (#1339): a fresh document starts on the hub (its own surface)
            /* ★ S9 (Session AD): the Developer row. The cap is granted ONLY while dev mode
             * is on (HomePage's 10-tap toggle persists `devMode`) — the row renders where
             * the affordance already exists, and never for a user who has not opted in. */
            if (Preferences.Default.Get("devMode", false))
            {
                caps += ",dev";
            }
            caps += mediaWordCap(); Utils.sendUiCommand(this, "setCaps", caps);   // the MediaWord partial: the word mediaAutoOn / mediaAutoOff of the stored picture setting (none with its switch OFF)
            HomePage.pushWhatsNewTo(this);       // ★ S17 (#1338): the About row's "New" badge (no-op with the flag OFF)
            SMoments.pushTo(this);               // ★ S17 F (#1340): the moment state (a pending language asks; no-op with the flag OFF)
            BackupPage.pushBackupStatus(this);   // ★ S2 (Session AD): the Backup row's status
            pushIgnoredRequests();               // ★ #978: the Declined-requests list
            pushPendingScreen();                 // ★ S17 F (#1340): a screen another page asked for (openAt)

            // ★ NOTIF-2: the current values, so the switches render in the right position
            // rather than at the component defaults. Three bools, one push each — the
            // house grammar for this page.
            Utils.sendUiCommand(this, "setNotifEnabled", SNotificationPrefs.notificationsEnabled.ToString());
            Utils.sendUiCommand(this, "setNotifSenderName", SNotificationPrefs.showSenderName.ToString());
            Utils.sendUiCommand(this, "setNotifSounds", SNotificationPrefs.inAppSounds.ToString());
            Utils.sendUiCommand(this, "setCallRingtone", SNotificationPrefs.callRingtone.ToString());   // ★ E-W4 (🟡 new push; an older shell ignores it)
            Utils.sendUiCommand(this, "setPhotoPreviews", SChatPrefs.photoPreviews.ToString());   // ★ #1133 (🟡 new push): seed the Privacy switch
            Utils.sendUiCommand(this, "setHintsOff", SHints.off.ToString());   // ★ S11 A (#1262, 🟡 new push): seed the hints switch (True = hints OFF)
            pushPrivacySwitches();   // ★ S8 (#1234): seed the three Privacy switches
            Utils.sendUiCommand(this, "setPhotoAutoDl", SAutoDownload.setting);   // ★ S11 C (#1262, 🟡 new push): seed the auto-download row
            if (PushRowRules.capGiven(SPushService.pushProviderSupported(), PushRowFlags.On))
            {
                Utils.sendUiCommand(this, "setNotifPushProvider", SNotificationPrefs.pushProviderEnabled.ToString());   // P2 (#708): seed the switch
            }
            if (SPayments.paymentAuthSupported())
            {
                Utils.sendUiCommand(this, "setPaymentAuth", SPayments.paymentAuthEnabled().ToString());   // PA1 (#525) · W-g: no seed where there is no row
            }

            Utils.sendUiCommand(this, "setNickname", IxianHandler.localStorage.nickname);
            selectedAppearance = ThemeManager.getActiveAppearance();
            int activeAppearanceIdx = (int)selectedAppearance;
            Utils.sendUiCommand(this, "setAppearance", activeAppearanceIdx.ToString());

            if (Preferences.Default.ContainsKey("lockenabled"))
            {
                lockEnabled = (bool)Preferences.Default.Get("lockenabled",false);
            }
            Utils.sendUiCommand(this, "setLockEnabled", lockEnabled.ToString());

            // S4: app version for the About row (mirrors LaunchPage:33)
            Utils.sendUiCommand(this, "setVersion", Config.version);
#if SPIXI_DEV_COEXIST
            // ★ Session I ②: dev builds only — the About screen renders the seed-harness card
            // once this lands (Utils/SDevSeed.cs; store builds have no symbol and no push).
            Utils.sendUiCommand(this, "setDevSeed", SDevSeedGuard.Shared.watch(s => Utils.sendUiCommand(this, "setDevSeed", s)) ?? SDevSeed.status());
#endif

            // S1: own IDENTITY address for the add-me QR/address block — PLAIN form, like
            // the legacy share verb (HomePage:322), NOT the ExtendedAddress payment form
            // (its _suffix encodes the OfflineTag payment flag; wallet-receive only)
            Utils.sendUiCommand(this, "setAddress", IxianHandler.getWalletStorage().getPrimaryAddress().ToString());

            // S3: current language for the Language row. N4 (#379, loop r1
            // MINOR-3): push the RESOLVED code SpixiLocalization actually loaded,
            // not the raw preference — a persisted variant culture ("it-ch")
            // otherwise puts a raw-code row + false languagePending hint on the
            // picker while the app runs it-it. resetLanguage() has already loaded
            // the preference by the time this pushes.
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

            Utils.sendUiCommand(this, "loadAvatar", Utils.imageToDataUri(filePath));   // X1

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

#if SPIXI_DEV_COEXIST
            /* ★ Session I ② — the seed harness verbs (Utils/SDevSeed.cs). Dev builds only: the
             * symbol, this dispatch, the About card and the setDevSeed push exist together or
             * not at all. A separate statement, not a branch of the chain below — tree-sitter
             * (cs-syntax-check) cannot parse a preprocessor block between else-ifs. */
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
            /* ★ S9 (Session AD): the Developer row → DevPage, the SAME page and push HomePage's
             * topbar action opens (HomePage `ixian:dev`). Equals, not StartsWith: `ixian:devseed`
             * (the SPIXI_DEV_COEXIST harness above) must never fall into this branch. */
            else if (current_url.Equals("ixian:dev", StringComparison.Ordinal))
            {
                if (Preferences.Default.Get("devMode", false))
                {
                    /* ★ #46 loop (auditor B, M1 + the break-my-verdict round): SettingsPage
                     * is ALWAYS overlay-presented (#225) and an overlay page is not in the
                     * navigation tree — ITS OWN `Navigation.PushModalAsync` queues a modal
                     * nobody ever shows, silently. The first repair pushed DevPage as a
                     * fourth overlay page and tripped #804 PIN 6 (a fourth cold WebView boot
                     * on the main thread must be argued for). It is not worth arguing for:
                     * DevPage is a MODAL everywhere else (HomePage's own ixian:dev), so it is
                     * presented the same way here — through the in-stack HomePage's
                     * navigation. DevPage's back (PopModalAsync) then works unchanged. */
                    HomePage.InstanceOrNull()?.Navigation.PushModalAsync(new DevPage());
                }
                else
                {
                    Logging.warn("ixian:dev refused: developer mode is off");
                }
            }
            /* ★ S11 (Session AD): the land-on-tab hand-off is a VERB — see HomePage.landOnTab.
             * ★ S14 (#1284): ONE verb = land AND the hand-off exit. The shell used to send
             * `ixian:landtab:<id>` then `ixian:handoff` (or `apply:` + `handoff`) one macrotask apart;
             * on the new phone the FIRST navigation never reached this handler (a later renderer
             * navigation superseded it while the browser main thread was busy) and the pane closed on
             * the 400 ms backstop without landing. Grammar: `ixian:landtab:<id>` (clean) or
             * `ixian:landtab:<id>:<nick>` (dirty) — id = the text before the FIRST ':' after the prefix,
             * the rest (may itself hold ':') = the nick, persisted through the apply path. An id outside
             * HomePage's fixed set is refused THERE (logged "other") and the exit still runs, so the user
             * is never stuck on Account. Order = the old three verbs': land, apply, hand-off. */
            else if (current_url.StartsWith("ixian:landtab:", StringComparison.Ordinal))
            {
                if (claimExit())   // ★ S14 #46 r1 (MIN-1): one exit per present
                {
                    string landRest = current_url.Substring("ixian:landtab:".Length);
                    int landSep = landRest.IndexOf(':');
                    string landId = landSep < 0 ? landRest : landRest.Substring(0, landSep);
                    HomePage.InstanceOrNull()?.landOnTab(landId);
                    if (landSep >= 0)
                    {
                        saveSettingsCore(landRest.Substring(landSep + 1));   // ★ S14 (#1284): the dirty half = onApplySettings
                    }
                    exitCleanup(true);
                }
            }
            else if (current_url.Equals("ixian:back", StringComparison.Ordinal)
                || current_url.Equals("ixian:handoff", StringComparison.Ordinal))
            {
                /* ★ Session I — L14 cover handshake: `ixian:handoff` is the Account → Contacts
                 * route. Same cleanup as ixian:back, but the pop waits for home.html's painted
                 * cover (SpixiContentPage.popOnCoverPainted — 400 ms backstop), so the chat list
                 * never shows through the gap [PAINTDIAG] measured (#731: 56/88 ms).
                 * ★ S14 (#1284): the body lives in exitCleanup, shared with ixian:landtab:. A current
                 * shell no longer sends ixian:handoff (landtab carries it, cap or no cap — #46 r1
                 * MIN-1); the branch stays for an older shell. */
                if (claimExit())   // ★ S14 #46 r1 (MIN-1)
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
                /* ★ #455 (G5, Damir on device: "the share icon copies instead of
                 * sharing"). It was never a regression and never a hit-area problem —
                 * the Account share button HAS NO NATIVE RUNG. Its ladder was
                 * navigator.share → clipboard, and Android's WebView does not implement
                 * the Web Share API, so the FIRST rung is missing on the only platform
                 * that matters and the clipboard was always the answer.
                 *
                 * The sibling shell got this right: home.html's wallet-receive Share
                 * falls back to `ixian:share`, and HomePage:748 dispatches it. Only the
                 * desktop gate was mirrored into settings.html, not the terminal rung.
                 *
                 * Same payload, provably: SettingsPage pushes the Account address with
                 * `setAddress` from getPrimaryAddress().ToString() (:143), which is the
                 * exact expression HomePage shares. There is no second address to get
                 * wrong. */
#if MACCATALYST
                if (MacShareFlags.NoItemsHandler) { _ = Spixi.SFileOperations.shareText(IxianHandler.getWalletStorage().getPrimaryAddress().ToString()); return; }
#endif
                Share.RequestAsync(new ShareTextRequest { Text = IxianHandler.getWalletStorage().getPrimaryAddress().ToString(), });
            }
            // ★ Batch C (#545) C2: `ixian:delete` (delete WALLET) is RETIRED — redundant next
            // to the full wipe below (#532, Damir). An old shell that still emits it gets the
            // same full wipe behind the same auth gate: there is no half-delete any more.
            else if (current_url.Equals("ixian:deletea", StringComparison.Ordinal)
                     || current_url.Equals("ixian:delete", StringComparison.Ordinal))
            {
                var lockPage = new LockPage(true);
                lockPage.authSucceeded += onDeleteAccount;
                pushModalLoaded(lockPage);   // #229 load-then-present; presents on root nav
            }
            else if (current_url.Equals("ixian:deleteh", StringComparison.Ordinal))
            {
                /* ★ Session Safety (S-6, P36): delete ALL history is as final as the account wipe, and the only thing in
                 * front of it was the shell's own JS sheet — a script in this WebView (Windows DevTools) could send the
                 * verb with no sheet at all. Flag ON: the deletea gate (LockPage(true), act on success only). OFF = at once. */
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
                HomePage.markWhatsNewSeen();   // ★ S17 (#1338, P26): opened from About — the same store as the auto-show
            }
            else if (current_url.StartsWith(S17Rules.TopSurfacePrefix, StringComparison.Ordinal))
            {
                /* ★ S17 (#1339, 🟡 NEW verb, P26): plain | about | contrib — the colour behind the status bar while a full-bleed
                 * header is under it (constants only, S17Rules.topSurfaceColor). An unknown tail is dropped. */
                if (SpixiFlags.S17Bridge && S17Rules.parseTopSurface(current_url, out int topKind) && topKind != topSurfaceKind)
                {
                    topSurfaceKind = topKind;
                    repaintOwnSystemBars();
                }
            }
            else if (current_url.Equals("ixian:deleted", StringComparison.Ordinal))
            {
                // ★ Session Safety (S-6, P36): delete ALL downloads — the same gate as ixian:deleteh above. OFF = at once.
                if (SafetyRules.needsLock(SpixiFlags.HistoryLock))
                {
                    deleteAllBehindLock(false);
                }
                else
                {
                    onDeleteDownloads();
                }
            }
            /* ★ S12 B (#1267): About › Rate Spixi — the HomePage rating grammar (HomePage `ixian:rating:` branch), the
             * "yes" half only: the store page for this platform (compile-time Config constants), through the one
             * external-open gate. Exact match (Ordinal Equals) — no other tail is read. It does NOT write the
             * `rating_action` preference: that is the nudge's state, and an About visit is voluntary. Other platforms
             * open nothing (and never get the `rate` cap, so the row is not there). Nothing is logged. */
            else if (current_url.Equals("ixian:rating:yes", StringComparison.Ordinal))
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
            else if (current_url.StartsWith("ixian:reportTranslation:", StringComparison.Ordinal))
            {
                /* ★ S9 A3 #1246 (🟡 NEW verb): the language note's "Report a translation problem" — a language CODE only;
                 * C# validates it and builds the mailto itself (Utils.openTranslationReport). Not the openLink path: no
                 * WebView-supplied link is opened. */
                Utils.openTranslationReport(current_url.Substring("ixian:reportTranslation:".Length));
            }
            /* ★ S14 (#1285): About / How-to link rows send a FIXED id, never a URL — security OURS-OPEN row 16
             * (docs/security-sweep-s13.md). The old `ixian:openLink:<url>` branch took the URL from the WebView
             * (only through the Utils.openExternal gate, but any script in this document could open any https
             * page); it is GONE from this page. C# owns the URLs (Config constants, aboutLinkUrl); an unknown id
             * is logged as a fixed word and ignored. Same sink as before: the one external-open gate. */
            else if (current_url.StartsWith("ixian:aboutLink:", StringComparison.Ordinal))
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
            else if (current_url.Equals("ixian:encpass", StringComparison.Ordinal))
            {
                // iOS-20 (#283, S7 LANDED): Change wallet password from the Account hub —
                // the redesigned settings_encryption.html shell on EncryptionPassword
                // (HomePage:517 precedent).
                // W7 (Damir F5, Windows: "hangs when I enter change password screen"):
                // it used to open PINNED TO COLUMN 1 (`paneMode ? 1 : -1`) — the #265 ②
                // Downloads bug exactly. The Account pane is FULL-SPAN minus the rail, so
                // a col-1 pin covered only its DETAIL region: the hub stayed visible and
                // LIVE, and every row the user then tapped opened its sublevel UNDER the
                // password pane. Nothing moved on screen ⇒ "the Account is dead", and only
                // a rail tab switch (HomePage:633 requestSettingsOverlayExit → the shell
                // exits → this page is disposed) ever cleared it. Now it inherits THIS
                // page's own stage inset and spans (column -1), i.e. it covers its opener
                // EXACTLY: a real takeover, no live-but-blind surface left beside it. The
                // rail keeps its #245 strip, so Account/Chats/… stay reachable, and the
                // exit sweep below closes this pane with the Account it belongs to.
                // Mobile (non-pane) is byte-identical: no overlay margin ⇒ Thickness.Zero.
                /* ★ Session Q (#804): a FALLBACK branch. The inline encpass sublevel
                   now serves every form factor, so a current shell never emits this
                   verb — only a shell/exe pair without the 'encpassInline' cap does.
                   ⚠ Do not delete it on the strength of "no shell emits it": that is
                   true and it is not the reason. The reason is the cap-less pair, and
                   it is the ONLY reason. An earlier draft of this comment also cited
                   HomePage's own ixian:encpass branch as a second caller — the loop's
                   auditor B checked and NO shell emits that one either, so it would
                   have justified this branch with a dead one (#772). */
                pushPageLoaded(new EncryptionPassword(), 4000, null, -1, null,
                    getOverlayStageMargin(this), revealDelayMs: 0);   // load-then-move (N3) · ★ Session K #766: a form, nothing pushed after onload → no hold
            }
            else if (current_url.StartsWith("ixian:changepass:", StringComparison.Ordinal))
            {
                // #341 (Damir F5 item (a)): the Account PANE renders Change password as an
                // in-hub SUBLEVEL (cap 'encpassInline'), so the form lives in THIS WebView
                // and there is no EncryptionPassword page to pop. Same frozen verb, same
                // delimiter and the same validation as EncryptionPassword.xaml.cs:53. Only
                // the answer differs: a setEncPassResult push, because inline there is no
                // page pop for the shell to read as success.
                //
                // ★ SECURITY — read before you touch this branch:
                //  · split_url[1] and [2] are PLAINTEXT wallet-password material. Never log
                //    them, never echo them back to the WebView, never widen this verb.
                //  · onNavigating cancels the navigation before any branch runs (#797), so
                //    the URL never becomes a session-history entry.
                //  · The shell scrubs its three fields on every leave path. This document
                //    outlives the screen, so an unscrubbed form keeps the values (#341).
                //  · Length must be EXACTLY 3. The shell already refuses a password that
                //    contains the delimiter, but a longer split would mean the delimiter
                //    got through, and writing split_url[2] then re-encrypts the wallet with
                //    a TRUNCATED password the user can never reproduce. Refuse instead.
                //  · ★ The try/catch is NOT optional (#341 audit MAJOR-1). It keeps a throw
                //    from writeWallet inside this branch, so the user still gets an answer
                //    and the page stays usable. ★★ AND IT IS THE ONLY THING THAT KEEPS
                //    BOTH PASSWORDS OUT OF ixian.log. iOSWebViewHandler's own catch logs
                //    navigationAction.Request.Url — the WHOLE URL — and DevPage renders
                //    that file and offers it through the share sheet. A managed exception
                //    raised in this branch unwinds through the Navigating subscriber into
                //    that catch REGARDLESS of e.Cancel, so cancelling first does not close
                //    this leg. (#804, the loop's auditor B: the sentence that stood here —
                //    "#797 closes that second leg for every branch by cancelling first" —
                //    was false, and it read as a licence to delete this try as redundant.
                //    #797 stops the WebView LOADING the URL; only the try stops the LOG.)
                //  · Everything that touches split_url lives INSIDE the try, so that the
                //    guard cannot be walked past by a statement added later.
                //    EncryptionPassword.xaml.cs states these two legs are kept in step;
                //    the Split used to sit outside the try here and inside it there.
                // "1" = changed · "0" = wrong current password · "2" = the request itself was
                // not usable. Separating "2" keeps the diagnosis honest: without it a payload
                // the shell should never send is reported as "wrong current password", and no
                // retry can ever succeed (#341 audit MINOR-2).
                string encResult = "2";
                try
                {
                    string[] split_url = current_url.Split(new string[] { "--1ec4ce59e0535704d4--" }, StringSplitOptions.None);
                    // ENC_MIN mirror (src/components/lock-shell.js:46). The shell gates this
                    // already, but the inline route removed the separate EncryptionPassword
                    // page, so C# must be able to refuse an empty or short password on its
                    // own. A wallet re-encrypted with "" is a silent security downgrade.
                    if (split_url.Length == 3 && split_url[2].Length >= 10)
                    {
                        if (IxianHandler.getWalletStorage().isValidPassword(split_url[1]))
                        {
                            IxianHandler.getWalletStorage().writeWallet(split_url[2]);
                            // ★ #341 review MAJOR-1 — CONFIRM the write instead of assuming it.
                            // writeWallet is called as a statement here and at every other site
                            // in this repo, so a failure reported by RETURN VALUE (not by an
                            // exception) would pass the try/catch unseen. Before this batch that
                            // was survivable: the wallet and the cached preference both stayed
                            // on the OLD password. Now the preference moves, so an unnoticed
                            // failure would lock the user out at the next cold start. Asking the
                            // storage whether the NEW password opens it is true either way, and
                            // it needs no knowledge of the return type (Ixian-Core is outside
                            // this repo — rule #215). 🟡 Confirm on device that this reports
                            // false after a failed write; the belt is cheap, not proven.
                            if (!IxianHandler.getWalletStorage().isValidPassword(split_url[2]))
                            {
                                Logging.error("Wallet password change did not take effect; the cached password was left unchanged.");
                                encResult = "2";
                            }
                            else
                            {
                            // ★ #341 audit MAJOR-2 — the wallet password is ALSO cached (★ S16: in
                            // WalletPassStore, not a plain preference), and Node.loadWallet reads it at every cold start
                            // (Node.cs:248-256). Re-encrypting the wallet without updating it
                            // means the next launch opens the wallet with the OLD password,
                            // fails, and drops the user on the retry view — "my account is
                            // gone". BackupPage.xaml.cs:153 encrypts the backup archive with
                            // the same preference, so a backup taken before the next restart
                            // needs one password for the archive and another for the wallet
                            // inside it: unrestorable. Create/restore/retry all set it
                            // (the create/restore/retry paths, all in LaunchPage since N75).
                            /* ★ S16 L8 (#1312): through the store, AFTER the isValidPassword(new) check above. A store
                             * failure here still answers "1": the wallet IS re-encrypted with the new password, so "2" /
                             * "not changed" would be false and a retry would fail on the old password. The failure is
                             * logged (inside write). ★ #46 r1 NIT-3: a failed set may leave the OLD value in the secure
                             * store, or the timed-out set may still land later; either way the next cold start opens with
                             * the new password (it landed) or shows the retry view, which asks the NEW password and stores
                             * it — never a lockout. A differing plaintext copy is removed (WalletPassStore.write). */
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
                    // NEVER log the URL or either password — only the exception itself.
                    // Same shape as the create/restore paths in LaunchPage.xaml.cs.
                    Logging.error("Exception occured while changing the wallet password: {0}", ex);
                    encResult = "2";
                }
                // No native alert on any outcome: the inline screen renders its own success
                // morph and its own error, so an alert would be a second, redundant
                // confirmation. EncryptionPassword keeps its alerts, because that page has
                // no inline error surface.
                Utils.sendUiCommand(this, "setEncPassResult", encResult);
            }
            else if (current_url.Equals("ixian:backup", StringComparison.Ordinal))
            {
                /* ★ Session Q (#804): a FALLBACK branch. S15 landed in #243 and the
                   inline Backup sublevel now serves every form factor, so a current
                   shell never emits this verb — only a shell/exe pair without the
                   'backupInline' cap does. The presentation below is left exactly as
                   it was for that case: #242 (Damir F5 issue 4) pinned it to the
                   detail column while the Account is a pane, so its back reveals the
                   Account again instead of a full-window takeover.
                   ⚠ Do not delete this branch. HomePage carries its OWN ixian:backup
                   branch for the backup NUDGE (HomePage.xaml.cs:884), which is a
                   different caller on a different page — BackupPage stays alive. */
                pushPageLoaded(new BackupPage(), 4000, null, paneMode ? 1 : -1);   // load-then-move (N3)
            }
            else if (current_url.Equals("ixian:downloads", StringComparison.Ordinal))
            {
                /* ★ Session Q (#804): a FALLBACK branch. S16a landed in #267 (the
                   loadDownloads/openDownload/deleteDownload trio directly below) and
                   the inline Downloads sublevel now serves every form factor, so a
                   current shell never emits this verb — only a shell/exe pair without
                   the 'downloadsInline' cap does.
                   The presentation is left as it was for that case: DownloadsPage is a
                   SEPARATE page with its own WebView, so it takes the FULL window in
                   both modes. #265 is why it is not pinned to column 1 — that pin
                   covered only the DETAIL region, the hub stayed tappable, and its
                   sublevels rendered UNDERNEATH ("account unresponsive"). */
                pushPageLoaded(DownloadsPage.create());   // ★ S9 A3 #1173 (8): a centred dialog on desktop (#265 holds: the scrim covers the hub)
            }
            else if (current_url.Equals("ixian:loadDownloads", StringComparison.Ordinal))
            {
                // Q1-② (#267, S16a): the Downloads SUBLEVEL requests the list into
                // THIS WebView (clearFiles + addFile per file, DownloadsPage parity).
                // Re-pushed after every deleteDownload so the shell list converges on
                // the filesystem truth. #804: every form factor takes this route now.
                loadDownloads();
            }
            else if (current_url.StartsWith("ixian:unignore:", StringComparison.Ordinal))
            {
                /* ★ #978 (#970): the un-block. The payload is an ADDRESS the shell got from
                 * this page's own setIgnoredRequests push; SRequestIgnore.remove parses it and
                 * touches only the app preference — no friend, no network, no file. The list is
                 * re-pushed either way, so a stale or malformed tap converges on the truth. */
                SRequestIgnore.remove(current_url.Substring("ixian:unignore:".Length));
                pushIgnoredRequests();
            }
            else if (current_url.StartsWith("ixian:openDownload:", StringComparison.Ordinal))
            {
                // Named openDownload/deleteDownload (NOT DownloadsPage's open:/delete:)
                // so a prefix match can never collide with this page's delete-account
                // family. resolveDownloadPath = the ..-traversal guard (security-review
                // MAJOR): WebView supplies a NAME; C# resolves + rejects escapes.
                string file_name = downloadNameFromUrl(e.Url, current_url, "ixian:openDownload:");
                string path = TransferManager.resolveDownloadPath(file_name);
                if (path != null && File.Exists(path))
                {
                    // Q1 review (#266/#267 loop): an in-use / permission-denied file must not
                    // throw out of the navigation handler.
                    try
                    {
                        SFileOperations.open(path);
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("Exception while opening a download: " + ex.GetType().Name);   // ★ #1107 gate: the type — the message can carry the path
                    }
                }
            }
            else if (current_url.StartsWith("ixian:showDownloadInChat:", StringComparison.Ordinal))
            {
                /* ★★ #1107 (5b e): "Show in chat". The WebView sends a NAME only; the SAME traversal guard as open/delete
                 * resolves it, and the sender comes from C#'s own index (DownloadsIndex) — no index entry, no jump. */
                string file_name = downloadNameFromUrl(e.Url, current_url, "ixian:showDownloadInChat:");
                string? path = TransferManager.resolveDownloadPath(file_name);
                DownloadSource? src = path != null ? DownloadsIndex.sourceOf(path) : null;
                if (src == null)
                {
                    Logging.warn("showDownloadInChat: no sender is known for this file");
                }
                else
                {
                    SingleChatPage.requestJump(src.friend, src.idHex, src.depth);
                    HomePage.Instance()?.exitAccountForChat();   // (#46 r3 R3-2) the conversation may already be open UNDER this pane (wide window)
                    HomePage.Instance()?.onChat(src.friend.walletAddress, null);
                }
            }
            else if (current_url.StartsWith("ixian:deleteDownload:", StringComparison.Ordinal))
            {
                string file_name = downloadNameFromUrl(e.Url, current_url, "ixian:deleteDownload:");
                string path = TransferManager.resolveDownloadPath(file_name);
                /* ★★ #1202 (#1190 TODO, #46 r4 m2 — session 6b): an OPEN chat that holds this file's row is told. The row is
                 * resolved BEFORE File.Delete — DownloadsIndex.sourceOf re-checks that the file on disk is still the one
                 * the message wrote (#46 r5 R5-3), which it cannot after the delete — and after a delete that happened,
                 * the chat page of that conversation (Utils.getChatPage; main thread: this is onNavigating) re-pushes
                 * THAT row only if it holds it (refreshHeldFileRow → refreshFileRow: the existing addFile push, fLocal now
                 * "0" → the shell drops the held preview; no read side effects; DownloadSource carries no channel, and a
                 * held row is always of the page's open channel). No index entry (a file no message names, an index not
                 * built) → nothing to tell. No new push, no log of the name. */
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
                    // Q1 review (#266/#267 loop): a locked / read-only file threw out of the
                    // navigation handler.
                    try
                    {
                        File.Delete(path);
                        SingleChatPage.noteFileDeleted();   // ★ photo1a PO-5 (review round 2 NIT-1): a running chat load re-checks its file rows
                        ChatMediaStore.deleteSource(path);   // ★ photo1a PO-3 / PO-6: the file left this device — what was kept from it goes too, whatever message it was (C#'s resolved path; never throws)
                    }
                    catch (Exception ex)
                    {
                        deletedSrc = null;   // ★ #1202: not deleted → the row stays as it is
                        Logging.warn("Exception while deleting a download: " + ex.GetType().Name);   // ★ #1107 gate: the type — the message can carry the path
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
                // Q1 review (#266/#267 loop): refresh UNCONDITIONALLY — a rejected name or a
                // failed delete previously left the shell list stale and silent.
                loadDownloads(false);   // (#46 r1 B2) the sender index is reused — no history rescan per delete (a delete only removes; a NEW file arrives only with a new download, and the screen is rebuilt — and rescanned — on its next open, #46 r3 R3-1)
            }
            else if (current_url.StartsWith("ixian:save:", StringComparison.Ordinal))
            {
                // Q1 review (#266/#267 loop): StartsWith, not Contains. Contains matched the
                // literal anywhere in the url — it only failed to swallow a peer-supplied
                // download name because the download branches happen to sit above it, and a
                // NICKNAME containing "ixian:save:" sent via ixian:apply: hit this branch
                // first (self-injection → an unexpected page pop).
                string nick = current_url.Substring("ixian:save:".Length);
                if (claimExit())   // ★ S14 #46 r1 (MIN-1): save-and-pop is an exit too
                {
                    onSaveSettings(nick);
                }
            }
            else if (current_url.StartsWith("ixian:apply:", StringComparison.Ordinal))
            {
                // #242 (S14): persist WITHOUT popping — the Save button stays on the
                // Account pane; the shell shows the "Saved" morph + toast.
                // Q1 review (#266/#267 loop): StartsWith, not Contains (see above).
                onApplySettings(current_url.Substring("ixian:apply:".Length));
            }
            else if (current_url.Equals("ixian:backupAccount", StringComparison.Ordinal))
            {
                // #243 (S15): the Backup SUBLEVEL inside the Account pane — same
                // self-contained operation BackupPage runs (static; C# names all
                // paths, the verb is a bare trigger). ★ S2: the status is pushed after it.
                // ★ S16 #46 r1 (R2 MAJOR-1): a refused backup (no stored password that opens the wallet) alerts natively —
                // the shell's "Backed up" morph is optimistic.
                runBackupThenPush(async () =>
                {
                    if (!await BackupPage.backupAccount())
                    {
                        BackupPage.alertBackupRefused(this);
                    }
                });
            }
            else if (current_url.Equals("ixian:backupWallet", StringComparison.Ordinal))
            {
                runBackupThenPush(BackupPage.backupWallet);
            }
            /* ★ Item 6 (#397/#400): the permanent door into the Spixi community. The
             * chat-list empty-state CTA disappears the moment the user adds any ordinary
             * contact, so How to use carries the row that never closes. Same SHARED STATIC
             * HomePage's own ixian:joinBot verb calls — no duplicated addFriend, no second
             * verb name (this page simply had no handler for the one that already exists).
             * Opt-in: nothing happens until the row is tapped. The chats list refreshes on
             * its own — joinCommunity sets UIHelpers.shouldRefreshContacts. */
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
                // N65 (#385) triage instrumentation: EVERYTHING below is gated on this
                // one call, so a false return was a total no-op with nothing in the log
                // to say so. loadLanguage now logs its own failure reason; this line
                // states the request and the code that actually ended up active, which
                // is what tells apart "the load failed" from "the load worked and the
                // surfaces disagree" (the four-way split: hub dictionary · row value ·
                // checkmark · home shell).
                bool languageLoaded = SpixiLocalization.loadLanguage(lang);
                // review NIT-3: `lang` arrives on a navigation URL, and ixian.log is
                // rendered by DevPage and offered through the share sheet — so it is
                // clamped and stripped before it is written. No secret is involved; this
                // stops a control character from forging log lines.
                string langForLog = safeForLog(lang);
                Logging.info("Language pick: requested '" + langForLog + "', loaded=" + languageLoaded
                    + ", active now '" + SpixiLocalization.getCurrentLanguage() + "'");
                /* ★★ N65 (#498) — THE CORRECTIVE ECHO, and it is the same defect shape as
                 * iOS-56 two verbs above: a control flipped OPTIMISTICALLY and never
                 * answered.
                 *
                 * `docs/n65-triage-language-pick.md` §3 lists FOUR surfaces that disagreed in
                 * one of Damir's Windows frames — hub copy in French, the row VALUE reading
                 * Deutsch, the CHECKMARK on Português, the app in German. Two of those four
                 * are explained by this one missing push:
                 *   ② the "Language" row value is pushed at `onLoad` ONLY (:166) — a pick
                 *      never re-pushed it, so it kept whatever was true at page load;
                 *   ③ the picker checkmark is moved by the SHELL on the tap, before C#
                 *      answers — and C# can refuse the same pick a moment later.
                 * `setLanguage` writes `state.language` and re-renders, which is exactly the
                 * one value both surfaces read (settings.html:1636).
                 *
                 * ⚠ UNCONDITIONAL, outside the `if`. On success it makes the row agree with
                 * the active code; on REFUSAL it drags the optimistic checkmark back to the
                 * language that is really loaded, which is the case that produced the
                 * screenshot. Pushing only on success is what left the two disagreeing.
                 *
                 * ⚠ `getCurrentLanguage()`, never the requested `lang` — the whole point is
                 * to echo what C# actually holds. Echoing the request would make a refused
                 * pick look accepted, which is the bug wearing a different hat.
                 *
                 * ⚠ Safe beside the `setLocale` push below: sendUiCommand goes out through
                 * `SpixiContentPage.sendMessage` → evaluateJavascript, which queues. The
                 * last-wins coalescing the W2 note warns about is the SHELL→C# direction
                 * (`location.href`), and the onLoad burst already sends five of these in one
                 * task.
                 *
                 * This does NOT close N65: the §2 log line above (shipped in #385) has still
                 * never been read on a Windows device, and surfaces ① and ④ have their own
                 * sources. It removes the two the triage could name from source. */
                Utils.sendUiCommand(this, "setLanguage", SpixiLocalization.getCurrentLanguage());
                if (languageLoaded)
                {
                    selectedLanguage = lang;
                    Preferences.Default.Set("language", selectedLanguage);
                    // #334 iOS-58 (Damir dial: LIVE re-localize): the pick surface no
                    // longer self-reloads — the shell carries ALL bundled dictionaries
                    // (SpixiStrings, #257) and swaps + re-renders in place on this push:
                    // zero flash where the user is looking, the picker stays put, dirty
                    // nick/avatar state survives (the #274 stash machinery remains as
                    // the belt for any residual reload path). The reloads below cover
                    // surfaces whose text is BAKED at generatePage (*SL{} carriers) —
                    // on mobile they sit UNDER this page (invisible); the one visible
                    // desktop-pane flash is a logged v1 residual (DECISIONS #334).
                    Utils.sendUiCommand(this, "setLocale", lang);
                    /* ★ S17 F (#1340, P28): the AI translation moment — AFTER setLocale (the queue keeps the order), so the sheet
                     * opens in the NEW language. A non-English code only (SMoments.noteLanguage); the shell asks, C# decides. */
                    SMoments.noteLanguage(SpixiLocalization.getCurrentLanguage());
                    SMoments.pushTo(this);
                    // #285 (F5 2026-07-29): strings are BAKED into generated pages; the
                    // deferred save/exit Home reload (#242) never fires on DESKTOP — the
                    // Account pane is tabbed away from, not exited — so the rest of the
                    // app kept the old language until an app restart. Re-localize the
                    // LIVE surfaces at pick time: the home shell (shell-only —
                    // HomePage.reload() would removeDetailContent(), tearing down the
                    // very pane this settings page is hosted in and clobbering the #274
                    // picker restore) and every live conversation WebView (same
                    // enumeration as the #284 delete-all leg). Other detail pages
                    // (tx details, downloads) regenerate localized on next open.
                    HomePage.Instance()?.reloadShell();
                    /* ★ Session P (prewarm-chat-spec §2): the blank chat spare's strings are
                     * BAKED at generatePage time and it is in no reload collection — drop it
                     * here, where every other live surface is re-localized; the next warm
                     * regenerates it in the new language. */
                    SpixiContentPage.dropSpareChat("language");
                    // #288 review: the resting desktop welcome pane (EmptyDetail) is in
                    // NEITHER collection — reloadShell deliberately skips removeDetailContent
                    // and getChatPages only yields conversations — so it kept the OLD language
                    // for the rest of the session. Exactly the gap #251 closed for THEME, and
                    // the same idiom. (reloadAllPages is deliberately NOT used here: it would
                    // reload this settings page a second time and eat the one-shot #274
                    // picker-restore stash.)
                    HomePage.Instance()?.reloadDefaultDetail();
                    // #288 review: one throwing page must not strand every LATER page in the
                    // old language, nor propagate out of a WebView Navigating handler. This is
                    // the first sweep that calls the WebView-touching reload() — OnDisappearing
                    // nulls that field, and the staging page is in the enumeration too.
                    foreach (var chat_page in Utils.getChatPages())
                    {
                        try { chat_page.reload(); }
                        catch (Exception ex) { Logging.warn("language reload (chat page): " + ex.Message); }
                    }
                }
                else
                {
                    // N65 (#385): keep the previous language, and SAY SO. A silent
                    // return here is the reported "the pick does nothing".
                    Logging.error("Language pick '" + langForLog + "' was refused by loadLanguage; the app language is unchanged.");
                    selectedLanguage = null;
                    // ★ N65 (#385, review MINOR-1): tell the SCREEN, not only the log. The
                    // shell moves the check mark optimistically BEFORE it sends the verb
                    // (settings.html), so a refused pick otherwise leaves the check mark on
                    // a language the app never loaded — which is exactly the reported "the
                    // pick does nothing". setLocale carries the language that IS active, so
                    // the picker snaps back to the truth.
                    Utils.sendUiCommand(this, "setLocale", SpixiLocalization.getCurrentLanguage());
                }
            }
            /* ★ NOTIF-2 (Damir's 2026-08-21 block) — the global notification switches.
             *
             * Each one is a straight write to a preference plus an ECHO of the value that
             * was actually stored. The shell's switchRow is optimistic-with-rollback: it
             * moves at once and waits for ctrl.done()/ctrl.fail(), so a verb that answered
             * nothing would leave the switch spinning. The echo is also what makes a
             * failed write visible instead of silently reverting on the next open.
             *
             * No signing, no money, no keys, no user data — three bools in Preferences. */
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
                // ★★ P2 (#708): store, APPLY (OptOut/OptIn on the live SDK), then echo the stored value (the shell settles on it).
                if (!PushRowRules.verbTaken(PushRowFlags.On)) { Logging.info(PushRowRules.RefusedLine); return; }   // the row is out: nothing stored, applied or echoed
                string status = current_url.Substring("ixian:notifPushProvider:".Length);
                SNotificationPrefs.pushProviderEnabled = status.Equals("on", StringComparison.Ordinal);
                SPushService.applyPushProviderPreference();
                Utils.sendUiCommand(this, "setNotifPushProvider", SNotificationPrefs.pushProviderEnabled.ToString());
            }
            else if (current_url.StartsWith("ixian:callRingtone:", StringComparison.Ordinal))
            {
                // ★ E-W4 (🟡 new verb, #1118): store, then echo the STORED value (the NOTIF-2 grammar). "on" or not-"on".
                string status = current_url.Substring("ixian:callRingtone:".Length);
                SNotificationPrefs.callRingtone = status.Equals("on", StringComparison.Ordinal);
                Utils.sendUiCommand(this, "setCallRingtone", SNotificationPrefs.callRingtone.ToString());
            }
            else if (current_url.StartsWith("ixian:hintsoff:", StringComparison.Ordinal))
            {
                /* ★ S11 A (#1262, 🟡 NEW verb): the "Tips on the Chats screen" switch — "1" = hints OFF, "0" = on, nothing
                 * else (S11HintRules.parseOff). Store (SHints, the local-only file), echo the STORED value (the NOTIF-2
                 * grammar), then re-push the counters to the home shell so an open hint card goes at once. */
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
                // ★ #1133 (A5 #1124, 🟡 new verb): store, then echo the STORED value (the NOTIF-2 grammar). "on" or not-"on".
                string status = current_url.Substring("ixian:photoPreviews:".Length);
                SChatPrefs.photoPreviews = status.Equals("on", StringComparison.Ordinal);
                Utils.sendUiCommand(this, "setPhotoPreviews", SChatPrefs.photoPreviews.ToString());
                foreach (var chat_page in Utils.getChatPages()) chat_page.onPhotoPreviewsChanged();   // ★ #46 r1 A-M1: a chat alive under Account gets no OnAppearing — tell it now (each page catches its own failure)
                if (!SChatPrefs.photoPreviews) ChatMediaStore.wipeThumbs();   // ★ photo1a review round 1 (F3): the switch went OFF — no kept thumbnail stays at rest or in memory (the peaks stay; never throws)
            }
            /* ★ S11 C (#1262, 🟡 new verb): `ixian:photoAutoDl:<off|wifi|always>:<0|1>` — the auto-download setting + one bit
             * for "Load pictures and GIFs": the user's flip of the row, or C#'s own word sent back by a pick (the shell's key
             * only when C# sent no word). C# stores the bit as its copy, so it never downloads while pictures are off. Exact
             * grammar (S11ChatRules.parseAutoDownloadVerb) or nothing is stored; then echo the STORED setting. Fixed words only — nothing of it is logged. */
            else if (current_url.StartsWith("ixian:photoAutoDl:", StringComparison.Ordinal))
            {
                if (S11ChatRules.parseAutoDownloadVerb(current_url.Substring("ixian:photoAutoDl:".Length), out string autoDl, out bool autoDlPictures))
                {
                    SAutoDownload.setting = autoDl;
                    writeLoadPictures(autoDlPictures);   // the MediaWord partial: the write, then the open chat pages hear a changed copy
                }
                Utils.sendUiCommand(this, "setPhotoAutoDl", SAutoDownload.setting);
            }
            /* ★ S8 (#1234, 🟡 new verbs): store, then echo the STORED value (the photoPreviews grammar). "on" or not-"on". */
            else if (current_url.StartsWith("ixian:readReceipts:", StringComparison.Ordinal))
            {
                SPrivacyPrefs.readReceipts = current_url.Substring("ixian:readReceipts:".Length).Equals("on", StringComparison.Ordinal);
                Utils.sendUiCommand(this, "setReadReceipts", SPrivacyPrefs.readReceipts.ToString());
                UIHelpers.shouldRefreshContacts = true;   // the chats rows' ticks follow the switch at the next flush
                foreach (var chat_page in Utils.getChatPages()) chat_page.onPrivacyChanged();   // ★ #46 r1 (X5 / A-MINOR-5): live chats re-tick now
            }
            else if (current_url.StartsWith("ixian:typingIndicators:", StringComparison.Ordinal))
            {
                SPrivacyPrefs.typingIndicators = current_url.Substring("ixian:typingIndicators:".Length).Equals("on", StringComparison.Ordinal);
                Utils.sendUiCommand(this, "setTypingIndicators", SPrivacyPrefs.typingIndicators.ToString());
                foreach (var chat_page in Utils.getChatPages()) chat_page.onPrivacyChanged();   // ★ #46 r1 (X5 / A-MINOR-5): a shown typing pill goes
            }
            else if (current_url.StartsWith("ixian:hideOnline:", StringComparison.Ordinal))
            {
                SPrivacyPrefs.hideOnline = current_url.Substring("ixian:hideOnline:".Length).Equals("on", StringComparison.Ordinal);
                Utils.sendUiCommand(this, "setHideOnline", SPrivacyPrefs.hideOnline.ToString());
                SpixiProtocols.resetAsks();   // the per-run ask cache: the next chat open asks each contact again (claimAsk)
                UIHelpers.shouldRefreshContacts = true;   // the dots follow the switch at the next flush
                foreach (var chat_page in Utils.getChatPages()) chat_page.onPrivacyChanged();   // ★ #46 r1 (X5 / A-MINOR-5): every live chat hears every switch
            }
            else if (current_url.StartsWith("ixian:lock:", StringComparison.Ordinal))
            {
                string status = current_url.Substring("ixian:lock:".Length);
                if (status.Equals("on", StringComparison.Ordinal))
                {
                    // Turn on lock
                    lockEnabled = true;
                    // ★ W2 (#348) review r2 MAJOR: CONFIRM it. The shell persists app-lock
                    // from this push (it is the only value C# actually holds), and the OFF
                    // direction already answers with one from HandleAuthSucceeded. Without
                    // a matching push the ON direction had no save trigger at all — and no
                    // Save control either, because auto-save removes it — so enabling the
                    // lock silently never reached Preferences.
                    Utils.sendUiCommand(this, "setLockEnabled", lockEnabled.ToString());
                }
                else
                {
                    // Turn off lock
                    // Show authentication screen
                    var lockPage = new LockPage(true);
                    lockPage.authSucceeded += HandleAuthSucceeded;
                    pushModalLoaded(lockPage);   // #229 load-then-present; presents on root nav
                }
            }
            else if (current_url.StartsWith("ixian:paymentAuth:", StringComparison.Ordinal))
            {
                // ★ PA1 (#525): "Confirm payments". INSTANT-PERSIST (like theme/language)
                // — never the dirty/save path (#288 clobber class). The echo RE-READS the
                // stored value, so a failed write cannot lie (loop fix).
                string status = current_url.Substring("ixian:paymentAuth:".Length);
                if (status.Equals("on", StringComparison.Ordinal))
                {
                    // ON = strengthening — optimistic
                    Preferences.Default.Set(SPayments.PAYMENT_AUTH_PREF, true);
                    Utils.sendUiCommand(this, "setPaymentAuth", SPayments.paymentAuthEnabled().ToString());
                }
                else
                {
                    // ★ Loop MAJOR fix: OFF = WEAKENING a security setting — it costs an
                    // auth, exactly like ixian:lock:off. The echo lands on BOTH outcomes,
                    // so a canceled auth snaps the switch back.
                    var authPage = new LockPage(true);
                    authPage.authSucceeded += HandlePaymentAuthOffAuth;
                    pushModalLoaded(authPage);
                }
            }
            else if (current_url.StartsWith("ixian:appearance:", StringComparison.Ordinal))
            {
                string appearanceString = current_url.Substring("ixian:appearance:".Length);
                // The value comes from the WebView. Parse it, never Convert — a bad value
                // must not throw out of the handler.
                if (!int.TryParse(appearanceString, out var appearanceInt))
                {
                    Logging.warn("SettingsPage: appearance verb carried a non-integer value — ignored");
                    return;
                }
                selectedAppearance = (ThemeAppearance)appearanceInt;

                if (ThemeManager.changeAppearance(selectedAppearance))
                {
                    // ★ AND-7c (#408): the visible page decides, not the raw theme —
                    // see the twin comment on the OS-flip path in App.xaml.cs.
                    SpixiContentPage.repaintSystemBarsFor(null);
                    // Round 2 (Damir F5 "changing theme still flickers"): NO settings.html
                    // reload — the redesigned shell already applied the new theme LIVE
                    // (applyTheme on the pick) and persisted it; the full reload here was
                    // the visible flicker, and the regenerated boot theme comes along on
                    // the next natural open.
                    //
                    /* ★ N71 (#421): the OTHER live WebViews are re-themed by the SHARED
                     * sweep now. This branch used to hand-roll its own enumeration —
                     * Home, Home's detail pane, the EmptyDetail resting pane, then the
                     * open overlays — which is how the two theme paths drifted apart in
                     * the first place: one pushed a hand-written list, the other
                     * reloaded a different hand-written list, and neither covered the
                     * NavigationStack or the modal stack. They are one code path now.
                     *
                     * Three things this fixes on the pick path specifically:
                     *  · getDetailContent() is DEAD (HomePage.detailContent is only ever
                     *    assigned null — HomePage.xaml.cs:3123, the same dead branch #288
                     *    logged in getChatPages). It read like a guard and covered
                     *    nothing, which is exactly the trap #399's F-1 fix called out.
                     *  · pages BEHIND this one in the NavigationStack were never reached.
                     *  · THIS page is INCLUDED. ★ Damir F5 2026-08-19: the #46 round had
                     *    me EXCLUDE it, and that re-opened N71(a) — pick System with the
                     *    OS dark and the whole app went dark while the Account stayed
                     *    light, because the one surface that needed the resolved answer
                     *    was the one surface not told it. The shell's own guard keys on
                     *    the SELECTED appearance, not on who sent the push, and handles
                     *    both cases; see the header on pushThemeToAllPages. */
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



        /* ★ S14 (#1285): the aboutLink id map — FIXED, compile-time. Ordinal (C# string switch). Anything else = null. */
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
            closeSublevelOverlays();   // W7
            popPageAsync();
        }

        /* W7 close-audit (the HomePage close-audit family: closeContactDetailsOverlays /
         * closeFormPaneOverlays / closeTxDetailOverlays — this one belongs HERE because
         * the page it sweeps is a SUBLEVEL of the Account, opened by this page).
         * EncryptionPassword is presented as an overlay COVERING this page (see the
         * ixian:encpass branch), so it must never outlive it: without this, a rail tab
         * switch (which exits the Account through the shell) would leave the password
         * pane parked over the next tab's detail region with its WebView alive. Nothing
         * is lost: the password fields are never persisted (SECURITY.md §5 — they live
         * only in the field) and closeOverlay Disposes the WebView with the page.
         *
         * #340 audit (B-MAJOR-1): the sweep must also cover the STAGING slot. pushPageLoaded
         * is load-then-present, so for the whole boot window (up to the 4s timeout) the
         * EncryptionPassword is NOT in overlayStack — it lives in activePreload with its
         * stage already parented to HomePage's grid, and nothing cancels it when its opener
         * dies. That window is exactly when the user is most likely to leave: the screen
         * deliberately shows the unchanged Account hub while the pane loads, so "I clicked
         * and nothing happened" → tap a rail tab → Account closes → the password pane then
         * presents itself over the NEXT tab with a live WebView and no escape but its own
         * back arrow. Same "nothing moved so I clicked elsewhere" behaviour that produced
         * the original W7 report. popPageAsync() on a staging page cancels the preload
         * (abandoned + cancelPreload), which is the tested path for exactly this.
         *
         * #340 round 2 (both reviewers, independently): the test was `is EncryptionPassword`,
         * but the Account stages THREE sublevels through this same pushPageLoaded path —
         * ixian:encpass, ixian:backup and ixian:downloads. All three used to be reachable:
         * the pane took the inline route and mobile pushed the page, so "tap Downloads,
         * nothing appears to happen, tap back" stranded the Downloads page over the home
         * shell exactly like the encpass case.
         * ★ Session Q (#804): a CURRENT shell no longer emits any of the three verbs — the
         * inline route now applies on every form factor, and the verbs survive only for an
         * exe/shell pair where the caps are missing. This sweep is therefore mostly idle,
         * and it MUST STAY: it is the only thing that closes those pages for a shell that
         * still pushes them, and getOverlayPages/getStagingPage cost nothing when empty.
         * The list stays EXPLICIT and type-scoped rather than sweeping everything staged:
         * pushModalLoaded shares activePreload, so a `!= null` sweep here would cancel the
         * resume LOCK. Add a type when the Account learns to open another sublevel. */
        internal void closeSublevelOverlays()
        {
            foreach (SpixiContentPage p in getOverlayPages())
            {
                if (p is EncryptionPassword || p is BackupPage || p is DownloadsPage)
                {
                    removePage(p);   // #225: removing an OPEN overlay = closeOverlay
                }
            }
            // …and the one that hasn't been presented yet.
            SpixiContentPage? staging = getStagingPage();
            if (staging is EncryptionPassword || staging is BackupPage || staging is DownloadsPage)
            {
                staging.popPageAsync();   // staging slot → cancels the preload
            }
        }

        /* ★ S14 #46 r1 (MIN-1): the per-present EXIT LATCH. The first exit verb (landtab / back / handoff /
         * save) runs the cleanup + pop; a later one in the same present is ignored with a fixed-word warn —
         * a second verb ran exitCleanup twice (avatar-tmp deleted before a save → the pick lost; popPageAsync
         * raced the cover pop). Reset by onLoad and onRepresentedNative (this page PARKS and is re-presented).
         * Time-bound below the shell's pane self-heal (settings.html EXIT_HEAL_MS 2500): a pane whose exit
         * did NOT pop re-sends after 2.5 s and must be heard. UI thread only (onNavigating). */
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

        /* ★ S14 (#1284): the Account exit cleanup — ixian:back, ixian:handoff and ixian:landtab: run it.
         * Drop avatar-tmp, revert an unsaved language pick, sweep the sublevels (W7), then pop:
         * `deferPop` = the L14 cover handshake (popOnCoverPainted, 400 ms backstop), else at once. */
        private void exitCleanup(bool deferPop)
        {
            var source_file_path = Path.Combine(IxianHandler.localStorage.avatarsPath, "avatar-tmp.jpg");
            // Delete the temporary avatar image
            if (File.Exists(source_file_path))
            {
                File.Delete(source_file_path);
            }
            resetLanguage();
            closeSublevelOverlays();   // W7
            if (deferPop)
            {
                popOnCoverPainted();
            }
            else
            {
                popPageAsync();
            }
        }

        // #242 (S14): explicit Save on the Account pane — persist, DON'T pop. The
        // shell confirms with the "Saved" morph + toast and stays on the page.
        public void onApplySettings(string nick)
        {
            saveSettingsCore(nick);
        }

        private void saveSettingsCore(string nick)
        {
            if (selectedLanguage != null)
            {
                Preferences.Default.Set("language", selectedLanguage);
                // #285: live surfaces re-localize at PICK time now (ixian:language
                // handler) — no deferred Home reload on save/exit. #242 stays honored:
                // nothing re-reloads on later saves of this page instance either.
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
                CommunityApp.broadcastNickname();
                /* ★ E-W3 [NICK] probe — TEMPORARY: the sender's side — how many contacts the change goes to (Core sends it
                 * once, only to APPROVED friends, no retry). A count only. */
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

            // Round 2 (Damir F5 "saving flickers + moves home"): the old block here —
            // if (ThemeManager.changeAppearance(selectedAppearance)) reload Home — ran on
            // EVERY save, because changeAppearance/loadTheme returns true unconditionally.
            // Combined with HomePage.OnAppearing's (also removed) fromSettings reload,
            // every Account exit double-booted Home in front of the user. Appearance is
            // applied LIVE at pick time (ixian:appearance above); nothing to do on save.
            // (#285: the language reload moved to pick time too — see ixian:language.)
        }

        /* ★ S2 (Session AD): run a backup, then push its recorded stamp to THIS page.
         * async void, fenced: a throw inside the backup must not escape the navigation
         * handler (the backups fence their own bodies; this fences the push). */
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

        /* ★ S2: a PARKED Account (#315) re-presents without an onLoad — the stamp may have
         * moved meanwhile (the home nudge's BackupPage). Re-push on the re-present. */
        protected internal override void onRepresentedNative()
        {
            BackupPage.pushBackupStatus(this);
            exitLatchTick = 0;   // ★ S14 #46 r1 (MIN-1): a re-presented Account may exit again
            pushIgnoredRequests(); resendSettingsWord();   // ★ #983 (review r1, MINOR-5): a decline made while Account was parked; the MediaWord partial: the Settings word again on a re-present
            // ★ S9 (loop m6): dev mode is toggled on the HOME shell; a parked Account keeps
            // the caps of its onLoad. Re-grant the `dev` cap on every re-present so the row
            // appears (or leaves) with the preference, not with the next cold load.
            try
            {
                Utils.sendUiCommand(this, "setCapDev", Preferences.Default.Get("devMode", false) ? "1" : "0");
            }
            catch (Exception ex)
            {
                Logging.warn("setCapDev: " + ex.GetType().Name);
            }
        }

        // review NIT-3 — a value that came from a WebView URL, made safe for ixian.log
        // (DevPage renders that file and offers it through the share sheet).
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

        /* ★ iOS-56 (Damir on device 2026-08-21) — and the finding is NOT the one the row
         * predicted. He reported that the "confirm it's you" screen shown when turning the
         * LOCK OFF still carries a Cancel button, though Cancel was removed from the lock's
         * own password prompt (#234), and asked for the second presentation site.
         *
         * ★ VERIFIED AT SOURCE, and Cancel is CORRECT here. #234 removed the exit from the
         * APP LOCK ('locked' mode) because there `authSucceeded(false)` reached App.onUnlock,
         * which ignores the bool — one tap opened the app without the password. This site is
         * different in exactly the way that matters: the handler below reads `e.Value`, so a
         * cancel changes nothing and the lock stays ON. Removing Cancel would instead trap the
         * user on a confirm screen with no way back to Settings, which is a worse answer to a
         * strictly less dangerous question — backing out of DISABLING a lock is safe.
         *
         * ★ THE REAL DEFECT, which the report found by its symptom: the shell flips the
         * switch OPTIMISTICALLY when it sends `ixian:lock:off`, and this handler only pushed
         * `setLockEnabled` on SUCCESS. So a cancelled auth left the switch reading OFF while
         * the lock was still ON — a control that lies about a security setting, until the
         * next load quietly corrected it. settings.html:927-930 documents the missing signal
         * and files it as "BE gap S6"; it is not BE, it is this method.
         *
         * The push is now unconditional, and it carries the value C# actually holds. The
         * shell's setLockEnabled is idempotent on the saved baseline, so a cancel snaps the
         * switch back and writes nothing. */
        private void HandleAuthSucceeded(object sender, EventArgs<bool> e)
        {
            bool succeeded = e.Value;

            if (succeeded)
            {
                lockEnabled = false;
            }

            Utils.sendUiCommand(this, "setLockEnabled", lockEnabled.ToString());
        }

        // ★ PA1 (#525, loop fix): turning "Confirm payments" OFF resolves HERE, after
        // the LockPage auth. Both outcomes push the RE-READ value — a canceled auth
        // snaps the optimistic switch back (the iOS-56 lock grammar).
        private void HandlePaymentAuthOffAuth(object sender, EventArgs<bool> e)
        {
            if (e.Value)
            {
                Preferences.Default.Set(SPayments.PAYMENT_AUTH_PREF, false);
            }
            Utils.sendUiCommand(this, "setPaymentAuth", SPayments.paymentAuthEnabled().ToString());
        }

        /* ★ W14 (#348) — THE FREEZE, and the routing.
         *
         * Damir's Windows F5: "delete account and delete wallet should ALWAYS return to
         * the welcome screen. The app froze."
         *
         * WHY IT FROZE. Both verbs arrive as a WebView navigation. The chain
         *   LockPage.onNavigating → doUnlock → performUnlock → authSucceeded(...)
         * is entirely SYNCHRONOUS, and `e.Cancel = true` is only reached at the END of
         * onNavigating (LockPage:138). So every one of these ran INSIDE the WebView2
         * navigation callback, on the UI thread, with the browser pump blocked:
         * seven storage/history deletes, a full node shutdown that blocks on two
         * GetAwaiter().GetResult() calls (Node.cs:536/:552) and on a Thread.Join() of a
         * worker that sleeps one second (TransferManager:308), then a page pop and a push.
         *
         * WHY IT COULD FREEZE FOR GOOD. onDeleteAccount ended with onLoad(), which reads
         * the very state the lines above it had just deleted — the nickname (onLoad:126),
         * the own-avatar path (:153) and, after a wallet delete, the primary address
         * (:143). One exception there propagated out through authSucceeded, so LockPage
         * never reached its own close (LockPage:167-175) and the lock stayed up with
         * hardware back swallowed (LockPage:182, HomePage:2516). No way out but a kill.
         *
         * THE FIX, in three parts:
         *   1. Both handlers now POST their work and return, so onNavigating completes
         *      immediately and the lock can close before the work starts.
         *   2. The work is wrapped, and the route to welcome runs in a `finally`. An
         *      exception can no longer strand the user behind a lock.
         *   3. onLoad() is gone from the delete path. Nothing re-reads deleted state.
         *
         * WHAT IS DELIBERATELY NOT CHANGED: the teardown still runs on the UI thread, so
         * a long wipe still blocks for its duration. That is a DURATION, not a hang, and
         * per #294 it does not get optimised before it is measured. The #344 PerfTrace
         * scaffold was deleted in #350 (the release rule) with this duration still
         * unread — if the wipe ever needs a number, re-add two Logging.info stamps
         * around IxianHandler.shutdown() below. Moving it to a background thread is not
         * the free win it looks like: it calls HomePage.stop() (Node.cs:595), which
         * touches the visual tree. */
        private bool deleteInFlight = false;

        /* Route to the welcome screen. Damir: BOTH destructive actions end here.
         * Before this, `ixian:deletea` navigated nowhere at all (punch list E1) — the
         * user was left sitting on the Account pane with an emptied account. */
        private void goToWelcome()
        {
            try
            {
                /* ★★ #585: capture the ROOT before popping. `hostNav` is the root nav and
                 * the root is HOMEPAGE — the account's own home screen. Popping to it and
                 * pushing LaunchPage on top leaves it ALIVE underneath, which is the bug
                 * (and the TODO that used to sit at the bottom of this method). */
                /* ⚠ round-2 MINOR-3: capture the WHOLE stack, not index 0. When this page is
                 * presented as an overlay, popToRootAsync takes the overlay branch and never
                 * touches the native stack — so a legacy native page (wallet, scan, a mini
                 * app) can still sit above HomePage, and removing only index 0 would leave
                 * that page of the wiped account directly beneath LaunchPage: the same
                 * defect one level up. */
                var stalePages = new List<Page>(hostNav.NavigationStack);
                popToRootAsync();
                // ★ review r2 MAJOR-2: AFTER the pop, not before. The non-rail Account push
                // carries parkOnClose (#315), so popToRootAsync PARKS this page instead of
                // disposing it — and calling dispose first was a guaranteed no-op, because
                // at that moment the page is still OPEN and nothing is parked yet.
                // Left parked, the wiped account's document stays live and warm: old
                // nickname, old avatar, old wallet address, re-presentable on the next
                // Account tap (representParkedOverlay deliberately does not re-run onLoad).
                // It also strands `deleteInFlight = true` on that instance, which then
                // silently swallowed the NEXT delete the user authenticated for.
                SpixiContentPage.disposeParkedOverlay();
                var launch = new LaunchPage();
                hostNav.PushAsync(launch, Config.defaultXamarinAnimations);   // #225: root nav
                /* ★★ #585 — THE WIPED ACCOUNT'S HOME PAGE IS REMOVED, not left underneath.
                 * Damir: delete account → welcome → Create → hardware back twice → the app
                 * OPENS, connecting forever, on an account that no longer exists. Mechanism:
                 * LaunchPage.OnBackButtonPressed consumes back only for create/restore; at
                 * `welcome` it falls through to base, which POPS LaunchPage and reveals this
                 * page. His log times it — `LaunchPage back: view=welcome` then HomePage's
                 * own `[RESTOREDIAG] loadChats` 10 ms later.
                 * ⚠ RemovePage AFTER the push, never before: removing the only other page
                 * while it is still the displayed root is rejected by MAUI, and the removal
                 * would be silently swallowed (the #391 N75 lesson, same navigation stack).
                 * ⚠ Wrapped on its own: a failure here must not lose the welcome screen the
                 * user is already looking at. */
                int dropped = 0;
                foreach (Page stale in stalePages)
                {
                    /* ⚠ round-2 MINOR-2: REMOVE AND DISPOSE. Every other removal site in this
                     * codebase disposes a SpixiContentPage, and Dispose is what detaches the
                     * WebView (Source = null, DisconnectHandler). Removed but undisposed, the
                     * wiped account's home document stays live and warm — old nickname, old
                     * avatar, old rows — which is the exact hazard the parked-overlay note a
                     * few lines above invokes.
                     * ⚠ Each page under its own try: one failure must not strand the rest. */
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
                            try { staleContent.Dispose(); } catch (Exception dex) { Logging.warn("W14: stale page dispose threw (#585): " + dex.Message); }
                        }
                    }
                    catch (Exception rex)
                    {
                        Logging.error("W14: could not remove a wiped-account page (#585): " + rex);
                    }
                }
                Logging.info("W14: removed {0} wiped-account page(s) from the stack (#585).", dropped);
            }
            catch (Exception ex)
            {
                Logging.error("W14: could not route to the welcome screen: " + ex);
            }
        }

        /* ★ Batch C (#545) C2: onDeleteWallet / deleteWalletWork are RETIRED with the
         * delete-wallet option (#532 — redundant next to the full wipe). Their body lives
         * on, corrected, in wipeEverything(): shutdown FIRST, then delete; balances cleared. */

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

            // Leave the WebView navigation callback FIRST, and let the lock hide before the
            // wipe starts (two hops — see the note in onDeleteWallet).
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
                    Logging.error("W14: account wipe threw: " + ex);
                }
                finally
                {
                    // ★ review MINOR-5: one-shot, see onDeleteWallet.
                    // W14: `ixian:deletea` used to navigate NOWHERE (punch list E1) and
                    // instead called onLoad(), which re-read the account it had just
                    // deleted. Both are gone: the user lands on welcome, and that IS
                    // the confirmation — the same reasoning the save path already uses
                    // ("the page pop IS the confirmation").
                    // The old "Account deleted" alert is dropped with it. It was also
                    // the WRONG alert on the wallet route, which reached this method and
                    // therefore told the user their ACCOUNT was deleted after they asked
                    // to delete the WALLET.
                    goToWelcome();
                }
                });
            });
        }

        /* ★ Batch C (#545) C1 — DELETE ACCOUNT = THE FULL WIPE → welcome. "All data",
         * ENUMERATED (each line is one item on the F5 checklist):
         *   1. the network + the node: IxianHandler.shutdown() (closes RocksDB, stops
         *      localStorage, the stream processor, keepalive) + NetworkUtils.isolate()
         *      ★ FIRST — the old wallet route deleted the storage directories UNDER an
         *      OPEN RocksDB and shut down afterwards. That order is the F-3/N68 suspect
         *      by reading: the next in-process Node.start() (LaunchPage → HomePage ctor)
         *      met a half-torn storage and its fatal-alert branch never reached
         *      connectToNetwork → "fatal exception, no network, empty lists; a restart
         *      recovers". Shut down first, delete second.
         *   2. block storage · activity storage · TIV cache · pending transactions
         *   3. avatars · account file · downloads · pending messages · chat history ·
         *      account folders · the friend list (wipeAccountData — the legacy body)
         *   4. the WALLET file (deleteWallet) + the in-memory wallet list
         *      + ★ IxianHandler.balances — NEVER cleared before: restoring the SAME
         *      wallet then hit `balances.Add(addr)` on a key that was still there
         *      (Node.loadWallet:279 — Dictionary.Add throws on a duplicate) = a fatal
         *      exception on the restore path. F-3's other half, by reading.
         *   5. every native Preference (Preferences.Default.Clear(): lockenabled ·
         *      walletpass · backupReminderTimestamp · walletCreatedHere · paymentauth ·
         *      the notification prefs · appearance · language · the dev/HUD flags — a
         *      fresh-install state, which is what "delete account" means)
         *   6. the WebView's `spixi.*` localStorage keys (pins · mutes · drafts · the
         *      declined/canceled invite sets · pattern/text prefs · mention seen-state):
         *      the `wipeLocalState` push to THIS shell.
         *      ★ handover sweep O-42 (#772): THE OLD REASON — "WebView storage is one store
         *      per app on every platform" — WAS NEVER TRUE AND IS NOW FALSE BY DESIGN. The
         *      per-platform state, read out of the platform files rather than assumed:
         *        · Android — every WebView shares the default store, EXCEPT the mini-app one,
         *          which has DOM storage switched off entirely
         *          (Platforms/Android/WebViewRenderer.cs, the DomStorageEnabled gate). It has
         *          no store, so there is nothing there for this step to reach.
         *        · iOS — every WebView shares the default store, EXCEPT the mini-app one,
         *          which is built on WKWebsiteDataStore.NonPersistentDataStore
         *          (Platforms/iOS/iOSWebViewHandler.createIsolatedMiniAppView). That is a
         *          separate, in-memory store: deliberately NOT one store per app, and it does
         *          not outlive the app anyway.
         *        · Windows — every WebView shares ONE store, the folder the Windows handler picks
         *          (switch WinStoreFolder ON: under local app data, one per account by the id file in
         *          the data folder; OFF or a failed set-up: beside Spixi.exe). The push clears the
         *          spixi.* keys of that store; WebViewStoreWipe.run(), after step 4, deletes the store
         *          folder this run does NOT use (an earlier build's or the other switch position's keys).
         *        · MacCatalyst — no platform file overrides the data store.
         *      NO platform file separates one SPIXI SHELL from another, so one shell clears the keys
         *      of all of them; a shell with its own data store would need its own step here.
         * Then goToWelcome(). No alert: landing on welcome IS the confirmation (#288). */
        private void wipeEverything()
        {
            // 0. the WebView's own spixi.* keys — FIRST (loop r1 MINOR-1): the push is an
            // async EvaluateJavaScriptAsync into THIS page's WebView; queued here it runs
            // while the heavy filesystem work below is still going, long before goToWelcome
            // parks + disposes the page. (Step 6 in the enumeration; order is for safety.)
            try { Utils.sendUiCommand(this, "wipeLocalState"); } catch (Exception ex) { Logging.error("wipe: local state push threw: " + ex); }

            // 1. stop everything that holds files open
            try { NetworkUtils.isolate(); } catch (Exception ex) { Logging.error("wipe: isolate threw: " + ex); }
            try { IxianHandler.shutdown(); } catch (Exception ex) { Logging.error("wipe: shutdown threw: " + ex); }

            // 2. chain-side caches. Loop r1 MINOR-3: Node.stop() early-returns when the
            // node is not running, so the RocksDB close in step 1 is CONDITIONAL — stop the
            // two storages EXPLICITLY (idempotent) before their directories are deleted.
            try { PendingTransactions.clear(); } catch (Exception ex) { Logging.error("wipe: pending tx threw: " + ex); }
            try { Node.storage.stopStorage(); } catch (Exception ex) { Logging.error("wipe: block storage stop threw: " + ex); }
            try { Node.activityStorage.stopStorage(); } catch (Exception ex) { Logging.error("wipe: activity storage stop threw: " + ex); }
            try { Node.storage.deleteData(); } catch (Exception ex) { Logging.error("wipe: block storage threw: " + ex); }
            try { Node.activityStorage.deleteData(); } catch (Exception ex) { Logging.error("wipe: activity storage threw: " + ex); }
            try { Node.tiv.clearCache(); } catch (Exception ex) { Logging.error("wipe: tiv threw: " + ex); }

            // 3. the account. Loop r1 MINOR-2: EACH call under its own try — a bare
            // Directory.Delete throwing on one open file must not skip the friend list.
            try { IxianHandler.localStorage.deleteAllAvatars(); } catch (Exception ex) { Logging.error("wipe: avatars threw: " + ex); }
            try { IxianHandler.localStorage.deleteAccountFile(); } catch (Exception ex) { Logging.error("wipe: account file threw: " + ex); }
            /* ★ S15 (#1297): the files the RESTORE writes outside Core's own folders. The S14 walk's half restore came from
             * a root `avatar.jpg` that only a restore ever wrote (legacy path, baseline 0e85a4b8) and that no wipe deleted;
             * the next restore then threw IO_FileExists on it. Gone with the account now, with the restore's scratch
             * (the decrypted extraction folder, the staged envelope, the parked stale targets) and the Acc root (the
             * per-contact folders of contacts no longer in FriendList — e.g. a half restore — survive deleteAccounts).
             * Each its own try (the loop r1 MINOR-2 rule); a type-only log (paths carry the address). */
            foreach (string stale in new[] { "avatar.jpg", Config.walletFile + ".tmp", Config.walletFile + ".tmp.zip" })
            {
                try { string sp = Path.Combine(Config.spixiUserFolder, stale); if (File.Exists(sp)) { File.Delete(sp); } } catch (Exception ex) { Logging.error("wipe: restore leftover threw: " + ex.GetType().Name); }
            }
            foreach (string staleDir in new[] { "tmp_zip", LaunchPage.RestoreStashFolder })
            {
                try { string sd = Path.Combine(Config.spixiUserFolder, staleDir); if (Directory.Exists(sd)) { Directory.Delete(sd, true); } } catch (Exception ex) { Logging.error("wipe: restore scratch threw: " + ex.GetType().Name); }
            }
            /* ★ S20G P0 (3): the contact lists a restore KEPT (restore-previous/<yyyyMMdd-HHmmss>, RestoreMoves.keepPrevious)
             * go with the account — delete account leaves nothing. Exact names only (S20GRules.isKeptFolderName, and #46 r1
             * A-1's fresh stashes, isFreshStashName); then the one fixed parent (#46 r1 A-2) when it is empty. NOT behind
             * the S20G flag: a folder kept while the flag was on must not outlive the account after it is turned off. */
            foreach (string keptDir in S20GRules.keptFolders(Config.spixiUserFolder))
            {
                try { Directory.Delete(keptDir, true); } catch (Exception ex) { Logging.error("wipe: kept contact list threw: " + ex.GetType().Name); }
            }
            try { string kp = Path.Combine(Config.spixiUserFolder, S20GRules.KeptParent); if (Directory.Exists(kp) && !Directory.EnumerateFileSystemEntries(kp).Any()) { Directory.Delete(kp, false); } } catch (Exception ex) { Logging.error("wipe: kept parent threw: " + ex.GetType().Name); }
            try { IxianHandler.localStorage.deleteAllDownloads(); } catch (Exception ex) { Logging.error("wipe: downloads threw: " + ex.GetType().Name); }   // ★ S16 #46 r1 (R1-n3): the type — an IOException carries the path (a peer file name)
            /* ★ #585 rider (Damir): "wiping the account leaves the mini app installed, and
             * a create or restore inherits it." Step 1 stops the manager (Node.stop calls
             * MiniAppManager.stop) but nothing ever DELETED the installed apps, so they
             * were not part of "all data". They are now, and the removal sits here with the
             * rest of the account data — after the stop, before the wallet. */
            try { Node.MiniAppManager.removeAllApps(); } catch (Exception ex) { Logging.error("wipe: mini apps threw: " + ex); }
            try { CoreStreamProcessor.deletePendingMessages(); } catch (Exception ex) { Logging.error("wipe: pending messages threw: " + ex); }
            try { FriendList.deleteEntireHistory(); } catch (Exception ex) { Logging.error("wipe: history threw: " + ex); }
            try { FriendList.deleteAccounts(); } catch (Exception ex) { Logging.error("wipe: accounts threw: " + ex); }
            try { FriendList.clear(); } catch (Exception ex) { Logging.error("wipe: friend list threw: " + ex); }
            try { string accRoot = Path.Combine(Config.spixiUserFolder, "Acc"); if (Directory.Exists(accRoot)) { Directory.Delete(accRoot, true); } } catch (Exception ex) { Logging.error("wipe: Acc root threw: " + ex.GetType().Name); }   // ★ S15 (#1297)
#if IOS
            // #919: the extension's roster copy goes with the account — AFTER FriendList.clear(), so a
            // syncLater() task that passed the isRunning gate before step 1 finds an EMPTY roster if it
            // rebuilds; sync() also re-checks isRunning inside its lock (the r2 reviewer's MINOR-4)
            try { Spixi.SPushPrefsShare.clear(); } catch (Exception ex) { Logging.error("wipe: push store threw: " + ex.GetType().Name); }
#endif

            // 4. the wallet — file, list, balances
            try
            {
                var ws = IxianHandler.getWalletStorage();
                if (ws != null && !ws.deleteWallet())
                {
                    Logging.error("wipe: deleteWallet returned false");
                }
            }
            catch (Exception ex) { Logging.error("wipe: deleteWallet threw: " + ex); }
            try { IxianHandler.wallets.Clear(); } catch (Exception ex) { Logging.error("wipe: wallet list threw: " + ex); }
            try { IxianHandler.balances.Clear(); } catch (Exception ex) { Logging.error("wipe: balances threw: " + ex); } WebViewStoreWipe.run();   // after the wallet: the WebView store folder this run does not use
            /* ★ F5-3 r3 (#553, verdict R-3): the wipe hands the node BACK to the launch
             * flow — reset the started-once marker so App.EnsureNodeRunning stays out
             * of the post-wipe restore exactly as it stays out of a first boot. Without
             * this the counter (process-lifetime) left the A-3 window open on the ONE
             * path SettingsPage already names as the F-3 suspect. */
            Node.startCounter = 0;

            // 5. every native preference — a fresh-install state
            try { Preferences.Default.Clear(); } catch (Exception ex) { Logging.error("wipe: preferences threw: " + ex); }
            WalletPassStore.clear();   // ★ S16 L8: the secure store is its own container — Clear() above does not reach it (never throws)
            SpixiFlags.leaveDevMode();   // ★ perfb1 #46 r2 R2-1: dev mode is gone with the preferences and this process goes on — the opt-in OFF now, not at the next start (never throws)
            try { SRequestIgnore.clear(); } catch (Exception ex) { Logging.error("wipe: ignore list threw: " + ex.GetType().Name); }   // ★ #978: the in-process copy too
            try { SSightingStore.clear(); } catch (Exception ex) { Logging.error("wipe: sightings threw: " + ex.GetType().Name); }   // ★ G-2: the in-process copy too
            try { SReactionFlags.clearAll(); } catch (Exception ex) { Logging.error("wipe: reaction flags threw: " + ex.GetType().Name); }   // ★ #1148 (4)
            try { SAppDeclines.clearAll(); } catch (Exception ex) { Logging.error("wipe: app declines threw: " + ex.GetType().Name); }   // ★ S8 (#1233): the in-process copy too
            try { SAppJoins.clearAll(); SVoicePlayed.clearAll(); SPhotoGroups.clearAll(); SLocalOnlyStore.clearAll(); } catch (Exception ex) { Logging.error("wipe: app joins / voice played threw: " + ex.GetType().Name); }   // ★ S9 A3
            try { SContacts.deleteAllSentCopies(); } catch (Exception ex) { Logging.error("wipe: sent copies threw: " + ex.GetType().Name); }   // ★ S9 #46 r1 m-3
            ChatMediaStore.wipe();   // ★ photo1a PO-3 / PO-6: every kept thumbnail and peaks file, of every account (never throws). AFTER step 4: with the wallet list empty a decode still running finds no account and writes nothing
            try { CoreMessageWriter.arrivals.clear(); } catch (Exception ex) { Logging.error("wipe: arrivals threw: " + ex.GetType().Name); }   // ★ P0 #1155

            // (6. the WebView spixi.* wipe ran as step 0 — see above)
        }

        /** ★ S8 (#1234): the three Privacy switches' stored values (onLoad seed; each verb echoes its own). */
        private void pushPrivacySwitches()
        {
            Utils.sendUiCommand(this, "setReadReceipts", SPrivacyPrefs.readReceipts.ToString());
            Utils.sendUiCommand(this, "setTypingIndicators", SPrivacyPrefs.typingIndicators.ToString());
            Utils.sendUiCommand(this, "setHideOnline", SPrivacyPrefs.hideOnline.ToString());
        }

        /// <summary>★ #978 (#970): the Declined-requests list, as ONE comma-joined argument
        /// (base58 carries no comma). Fail-soft: a throw leaves the shell's last list.</summary>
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

        /* The account-data half of the wipe (the legacy delete-account body), kept as
         * its own step so the enumeration above reads one item per line. */
        private void wipeAccountData()
        {
            IxianHandler.localStorage.deleteAllAvatars();
            IxianHandler.localStorage.deleteAccountFile();
            IxianHandler.localStorage.deleteAllDownloads();
            CoreStreamProcessor.deletePendingMessages();
            FriendList.deleteEntireHistory();
            FriendList.deleteAccounts();
            FriendList.clear();
            SRequestIgnore.clear();   // ★ #978: a declined requester belongs to the account that declined
            SSightingStore.clear();   // ★ G-2: a sighting belongs to the account that made it
            SReactionFlags.clearAll();   // ★ #1148 (4): so does a reaction heart
            SAppDeclines.clearAll();   // ★ S8 (#1233): and a declined invite
            SAppJoins.clearAll(); SVoicePlayed.clearAll(); SPhotoGroups.clearAll();   // ★ S9 A3 (8-APP / 8-FACE) · A1 photo groups
            SContacts.deleteAllSentCopies();   // ★ S9 #46 r1 m-3: my durable Sent copies (no history names them any more)
            ChatMediaStore.wipe();   // ★ photo1a PO-3 / PO-6: and every kept thumbnail and peaks file (never throws)
            CoreMessageWriter.arrivals.clear();   // ★ P0 #1155: and every kept arrival
        }

        /* ★ Session Safety (S-6, P36): delete-all behind the lock — the `ixian:deletea` shape (LockPage(true) +
         * authSucceeded, pushModalLoaded: #229 load-then-present on the root nav). Only `EventArgs<bool>(true)` acts (the
         * #1322 F1 rule): the Cancel leg raises (false) and changes nothing — the shell already closed its own sheet when
         * it sent the verb (ctrl.done()), so a Cancel leaves the Delete data / Downloads screen as it was, with nothing
         * pending. A second verb while a lock for it is up is ignored (a double tap, or a queued repeat inside the ≤ 1.2 s
         * staging window); the latch drops on either outcome — a LockPage(true) always ends in one raise (unlock, the
         * biometric unlock or Cancel; back is swallowed). The work is POSTED twice, as onDeleteAccount does (the W14
         * note): the raise runs inside the lock's WebView navigation callback, and the alert this work shows must land
         * after the lock has closed, not on it. A throw in posted work is caught (type only) — it would end the app.
         * Downloads: the Downloads screen's "Delete all" sends ixian:deleted THEN ixian:loadDownloads, so its list was
         * answered before the lock even showed; the re-push here (no rescan) makes it converge. With no Downloads screen
         * mounted the shell drops a clearFiles (downloadsEl is null). */
        /* ★ #46 r1 (R2 MINOR-3): the latch is a TIMESTAMP (Environment.TickCount64 when the lock went up, 0 = none), not a
         * bool — a LockPage dropped without a raise (a stale-modal disposal, a failed present) would otherwise leave the
         * verb ignored until restart. A latch older than DeleteLockLatchMs no longer blocks; a throw from the present clears it. */
        private long historyLockUp = 0;     // a lock for ixian:deleteh is up (UI thread only)
        private long downloadsLockUp = 0;   // a lock for ixian:deleted is up (UI thread only)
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
                pushModalLoaded(lockPage);   // #229 load-then-present; presents on root nav
            }
            catch (Exception ex)
            {
                if (history) { historyLockUp = 0; } else { downloadsLockUp = 0; }
                Logging.error("SettingsPage: the delete-all lock did not present (" + ex.GetType().Name + ")");
            }
        }

        public void onDeleteHistory()
        {
            CommunityApp.deleteEntireHistory(room => SContacts.removeHistory(room));
            SReactionFlags.clearAll();   // #46 r1 A-M2 (#1148 (4)): every conversation is gone, so is every reaction heart
            SAppDeclines.clearAll();   // ★ S8 (#1233): every invite row is gone too
            SAppJoins.clearAll(); SVoicePlayed.clearAll(); SPhotoGroups.clearAll();   // ★ S9 A3 (8-APP / 8-FACE) · A1 photo groups
            SContacts.deleteAllSentCopies();   // ★ S9 #46 r1 m-3: my durable Sent copies (no history names them any more)
            ChatMediaStore.wipe();   // ★ photo1a PO-3 / PO-6: every history is gone — so is every kept thumbnail and peaks file (never throws)
            CoreMessageWriter.arrivals.clear();   // ★ P0 #1155: and every kept arrival
            /* ★ #46 loop B, MAJOR-1 (the SIXTH removal path) — EVERY conversation on the
             * device is gone, so every conversation's local keys must go, and the user's own
             * unsent DRAFT is first among them. This method pushed nothing, so the shell kept
             * a draft, a like set, a mention-seen set and an invite tombstone for every peer
             * at once. That is strictly wider than any single path in MAJOR-1.
             * `removeHistoryResult` is the command name ContactDetails.onRemoveHistory and
             * HomePage.onRemoveHistoryFor already use for this outcome — a third call site,
             * not a new push. The bridge protocol is unchanged.
             * ⚠ THE ADDRESS ARGUMENT IS EMPTY, AND THAT IS THE POINT. This page's delete is
             * not address-scoped: it wipes every contact's history at once. Pushing one
             * result per contact would need this page's shell to hold a fourth copy of the
             * per-address sweep, and it would cost one WebView marshal per contact. The
             * settings shell therefore sweeps the per-conversation key FAMILIES for all
             * peers, which needs no address. See src/shells/settings.html.
             * ⚠ SCOPE: "history", not "contact". Core keeps every contact record, so the
             * shell keeps the two contact-STATE markers (hidereq · hsstage) and the pins.
             * This page raises an alert below and does not pop, so the WebView is live. */
            try { Utils.sendUiCommand(this, "removeHistoryResult", "", "ok"); } catch (Exception) { }
            // iOS-25 (#283): nothing flagged the chats list dirty — the wiped rows stayed
            // painted until some OTHER event set shouldRefreshContacts, so returning to
            // Chats briefly (sometimes longer) showed dead conversations. Flag it now:
            // the first HomePage updateScreen tick after this re-flushes, and rows whose
            // history is gone drop out (getFriendMessageHelper returns null on empty).
            UIHelpers.shouldRefreshContacts = true;
            // #283 review MINOR (desktop split-pane): flagging the LIST dirty never told an
            // OPEN conversation — the wiped pane kept rendering its messages until re-entered.
            // Re-render every live chat surface now (loadMessages pushes clearMessages first
            // even on an emptied history).
            foreach (var chat_page in Utils.getChatPages())
            {
                chat_page.loadMessages();
            }
            displaySpixiAlert(SpixiLocalization._SL("settings-deletedh-title"), SpixiLocalization._SL("settings-deletedh-text"), SpixiLocalization._SL("global-dialog-ok"));
        }

        // Q1 review (#266/#267 loop): the download file name is PEER-SUPPLIED (TransferManager
        // composes downloadsPath + transfer.fileName). onNavigating decodes the url with
        // HttpUtility.UrlDecode, which is FORM decoding: a literal '+' becomes a space, and a
        // percent-escaped decoy ("report%2Epdf") decodes onto a DIFFERENT real file
        // ("report.pdf") — Open/Delete would then act on a file the confirm dialog never
        // named. Take the name off the RAW url with Uri.UnescapeDataString (%xx only). Fall
        // back to the decoded url if a platform hands back an already-normalized url without
        // the raw prefix. The traversal guard (TransferManager.resolveDownloadPath) still runs
        // on the result, so "..%2f" stays rejected (fail-closed).
        // ★ CONTRACT (Q1 re-review): the shell percent-encodes the name
        // (settings.html / downloads.html: encodeURIComponent) — that is the OTHER half of
        // this fix. UnescapeDataString alone only kills the '+' case; the decoy case is
        // closed only because a literal '%' arrives as '%25' and round-trips exactly.
        // If the shell ever stops encoding, the decoy is back. Decode EXACTLY ONCE here.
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
                    Logging.warn("Could not unescape a download file name: " + ex.GetType().Name);   // ★ S16 #46 r1 (R1-n3): the type — the message can carry the name
                }
            }
            return decoded_url.Substring(prefix.Length);
        }

        // Q1-② (#267, S16a): push the downloads list into THIS page's WebView —
        // DownloadsPage.loadFiles parity (name + locale-opaque creation time).
        // Directory.Exists guard: a fresh install has no Downloads folder yet
        // (EnumerateFiles would throw) — the shell just shows the empty state.
        /* (#46 r1 B2/A6) `rescan` = rebuild the sender index (the list was asked for). A re-push after a delete reuses the
         * index: a delete only removes a file, it never changes who sent the others. */
        private volatile bool downloadsSendersReady = false;   // (#46 r4 R4-2) THIS screen's sender scan has answered
        private int downloadsScreen = 0;   // (#46 r5 R5-4) a late answer from an earlier screen's scan does not count (UI thread only)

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

            /* ★★ #1107 (part 5b): NEWEST FIRST (Directory.EnumerateFiles is filesystem order = unsorted), and the SIZE
             * as a new trailing arg (an older shell ignores it). Then phase 2, OFF the UI thread: the sender of each file
             * (DownloadsIndex — through its received file message only, never by name) as ONE push. */
            List<(string path, long ctime, long size)> files = new List<(string, long, long)>();
            foreach (var path in Directory.EnumerateFiles(TransferManager.downloadsPath))
            {
                long size = 0;
                try { size = new FileInfo(path).Length; } catch (Exception) { }
                // iOS-55/#328 (W1 class): raw epoch seconds — the downloads component
                // numeric-detects and formats via formatTxTimestamp/docLocale; the old
                // DateTime.ToString() was the .NET culture, never the app language.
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
                    if (downloadsSendersReady)   // (#46 r4 R4-2) before the scan answers, the index is the PREVIOUS screen's — push nothing
                    {
                        pushDownloadSenders(paths, screen);   // ★ S10 #46 r1 (N3): off the UI thread, one snapshot
                    }
                    return;
                }
                System.Threading.Tasks.Task.Run(() =>
                {
                    try
                    {
                        if (DownloadsIndex.build() == null)
                        {
                            return;   // (#46 r2 R2-10) superseded — the newer build pushes
                        }
                        DownloadsIndex.pushJson(paths, out string json, out string avatars);   // ★ S10 #46 r1 (N3): ONE snapshot, off the UI thread
                        MainThread.BeginInvokeOnMainThread(() =>
                        {
                            if (screen != page.downloadsScreen)
                            {
                                return;   // (#46 r5 R5-4) an earlier screen's scan — this screen's own scan answers
                            }
                            page.downloadsSendersReady = true;
                            Utils.sendUiCommand(page, "setDownloadSenders", json);
                            Utils.sendUiCommand(page, "setDownloadAvatars", avatars);   // ★ S10 F7 (#1254): right after the senders
                        });
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("loadDownloads: the sender scan failed (" + ex.GetType().Name + ")");   // the type only
                    }
                });
            }
        }

        /** ★ S10 #46 r1 (N3 / R3-18): the delete re-push (no rescan) — senders + avatars from ONE index snapshot, built OFF
         *  the UI thread (the avatar files are read there), pushed on the main thread only if the screen is still this one. */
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
                        Utils.sendUiCommand(page, "setDownloadAvatars", avatars);   // ★ S10 F7 (#1254): right after the senders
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
                TransferManager.deleteAllPartFiles();   // ★ S10 #46 r1 (M3): the .partial part files go too (not counted)
                int file_count = 0;
                foreach (var file in Directory.EnumerateFiles(Path.Combine(Config.spixiUserFolder, "Downloads")))
                {
                    File.Delete(file);
                    SingleChatPage.noteFileDeleted();   // ★ photo1a PO-5 (review round 3 MINOR-2): per file — a load that checks during the loop re-checks its rows
                    file_count++;
                }
                displaySpixiAlert(SpixiLocalization._SL("settings-deletedd-title"), string.Format(SpixiLocalization._SL("settings-deletedd-text"), file_count), SpixiLocalization._SL("global-dialog-ok"));
            }
            catch (Exception e)
            {
                Logging.error("Exception while deleting downloads: " + e);
                displaySpixiAlert(SpixiLocalization._SL("settings-deleted-error-title"), SpixiLocalization._SL("settings-deleted-error-text"), SpixiLocalization._SL("global-dialog-ok"));
            }
            ChatMediaStore.wipe();   // ★ photo1a PO-3 / PO-6: the received files left this device (all, or some before a failure) — what was kept from them goes; the rest is made again (never throws)
            SingleChatPage.noteFileDeleted();   // ★ photo1a PO-5: a running chat load re-checks its file rows (also after a partial failure)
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

            Utils.sendUiCommand(this, "loadAvatar", Utils.imageToDataUri(file_path));   // X1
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
            /* ★ S8 picks (#1240) + #46 r1 A NIT-1 / MINOR-2: AFTER the contacts were told; the 128 px URI is made once, off the
               main thread (warmSelfAvatar — each live chat joins that one resize), then `setSelfAvatar` to every live chat.
               A failure here never breaks the save (a type-only log). */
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
                Utils.sendUiCommand(this, "loadAvatar", Utils.imageToDataUri(IxianHandler.localStorage.getOwnAvatarPath()));   // X1
                Node.changedSettings = true;
                try
                {
                    foreach (var chat_page in Utils.getChatPages()) chat_page.onSelfAvatarChanged();   // ★ S8 picks (#1240): my avatar is gone → "" (initials) to every live chat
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