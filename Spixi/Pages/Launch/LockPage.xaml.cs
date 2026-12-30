using IXICore;
using IXICore.Meta;   // Logging
using Microsoft.Maui.ApplicationModel;   // MainThread
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using Plugin.Fingerprint.Abstractions;
using SPIXI.Lang;
using SPIXI.Meta;
using System;
using System.IO;
using System.Linq;   // ModalStack: Contains, LastOrDefault
using System.Threading;
using System.Threading.Tasks;
using System.Web;

namespace SPIXI
{
    [XamlCompilation(XamlCompilationOptions.Compile)]
    public partial class LockPage : SpixiContentPage
    {
        private CancellationTokenSource _cancel;
        private bool justConfirmAction = false;
        /* True for App's own locks (idle, pause, resume): `new LockPage(true, true)`. They are justConfirm pages, so that they close as
         * a modal or an overlay and do not rewrite the navigation stack. Confirm mode alone draws Cancel, and Cancel ends the page with
         * authSucceeded(false), with no password: appLockMode takes Cancel away. The page hides it (setAppLock), and C# refuses
         * `ixian:change` on each lock but a Settings authorise lock (S16SecRules.changeLeg). */
        private bool appLockMode = false;
        public event EventHandler<SPIXI.EventArgs<bool>> authSucceeded;
        public event EventHandler<SPIXI.EventArgs<bool>> authWithPassword;

        /* On each platform but Windows the biometric prompt opens as soon as the page is loaded and visible, so the password form must
         * not show before it. The page knows it in its FIRST FRAME, from the string LockAuthPending in the document ("1" = hold the form
         * behind the spinner; "0" on Windows, where no prompt comes): a push would arrive after the first paint.
         * The string is a constant of the platform; the gate of maybeAuthenticate has state. The two can disagree (a reload of a live
         * lock holds the form again for a prompt that was started already): onLoad ends the hold in that case, and the page ends
         * it by itself after 3 s. Written at EVERY construction, so that a later load never reads an old value. */
        private static void markAuthPending()
        {
            SpixiLocalization.addCustomString("LockAuthPending",
                Device.RuntimePlatform == Device.WinUI ? "0" : "1");
        }

        public LockPage()
        {
            InitializeComponent();
            NavigationPage.SetHasNavigationBar(this, false);

            markAuthPending();
            loadPage(webView, "lock.html");
        }

        public LockPage(bool justConfirm) : this(justConfirm, false)
        {
        }

        public LockPage(bool justConfirm, bool appLock)
        {
            justConfirmAction = justConfirm;
            appLockMode = appLock;
            InitializeComponent();
            NavigationPage.SetHasNavigationBar(this, false);

            markAuthPending();
            loadPage(webView, "lock.html");
        }

        private void onNavigated(object sender, WebNavigatedEventArgs e)
        {
            // Deprecated due to WPF, use onLoad
        }

        // The lock can load while it is STAGED and not visible (pushModalLoaded). The prompt opens only when the page is really on the
        // screen: before that it would stand over the screen of before, and a fast answer would pop a modal that is not pushed yet.
        private bool uiReady = false;        // true when lock.html sent ixian:onload; never cleared
        private bool pageVisible = false;    // true when the page is on the screen (OnAppearing, onPresentedInPlace); never cleared
        private bool authAttempted = false;  // true when the prompt was started (maybeAuthenticate, the PROMPT branch); never cleared
        /* True when App built this lock while the app goes to the background (deferAuthentication); cleared when App says that the app
         * is back (onForegroundReturned). While it is true no prompt opens: the system cancels a prompt into an activity that pauses.
         * App.isInForeground cannot do this work: it turns over later than the moment at which the pause lock is made. */
        private bool authDeferred = false;
        /* True when deferAuthentication() ran on this lock. Its one caller is App.lockOnPause (Android), so this is the pause lock.
         * Never cleared: it says how the lock was built. With LockbFlags.HoldWhileDeferred off, or with false here, each rule of
         * LockShellRules gives the behaviour without the hold. */
        private bool builtDeferred = false;
        /* True when App.OnResume said that this lock stays up (promptWindowOpens; with the switch on, for the pause lock only);
         * never cleared. A load after that sends "1" (the hold with the 3 s limit) or nothing (the prompt was started), never
         * "True". It never unlocks anything. */
        private bool promptWindowOpened = false;
        /* True when releaseHold showed the form of this lock with no prompt to come; never cleared, and only releaseHold sets it. onLoad
         * passes it to the rule beside promptWindowOpened, so a reload of such a lock (a theme change makes the live page again)
         * sends "1" (the hold with the 3 s limit), never "True" (a hold with no limit). It never unlocks anything. */
        private bool holdReleased = false;

