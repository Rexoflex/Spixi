using Foundation;
using OneSignalSDK.DotNet;
using OneSignalSDK.DotNet.iOS;
using System;
using UIKit;
using UserNotifications;

namespace OneSignalNotificationServiceExtension
{
    /// <summary>
    /// The Notification Service Extension of the iPhone, the counterpart of Android's SNotificationServiceExtension as far as iOS allows
    /// (docs/ios-nse-spec.md): the gate of Spixi runs BEFORE OneSignal sees the content.
    ///
    ///   Suppress → the content is emptied and delivered by THIS class, without OneSignal (which would send a delivery receipt and could add pictures
    ///              or buttons to a row that is meant to be empty);
    ///   Neutral  → no sender that we can read: our own words, delivered the same way;
    ///   Show     → the thread id and, when the user wants it, the name are set; then OneSignal's own handler runs: it adds attachments and buttons,
    ///              sends the delivery receipt, and calls contentHandler itself.
    /// </summary>
    [Register("NotificationService")]
    public class NotificationService : UNNotificationServiceExtension
    {
        Action<UNNotificationContent>? ContentHandler { get; set; }
        UNMutableNotificationContent? BestAttemptContent { get; set; }
        UNNotificationRequest? ReceivedRequest { get; set; }

        protected NotificationService(IntPtr handle) : base(handle)
        {
            // Note: this .ctor should not contain any initialization logic.
        }

        public override void DidReceiveNotificationRequest(UNNotificationRequest request, Action<UNNotificationContent> contentHandler)
        {
            ReceivedRequest = request;
            ContentHandler = contentHandler;
            BestAttemptContent = (UNMutableNotificationContent)request.Content.MutableCopy();

            SpixiPushGate.Verdict verdict;
            try
            {
                string? fa = SpixiPushGate.readFa(request.Content.UserInfo);
                SpixiPushGate.Store? store = SpixiPushGate.load();
                verdict = SpixiPushGate.decide(store, fa);
                SpixiPushGate.trace(store, fa, verdict);
            }
            catch (Exception)
            {
                verdict = new SpixiPushGate.Verdict(SpixiPushGate.Action.Show, null, null);   // an error shows the push
            }

            if (verdict.action != SpixiPushGate.Action.Show)
            {
                if (verdict.action == SpixiPushGate.Action.Suppress) SpixiPushGate.empty(BestAttemptContent);
                else SpixiPushGate.neutral(BestAttemptContent);
                ContentHandler = null;   // delivered here and only here — TimeWillExpire must not deliver it again
                contentHandler(BestAttemptContent);
                return;
            }

            SpixiPushGate.apply(BestAttemptContent, verdict);
            /* THE THREAD ID MUST REACH THE SYSTEM. OneSignal builds the content that it delivers in the end, and the thread id that apply() has set
             * can get lost there. So OneSignal gets a WRAPPER for the handler: it compares the thread id of the final content with the one of the
             * gate, sets it again on a copy when it is missing or different, and writes the result as one fixed word (never the id: it IS the address
             * of the sender). It delivers ONE time only: TimeWillExpire calls the same wrapper, and the first delivery wins. */
            Action<UNNotificationContent> wrapped = threadKeeper(verdict.thread, contentHandler);
            ContentHandler = wrapped;
            NotificationServiceExtension.DidReceiveNotificationExtensionRequest(request, BestAttemptContent, wrapped);
        }

        /// <summary>The wrapper for the final content (see the call). Never throws into iOS: when the thread id cannot be set again, the content goes
        /// on as it came.</summary>
        static Action<UNNotificationContent> threadKeeper(string? want, Action<UNNotificationContent> final)
        {
            int delivered = 0;
            return (content) =>
            {
                if (System.Threading.Interlocked.Exchange(ref delivered, 1) == 1)
                {
                    SpixiPushGate.write("[SPUSH] final repeat=dropped");
                    return;
                }
                UNNotificationContent outContent = content;
                string state = "none";
                try
                {
                    string? had = content?.ThreadIdentifier;
                    state = SpixiPushGate.threadState(want, had);
                    if ((state == "lost" || state == "changed") && content != null)
                    {
                        UNMutableNotificationContent copy = (UNMutableNotificationContent)content.MutableCopy();
                        copy.ThreadIdentifier = want!;
                        outContent = copy;
                    }
                }
                catch (Exception)
                {
                    state = "error";
                }
                SpixiPushGate.write("[SPUSH] final thread=" + state);
                final(outContent);
            };
        }

        public override void TimeWillExpire()
        {
            // Called just before the extension will be terminated by the system.
            // Use this as an opportunity to deliver your "best attempt" at modified content, otherwise the original push payload will be used.
            // No handler: a Suppress or a Neutral delivers it itself, or no push came yet. No request or no content: nothing to hand over (OneSignal takes no null), and iOS shows the push as it came.
            if (ContentHandler == null || ReceivedRequest == null || BestAttemptContent == null) return;

            NotificationServiceExtension.ServiceExtensionTimeWillExpireRequest(ReceivedRequest, BestAttemptContent);
            ContentHandler?.Invoke(BestAttemptContent);   // "?.": a Suppress or a Neutral on the other thread can take the handler away in between
        }
    }
}
