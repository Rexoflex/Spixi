using IXICore;
using IXICore.Meta;
using IXICore.Network;
using IXICore.Streaming;
using Microsoft.Maui;
using Microsoft.Maui.ApplicationModel;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Storage;
using SPIXI;
using SPIXI.Lang;
using SPIXI.Meta;
using System;
using System.Globalization;
using System.IO;
using System.Linq;   // ModalStack: Contains
using System.Threading;
using System.Threading.Tasks;

namespace Spixi;

public partial class App : Application
{
    /** True when this process started directly on HomePage (a wallet, no lock): the one case whose page sends `ixian:bootDropped`.
     *  MainActivity.startBootHold holds the first draw only then. Never cleared. */
    public static bool homeIsBootRoot = false;

    public static bool isInForeground { get; set; } = false;

    public static Window appWindow { get; private set; } = null;

    public static string startingScreen = ""; // Which screen to start on

    /* The pause lock whose biometric prompt waits until the ANDROID ACTIVITY is really resumed. Set by OnResume; taken by
     * releaseDeferredAuth, which MainActivity posts at each return; cleared also when the lock ends. Null on each other
     * platform and when no lock is held. */
    private LockPage? pendingForegroundAuth = null;

    /// <summary>
    /// MainActivity calls this when the activity is really RESUMED (posted, so it runs after the resume of the activity is
    /// done). Safe with nothing to release: a lock that was dismissed in the meantime, or a return with no lock.
    /// </summary>
    public void releaseDeferredAuth()
    {
        try
        {
            LockPage? held = pendingForegroundAuth;
            pendingForegroundAuth = null;
            if (held == null)
            {
                /* THE BACKSTOP. MainActivity posts this method at EVERY return to the foreground. Application.OnResume does not
                 * run at every return (only after the activity was stopped), and when it runs, it runs before this post. So
                 * "nothing handed over and the pause lock up" means: OnResume handed no prompt over in this return (a pause
                 * with no stop, or a throw in OnResume before the hand-off). No prompt will come, and the page holds its form
                 * with no time limit: releaseHold shows the form. It only shows it (no unlock, no pop, no latch), and only
                 * while the prompt is still deferred. Where OnResume keeps the form held for a prompt, it hands the lock over
                 * (`held != null`); a lock that was dismissed or never presented leaves pauseLock null. This hold exists only
                 * with LockbFlags.HoldWhileDeferred on: with it off the page shows its form after its own 3 s, and releaseHold
                 * and promptWindowOpens do nothing. */
                LockPage? up = pauseLock;
                if (up != null)
                {
                    up.releaseHold("post-resume");
                }
                return;
            }
            SLockDiag.mark("resume/deferred-auth-released", "activity is resumed");
            held.onForegroundReturned();
        }
        catch (Exception e)
        {
            // A failure here must not take down the resume. The password field is always
            // available, so the worst case is a lock with no biometric prompt.
            Logging.error("releaseDeferredAuth failed: " + e);
        }
    }

    /* THE LOCK LATCH. True from the moment a lock goes up (the cold-start lock, lockOnPause, presentAppLock) until a verified
     * unlock (onUnlock). Cleared also by dismissPauseLock (the grace, the app's own picker), by a pause lock that did
     * not present, by onLockPresentFailed, and by the Windows sweep when the lock is off. A throw in presentAppLock does NOT
     * clear it (App.LockGuard.cs). */
    private bool isLockScreenActive = false;
    private DateTime unlockedDate = DateTime.Now; // Store the last time when the app was unlocked via lockscreen
    /* The twin of `unlockedDate` on the clock that the user cannot set (LockClockRules.nowMs(): Android elapsedRealtime in ms;
     * null on each other platform). Written where `unlockedDate` is written (here and in onUnlock) and nowhere else. Read only
     * by OnResume, only with LockbFlags.SecondClock on, only when there is no leaving stamp. It unlocks nothing. */
    private long? unlockedMono = LockClockRules.nowMs();

    /* THE GRACE IS MEASURED FROM THE MOMENT THE APP WENT AWAY, not from the last unlock: "how long was the app away?" is the
     * one question that a user can predict. An app that is never away longer than the grace is never asked again; the lock
     * still comes at each cold start and after each longer absence. The bound is DefaultsRules.withinGrace (5 s; 60 s with
     * SpixiFlags.LockDelayOneMinute): one value for both tests of OnResume.
     * The stamp is laid at the FIRST edge of a background cycle (markBackgrounded), and OnResume reads and clears it: a second
     * pause hook cannot move it forward and make an old absence look new. While the pause lock stays up, OnResume puts the
     * stamp back; a verified unlock clears it when SpixiFlags.LockDelayOneMinute is on (see onUnlock). With no stamp (a cold
     * start, a resume with no pause before it) OnResume measures from the last unlock, which is the stricter side. */
    private DateTime? backgroundedDate = null;
    /* The twin of `backgroundedDate` on the second clock (LockClockRules.nowMs() at the same leaving edge). THE RULE: it is
     * written, cleared and put back ONLY together with `backgroundedDate`, at the same five places: this field, markBackgrounded,
     * the read-and-clear of OnResume, the put-back of OnResume, and onUnlock (LockClockRules.keepTwin). So a twin never
     * outlives its wall stamp and is never younger than it. A YOUNGER twin is the unsafe side: a long absence would read as a
     * short one. Non-null only on Android. With LockbFlags.SecondClock off it is written, and no decision reads it. */
    private long? backgroundedMono = null;

    /* THE DESKTOP LOCK MODEL. On a phone "in the background" means that the phone left the hand. On Windows MAUI raises OnSleep
     * only when the window is minimized; a window that stands behind another one raises nothing. A minimized window does not
     * mean "the user went away", and a user who went away leaves no such edge. So Windows does not lock on that edge: it
     * locks when the machine was not touched for the idle time (SDesktopIdle calls lockOnIdle). Each lock branch tests this
     * ONE value.
     * `static readonly`, NOT `const`: with a constant, `if (locksOnBackground && …)` is unreachable code on one platform or
     * the other (warning CS0162). */
#if WINDOWS
    private static readonly bool locksOnBackground = false;
#else
    private static readonly bool locksOnBackground = true;
#endif

    /** True while an app lock is up, staging or on its way (the latch). The idle watcher reads it, so that it never puts a second
     *  lock up; so do the parts of the app that must hold back under a lock (the call ring, the native confirm, the seen rule). */
    public bool isAppLockActive => isLockScreenActive;

    /** When presentAppLock last STARTED a present; MinValue = none is on its way. The Windows sweep and relockIfLost wait
     *  LOCK_PRESENT_GRACE_SECONDS from it, so that they do not take a present that is on its way for a lock that was lost. */
    private DateTime lastLockPresentAt = DateTime.MinValue;
    private const double LOCK_PRESENT_GRACE_SECONDS = 5;

    /** Stamp the moment at which the app went away; the first edge of the cycle wins. NOT on Windows: a minimized
     *  window is no leaving edge there, and a stamp is what makes OnResume treat it as one. */
    private void markBackgrounded()
    {
        if (!locksOnBackground)
        {
            return;
        }
        if (backgroundedDate == null)
        {
            backgroundedDate = DateTime.Now;
            backgroundedMono = LockClockRules.nowMs();   // the twin, at the SAME first edge: only when the wall stamp is laid
        }
    }


