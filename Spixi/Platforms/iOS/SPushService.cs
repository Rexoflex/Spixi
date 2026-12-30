using Foundation;
using IXICore.Meta;
using IXICore.Streaming;
using Microsoft.Maui.ApplicationModel;
using OneSignalSDK.DotNet;
using OneSignalSDK.DotNet.Core.Debug;
using SPIXI;
using System;
using System.Threading.Tasks;
using UIKit;
using UserNotifications;
using OneSignalNative = Com.OneSignal.iOS.OneSignal;

namespace Spixi
{
    public class SPushService
    {
        private static bool isInitializing = false;
        private static bool isInitialized = false;

        private static bool clearNotificationsAfterInit = false;
        /* iOS-27 (device crash on receiving a contact request) — ROOT CAUSE + FIX, 2026-07-29.
         *
         * The custom UNUserNotificationCenterDelegate that used to live here is DELETED.
         * It was the whole crash family (iOS-5/7/9 on sim, iOS-27 on device):
         *
         *  · OneSignal swizzles the notification delegate by class_addMethod-ing
         *    "onesignal"-prefixed selectors and exchanging implementations.
         *    class_addMethod FAILS when the class ALREADY defines the selector — which is
         *    exactly what this class did — so OneSignal's forwarder landed on selectors the
         *    managed runtime had no marshalling info for, and the process aborted at selector
         *    lookup BEFORE any managed body ran (which is why the #280 try/catch could never
         *    log it).
         *  · #281 tried to fix that by hand-exporting the prefixed selectors. That could not
         *    work: a hand-written [Export] carrying an Action<UNNotificationPresentationOptions>
         *    block parameter has no [BlockProxy], so the registrar cannot build the block
         *    trampoline. The device build says so out loud —
         *      MT4174: Unable to locate the block to delegate conversion method for
         *              OneSignalWillPresentNotification(...)'s parameter #3
         *    Debug's dynamic registrar downgrades it to a warning; the static registrar
         *    (Release/device) makes it fatal. It only ever "passed" on the simulator.
         *
         * The fix is to stop owning the delegate at all. Every piece of logic that lived here
         * already has a home in OneSignal's own managed events, which are wired in initialize()
         * below and involve no hand-written selectors:
         *   · the "fa" deep link  → handleNotificationOpened (Notifications.Clicked)
         *   · foreground display  → handleNotificationReceived (Notifications.WillDisplay),
         *                           which now also honours the "alert" flag this class read.
         *
         * Leaving OneSignal to install its own delegate means class_addMethod succeeds, so this
         * ALSO closes B1 (delegate starvation — our selectors were the thing starving it) and
         * B2 (double tap-handling: DidReceiveNotificationResponse and the Clicked handler were
         * two live owners of the same tap, with divergent navigation).
         */

