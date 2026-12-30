/* The runtime switches of the app; the old path stays the fallback behind each one. Read ONCE at start (the App()
 * constructor, right after the logger is up and before anything uses them). Each key is an int preference: absent = 1 =
 * ON, but for DefaultAppLockOnKey. Some have a row on the Developer page (`ixian:devflash:<name>:<0|1>`), which stores the
 * value. It acts at the NEXT start, and a stored 0 acts ONLY while the "devMode" preference is on
 * (S16PassRules.effectiveFlag): a user who leaves dev mode gets the defaults back. The preferences go with the wipe. */
using IXICore.Meta;
using Microsoft.Maui.Storage;
using System;

namespace SPIXI
{
    public static class SpixiFlags
    {
        public const string SecureWalletPassKey = "flagSecureWalletPass";
        public const string MediaInputGateKey = "flagMediaInputGate";
        public const string S17BridgeKey = "flagS17Bridge";
        public const string S17MomentsKey = "flagS17Moments";
        public const string S20FileSizeKey = "flagS20FileSize";
        public const string S20GKey = "flagS20G";
        public const string V1IxiHelpKey = "flagV1IxiHelp";
        public const string V1HintsKey = "flagV1Hints";
        public const string S20AddrHelpKey = "flagS20AddrHelp";
        public const string SafeAppIdKey = "flagSafeAppId";
        public const string SafeStorageKey = "flagSafeStorage";
        public const string SafePickKey = "flagSafePick";
        public const string NativeConfirmKey = "flagNativeConfirm";
        public const string HistoryLockKey = "flagHistoryLock";
        public const string WinAppMarkerKey = "flagWinAppMarker";
        public const string WarmOnIdleKey = "flagWarmOnIdle";
        public const string SpareRearmKey = "flagSpareRearm";
        public const string SpareKeepShortSleepKey = "flagSpareKeepShortSleep";
        public const string PhoneNoEmptyDetailKey = "flagPhoneNoEmptyDetail";
        public const string ConfirmSafeDefaultKey = "flagConfirmSafeDefault";
        public const string DividerHoverLineKey = "flagDividerHoverLine";
        public const string PayConfirmSafeDefaultKey = "flagPayConfirmSafeDefault";
        public const string MiniAppConfirmSafeDefaultKey = "flagMiniAppConfirmSafeDefault";
        public const string PhotoMediaAfterPaintKey = "flagPhotoMediaAfterPaint";
        public const string PhotoFewerFileChecksKey = "flagPhotoFewerFileChecks";
        public const string PhotoThumbStoreKey = "flagPhotoThumbStore";
        public const string VoicePeaksStoreKey = "flagVoicePeaksStore";
        public const string DefaultAppLockOnKey = "flagDefaultAppLockOn";   // absent = 0 = OFF; a stored 1 acts only in dev mode
        public const string DefaultPayConfirmOnKey = "flagDefaultPayConfirmOn";
        public const string LockDelayOneMinuteKey = "flagLockDelayOneMinute";

        /** The four keys in the order of PerfB1Rules.DevSwitchNames (the Developer page: `ixian:devflash:<name>:<0|1>`). */
        public static readonly string[] PerfB1DevKeys = { WarmOnIdleKey, SpareRearmKey, SpareKeepShortSleepKey, PhoneNoEmptyDetailKey };

        /** ON: the wallet password is kept in SecureStorage (WalletPassStore). OFF: in the app's preferences, the old place. */
        public static bool SecureWalletPass { get; private set; } = true;

        /** ON: the voice recorder and the paste of a picture act only for the chat that is on the screen, with the app in front
         *  and no lock. OFF: they act without that question. */
        public static bool MediaInputGate { get; private set; } = true;

        /** ON: "What's new" (cap `whatsnew`, the push setWhatsNew, ixian:whatsnew:done) and the bar colour that the open part
         *  of the Settings page asks for (cap `topsurface`, ixian:topsurface:). OFF: no cap, no push, the verbs do nothing, and
         *  the surface of the page decides the bar colour. */
        public static bool S17Bridge { get; private set; } = true;

        /** ON: the Moment sheets (cap `moments`, the pushes setMoments and momentAnswer, the verbs ixian:moment:) and the
         *  one-time ixian:openPrivacy of a chat page. OFF: no cap, no push, the verbs do nothing. */
        public static bool S17Moments { get; private set; } = true;

        /** ON: the file size in addFile (argument 20) is given for received AND sent files (S11MediaRules.fileSizeArg: the size
         *  in the header, or the size of my transfer or copy). OFF: only for a received offer (offerSizeArg). */
        public static bool S20FileSize { get; private set; } = true;

        /** ON: Account closes the open chat first, so that a chat under it never counts as seen (HomePage.onSettings); a restore
         *  asks first when the device still has contacts, and keeps the replaced list in a dated folder (LaunchPage). OFF: the
         *  chat stays open; no question about the contacts; the replaced list is deleted, unless an old account is replaced or
         *  lies in the stash. The wipe of the account deletes the kept folders with both. */
        public static bool S20G { get; private set; } = true;

        /** ON: the moment "What is IXI?" (the cap `ixihelp` on Home, with S17Moments; ixian:moment:ixihelp; V1AMRules).
         *  OFF: no cap, and the ask gets no answer. */
        public static bool V1IxiHelp { get; private set; } = true;

        /** ON: the word tips (the cap `wordtips` on Home; ixian:hint:done:<word id>; V1AMRules, S11HintRules.WordIds).
         *  OFF: no cap, and a hint verb with a word id does nothing. */
        public static bool V1Hints { get; private set; } = true;

        /** ON: the moment "How people find you" (the cap `addrhelp` on Settings, with S17Moments; ixian:moment:addrhelp;
         *  S20IRules). OFF: no cap, and the ask gets no answer. */
        public static bool S20AddrHelp { get; private set; } = true;

        /* The safety switches: the rules are in SafetyRules.cs, the reasons in docs/safety-mechanisms.md. The share folders of
         * Android have no switch, because provider_paths.xml is read at the install. */
        /** ON: the id of a mini app must pass SafetyRules.isSafeAppId, else the app has no id and is refused; a failed install
         *  deletes only a folder that it made. OFF: the id as it is written. */
        public static bool SafeAppId { get; private set; } = true;
        /** ON: the name of a storage table of a mini app must pass SafetyRules.isSafeTableName, and the table stays inside the
         *  folder of the app. OFF: the name as it is given. */
        public static bool SafeStorage { get; private set; } = true;
        /** ON: C# names the temporary file of "Add app", and the Android picker keeps only the base name of a picked file.
         *  OFF: both take the name of the picked file. */
        public static bool SafePick { get; private set; } = true;
        /** ON: a native OK / Cancel comes before a contact or a history is removed, a room is left and a member is kicked or
         *  banned, in a chat and in chat info (Home has the question of its own page). OFF: the action runs at once. */
        public static bool NativeConfirm { get; private set; } = true;
        /** ON: ixian:deleteh (all histories) and ixian:deleted (all downloads) run only after the lock page accepted the user,
         *  as ixian:deletea does. OFF: at once. */
        public static bool HistoryLock { get; private set; } = true;
        /** Windows. ON: the WebView of a mini app (ClassId "miniapp") gets no DevTools, no device permission, no new window and
         *  no download. OFF: it has the settings of every other WebView. */
        public static bool WinAppMarker { get; private set; } = true;

        /* The switches for speed: the names and the log line are in PerfB1Rules.cs. */
        /** Android. ON: a hidden page is prepared only after a quiet time with no touch (WarmIdleRules). OFF: with no such wait. */
        public static bool WarmOnIdle { get; private set; } = true;
        /** ON: the spare chat page is prepared again after a drop that made it stale or at sleep (SpareRearmRules).
         *  OFF: a drop asks for no new one. */
        public static bool SpareRearm { get; private set; } = true;
        /** Android. ON: the spare chat page is kept over a short sleep of the app (SpareKeepRules). OFF: it is dropped when the
         *  app goes to the background. `false` until init() has run, and again after leaveDevMode(). */
        public static bool SpareKeepShortSleep { get; private set; } = false;
        /** ON: a phone builds the empty detail page only when the window gets wide (EmptyDetailRules). OFF: at the start. */
        public static bool PhoneNoEmptyDetail { get; private set; } = true;

        /* The next two: the rules are in FixB1Rules.cs. */
        /** Windows. ON: SConfirm shows its own dialog with Cancel as the default button, so Enter cancels; only OK is a yes.
         *  OFF: the alert of MAUI. */
        public static bool ConfirmSafeDefault { get; private set; } = true;
        /** Windows and Mac. ON: a 2 px accent line in the divider of the panes, on hover and for the whole drag. OFF: no line. */
        public static bool DividerHoverLine { get; private set; } = true;

