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
        // A channel of its own for incoming calls, with high importance: the user can set the alert of calls apart from the one of messages.
        // The names of the channels are English in the system settings: they are not translated yet.
        const string callChannelId = "spixi-incoming-calls";
        const string callChannelName = "Incoming calls";
        const string callChannelDescription = "Spixi incoming call notifications channel.";
        // The brand colour in a notification (the disc behind the small icon, the tint of the app name). It is the blue of the light splash;
        // AndroidManifest.xml has the same value for the rows that the SDK draws. Keep the two equal.
        const int accentColor = unchecked((int)0xFF175595);
        const int pendingIntentId = 0;

        static bool channelInitialized = false;
        static NotificationManager manager;
        public const string TitleKey = "title";
        public const string MessageKey = "message";

        private static bool isInitializing = false;   // the question for the permission is on its way
        private static bool isInitialized = false;    // it is answered: one question in a process

        /* "The SDK is up." Not the same as `isInitialized`, which says that the question for the permission is answered. What needs the SDK only (the
         * handlers, ClearAllNotifications) asks this one: do not make it wait for the answer of the user. */
        private static bool oneSignalReady = false;

        /* Apart from `oneSignalReady`: the handlers are attached BEFORE OneSignal.Initialize, so that no push comes between the two, and the SDK is
         * ready after it. registerEarly runs more than one time in a process: on the thread of the Application, then again on the worker
         * (`push.toWorker("start", …)`), and again after an error or a start with no account. This latch keeps each handler attached ONE time;
         * without it one push would be posted, and one tap would open the activity, more than one time. */
        private static bool handlersAttached = false;

        private static bool clearRemoteNotificationsAfterInit = false;

        /* Every call into the SDK runs on this one thread, in the order of the calls: the SDK makes a call wait for its own start and for one of its two web threads,
         * and on a line that gives no answer that takes minutes. A method below that starts with `push.toWorker(…)` returns at once when another thread calls it, and runs its body on the worker.
         * Not on it, because the Application needs them at once and they do not wait: the log level, the handlers and ConsentRequired (registerEarly).
         * The handlers and the service extension are called BY the SDK; they call nothing of it that waits. */
        private static readonly SPIXI.PushWorker push = new(line => Logging.warn(line));
        private const long SweepFreshMs = 5000;   // the home page asks for the sweep at each of its ticks (2 s)

        /// <summary>
        /// What a push needs in order to be ours: the handlers, the consent gate and the start of the SDK. Called from MainApplication.OnCreate,
        /// which Android runs before each receiver, service and activity of the process (a push that wakes the app may never start an activity), and
        /// again from initialize() for a process where the first call did not finish.
        ///
        /// ⚠ Two things stay in initialize(), which runs when the node starts: the question for the permission, because it puts a dialog of the
        /// system on the screen and must not come from a push in the background; and setTag, which needs the address of an open wallet.
        ///
        /// Never throws: it runs while the app is made. `oneSignalReady` is set only when all of it went well, so a later call tries again.
        ///
        /// The SDK itself starts only when <see cref="startWanted"/> says so: its start contacts OneSignal and Google, and with no account nobody has
        /// accepted the documents.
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

                /* THE CONSENT GATE, SET BEFORE Initialize. MainApplication.OnCreate runs before the first screen, also on a new phone where nobody
                 * has accepted anything yet. With ConsentRequired the start of the SDK sends nothing about this phone until the consent is given (a
                 * plain GET is not held back).
                 * It is set HERE, on the thread of the caller: it does not wait, and in the Application it stands before every receiver, so the
                 * native SDK is under the gate whoever starts it first. The handlers above are attached here for the same reason. */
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
                // Left false on purpose: the next caller tries again.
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

            /* CONSENT. Node.start calls this only with a wallet: so the user has gone through the documents of the first start, and on each later
             * start the account on the phone is the sign that the documents were accepted. The app stores no other sign; if it gets one, use it HERE
             * and nowhere else. It is set at EACH start of the node, above the latch below: the account can be the second one of this process, and
             * the sign-off of the first one took the consent back.
             * The consent follows the switch of the push provider. With the switch off the SDK gets none: its gate (registerEarly) holds back each
             * request that is not a GET, and the app sends its one unsubscribe request itself. The permission of the system is asked for in both
             * cases: the app shows local notifications for the messages that Node.mainLoop fetches, and those need it too. */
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

        /* Does this platform have a push provider? SettingsPage shows the row of the switch only when it has one. */
        public static bool pushProviderSupported() { return true; }

        /* The switch of the push provider was used (SettingsPage has stored the preference before it calls this).
         *   OFF → the consent goes FIRST: from then on the gate of the SDK holds back each request that is not a GET. Then the app sends OneSignal's
         *         opt-out request itself (sendUnsubscribeIfOwed); only the answer of the server marks it done (SNotificationPrefs.pushUnsubDone).
         *         OptOut comes last: it sets the SDK's own state, and its request waits in the queue of the SDK.
         *   ON  → the consent, then initialize() when the permission is not answered yet in this process, then signOn(). When the system does not
         *         permit notifications, the opt-in waits for that permission.
         * Each use counts up `switchUses` and clears the mark, both under `unsubSync`: an answer that comes after a later use is an old one
         * (PushUnsubRules.atAnswer), and each "off" owes a new proof. To take the consent back clears nothing: the id, the token and the queue of the
         * SDK stay. */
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
                /* It asks for the SDK, not for the answer to the permission: to clear the rows is a local call, and it needs no permission. */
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


        /* The tag of a call row. The sweep of message rows (clearNotifications, at each tick of the home page and when a chat is read) cancels only
         * rows without this tag. A missed call is not part of a backlog that the user has just seen, so its row stays until the user opens the row or
         * the chat, or until a later call with that contact: at the answer, at the end of one that the user declined or placed, or at the end of a
         * missed one that may show no row (a muted contact, notifications off). The id is the one of the contact for calls
         * (SNotificationPrefs.notificationIdFor), so "Missed call" takes the place of "Incoming call". */
        public const string CALL_TAG = "spixi.call";

        /// <summary>Cancels the row of ONE chat, for example of a call that is over. clearNotifications would also take the message rows that the
        /// user has not seen.</summary>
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

        /// <summary>Cancels each message row; the tagged call rows stay (CALL_TAG).</summary>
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
                    // Before Android 6 the app cannot read its own rows, so all of them go, a missed call too. The log says so.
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

            // A call goes to its own channel, with the highest priority where there are no channels (before Android 8).
            bool isCall = kind == "call";

            // The small icon is a white shape on the brand colour. No LargeIcon: it is for a picture of the contact, and the white logo cannot be
            // seen on a light background.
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

            /* One row for each chat: the caller gives an id that is made from the ADDRESS of the chat (SNotificationPrefs.notificationIdFor), so
             * Notify renews the row that is there. With more than one unread message the row also says how many. Not for a call: it is one event and
             * no backlog, and the number on the app icon counts messages only. */
            if (!isCall && chatUnread > 1)
            {
                /* The count goes into SubText and does not replace ContentText: the text says what came last ("Payment request", "File received", the
                 * name of the sender). SetNumber is for the number on the app icon only; many launchers do not show it. */
                builder.SetSubText(string.Format(SPIXI.Lang.SpixiLocalization._SL("notification-new-messages") ?? "{0} new messages", chatUnread));
                builder.SetNumber(chatUnread);
            }

            var notification = builder.Build();
            if (isCall)
            {
                manager.Notify(CALL_TAG, messageId, notification);   // with the tag, so that the sweep of message rows leaves it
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

                // "Incoming calls": high importance, sound and vibration. The rows with kind == "call" use it.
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
        /// What to do with ONE push. Decided in one place for the two ways in which the SDK gives a push to the app: the service extension
        /// (SNotificationServiceExtension, for each push, also when the app is closed) and the listener `WillDisplay` (only while the app is in
        /// front). So the mute, the switch for all notifications and the one row for each sender are the same in both. The text, the picture and the
        /// link of a push are never shown: the SDK's own row comes only when ours could not be posted, so that no push is lost.
        /// </summary>
        internal enum PushAction
        {
            /// Nothing is posted — the Ixian fetch handled it, the user muted it, or the account of this phone was deleted.
            Suppress,
            /// Post OUR row, with an id made from the address of the sender; without a readable sender one neutral row.
            PostOurs,
        }

        /* One notification is decided ONE time: the answer is kept by the id that OneSignal gives it, and a second call with the same id gets the
         * same answer, with no second fetch and no second row. At most DECIDED_CAP answers are kept.
         * The memo holds the address beside the action. In the SDK one function drives both ways, the service extension first and then the listener,
         * and a `PreventDefault(true)` of the extension ends that function. So the listener comes second only when our row could not be posted. The
         * address that the memo gives back to the caller is for the case that the SDK ever goes on after a discard. */
        private readonly struct PushDecision
        {
            internal PushDecision(PushAction action, string? fa) { this.action = action; this.fa = fa; }
            internal readonly PushAction action;
            internal readonly string? fa;
        }

        private static readonly System.Collections.Generic.Dictionary<string, PushDecision> decidedPushes = new();
        private static readonly System.Collections.Generic.Queue<string> decidedOrder = new();
        private const int DECIDED_CAP = 64;

        /* The lock of the fetch is in SPIXI.Meta.Node (`pushFetchLock`), beside the other caller of fetchPushMessages: the loop of the node. A lock
         * in this file would not keep the two apart. */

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
                /* logSafe: the notification id comes from outside. */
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
                /* FETCH FIRST, WHEN IT CAN WORK. A push can start a process with no node in it, and while the node starts it cannot take a message
                 * yet: Node.fetchMayBegin() says so. Then our own row is posted below, and the first pass of the node's loop fetches the message. The
                 * row of a 1:1 message has the same id and takes the place of ours; a call and a group have their own, because `fa` names the sender
                 * only.
                 *
                 * ONE FETCH AT A TIME, AND NO WAIT FOR THE LOCK (PUSH_FETCH_TRY_MS = 0). fetchPushMessages changes a static nonce in Ixian-Core, so
                 * two of them must not run together, and two different pushes both come to this line. A busy lock means that another caller fetches
                 * the same mailbox: this push gets its row and nothing is lost.
                 * ⚠ Do not put a wait here. The SDK gives this callback 30 s (EXTERNAL_CALLBACKS_TIMEOUT), and it sets "show" before it calls: when
                 * we are late it posts its own row beside ours. The fetch is HTTP, and one request alone can already take longer than that time.
                 * ⚠ TryEnter with THREE arguments: it sets the flag inside the call. The form with two sets it after the return, and an exception
                 * between the two would hold the lock for the life of the process. */
                if (SPIXI.Meta.Node.fetchMayBegin())
                {
                    bool fetchTaken = false;
                    try
                    {
                        System.Threading.Monitor.TryEnter(SPIXI.Meta.Node.pushFetchLock, SPIXI.Meta.Node.PUSH_FETCH_TRY_MS, ref fetchTaken);
                        if (fetchTaken)
                        {
                            SPIXI.PushFetchProbe.begin();   // the counters of this pass (developer builds), only while this call holds the fetch
                        }
                        if (!fetchTaken)
                        {
                            Logging.warn("[NOTIFDIAG] offline fetch is busy, skipped (" + where + ")");
                        }
                        else
                        {
                            ulong p1Before = SPIXI.P1Perf.enabled ? OfflinePushMessages.receivedOfflineMessages : 0;
                            bool fetched = OfflinePushMessages.fetchPushMessages(true, true);
                            // The messages of this fetch are off the push server already: write them to the disk now.
                            SPIXI.CoreMessageWriter.arrivals.afterPushBatch(SPIXI.CoreMessageWriter.instance);
                            if (SPIXI.P1Perf.enabled)   // developer builds only
                            {
                                // always, also when nothing was fetched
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
                /* Never log the exception itself here: only its type and the text that SPIXI.Utils.logSafe gives. */
                Logging.error("Exception occured in decidePush (" + where + "): "
                    + ex.GetType().Name + ": " + SPIXI.Utils.logSafe(ex.Message));
            }

            return decideFromAddress(fa, where);
        }

        /* The part of the decision that needs only `fa` and no network. ⚠ Keep it the ONE place that asks the mute for a push: a second copy would be
         * mended alone one day. */
        private static PushAction decideFromAddress(string? fa, string where)
        {
            /* The fetch did not handle this push, so a row is about to be posted for it. The switch for all notifications and the mute of the sender
             * are asked here (SNotificationPrefs.shouldDisplayRawPush). `fa` names the SENDER, also in a push for a group message: the group is not
             * known here. */
            if (!SPIXI.Meta.SNotificationPrefs.shouldDisplayRawPush(fa))
            {
                Logging.info("[NOTIFDIAG] raw push suppressed by mute/global master (" + where + ")");
                return PushAction.Suppress;
            }
            return PushAction.PostOurs;   // also with no sender: a push we cannot attribute is not one we may drop
        }

        /* The cleaner for log texts is SPIXI.Utils.logSafe: every platform compiles it. Its comment gives the rule. */

        /// <summary>Posts OUR row for a push. The id is made from the address of the sender, so the second push of the same person takes the place of
        /// the first. Returns false when the row could not be posted: the caller then keeps the SDK's row, so that no push is lost. With no readable
        /// sender the row is neutral: the same words, one row for all of them (id 0), and a tap opens Spixi only.</summary>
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
                /* Never log the exception itself here: only its type and the text that SPIXI.Utils.logSafe gives. */
                Logging.error("postOurPushRow failed, the raw push is kept: " + ex.GetType().Name + ": " + SPIXI.Utils.logSafe(ex.Message));
                return false;
            }
        }

        /// <summary>The listener of the SDK for a push that comes while the app is in front. In the background and for a closed app only
        /// SNotificationServiceExtension is called. Both ask decidePush, which knows a notification by its id: the second call for the same one does
        /// nothing new.</summary>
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
                /* The message comes from a read of data from outside: cleaned before it goes into the log. */
                Logging.warn("handleNotificationReceived: could not read the push: " + SPIXI.Utils.logSafe(ex.Message));
            }

            /* A callback of the SDK must never throw: an exception goes into the SDK's own code. The answer to an error is our own row.
             * PreventDefault stands BELOW this call, so an error here cannot leave a push that is prevented and has no row. */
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
            /* PreventDefault() here is the native form without an argument (AndroidNotificationsManager in the OneSignal SDK for .NET). The event of
             * .NET has no boolean overload, so `e.PreventDefault(true)` of the service extension does not compile here. After this form the SDK waits
             * for a call of display() that never comes. The wait is bounded (EXTERNAL_CALLBACKS_TIMEOUT, 30 s), and the SDK then shows nothing. So a
             * push that we suppress stays away, and one that we posted gets no second row; the price is one waiting task for that time.
             * ⚠ Do not call `e.Notification.display()` to end the wait: it posts the SDK's own row.
             * The SDK looks at PreventDefault only after this handler has returned: so it can stand here, behind the read of the push, on the two
             * paths that mean it. */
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
                /* Without PreventDefault the SDK posts its own row: no push is lost. */
                Logging.error("handleNotificationReceived: could not apply the decision, the raw push is kept: " + ex.GetType().Name);
            }

            /* Our own row was not posted. No PreventDefault: the SDK then shows its own row by itself. Do not call `display()`: it only ends a wait,
             * and there is none. */
        }

        static void handleNotificationOpened(object? sender, OneSignalSDK.DotNet.Core.Notifications.NotificationClickedEventArgs e)
        {
            try
            {
                if (e.Notification.AdditionalData.ContainsKey("fa"))
                {
                    /* The test is for the VALUE: a push can have an empty `fa`. */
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