        public static void initialize()
        {
            if (isInitializing
                || isInitialized)
            {
                return;
            }

            /* ★★ P2 (#708): SKIP THE SDK ENTIRELY when the user has switched the push provider
             * off. Nothing below runs — no Initialize, no token, no permission prompt from
             * OneSignal. On iOS this means no remote wake-up at all (UIBackgroundModes
             * remote-notification IS the wake-up), which the settings row says in words.
             * Not latched: initialize() is re-callable, so switching the provider back on
             * (applyPushProviderPreference) initialises normally. */
            if (!SPIXI.Meta.SNotificationPrefs.pushProviderEnabled)
            {
                Logging.info("[NOTIFDIAG] push provider OFF by user choice (P2) — OneSignal not initialised");
                return;
            }

            isInitializing = true;
            OneSignal.Debug.LogLevel = LogLevel.WARN;
            OneSignal.Debug.AlertLevel = LogLevel.NONE;

            // iOS-27: deliberately NOT setting UNUserNotificationCenter.Current.Delegate —
            // owning it is what broke OneSignal's swizzle (see the note above).

            OneSignal.Notifications.Clicked += handleNotificationOpened;
            OneSignal.Notifications.WillDisplay += handleNotificationReceived;
            // The same call closes a page that is about to show.
            OneSignal.InAppMessages.WillDisplay += (o, a) => OneSignal.InAppMessages.Paused = true;

            OneSignal.Initialize(SPIXI.Meta.Config.oneSignalAppId);
            OneSignal.InAppMessages.Paused = true;   // no page of the provider on top of Spixi

            /* * APNS-1 (2026-08-21) - LOG ONLY. Ships with the entitlement, fixes nothing.
             *
             * iOS push has never registered on a device build: the app carried NO
             * entitlements file, so it never asked iOS for an APNs token and OneSignal had
             * no subscription to address. With aps-environment now present, ONE open
             * question remains and only the device can answer it.
             *
             * The bundle id was renamed in 10e621f7 (2024-07-12):
             *     io.ixian.spixi  ->  com.ixilabs.spixi
             * Legacy Spixi (the OLD id) still receives push, which proves the OneSignal
             * account and its APNs credential are healthy - for that id. On APNs the bundle
             * id IS the apns-topic, so if the dashboard's iOS platform still names the old
             * one, every push aimed at THIS build is rejected however correctly it is signed.
             *
             * * A SUBSCRIPTION ID + A TOKEN + NO ARRIVING PUSH IS THAT ANSWER, and it is a
             * dashboard fix (BE dev), not a code fix. A token that never appears at all is a
             * different fault and points back here. Read-only: subscribes and logs. */
            try
            {
                logPushSubscription("post-init");
                OneSignal.User.PushSubscription.Changed += (s, e) => logPushSubscription("changed");
            }
            catch (Exception ex)
            {
                Logging.warn("[APNSDIAG] probe could not attach: " + ex.Message);
            }

            /* ★ #494 (#489) — THE LATCH THAT SWALLOWED ITS OWN RETRY. Mirrored from Android,
             * byte-for-byte in intent, so the two platforms cannot drift.
             *
             * `isInitializing` was set above and NEVER reset, while `isInitialized` is set
             * only on the success path. One fault or cancellation therefore disabled push
             * initialization for the entire process: every later call returned at the guard.
             * On iOS this is the more likely of the two to bite, because the permission
             * dialog has a "Don't Allow" button and the whole path has never once run on a
             * device (#486 — the app carried no entitlement until yesterday).
             *
             * ⚠ Reset FIRST in the continuation, before any branch returns — the faulted and
             * cancelled branches both return early and were the exact paths that stuck. */
            try
            {
                OneSignal.Notifications.RequestPermissionAsync(true).ContinueWith(task =>
                {
                    isInitializing = false;

                    if (task.IsFaulted)
                    {
                        Logging.error("RequestPermissionAsync failed: {0}", task.Exception?.Flatten().InnerException?.Message);
                        return Task.CompletedTask;
                    }
                    else if (task.IsCanceled)
                    {
                        Logging.warn("RequestPermissionAsync was canceled.");
                        return Task.CompletedTask;
                    }
                    else
                    {
                        Logging.info("RequestPermissionAsync succeeded.");
                    }

                    isInitialized = true;
                    // a STORED Off while the row is out (PushRowRules): the existing On path opts the SDK in again (isInitialized
                    // is set, so it calls OptIn, never initialize()), on the main thread like its Settings caller
                    if (SPIXI.PushRowRules.optInAtStart(SPIXI.PushRowFlags.On, SPIXI.Meta.SNotificationPrefs.pushProviderStored)) MainThread.BeginInvokeOnMainThread(applyPushProviderPreference);

                    if (clearNotificationsAfterInit)
                    {
                        clearNotificationsAfterInit = false;
                        clearNotifications(FriendList.getUnreadMessageCount());
                    }
                    return Task.CompletedTask;
                });
            }
            catch (Exception e)
            {
                // Same synchronous guard as Android: RequestPermissionAsync can throw before
                // it ever hands back a task, and that path stuck the latch too.
                isInitializing = false;
                Logging.error("RequestPermissionAsync threw: {0}", e);
            }
        }