        /* The next two act on Windows only: init() reads and logs them on every platform, but only `#if WINDOWS` code asks for
         * them. The safe dialog needs its own switch AND NativeConfirm (FixB2Rules.useSafeDialog), because only NativeConfirm
         * keeps an alert of MAUI away from an open dialog. */
        /** ON: the question before a payment (SPayments.confirmAndAuth) is the dialog of SConfirm with Cancel as the default
         *  button: Enter cancels, only the send button is a yes. OFF, or NativeConfirm OFF: the alert of MAUI. */
        public static bool PayConfirmSafeDefault { get; private set; } = true;
        /** ON: the three questions of a mini app (MiniAppPage.handleAction) are that same dialog.
         *  OFF, or NativeConfirm OFF: the alert of MAUI. */
        public static bool MiniAppConfirmSafeDefault { get; private set; } = true;
        /* The media of a chat (PhotoOpenRules.cs, ChatMediaStore.cs). The next four are `false` until init() has run: a page
         * that comes earlier takes the old path. */
        /** ON: the thumbnails, voice waves and offer previews of a chat that opens start when the page has painted (at the
         *  latest 400 ms after the load has ended), and each push is built off the main thread. OFF: they start at messagesDone. */
        public static bool PhotoMediaAfterPaint { get; private set; } = false;
        /** ON: a load checks the file of a row one time, and reads the avatar of a 1:1 chat and the two picture preferences one
         *  time. OFF: again for each use. The page gets the same arguments with both. */
        public static bool PhotoFewerFileChecks { get; private set; } = false;
        /** Android. ON: the 320 px picture of a chat row is also kept in the cache folder of the app (ChatMediaStore), and the
         *  memory cache drops the entry that was not used for the longest time (128 entries). OFF: the memory cache alone. */
        public static bool PhotoThumbStore { get; private set; } = false;
        /** Android. ON: the length and the 40 peaks of a voice message are kept in the cache folder of the app (ChatMediaStore).
         *  OFF: they are kept in memory only. */
        public static bool VoicePeaksStore { get; private set; } = false;
        /* What a NEW account starts with, and the time of the lock (DefaultsRules.cs). The next three are `false` until init()
         * has run. An account that is already there keeps its settings. No row on the Developer page. */
        /** ON: an account that is made or restored gets App lock On (`lockenabled = true`). OFF: LaunchPage removes the key, and
         *  absent = App lock Off. OFF by default: ON only in dev mode with a stored 1 (DefaultsRules.appLockSwitch). */
        public static bool DefaultAppLockOn { get; private set; } = false;
        /** ON: an account that is made or restored gets Confirm payments On (`paymentauth = true`) where
         *  SPayments.paymentAuthSupported() (not on Windows). OFF: nothing is written. */
        public static bool DefaultPayConfirmOn { get; private set; } = false;
        /** The time away after which App.OnResume asks for an authentication again (DefaultsRules.withinGrace). ON: 60 s.
         *  OFF: 5 s. It only says whether a lock that is already on the screen needs one; nothing unlocks by it. */
        public static bool LockDelayOneMinute { get; private set; } = false;

        /* Five switches of the chat page. ON: the cap word of the switch is in the setCaps text of the page (SingleChatPage),
         * and the page asks bridge.cap('<word>') at the moment it decides. No word = the old path. They are `false` until init()
         * has run, so an earlier page gets no word. readPhoto1b reads them. No row on the Developer page. */
        public const string PhotoTileLiteKey = "flagPhotoTileLite";   // cap photoTileLite
        public const string VoiceWaveLiteKey = "flagVoiceWaveLite";   // cap voiceWaveLite
        public const string HistoryInsertOnlyKey = "flagHistoryInsertOnly";   // cap olderInsert
        public const string HistoryAnchorOneTaskKey = "flagHistoryAnchorOneTask";   // cap olderAnchor1
        public const string FadeFromBandKey = "flagFadeFromBand";   // cap fadeBand

        /** ON: the lighter tile of a picture. OFF: the old tile. */
        public static bool PhotoTileLite { get; private set; } = false;
        /** ON: the lighter row of a voice message. OFF: the old row. */
        public static bool VoiceWaveLite { get; private set; } = false;
        /** ON: a page of older messages is inserted above the others. OFF: the whole log is drawn again. */
        public static bool HistoryInsertOnly { get; private set; } = false;
        /** ON: the scroll place is taken and put back in one task. OFF: in two pushes. */
        public static bool HistoryAnchorOneTask { get; private set; } = false;
        /** ON: the fade of the rows behind the message field starts its walk at the field. OFF: at the newest row. */
        public static bool FadeFromBand { get; private set; } = false;

        /** The cap words of the five switches, in the ORDER of the text of the chat page (and of photo1bFlagsLine). */
        private static readonly string[] Photo1bCapWords = { "photoTileLite", "voiceWaveLite", "olderInsert", "olderAnchor1", "fadeBand" };

        /** The one start line: `[FLAGS] photo1b tilelite=<0|1> voicelite=<0|1> olderinsert=<0|1> olderanchor=<0|1> fadeband=<0|1>`
         *  (fixed words and 0|1 only; written in EVERY build). */
        public static string photo1bFlagsLine(bool tileLite, bool voiceLite, bool olderInsert, bool olderAnchor, bool fadeBand)
        {
            return "[FLAGS] photo1b tilelite=" + (tileLite ? "1" : "0") + " voicelite=" + (voiceLite ? "1" : "0")
                + " olderinsert=" + (olderInsert ? "1" : "0") + " olderanchor=" + (olderAnchor ? "1" : "0")
                + " fadeband=" + (fadeBand ? "1" : "0");
        }

        /** The comma-led cap text of the ON switches, in the fixed order `,photoTileLite,voiceWaveLite,olderInsert,olderAnchor1,fadeBand`;
         *  a switch that is OFF drops only its own word; all OFF = "" (the chat page then adds nothing = the old paths). */
        public static string photo1bChatCaps(bool tileLite, bool voiceLite, bool olderInsert, bool olderAnchor, bool fadeBand)
        {
            return (tileLite ? "," + Photo1bCapWords[0] : "") + (voiceLite ? "," + Photo1bCapWords[1] : "")
                + (olderInsert ? "," + Photo1bCapWords[2] : "") + (olderAnchor ? "," + Photo1bCapWords[3] : "")
                + (fadeBand ? "," + Photo1bCapWords[4] : "");
        }

        /** The caps text SingleChatPage appends (`caps += SpixiFlags.Photo1bChatCaps;`): the five switches as they stand now. */
        public static string Photo1bChatCaps => photo1bChatCaps(PhotoTileLite, VoiceWaveLite, HistoryInsertOnly, HistoryAnchorOneTask, FadeFromBand);

        /** Read ONCE, by init(): the five preferences, absent = ON, a stored 0 acts only in dev mode. A read that throws keeps
         *  all five ON and logs nothing of its own; the [FLAGS] photo1b line is the only line from here. */
        private static void readPhoto1b()
        {
            bool dev = false;
            int tl = 1, vl = 1, oi = 1, oa = 1, fb = 1;
            try
            {
                dev = Preferences.Default.Get("devMode", false);
                tl = Preferences.Default.Get(PhotoTileLiteKey, 1);
                vl = Preferences.Default.Get(VoiceWaveLiteKey, 1);
                oi = Preferences.Default.Get(HistoryInsertOnlyKey, 1);
                oa = Preferences.Default.Get(HistoryAnchorOneTaskKey, 1);
                fb = Preferences.Default.Get(FadeFromBandKey, 1);
            }
            catch (Exception)
            {
                dev = false;
                tl = vl = oi = oa = fb = 1;
            }
            PhotoTileLite = S16PassRules.effectiveFlag(dev, tl);
            VoiceWaveLite = S16PassRules.effectiveFlag(dev, vl);
            HistoryInsertOnly = S16PassRules.effectiveFlag(dev, oi);
            HistoryAnchorOneTask = S16PassRules.effectiveFlag(dev, oa);
            FadeFromBand = S16PassRules.effectiveFlag(dev, fb);
            Logging.info(photo1bFlagsLine(PhotoTileLite, VoiceWaveLite, HistoryInsertOnly, HistoryAnchorOneTask, FadeFromBand));
        }

        /* What the pages of a NEW account start with (PageDefaultsRules.cs). Only LaunchPage asks for them, when an account is
         * made or restored; an account that is already there keeps its settings. `false` until init() has run. No row on the
         * Developer page. */
        public const string DefaultMediaTapKey = "flagDefaultMediaTap";
        public const string DefaultListCompactKey = "flagDefaultListCompact";

        /** ON: a new account starts with "Load pictures and GIFs" Off, a tap loads (`spixi.media.autoload = 'off'`).
         *  OFF: nothing is written. */
        public static bool DefaultMediaTapToLoad { get; private set; } = false;
        /** ON: on the desktop a new account starts with the compact chats list (`spixi.chat.listdensity = 'compact'`).
         *  OFF: nothing is written. */
        public static bool DefaultListCompact { get; private set; } = false;

        /** Read ONCE, by init(), right after readPhoto1b: the two preferences, absent = ON, a stored 0 acts only in dev mode. A
         *  read that throws keeps both ON and logs nothing of its own; the [FLAGS] fixb4 line is the only line from here. */
        private static void readFixb4()
        {
            bool dev = false;
            int mt = 1, lc = 1;
            try
            {
                dev = Preferences.Default.Get("devMode", false);
                mt = Preferences.Default.Get(DefaultMediaTapKey, 1);
                lc = Preferences.Default.Get(DefaultListCompactKey, 1);
            }
            catch (Exception)
            {
                dev = false;
                mt = lc = 1;
            }
            DefaultMediaTapToLoad = S16PassRules.effectiveFlag(dev, mt);
            DefaultListCompact = S16PassRules.effectiveFlag(dev, lc);
            Logging.info(PageDefaultsRules.flagsLine(DefaultMediaTapToLoad, DefaultListCompact));
        }