        /* A LOCK THAT IS PRESENTED WITH NO PAGE. The staged present shows the lock after its time limit, whatever the WebView did. So a
         * lock can stand as a plain dark surface: lock.html did not load, `uiReady` stays false, and nobody can unlock. Not to present
         * is NOT the answer: that fails OPEN. The lock stays up, and its page is loaded again under it: (a) notePresented logs the
         * state, (b) a watchdog reloads on its own count, (c) App asks isBlankLock at a window activation and calls repairBlankUi.
         * On each platform; with `uiReady` true none of it does anything.
         * FAIL CLOSED on each path: nothing here pops a page, clears a latch or calls authSucceeded. */
        private DateTime presentedAt = DateTime.MinValue;   // the present, then each reload
        private int blankRepairs = 0;        // reloads by the watchdog (b)
        private int sweepRepairs = 0;        // reloads asked by App (c). Its own count: an activation can come hours later, when the watchdog has used its tries
        private int repairGeneration = 0;    // goes up at each new wait, at the load and at the end of the lock: an older timer then does nothing
        private bool lockClosing = false;    // true when this lock ends (unlock, Cancel); never cleared: no reload after that
        private const int BLANK_LOCK_REPAIR_DELAY_MS = 2500;   // one wait of the watchdog: longer than the time limit of the staged present, and than a slow load
        private const int BLANK_LOCK_MAX_REPAIRS = 3;
        private const int BLANK_LOCK_MAX_SWEEP_REPAIRS = 3;   // with the three above: at most six reloads in the life of the page
        private const double BLANK_LOCK_MIN_AGE_SECONDS = 3;   // longer than one wait of the watchdog, so that an activation during a normal load does not call a good lock blank

        /** (a) TRUE when lock.html sent `ixian:onload`. FALSE = the page on the screen is a plain surface. */
        public bool hasWebUi()
        {
            return uiReady;
        }

        /** (c) TRUE only when this lock was PRESENTED, at least BLANK_LOCK_MIN_AGE_SECONDS passed since its last load try, and it
         *  still has no page. A negative age (the clock went back) counts as "not yet". */
        public bool isBlankLock()
        {
            if (uiReady || lockClosing || presentedAt == DateTime.MinValue)
            {
                return false;
            }
            double age = (DateTime.Now - presentedAt).TotalSeconds;
            return age >= BLANK_LOCK_MIN_AGE_SECONDS;
        }

        /** (c) Load lock.html again into the same WebView. `reload()`, not `loadPage()`: loadPage subscribes the base
         *  handlers of Navigating / Navigated again, and each of them would then run two times for each navigation. reload() makes
         *  the source again and does nothing when Dispose has cleared the WebView. A reload of a lock that has a page is no new
         *  case: onLoad ends the hold when the prompt was started already.
         *  TRUE = a reload was started. FALSE = no reload: the page is there, the lock is ending, or the count is used up. FALSE
         *  never means that the lock came down. */
        public bool repairBlankUi(string why)
        {
            if (lockClosing || uiReady)
            {
                return false;
            }
            if (sweepRepairs >= BLANK_LOCK_MAX_SWEEP_REPAIRS)
            {
                SPIXI.Meta.SLockDiag.mark("lock/blank-repair-spent",
                    "sweep reloads=" + sweepRepairs + " reason=" + why + " — the lock STAYS UP with no UI");
                Logging.error("LockPage: lock.html never loaded after " + sweepRepairs
                    + " sweep reloads. The lock stays up; the app is not unlocked.");
                return false;
            }
            sweepRepairs++;
            issueReload("sweep " + sweepRepairs + "/" + BLANK_LOCK_MAX_SWEEP_REPAIRS + " reason=" + why);
            // No timer is armed here, on purpose: the next window activation is the next check, and nothing can outlive the page.
            return true;
        }