    public App()
    {        
        SPIXI.P1Perf.cold(SPIXI.ColdMark.CtorIn);   // ★ coldstart1 (#1680)
        InitializeComponent();

        SPIXI.P1Perf.cold(SPIXI.ColdMark.ConfigIn);   // ★ coldstart1 (#1680)
        Config.init();

        if (IXICore.Platform.onWindows())
        {
            // Add prepare storage (copy/overwrite html folder with embedded one)
            copyResources();
        }

        /* A LATER construction of App. The copy above runs at EVERY construction on Windows (its only gate is the platform), and
         * the flush below Logging.start stands inside `if (Node.Instance == null)`. `Node.Instance != null` means that the
         * logger runs already (the first construction set it), so what copyResources recorded is written here. The two flushes
         * are the two branches; flushStartupDiagnostics empties the buffer, so a second flush writes nothing. */
        if (Node.Instance != null)
        {
            flushStartupDiagnostics();
        }

        // Check if already started
        if (Node.Instance == null)
        {
            // Prepare the personal folder
            if (!Directory.Exists(Config.spixiUserFolder))
            {
                Directory.CreateDirectory(Config.spixiUserFolder);
            }

            // Init logging
            /* `false` = no console output: each log line goes to the log file in the Spixi user folder only, in each build. The
             * dev build of Android copies the file to logcat instead (DevLogTail, started below): with the console on, Core sets
             * the console colour for each warn and error line, and that throws on Android and loses the line. */
            Logging.setOptions(Config.maxLogSize, Config.maxLogCount, false);
            if (!Logging.start(Config.spixiUserFolder, Config.logVerbosity))
            {
                Environment.Exit(1);
                return;
            }
#if SPIXI_DEV_COEXIST && ANDROID
            DevLogTail.startLogcatMirror(Config.spixiUserFolder);   // dev build only: the log file goes to logcat (tag DOTNET); a store build has no such thread
#endif
            // What copyResources recorded before the logger ran is written NOW.
            flushStartupDiagnostics();
            SPIXI.P1Perf.coldFlush();   // ★ coldstart1 (#1680)
            Logging.info("Starting Spixi {0} ({1})", Config.version, CoreConfig.version);
            Logging.info("Operating System is {0}", IXICore.Platform.getOSNameAndVersion());
            if (IXICore.Platform.onWindows())
            {
                // the result of the per-file copy of the page files (copyContents)
                Logging.info("copyResources: {0} copied, {1} unchanged", htmlCopied, htmlUnchanged);
#if SPIXI_DEV_COEXIST
                Logging.info("[START] page files: all={0} ms, of it reading={1} ms", htmlTime.ElapsedMilliseconds, htmlRead.ElapsedMilliseconds);
#endif
            }

            // The switches are read ONE time, first thing after the logger. Then the read of the stored password starts, so that
            // it runs beside the rest of the start (Node.loadWallet below waits for it, with a limit). Only when a wallet file
            // is there: a new install does not build the secure store here.
            SPIXI.P1Perf.cold(SPIXI.ColdMark.FlagsIn);   // ★ coldstart1 (#1680)
            SpixiFlags.init();
            WalletPassStore.prefetch(File.Exists(Path.Combine(Config.spixiUserFolder, Config.walletFile)));

            // Init fatal exception handlers
            AppDomain.CurrentDomain.UnhandledException += CurrentDomainOnUnhandledException;
            TaskScheduler.UnobservedTaskException += TaskSchedulerOnUnobservedTaskException;

            // Generate or load a device ID.
            bool generate_uid = true;

            if (Preferences.Default.ContainsKey("uid"))
            {
                try
                {
                    string uid = Preferences.Default.Get("uid", string.Empty);
                    if (!string.IsNullOrEmpty(uid))
                    {
                        // Use the stored device id
                        CoreConfig.device_id = Convert.FromBase64String(uid);
                        generate_uid = false;
                    }
                }
                catch {
                    Logging.warn("Corrupted uid value in preferences.");
                }
            }

            if(generate_uid)
            {
                // Generate and save the device ID
                Preferences.Default.Set("uid", Convert.ToBase64String(CoreConfig.device_id));
            }

            SPIXI.P1Perf.cold(SPIXI.ColdMark.LangIn);   // ★ coldstart1 (#1680)
            if (Preferences.Default.ContainsKey("language"))
            {
                if (!SpixiLocalization.loadLanguage(Preferences.Default.Get("language", "en") as string))
                {
                    Preferences.Default.Set("language", SpixiLocalization.getCurrentLanguage());
                }
            }
            else
            {
                string lang = CultureInfo.CurrentCulture.Name.ToLower();
                if (SpixiLocalization.loadLanguage(lang))
                {
                    Preferences.Default.Set("language", SpixiLocalization.getCurrentLanguage());
                }
            }

            SPIXI.P1Perf.cold(SPIXI.ColdMark.FilesIn);   // ★ coldstart1 (#1680)
            movePersonalFiles();

            // Load theme and appearance
            // DO NOT set UserAppTheme to Light or Dark here. Application.RequestedTheme answers UserAppTheme when that is not
            // Unspecified, and MAUI raises RequestedThemeChanged only when RequestedTheme changes: with a fixed value the handler
            // below never runs, and the app does not follow a theme change of the system. Unspecified = follow the platform.
            SPIXI.P1Perf.cold(SPIXI.ColdMark.ThemeIn);   // ★ coldstart1 (#1680)
            Current.UserAppTheme = AppTheme.Unspecified;
            ThemeAppearance themeAppearance = ThemeAppearance.automatic;
            if (Preferences.Default.ContainsKey("appearance"))
            {
                themeAppearance = (ThemeAppearance)Preferences.Default.Get("appearance", (int)ThemeAppearance.automatic);
            }
            ThemeManager.loadTheme("spixiui", themeAppearance);
            Current.RequestedThemeChanged += (s, a) =>
            {
                // Respond to the theme change.
                // UserAppTheme stays Unspecified for the whole session (see above); ThemeManager keeps the user's pick.
                // One [THEME] log line for EACH event, before the test of the pick: it shows that the change of the system
                // reached the app, and in which state. Enum names and fixed words only.
                try
                {
                    string cfg;
#if ANDROID
                    cfg = SPIXI.S16FixRules.androidCfgWords(Microsoft.Maui.ApplicationModel.Platform.CurrentActivity);
#else
                    cfg = SPIXI.S16FixRules.cfgWords(null, null);
#endif
                    Logging.info("[THEME] event arg=" + a.RequestedTheme + " req=" + Current.RequestedTheme
                        + " pick=" + (int)ThemeManager.getActiveAppearance()
                        + " baked=" + SPIXI.S16FixRules.themeWord(SpixiLocalization.getLocalizedString("SpixiThemeName"))
                        + " fg=" + SPIXI.S16FixRules.bit(isInForeground) + " " + cfg);
                }
                catch (Exception)
                {
                }
                // The rest runs only for the pick "System": with Light or Dark picked, a theme change of the system changes
                // nothing that the user sees.
                if (ThemeManager.getActiveAppearance() != ThemeAppearance.automatic)
                    return;
                ThemeManager.changeAppearance(ThemeAppearance.automatic);

                // Paint the Android system bars again for the new theme, from the PAGE THAT IS VISIBLE and not from the theme
                // alone: the wallet top, the launch flow and the lock have their own bar colours. Nothing on other platforms.
                SpixiContentPage.repaintSystemBarsFor(null);

                // PUSH the theme to the pages; do not reload them. A reload builds each document again: the user is thrown back
                // to the first tab and loses text that is not sent.
                UIHelpers.pushThemeToAllPages();
            };

            // Start Ixian code
            SPIXI.P1Perf.cold(SPIXI.ColdMark.NodeIn);   // ★ coldstart1 (#1680)
            _ = new Node();

            // Attempt to load a pre-existing wallet
            SPIXI.P1Perf.cold(SPIXI.ColdMark.WalletIn);   // ★ coldstart1 (#1680)
            bool wallet_found = Node.checkForExistingWallet();

            if (!wallet_found)
            {
                // No wallet file: no stored password may outlive it (the iOS Keychain survives an uninstall). wait: false = the
                // UI thread does not wait for the secure remove; each later secure call waits for it first.
                WalletPassStore.clear(wait: false);
                // Wallet not found, go to initial launch page
                MainPage = new NavigationPage(new LaunchPage());
            }
            else
            {
                // Wallet found, see if it can be decrypted
                bool wallet_decrypted = IxianHandler.getWalletList().Count > 0 ? IxianHandler.getWalletStorage().isLoaded() : false;
                if (!wallet_decrypted)
                {
                    wallet_decrypted = Node.loadWallet();
                }
                SPIXI.P1Perf.cold(SPIXI.ColdMark.WalletOut);   // ★ coldstart1 (#1680)

                if (wallet_decrypted == false)
                {
                    // The retry (unlock) view of LaunchPage: the same root page, one WebView, on that view from its first frame.
                    MainPage = new NavigationPage(new LaunchPage("retry"));
                }
                else
                {
                    // Wallet found
                    if (isLockEnabled())
                    {
                        // Show the lock screen
                        // a named cycle for the lock log, as each other lock path has
                        SLockDiag.startCycle("cold-start");
                        isLockScreenActive = true;
                        var lockPage = new LockPage();
                        lockPage.authSucceeded += onUnlock;
                        MainPage = new NavigationPage(lockPage);
                    }
                    else
                    {
                        // Show the home screen
                        homeIsBootRoot = true;   // MainActivity may hold the first draw until the boot cover of Home is gone
                        SPIXI.P1Perf.cold(SPIXI.ColdMark.HomeIn);   // ★ coldstart1 (#1680)
                        MainPage = new NavigationPage(HomePage.Instance());
                        SPIXI.P1Perf.cold(SPIXI.ColdMark.HomeOut);   // ★ coldstart1 (#1680)
                    }

                }
            }
            NavigationPage.SetHasNavigationBar(MainPage, false);
            SPIXI.P1Perf.cold(SPIXI.ColdMark.CtorOut);   // ★ coldstart1 (#1680)
        }
        else if (IxianHandler.status == NodeStatus.stopped
                || IxianHandler.status == NodeStatus.stopping)
        {
            // Already started before
            Logging.info("App: Node exists but is stopped");
            // A wait with a limit (this is the UI thread). Still stopping at the limit: no restart now; the next resume
            // (EnsureNodeRunning) tries again.
            if (!AuditRules.waitWhile(() => IxianHandler.status == NodeStatus.stopping, AuditRules.NodeStopWaitMs))
            {
                Logging.warn("App: the node is still stopping after the wait - not restarting now");
            }
            else if (IxianHandler.status == NodeStatus.stopped)
            {
                Logging.info("App: Restarting Node");
                Node.preStart();
                if (!Node.start())
                {
                    // The node did not start: say so in the log before the return.
                    Logging.error("App: Node.start() returned false on resume — the node did not restart.");
                    // No throw out of the App constructor (that is a crash); the next resume tries again.
                    return;
                }
                Node.connectToNetwork();
            }
        }
    }

