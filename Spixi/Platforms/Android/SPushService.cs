using Android.App;
using Android.Content;
using Android.Graphics;
using Android.OS;
using AndroidX.Core.App;
using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using Microsoft.Maui.ApplicationModel;
using OneSignalSDK.DotNet;
using OneSignalSDK.DotNet.Core.Debug;
using System;
using OneSignalNative = Com.OneSignal.Android.OneSignal;

namespace Spixi
{
    public class SPushService
    {
        const string channelId = "f26a515e-a46b-45c5-9f29-57abc841e54e";
        const string channelName = "New Messages";
        const string channelDescription = "Spixi local notifications channel.";
        // AND-15 (#334): separate high-importance channel for incoming calls so the
        // user can tune call alerts independently and calls heads-up over messages.
        // Channel display names stay hardcoded English like the existing channel —
        // [i18n-C#] residual (channels are user-visible in system settings).
        const string callChannelId = "spixi-incoming-calls";
        const string callChannelName = "Incoming calls";
        const string callChannelDescription = "Spixi incoming call notifications channel.";
        // AND-13 (#334): brand accent for notification chrome — the disc behind the small
        // icon in the shade and the app name's tint. Was the logomark fill #3050BD.
        // ★ Session I (Damir 2026-09-02): "the OS notification logo background = the
        // light-mode splash background" — #175595, the ONE blue the L16 splash (csproj
        // MauiSplashScreen Color, values-v31 windowSplashScreenBackground, the
        // splash_screen.xml gradient) already carries. The OneSignal meta-data in
        // AndroidManifest.xml is the SAME value for the SDK-rendered path; a pin holds the
        // two equal and equal to the splash.
        const int accentColor = unchecked((int)0xFF175595);
        const int pendingIntentId = 0;

        static bool channelInitialized = false;
        static NotificationManager manager;
        public const string TitleKey = "title";
        public const string MessageKey = "message";

        private static bool isInitializing = false;   // the question for the permission is on its way
        private static bool isInitialized = false;    // it is answered: one question in a process

        /* ★ #493 (#483) — THE SDK IS READY LONG BEFORE THE PERMISSION ANSWER IS.
         *
         * `isInitialized` means "the permission question came back",
         * which is a DIFFERENT question from "is the OneSignal SDK up". Everything that
         * actually needs the SDK — the WillDisplay gate, ClearAllNotifications — needs only
         * the latter, and gating them on the former is why Damir's 2026-08-22 log carries
         * `Cannot clear notifications, OneSignal is not initialized yet` twice on a normal
         * launch. Two flags, two questions, and they must not be conflated again. */
        private static bool oneSignalReady = false;

        /* ⚠ AUDIT MINOR on #493: a SECOND flag, and it is not redundant. The handlers are
         * attached BEFORE `OneSignal.Initialize` on purpose — a push must never arrive
         * between the two — but `oneSignalReady` is set AFTER it. So if Initialize threw,
         * the retry in `initialize()` would re-enter registerEarly with the handlers
         * already attached and subscribe BOTH a second time: two `PreventDefault` calls
         * and two posts per push, and two `StartActivity` calls on a tap. Attachment is
         * latched separately from readiness. */
        private static bool handlersAttached = false;

        private static bool clearRemoteNotificationsAfterInit = false;

        /* Every call into the SDK runs on this one thread, in the order of the calls: the SDK makes a call wait for its own start and for one of its two web threads,
         * and on a line that gives no answer that takes minutes. A method below that starts with `push.toWorker(…)` returns at once when another thread calls it, and runs its body on the worker.
         * Not on it, because the Application needs them at once and they do not wait: the log level, the handlers and ConsentRequired (registerEarly).
         * The handlers and the service extension are called BY the SDK; they call nothing of it that waits. */
        private static readonly SPIXI.PushWorker push = new(line => Logging.warn(line));
        private const long SweepFreshMs = 5000;   // the home page asks for the sweep about each second

        /// <summary>
        /// ★★ #493 (#483, root-caused in `docs/f5-verdict-2026-08-22b.md` §3) — EVERYTHING A
        /// PUSH NEEDS IN ORDER TO BE OURS, AND NOTHING ELSE.
        ///
        /// Damir, on device: *"if I close the app the notifications keep coming and they are
        /// not grouped, so like legacy"*, and the global master failed the same way. The cause
        /// was never the gate — it was that the gate did not exist yet. `initialize()` used to
        /// run inside `Node.start()`, which the closed-app log dates at **~4 seconds** after
        /// launch (`19:14:23.73 Starting Spixi` → `19:14:27.66 Node started`). A push delivered
        /// to a KILLED app is displayed by OneSignal's NATIVE SDK long before any .NET handler
        /// exists, so the mute, the global master and NOTIF-4's collapsing all belonged to code
        /// that had not run.
        ///
        /// So the registration half moves to `MainApplication.OnCreate`, which Android runs
        /// before ANY component in the process — receiver, service or activity. A push that
        /// wakes a dead process may never start an activity at all, which is exactly why the
        /// Activity was the wrong home.
        ///
        /// ⚠ WHAT THIS SPLIT DELIBERATELY DOES **NOT** MOVE: the permission prompt and
        /// `setTag`. `RequestPermissionAsync` puts an OS dialog on screen and must stay at a
        /// chosen moment, not fire from a background push; `setTag` reads
        /// `getWalletStorage().getPrimaryAddress()` and has no wallet to read this early.
        /// Both stay in `initialize()`, still called from `Node.start()`.
        ///
        /// ⚠ Fenced, and the flag is set only on success: a throw here would run before the
        /// MAUI app is built, and lifecycle ordering is the class that produced #442, #454
        /// and #460. Idempotent, because `initialize()` also calls it as a belt for any path
        /// that reaches the node without the Application hook having run.
        ///
        /// The SDK itself starts only when <see cref="startWanted"/> says so: its start contacts OneSignal and
        /// Google, and with no account nobody has accepted the documents.
        /// </summary>
        public static void registerEarly()
        {
            if (oneSignalReady)
            {
                return;
            }

            try
            {
                OneSignal.Debug.LogLevel = LogLevel.WARN;
                OneSignal.Debug.AlertLevel = LogLevel.NONE;

                if (!handlersAttached)
                {
                    handlersAttached = true;
                    OneSignal.Notifications.Clicked += handleNotificationOpened;
                    OneSignal.Notifications.WillDisplay += handleNotificationReceived;
                    // The same call closes a page that is on the screen.
                    OneSignal.InAppMessages.DidDisplay += (o, a) => push.toWorker("in-app page", () => OneSignal.InAppMessages.Paused = true);
                    OneSignal.Notifications.PermissionChanged += (o, a) => signOn();
                }

                /* ★★ P1 (privacy work order 2026-08-29) — CONSENT GATE, SET BEFORE Initialize.
                 *
                 * THE FLOW THIS CLOSES IS LIVE AND ANDROID-ONLY. MainApplication.OnCreate runs
                 * before ANY Activity, on every process start INCLUDING A FIRST INSTALL — so
                 * until now the SDK was live, with a token, device metadata and an IP address
                 * reaching a US third party, before the user had seen a single screen, let
                 * alone accepted anything. iOS was already correct: its initialize() is called
                 * from Node.start(), which needs a wallet and therefore runs after onboarding.
                 *
                 * ConsentRequired is set HERE, on the caller's thread: it does not wait, and in the Application it stands before every receiver, so the native SDK
                 * is under the gate whoever starts it first. It makes the start transmit nothing until consent is given (a GET passes). The two handlers above
                 * attach here for the same reason. */
                OneSignal.ConsentRequired = true;

                if (!startWanted())
                {
                    Logging.info("push: no account on this phone, the SDK is not started");
                    return;
                }

                /* `Initialize` waits: the .NET part adds its own listeners at the end of it, and each of them waits for the start of the native SDK. A push that
                 * wakes a dead process does not need it: Android gives the push to the SDK's receiver, which starts the native SDK by itself with the app id
                 * that it has stored, and makes our SNotificationServiceExtension from its name in the manifest. */
                if (push.toWorker("start", registerEarly)) return;

                OneSignal.Initialize(SPIXI.Meta.Config.oneSignalAppId);
                OneSignal.InAppMessages.Paused = true;   // no page of the provider on top of Spixi

                oneSignalReady = true;
                Logging.info("[NOTIFDIAG] OneSignal handlers registered in the Application, consent gate ARMED (#493 + P1)");
                if (clearRemoteNotificationsAfterInit)
                {
                    clearRemoteNotificationsAfterInit = false;
                    clearRemoteNotifications(0);
                }
            }
            catch (Exception e)
            {
                // Left FALSE on purpose so the next caller retries. The old latch's whole
                // defect (#489, below) was a flag that survived its own failure.
                oneSignalReady = false;
                Logging.error("registerEarly failed: {0}", e);
                return;
            }
            signOff();   // one that a former process left open goes on; with an account it does nothing
        }