        /* * APNS-1 probe. LOG ONLY - see initialize(). Never throws into a caller.
         *
         * ★ handover sweep O-21: THE SUBSCRIPTION ID IS NOT PRINTED IN FULL.
         *
         * The APNs token on the same line was already reduced to a character count; the
         * subscription id was not. That id is a persistent push identifier: it correlates one
         * device across every log file it appears in, and with the app's OneSignal key it also
         * TARGETS that device. `ixian.log` is shareable from DevPage, so it leaves the device.
         *
         * A SHORT PREFIX WAS CONSIDERED AND REFUSED. A prefix would let a maintainer match a
         * log against a OneSignal dashboard row, but eight characters of this id are still a
         * stable per-device correlator in a file that leaves the device, and the probe does not
         * need one: its question is "did APNs registration happen", which presence answers. So
         * the id is printed the way the token beside it is printed, and the dashboard lookup is
         * done on the device instead of out of a shared log.
         *
         * ⚠ The length is constant for a OneSignal id, so this line effectively reports
         * PRESENCE. That is the honest description of what it now tells you. */
        private static void logPushSubscription(string when)
        {
            try
            {
                var sub = OneSignal.User.PushSubscription;
                string tok = sub.Token;
                Logging.info("[APNSDIAG] " + when
                    + " bundle=" + NSBundle.MainBundle.BundleIdentifier
                    + " subId=" + (string.IsNullOrEmpty(sub.Id) ? "(none)" : sub.Id.Length + " chars")
                    + " token=" + (string.IsNullOrEmpty(tok)
                        ? "(NONE - not registered with APNs)"
                        : tok.Length + " chars")
                    + " optedIn=" + sub.OptedIn);
            }
            catch (Exception ex)
            {
                Logging.warn("[APNSDIAG] " + when + " read failed: " + ex.Message);
            }
        }

        /* ★★ P2 (#708) — THE RUNTIME HALF OF THE OPT-OUT (see the Android twin for the
         * full note). iOS has no consent gate (Initialize already runs post-onboarding), so
         * OFF is an OptOut on a live SDK, and ON is an OptIn — or a fresh initialize() when
         * this session never initialised the SDK. ⚠ Not compile-verified (no NuGet egress). */
        /* ★ P2 (#708): does this platform have a push provider at all? Decides whether the
         * settings row exists (SettingsPage withholds the cap when false). */
        public static bool pushProviderSupported() { return true; }

        public static void applyPushProviderPreference()
        {
            bool enabled = SPIXI.Meta.SNotificationPrefs.pushProviderEnabled;
            try
            {
                if (enabled)
                {
                    if (!isInitialized)
                    {
                        initialize();
                    }
                    else
                    {
                        OneSignal.User.PushSubscription.OptIn();
                    }
                    Logging.info("[NOTIFDIAG] push provider ON (P2)");
                }
                else if (isInitialized)
                {
                    OneSignal.User.PushSubscription.OptOut();
                    Logging.info("[NOTIFDIAG] push provider OFF (P2) — subscription opted out");
                }
            }
            catch (Exception e)
            {
                Logging.error("applyPushProviderPreference({0}) failed: {1}", enabled, e);
            }
        }

        public static void setTag(string tag)
        {
            OneSignal.User.AddTag("ixi", tag);
        }

        /// <summary>Delete account: from here no push is shown (the mark; the extension reads its copy in the shared group), and the rows and the number on
        /// the icon go. The phone is NOT signed off at the provider here: this SDK sends its requests side by side and repeats one that failed, so a late
        /// sign-off could come after the sign-on of the next account and cost it its pushes. The next account writes its own tag over the old one.</summary>
        public static void forgetAccount()
        {
            SPIXI.Meta.SNotificationPrefs.accountDeleted = true;
            MainThread.BeginInvokeOnMainThread(() =>
            {
                try
                {
                    UNUserNotificationCenter.Current.RemoveAllPendingNotificationRequests();
                    UNUserNotificationCenter.Current.RemoveAllDeliveredNotifications();
                    setBadge(0);
                }
                catch (Exception e)
                {
                    Logging.warn("forgetAccount: the rows stay: " + e.GetType().Name);
                }
            });
        }

        /// The number on the icon. Main thread.
        private static void setBadge(int count)
        {
            if (UIDevice.CurrentDevice.CheckSystemVersion(16, 0))
            {
                // For iOS 16+, use UNUserNotificationCenter
                UNUserNotificationCenter.Current.SetBadgeCount(count, (err) =>
                {
                    if (err != null)
                    {
                        Logging.warn("Set badge count failed");
                        Logging.warn(err.ToString());
                    }
                });
            }
            else
            {
                // For older versions, use UIApplication
                UIApplication.SharedApplication.ApplicationIconBadgeNumber = count;
            }
        }