    // Check if the lock is enabled
    public bool isLockEnabled()
    {
        return DefaultsRules.lockEnabledStored();
    }


    private void movePersonalFiles()
    {
        if (!AppEdition.IsStoreSpixi) return;   // on a PC both apps see the Documents folder, and the file is the one of Spixi
        string path = System.Environment.GetFolderPath(Environment.SpecialFolder.Personal);
        if (File.Exists(Path.Combine(path, "spixi.wal")) && !File.Exists(Path.Combine(Config.spixiUserFolder, Config.walletFile)))
        {
            File.Move(Path.Combine(path, "spixi.wal"), Path.Combine(Config.spixiUserFolder, Config.walletFile));
        }
    }

    public void onUnlock(object sender, EventArgs e)
    {
        /* Only a TRUE authSucceeded releases the lock. A false one (the Cancel of a confirm lock) does not: LockPage refuses
         * `ixian:change` on an app lock, and this is the second wall. */
        if (!S16SecRules.unlockReleases(e))
        {
            Logging.error("onUnlock: not a verified unlock - the lock stays");
            return;
        }
        isLockScreenActive = false;
        unlockedDate = DateTime.Now;
        backgroundedDate = DefaultsRules.stampAfterUnlock(backgroundedDate, SpixiFlags.LockDelayOneMinute);   // ★ defaultsb (#1750): a verified unlock clears the leaving stamp
        unlockedMono = LockClockRules.nowMs();   // the twin of `unlockedDate`, the same moment (a verified unlock only: after the guard above)
        backgroundedMono = LockClockRules.keepTwin(backgroundedDate, backgroundedMono);   // the leaving twin goes with its wall stamp: cleared when the line above cleared the stamp, kept when it kept it
        /* A VERIFIED UNLOCK ALWAYS TAKES THE COVER DOWN. Whatever left a cover up, it must not stay over an unlocked app: the
         * resume path does not take it down while a lock is up. */
        SpixiContentPage.hidePrivacyShield();
        /* The unlock also ends the PAUSE lock. Its handle is what stops the next pause from a second lock, so an old handle would
         * switch the pause lock off for the rest of the session. LockPage.performUnlock closes the page itself.
         * The hand-off of the deferred prompt ends with the lock: a prompt must never open over an app that is unlocked. */
        pauseLock = null;
        pendingForegroundAuth = null;
        // The call surface is held back while the app is locked. Show the current call state again on the next UI tick: a
        // call that outlived the lock gets its ring or bar back; with no call nothing happens.
        UIHelpers.refreshAppRequests = true;
    }

    // SpixiContentPage calls this when it could not present a lock, and when it drops a lock that was shown in place because
    // its host page is replaced: the latch goes, so that a later resume or idle check can lock again.
    public void onLockPresentFailed()
    {
        isLockScreenActive = false;
        // presentAppLock and lockOnPause drop the call surface before the present: show the state of a live call again.
        UIHelpers.refreshAppRequests = true;
    }

    // The app's OWN outbound intents (the file or image picker, save-as) put the app in the background. The return from one
    // is one flow inside the app, so the NEXT resume inside a short window (S15SecRules.OwnIntentWindowSeconds) does not
    // lock. One time only: each resume uses the stamp up, matched or not, so that a stamp that was left can never stop a
    // later real lock. A launch site clears the stamp when its intent throws. Known: a permission dialog of the system
    // between the stamp and the picker can use the stamp up; that round trip then locks.
    static DateTime ownIntentStamp = DateTime.MinValue;
    public static void noteOwnIntentRoundTrip()
    {
        ownIntentStamp = DateTime.Now;
    }
    public static void clearOwnIntentStamp()
    {
        ownIntentStamp = DateTime.MinValue;
    }
    private static bool consumeOwnIntentSuppression()
    {
        TimeSpan age = DateTime.Now - ownIntentStamp;
        ownIntentStamp = DateTime.MinValue;
        return S15SecRules.ownIntentWithinWindow(age);   // one named window
    }

    /* THE LOCK IS PRESENTED ON THE WAY OUT, NOT ON THE WAY BACK (Android). A cover that is added while the system puts the app
     * in the background is in the view tree and is never drawn: the last real frame stays, and the system shows that frame on
     * the way back before any managed code runs. So the last drawn frame must BE the lock: lockOnPause pushes it at the pause,
     * a plain push with no animation and no staging (a staged lock is not visible for up to 1.2 s). The resume only decides
     * if the lock is still needed: inside the grace, or after the app's own picker, it comes down with no question.
     * The picture in the task switcher is another matter: MainActivity.applyRecentsPrivacy.
     * `pauseLock` = the pause lock that is up, or null. Set by lockOnPause; cleared by onUnlock, by dismissPauseLock, and when
     * the push failed or lockOnPause threw. An instance field, as the latch isLockScreenActive, with which it changes. */
    private LockPage? pauseLock = null;

    /* Only a look at the stamp. consumeOwnIntentSuppression() uses it up, and that belongs to OnResume: if this method used
     * it up, the return from the picker would lock one resume later. */
    private static bool ownIntentFresh()
    {
        TimeSpan age = DateTime.Now - ownIntentStamp;
        return S15SecRules.ownIntentWithinWindow(age);   // the SAME window as the consume
    }