        /// <summary>May the SDK start? An account is loaded or its file is there, or a sign-off is still open. The test in the Application is for the FILE,
        /// because no wallet is loaded there. A file that cannot be seen for a moment costs no push: Android's receiver starts the native SDK by itself,
        /// and the start of the node comes here again with the account loaded.</summary>
        private static bool startWanted() =>
            IxianHandler.wallets.Count > 0 || SPIXI.Meta.SNotificationPrefs.accountFileThere() || (SPIXI.Meta.SNotificationPrefs.accountDeleted && SPIXI.Meta.SNotificationPrefs.pushSignOffOpen);

        public static void initialize()
        {
            if (push.toWorker("consent and permission", initialize)) return;

            // Belt: normally MainApplication.OnCreate has already done this. The first account of this process
            // (created, restored, or opened by a password) gets its start here.
            registerEarly();

            /* ★★ P1 — CONSENT GIVEN. This runs from Node.start(), which needs a wallet, so
             * reaching it means onboarding is behind us: on a first install the user has been
             * through the terms view, and on every later launch the wallet on disk IS the
             * stored acceptance. That is deliberately the SAME condition iOS already uses, so
             * the two platforms now consent at the same moment instead of Android consenting
             * before the user existed.
             * ⚠ The work order says "when the stored acceptance is set". There is NO stored
             * acceptance flag in this app — LaunchPage's `acceptedTerms` is a page-local bool
             * that is never persisted (LaunchPage.xaml.cs:53/217, checked). Rather than invent
             * a second source of truth that could disagree with the wallet, the wallet's
             * existence is used; if a persisted flag is ever added, set it HERE and nowhere
             * else.
             * At EACH start of the node, above the latch below: the account can be the second one of this process, and the sign-off
             * of the first one took the consent back. */
            /* ★★ P2 (#708): CONSENT FOLLOWS THE USER'S CHOICE. With the push provider switched
             * off, consent is WITHHELD — registerEarly armed ConsentRequired before Initialize,
             * so the SDK's gate refuses every request that has a method (its GET requests still
             * pass), and the app sends its one unsubscribe request itself below. The OS
             * notification permission is still requested below: the
             * app raises LOCAL notifications for polled messages (Node.mainLoop →
             * fetchPushMessages with fireLocalNotification on Android) and those need it too. */
            OneSignal.ConsentGiven = SPIXI.Meta.SNotificationPrefs.pushProviderEnabled;
            if (!SPIXI.Meta.SNotificationPrefs.pushProviderEnabled)
            {
                Logging.info("[NOTIFDIAG] push provider OFF by user choice (P2) — consent withheld, SDK transmits nothing");
                sendUnsubscribeIfOwed(false);   // owed until OneSignal's server answers it (SNotificationPrefs.pushUnsubDone)
            }

            if (isInitializing
                || isInitialized)
            {
                return;
            }
            isInitializing = true;

            // a STORED Off while the row is out (PushRowRules): the existing On path opts the device in again; its
            // initialize() call returns at the latch set above, and with the preference On no unsubscribe is owed
            if (SPIXI.PushRowRules.optInAtStart(SPIXI.PushRowFlags.On, SPIXI.Meta.SNotificationPrefs.pushProviderStored)) applyPushProviderPreference();

            askPermission();
        }

        /* Spixi asks "may Spixi send notifications" itself (POST_NOTIFICATIONS, Android 13 and newer; below it the answer is yes with no question). The SDK would
         * ask through a see-through screen of its own, and that one can stay over the app and take the taps. The SDK sees the answer by itself: it looks at the
         * permission each second while the app is in front, and at each return to it.
         * One question in a process. Android shows it until the user has said no two times; an answer that he gave before stays.
         * An error takes the latch back, so the next start of the node asks again; a question that Android ended with no answer comes again in the next process. */
        private static async void askPermission()
        {
            try
            {
                if (await Permissions.CheckStatusAsync<Permissions.PostNotifications>() != PermissionStatus.Granted)
                {
                    // Android answers "no" at once to a question that comes while another one is open (MainActivity asks for the camera at its start), or with no
                    // page: so it waits until our page is in front with nothing over it.
                    while (ActivityStateManager.Default.GetCurrentActivity()?.HasWindowFocus != true) await System.Threading.Tasks.Task.Delay(1000);
                    await MainThread.InvokeOnMainThreadAsync(() => Permissions.RequestAsync<Permissions.PostNotifications>());
                }
                isInitialized = true;
            }
            catch (Exception e)
            {
                Logging.error("the notification permission was not asked: " + e.GetType().Name);
            }
            isInitializing = false;
        }

        /* ★★ P2 (#708) — THE RUNTIME HALF OF THE OPT-OUT. Called by SettingsPage on the
         * ixian:notifPushProvider verb, after the preference is stored.
         *   OFF → consent is withdrawn FIRST: from then on the SDK's gate refuses every non-GET
         *         request (its GET requests still pass). Then the app sends OneSignal's opt-out
         *         request itself (sendUnsubscribeIfOwed; only the server's answer marks it done,
         *         SNotificationPrefs.pushUnsubDone), whatever OptOut does after it: OptOut sets the
         *         SDK's own model to opted out, and its update request waits in the SDK's queue.
         *   ON  → consent given, initialize() when the permission step has not completed in this
         *         process, then signOn(): with the OS notification permission denied the opt-in waits for it.
         * Every use, under `unsubSync`, counts up `switchUses` and clears the marker: an answer that
         * arrives after a later use is stale (PushUnsubRules.atAnswer), and an Off always owes a
         * fresh proof. Withdrawn consent clears nothing: the id, the token and the SDK's queue stay. */
        /* ★ P2 (#708): does this platform have a push provider at all? Decides whether the
         * settings row exists (SettingsPage withholds the cap when false). */
        public static bool pushProviderSupported() { return true; }

