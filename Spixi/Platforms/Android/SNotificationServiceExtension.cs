using Android.Runtime;
using Com.OneSignal.Android.Notifications;
using IXICore.Meta;
using System;

namespace Spixi
{
    /// <summary>
    /// The way of a push while Spixi is in the background or closed. The listener `WillDisplay` (SPushService.handleNotificationReceived) is called
    /// only while the app is in front; for all other pushes the SDK draws the notification itself, and this class is its only hook into that.
    ///
    /// The SDK runs both ways in one function: this extension first, for each push, then the listener when the app is in front.
    /// `PreventDefault(true)` here ends that function, so the listener runs only for a push that this class did not prevent.
    ///
    /// ⚠ `PreventDefault(true)`, with the argument: the SDK then drops its row at once. Without it the SDK waits for a later call of display(), which
    /// never comes here, until its time-out.
    ///
    /// The decision is not here: SPushService.decidePush makes it for both ways, by the id of the notification.
    ///
    /// ⚠ THE REGISTERED NAME AND THE MANIFEST MUST MATCH. `[Register]` gives the name of the Java class, and AndroidManifest.xml names the same class
    /// in the meta-data `com.onesignal.NotificationServiceExtension`. When only one of them changes, the SDK does not find the class and says
    /// nothing.
    /// </summary>
    [Register("com/ixilabs/spixi/SpixiNotificationServiceExtension")]
    [Preserve(AllMembers = true)]
    public sealed class SpixiNotificationServiceExtension : Java.Lang.Object, INotificationServiceExtension
    {
        public void OnNotificationReceived(INotificationReceivedEvent notificationEvent)
        {
            string? notificationId = null;
            string? fa = null;
            try
            {
                var notification = notificationEvent?.Notification;
                if (notification != null)
                {
                    try { notificationId = notification.NotificationId; }
                    catch (Exception) { /* only used to de-duplicate — never fatal */ }
                    var extra = notification.AdditionalData;
                    if (extra != null && extra.Has("fa"))
                    {
                        fa = extra.OptString("fa", null);
                    }
                }
            }
            catch (Exception ex)
            {
                /* A callback of the SDK must never throw. With fa == null the push gets our neutral row: one that we cannot read is not one that we
                 * may drop. The message comes from a read of data from outside: SPIXI.Utils.logSafe cleans it before it goes into the log. */
                Logging.warn("SpixiNotificationServiceExtension: could not read the push: " + SPIXI.Utils.logSafe(ex.Message));
            }

            try
            {
                SPushService.PushAction action = SPushService.decidePush(notificationId, ref fa, "service-extension");

                /* OUR ROW FIRST, THEN THE DISCARD. `PreventDefault(true)` cannot be taken back: in the other order an error while our row is made
                 * (the channel, the intent, Notify) would leave the user with no row. When ours does not post, there is no discard, and the SDK posts
                 * its own.
                 * ⚠ All of this runs inside the 30 s that the SDK gives to this callback, with the fetch that decidePush may have made. When it takes
                 * longer, the SDK posts its own row beside ours. That is why decidePush waits for no lock. */
                bool silent = string.IsNullOrEmpty(notificationEvent?.Notification?.Body) && SPIXI.Meta.SNotificationPrefs.pushSender(fa) == null;
                if (action == SPushService.PushAction.PostOurs && (silent || !SPushService.postOurPushRow(fa)))
                {
                    return;   // no words and no sender: the SDK shows nothing · our row did not post: keep the SDK's row rather than lose the push
                }

                // Suppressed, or our row is up. The SDK's row must not appear either way.
                notificationEvent?.PreventDefault(true);
            }
            catch (Exception ex)
            {
                /* Not the exception itself: this code handles the address of the sender, and IXICore.Address puts the text that it was given into its
                 * message. The log gets the type and a cleaned text. */
                Logging.error("SpixiNotificationServiceExtension failed: "
                    + ex.GetType().Name + ": " + SPIXI.Utils.logSafe(ex.Message));
            }
        }
    }
}