    /** Called from the platform pause hook. Safe to call when nothing should happen. */
    public void lockOnPause()
    {
        // The TRUE leaving edge on Android: OnSleep comes one step later (from the activity's OnStop). The stamp is laid
        // here; OnSleep lays it for the platforms that have no pause hook.
        markBackgrounded();
        try
        {
            if (!isLockEnabled())
            {
                return;                      // the lock is off: nothing happens
            }
            if (isLockScreenActive || pauseLock != null)
            {
                return;                      // a lock is up, staging, or already ours
            }
            /* The modal stack and the navigation stack do not show two kinds of lock (CallPage.lockUp() tests these two first
             * for the same reason): a lock that is STAGING (pushModalLoaded holds the page on no stack for about a second),
             * and a lock that is shown IN PLACE (it never comes onto the modal stack). No second lock goes over one of them. */
            if (SpixiContentPage.hasModalOverlay() || SpixiContentPage.isLockStaging())
            {
                return;
            }
            if (MainPage is not NavigationPage nav)
            {
                return;
            }
            if (nav.CurrentPage is LockPage || nav.CurrentPage is LaunchPage)
            {
                /* The cold-start lock owns the stack. LaunchPage is the retry view, which asks for the SAME password: a lock
                 * over it would unlock into a second password prompt. */
                return;
            }
            foreach (Page m in nav.Navigation.ModalStack)
            {
                if (m is LockPage)
                {
                    /* An AUTHORISE lock is up — turning the app lock off, deleting the
                     * wallet or the account. Stacking a second lock over it would leave
                     * the user authenticating twice into a flow they already started. */
                    return;
                }
            }
            if (ownIntentFresh())
            {
                // The picker/save-as round trip. Not a real background.
                return;
            }

            // Log only: the cycle clock starts here, so each later phase is stamped in ms since the pause.
            SLockDiag.startCycle("pause");
            SLockDiag.mark("pause/creating-lock");

            isLockScreenActive = true;
            OfflinePushMessages.resetCooldown();
            SPIXI.VoIP.VoiceClips.interruptAll("lock");   // a voice recording that runs stops (and is kept) when the app lock goes up
            /* The lock is above the call surface: a ring must never stand over it. onUnlock and the grace dismissal both set
             * refreshAppRequests, so a call that outlives the lock gets its ring or bar back. */
            CallPage.hideSurface();

            // appLock: true = no Cancel and no other way past it (see LockPage.appLockMode).
            LockPage lockPage = new LockPage(true, true);
            /* Hold the biometric prompt. This runs inside OnPause, and OnAppearing of the lock fires from the push below: the
             * activity that pauses cancels a prompt there, and the one try of this lock is then used up. It is released after the
             * return: OnResume hands the lock over, and App.releaseDeferredAuth lets the prompt open.
             * An explicit latch, NOT App.isInForeground: that flag is cleared in OnSleep, one step AFTER this (OnStop). */
            lockPage.deferAuthentication();
            lockPage.authSucceeded += onUnlock;
            pauseLock = lockPage;
            // Log only: this path does not paint the system bars again (LockPage and dismissPauseLock do).
            SLockDiag.barsNotRepainted("lockOnPause: no repaintSystemBarsFor on this path");
            SLockDiag.mark("pause/push-requested");
            nav.Navigation.PushModalAsync(lockPage, false).ContinueWith(t =>
            {
                if (!t.IsFaulted && !t.IsCanceled)
                {
                    return;
                }
                /* A lock that did not present must not leave the app latched as locked: each later resume would then skip the
                 * lock until a restart. On the main thread (the latches are read there). A CANCELLED push counts too: else
                 * pauseLock stays set, and each later resume returns early with no lock on the screen. */
                MainThread.BeginInvokeOnMainThread(() =>
                {
                    Logging.error("lockOnPause: the lock did not present: " + t.Exception);
                    // The hand-off of the deferred prompt ends with the lock: a prompt must never open over an unlocked app.
                    pauseLock = null;
                    pendingForegroundAuth = null;
                    isLockScreenActive = false;
                    // CallPage.hideSurface() ran above: show the state of a live call again.
                    UIHelpers.refreshAppRequests = true;
                    /* pauseLock is cleared above, so the backstop of releaseDeferredAuth does not find this page again. If any
                     * of it is on the screen, its form is held with no time limit: show it. It only shows the form, does
                     * nothing on a page that was never shown, and never throws. */
                    lockPage.releaseHold("not-presented");
                });
            });
        }
        catch (Exception e)
        {
            Logging.error("lockOnPause failed: " + e);
            LockPage? failed = pauseLock;   // taken BEFORE the line below clears it
            // The hand-off of the deferred prompt ends with the lock, as in the handler above.
            pauseLock = null;
            pendingForegroundAuth = null;
            isLockScreenActive = false;
            UIHelpers.refreshAppRequests = true;   // as in the handler above: the state of a live call again
            /* As in the handler above: nothing finds this page again, so its form is shown if it is on the screen. Null (the
             * throw came before the lock was built) or a page that was never shown = nothing. Never throws. */
            failed?.releaseHold("not-presented");
        }
    }

    /** Take the pause lock down WITHOUT a password: inside the grace, or after the app's own picker. */
    private bool dismissPauseLock(LockPage lp)
    {
        /* Not an unlock: `unlockedDate` stays as it is (this is no authentication and must not be recorded as one). This method
         * checks nothing itself: the grace test of the caller IS the gate.
         * The latches are cleared only when the page is on the stack from which it is popped. Cleared first, a push that is
         * not committed yet would leave a lock on the screen that the app has forgotten. */
        try
        {
            if (MainPage is NavigationPage nav && nav.Navigation.ModalStack.Contains(lp))
            {
                // The hand-off of the deferred prompt ends with the lock: a prompt must never open over an unlocked app.
                pauseLock = null;
                pendingForegroundAuth = null;
                isLockScreenActive = false;
                MainThread.BeginInvokeOnMainThread(async () =>
                {
                    try
                    {
                        await nav.Navigation.PopModalAsync(false);
                        // The lock paints the Android system bars dark, and a pop of a modal is not a navigation: paint
                        // them again for the page that shows now.
                        SpixiContentPage.repaintSystemBarsFor(null);
                    }
                    catch (Exception e)
                    {
                        Logging.error("dismissPauseLock: pop failed: " + e);
                        /* The page stays on the screen, still deferred, its form held with no time limit, and pauseLock is null
                         * already: nothing else ends the hold. Show the form, so that the password can end the lock. This helps
                         * only for a throw BEFORE the page left the stack; after that the page is disposed, and this does
                         * nothing. */
                        lp.releaseHold("pop-failed");
                    }
                });
            }
            else
            {
                /* The push has not committed. Leave the latches ALONE and let the lock
                 * present — it is the safe direction: the user authenticates once more
                 * than strictly needed, instead of the app believing it is unlocked
                 * while a lock it has forgotten about sits on screen. */
                Logging.warn("dismissPauseLock: the lock is not on the modal stack yet — leaving it up.");
                return false;
            }
        }
        catch (Exception e)
        {
            Logging.error("dismissPauseLock failed: " + e);
            return false;
        }
        UIHelpers.refreshAppRequests = true;
        return true;
    }