        public static void applyPushProviderPreference()
        {
            if (push.toWorker("provider switch", applyPushProviderPreference)) return;

            bool enabled = SPIXI.Meta.SNotificationPrefs.pushProviderEnabled;
            lock (unsubSync) { switchUses++; SPIXI.Meta.SNotificationPrefs.pushUnsubDone = false; }   // a proof belongs to the switch state it was sent in
            try
            {
                if (enabled)
                {
                    OneSignal.ConsentGiven = true;
                    if (!isInitialized)
                    {
                        initialize();
                    }
                    SPIXI.Meta.SNotificationPrefs.pushSignedOff = true;
                    signOn();
                    Logging.info("[NOTIFDIAG] push provider ON (P2) — consent given, subscription opted in");
                }
                else
                {
                    OneSignal.ConsentGiven = false;
                    sendUnsubscribeIfOwed(false);
                    OneSignal.User.PushSubscription.OptOut();
                    Logging.info("[NOTIFDIAG] push provider OFF (P2) — subscription opted out, consent withdrawn");
                }
            }
            catch (Exception e)
            {
                // A failed apply must not take the settings page down; the preference is stored
                // and initialize() re-reads it on the next start.
                Logging.error("applyPushProviderPreference({0}) failed: {1}", enabled, e);
            }
        }

        /* The app's own unsubscribe (PushUnsubRules). Callers: the UI thread (the switch), the node's start thread
         * (initialize), the HTTP continuation, the connectivity handler and the continuation of the deferred Task.Delay (a
         * pool thread). `unsubSync` guards unsubHttp, unsubBusy, unsubLastMs, unsubHooked, unsubDeferred, switchUses (a plain long, read and written only under it) and every write of the
         * marker, so a count-up and the marker it clears cannot interleave with an answer. unsubLastMs starts one gap
         * back, so a first automatic try is never held. unsubDeferred = one held automatic trigger waits for its gap. */
        private static readonly object unsubSync = new object(); private static System.Net.Http.HttpClient? unsubHttp;
        private static bool unsubBusy = false, unsubHooked = false, unsubDeferred = false; private static long unsubLastMs = -SPIXI.PushUnsubRules.GapMs, switchUses = 0;

        /// <summary>Sends OneSignal's opt-out request for this device (ONE PATCH, PushUnsubRules.url / body) when it is
        /// owed and PushUnsubRules.atTrigger allows a try; one call at a time. Only an answer that proves it sets
        /// SNotificationPrefs.pushUnsubDone. While it is owed the connectivity change is hooked, once per process
        /// (auto = true, like the deferred call: held for GapMs after the last try); the switch, the start and the re-ask of an
        /// answer pass auto = false. Never throws;
        /// never touches consent or the SDK's opt-in state. A fixed User-Agent, so the platform's default (with the device
        /// model and the OS build) is not sent; no redirect is followed and no cookie kept, so the body goes only to OneSignal's
        /// host and a proof comes only from its answer. Logs fixed words, the status and an exception's TYPE name only, never the id, the
        /// token, the url, the body or an exception's text: the two [NOTIFDIAG] lines in developer builds only, the error
        /// line always.</summary>
        private static void sendUnsubscribeIfOwed(bool auto)
        {
            if (push.toWorker("unsubscribe", () => sendUnsubscribeIfOwed(auto))) return;   // it reads the id and the token from the SDK
            bool mine = false;   // this call set unsubBusy
            try
            {
                bool ready = oneSignalReady, online = Microsoft.Maui.Networking.Connectivity.Current.NetworkAccess == Microsoft.Maui.Networking.NetworkAccess.Internet;
                string? id = ready ? OneSignal.User.PushSubscription.Id : null, token = ready ? OneSignal.User.PushSubscription.Token : null;
                string? url = SPIXI.PushUnsubRules.url(SPIXI.Meta.Config.oneSignalAppId, id), body = SPIXI.PushUnsubRules.body(token); System.Net.Http.HttpClient http; long uses;
                lock (unsubSync)
                {
                    // the switch state, the marker and the count are read together: a later use marks the answer stale
                    bool enabled = SPIXI.Meta.SNotificationPrefs.pushProviderEnabled, done = SPIXI.Meta.SNotificationPrefs.pushUnsubDone; uses = switchUses;
                    long now = System.Environment.TickCount64;
                    SPIXI.PushUnsubStep go = url == null || body == null ? SPIXI.PushUnsubStep.None : SPIXI.PushUnsubRules.atTrigger(enabled, done, ready, online, unsubBusy, auto, now - unsubLastMs, id, token);
                    if (!enabled && !done && !unsubHooked) { Microsoft.Maui.Networking.Connectivity.Current.ConnectivityChanged += (o, a) => sendUnsubscribeIfOwed(true); unsubHooked = true; }
                    // a held automatic trigger runs once more, one gap later; it cannot loop: a deferred call is held again only
                    // while a try is in flight or ran less than GapMs before it, every try ends within the client's time-out, and a
                    // call that is not held sends or stops
                    if (go == SPIXI.PushUnsubStep.Later && !unsubDeferred) { unsubDeferred = true; System.Threading.Tasks.Task.Delay((int)SPIXI.PushUnsubRules.GapMs).ContinueWith(t => { lock (unsubSync) unsubDeferred = false; sendUnsubscribeIfOwed(true); }); }
#if SPIXI_DEV_COEXIST
                    if (go != SPIXI.PushUnsubStep.Send && !auto && !enabled && !done) Logging.info("[NOTIFDIAG] push unsubscribe owed, not sent");
#endif
                    if (go != SPIXI.PushUnsubStep.Send) return;
                    unsubBusy = mine = true; unsubLastMs = now; http = unsubHttp ??= new System.Net.Http.HttpClient(new System.Net.Http.HttpClientHandler { AllowAutoRedirect = false, UseCookies = false }) { Timeout = TimeSpan.FromSeconds(15) };
                }
                var request = new System.Net.Http.HttpRequestMessage(System.Net.Http.HttpMethod.Patch, url) { Content = new System.Net.Http.StringContent(body!, System.Text.Encoding.UTF8, "application/json") };
                request.Headers.TryAddWithoutValidation("User-Agent", "Spixi");
                http.SendAsync(request).ContinueWith(task =>
                {
                    int status = task.IsCompletedSuccessfully ? (int)task.Result.StatusCode : 0; SPIXI.PushUnsubStep step;
                    lock (unsubSync)
                    {
                        unsubBusy = false;
                        step = SPIXI.PushUnsubRules.atAnswer(status, SPIXI.Meta.SNotificationPrefs.pushProviderEnabled, switchUses != uses);
                        if (step == SPIXI.PushUnsubStep.Done) SPIXI.Meta.SNotificationPrefs.pushUnsubDone = true;
                    }
                    // the exception is read here (observed), so the unobserved-task log never writes its text
                    if (task.IsCompletedSuccessfully) task.Result.Dispose(); else _ = task.Exception; request.Dispose();
                    if (step == SPIXI.PushUnsubStep.Send) sendUnsubscribeIfOwed(false);
#if SPIXI_DEV_COEXIST
                    Logging.info("[NOTIFDIAG] push unsubscribe answer=" + status);
#endif
                });
            }
            catch (Exception e) { if (mine) lock (unsubSync) unsubBusy = false; Logging.error("push unsubscribe failed: " + e.GetType().Name); }
        }