        /** Dev mode ends: SpareKeepShortSleep goes to the old path in THIS process. The next start has the default again,
         *  because each caller also removes the stored key of this switch. The other switches need nothing: until the next start
         *  a switch that is OFF only keeps the old path. Two callers: HomePage (`ixian:disableDevMode`), BEFORE it drops the
         *  spare chat page, so that a kept spare goes with it; and the wipe of the account (SettingsPage.wipeEverything). */
        public static void leaveDevMode()
        {
            SpareKeepShortSleep = false;
        }

        public static void init()
        {
            UnobservedFlags.read();
            AddAgainFlags.read();
            OpenFailFlags.read();
            PushRowFlags.read();
            ProofStartFlags.read();
            AgentLookFlags.read();
            AgentFormatFlags.read();
            AgentFieldFlags.read();
            EveryThreadFlags.read();
            AgentThreadFlags.read();
            PhoneFontFlags.read();
            SeenNowFlags.read();
            AgentWorkFlags.read();
            AlbumGeoFlags.read();
            AvatarHealFlags.read();
            bool dev = false;
            int sp = 1, mg = 1, sb = 1, sm = 1, fs = 1, sg = 1;
            int vi = 1, vh = 1;   // V1IxiHelp, V1Hints
            int ah = 1;   // S20AddrHelp
            int xi = 1, xs = 1, xp = 1, xc = 1, xh = 1, xw = 1;   // SafeAppId, SafeStorage, SafePick, NativeConfirm, HistoryLock, WinAppMarker
            int pw = 1, pr = 1, pk = 1, pn = 1;   // WarmOnIdle, SpareRearm, SpareKeepShortSleep, PhoneNoEmptyDetail
            int fc = 1, fd = 1;   // ConfirmSafeDefault, DividerHoverLine
            int fp = 1, fm = 1;   // PayConfirmSafeDefault, MiniAppConfirmSafeDefault
            int qa = 1, qf = 1, qt = 1, qv = 1;   // PhotoMediaAfterPaint, PhotoFewerFileChecks, PhotoThumbStore, VoicePeaksStore
            int da = 0, dp = 1, dl = 1;   // DefaultAppLockOn (absent = 0), DefaultPayConfirmOn, LockDelayOneMinute
            try
            {
                dev = Preferences.Default.Get("devMode", false);
                sp = Preferences.Default.Get(SecureWalletPassKey, 1);
                mg = Preferences.Default.Get(MediaInputGateKey, 1);
                sb = Preferences.Default.Get(S17BridgeKey, 1);
                sm = Preferences.Default.Get(S17MomentsKey, 1);
                fs = Preferences.Default.Get(S20FileSizeKey, 1);
                sg = Preferences.Default.Get(S20GKey, 1);
                vi = Preferences.Default.Get(V1IxiHelpKey, 1);
                vh = Preferences.Default.Get(V1HintsKey, 1);
                ah = Preferences.Default.Get(S20AddrHelpKey, 1);
                xi = Preferences.Default.Get(SafeAppIdKey, 1);
                xs = Preferences.Default.Get(SafeStorageKey, 1);
                xp = Preferences.Default.Get(SafePickKey, 1);
                xc = Preferences.Default.Get(NativeConfirmKey, 1);
                xh = Preferences.Default.Get(HistoryLockKey, 1);
                xw = Preferences.Default.Get(WinAppMarkerKey, 1);
                pw = Preferences.Default.Get(WarmOnIdleKey, 1);
                pr = Preferences.Default.Get(SpareRearmKey, 1);
                pk = Preferences.Default.Get(SpareKeepShortSleepKey, 1);
                pn = Preferences.Default.Get(PhoneNoEmptyDetailKey, 1);
                fc = Preferences.Default.Get(ConfirmSafeDefaultKey, 1);
                fd = Preferences.Default.Get(DividerHoverLineKey, 1);
                fp = Preferences.Default.Get(PayConfirmSafeDefaultKey, 1);
                fm = Preferences.Default.Get(MiniAppConfirmSafeDefaultKey, 1);
                qa = Preferences.Default.Get(PhotoMediaAfterPaintKey, 1);
                qf = Preferences.Default.Get(PhotoFewerFileChecksKey, 1);
                qt = Preferences.Default.Get(PhotoThumbStoreKey, 1);
                qv = Preferences.Default.Get(VoicePeaksStoreKey, 1);
                da = Preferences.Default.Get(DefaultAppLockOnKey, 0);
                dp = Preferences.Default.Get(DefaultPayConfirmOnKey, 1);
                dl = Preferences.Default.Get(LockDelayOneMinuteKey, 1);
            }
            catch (Exception ex)
            {
                // A preference read that throws keeps the defaults (ON; DefaultAppLockOn: OFF): a read error moves no flag from its default.
                dev = false;
                Logging.warn("[FLAGS] read failed (" + ex.GetType().Name + ")");
            }
            SecureWalletPass = S16PassRules.effectiveFlag(dev, sp);
            MediaInputGate = S16PassRules.effectiveFlag(dev, mg);
            Logging.info(S16PassRules.flagsLine(SecureWalletPass, MediaInputGate));
            S17Bridge = S16PassRules.effectiveFlag(dev, sb);
            Logging.info(S17Rules.flagLine(S17Bridge));
            S17Moments = S16PassRules.effectiveFlag(dev, sm);
            Logging.info(S17MomentRules.flagLine(S17Moments));
            S20FileSize = S16PassRules.effectiveFlag(dev, fs);
            Logging.info(S11MediaRules.fileSizeFlagLine(S20FileSize));
            S20G = S16PassRules.effectiveFlag(dev, sg);
            Logging.info(S20GRules.flagLine(S20G));
            V1IxiHelp = S16PassRules.effectiveFlag(dev, vi);
            Logging.info(V1AMRules.flagLineIxiHelp(V1IxiHelp));
            V1Hints = S16PassRules.effectiveFlag(dev, vh);
            Logging.info(V1AMRules.flagLineHints(V1Hints));
            S20AddrHelp = S16PassRules.effectiveFlag(dev, ah);
            Logging.info(S20IRules.flagLineAddrHelp(S20AddrHelp));
            SafeAppId = S16PassRules.effectiveFlag(dev, xi);
            SafeStorage = S16PassRules.effectiveFlag(dev, xs);
            SafePick = S16PassRules.effectiveFlag(dev, xp);
            NativeConfirm = S16PassRules.effectiveFlag(dev, xc);
            HistoryLock = S16PassRules.effectiveFlag(dev, xh);
            WinAppMarker = S16PassRules.effectiveFlag(dev, xw);
            Logging.info(SafetyRules.flagsLine(SafeAppId, SafeStorage, SafePick, NativeConfirm, HistoryLock, WinAppMarker));
            WarmOnIdle = S16PassRules.effectiveFlag(dev, pw);
            SpareRearm = S16PassRules.effectiveFlag(dev, pr);
            SpareKeepShortSleep = S16PassRules.effectiveFlag(dev, pk);
            PhoneNoEmptyDetail = S16PassRules.effectiveFlag(dev, pn);
            Logging.info(PerfB1Rules.flagsLine(WarmOnIdle, SpareRearm, SpareKeepShortSleep, PhoneNoEmptyDetail));
            ConfirmSafeDefault = S16PassRules.effectiveFlag(dev, fc);
            DividerHoverLine = S16PassRules.effectiveFlag(dev, fd);
            Logging.info(FixB1Rules.flagsLine(ConfirmSafeDefault, DividerHoverLine));
            PayConfirmSafeDefault = S16PassRules.effectiveFlag(dev, fp);
            MiniAppConfirmSafeDefault = S16PassRules.effectiveFlag(dev, fm);
            Logging.info(FixB2Rules.flagsLine(PayConfirmSafeDefault, MiniAppConfirmSafeDefault));
            PhotoMediaAfterPaint = S16PassRules.effectiveFlag(dev, qa);
            PhotoFewerFileChecks = S16PassRules.effectiveFlag(dev, qf);
            PhotoThumbStore = S16PassRules.effectiveFlag(dev, qt) && ChatMediaStore.platformOn;
            VoicePeaksStore = S16PassRules.effectiveFlag(dev, qv) && ChatMediaStore.platformOn;
            Logging.info(PhotoOpenRules.flagsLine(PhotoMediaAfterPaint, PhotoFewerFileChecks, PhotoThumbStore, VoicePeaksStore));
            DefaultAppLockOn = DefaultsRules.appLockSwitch(dev, da);
            DefaultPayConfirmOn = S16PassRules.effectiveFlag(dev, dp);
            LockDelayOneMinute = S16PassRules.effectiveFlag(dev, dl);
            Logging.info(DefaultsRules.flagsLine(DefaultAppLockOn, DefaultPayConfirmOn, LockDelayOneMinute));
            readPhoto1b();   // the five switches of the chat page, with a [FLAGS] line of their own
            readFixb4();   // the two page defaults of a new account, with a [FLAGS] line of their own
        }

#if SPIXI_DEV_COEXIST
        /** Developer build only: an extra of the launch intent (PerfB1ExtraRules.ExtraName, read by MainActivity) sets the four
         *  switches of PerfB1DevKeys. Only while dev mode is on, and only in the exact form of PerfB1ExtraRules.parse: then the
         *  four values are stored and ONE fixed line is logged; anything else stores and logs nothing. The values act at the
         *  NEXT start; no switch of this process changes. */
        internal static bool storePerfB1Extra(string? value)
        {
            try
            {
                bool dev = Preferences.Default.Get("devMode", false);
                int[]? v = PerfB1ExtraRules.parse(dev, value);
                if (v == null || v.Length != PerfB1DevKeys.Length)
                {
                    return false;
                }
                for (int i = 0; i < PerfB1DevKeys.Length; i++)
                {
                    Preferences.Default.Set(PerfB1DevKeys[i], v[i]);
                }
                Logging.info(PerfB1ExtraRules.StoredLine);
                return true;
            }
            catch (Exception)
            {
                return false;
            }
        }
#endif
    }