    /* PUT AN APP LOCK ON THE SCREEN. The CALLER decides that a lock is due; the resume path, the idle watcher and the sweep
     * share this one body, so that they cannot differ. TRUE = the present started. FALSE = NO LOCK IS COMING: the latch and
     * the cover stay as they are (the fail-CLOSED side), and the caller tries again (App.LockGuard.cs). A caller must never
     * clear the latch before the call or on FALSE.
     * The body is guarded, and the catch FAILS CLOSED: between the latch and the push stands `new LockPage(true, true)`, and
     * a throw there must not leave a latch with no lock and no new try. The catch does NOT call onLockPresentFailed(): that
     * clears the latch. It only shows the call state again, which unlocks nothing. This method starts no log cycle: each caller
     * starts its own. */
    private bool presentAppLock(string cycleName)
    {
        /* BEFORE any state changes: the body casts MainPage, and the sweep can come here with no NavigationPage. A latch that
         * is set before a throw would leave the app latched as locked with no lock on the screen. */
        if (MainPage is not NavigationPage)
        {
            Logging.error("presentAppLock(" + cycleName + "): no NavigationPage — nothing to present on.");
            return false;
        }
        /* A present is ON ITS WAY from here until its lock is staging, shown in place or on a stack. A staged push says so at
         * once (isLockStaging), and until its lock is shown in place or its modal push is done. A plain modal push (each
         * fallback of pushModalLoaded ends in one) is on no stack until it is done. In that gap the latch is true and no lock
         * is in reach, which is the state that the Windows sweep (at a window activation) and relockIfLost (at a resume) look
         * for: without this stamp they would start a SECOND lock. LOCK_PRESENT_GRACE_SECONDS is well above the time limit of
         * the staged push. */
        lastLockPresentAt = DateTime.Now;

        try
        {
        /* COVER FIRST, SYNCHRONOUSLY, BEFORE ANYTHING ELSE. The lock's page is staged hidden on the CURRENT page and presented
         * only when lock.html is ready; without the cover the user's content stays on the screen for that time, with no
         * authentication. The cover goes when the lock is really visible (SpixiContentPage.presentPreload /
         * presentPlainModal); its 8 s limit never takes it down while the app counts as locked (holdLockCover). */
        SpixiContentPage.showPrivacyShield(true);   // true = a lock IS expected to present
        // Show the lock screen
        isLockScreenActive = true;
        OfflinePushMessages.resetCooldown();
        SPIXI.VoIP.VoiceClips.interruptAll("lock");   // a voice recording that runs stops (and is kept) when the app lock goes up
        // The lock ALWAYS wins over the call surface. A ring that is shown as a modal would stand under the lock, and CallPage
        // takes a modal down only when it is the top one. So the surface goes first: no call modal is ever on the stack with
        // a lock. The call goes on and rings; ensureSurface sets refreshAppRequests, and the ring or bar comes back on the
        // first UI tick after the unlock.
        CallPage.hideSurface();
        SLockDiag.mark("present/creating-lock", cycleName);
        var lockPage = new LockPage(true, true);   // an app lock: no Cancel
        lockPage.authSucceeded += onUnlock;
        // Load, then present: the lock's WebView is staged hidden on the current page, and the lock is presented when
        // lock.html is ready. pushModalLoaded has its fallbacks, down to a plain modal push.
        if (((NavigationPage)MainPage).CurrentPage is SpixiContentPage cur)
        {
            cur.pushModalLoaded(lockPage);
        }
        else
        {
            MainPage.Navigation.PushModalAsync(lockPage, Config.defaultXamarinAnimations);
        }
        }
        catch (Exception e)
        {
            /* FAIL CLOSED: see the comment of the method. */
            Logging.error("presentAppLock(" + cycleName + ") threw — NO LOCK IS ON SCREEN: " + e);
            SLockDiag.mark("present/failed", cycleName + " — the latch STAYS UP, the app stays covered");
            lastLockPresentAt = DateTime.MinValue;   // nothing is in flight: the next return or sweep need not wait
            // A live call lost its ring or bar to CallPage.hideSurface() above. To show the call state again unlocks nothing.
            UIHelpers.refreshAppRequests = true;
            return false;
        }
        return true;
    }

    /** The DESKTOP lock trigger: the machine was not touched for the idle time, or it slept that long. SDesktopIdle calls it on
     *  the UI thread; safe to call again and again.
     *  The guards are those of lockOnPause, written a second time on purpose: lockOnPause is Android's path, and a change for
     *  the desktop must not touch it. ONE guard differs: this path DOES lock over a Settings authorise lock. A pause happens
     *  while the user is at the device; an idle lock happens only after nobody touched the machine for the whole idle time. */
    public void lockOnIdle()
    {
        try
        {
            if (!isLockEnabled() || isLockScreenActive || pauseLock != null)
            {
                return;
            }
            /* AN AUTHORISE LOCK IS NOT AN APP LOCK. A Settings authorise lock has a Cancel, and on the desktop no resume lock
             * stands behind it. So after the idle time the app lock goes ON TOP of it. A second lock is never shown in
             * place: it is pushed as a modal, and the modal stack is above the page tree, so it covers an authorise lock that
             * is a modal and one that is shown in place. The app lock has no Cancel; the lock under it is out of reach until
             * the password is given.
             * A STAGING lock still returns: it is on no stack, and it would then present ABOVE ours. Staging ends in about a
             * second; a later idle check locks.
             * WHICH lock is up is decided by the guards above, not by a field of the page: each app lock sets
             * `isLockScreenActive` (the pause lock also `pauseLock`), and the cold-start lock is tested below. A lock that is
             * visible at this line is a Settings authorise lock. */
            if (SpixiContentPage.isLockStaging())
            {
                return;
            }
            if (MainPage is not NavigationPage nav)
            {
                return;
            }
            if (nav.CurrentPage is LockPage || nav.CurrentPage is LaunchPage)
            {
                // The cold-start lock owns the stack; LaunchPage's retry view asks for the
                // SAME password, so a lock over it would unlock into another prompt.
                return;
            }
            // No walk of the modal stack here (lockOnPause has one): an authorise lock on the stack does not stop the app lock.
            if (ownIntentFresh())
            {
                return;   // the app's own picker / save-as round trip
            }
            // The log cycle starts HERE, at the decision; its name says which path presented the lock.
            SLockDiag.startCycle("idle-lock");
            // overlayLock = an authorise lock was shown in place, and the idle lock goes over it.
            SLockDiag.mark("idle/locking", "the desktop idle window elapsed (#505) · overlayLock="
                + SpixiContentPage.hasModalOverlay());
            showAppLock("idle-lock");
        }
        catch (Exception e)
        {
            Logging.error("lockOnIdle failed: " + e);
        }
    }

    /** THE WAY OUT OF A WINDOW THAT IS COVERED BY MISTAKE (Windows, at each window activation). It assumes no cause: it asks
     *  what the app shows — a cover over an unlocked app, a latch with no lock anywhere, or a lock with no page — and it
     *  logs each case that it finds. A click on the window is what a user does first, and that click is the activation.
     *  It never unlocks: it takes a cover down only when the app is NOT latched as locked (or the lock is switched off). */
    private void sweepStrandedCover()
    {
        try
        {
            bool covered = SpixiContentPage.hasPrivacyShield();
            bool lockUp = isLockScreenActive;
            /* The PAGE, not only the fact that a lock is there: the third case below asks the page if it has a UI.
             * TOPMOST FIRST: an app lock can stand above a Settings authorise lock, and `liveLockPage()` answers the lock that
             * is shown in place. The page that the user sees is the top modal: ask the modal stack from the top; the answer
             * of `liveLockPage()` stays only when no modal is a lock. */
            LockPage? screenLock = SpixiContentPage.liveLockPage() as LockPage;
            if (MainPage is NavigationPage nav)
            {
                var modals = nav.Navigation.ModalStack;
                for (int i = modals.Count - 1; i >= 0; i--)
                {
                    if (modals[i] is LockPage topLock) { screenLock = topLock; break; }
                }
                if (screenLock == null && nav.CurrentPage is LockPage curLock)
                {
                    screenLock = curLock;
                }
            }
            bool lockReachable = screenLock != null
                || SpixiContentPage.hasModalOverlay()
                || SpixiContentPage.isLockStaging();

            if (covered && !lockUp)
            {
                // The app is UNLOCKED and still covered: nothing leaves this state on purpose. The log cycle starts before the
                // mark, so that the line does not stand under an older cycle.
                SLockDiag.startCycle("sweep-uncover");
                SLockDiag.mark("sweep/uncover", "shield stranded over an unlocked app (#505 W-4.6)");
                SpixiContentPage.hidePrivacyShield();
                return;
            }
            /* The time in which a present is on its way: see presentAppLock. A negative age (the clock went back) must not
             * count as "long ago". */
            double sincePresent = (DateTime.Now - lastLockPresentAt).TotalSeconds;
            bool presentInFlight = sincePresent >= 0 && sincePresent <= LOCK_PRESENT_GRACE_SECONDS;
            if (lockUp && !lockReachable && !presentInFlight)
            {
                /* Latched as locked with no lock anywhere. Fail CLOSED, with a way back: present the lock again. Else the app
                 * thinks that it is locked, shows nothing, and never locks again in this session. */
                SLockDiag.startCycle("sweep-relock");
                SLockDiag.mark("sweep/relock", "latched locked with no lock on screen — re-presenting (#505)");
                if (!isLockEnabled())
                {
                    /* The lock is OFF. Nothing can re-present it, so the latch and the
                     * cover must both go. Otherwise the app stays covered and latched for
                     * the rest of the session. */
                    isLockScreenActive = false;
                    SpixiContentPage.hidePrivacyShield();
                }
                else if (!presentAppLock("sweep-relock"))
                {
                    /* The latch is NOT cleared before the present. presentAppLock returns early and changes no state when
                     * MainPage is no NavigationPage: with the latch cleared first, that return would leave the app UNLOCKED.
                     * A present that starts sets the latch itself; one that does not start leaves it up, and the next window
                     * activation sweeps again. */
                    SLockDiag.mark("sweep/relock-deferred", "the present did not start — the latch stays up (#507)");
                }
                return;
            }
            /* THE THIRD CASE: A LOCK IS UP AND IT HAS NO PAGE. Latched, a LockPage really on the screen, presented longer than
             * one wait of its watchdog, and still no `ixian:onload`. The two cases above do not see it: the app is not
             * unlocked, and a lock is in reach. The repair is that of the watchdog and the ONE thing that happens here: the
             * lock's own WebView loads again. Nothing pops, nothing clears the latch, nothing calls authSucceeded; when the
             * count is used up the lock STAYS UP and the log says so. The test is the page's (isBlankLock): a lock in a
             * normal load is never called blank. */
            if (lockUp && screenLock != null && screenLock.isBlankLock())
            {
                SLockDiag.startCycle("sweep-blank-lock");
                SLockDiag.mark("sweep/blank-lock",
                    "a LockPage is on screen with NO UI — repairing under it (#507 W-4.6) · uiReady="
                    + screenLock.hasWebUi() + " covered=" + covered);
                if (!screenLock.repairBlankUi("sweep"))
                {
                    SLockDiag.mark("sweep/blank-lock-spent",
                        "the reload budget is spent — the lock STAYS UP and the app stays LOCKED (#507)");
                }
            }
        }
        catch (Exception e)
        {
            Logging.error("sweepStrandedCover failed: " + e);
        }
    }