        /** (b) The reload of the watchdog, on its own count. TRUE = a reload was started. */
        private bool watchdogRepair(string why)
        {
            if (lockClosing || uiReady)
            {
                return false;
            }
            if (blankRepairs >= BLANK_LOCK_MAX_REPAIRS)
            {
                SPIXI.Meta.SLockDiag.mark("lock/blank-repair-spent",
                    "watchdog reloads=" + blankRepairs + " reason=" + why
                    + " — the lock STAYS UP with no UI, waiting for a window activation");
                Logging.error("LockPage: lock.html never loaded after " + blankRepairs
                    + " watchdog reloads. The lock stays up; the app is not unlocked.");
                return false;
            }
            blankRepairs++;
            issueReload("watchdog " + blankRepairs + "/" + BLANK_LOCK_MAX_REPAIRS + " reason=" + why);
            armBlankUiWatchdog(why);
            return true;
        }

        /** The reload. It logs what it does BEFORE it does it, so the reason is in the log also when the reload ends the process.
         *  It starts the age of isBlankLock again (`presentedAt`): a reload is a new try and gets the same time as a present.
         *  Without that, fast window activations use all sweep reloads in some seconds, each one ending the load before it. */
        private void issueReload(string detail)
        {
            presentedAt = DateTime.Now;
            SPIXI.Meta.SLockDiag.mark("lock/blank-repair", detail + " — reloading lock.html");
            try
            {
                reload();
            }
            catch (Exception e)
            {
                Logging.error("LockPage: the blank-lock reload threw: " + e);
            }
        }

        /** (b) One wait, then one check. Only watchdogRepair arms it again, so the chain has at most BLANK_LOCK_MAX_REPAIRS + 1
         *  waits. The generation makes an older timer do nothing; `lockClosing` and the null test of reload() cover a timer that
         *  outlives the page. */
        private void armBlankUiWatchdog(string why)
        {
            if (lockClosing)
            {
                return;
            }
            int gen = ++repairGeneration;
            Task.Delay(BLANK_LOCK_REPAIR_DELAY_MS).ContinueWith(_ =>
            {
                MainThread.BeginInvokeOnMainThread(() =>
                {
                    try
                    {
                        if (gen != repairGeneration || lockClosing || uiReady)
                        {
                            return;
                        }
                        watchdogRepair(why);
                    }
                    catch (Exception e)
                    {
                        Logging.error("LockPage: the blank-lock watchdog threw: " + e);
                    }
                });
            });
        }

        /** (a) The lock is really on the screen now. Called from both present paths: OnAppearing (the modal push) and
         *  onPresentedInPlace (the present in place). */
        private void notePresented(string where)
        {
            presentedAt = DateTime.Now;
            if (uiReady)
            {
                return;
            }
            // The log line for "presented with no page". Without it, this state shows only as a line that is missing.
            SPIXI.Meta.SLockDiag.mark("lock/presented-blank",
                where + " — presented with NO UI (ixian:onload has not arrived) · appLockMode=" + appLockMode);
            armBlankUiWatchdog(where);
        }