    /* Two switches of "load older messages" in a chat (docs/histcs-mechanisms.md): LoadMoreOffUi and FirstOlderPage50. With
     * both OFF the path is SingleChatPage.onLoadMore. The pure rules of the new path stand here too, so that the test harness
     * runs them with this file: no MAUI type and no Core type in them. The log text: fixed words and numbers only. */
    public static class HistcsFlags
    {
        public const string LoadMoreOffUiKey = "flagLoadMoreOffUi";
        public const string FirstOlderPage50Key = "flagFirstOlderPage50";
        /** ON: a page of older messages is read and built on a pool thread. OFF: on the UI thread (onLoadMore). */
        public static bool LoadMoreOffUi { get { ensureRead(); return offUi; } }
        /** ON: the first page of older messages has 50 rows. OFF: 100. */
        public static bool FirstOlderPage50 { get { ensureRead(); return firstPage50; } }
        private static bool offUi = false;
        private static bool firstPage50 = false;
        private static int readDone = 0;                     // 1 once read() has set the two values
        private static readonly object readLock = new object();
        private static int flagsLineTaken = 0;   // 1 once the [FLAGS] histcs line was handed out (takeFlagsLine)

        /* Read at the first use (the first chat that loads), once for each process, NOT by SpixiFlags.init(). The values cannot
         * change in the process after that. */
        internal static void ensureRead()
        {
            if (System.Threading.Volatile.Read(ref readDone) != 0)
            {
                return;
            }
            lock (readLock)
            {
                if (readDone == 0)
                {
                    read();
                }
            }
        }

        /** The read (ensureRead calls it once; the csh tests call it again over a changed store): absent = ON; a stored 0 acts
         *  only while devMode is on (S16PassRules.effectiveFlag); a throw keeps both ON. Logs NOTHING. */
        internal static void read()
        {
            // No log line on any path: the [FLAGS] histcs line is written once, at the first load of older messages.
            bool dev = false;
            int lo = 1, fp = 1;
            try
            {
                dev = Preferences.Default.Get("devMode", false);
                lo = Preferences.Default.Get(LoadMoreOffUiKey, 1);
                fp = Preferences.Default.Get(FirstOlderPage50Key, 1);
            }
            catch (Exception)
            {
                dev = false;   // a store that throws keeps the defaults (ON): the flags only ever turn OFF on purpose
                lo = fp = 1;
            }
            offUi = S16PassRules.effectiveFlag(dev, lo);
            firstPage50 = S16PassRules.effectiveFlag(dev, fp);
            System.Threading.Volatile.Write(ref readDone, 1);
        }

        /** `[FLAGS] histcs loadmoreoffui=<0|1> firstpage50=<0|1>` — fixed words and 0|1 only. */
        public static string flagsLine(bool offUi, bool firstPage50)
        {
            return "[FLAGS] histcs loadmoreoffui=" + (offUi ? "1" : "0") + " firstpage50=" + (firstPage50 ? "1" : "0");
        }

        /** True exactly once per process (Interlocked): the caller then logs flagsLine(...) (every build). */
        internal static bool takeFlagsLine()
        {
            return System.Threading.Interlocked.Exchange(ref flagsLineTaken, 1) == 0;
        }
    }

    /** Why a page of older messages pushed nothing (None = it is kept). */
    internal enum OlderDrop { None = 0, Busy, Closed, Channel, Load, Anchor }

    internal static class HistoryOlderRules
    {
        public const string LoadMoreInBody = "chat loadmore in";

        private static string n(long v)
        {
            return (v < 0 ? 0 : v).ToString(System.Globalization.CultureInfo.InvariantCulture);
        }

        /** `chat older read passes=<p> window=<w> ms=<m> flush=<f>` (negative → 0, invariant digits). */
        public static string olderReadBody(int passes, int window, long ms, long flushMs)
        {
            return "chat older read passes=" + n(passes) + " window=" + n(window) + " ms=" + n(ms) + " flush=" + n(flushMs);
        }

        /** `chat older push n=<n> json=<j> build=<b>` (negative → 0). */
        public static string olderPushBody(int rows, int jsonLength, long buildMs)
        {
            return "chat older push n=" + n(rows) + " json=" + n(jsonLength) + " build=" + n(buildMs);
        }

        /** `chat older drop why=<busy|closed|channel|load|anchor>`; None → "chat older drop why=none" is NEVER asked (callers log only a drop). */
        public static string olderDropBody(OlderDrop why)
        {
            string w = why switch
            {
                OlderDrop.Busy => "busy",
                OlderDrop.Closed => "closed",
                OlderDrop.Channel => "channel",
                OlderDrop.Load => "load",
                OlderDrop.Anchor => "anchor",
                _ => "none",   // a fixed word for any other value: the line stays in the grammar
            };
            return "chat older drop why=" + w;
        }

        /** The window after one load of older messages: show + step. ONLY with firstPage50 false, a result of exactly 100 takes
         *  one more step: the count that onLoadMore makes. */
        public static uint nextShow(uint show, uint step, bool firstPage50)
        {
            // Core answers a read of exactly 100 from its memory, so onLoadMore steps over that number. loadMessages does that by
            // itself; the step here only makes the first older page 100 rows long. OFF keeps it.
            uint r = show + step;
            if (!firstPage50 && r == 100)
            {
                r += step;
            }
            return r;
        }

        /** True when either switch is on (loadMoreIn takes the new path); both OFF = onLoadMore, the old path. */
        public static bool usesNewPath(bool offUi, bool firstPage50)
        {
            return offUi || firstPage50;
        }

        /** The drop rule, in this order: disposed or !sameDoc or !sameChat → Closed; !sameChannel → Channel;
         *  !noLoadSince or !noneInFlight → Load; !sameAnchor → Anchor; else None (keep). */
        public static OlderDrop decide(bool disposed, bool sameDoc, bool sameChat, bool sameChannel, bool noLoadSince, bool noneInFlight, bool sameAnchor)
        {
            if (disposed || !sameDoc || !sameChat)
            {
                return OlderDrop.Closed;
            }
            if (!sameChannel)
            {
                return OlderDrop.Channel;
            }
            if (!noLoadSince || !noneInFlight)
            {
                return OlderDrop.Load;   // the clearMessages of another load would wipe the older rows or draw them twice
            }
            if (!sameAnchor)
            {
                return OlderDrop.Anchor;   // a load in flight at the request ended and handed the shell another oldest row
            }
            return OlderDrop.None;
        }

        /** Runs `body` through `schedule` (Task.Run in the app) with the busy guard ALREADY entered by the caller WITH `owner`:
         *  body's throw → onFail(e); then after() (its throw swallowed); then busy.leave(owner) — on every path. A throw of
         *  schedule itself → busy.leave(owner), onFail(e), returns false. Returns true when scheduled. */
        public static bool schedule(OlderBusy busy, object owner, Action<Action> schedule, Action body, Action<Exception> onFail, Action after)
        {
            // Each leave names its owner: the page can have freed the guard already at its pushes (olderPushed), and a newer page
            // that entered since must not be freed by this one. The guard is freed on EVERY path and only after the job has ended:
            // a guard that stays busy ends "load older" for the life of the page. A throw of onFail is swallowed too: nothing
            // escapes onto the pool or the UI thread.
            Action run = () =>
            {
                try
                {
                    body();
                }
                catch (Exception e)
                {
                    try
                    {
                        onFail(e);
                    }
                    catch (Exception)
                    {
                    }
                }
                finally
                {
                    try
                    {
                        after();
                    }
                    catch (Exception)
                    {
                    }
                    busy.leave(owner);
                }
            };
            try
            {
                schedule(run);
                return true;
            }
            catch (Exception e)
            {
                busy.leave(owner);
                try
                {
                    onFail(e);
                }
                catch (Exception)
                {
                }
                return false;
            }
        }
    }

    /** The busy guard: one older page at a time. Interlocked; never blocks. It knows its OWNER: a page frees it as soon as its
     *  pushes are out (the next request may start while the media of the page still load), and the later leave of the task of
     *  that page then frees no NEWER owner. */
    internal sealed class OlderBusy
    {
        private object? owner = null;   // null = free; else the token of the older page that runs

        public bool tryEnter(object owner)   // null → owner; false when held
        {
            return System.Threading.Interlocked.CompareExchange(ref this.owner, owner, null) == null;
        }

        public void leave(object owner)      // owner → null; a leave with any other token changes nothing (idempotent)
        {
            System.Threading.Interlocked.CompareExchange(ref this.owner, null, owner);
        }

        public bool held
        {
            get { return System.Threading.Volatile.Read(ref owner) != null; }
        }
    }

    /** The push gate of one chat page (docs/histcs-mechanisms.md, section 4). */
    internal sealed class OlderPushGate
    {
        /* `started` / `finished` count every OTHER loadMessages (not the older page's own). The older page holds the gate from its
         * check to its last push, so another load starts wholly before its check (→ drop) or wholly after its pushes (its
         * clearMessages wipes and draws again). Lock order: Core's list lock → gate; nothing waits for the UI thread under it. */
        private readonly object gate = new object();
        private long started = 0;
        private long finished = 0;