        /* ★ #490 → Session AD: this method has been a bare `return;` on iOS since the
         * fork, with thirty unreachable lines below it (the SDK `ClearAll()` + a badge-count
         * write). The dead body is DELETED; the early return STAYS, and it stays for a reason
         * that was found after #490 asked for one: OneSignal's iOS `Notifications.ClearAll()`
         * is `removeAllDeliveredNotifications` for the WHOLE app (opus-review-batch-bcd-r1-cs
         * MAJOR-4), so re-enabling it would wipe the app's own message and call rows — the
         * Android twin only touches SDK rows, which is why it is live there. What is LOST on
         * iOS is the app-icon badge count; that is a separate `SetBadgeCount` call with no
         * clear, and it is an iOS walk row (an iOS build is needed to see it), not a blind
         * re-enable here. The `unreadCount` argument is kept for the shared call site. */
        public static void clearRemoteNotifications(int unreadCount)
        {
            // intentionally empty on iOS — see the docblock
        }


        // ★ 3.14: signature parity — see the Android implementation. Not wired on this
        // platform (no per-id local notification surface here), but present so the shared
        // call site compiles and behaves identically everywhere.
        /* ★ D1 (#549): the iOS twin of the Android tag — a call row's request identifier
         * is "call-<id>", so the message sweep below can spare it and this cancel can
         * reach it. Local rows only; the OneSignal push rows keep their own ids. */
        public const string CALL_PREFIX = "call-";
        public static void cancelNotification(int messageId)
        {
            try
            {
                UNUserNotificationCenter.Current.RemoveDeliveredNotifications(new string[] { messageId.ToString(), CALL_PREFIX + messageId.ToString() });
                UNUserNotificationCenter.Current.RemovePendingNotificationRequests(new string[] { messageId.ToString(), CALL_PREFIX + messageId.ToString() });
            }
            catch (Exception e)
            {
                Logging.warn("cancelNotification failed: " + e.Message);
            }
        }

        /// <summary>The home page calls this at each 2 s tick: only the rows of the chats that were read go (SNotificationPrefs.rowGoes), and
        /// `unreadCount` is the number on the icon.</summary>
        public static void clearNotifications(int unreadCount)
        {
            if (!isInitialized)
            {
                clearNotificationsAfterInit = true;
                Logging.warn("Cannot clear notifications, OneSignal is not initialized yet.");
                return;
            }

            MainThread.BeginInvokeOnMainThread(() =>
            {
                try
                {
                    /* Row by row, never a call that clears all of them: the SDK's ClearAll() is the system's
                     * RemoveAllDeliveredNotifications and would take the rows of unread chats and of missed calls too. The
                     * rows of the push provider are in the same list: their data is nested (custom, a, fa), and it says who
                     * wrote, not in which chat. */
                    UNUserNotificationCenter.Current.GetDeliveredNotifications((delivered) =>
                    {
                        try
                        {
                            var ids = new System.Collections.Generic.List<string>();
                            foreach (var n in delivered ?? Array.Empty<UNNotification>())
                            {
                                string id = n?.Request?.Identifier ?? "";
                                NSDictionary? info = n?.Request?.Content?.UserInfo, pushed = info?["custom"] as NSDictionary;
                                string? from = ((pushed?["a"] as NSDictionary)?["fa"] ?? info?["fa"])?.ToString();
                                if (id.Length > 0 && SPIXI.Meta.SNotificationPrefs.rowGoes(id.StartsWith(CALL_PREFIX, StringComparison.Ordinal), from, pushed == null ? null : (DateTime)n!.Date)) ids.Add(id);
                            }
                            if (ids.Count > 0)
                            {
                                UNUserNotificationCenter.Current.RemoveDeliveredNotifications(ids.ToArray());
                            }
                        }
                        catch (Exception ex)
                        {
                            Logging.warn("clearNotifications sweep failed: " + ex.Message);
                        }
                    });
                }
                catch (Exception e)
                {
                    Logging.error("Exception while clearing all notifications: {0}.", e);
                }
                setBadge(unreadCount);
            });
        }