        private void onLoad()
        {
            if(justConfirmAction)
                Utils.sendUiCommand(this, "setJustConfirm", "True");
            // AFTER setJustConfirm: the app-lock mode replaces it, and the last push wins.
            if (appLockMode)
                Utils.sendUiCommand(this, "setAppLock", "True");

            // A reload of a live lock holds the form again (the string in the document), but the prompt was started already and
            // no push will come: end the hold at once, so that the user does not wait for the 3 s limit.
            if (authAttempted)
                revealPasswordForm();
            // The hold of the pause lock, sent as a STATE at every load (a reload starts the page from the string again): "True"
            // while the prompt is deferred and neither its window opened nor releaseHold showed the form, else "1". null = no
            // push: not the pause lock, the switch off, or the prompt was started (in that last case the reveal above stands).
            string? loadHold = LockShellRules.holdPushAtLoad(LockbFlags.HoldWhileDeferred, builtDeferred, authDeferred, promptWindowOpened || holdReleased, authAttempted);
            if (loadHold != null)
                sendAuthPending(loadHold);

            uiReady = true;
            // The page arrived: a watchdog that is armed does nothing from now (the generation; it tests `uiReady` too).
            repairGeneration++;
            if (blankRepairs > 0 || sweepRepairs > 0)
            {
                SPIXI.Meta.SLockDiag.mark("lock/blank-repaired",
                    "the UI arrived after " + blankRepairs + " watchdog and " + sweepRepairs + " sweep reload(s)");
            }
            // Log only: the time from the present to this line is the time in which the lock had no page.
            SPIXI.Meta.SLockDiag.mark("lock/webview-onload", "appLockMode=" + appLockMode);
            maybeAuthenticate();
        }

        protected override void OnAppearing()
        {
            base.OnAppearing();
            pageVisible = true;
            SPIXI.Meta.SLockDiag.mark("lock/OnAppearing");
            notePresented("OnAppearing");
            maybeAuthenticate();
        }

        // A present in place does not fire OnAppearing: this is the same "really visible" signal.
        public override void onPresentedInPlace()
        {
            pageVisible = true;
            SPIXI.Meta.SLockDiag.mark("lock/onPresentedInPlace");
            notePresented("onPresentedInPlace");
            maybeAuthenticate();
        }

        private async void maybeAuthenticate()
        {
            // Each entry logs the four gates and the branch that it takes.
            if (!uiReady || !pageVisible || authAttempted)
            {
                SPIXI.Meta.SLockDiag.authGates("maybeAuthenticate", uiReady, pageVisible,
                    authAttempted, authDeferred, "SKIP: gate not ready");
                return;
            }

            if (Device.RuntimePlatform == Device.WinUI)
            {
                SPIXI.Meta.SLockDiag.authGates("maybeAuthenticate", uiReady, pageVisible,
                    authAttempted, authDeferred, "SKIP: WinUI");
                syncKeyCover(true);   // no prompt comes: this lock is on the screen and has its page, so its password field takes the keys
                return;
            }

            /* Never prompt into an app that is in the BACKGROUND. The pause lock is pushed while the activity pauses, so OnAppearing fires
             * there and the WebView runs on; the system cancels a prompt at that moment. The prompt is deferred and NOT counted in
             * authAttempted (a prompt that the system cancels would use up the one try of this lock). App sets authDeferred when it
             * builds a pause lock; onForegroundReturned clears it when the activity is really resumed (on Android:
             * App.releaseDeferredAuth, after OnResume, never from inside it). */
            if (authDeferred)
            {
                SPIXI.Meta.SLockDiag.authGates("maybeAuthenticate", uiReady, pageVisible,
                    authAttempted, authDeferred, "SKIP: deferred (waiting for OnResume)");
                return;
            }

            SPIXI.Meta.SLockDiag.authGates("maybeAuthenticate", uiReady, pageVisible,
                authAttempted, authDeferred, "PROMPT");
            authAttempted = true;
            // The window of the prompt opens: "1" (the hold, with the 3 s limit from now) for the pause lock; null = no push.
            string? promptHold = LockShellRules.holdPushAtPrompt(LockbFlags.HoldWhileDeferred, builtDeferred);
            if (promptHold != null)
                sendAuthPending(promptHold);
            // Show biometric and alternative authentication methods
            try
            {
                await AuthenticateAsync(SpixiLocalization._SL("global-lock-auth-text"));
                // Log only: the prompt came back. If this line is there and the user saw no prompt, the plugin returned without one.
                SPIXI.Meta.SLockDiag.mark("lock/auth-returned");
            }
            catch (Exception e)
            {
                // No prompt came. The page holds its spinner for one: end the hold at once and let the password field take over.
                Logging.error("LockPage: biometric authentication threw: " + e);
                revealPasswordForm();
            }
        }