        /** A snapshot of the counters, taken at the request (UI thread). */
        public readonly struct Ticket
        {
            public readonly long started0;

            public Ticket(long started0)
            {
                this.started0 = started0;
            }
        }

        public Ticket ticket()
        {
            lock (gate)
            {
                return new Ticket(started);
            }
        }

        /** Every OTHER loadMessages: on = false → null (nothing counted, the switch-OFF path). Else started++ now (under the
         *  gate) and a disposable whose FIRST Dispose does finished++ (under the gate); a second Dispose does nothing. */
        public IDisposable? beginOther(bool on)
        {
            if (!on)
            {
                return null;
            }
            lock (gate)
            {
                started++;
            }
            return new OtherLoad(this);
        }

        private sealed class OtherLoad : IDisposable
        {
            private OlderPushGate? owner;

            public OtherLoad(OlderPushGate owner)
            {
                this.owner = owner;
            }

            public void Dispose()
            {
                OlderPushGate? g = System.Threading.Interlocked.Exchange(ref owner, null);   // the FIRST Dispose only
                if (g == null)
                {
                    return;
                }
                lock (g.gate)
                {
                    g.finished++;
                }
            }
        }

        /** Monitor.Enter(the gate); sets held = true. Blocks while another thread holds it. */
        public void enter(ref bool held)
        {
            if (held)
            {
                return;   // already entered through this flag: Monitor.Enter(obj, ref true) would throw
            }
            bool taken = false;
            System.Threading.Monitor.Enter(gate, ref taken);
            held = taken;
        }

        /** Only while entered: (no load started since the ticket, no other load in flight now). */
        public (bool noLoadSince, bool noneInFlight) counters(Ticket t)
        {
            lock (gate)
            {
                return (started == t.started0, started == finished);
            }
        }

        /** Monitor.Exit when held; held = false. Safe to call twice; never throws when not held. */
        public void exit(ref bool held)
        {
            if (!held)
            {
                return;
            }
            held = false;
            if (System.Threading.Monitor.IsEntered(gate))   // never a SynchronizationLockException (another thread's flag)
            {
                System.Threading.Monitor.Exit(gate);
            }
        }
    }

    /* Three switches of the app lock (docs/lockb-mechanisms.md). Absent = ON; a stored 0 acts only while devMode is on
     * (S16PassRules.effectiveFlag). Read at the first use, once for each process, NOT by SpixiFlags.init(). The log text: fixed
     * words and 0|1 only. */
    public static class LockbFlags
    {
        public const string HoldWhileDeferredKey = "flagLockHoldWhileDeferred";
        public const string NoAlertNoCredentialKey = "flagLockNoAlertNoCredential";
        public const string SecondClockKey = "flagLockSecondClock";
        /** Android. ON: a pause lock whose prompt still waits holds its password form back (the push setAuthPending "True" / "1"), and goes
         *  away with no animation after an unlock. OFF: no such push (the page shows the form after 3 s), and the usual animation. */
        public static bool HoldWhileDeferred { get { ensureRead(); return hold; } }
        /** ON: no "Authentication Failed" alert when the prompt answers NotAvailable or Denied. OFF: the alert after every prompt
         *  that did not authenticate. The password form opens with both. */
        public static bool NoAlertNoCredential { get { ensureRead(); return noAlert; } }
        /** Android. ON: the time away is measured with a second clock too (LockClockRules). OFF: with the wall clock alone. */
        public static bool SecondClock { get { ensureRead(); return clock; } }
        private static bool hold = false;
        private static bool noAlert = false;
        private static bool clock = false;
        private static int readDone = 0;                     // 1 once read() has set the three values
        private static readonly object readLock = new object();

        /** Once per process (the first property read); the [FLAGS] lockb line is written once, here. */
        internal static void ensureRead()
        {
            if (System.Threading.Volatile.Read(ref readDone) != 0)
            {
                return;
            }
            bool first = false;
            lock (readLock)
            {
                if (readDone == 0)
                {
                    read();
                    first = true;
                }
            }
            if (first)
            {
                try
                {
                    Logging.info(flagsLine(hold, noAlert, clock));
                }
                catch (Exception)
                {
                }
            }
        }

        /** The read (ensureRead calls it once; the csh tests call it again over a changed store): absent = ON; a stored 0 acts
         *  only while devMode is on; a store that throws keeps all three ON. Logs NOTHING. */
        internal static void read()
        {
            bool dev = false;
            int h = 1, n = 1, c = 1;
            try
            {
                dev = Preferences.Default.Get("devMode", false);
                h = Preferences.Default.Get(HoldWhileDeferredKey, 1);
                n = Preferences.Default.Get(NoAlertNoCredentialKey, 1);
                c = Preferences.Default.Get(SecondClockKey, 1);
            }
            catch (Exception)
            {
                dev = false;   // the flags only ever turn OFF on purpose
                h = n = c = 1;
            }
            hold = S16PassRules.effectiveFlag(dev, h);
            noAlert = S16PassRules.effectiveFlag(dev, n);
            clock = S16PassRules.effectiveFlag(dev, c);
            System.Threading.Volatile.Write(ref readDone, 1);
        }

        /** `[FLAGS] lockb hold=<0|1> noalert=<0|1> clock=<0|1>` — fixed words and 0|1 only. */
        public static string flagsLine(bool hold, bool noAlert, bool clock)
        {
            return "[FLAGS] lockb hold=" + (hold ? "1" : "0") + " noalert=" + (noAlert ? "1" : "0") + " clock=" + (clock ? "1" : "0");
        }
    }

    /* Two switches, one per change; OFF = the old path. OpusManagedOnly: the Opus factory makes the managed codec and never
     * probes for a native library. DeclineClears: the Home decline also runs the Sent sweep and drops the chat's kept media.
     * Absent = ON; a stored 0 acts only in dev mode (S16PassRules.effectiveFlag); read lazily, once per process; the one
     * [FLAGS] line holds fixed words and 0|1 only. */
    public static class SmallFixFlags
    {
        public const string OpusManagedOnlyKey = "flagOpusManagedOnly";
        public const string DeclineClearsKey = "flagDeclineClears";
        public static bool OpusManagedOnly => (bits() & 1) != 0;
        public static bool DeclineClears => (bits() & 2) != 0;
        private static int state = -1;   // -1 = not read yet, else the two switches as bits 1, 2

        private static int bits()
        {
            int b = System.Threading.Volatile.Read(ref state);
            if (b >= 0) return b;
            b = read();
            if (System.Threading.Interlocked.CompareExchange(ref state, b, -1) == -1)
            {
                try { Logging.info(flagsLine(b)); } catch (Exception) { }
            }
            return System.Threading.Volatile.Read(ref state);
        }

        /** A store that throws keeps both ON. Logs nothing. */
        internal static int read()
        {
            bool dev = false;
            int o = 1, d = 1;
            try
            {
                dev = Preferences.Default.Get("devMode", false);
                o = Preferences.Default.Get(OpusManagedOnlyKey, 1);
                d = Preferences.Default.Get(DeclineClearsKey, 1);
            }
            catch (Exception)
            {
                dev = false;
            }
            return (S16PassRules.effectiveFlag(dev, o) ? 1 : 0) | (S16PassRules.effectiveFlag(dev, d) ? 2 : 0);
        }

        public static string flagsLine(int b) => "[FLAGS] fixb5 opusmanaged=" + (b & 1) + " declineclears=" + (b >> 1 & 1);
    }
    /* Three switches, one per change; OFF = the old path. MacSaveToFolder: on the Mac, Save / Back up offer a save
     * window and Add to Photos beside the old share menu. AppIconReencode: the home screen gets a small PNG copy of each
     * mini-app icon that C# made once, never the package's own bytes. SwipeTouchLock: the cap `swipeTouchLock` on home (a
     * chat-row swipe that is locked sideways also stops the touch scroll). Absent = ON; a stored 0 acts only in dev mode
     * (S16PassRules.effectiveFlag); read lazily, once per process; the one [FLAGS] line holds fixed words and 0|1 only. */
    public static class MacfixaFlags
    {
        public const string MacSaveToFolderKey = "flagMacSaveToFolder";
        public const string AppIconReencodeKey = "flagAppIconReencode";
        public const string SwipeTouchLockKey = "flagSwipeTouchLock";
        public static bool MacSaveToFolder => (bits() & 1) != 0;
        public static bool AppIconReencode => (bits() & 2) != 0;
        public static bool SwipeTouchLock => (bits() & 4) != 0;
        private static int state = -1;   // -1 = not read yet, else the three switches as bits 1, 2, 4

        private static int bits()
        {
            int b = System.Threading.Volatile.Read(ref state);
            if (b >= 0) return b;
            b = read();
            if (System.Threading.Interlocked.CompareExchange(ref state, b, -1) == -1)
            {
                try { Logging.info(flagsLine(b)); } catch (Exception) { }
            }
            return System.Threading.Volatile.Read(ref state);
        }

        /** A store that throws keeps all three ON (a stored 0 acts only in dev mode, so a partial read is all ON too). Logs nothing. */
        internal static int read()
        {
            try
            {
                bool dev = Preferences.Default.Get("devMode", false);
                return on(dev, MacSaveToFolderKey, 1) | on(dev, AppIconReencodeKey, 2) | on(dev, SwipeTouchLockKey, 4);
            }
            catch (Exception)
            {
                return 7;
            }
        }

