using IXICore.Meta;
using IXICore.Streaming;
using Microsoft.Maui.Storage;
using System;
using System.Collections.Generic;

namespace SPIXI.Meta
{
    /// <summary>
    /// App preferences of the chats for which Ixian-Core has no field: the favorites, the photo-preview switch and
    /// the badge total (the agent part is in SChatPrefs.Agent.cs). The shape of the FAVORITES is that of the 1:1 mute of
    /// SNotificationPrefs: one bool per address under a fixed prefix, stored only when true (so the key set is bounded
    /// by the chats that the user marked), and every failure logged by TYPE with a sanitised message: the key EMBEDS
    /// the peer address, and ixian.log is shown by DevPage and can be shared.
    ///
    /// Read by HomePage (the `setChatFavorite` echo beside the roster push and after the `ixian:favchat:` verb). A
    /// favorite changes what the chats list SHOWS, never what the node does.
    /// </summary>
    public static partial class SChatPrefs
    {
        private const string KEY_FAV_PREFIX = "fav.";

        private static string favKey(string address)
        {
            return KEY_FAV_PREFIX + address;
        }

        /* "Show photo previews in chats" (Account → Privacy, `ixian:photoPreviews:on|off`).
         * ONE app preference, a plain bool, default TRUE. ON: SingleChatPage makes a small preview of a LOCAL image file
         * (sent, or downloaded by the user's tap) and pushes it to the chat (`setFileThumb`); OFF: no decode at chat
         * render, and every image stays a file card. A FIXED key — no address, no content.
         * The shape of SNotificationPrefs.getBool/setBool: a Preferences failure is logged by TYPE and falls back to
         * the default, it never throws into the chat load. */
        private const string KEY_PHOTO_PREVIEWS = "chatPhotoPreviews";

        public static bool photoPreviews
        {
            get
            {
                try
                {
                    return Preferences.Default.Get(KEY_PHOTO_PREVIEWS, true);
                }
                catch (Exception e)
                {
                    Logging.error("SChatPrefs.photoPreviews get failed: " + e.GetType().Name);
                    return true;
                }
            }
            set
            {
                try
                {
                    Preferences.Default.Set(KEY_PHOTO_PREVIEWS, value);
                }
                catch (Exception e)
                {
                    Logging.error("SChatPrefs.photoPreviews set failed: " + e.GetType().Name);
                }
            }
        }

        public static bool isFavorite(string? address)
        {
            if (string.IsNullOrEmpty(address))
            {
                return false;
            }
            try
            {
                return Preferences.Default.Get(favKey(address), false);
            }
            catch (Exception e)
            {
                Logging.error("SChatPrefs.isFavorite failed: " + e.GetType().Name + ": " + SPIXI.Utils.logSafe(e.Message));
                return false;
            }
        }

        public static void setFavorite(string? address, bool favorite)
        {
            if (string.IsNullOrEmpty(address))
            {
                return;
            }
            try
            {
                if (favorite)
                {
                    Preferences.Default.Set(favKey(address), true);
                }
                else
                {
                    Preferences.Default.Remove(favKey(address));
                }
            }
            catch (Exception e)
            {
                Logging.error("SChatPrefs.setFavorite failed: " + e.GetType().Name + ": " + SPIXI.Utils.logSafe(e.Message));
            }
        }

        /// <summary>
        /// The unread total that the CHATS BADGE shows: the sum over every friend that is NOT muted. ONE predicate
        /// (SNotificationPrefs.isChatMuted: the synced botInfo flag for rooms, the device preference for a 1:1) for all
        /// C# sites, so that the badge of the Account tab and the badge of the home shell (chats-shell.js
        /// chatsUnreadTotal, which skips `c.muted`) cannot disagree. A pendingDeletion friend is not a chat row and is
        /// skipped, as the roster skips it.
        /// </summary>
        public static int unreadTotalForBadge()
        {
            int total = 0;
            List<Friend> friends;
            lock (FriendList.friends)
            {
                friends = new List<Friend>(FriendList.friends);
            }
            foreach (Friend friend in friends)
            {
                if (friend == null || friend.pendingDeletion)
                {
                    continue;
                }
                var lm = friend.metaData.lastMessage;
                if (UnreadRule.isPendingIncomingRequest(friend.approved, lm != null, lm != null ? lm.type : FriendMessageType.standard, lm != null && lm.localSender))
                {
                    total += 1;   // A pending request = 1 until Accept / Decline (the Chats tab rule); its row count is not added
                    continue;
                }
                if (SNotificationPrefs.isChatMuted(friend))
                {
                    continue;
                }
                int umc = friend.getUnreadMessageCount();
                if (umc > 0)
                {
                    total += umc;
                }
            }
            return total;
        }
    }
}