    protected override void OnResume()
    {
        base.OnResume(); returnBegins();
        isInForeground = true;
#if ANDROID
        SpixiContentPage.spareKeepOnResume();   // a kept spare chat page: the limit now, the proof POSTED (it runs after the lock decisions below)
#endif
        // The node goes on, its two reconnect loops wake, and the presence is sent again.
        Node.resume();

        NetworkClientManager.wakeReconnectLoop();
        StreamClientManager.wakeReconnectLoop();
        PresenceList.forceSendKeepAlive = true;

        // The stamp is used up at each resume, matched or not: see the comment of the field.
        bool ownIntentReturn = consumeOwnIntentSuppression();

        /* On Android the lock is on the screen already: it went up at the pause. This resume only decides if it is still
         * NEEDED. `sinceUnlock` is measured ONE time, here; both branches below use the ONE value `withinGrace`. */
        TimeSpan sinceUnlock = DateTime.Now - unlockedDate;
        /* The grace is measured from the moment the app went AWAY. The stamp is read ONE time and cleared at once, so that
         * each early return below leaves a clean stamp for the next cycle (this method returns from three places; the branch
         * in which the lock stays up puts it back). withinGrace refuses a negative time: with a clock that was set back, an
         * absence must not pass the test because it seems to lie in the future. The rule gets TotalSeconds, never `.Seconds`
         * (that is only the 0–59 part of the time). */
        DateTime? wentAway = backgroundedDate;
        backgroundedDate = null;
        long? wentAwayMono = backgroundedMono;   // the twin is read ONE time with its wall stamp …
        backgroundedMono = null;                 // … and cleared with it (each early return leaves a clean pair)
        TimeSpan sinceBackground = wentAway.HasValue ? (DateTime.Now - wentAway.Value) : sinceUnlock;
        bool withinGrace = DefaultsRules.withinGrace(sinceBackground.TotalSeconds, SpixiFlags.LockDelayOneMinute);
        /* THE SECOND CLOCK. The statement above measures the absence with DateTime.Now, a clock that can be set. With
         * LockbFlags.SecondClock on, the absence must ALSO be inside the bound on the clock that nobody can set (Android
         * elapsedRealtime; LockClockRules).
         *   · Switch OFF: `nowMono` stays null and the `if` does not run: `withinGrace` is the value of the statement above.
         *   · Switch ON: the `if` runs ONLY when that value is true, and its one statement can keep it true or make it false.
         *     So this block can add a lock and can never take one down. The `&& withinGrace` makes that true by the shape
         *     of the statement, whatever the rule file holds.
         *   · ONE reading of the second clock for each resume: `nowMono` goes to the rule and to the log line.
         *   · `stampMono` = the twin of the wall stamp from which `sinceBackground` was measured: the leaving twin, or the
         *     unlock twin when there was no leaving stamp. On Android a missing twin counts as "outside" (fail closed);
         *     where the platform has no second clock (nowMs() == null) the wall rule decides alone. */
        bool secondClock = LockbFlags.SecondClock;
        long? nowMono = secondClock ? LockClockRules.nowMs() : null;
        long? stampMono = wentAway.HasValue ? wentAwayMono : unlockedMono;
        if (secondClock && withinGrace)
        {
            withinGrace = LockClockRules.withinGrace(sinceBackground.TotalSeconds, nowMono, stampMono, SpixiFlags.LockDelayOneMinute);
        }
        /* The resume is logged in EACH case, not only inside the branch: else a log with no line can mean "OnResume did not run"
         * as well as "no pause lock was held". */
        SLockDiag.mark("resume/entered", "pauseLock=" + (pauseLock != null ? "held" : "null"));
        if (pauseLock != null)
        {
            LockPage held = pauseLock;
            // Log only: the decision of this resume, with the inputs that drive it.
            SLockDiag.mark("resume/pauseLock-held",
                "ownIntentReturn=" + ownIntentReturn
                + " sinceUnlock=" + ((long)sinceUnlock.TotalSeconds) + "s"
                // both times are logged, so that the log shows which one decided; "stamped=False" names the fallback
                + " sinceBackground=" + ((long)sinceBackground.TotalSeconds) + "s"
                + " stamped=" + wentAway.HasValue
                + " withinGrace=" + withinGrace
                // ` mono=<n>s` = the whole seconds away on the second clock (-1 = a negative difference or a read that
                // failed; -2 = no twin). "" with the switch off or with no second clock.
                + LockClockRules.diagSuffix(secondClock, nowMono, stampMono));
            if (!(ownIntentReturn || withinGrace) || !dismissPauseLock(held))
            {
                /* The lock STAYS UP: it is still needed, or its push is not committed (to dismiss it then would leave a lock on
                 * the screen that the app has forgotten). Return, as the lock branch below does, so that the page under the lock
                 * gets no onResume for this return. The biometric prompt was DEFERRED while the app was away: now it is released
                 * (on Android by the hand-off below).
                 * THE STAMP GOES BACK AS IT WAS FOUND. It was read and cleared at the top of this method, but on THIS path the
                 * lock is still up and nobody gave a password. The absence must go on counting until the lock is really ended:
                 * with no stamp, the next resume would measure only from the next leaving edge, and a short pause in front of
                 * the lock would pass the grace test. dismissPauseLock checks nothing itself: the grace test IS the gate.
                 * markBackgrounded() does nothing while the stamp is set, so each pause in front of the lock leaves the first
                 * leaving edge in place. */
                backgroundedMono = wentAwayMono;   // the twin goes back as it was found, with its wall stamp (the next line)
                backgroundedDate = wentAway;
                SLockDiag.mark("resume/lock-stays-up", "releasing deferred auth · stamp restored (#500)");
                /* For the Android statement `held.promptWindowOpens();` below, directly before the hand-off. The lock stays up,
                 * and the post of MainActivity will release its prompt. The lock page is told NOW, on the UI thread, that the
                 * window of the prompt opens (the push setAuthPending("1"): hold the form; the 3 s limit of the page counts
                 * from this return), so a post that is lost or late cannot hold the spinner longer than that. A return with no
                 * stop, or a throw before this line, is covered by the backstop of releaseDeferredAuth. promptWindowOpens
                 * never throws, never unlocks, never pops, and does not change the deferral. */
#if ANDROID
                /* A rule of TIMING, not a gate. MAUI raises Application.OnResume from the activity's OnRestart, before the
                 * activity is RESUMED. The system starts no other activity for an activity that is not resumed, and the
                 * device-credential fallback of the prompt (a pattern, a PIN) IS another activity: started from here it is
                 * dropped, and the prompt never answers. So the release is HANDED TO MainActivity, which posts it when the
                 * activity is really resumed. A named edge and not a delay, on purpose. authDeferred is not touched here. */
                held.promptWindowOpens();   // see the note above this Android block
                pendingForegroundAuth = held;
#else
                // Each other platform keeps the direct call: none of them presents the lock at the pause.
                held.onForegroundReturned();
#endif
                return;
            }
        }

        // Popup the lockscreen if necessary
        /* The SAME grace value as the pause-lock branch above, from the one reading: the platforms whose lock comes up here
         * (iOS, the Mac) must not differ from Android about when the app asks. `locksOnBackground`: on Windows a resume is the
         * ACTIVATION of a window that never left the screen, so it must not lock; Windows locks from SDesktopIdle, through
         * lockOnIdle(). */
        if (locksOnBackground && isLockEnabled() && !withinGrace && !ownIntentReturn && MainPage != null && ((NavigationPage)MainPage).CurrentPage.GetType() != typeof(LockPage) && !isLockScreenActive)
        {
            // The log cycle starts at the DECISION; presentAppLock starts none.
            SLockDiag.startCycle("resume-lock");
            showAppLock("resume-lock");
            return;
        }
        if (relockIfLost()) return;

        /* This resume does NOT lock (the grace, the app's own picker, the lock off): take down a cover that OnSleep put up.
         * After the branch above, so that a resume that DOES lock never uncovers for a frame. NOT while the latch is set: it
         * is true while a lock is staging and while one is up, and both come through here; an uncover would then show the
         * content over which the cover was put. */
        if (!isLockScreenActive)
        {
            SpixiContentPage.hidePrivacyShield();
        }

        if (MainPage != null && ((NavigationPage)MainPage).CurrentPage != null && ((NavigationPage)MainPage).CurrentPage is SpixiContentPage)
        {
            SpixiContentPage p = (SpixiContentPage)((NavigationPage)MainPage).CurrentPage;
            try
            {
                p.onResume();
            }
            catch (Exception e)
            {
                Logging.error("Exception in OnResume: {0}", e);
            }
        }
        OfflinePushMessages.resetCooldown();

        /* The sweep of a window that is covered by mistake (Windows: OnResume IS the window activation). LAST, not first: the
         * guarded uncover above runs before it, so that "still covered" here means that the normal path did not take the
         * cover down, and the log line of the sweep is true. Windows only. */
#if WINDOWS
        sweepStrandedCover();
#endif
    }