        private static int on(bool dev, string key, int bit) => S16PassRules.effectiveFlag(dev, Preferences.Default.Get(key, 1)) ? bit : 0;

        public static string flagsLine(int b) => "[FLAGS] macfixa macsave=" + (b & 1) + " iconreencode=" + (b >> 1 & 1) + " swipelock=" + (b >> 2 & 1);
    }

    /** Mac Catalyst only. On: no share menu gets a CompletionWithItemsHandler (the binding throws on the items that macOS gives
     *  back). OFF: the base calls. Absent = ON; a stored 0 acts only in dev mode; read once per process, at the first share. */
    public static class MacShareFlags
    {
        public const string NoItemsHandlerKey = "flagMacShareNoItems";
        public static bool NoItemsHandler => bits() != 0;
        private static int state = -1;   // -1 = not read yet

        private static int bits()
        {
            int b = System.Threading.Volatile.Read(ref state);
            if (b >= 0) return b;
            b = read();
            if (System.Threading.Interlocked.CompareExchange(ref state, b, -1) == -1) { try { Logging.info(flagsLine(b)); } catch (Exception) { } }
            return System.Threading.Volatile.Read(ref state);
        }

        /** A store that throws keeps it ON. Logs nothing. */
        internal static int read()
        {
            try { return S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(NoItemsHandlerKey, 1)) ? 1 : 0; }
            catch (Exception) { return 1; }
        }

        public static string flagsLine(int b) => "[FLAGS] macshare noitems=" + (b & 1);
    }

    /** Mac Catalyst only. On: Scan QR reads the code with a native camera view (SMacQrScanner). OFF: the page's own path.
     *  Absent = ON; a stored 0 acts only in dev mode; read once per process, at the first scan page. */
    public static class MacScanFlags
    {
        public const string NativeScanKey = "flagMacNativeScan";
        public static bool NativeScan => bits() != 0;
        private static int state = -1;   // -1 = not read yet

        private static int bits()
        {
            int b = System.Threading.Volatile.Read(ref state);
            if (b >= 0) return b;
            b = read();
            if (System.Threading.Interlocked.CompareExchange(ref state, b, -1) == -1) { try { Logging.info(flagsLine(b)); } catch (Exception) { } }
            return System.Threading.Volatile.Read(ref state);
        }

        /** A store that throws keeps it ON. Logs nothing. */
        internal static int read()
        {
            try { return S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(NativeScanKey, 1)) ? 1 : 0; }
            catch (Exception) { return 1; }
        }

        public static string flagsLine(int b) => "[FLAGS] macscan native=" + (b & 1);
    }

    /** The switch of the Sent sweep in SentSweepOnForget. ON: after the local data of a contact is forgotten, the sweep of the
     *  Sent folder runs too. OFF: no sweep there. Absent = ON; a stored 0 acts only in dev mode; read once per process, at the first use. */
    public static class QuoteBox2Flags
    {
        public const string SweepOnForgetKey = "flagSweepOnForget";
        public static bool SweepOnForget => bits() != 0;
        private static int state = -1;   // -1 = not read yet

        private static int bits()
        {
            int b = System.Threading.Volatile.Read(ref state);
            if (b >= 0) return b;
            b = read();
            if (System.Threading.Interlocked.CompareExchange(ref state, b, -1) == -1) { try { Logging.info(flagsLine(b)); } catch (Exception) { } }
            return System.Threading.Volatile.Read(ref state);
        }

        /** A store that throws keeps it ON. Logs nothing. */
        internal static int read()
        {
            bool dev = false;
            int s = 1;
            try { dev = Preferences.Default.Get("devMode", false); s = Preferences.Default.Get(SweepOnForgetKey, 1); }
            catch (Exception) { dev = false; }
            return S16PassRules.effectiveFlag(dev, s) ? 1 : 0;
        }

        public static string flagsLine(int b) => "[FLAGS] quotebox2 sweeponforget=" + (b & 1);
    }

#if SPIXI_DEV_COEXIST
    /** Developer build only: the words of the [QB2] line of a reply match — a message id and counts, never a text, a name
     *  or an address (SingleChatPage.tryReplyMatch logs it). */
    public static class ReplyMatchLog
    {
        /** The candidates under the reply line's probe keys (those of ReplyQuote.tryMatch), with no time or self filter. */
        public static int candidates(string? text, ReplyQuote.Index? index)
        {
            if (index == null || !ReplyQuote.splitShape(text, out string line, out _)) return 0;
            string rest = line.Substring(ReplyQuote.LinePrefix.Length);
            int n = 0;
            for (int p = -1; p < Math.Min(rest.Length, ReplyQuote.MaxNameProbeChars); p++)
            {
                if (p >= 0 && (p + 1 >= rest.Length || rest[p] != ':' || rest[p + 1] != ' ')) continue;
                if (index.byExcerpt.TryGetValue(p < 0 ? rest : rest.Substring(p + 2), out var list)) n += list.Count;
            }
            return n;
        }

        public static string body(string? replyIdHex, bool found, int cand, int deep, int idx, bool viaLoad, bool uiThread)
        {
            bool hex = replyIdHex != null && System.Text.RegularExpressions.Regex.IsMatch(replyIdHex, "^[0-9a-f]{1,64}\\z");
            return "reply match reply=" + (hex ? replyIdHex : "-") + " found=" + (found ? 1 : 0) + " cand=" + Math.Max(cand, 0)
                + " deep=" + Math.Max(deep, -1) + " idx=" + Math.Max(idx, 0) + " via=" + (viaLoad ? "load" : "live") + " ui=" + (uiThread ? 1 : 0);
        }
    }