        // #334 AND-15: optional kind hint ("message" | "call") — copy-only on this
        // platform (the localized per-type text arrives via the message arg; no
        // per-kind presentation work here by scope).
        public static void showLocalNotification(int messageId, string title, string message, string data, bool alert, int unreadCount, string kind = "message", int chatUnread = 0)
        {
            MainThread.BeginInvokeOnMainThread(() =>
            {
                /* ⚠ AUDIT MINOR: NOTIF-4's replace-instead-of-stack applies here too — the
                 * identifier is now stable per chat — but iOS rendered no count, so where
                 * the user used to see five rows they would see ONE with no sign that a
                 * backlog existed. Android puts the count in SubText; iOS has no equivalent
                 * slot on a plain notification, so it rides the Subtitle. Same information,
                 * and the Body keeps AND-15's per-type line and the opt-in sender prefix. */
                var content = new UNMutableNotificationContent
                {
                    Title = title,
                    Body = message,
                    Badge = unreadCount,
                    ThreadIdentifier = data
                };

                if (kind != "call" && chatUnread > 1)
                {
                    content.Subtitle = string.Format(SPIXI.Lang.SpixiLocalization._SL("notification-new-messages") ?? "{0} new messages", chatUnread);
                }

                if (alert)
                {
                    content.Sound = UNNotificationSound.Default;
                }

                content.UserInfo = new NSMutableDictionary
                {
                    { (NSString) "fa", (NSString) data },
                    { (NSString) "alert", (NSString) alert.ToString() }
                };

                var trigger = UNTimeIntervalNotificationTrigger.CreateTrigger(0.25, false);
                string identifier = (kind == "call" ? CALL_PREFIX : "") + messageId.ToString();   // D1 (#549): call rows are spared by the sweep
                var request = UNNotificationRequest.FromIdentifier(identifier, content, trigger);

                UNUserNotificationCenter.Current.AddNotificationRequest(request, (err) =>
                {
                    if (err != null)
                    {
                        Logging.warn("Local notification add request failed");
                        Logging.warn(err.ToString());
                    }
                });

                setBadge(unreadCount);
            });
        }

        static void handleNotificationReceived(object? sender, OneSignalSDK.DotNet.Core.Notifications.NotificationWillDisplayEventArgs e)
        {
            try
            {
                e.PreventDefault();

                if (SPIXI.Meta.Node.fetchMayBegin())   // no: the banner below; the first pass of the node loop fetches the message
                {
                    SPIXI.PushFetchProbe.begin();   // ★ S8 (#1229): per-pass rep / reid counters (dev only)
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
                        return;
                    }
                }

                // iOS-27: the foreground-presentation decision the deleted
                // WillPresentNotification override used to make. Payload "alert" false (or
                // absent) = deliver silently; true = let it surface. Same semantics, minus the
                // hand-exported selector that was aborting the process.
                var additional = e.Notification.AdditionalData;
                if (additional != null && additional.ContainsKey("alert"))
                {
                    var alertValue = additional["alert"];
                    if (alertValue != null
                        && bool.TryParse(Convert.ToString(alertValue), out bool showAlert)
                        && !showAlert)
                    {
                        return;   // silent: no banner/sound in the foreground
                    }
                }
            }
            catch (Exception ex)
            {
                Logging.error("Exception occured in handleNotificationReceived: {0}", ex);
            }

            /* ★ NOTIF-5 — the same second door as Android. Reaching this line means the
             * Ixian fetch did not handle the push, so the RAW OneSignal notification is about
             * to post with no mute applied. ⚠ Scope: the global master and 1:1 chats; a GROUP
             * push carries the SENDER'S address in `fa`, so the group's own mute cannot be
             * resolved here (BE — the payload needs the group address).
             * ⚠ iOS has not been on a device for eight batches; this mirrors the Android
             * change exactly so the two cannot drift, and it fails OPEN. */
            string? faPush = null;
            try
            {
                var extra = e.Notification.AdditionalData;
                if (extra != null && extra.ContainsKey("fa"))
                {
                    faPush = Convert.ToString(extra["fa"]);
                }
            }
            catch (Exception ex)
            {
                Logging.warn("handleNotificationReceived: could not read 'fa': " + ex.Message);
            }

            if (!SPIXI.Meta.SNotificationPrefs.shouldDisplayRawPush(faPush))
            {
                Logging.info("[NOTIFDIAG] raw push suppressed by mute/global master");
                return;
            }

            e.Notification.display();
        }

        static void handleNotificationOpened(object? sender, OneSignalSDK.DotNet.Core.Notifications.NotificationClickedEventArgs e)
        {
            try
            {
                if (e.Notification.AdditionalData.ContainsKey("fa"))
                {
                    var fa = e.Notification.AdditionalData["fa"];
                    if (fa != null)
                    {
                        MainThread.BeginInvokeOnMainThread(() =>
                        {
                            App.startingScreen = Convert.ToString(fa);
                            HomePage.InstanceOrNull()?.popToRootAsync();   // AND-1 (#329): push tap pre-login must not construct
                        });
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