        public static void setTag(string tag)
        {
            if (push.toWorker("tag", () => setTag(tag))) return;
            if (SPIXI.Meta.SNotificationPrefs.pushSignedOff) OneSignal.User.RemoveTag("ixi");   // the SDK sends nothing for a value that it holds already, and the same account can come back
            OneSignal.User.AddTag("ixi", tag);
            signOn();
        }

        /* The account that is here now opts the phone in when it is out (a sign-off at Delete account, or the switch). What counts is the SDK's own state: our mark
         * can be lost when a wipe ends half way.
         * Only with the permission of the system: at an opt-in without it the SDK opens its own see-through screen and asks. So this comes again when the SDK tells
         * that the permission changed.
         * After a sign-off the opt-in is asked for two times, the second one at the call that finds the phone in: the SDK keeps its state first and its request a
         * moment later, so an end of the process between the two would leave a phone that is in here and out at the provider. Then the marks go. */
        private static void signOn()
        {
            if (push.toWorker("sign-on", signOn)) return;
            if (!SPIXI.Meta.SNotificationPrefs.pushProviderEnabled || SPIXI.Meta.SNotificationPrefs.accountDeleted || !OneSignal.Notifications.Permission) return;
            bool isIn = OneSignal.User.PushSubscription.OptedIn;
            if (!isIn || SPIXI.Meta.SNotificationPrefs.pushSignedOff) OneSignal.User.PushSubscription.OptIn();
            if (isIn) SPIXI.Meta.SNotificationPrefs.pushSignedOff = SPIXI.Meta.SNotificationPrefs.pushSignOffOpen = false;
        }

        /* DELETE ACCOUNT (the last step of SettingsPage.wipeEverything) — the phone is signed off at the provider.
         *   The SDK keeps its requests in ONE list on the disk, sends those about one phone in their order (it can fold two into one, the later value wins), and only
         *   while consent is given. So the sign-off is left in that list (no request of our own): what the next account asks for stands behind it, and a late
         *   sign-off can never undo a later sign-on.
         *   Consent stays until the list holds no request of the sign-off any more, and is taken back then. The SDK has no call that says so, so its stored list is
         *   read (PushSignOffRules.waits). With no line, or when the process ends, the sign-off stays open (pushSignOffOpen), and the next start of the app goes on
         *   with it, also with no account (startWanted).
         *   All of it runs on the worker, as initialize() and setTag() do: an account that comes takes the mark accountDeleted away first, so no pass of the sign-off
         *   can run after its sign-on. */
        private static long signOffAt = 0;   // when this process asked last (worker only); 0 = not yet

        public static void forgetAccount()
        {
            SPIXI.Meta.SNotificationPrefs.pushSignedOff = true;
            SPIXI.Meta.SNotificationPrefs.pushSignOffOpen = true;
            SPIXI.Meta.SNotificationPrefs.accountDeleted = true;   // from here no push is shown (SNotificationPrefs.shouldDisplayRawPush)
            try { NotificationManagerCompat.From(Android.App.Application.Context)?.CancelAll(); }   // the missed calls too; on Android the number on the icon counts the rows
            catch (Exception e) { Logging.warn("forgetAccount: the rows stay: " + e.GetType().Name); }
            push.toWorker("sign-off", () => { signOffAt = 0; registerEarly(); signOff(); });
            clearRemoteNotifications(0);   // else the SDK puts its own rows back at the next start
        }

        private static void signOff()
        {
            if (push.toWorker("sign-off", signOff)) return;
            if (!SPIXI.Meta.SNotificationPrefs.accountDeleted || !SPIXI.Meta.SNotificationPrefs.pushSignOffOpen) return;
            long now = System.Environment.TickCount64;
            if (signOffAt != 0)
            {
                if (now - signOffAt < SPIXI.PushSignOffRules.LookMs) return;   // the look of the last pass is still to come
                if (!SPIXI.PushSignOffRules.waits(Android.App.Application.Context.GetSharedPreferences(SPIXI.PushSignOffRules.SdkStore, FileCreationMode.Private)?.GetString(SPIXI.PushSignOffRules.SdkRequests, null)))
                {
                    OneSignal.ConsentGiven = false;
                    SPIXI.Meta.SNotificationPrefs.pushSignOffOpen = false;
                    Logging.info("push sign-off: nothing of it waits any more, consent withdrawn");
                    return;
                }
            }
            signOffAt = now;
            OneSignal.ConsentGiven = true;
            OneSignal.User.RemoveTag("ixi");
            OneSignal.User.PushSubscription.OptOut();
            System.Threading.Tasks.Task.Delay((int)SPIXI.PushSignOffRules.LookMs + 500).ContinueWith(t => signOff());
        }

        public static void clearRemoteNotifications(int unreadCount)
        {
            if (push.toWorker("clear", () => clearRemoteNotifications(unreadCount), SweepFreshMs)) return;
            try
            {
                /* ★ #493: gated on the SDK being up, NOT on the permission answer. Clearing
                 * the shade needs neither a granted permission nor a subscription — it is a
                 * local call on the native SDK. Damir's 2026-08-22 log shows this warning
                 * firing twice on an ordinary launch, purely because `isInitialized` meant
                 * "the permission task came back" and the clear ran before it did. */
                if (oneSignalReady)
                {
                    OneSignalNative.Notifications.ClearAllNotifications();
                }
                else
                {
                    clearRemoteNotificationsAfterInit = true;
                    Logging.warn("Cannot clear notifications, OneSignal is not initialized yet.");
                    return;
                }
            }
            catch (Exception e)
            {
                Logging.error("Exception while clearing all notifications: {0}.", e);
                clearRemoteNotificationsAfterInit = true;
            }
        }


        /// <summary>
        /// ★ 3.14 (Damir on device 2026-08-21): cancel ONE chat's notification.
        /// Added because an incoming-call row is true when it posts and becomes a lie the
        /// moment the call is missed — it sat there reading "Incoming call" indefinitely.
        /// `clearNotifications` cancels EVERYTHING, which would also wipe unread message
        /// rows the user has not seen, so a targeted cancel was needed.
        /// </summary>
        /* ★ D1 (#549, Batch D 2026-08-24) — THE MISSED-CALL ROW WAS BEING SWEPT.
         * Damir: "the remote hang-up removes the incoming-call notification and NO
         * missed-call notification remains." Traced, not guessed: VoIPManager.endVoIPSession
         * DOES re-post the row as "Missed call" (3.14) — and then HomePage.updateScreen
         * (the ~1 s UI tick, HomePage.xaml.cs:3070) calls clearNotifications, which was
         * `manager.CancelAll()`: every row on the shade, every tick, whenever Home is on
         * screen. The missed call lived for at most one tick. SingleChatPage.onResume
         * (:2813) and its loader (:937) run the same sweep when the unread count is 0.
         *
         * The sweep exists for MESSAGE rows (you are looking at the list, the backlog is
         * seen). A missed call is not a backlog item — the tray exists to hold it. So call
         * rows carry a TAG (`CALL_TAG`, the notification's own tag slot), the sweep
         * enumerates the active rows and cancels only the untagged ones, and the two
         * call-specific cancels (answered / the call-back chat opened) use the tag. No id
         * scheme changes: the id is still CRC32 of the address (NOTIF-4), so the missed row
         * still REPLACES the incoming row it grew from. */
        public const string CALL_TAG = "spixi.call";