#endif

    /* Three switches, one per change; OFF = the old path. MediaOrigin: chat pictures by a local link from C#'s own handler
     * (else the data: pushes). MediaKeep: the chat page keeps decoded pictures across re-renders. TrimHook: the Android trim
     * levels that still fire drop the hidden views. Absent = ON; a stored 0 acts only in dev mode (S16PassRules.effectiveFlag).
     * Read lazily, once per process; the one [FLAGS] line holds fixed words and 0|1 only. */
    public static class ImgurlFlags
    {
        public const string MediaOriginKey = "flagMediaOrigin";
        public const string MediaKeepKey = "flagMediaKeep";
        public const string TrimHookKey = "flagTrimHook";
        public static bool MediaOrigin => (bits() & 1) != 0;
        public static bool MediaKeep => (bits() & 2) != 0;
        public static bool TrimHook => (bits() & 4) != 0;
        private static int state = -1;   // -1 = not read yet, else the three switches as bits 1, 2, 4

        private static int bits()
        {
            int b = System.Threading.Volatile.Read(ref state);
            if (b >= 0) return b;
            b = read();
            if (System.Threading.Interlocked.CompareExchange(ref state, b, -1) == -1)
            {
                try { Logging.info(flagsLine(b)); } catch (Exception) { }
            }
            return System.Threading.Volatile.Read(ref state);
        }

        /** A store that throws keeps all three ON. Logs nothing. */
        internal static int read()
        {
            bool dev = false;
            int m = 1, k = 1, t = 1;
            try
            {
                dev = Preferences.Default.Get("devMode", false);
                m = Preferences.Default.Get(MediaOriginKey, 1);
                k = Preferences.Default.Get(MediaKeepKey, 1);
                t = Preferences.Default.Get(TrimHookKey, 1);
            }
            catch (Exception)
            {
                dev = false;
            }
            return (S16PassRules.effectiveFlag(dev, m) ? 1 : 0) | (S16PassRules.effectiveFlag(dev, k) ? 2 : 0)
                | (S16PassRules.effectiveFlag(dev, t) ? 4 : 0);
        }

        public static string flagsLine(int b) => "[FLAGS] imgurl mediaorigin=" + (b & 1) + " mediakeep=" + (b >> 1 & 1)
            + " trimhook=" + (b >> 2 & 1);
    }

    /* Three switches, one per change; OFF = the old path. MemCollect: one full collection off the UI thread when the app
     * goes to the background (Android: about 3 s after OnPause, or in the trim hook after its drops; once per entry).
     * CacheTrim: SharedItems keeps no previews after its push, and the Android trim hook drops the caches that refill on
     * demand. InvSkipBlock: an announced block above the last accepted AND the network height is not put into the
     * inventory cache. Absent = ON; a stored 0 acts only in dev mode (S16PassRules.effectiveFlag). Read lazily, once per
     * process; the state line is dev-build only (MemoryFlagsLine: fixed words and 0|1). */
    public static class MemoryFlags
    {
        public const string MemCollectKey = "flagMemCollect";
        public const string CacheTrimKey = "flagCacheTrim";
        public const string InvSkipBlockKey = "flagInvSkipBlock";
        public static bool MemCollect => (bits() & 1) != 0;
        public static bool CacheTrim => (bits() & 2) != 0;
        public static bool InvSkipBlock => (bits() & 4) != 0;
        private static int state = -1;   // -1 = not read yet, else the three switches as bits 1, 2, 4

        private static int bits()
        {
            int b = System.Threading.Volatile.Read(ref state);
            if (b >= 0) return b;
            b = read();
            if (System.Threading.Interlocked.CompareExchange(ref state, b, -1) == -1)
            {
#if SPIXI_DEV_COEXIST
                MemoryFlagsLine.state(b);   // developer builds only
#endif
            }
            return System.Threading.Volatile.Read(ref state);
        }

        /** A store that throws keeps all three ON. Logs nothing. */
        internal static int read()
        {
            bool dev = false;
            int c = 1, t = 1, s = 1;
            try
            {
                dev = Preferences.Default.Get("devMode", false);
                c = Preferences.Default.Get(MemCollectKey, 1);
                t = Preferences.Default.Get(CacheTrimKey, 1);
                s = Preferences.Default.Get(InvSkipBlockKey, 1);
            }
            catch (Exception)
            {
                dev = false;
            }
            return (S16PassRules.effectiveFlag(dev, c) ? 1 : 0) | (S16PassRules.effectiveFlag(dev, t) ? 2 : 0)
                | (S16PassRules.effectiveFlag(dev, s) ? 4 : 0);
        }

        public static string flagsBody(int b) => "flags memlean memcollect=" + (b & 1) + " cachetrim=" + (b >> 1 & 1)
            + " invskipblock=" + (b >> 2 & 1);
    }

    /* One switch; OFF = the old path. WinStoreFolder: on Windows every WebView keeps its data in one folder per account
     * under local app data (Platforms/Windows/WebViewStoreFolder.cs), else in the WebView2 default beside Spixi.exe.
     * Absent = ON; a stored 0 acts only in dev mode (S16PassRules.effectiveFlag); read once per process, at the first use;
     * the one [FLAGS] line holds fixed words and 0|1 only. */
    public static class WinStoreFlags
    {
        public const string WinStoreFolderKey = "flagWinStoreFolder";
        private static int state = -1;   // -1 = not read yet, else 0|1
        public static bool WinStoreFolder => (System.Threading.Volatile.Read(ref state) >= 0 ? state : first()) == 1;

        private static int first()
        {
            if (System.Threading.Interlocked.CompareExchange(ref state, read(), -1) == -1) { try { Logging.info(flagsLine(state)); } catch (Exception) { } }
            return System.Threading.Volatile.Read(ref state);
        }

        /** A store that throws keeps it ON. Logs nothing. */
        internal static int read()
        {
            try { return S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(WinStoreFolderKey, 1)) ? 1 : 0; }
            catch (Exception) { return 1; }
        }

        public static string flagsLine(int b) => "[FLAGS] winstore folder=" + (b & 1);
    }

    /* One switch. ON: the chat page's setCaps list carries C#'s copy of "Load pictures and GIFs" (SAutoDownload.loadPictures)
     * as the cap word mediaAutoOn or mediaAutoOff, so a chat page whose own store is empty still knows an Off. OFF = the old
     * path: no word, the page's stored key alone decides. Absent = ON; a stored 0 acts only in dev mode
     * (S16PassRules.effectiveFlag). Read lazily, once per process; the one [FLAGS] line holds fixed words and 0|1 only. */
    public static class MediaAutoFlags
    {
        public const string AutoWordKey = "flagMediaAutoWord";
        public static bool AutoWord => bits() != 0;
        private static int state = -1;   // -1 = not read yet

        private static int bits()
        {
            int b = System.Threading.Volatile.Read(ref state);
            if (b >= 0) return b;
            b = read();
            if (System.Threading.Interlocked.CompareExchange(ref state, b, -1) == -1) { try { Logging.info(flagsLine(b)); } catch (Exception) { } }
            return System.Threading.Volatile.Read(ref state);
        }

        /** A store that throws keeps it ON. Logs nothing. */
        internal static int read()
        {
            bool dev = false;
            int s = 1;
            try { dev = Preferences.Default.Get("devMode", false); s = Preferences.Default.Get(AutoWordKey, 1); }
            catch (Exception) { dev = false; }
            return S16PassRules.effectiveFlag(dev, s) ? 1 : 0;
        }

        /** The word for the setCaps list; "" with the switch OFF. */
        public static string capWord(bool switchOn, bool loadPictures) => !switchOn ? "" : loadPictures ? ",mediaAutoOn" : ",mediaAutoOff";

        public static string flagsLine(int b) => "[FLAGS] mediagate autoword=" + (b & 1);
    }

    /* Two switches, one per change; OFF = the old path. SettingsWord: the Settings page's setCaps list carries C#'s copy of
     * "Load pictures and GIFs" as mediaAutoOn / mediaAutoOff, so the Privacy row shows that copy and a pick in the
     * auto-download sheet sends it back unchanged. Resend: when the Settings verb changes the copy, every open chat page is
     * sent its word again. Absent = ON; a stored 0 acts only in dev mode (S16PassRules.effectiveFlag). Read lazily, once per
     * process; the one [FLAGS] line holds fixed words and 0|1 only.
     * The two word rules take the copy as read by SAutoDownload.loadPicturesRead (null = the read failed) and FAIL CLOSED:
     * a word is On only when a read said On (`== true`); an unknown copy is Off. So a failed read can show the Settings row
     * Off and close an open chat, and can never show On, send On, or make a pick send On back to the copy. */
    public static class MediaWordFlags
    {
        public const string SettingsWordKey = "flagMediaSettingsWord";
        public const string ResendKey = "flagMediaWordResend";
        public static bool SettingsWord => (bits() & 1) != 0;
        public static bool Resend => (bits() & 2) != 0;
        private static int state = -1;   // -1 = not read yet, else the two switches as bits 1, 2

        private static int bits()
        {
            if (System.Threading.Volatile.Read(ref state) < 0 && System.Threading.Interlocked.CompareExchange(ref state, read(), -1) == -1) { try { Logging.info(flagsLine(state)); } catch (Exception) { } }
            return System.Threading.Volatile.Read(ref state);
        }

        /** A store that throws keeps both ON. Logs nothing. */
        internal static int read()
        {
            try { return of(Preferences.Default.Get("devMode", false), Preferences.Default.Get(SettingsWordKey, 1), Preferences.Default.Get(ResendKey, 1)); }
            catch (Exception) { return 3; }
        }

        /** The two switches as bits 1, 2 from the stored values. */
        internal static int of(bool dev, int word, int resend) => (S16PassRules.effectiveFlag(dev, word) ? 1 : 0) | (S16PassRules.effectiveFlag(dev, resend) ? 2 : 0);

        /** The word for the Settings page's setCaps list; "" with the switch OFF; an unknown copy is Off. */
        public static string settingsWord(bool switchOn, bool? copy) => MediaAutoFlags.capWord(switchOn, copy == true);

        /** The ONE word every open chat page is sent again, from the copy read before the write and read back after it;
         *  "" = nothing is sent: the Resend switch OFF, no word at all (MediaAutoFlags.AutoWord OFF), or two KNOWN reads
         *  that agree. Else (the copy changed, or a read is unknown) the word of the read-back: On only when the read-back
         *  said On, Off for an Off or an unknown read-back. A word a page already has changes nothing in its shell. */
        public static string resendWord(bool resendOn, bool? before, bool? after, bool autoWordOn) => resendOn && (before == null || before != after) ? MediaAutoFlags.capWord(autoWordOn, after == true) : "";

        public static string flagsLine(int b) => "[FLAGS] mediaword settings=" + (b & 1) + " resend=" + (b >> 1 & 1);
    }

    /* One switch; OFF = the old path. RateLimit: the unobserved task exception handler (App.xaml.cs) never flushes the log;
     * it logs one full entry, then one count line per 10 s window (UnobservedLogRules). OFF: every exception in full, then a
     * flush. Absent = ON; a stored 0 acts only in dev mode (S16PassRules.effectiveFlag); a store that throws keeps it ON. Read
     * once, by SpixiFlags.init, before App.xaml.cs subscribes the handler, so its one [FLAGS] line is in the log of every
     * start; the line holds fixed words and 0|1 only. */
    public static class UnobservedFlags
    {
        public const string RateLimitKey = "flagUnobservedRateLimit";
        public static bool RateLimit { get; private set; } = true;

        internal static void read()
        {
            try { RateLimit = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(RateLimitKey, 1)); } catch (Exception) { RateLimit = true; }
            try { Logging.info(flagsLine(RateLimit)); } catch (Exception) { }
        }

        public static string flagsLine(bool on) => "[FLAGS] idlefix unobservedlimit=" + (on ? 1 : 0);
    }

    /* One switch; OFF = the old path. Pause (Android): the network pause in the background (NetPauseRules.cs,
     * Platforms/Android/NetPauseAndroid.cs). Absent = OFF (NetPauseRules.DefaultOn); a stored 1 or 0 acts only in dev mode
     * (NetPauseRules.effective); read once per process, at the first use; the one [FLAGS] line holds fixed words and 0|1 only. */
    public static class NetPauseFlags
    {
        public const string PauseKey = "flagNetPause";
        private static int state = -1;   // -1 = not read yet, else 0|1
        public static bool Pause => (System.Threading.Volatile.Read(ref state) >= 0 ? state : first()) == 1;

        private static int first()
        {
            if (System.Threading.Interlocked.CompareExchange(ref state, read(), -1) == -1) { try { Logging.info(flagsLine(state)); } catch (Exception) { } }
            return System.Threading.Volatile.Read(ref state);
        }

        /** A store that throws gives the default. Logs nothing. */
        internal static int read() { try { return NetPauseRules.effective(Preferences.Default.Get("devMode", false), Preferences.Default.Get(PauseKey, -1)) ? 1 : 0; } catch (Exception) { return NetPauseRules.DefaultOn ? 1 : 0; } }

        /** The absent value of a Developer row's key: the default of a default-OFF switch (this one, PushRowFlags) for its own key, 1 for any other. */
        public static int rowAbsent(string key) => key == PauseKey ? (NetPauseRules.DefaultOn ? 1 : 0) : key == PushRowFlags.OnKey ? (PushRowRules.DefaultOn ? 1 : 0) : 1;

        public static string flagsLine(int b) => "[FLAGS] netpause pause=" + b;
    }

    /* One switch; OFF = the old path. On: the "already in your contacts" card of Add contact offers "Add again" (the offer word
     * of onKnownAddress, AddAgainRules), and a request for an offered contact asks a native confirmation, then removes the
     * contact and adds it again (SAddAgain.cs). OFF: the card shows only "View contact" and a request for a known contact gets
     * the "already added" answer. Absent = ON; a stored 0 acts only in dev mode (S16PassRules.effectiveFlag); a store that throws keeps it
     * ON. Read once, by SpixiFlags.init, so its one [FLAGS] line is in the log of every start; the line holds fixed words and
     * 0|1 only. */
    public static class AddAgainFlags
    {
        public const string OnKey = "flagAddAgain";
        public static bool On { get; private set; } = true;

        internal static void read()
        {
            try { On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, 1)); } catch (Exception) { On = true; }
            try { Logging.info(flagsLine(On)); } catch (Exception) { }
        }

        public static string flagsLine(bool on) => "[FLAGS] addagain on=" + (on ? 1 : 0);
    }

    /* One switch; OFF = the old path. On: a message Core could not decrypt stores no row under its id and gets no receipt from
     * the app; a known approved normal contact gets one notice row instead (OpenFail.cs, OpenFailRules). Absent = ON; a stored 0
     * acts only in dev mode (S16PassRules.effectiveFlag); a store that throws keeps it ON. Read once, by SpixiFlags.init; the one
     * [FLAGS] line holds fixed words and 0|1 only. */
    public static class OpenFailFlags
    {
        public const string OnKey = "flagOpenFail";
        public static bool On { get; private set; } = true;

        internal static void read()
        {
            try { On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, 1)); } catch (Exception) { On = true; }
            try { Logging.info(flagsLine(On)); } catch (Exception) { }
        }

        public static string flagsLine(bool on) => "[FLAGS] openfail on=" + (on ? 1 : 0);
    }

    /* One switch; OFF = v1 (PushRowRules.cs): no "Instant delivery via OneSignal" row, its verb refused, the push preference read
     * as On. Absent = OFF (PushRowRules.DefaultOn); a stored 1 or 0 acts only in dev mode (PushRowRules.effective); a store that
     * throws gives OFF. Read once per process, by SpixiFlags.init or at the first use, whichever comes first, so its one [FLAGS]
     * line is in the log of every start; the line holds fixed words and 0|1 only. */
    public static class PushRowFlags
    {
        public const string OnKey = "flagPushRow";
        private static int state = -1;   // -1 = not read yet, else 0|1
        public static bool On => (System.Threading.Volatile.Read(ref state) >= 0 ? state : read()) == 1;

        internal static int read()
        {
            if (System.Threading.Volatile.Read(ref state) < 0 && System.Threading.Interlocked.CompareExchange(ref state, fromStore(), -1) == -1) { try { Logging.info(flagsLine(state == 1)); } catch (Exception) { } }
            return System.Threading.Volatile.Read(ref state);
        }

        /** A store that throws gives the default. Logs nothing. */
        internal static int fromStore() { try { return PushRowRules.effective(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, -1)) ? 1 : 0; } catch (Exception) { return PushRowRules.DefaultOn ? 1 : 0; } }

        public static string flagsLine(bool on) => PushRowRules.flagsLine(on);
    }

    /* One switch; OFF = the old path. On: the search for the proof of an own payment starts at the block that the packet of the sync names, with one step back
     * (ProofStart.cs). Absent = ON; a stored 0 acts only in dev mode (S16PassRules.effectiveFlag); a store that throws keeps it ON. Read once, by
     * SpixiFlags.init; the one [FLAGS] line holds fixed words and 0|1 only. */
    public static class ProofStartFlags
    {
        public const string OnKey = "flagProofStart";
        public static bool On { get; private set; } = true;

        internal static void read()
        {
            try { On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, 1)); } catch (Exception) { On = true; }
            try { Logging.info(flagsLine(On)); } catch (Exception) { }
        }

        public static string flagsLine(bool on) => "[FLAGS] proofstart on=" + (on ? 1 : 0);
    }

    /* One switch; OFF = no agent chat anywhere: no push, no argument, the verb refused, the stored answers
     * kept but not read (SAgentChat.cs). Absent = ON; a stored 0 acts only in dev mode (S16PassRules.effectiveFlag); a store
     * that throws keeps it ON. Read once, by SpixiFlags.init; the one [FLAGS] line holds fixed words and 0|1 only. */
    public static class AgentLookFlags
    {
        public const string OnKey = "flagAgentLook";
        public static bool On { get; private set; } = true;

        internal static void read()
        {
            try { On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, 1)); } catch (Exception) { On = true; }
            try { Logging.info(flagsLine(On)); } catch (Exception) { }
        }

        public static string flagsLine(bool on) => "[FLAGS] agentlook on=" + (on ? 1 : 0);
    }

    /* One switch; OFF = an agent's answer is shown as the text of every chat: the chat page gets no third argument of
     * setAgentChat (AgentChatRules.chatArgs). Absent = ON; a stored 0 acts only in dev mode (S16PassRules.effectiveFlag); a store
     * that throws keeps it ON. Read once, by SpixiFlags.init; the one [FLAGS] line holds fixed words and 0|1 only. */
    public static class AgentFormatFlags
    {
        public const string OnKey = "flagAgentFormat";
        public static bool On { get; private set; } = true;

        internal static void read()
        {
            try { On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, 1)); } catch (Exception) { On = true; }
            try { Logging.info(flagsLine(On)); } catch (Exception) { }
        }

        public static string flagsLine(bool on) => "[FLAGS] agentformat on=" + (on ? 1 : 0);
    }

    /* One switch; OFF = an agent chat has the message field of every chat: the chat page gets no fourth argument of
     * setAgentChat (AgentChatRules.chatArgs). Absent = ON; a stored 0 acts only in dev mode (S16PassRules.effectiveFlag); a store
     * that throws keeps it ON. Read once, by SpixiFlags.init; the one [FLAGS] line holds fixed words and 0|1 only. */
    public static class AgentFieldFlags
    {
        public const string OnKey = "flagAgentField";
        public static bool On { get; private set; } = true;

        internal static void read()
        {
            try { On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, 1)); } catch (Exception) { On = true; }
            try { Logging.info(flagsLine(On)); } catch (Exception) { }
        }

        public static string flagsLine(bool on) => "[FLAGS] agentfield on=" + (on ? 1 : 0);
    }

    /* One switch; OFF = a 1:1 chat as Core keeps it: the page opens on the channel of the last message, an open page of the contact counts
     * as "seen" for each channel, and there is no list of the threads (SThreads.on). Absent = ON; a stored 0 acts only in dev mode
     * (S16PassRules.effectiveFlag); a store that throws keeps it ON. Read once, by SpixiFlags.init; the one [FLAGS] line holds fixed words
     * and 0|1 only. */
    public static class EveryThreadFlags
    {
        public const string OnKey = "flagEveryThread";
        public static bool On { get; private set; } = true;

        internal static void read()
        {
            try { On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, 1)); } catch (Exception) { On = true; }
            try { Logging.info(flagsLine(On)); } catch (Exception) { }
        }

        public static string flagsLine(bool on) => "[FLAGS] everythread on=" + (on ? 1 : 0);
    }

    /* One switch; OFF = no new threads: the list offers none, and new words go to the thread on the page (ThreadRules.wordsTo). It acts only
     * while the switch of all threads is ON. Absent = ON; a stored 0 acts only in dev mode (S16PassRules.effectiveFlag); a store that throws
     * keeps it ON. Read once, by SpixiFlags.init, after the switch above; the one [FLAGS] line holds fixed words and 0|1 only. */
    public static class AgentThreadFlags
    {
        public const string OnKey = "flagAgentThreads";
        public static bool On { get; private set; } = true;

        internal static void read()
        {
            try { On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, 1)); } catch (Exception) { On = true; }
            On &= EveryThreadFlags.On;
            try { Logging.info(flagsLine(On)); } catch (Exception) { }
        }

        public static string flagsLine(bool on) => "[FLAGS] agentthreads on=" + (on ? 1 : 0);
    }

    /* One switch; OFF = Android's pages show Roboto, as before: PhoneFont asks Android nothing and gives each page back as it is.
     * Absent = ON; a stored 0 acts only in dev mode (S16PassRules.effectiveFlag); a store that throws keeps it ON. Read once, by
     * SpixiFlags.init; the one [FLAGS] line holds fixed words and 0|1 only. */
    public static class PhoneFontFlags
    {
        public const string OnKey = "flagPhoneFont";
        public static bool On { get; private set; } = true;

        internal static void read()
        {
            try { On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, 1)); } catch (Exception) { On = true; }
            try { Logging.info(flagsLine(On)); } catch (Exception) { }
        }

        public static string flagsLine(bool on) => "[FLAGS] phonefont on=" + (on ? 1 : 0);
    }
}
