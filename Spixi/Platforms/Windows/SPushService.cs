using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Spixi
{
    public class SPushService
    {
        public static void initialize()
        {

        }

        /* Does this platform have a push provider? SettingsPage shows the row of the switch only when it has one. Windows has none. */
        public static bool pushProviderSupported() { return false; }

        public static void applyPushProviderPreference()
        {

        }

        public static void setTag(string tag)
        {

        }

        /// Delete account: no push provider and no rows here.
        public static void forgetAccount()
        {

        }

        public static void clearRemoteNotifications(int unreadCount)
        {

        }


        // Nothing to do: there is no notification with an id here. The shared code calls it on every platform.
        public static void cancelNotification(int messageId)
        {
        }

        public static void clearNotifications(int unreadCount)
        {

        }

        // Windows shows no notification of ours. `kind` ("message" or "call") is for Android.
        public static void showLocalNotification(int messageId, string title, string message, string data, bool alert, int unreadCount, string kind = "message", int chatUnread = 0)
        {

        }
    }
}