        public static void cancelNotification(int messageId)
        {
            try
            {
                if (manager != null)
                {
                    manager.Cancel(messageId);
                    manager.Cancel(CALL_TAG, messageId);   // a call id (NotificationPrefs.notificationIdFor(addr, true)) lives under the tag
                }
                else
                {
                    var nm = NotificationManagerCompat.From(Android.App.Application.Context);
                    nm?.Cancel(messageId);
                    nm?.Cancel(CALL_TAG, messageId);
                }
            }
            catch (Exception e)
            {
                Logging.warn("cancelNotification failed: " + e.Message);
            }
        }

        /// <summary>The message-row sweep: every ACTIVE row EXCEPT the tagged call rows (D1, #549).</summary>
        public static void clearNotifications(int unreadCount)
        {
            try
            {
                if (manager == null)
                {
                    manager = (NotificationManager)Android.App.Application.Context.GetSystemService("notification");
                }
                bool swept = false;
                if (manager != null && Build.VERSION.SdkInt >= BuildVersionCodes.M)
                {
                    var active = manager.GetActiveNotifications();
                    if (active != null)
                    {
                        foreach (var sbn in active)
                        {
                            if (sbn == null || sbn.Tag == CALL_TAG)
                            {
                                continue;                  // a missed call stays on the shade
                            }
                            manager.Cancel(sbn.Tag, sbn.Id);
                        }
                        swept = true;
                    }
                }
                if (!swept)
                {
                    // pre-M (no GetActiveNotifications): the old blanket sweep — a missed
                    // call cannot be spared there; logged so an F5 on such a device is explicable
                    Logging.info("clearNotifications: blanket sweep (no active-notification API)");
                    if (manager != null)
                    {
                        manager.CancelAll();
                    }
                    else
                    {
                        NotificationManagerCompat.From(Android.App.Application.Context)?.CancelAll();
                    }
                }
            }
            catch (Exception e)
            {
                Logging.warn("clearNotifications failed: " + e.Message);
            }

            clearRemoteNotifications(unreadCount);
        }

        public static void showLocalNotification(int messageId, string title, string message, string data, bool alert, int unreadCount, string kind = "message", int chatUnread = 0)
        {
            if (!channelInitialized)
            {
                CreateNotificationChannel();
            }

            Intent intent = new Intent(Android.App.Application.Context, typeof(MainActivity));
            intent.SetAction(data);
            intent.PutExtra(TitleKey, title);
            intent.PutExtra(MessageKey, message);
            intent.PutExtra("fa", data);

            PendingIntent pendingIntent = PendingIntent.GetActivity(Android.App.Application.Context, pendingIntentId, intent, PendingIntentFlags.Immutable);

            // AND-15 (#334): calls ride their own high-importance channel + heads-up
            // priority (pre-O fallback). No CallStyle/full-screen intent — logged
            // follow-up (API/permission complexity).
            bool isCall = kind == "call";

            // AND-13 (#334): small icon = fresh 5-density white silhouette from the
            // logomark (ic_stat_spixi; the old statusicon was already a white
            // silhouette but capped at xxhdpi) + the brand accent. The LargeIcon
            // line is DROPPED: the only bitmap available is the same white
            // silhouette — invisible on a light shade; large icons are meant for
            // contact/content imagery, not a copy of the app mark.
            NotificationCompat.Builder builder = new NotificationCompat.Builder(Android.App.Application.Context, isCall ? callChannelId : channelId)
                .SetContentIntent(pendingIntent)
                .SetContentTitle(title)
                .SetContentText(message)
                .SetPriority(isCall ? NotificationCompat.PriorityMax : NotificationCompat.PriorityHigh)
                .SetSmallIcon(Resource.Drawable.ic_stat_spixi)
                .SetColor(accentColor)
                .SetAutoCancel(true);

            if (isCall)
            {
                builder.SetCategory(NotificationCompat.CategoryCall);
            }

            if (alert)
            {
                builder.SetDefaults((int)NotificationDefaults.Sound | (int)NotificationDefaults.Vibrate);
            }
            else
            {
                builder.SetSilent(true);
            }

            if (Android.OS.Build.VERSION.SdkInt >= Android.OS.BuildVersionCodes.O)
            {
                builder.SetGroup(data);
            }

            /* ★ NOTIF-4 (Damir: "five notifications for one chat"). Two halves, and the
             * id half is the one that matters — Node.cs now passes CRC32 of the CHAT
             * ADDRESS rather than of the message id, so `manager.Notify` UPDATES this
             * chat's existing row instead of posting another one beside it. SetGroup(data)
             * has been set since #334 but grouping needs a summary notification to collapse
             * into, and there was never one; replacing the row is the simpler answer and it
             * needs no summary, no group-alert policy and no extra channel.
             *
             * The count half: `chatUnread` is the per-chat unread total, which was already
             * being computed and thrown away. With more than one waiting, the row says how
             * many rather than showing only the newest — the information the four suppressed
             * rows used to carry.
             *
             * ⚠ NOT applied to a CALL. A call is a single live event, not a backlog, and
             * "2 new messages" on an incoming call would be wrong. SetNumber is also skipped
             * for it so the launcher badge keeps counting messages only. */
            if (!isCall && chatUnread > 1)
            {
                /* ⚠ AUDIT MINOR: the count goes in SubText, NOT over ContentText. Replacing
                 * the body destroyed AND-15's per-TYPE line ("Payment request", "File
                 * received") and NOTIF-2's opt-in sender prefix — so Alice texting and then
                 * sending a payment request collapsed to a bare "2 new messages" and the
                 * user lost both facts the notification carried. SubText keeps the newest
                 * event visible and adds the backlog beside it. SetNumber is kept, but it is
                 * badge-only and most launchers ignore it, so it is not load-bearing. */
                builder.SetSubText(string.Format(SPIXI.Lang.SpixiLocalization._SL("notification-new-messages") ?? "{0} new messages", chatUnread));
                builder.SetNumber(chatUnread);
            }

            var notification = builder.Build();
            if (isCall)
            {
                manager.Notify(CALL_TAG, messageId, notification);   // D1 (#549): tagged, so the message sweep spares it
            }
            else
            {
                manager.Notify(messageId, notification);
            }
        }