    protected override void OnSleep()
    {
        base.OnSleep();
        /* The last moment before a push can arrive while the app is not in front: the iOS notification extension reads the mute
         * set and the display names from the shared store that this writes. FIRST in this method, so that nothing that throws
         * below can skip it. Synchronous and small; it catches its own faults; with no wallet loaded nothing happens. */
#if IOS
        Spixi.SPushPrefsShare.sync();
#endif
        /* THE COVER ON THE WAY OUT. The system takes a picture of the visible window when the app goes to the background, and it
         * shows that picture in the task switcher and during the open animation, BEFORE OnResume runs: no cover at the resume
         * can reach it. Only while the lock is on (else there is nothing to protect), and then at EACH background, also a
         * short one that will not lock: OnSleep cannot know how long the user will be away.
         * NOT while a lock is up: the lock is the cover, and a cover over it could be left there, or stand over the password
         * field. NOT on Windows: OnSleep there is a window that was minimized, and no lock comes from it. The lock's own
         * cover (presentAppLock) is there on each platform. Android: a cover that is added at this edge is not drawn before the
         * app is gone (see `pauseLock`); the pause lock and MainActivity.applyRecentsPrivacy do this work there. */
#if !WINDOWS
        if (isLockEnabled() && !isLockScreenActive)
        {
            SpixiContentPage.showPrivacyShield();
        }
#endif
        /* The app goes to the BACKGROUND: a voice recording stops and is kept, a voice clip stops. Phones only (the #if):
         * on Windows, OnSleep is only a window that was minimized; on Windows and the Mac a recording goes on. */
#if ANDROID || IOS
        SPIXI.VoIP.VoiceClips.interruptAll("background");
#endif
        // Nothing on Android when lockOnPause stamped this cycle already; the real stamp for each platform with no pause hook.
        markBackgrounded();
        isInForeground = false;
        /* The spare chat page is a WebView that is not visible and that nothing watches: in the background the system can end
         * its renderer, and the next chat would then open blank. So it is dropped on the way out; the next close of a chat
         * warms a new one. Not on Windows: OnSleep is no background there. On Android, with SpixiFlags.SpareKeepShortSleep
         * on, a READY spare is KEPT when the app lock is off and no lock is up (keepSpareAtSleep; it is proved at the resume).
         * AFTER `isInForeground = false`: the drop asks for a new spare, and a flush of the chat list that runs on another
         * thread must then find the app in the background and not take that request. */
#if !WINDOWS
        bool spareKept = false;
#if ANDROID
        spareKept = SpixiFlags.SpareKeepShortSleep && SpixiContentPage.keepSpareAtSleep(isLockEnabled() || isLockScreenActive);
#endif
        if (!spareKept)
        {
            SpixiContentPage.dropSpareChat("sleep");
        }
#endif
        CoreMessageWriter.writeArrivalsNow();   // arrivals that wait are written first, then the plain flush (each platform; nothing to do when all is written)
        IxianHandler.localStorage?.flush();
        /* The per-peer stores write with a delay (SLocalOnlyStore), and a kill directly after a change would lose it. Sleep is
         * the last sure moment on each platform: write what waits now. AFTER the cover above (nothing delays the picture of
         * the window) and before Node.pause. Nothing to do when nothing waits; never throws. */
        try { SPIXI.Meta.SLocalOnlyStore.flush(); } catch (Exception) { }
        Node.pause();
    }

    protected override void OnStart()
    {
        base.OnStart();
        // The start of the app counts as "in front"; the node is told as at a resume.
        isInForeground = true;
        Node.resume();
    }

    protected override Window CreateWindow(IActivationState? activationState)
    {
        var window = base.CreateWindow(activationState);
        if (window != null)
        {
            window.Title = "Spixi IM";
#if WINDOWS
            SPIXI.DtTitleBar.onCreateWindow(window);   // the caption "Spixi" in the Windows look
            /* THE KEYS, at two moments that only the window tells; with no lock nothing happens. Activated: the window came to the front,
             * also by a click on its title bar, and the lock that is on it takes the keys. ModalPopped: a lock that lay over the pages as
             * a modal page is gone, and the page below has them again. Posted: WinUI and MAUI place their own focus while they handle
             * both. Nothing else hangs on these events: not what counts as seen, not the idle lock, not the pause of the node. */
            window.Activated += (s, e) => Dispatcher.Dispatch(() => SpixiContentPage.syncKeyCover(true));
            window.ModalPopped += (s, e) => Dispatcher.Dispatch(() => SpixiContentPage.syncKeyCover());
#endif
#if MACCATALYST
            window.Created += (s, e) => ThemeManager.applyMacWindowAppearance();   // the title bar follows the app theme from the first frame
#endif
            if (appWindow == null)
            {
                window.Resumed += (s, e) =>
                {
                    if (Config.enablePushNotifications && IxianHandler.wallets.Count > 0)
                        OfflinePushMessages.resetCooldown();
                };

                appWindow = window;
            }
        }
        return window;
    }