        private void onNavigating(object sender, WebNavigatingEventArgs e)
        {
            string current_url = HttpUtility.UrlDecode(e.Url);
            // Cancel first: a throw in a branch must not leave an ixian: navigation for the WebView to load.
            e.Cancel = true;

            if (current_url.Equals("ixian:onload", StringComparison.Ordinal))
            {
                onLoad();
            }
            else if (current_url.Equals("ixian:back", StringComparison.Ordinal))
            {
                // No back button for this screen
            }
            else if (current_url.StartsWith("ixian:unlock:", StringComparison.Ordinal))
            {
                // Retrieve the password and unlock. The password can contain the verb
                // prefix, so take everything after the first prefix, never a split part.
                // An empty password reaches doUnlock, which fails verifyWallet and
                // shows the invalid-password alert.
                string pass = current_url.Substring("ixian:unlock:".Length);
                doUnlock(pass);
            }
            else if (current_url.Equals("ixian:change", StringComparison.Ordinal))
            {
                /* Only a Settings authorise lock (confirm mode, not an app lock) has a Cancel. An app lock and the cold-start lock have
                 * none: the page draws no control for it, and C# refuses the verb too. Refused FIRST; e.Cancel stays true. */
                if (S16SecRules.changeLeg(justConfirmAction, appLockMode) == S16SecRules.ChangeLeg.Refuse)
                {
                    Logging.warn("LockPage: ixian:change refused (no Cancel on this lock)");
                    return;
                }
                // The Cancel leg below ends this page: stop the watchdog first.
                lockClosing = true;
                repairGeneration++;
                if (authSucceeded != null)
                {
                    authSucceeded(this, new SPIXI.EventArgs<bool>(false));
                }
                // A lock that is shown in place closes by the overlay path; else its modal pops.
                if (!closeModalOverlay(this))
                {
                    popOwnModal("cancel");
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

        private void doUnlock(string pass)
        {
            string target_filepath = Path.Combine(Config.spixiUserFolder, Config.walletFile);
            WalletStorage ws = new WalletStorage(target_filepath);
            if (!ws.verifyWallet(target_filepath, pass))
            {
                // The texts that LaunchPage uses for a wrong password: they are in every language file.
                displaySpixiAlert(SpixiLocalization._SL("intro-retry-invalidpassword-title"), SpixiLocalization._SL("intro-retry-invalidpassword-text"), SpixiLocalization._SL("global-dialog-ok"));
            }
            else
            {
                if(authWithPassword != null)
                {
                    authWithPassword(this, new SPIXI.EventArgs<bool>(true));
                }
                performUnlock();
            }
        }

        private async void performUnlock()
        {
            // This lock ends: stop the watchdog, so that no timer reloads a page that is going away.
            lockClosing = true;
            repairGeneration++;
            if (authSucceeded != null)
            {
                authSucceeded(this, new SPIXI.EventArgs<bool>(true));
            }

            if (justConfirmAction)
            {
                // A lock that is shown in place closes by the overlay path; else its modal pops, but only when this page is the
                // top of the modal stack (popOwnModal).
                if (!closeModalOverlay(this))
                {
                    popOwnModal("unlock");
                }
                return;
            }
            var home = HomePage.Instance(true);
            Navigation.InsertPageBefore(home, this);

            removePage(this);

            /* The cold-start lock (`new LockPage()` in App) is no overlay and no modal: it unlocks by a change of the navigation stack,
             * so nothing navigates. The lock paints the Android system bars dark; without this repaint the first screen after a cold
             * unlock keeps them over a light Home. Does nothing off Android. */
            MainThread.BeginInvokeOnMainThread(() =>
            {
                repaintSystemBarsFor(home);
            });
        }

        /** POP THIS PAGE, NEVER "THE TOP ONE". PopModalAsync pops the TOP of the modal stack, and `Contains(this)` proves only that
         *  this page is somewhere on it. Two locks can be on the stack: the app lock stands above a Settings authorise lock. So this
         *  pops only when this page IS the top — the rule of CallPage.hideSurface: never pop a modal that is not ours.
         *  FAIL CLOSED: when this page is covered, nothing pops and one line is logged. A used authorise lock then stays under the
         *  app lock, in reach only after the app password. That is better than an app lock that goes away. */
        private void popOwnModal(string leg)
        {
            try
            {
                if (Navigation.ModalStack.LastOrDefault() == this)
                {
                    // The pause lock (built deferred) pops with no animation, as App.dismissPauseLock does; each other lock, and the
                    // switch off: the pop with the animation.
                    if (LockShellRules.popAnimated(LockbFlags.HoldWhileDeferred, builtDeferred))
                    {
                        Navigation.PopModalAsync();
                    }
                    else
                    {
                        Navigation.PopModalAsync(false);
                    }
                    // This modal leg needs the repaint of the system bars too. It is taken when the lock was not shown in place, and
                    // a pop of a modal is not a navigation: nothing else gives the status strip its colours back.
                    MainThread.BeginInvokeOnMainThread(() => repaintSystemBarsFor(null));
                    return;
                }
                if (Navigation.ModalStack.Contains(this))
                {
                    Logging.error("LockPage (" + leg + "): another modal is on top — refusing to pop it. "
                        + "This lock stays on the stack under the one above it.");
                }
            }
            catch (Exception e)
            {
                Logging.error("LockPage (" + leg + "): the modal pop failed: " + e);
            }
        }

        /* App builds this lock while the activity PAUSES: hold the biometric prompt until App says that the app is really back. */
        public void deferAuthentication()
        {
            SPIXI.Meta.SLockDiag.mark("lock/deferAuthentication");
            authDeferred = true;
            builtDeferred = true;   // this lock is the pause lock
        }

        /** App.OnResume calls this on Android when the lock stays up, directly before it hands the prompt over: the window of the
         *  deferred prompt opens now. With LockbFlags.HoldWhileDeferred on and this lock built deferred, it notes that and sends
         *  setAuthPending("1"): the hold, and the 3 s limit of the page counts from now. Else it does nothing and logs nothing.
         *  It never unlocks, never pops, never changes authDeferred, and never throws (its own try / catch). */
        public void promptWindowOpens()
        {
            try
            {
                string? hold = LockShellRules.holdPushAtPrompt(LockbFlags.HoldWhileDeferred, builtDeferred);   // "1" or null
                if (hold == null)   // the switch off, or not the pause lock
                {
                    return;
                }
                promptWindowOpened = true;
                sendAuthPending(hold);
            }
            catch (Exception e)
            {
                Logging.error("LockPage: promptWindowOpens failed (" + e.GetType().Name + ")");   // fixed words, the type only
            }
        }

        /** App calls this when the pause lock is up and NO prompt will be handed to it: releaseDeferredAuth with nothing handed over
         *  ("post-resume"), the failed pop of dismissPauseLock ("pop-failed"), the two failure paths of lockOnPause ("not-presented").
         *  "True" stopped the 3 s limit of the page, so without this call the form stays behind the spinner. With
         *  LockbFlags.HoldWhileDeferred on, this lock built deferred and its prompt still deferred, it shows the form
         *  (revealPasswordForm), sets holdReleased and logs one line of fixed words. Else it does nothing: a prompt that was handed
         *  over is never followed by this reveal. It never unlocks, never pops, changes no other latch, and never throws.
         *  `why` is logged only as one of the fixed words below ("other" for each other text). */
        public void releaseHold(string why)
        {
            try
            {
                if (!LockShellRules.releaseHoldWithoutPrompt(LockbFlags.HoldWhileDeferred, builtDeferred, authDeferred))
                {
                    return;   // the switch off, not the pause lock (the 3 s limit of the page runs), or the prompt was handed over (the page has or gets "1")
                }
                holdReleased = true;   // a later load of this lock sends "1" (with the limit), never "True"
                revealPasswordForm();   // the page never hides the form again
                string word = why == "post-resume" || why == "pop-failed" || why == "not-presented" ? why : "other";   // the fixed set
                SPIXI.Meta.SLockDiag.mark("lock/hold-released", "why=" + word);
            }
            catch (Exception e)
            {
                Logging.error("LockPage: releaseHold failed (" + e.GetType().Name + ")");   // fixed words, the type only
            }
        }

        /* The app is in the foreground again: run the prompt that was deferred above. Does nothing when one ran already, when the
         * page is not ready, or on WinUI. The latch is cleared FIRST: maybeAuthenticate reads it, and when the WebView is not loaded
         * yet, onLoad calls maybeAuthenticate again later and must find the latch down. */
        public void onForegroundReturned()
        {
            // One log line at each call: it shows that App reached this method (through releaseDeferredAuth on Android).
            SPIXI.Meta.SLockDiag.mark("lock/onForegroundReturned", "clearing authDeferred");
            authDeferred = false;
            maybeAuthenticate();
        }

        protected override bool OnBackButtonPressed()
        {
            return true;
        }

        /* End the hold of the page: the password form shows. Does no harm when nothing is held. */
        private void revealPasswordForm()
        {
            try
            {
                Utils.sendUiCommand(this, "setAuthPending", "False");
            }
            catch (Exception e)
            {
                Logging.error("LockPage: setAuthPending push failed: " + e);
            }
        }

        /* The hold values of the same push: "True" / "1" only, from LockShellRules. Its own try / catch, as revealPasswordForm has: a
         * push that fails never breaks the caller. */
        private void sendAuthPending(string value)
        {
            try
            {
                Utils.sendUiCommand(this, "setAuthPending", value);
            }
            catch (Exception e)
            {
                Logging.error("LockPage: setAuthPending hold push failed (" + e.GetType().Name + ")");   // fixed words, the type only
            }
        }

        private async Task AuthenticateAsync(string reason, string cancel = null, string fallback = null, string tooFast = null)
        {
            _cancel = new CancellationTokenSource();

            var dialogConfig = new AuthenticationRequestConfiguration("SPIXI", reason)
            {
                CancelTitle = cancel,
                FallbackTitle = fallback,
                AllowAlternativeAuthentication = true,
                ConfirmationRequired = true
            };

            dialogConfig.HelpTexts.MovedTooFast = tooFast;

            var result = await Plugin.Fingerprint.CrossFingerprint.Current.AuthenticateAsync(dialogConfig, _cancel.Token);

            await SetResultAsync(result);
        }
        
        private Task SetResultAsync(FingerprintAuthenticationResult result)
        {
            if (result.Authenticated)
            {
                performUnlock();
            }
            else
            {
                // The prompt is over and it did not let the user in: the password form is the way on, so the hold ends. The button
                // of the alert below only closes it.
                revealPasswordForm();
                // No alert when the plugin showed no prompt (NotAvailable: no credential; Denied: Face ID refused): the form above
                // is the way in. Each other status, and the switch off: the alert.
                if (LockShellRules.alertAfterPrompt(LockbFlags.NoAlertNoCredential, result.Status.ToString()))
                {
                    _ = displaySpixiAlert(SpixiLocalization._SL("global-lock-invalidpassword-title"), SpixiLocalization._SL("global-lock-invalidpassword-text"), SpixiLocalization._SL("global-dialog-ok"));
                }
            }

            return Task.CompletedTask;
        }

    }
}