        static void CreateNotificationChannel()
        {
            manager = (NotificationManager)Android.App.Application.Context.GetSystemService("notification");

            if (Build.VERSION.SdkInt >= BuildVersionCodes.O)
            {
                NotificationChannelGroup group = new("Social", "Social");
                manager.CreateNotificationChannelGroup(group);

                var channelNameJava = new Java.Lang.String(channelName);
                var channel = new NotificationChannel(channelId, channelNameJava, NotificationImportance.High)
                {
                    Description = channelDescription,
                    Group = "Social"
                };
                manager.CreateNotificationChannel(channel);

                // AND-15 (#334): "Incoming calls" channel — High importance (heads-up)
                // with sound + vibration; kind == "call" notifications route here.
                var callChannel = new NotificationChannel(callChannelId, new Java.Lang.String(callChannelName), NotificationImportance.High)
                {
                    Description = callChannelDescription,
                    Group = "Social"
                };
                callChannel.EnableVibration(true);
                manager.CreateNotificationChannel(callChannel);
            }

            channelInitialized = true;
        }

        /// <summary>
        /// ★★ #503 — WHAT TO DO WITH ONE INCOMING PUSH, decided in ONE place.
        ///
        /// #493 hung this decision off `WillDisplay`, which is a FOREGROUND lifecycle
        /// listener: it registers correctly, logs correctly, and never fires for a killed
        /// app. Every gate was green and the lane did nothing. The gate itself was always
        /// right — it just needed an entry point that background delivery actually reaches,
        /// which is the NotificationServiceExtension (SNotificationServiceExtension.cs).
        ///
        /// Both entry points call THIS, so the mute, the global master and the
        /// one-row-per-chat id can never disagree between foreground and background.
        /// The text, the picture and the link of a push are never shown: the SDK's own row comes only
        /// when ours could not be posted, so that no push is lost.
        /// </summary>
        internal enum PushAction
        {
            /// Nothing is posted — the Ixian fetch handled it, the user muted it, or the account of this phone was deleted.
            Suppress,
            /// Post OUR row, keyed on the chat address (#495); without a readable sender one neutral row.
            PostOurs,
        }

        /* ★ #503: ONE notification must be decided ONCE. The foreground listener and the
         * service extension are different SDK surfaces and the bytecode does not settle
         * whether both can fire for a single notification — so rather than depend on being
         * right about that ordering (the #503 lesson itself), the decision is made
         * idempotent by OneSignal's own notification id. A second entry for the same id
         * returns the same answer without re-running the fetch or re-posting.
         * Bounded: notification ids are short-lived and the cap keeps a long-running
         * process from accumulating them. */
        /* THE MEMO CARRIES THE ADDRESS BESIDE THE ACTION (#46 loop MAJOR-7). Read in the SDK's source (`NotificationGenerationProcessor.kt`): ONE call to
         * `processNotificationData` drives BOTH lanes, the service extension first and then the foreground listener, and a `PreventDefault(true)` of the extension
         * ENDS the function. Both actions prevent, so the second lane runs only when our row could not be posted. The fill-in from the memo INTO the caller is
         * INSURANCE: it fails safe if the SDK ever stops ending the call on a discard. */
        private readonly struct PushDecision
        {
            internal PushDecision(PushAction action, string? fa) { this.action = action; this.fa = fa; }
            internal readonly PushAction action;
            internal readonly string? fa;
        }

        private static readonly System.Collections.Generic.Dictionary<string, PushDecision> decidedPushes = new();
        private static readonly System.Collections.Generic.Queue<string> decidedOrder = new();
        private const int DECIDED_CAP = 64;

        /* ★ m10 (#46 loop, ROUND 2): the fetch lock now lives in `SPIXI.Meta.Node`, beside
         * the OTHER caller of `fetchPushMessages`. A lock that only this file could take
         * guarded the push lane against itself and left the pair that actually collides — the
         * node loop tick and a push callback — unserialised. See `Node.pushFetchLock`. */

        internal static PushAction decidePush(string? notificationId, ref string? fa, string where)
        {
            PushDecision seen = default;
            bool hit;
            lock (decidedPushes)
            {
                hit = !string.IsNullOrEmpty(notificationId)
                      && decidedPushes.TryGetValue(notificationId!, out seen);
            }
            if (hit)
            {
                /* ★ item 6 (#46 loop, round 2): the notification id comes off the wire too. */
                Logging.info("[NOTIFDIAG] push " + SPIXI.Utils.logSafe(notificationId) + " already decided (" + seen.action + ") — " + where + " is a repeat");

                if (string.IsNullOrEmpty(fa))
                {
                    fa = seen.fa;
                }
                return seen.action;
            }

            PushAction action = decidePushUncached(fa, where);

            if (!string.IsNullOrEmpty(notificationId))
            {
                lock (decidedPushes)
                {
                    if (decidedPushes.TryGetValue(notificationId!, out PushDecision raced))
                    {
                        if (string.IsNullOrEmpty(fa))
                        {
                            fa = raced.fa;
                        }
                        return raced.action;   // raced; first answer wins
                    }
                    decidedPushes[notificationId!] = new PushDecision(action, fa);
                    decidedOrder.Enqueue(notificationId!);
                    while (decidedOrder.Count > DECIDED_CAP)
                    {
                        decidedPushes.Remove(decidedOrder.Dequeue());
                    }
                }
            }
            return action;
        }