    public static async Task Shutdown()
    {
        try
        {
            IxianHandler.shutdown();
        }
        catch (Exception ex)
        {
            Logging.error("Exception during Shutdown: {0}", ex);
        }
    }

    private static void TaskSchedulerOnUnobservedTaskException(object sender, UnobservedTaskExceptionEventArgs unobservedTaskExceptionEventArgs)
    {
        try
        {
            UnobservedLogRules.Shared.handle(UnobservedFlags.RateLimit, Environment.TickCount64, () => unobservedTaskExceptionEventArgs.Exception.ToString(), s => Logging.error(s), Logging.flush);
        }
        catch
        {

        }
    }

    private static void CurrentDomainOnUnhandledException(object sender, UnhandledExceptionEventArgs unhandledExceptionEventArgs)
    {
        try
        {
            var e = unhandledExceptionEventArgs.ExceptionObject as Exception;
            Logging.error(e.ToString());
            Logging.flush();
        }
        catch
        {

        }
    }

    public static void EnsureNodeRunning()
    {
        ensureNodeRunning(false);
    }

    /* After the wait with a limit gives up, ONE more try runs 1 s later on the main thread (the whole method again, so its
     * guards run first), only while the app is in front. A try that gives up too schedules nothing: the next resume is the
     * next chance. */
    private static int ensureRetryPending;   // 0/1 — at most one scheduled retry

    private static void scheduleEnsureRetry()
    {
        if (Interlocked.CompareExchange(ref ensureRetryPending, 1, 0) != 0)
        {
            return;
        }
        _ = Task.Run(async () =>
        {
            await Task.Delay(1000);
            MainThread.BeginInvokeOnMainThread(() =>
            {
                Interlocked.Exchange(ref ensureRetryPending, 0);
                if (!isInForeground)
                {
                    Logging.info("EnsureNodeRunning: the retry was skipped - the app is in the background");
                    return;
                }
                ensureNodeRunning(true);
            });
        });
    }

    private static void ensureNodeRunning(bool isRetry)
    {
        try
        {
            /* No wallet is loaded: the launch flow owns the node, and this method must not touch it. The file picker of a
             * restore makes the activity resume, and a start of the node with no wallet leaves it half started: the real
             * start after the restore is then refused. IxianHandler.wallets holds a wallet only after one was loaded or made. */
            if (IxianHandler.wallets.Count == 0)
            {
                Logging.info("EnsureNodeRunning: no wallet is loaded - the launch flow owns the node, not restarting");
                return;
            }
            /* This method RESUMES a node; it never does the first start. Between the load of a wallet and HomePage's own
             * Node.start(), a start from here would be a second start. Node.startCounter goes up late in start(), and
             * nothing sets it back: "started one time in this process" is the line between the two owners. */
            if (Node.startCounter == 0)
            {
                Logging.info("EnsureNodeRunning: the node has not started yet this run - the boot flow owns the first start");
                return;
            }
            if (IxianHandler.status == NodeStatus.stopped
                || IxianHandler.status == NodeStatus.stopping)
            {
                Logging.info("EnsureNodeRunning: Node exists but is stopped");
                // A wait with a limit (this runs on the UI thread). Still stopping at the limit: no restart now. The two
                // guards above run first, in that order.
                if (!AuditRules.waitWhile(() => IxianHandler.status == NodeStatus.stopping, AuditRules.NodeStopWaitMs))
                {
                    Logging.warn("EnsureNodeRunning: the node is still stopping after the wait - not restarting now");
                    if (!isRetry)
                    {
                        scheduleEnsureRetry();   // ONE more try, with a limit
                    }
                    return;
                }
                if (IxianHandler.status == NodeStatus.stopped)
                {
                    Logging.info("EnsureNodeRunning: Restarting Node");
                    Node.preStart();
                    if (!Node.start())
                    {
                        // The node did not start: say so in the log before the return.
                    Logging.error("App: Node.start() returned false on resume — the node did not restart.");
                    return;   // the next resume tries again
                    }
                    Node.connectToNetwork();
                }
            }
            else
            {
                Logging.info("EnsureNodeRunning: Node is already running");
            }
        }
        catch (Exception ex)
        {
            Logging.error("EnsureNodeRunning exception: {0}", ex);
        }
    }


    /* What copyResources has to say before the logger runs. copyResources is called in the App() constructor BEFORE
     * Logging.start, and Core's logger drops a line that comes before its start. So the line is RECORDED here, and
     * flushStartupDiagnostics() writes it on BOTH ways through the constructor: after Logging.start at a first construction,
     * and after copyResources at a later one. The call of copyResources is NOT moved below Logging.start: that stands
     * inside `if (Node.Instance == null)`, and the copy would then not run at a later construction. Null = nothing recorded. */
    private static string? startupDiagnostic = null;

    // These fields hold what the copy of the page files did, for the log lines of the start.
    private static int htmlCopied = 0;
    private static int htmlUnchanged = 0;
    private static Exception? htmlFailed = null;   // the last file that could not be put there; the others are
    private static readonly System.Diagnostics.Stopwatch htmlTime = new(), htmlRead = new();

    private static void recordStartupDiagnostic(string message)
    {
        startupDiagnostic = message;
        // For a build with a console (dev, CI); no harm where there is none.
        Console.WriteLine(message);
    }

    private static void flushStartupDiagnostics()
    {
        if (startupDiagnostic != null)
        {
            Logging.error(startupDiagnostic);
            startupDiagnostic = null;
        }
    }

    /* Copy the page files from the app folder to the Spixi user folder (Windows, at each construction). It MUST NOT END THE
     * APP: it is called from the App() constructor, where nothing catches a throw. A missing source folder and a copy that
     * failed are RECORDED (see startupDiagnostic), both as an error and with different words, and the app goes on; its
     * screens then show the localization error page.
     * The two lines NAME their folders and do not print them: an absolute path under the user profile holds the name of
     * the Windows account, and the user can share the log file. The catch gives the exception TYPE only: the message of a
     * file exception repeats the path. */
    public void copyResources()
    {
        string sourceDirectory = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "html");
        string targetDirectory = Path.Combine(Config.spixiUserFolder, "html");

        if (!Directory.Exists(sourceDirectory))
        {
            recordStartupDiagnostic("copyResources: the 'html' asset folder is MISSING from the app folder"
                + " — nothing was copied to 'html' in the Spixi user folder. The assets were not staged next"
                + " to the executable; build and run through Visual Studio (F5 / Deploy) rather than"
                + " `dotnet build`."
                + " The app continues; screens will render the localization error page until this is fixed.");
            return;
        }

        try
        {
            htmlTime.Start(); copyContents(sourceDirectory, targetDirectory); htmlTime.Stop();
            if (htmlFailed != null) throw htmlFailed;
        }
        catch (Exception ex)
        {
            recordStartupDiagnostic("copyResources: copying 'html' from the app folder to the Spixi user"
                + " folder FAILED part-way: " + ex.GetType().Name + " — the app continues with whatever was"
                + " already in place; screens whose file did not copy will render the localization error"
                + " page.");
        }
    }

    private void copyContents(string sourceDirectory, string targetDirectory)
    {
        Directory.CreateDirectory(targetDirectory);

        foreach (string file in Directory.GetFiles(sourceDirectory))
        {
            string destFile = Path.Combine(targetDirectory, Path.GetFileName(file));
            // read, not written, when it is ours already (PageFiles)
            htmlRead.Start(); bool same = PageFiles.same(file, destFile); htmlRead.Stop();
            if (same)
            {
                htmlUnchanged++;
                continue;
            }
            try { PageFiles.put(file, destFile); htmlCopied++; } catch (Exception ex) { htmlFailed = ex; }
        }

        foreach (string subdir in Directory.GetDirectories(sourceDirectory))
        {
            string destSubdir = Path.Combine(targetDirectory, Path.GetFileName(subdir));
            try { copyContents(subdir, destSubdir); } catch (Exception ex) { htmlFailed = ex; }
        }
    }
}