        private static PushAction decidePushUncached(string? fa, string where)
        {
            try
            {
                /* ★ #493 — ASK WHETHER THE FETCH CAN EVEN BE ATTEMPTED BEFORE ATTEMPTING IT.
                 *
                 * On a cold push the process has NO node in it. `fetchPushMessages` needs
                 * three things the node owns — `OfflinePushMessages.init` having supplied the
                 * push URL and the stream processor (`Node.cs:112`), and
                 * `IxianHandler.getWalletStorage().getPrimaryAddress()` — so there it cannot
                 * succeed; it can only throw, or burn an HTTP round-trip inside a push
                 * callback. While the node starts it cannot take a message yet either. So the
                 * question is `Node.fetchMayBegin()`. When the answer is no, our own row is
                 * posted below, and the first pass of the node loop fetches the message. The
                 * row of a 1:1 message has the same id and takes the place of ours; a call and
                 * a group have their own, because `fa` names the sender only. */
                /* ★★ m10 (#46 loop, ROUND 2): SERIALISE THE FETCH, AND WAIT FOR NOTHING.
                 *
                 * `decidePushUncached` runs OUTSIDE the memo lock on purpose, because the fetch
                 * does blocking HTTP. The memo cannot help here: two DIFFERENT notifications
                 * carry two different keys, so both reach this line. `fetchPushMessages`
                 * mutates a static nonce in Ixian-Core with no lock of its own, so two
                 * concurrent fetches desynchronise it. The device log of 2026-08-22 carries
                 * three pushes inside 0.5 s, so the burst is real.
                 *
                 * ⚠⚠ ROUND 1 WAITED 5000 ms HERE, AND THAT WAS THE DEFECT, NOT THE FIX. The
                 * OneSignal SDK gives this callback 30 s — `EXTERNAL_CALLBACKS_TIMEOUT`, read
                 * out of `NotificationGenerationProcessor.kt`. It sets `wantsToDisplay = true`
                 * BEFORE it calls us, so when we overrun the SDK posts its OWN row while we go
                 * on to post ours. Two rows for one push is NOTIF-4 and symptom 3.12, the
                 * defect this batch exists to remove. Behind this line sits
                 * `OfflinePushMessages.fetchPushMessages`, which builds `new HttpClient()` with
                 * NO Timeout — so 100 s each — and blocks on `.Result`, once for `fetch.php`
                 * and once more for `remove.php` per message. Adding five seconds in front of
                 * that spends a budget we cannot afford on a call we do not own.
                 *
                 * ★ SO THE WAIT IS ZERO. `Node.PUSH_FETCH_TRY_MS` is 0: take the lock only when
                 * it is free, otherwise skip. Any bound short enough to be safe is far too
                 * short to outlast an HTTP round trip, so a bound would only pretend to help.
                 * A skipped fetch is not a lost message — the holder is fetching the SAME
                 * mailbox for the SAME wallet, and this lane falls through to the mute gate,
                 * which posts a row. That is the fail-open direction this method already takes
                 * for a push it cannot attribute.
                 *
                 * ⚠ THE HTTP TIMEOUT ITSELF IS STILL OPEN. It lives in
                 * `Ixian-Core/Streaming/OfflinePushMessages.cs:118`, and Ixian-Core is frozen
                 * at 097341a. One `client.Timeout` there would close the last of this.
                 *
                 * ⚠ THREE-ARGUMENT TryEnter. The two-argument form takes the lock inside the
                 * call and assigns the flag after it returns; an asynchronous exception in that
                 * window would hold the lock for the life of the process. */
                if (SPIXI.Meta.Node.fetchMayBegin())
                {
                    bool fetchTaken = false;
                    try
                    {
                        System.Threading.Monitor.TryEnter(SPIXI.Meta.Node.pushFetchLock, SPIXI.Meta.Node.PUSH_FETCH_TRY_MS, ref fetchTaken);
                        if (fetchTaken)
                        {
                            SPIXI.PushFetchProbe.begin();   // ★ S8 (#1229): per-pass rep / reid counters (dev only) — only while WE hold the fetch
                        }
                        if (!fetchTaken)
                        {
                            Logging.warn("[NOTIFDIAG] offline fetch is busy, skipped (" + where + ")");
                        }
                        else
                        {
                            ulong p1Before = SPIXI.P1Perf.enabled ? OfflinePushMessages.receivedOfflineMessages : 0;   // ★ 7b (#1222)
                            bool fetched = OfflinePushMessages.fetchPushMessages(true, true);
                            // ★★ P0 #1155: the fetched messages are already removed from the push server — write them now
                            SPIXI.CoreMessageWriter.arrivals.afterPushBatch(SPIXI.CoreMessageWriter.instance);
                            if (SPIXI.P1Perf.enabled)   // ★ 7b #46 r1 (A-NIT1): the count only in a dev build
                            {
                                // ★ S8 (#1229): ALWAYS (also ran=0 got=0 — force=true never hits the cooldown)
                                SPIXI.PushFetchProbe.line("push", fetched, OfflinePushMessages.receivedOfflineMessages - p1Before);
                            }
                            if (fetched)
                            {
                                return PushAction.Suppress;
                            }
                        }
                    }
                    finally
                    {
                        if (fetchTaken)
                        {
                            System.Threading.Monitor.Exit(SPIXI.Meta.Node.pushFetchLock);
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                /* ★ handover sweep O-24: this `try` wraps the code that handles the push `fa`,
                 * which is the SENDER'S WALLET ADDRESS. `IXICore.Address` formats the offending
                 * string into its own exception message, so the raw exception object must not
                 * reach the log. Log the TYPE and a sanitised message. Same rule as
                 * `postOurPushRow`, which had it and this catch did not. */
                Logging.error("Exception occured in decidePush (" + where + "): "
                    + ex.GetType().Name + ": " + SPIXI.Utils.logSafe(ex.Message));
            }

            return decideFromAddress(fa, where);
        }

        /* THE ADDRESS HALF OF THE DECISION, ON ITS OWN: everything here depends on `fa` and nothing touches the network. ⚠ It must stay the ONE place that asks
         * the mute: two copies of a mute test is how one of them gets fixed and the other does not, which is m12 in this very file family. */
        private static PushAction decideFromAddress(string? fa, string where)
        {
            /* ★ NOTIF-5 (Damir device round 2026-08-21) — THE SECOND DOOR.
             *
             * Reaching this line means the Ixian fetch did not handle the push, so a raw
             * OneSignal notification is about to be posted. That path never consulted a mute,
             * which is why 3.7 (a muted group still notified), 3.4 ("sometimes works,
             * sometimes doesn't") and 3.12 (a second, unformatted notification beside ours)
             * were all the same defect wearing three faces.
             *
             * ⚠ Scope, stated honestly: a GROUP push carries the SENDER'S address in `fa`,
             * not the group's — which is why tapping one opened a 1:1. So this gate covers
             * the global master and 1:1 chats; the group case needs the payload to carry the
             * group address and is BE. See SNotificationPrefs.shouldDisplayRawPush. */
            if (!SPIXI.Meta.SNotificationPrefs.shouldDisplayRawPush(fa))
            {
                Logging.info("[NOTIFDIAG] raw push suppressed by mute/global master (" + where + ")");
                return PushAction.Suppress;
            }
            return PushAction.PostOurs;   // also with no sender: a push we cannot attribute is not one we may drop
        }

        /* ★ handover sweep O-25: THE SANITISER MOVED TO `SPIXI.Utils.logSafe`.
         *
         * It lived here as `internal static`, which put it in the ANDROID compilation slice
         * only. No shared-code site could call it, so the shared sites that log a wire-derived
         * value had no sanitiser available. It is in `Spixi/Utils/Utils.cs` now, which every
         * platform compiles, and O-24/O-26 also made it redact address-shaped tokens. Read the
         * docblock there for the rule and for what the rule does NOT close. */

        /// <summary>★ #495: post OUR row for a push, keyed on the chat address so a second
        /// message from the same sender REPLACES the first instead of stacking beside it.
        /// Returns false when it could not, so the caller can fall back to the raw row —
        /// a push must never be lost to our own formatting.
        /// With no readable sender the row is neutral: the same words, one row for all of them (id 0), and a tap opens Spixi only.</summary>
        internal static bool postOurPushRow(string? fa)
        {
            try
            {
                Address? sender = SPIXI.Meta.SNotificationPrefs.pushSender(fa);
                int notifId = SPIXI.Meta.SNotificationPrefs.notificationIdFor(sender, false);
                string notifText = SPIXI.Lang.SpixiLocalization._SL("notification-new-message") ?? "New Message";

                // chatUnread 0: with no node there is no unread count to state, and
                // showLocalNotification only adds the "N new messages" sub-text above 1.
                showLocalNotification(notifId, "Spixi", notifText, sender == null ? "" : fa!, true, 0, "message", 0);
                Logging.info("[NOTIFDIAG] push posted as a Spixi row, id keyed on the sender (#495)");
                return true;
            }
            catch (Exception ex)
            {
                /* ★ m8 (#46 loop, 2026-08-22): DO NOT LOG THE EXCEPTION OBJECT HERE.
                 *
                 * `fa` comes off the wire, and `IXICore.Address` formats the offending string
                 * INTO its exception message. Log the exception TYPE and a sanitised message.
                 * See `SPIXI.Utils.logSafe`. */
                Logging.error("postOurPushRow failed, the raw push is kept: " + ex.GetType().Name + ": " + SPIXI.Utils.logSafe(ex.Message));
                return false;
            }
        }

        /// <summary>The FOREGROUND lane. #503: this is a lifecycle listener and only fires
        /// while the app is alive — background and killed-app delivery goes through
        /// SNotificationServiceExtension. Both call decidePush, which is keyed on the
        /// notification id, so if the two ever fire for the SAME notification the second one
        /// is a no-op instead of a second fetch and a second row.</summary>
        static void handleNotificationReceived(object? sender, OneSignalSDK.DotNet.Core.Notifications.NotificationWillDisplayEventArgs e)
        {
            string? notificationId = null;
            string? fa = null;
            try
            {
                try { notificationId = e.Notification.NotificationId; }
                catch (Exception) { /* id is only used to de-duplicate — never fatal */ }
                var extra = e.Notification.AdditionalData;
                if (extra != null && extra.ContainsKey("fa"))
                {
                    fa = Convert.ToString(extra["fa"]);
                }
            }
            catch (Exception ex)
            {
                /* ★ item 6 (#46 loop, round 2): this message comes out of a read of wire data.
                 * Same shape as m8, lower value, closed the same way. */
                Logging.warn("handleNotificationReceived: could not read the push: " + SPIXI.Utils.logSafe(ex.Message));
            }

            /* ★ m9 (#46 loop, 2026-08-22): the extension guards this call and this lane did
             * not. An exception that escapes here throws into the SDK's own event dispatch. A
             * push callback must never throw — the extension's docblock states that rule and
             * this lane must follow it too. Our own row is the fail-open answer. ⚠ Round 2 also moved `PreventDefault()` BELOW this call, so
             * a throw here no longer leaves the push prevented AND never displayed. */
            PushAction action;
            try
            {
                action = decidePush(notificationId, ref fa, "foreground");
            }
            catch (Exception ex)
            {
                Logging.error("handleNotificationReceived: decidePush failed, the push is shown: " + ex.GetType().Name);
                action = PushAction.PostOurs;
            }
            /* ⚠⚠ MAJOR-6 (#46 loop, ROUND 2) — READ AT SOURCE, AND THE ANSWER IS THAT THIS
             * LINE CANNOT BE FIXED. IT CAN ONLY BE MOVED AND EXPLAINED.
             *
             * Round 1 left this open because `nuget.org` answers 403. It still does. But the
             * OneSignal SDKs are open source and `raw.githubusercontent.com` answers, so both
             * missing facts were read out of the shipping source at the pinned version:
             *
             *   1. `OneSignalSDK.DotNet` 6.2.3 →
             *      `OneSignalSDK.DotNet.Android/AndroidNotificationsManager.cs` →
             *      `AndroidNotificationWillDisplayEventArgs.PreventDefault()` calls
             *      `_willDisplayEvent.PreventDefault()`. It IS the native no-argument form.
             *   2. `OneSignalSDK.DotNet.Core/Notifications/NotificationWillDisplayEventArgs.cs`
             *      at tag 6.2.3 declares exactly `public abstract void PreventDefault();`.
             *      THERE IS NO BOOLEAN OVERLOAD ON THE MANAGED SURFACE. `e.PreventDefault(true)`
             *      would not compile. The extension gets the boolean because it implements the
             *      NATIVE `INotificationServiceExtension` and holds the native event object.
             *
             * ★ SO WHAT ACTUALLY HAPPENS, from `NotificationGenerationProcessor.kt`. The
             * foreground callback runs inside `withTimeout(EXTERNAL_CALLBACKS_TIMEOUT)`, and
             * `EXTERNAL_CALLBACKS_TIMEOUT` is 30_000L. On return the SDK sees `isPreventDefault`
             * and `discard == false`, sets `wantsToDisplay = false`, and waits on the display
             * waiter. THE PARK IS BOUNDED AT 30 s, not unbounded. When it expires the
             * assignment never happens, so `wantsToDisplay` STAYS false and the SDK does NOT
             * display. A suppressed push therefore stays correctly suppressed, and a push we
             * posted ourselves does not get a second row beside ours. The cost is one parked
             * coroutine on an IO dispatcher for the remainder of the 30 s, per prevented push.
             * That is the honest size of MAJOR-6: a bounded, correct, wasteful park.
             *
             * ⚠ TWO RETURNS BELOW PREVENT AND NEVER WAKE — `Suppress`, and `PostOurs` after a
             * successful post. Round 1's comment named only the first. There is no way to wake
             * the waiter without displaying: `e.Notification.display()` wakes it with TRUE and
             * posts the SDK's raw row, and calling `PreventDefault()` a second time does
             * nothing, because the native code wakes only when `discard` is true. The only real
             * fix is a boolean overload on `NotificationWillDisplayEventArgs`, which is
             * upstream work in `OneSignal-DotNet-SDK`.
             *
             * ★ WHAT ROUND 2 DID CHANGE: the call MOVED. It ran unconditionally at the top of
             * the read block, BEFORE `NotificationId` and `AdditionalData` were touched, so a
             * throw while reading the payload left the push prevented and never displayed — the
             * push vanished. It now runs only on the two paths that mean it.
             *
             * ⚠ VERIFIED SAFE TO MOVE. `CallbackProducer.fire` invokes the handler
             * synchronously and the SDK reads `isPreventDefault` only AFTER
             * `externalNotificationWillShowInForeground` returns. Calling it at the end of the
             * handler is therefore identical to calling it at the start. */
            try
            {
                if (action == PushAction.Suppress)
                {
                    e.PreventDefault();
                    return;
                }
                if (postOurPushRow(fa))
                {
                    e.PreventDefault();
                    return;
                }
            }
            catch (Exception ex)
            {
                /* m9: a push callback must never throw. Falling through leaves the push
                 * un-prevented, so the SDK posts its own row — the fail-open direction. */
                Logging.error("handleNotificationReceived: could not apply the decision, the raw push is kept: " + ex.GetType().Name);
            }

            /* Our own row did not post. Return WITHOUT PreventDefault. The SDK left
             * `wantsToDisplay` true before it called us, so doing nothing IS the raw row. `display()` is not
             * called and must not be: it only wakes a waiter, and nothing is waiting. */
        }

        static void handleNotificationOpened(object? sender, OneSignalSDK.DotNet.Core.Notifications.NotificationClickedEventArgs e)
        {
            try
            {
                if (e.Notification.AdditionalData.ContainsKey("fa"))
                {
                    /* ★ m11 (#46 loop, 2026-08-22): this tested the LITERAL "fa", not the value,
                     * so the guard was always true and never read the address. It was benign
                     * only because `MainActivity.handleNotificationIntent` checks again. A
                     * guard that reads as if it works is how the next change fails silently.
                     * iOS already has the correct form. */
                    string? fa = Convert.ToString(e.Notification.AdditionalData["fa"]);
                    if (!string.IsNullOrEmpty(fa))
                    {
                        Intent intent = new Intent(Android.App.Application.Context, typeof(MainActivity));
                        intent.PutExtra("fa", fa);
                        intent.SetFlags(ActivityFlags.NewTask | ActivityFlags.ClearTop | ActivityFlags.SingleTop);
                        Android.App.Application.Context.StartActivity(intent);
                    }
                }
            }
            catch (Exception ex)
            {
                Logging.error("Exception occured in handleNotificationOpened: {0}", ex);
            }
        }
    }
}
