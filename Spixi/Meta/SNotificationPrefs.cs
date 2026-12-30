using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using Microsoft.Maui.Storage;
using System;
using System.IO;
using System.Linq;

namespace SPIXI.Meta
{
    /// <summary>
    /// The settings for notifications and in-app sounds, and the mute of a 1:1 contact.
    ///
    /// Where a mute is stored:
    ///   · a GROUP or a BOT: `friend.metaData.botInfo.sendNotification`. It goes to the other side with a bot action (SingleChatPage,
    ///   ixian:enableNotifications).
    ///   · a 1:1 contact has no botInfo, so its mute is a setting of THIS device: the other person hears nothing of it.
    ///
    /// ⚠ The two differ for the unread count: Core's `Friend.getUnreadMessageCount()` gives 0 for a muted group or bot; a muted contact still shows
    /// its count.
    ///
    /// Every value is a bool, one for each setting or for each address. NO text of a message goes into the preferences.
    /// </summary>
    public static class SNotificationPrefs
    {
        // The switch for all notifications. Default: on.
        private const string KEY_ENABLED = "notif_enabled";
        // The NAME of the sender in a notification. Default: on. Off = a line for the kind of the message only ("New Message", "Payment received",
        // …). The TEXT of a message is never in a notification, with any setting. On the iPhone the extension reads the value from the shared store,
        // which gets it at the next write (SPushPrefsShare).
        private const string KEY_SENDER_NAME = "notif_sender_name";
        // The sound effects in the app. Default: on.
        private const string KEY_SOUNDS = "notif_sounds";
        // The local ringtone of an incoming call. Default: on. It changes the sound only, not the call, its notification or its page.
        private const string KEY_CALL_RINGTONE = "call_ringtone";
        // Per-1:1 mute: KEY_MUTE_PREFIX + the address string.
        private const string KEY_MUTE_PREFIX = "notif_mute_";

        /* A read or a write of a preference can throw, and these are read while a message is received (Node, a network thread) and while the settings
         * page loads. Neither may stop for a setting: an error gives the default. */
        private static bool getBool(string key, bool fallback)
        {
            try
            {
                return Preferences.Default.Get(key, fallback);
            }
            catch (Exception e)
            {
                /* The KEY of a mute holds the address of a contact, and the text of the exception can repeat it. The log can be shared: Utils.logSafe
                 * takes a long address out. */
                Logging.error("SNotificationPrefs.getBool(" + SPIXI.Utils.logSafe(key) + ") failed: "
                    + e.GetType().Name + ": " + SPIXI.Utils.logSafe(e.Message));
                return fallback;
            }
        }

        private static void setBool(string key, bool value)
        {
            try
            {
                Preferences.Default.Set(key, value);
            }
            catch (Exception e)
            {
                // The same key and the same rule as in getBool.
                Logging.error("SNotificationPrefs.setBool(" + SPIXI.Utils.logSafe(key) + ") failed: "
                    + e.GetType().Name + ": " + SPIXI.Utils.logSafe(e.Message));
            }
        }

        public static bool notificationsEnabled
        {
            get { return getBool(KEY_ENABLED, true); }
            set { setBool(KEY_ENABLED, value); shareForPushExtension(); }
        }

        public static bool showSenderName
        {
            get { return getBool(KEY_SENDER_NAME, true); }
            set { setBool(KEY_SENDER_NAME, value); shareForPushExtension(); }
        }

        /* The iPhone's Notification Service Extension is a process of its own and cannot read these preferences. Each setter that changes what it
         * must decide writes the shared store again (Spixi/Platforms/iOS/SPushPrefsShare.cs), off the UI thread. The other platforms have no such
         * process, so there is nothing to do there. */
        private static void shareForPushExtension()
        {
#if IOS
            Spixi.SPushPrefsShare.syncLater();
#endif
        }

        public static bool inAppSounds
        {
            get { return getBool(KEY_SOUNDS, true); }
            set { setBool(KEY_SOUNDS, value); }
        }

        /** Ring on this device at an incoming call (VoIPManager → SPlatformUtils.startRinging). */
        public static bool callRingtone
        {
            get { return getBool(KEY_CALL_RINGTONE, true); }
            set { setBool(KEY_CALL_RINGTONE, value); }
        }

        /* THE CHOICE ABOUT THE PUSH PROVIDER (OneSignal). `notificationsEnabled` is only about what is SHOWN; this one is about the contact with the
         * provider. Default: on. When it is off, SPushService.initialize() gives no consent on Android and does not start the SDK on the iPhone;
         * SPushService.applyPushProviderPreference() applies a change at once (OptOut / OptIn). Without the provider Android asks the push server
         * itself and shows a local notification; the iPhone gets nothing until the app is opened. The row in the settings says which. */
        private const string KEY_PUSH_PROVIDER = "notif_push_provider";

        public static bool pushProviderEnabled
        {
            get { return PushRowRules.preference(PushRowFlags.On, pushProviderStored); }   // On while the row is out (PushRowRules)
            set { setBool(KEY_PUSH_PROVIDER, value); }
        }

        /** The stored value as written, whatever the switch: the ONE read of the key, for the getter above and the push start rule (PushRowRules.optInAtStart). */
        public static bool pushProviderStored { get { return getBool(KEY_PUSH_PROVIDER, true); } }

        /* true = OneSignal's server answered the app's own unsubscribe request (SPushService.sendUnsubscribeIfOwed). false
         * (the default) = the unsubscribe is owed whenever pushProviderEnabled is false, so a phone already Off with no marker
         * is repaired at its next start. Written true only by that answer; every use of the switch writes false. */
        private const string KEY_PUSH_UNSUB_DONE = "notif_push_unsub_done";
        public static bool pushUnsubDone { get { return getBool(KEY_PUSH_UNSUB_DONE, false); } set { setBool(KEY_PUSH_UNSUB_DONE, value); } }

        /* DELETE ACCOUNT. Three marks, written by SPushService.forgetAccount as the last step of the wipe (which empties the preferences before it).
         *   accountDeleted  — "the account of this phone was deleted": no push is shown. A POSITIVE mark: one that is missing or cannot be read = the push is
         *                     shown, and it counts only while no account file is there. It goes when an account is created, restored or opened
         *                     (Node.generateWallet, Node.loadWallet, LaunchPage.OldAccount). On the iPhone the extension has its own copy in the shared group:
         *                     that copy is written after this mark and taken away before it, so a process that ends in between never leaves a copy alone.
         *   pushSignedOff   — Android: the provider was told to stop, so the next account signs the phone on again (SPushService.setTag).
         *   pushSignOffOpen — Android: a request of that sign-off can still wait on this phone (SPushService.signOff). */
        private const string KEY_ACCOUNT_DELETED = "notif_account_deleted";
        private const string KEY_PUSH_SIGNED_OFF = "notif_push_signed_off";
        private const string KEY_PUSH_SIGN_OFF_OPEN = "notif_push_sign_off_open";

        public static bool accountFileThere() { return File.Exists(Path.Combine(Config.spixiUserFolder, Config.walletFile)); }

        public static bool accountDeleted
        {
            get { return getBool(KEY_ACCOUNT_DELETED, false) && !accountFileThere(); }
            set
            {
                if (!value && !getBool(KEY_ACCOUNT_DELETED, false)) return;   // each start with an account comes here: the store of the extension stays as it is
                if (value) setBool(KEY_ACCOUNT_DELETED, true);
#if IOS
                Spixi.SPushPrefsShare.setAccountDeleted(value);
#endif
                if (!value) setBool(KEY_ACCOUNT_DELETED, false);
            }
        }

        public static bool pushSignedOff { get { return getBool(KEY_PUSH_SIGNED_OFF, false); } set { setBool(KEY_PUSH_SIGNED_OFF, value); } }
        public static bool pushSignOffOpen { get { return getBool(KEY_PUSH_SIGN_OFF_OPEN, false); } set { setBool(KEY_PUSH_SIGN_OFF_OPEN, value); } }

        /// <summary>
        /// The name of a contact for a notification. `friend.nickname` can be the address itself: a long one is shortened in the middle. "" = there
        /// is no usable name, and the caller leaves it out.
        /// </summary>
        public static string displayNameFor(Friend? friend)
        {
            try
            {
                /* The contact chooses the name, and it stands on the lock screen: control, separator, format and bidi characters go first
                 * (FileRowRules.sanitizeMemberName), and a usable name is cut (memberNameForNotification). */
                string name = FileRowRules.sanitizeMemberName(friend?.nickname);
                if (string.IsNullOrEmpty(name))
                {
                    return "";
                }
                string address = friend?.walletAddress?.ToString() ?? "";
                // The address stands as the name: a contact that has not answered yet, or that has no name.
                if (!string.IsNullOrEmpty(address) && name == address)
                {
                    return truncateMiddle(name);
                }
                // Any other address-shaped name (long, no spaces) gets the same treatment.
                if (name.Length > 24 && name.IndexOf(' ') < 0)
                {
                    return truncateMiddle(name);
                }
                return FileRowRules.memberNameForNotification(name);
            }
            catch (Exception)
            {
                return "";
            }
        }

        private static string truncateMiddle(string value)
        {
            if (string.IsNullOrEmpty(value) || value.Length <= 14)
            {
                return value;
            }
            return value.Substring(0, 6) + "…" + value.Substring(value.Length - 4);
        }

        private static string muteKey(string address)
        {
            return KEY_MUTE_PREFIX + address;
        }

        /// <summary>Per-1:1 mute state. Groups and bots are NOT stored here — they use
        /// botInfo.sendNotification, which is synced. Safe on a null/empty address.</summary>
        public static bool isContactMuted(string? address)
        {
            if (string.IsNullOrEmpty(address))
            {
                return false;
            }
            try
            {
                return Preferences.Default.Get(muteKey(address), false);
            }
            catch (Exception e)
            {
                /* The key holds the address of the contact, and the text of the exception can name the key: the log gets the type and a cleaned text
                 * (SPIXI.Utils.logSafe). */
                Logging.error("SNotificationPrefs.isContactMuted failed: "
                    + e.GetType().Name + ": " + SPIXI.Utils.logSafe(e.Message));
                return false;
            }
        }

        public static void setContactMuted(string? address, bool muted)
        {
            if (string.IsNullOrEmpty(address))
            {
                return;
            }
            try
            {
                if (muted)
                {
                    Preferences.Default.Set(muteKey(address), true);
                }
                else
                {
                    // Removed, not stored as false: so there are only as many keys as chats that are muted.
                    Preferences.Default.Remove(muteKey(address));
                }
                shareForPushExtension();   // the copy for the iPhone's extension
            }
            catch (Exception e)
            {
                // The key holds the address: the same rule as in isContactMuted.
                Logging.error("SNotificationPrefs.setContactMuted failed: "
                    + e.GetType().Name + ": " + SPIXI.Utils.logSafe(e.Message));
            }
        }

        /// <summary>
        /// The contact is REMOVED: its mute goes with it, because the key holds the address. Every place in Spixi that removes a friend calls this. A
        /// contact that is added again is not muted. The same way as setContactMuted(false), with the copy for the iPhone's extension. Safe for a
        /// null or empty address. NOT for a deleted history: the contact stays, and its mute too.
        /// </summary>
        public static void forgetContact(string? address)
        {
            setContactMuted(address, false);
        }

        /// <summary>
        /// Show a notification for this friend? First the switch for all, then the mute of a group or bot, then the local mute of a contact.
        /// `botInfo` is there for groups and bots ONLY, so a contact goes past that test. ⚠ Not `friend.bot` for groups: only setBotMode() sets it,
        /// and a private group (setGroupMode()) never has it.
        /// </summary>
        public static bool shouldNotify(Friend? friend)
        {
            if (!notificationsEnabled)
            {
                return false;
            }
            if (friend == null)
            {
                return true;
            }
            if (friend.metaData != null && friend.metaData.botInfo != null)
            {
                return friend.metaData.botInfo.sendNotification;
            }
            /* A bot whose BotInfo has not come yet: silent, and not treated as a contact. `friend.bot` is the right question here: "is this a bot". */
            if (friend.bot)
            {
                return false;
            }
            return !isContactMuted(friend.walletAddress?.ToString());
        }

        /* Ring for a call of this friend? The mute of the contact and the one of a bot silence the ringtone. The switch for all notifications does
         * NOT: a user who wants no banners has not said that calls may be missed. That is the difference to shouldNotify. */
        public static bool shouldRingForCall(Friend? friend)
        {
            if (friend == null)
            {
                return true;
            }
            if (friend.metaData != null && friend.metaData.botInfo != null)
            {
                return friend.metaData.botInfo.sendNotification;
            }
            if (friend.bot)
            {
                return false;
            }
            return !isContactMuted(friend.walletAddress?.ToString());
        }

        /// <summary>
        /// The id of the notification of a chat, for the one who posts it and the one who cancels it.
        /// A message has the CRC32 of the ADDRESS OF THE CHAT, so that a new one takes the place of the row that is there. A call has the same number
        /// XORed: it is in another channel, and a message must not take the place of a missed call, nor the other way.
        /// ⚠ addressNoChecksum, NOT getInputBytes(): that one gives the PUBLIC KEY when there is one, and the same chat would have two ids.
        /// </summary>
        public static int notificationIdFor(Address? address, bool isCall)
        {
            if (address == null)
            {
                return 0;
            }
            int id = (int)Force.Crc32.Crc32Algorithm.Compute(address.addressNoChecksum);
            return isCall ? (id ^ 0x5A5A5A5A) : id;
        }

        /// <summary>When the last fetch from the push server began that ended well (UTC). Node's loop writes it.</summary>
        public static DateTime fetchedAt = DateTime.MinValue;

        /// <summary>
        /// iPhone and Mac, at each tick: may this row leave the notification centre (SeenGate.noticeGoes)? `from` = the address in the row.
        /// A row that the app posted (`pushedAt` null) names its chat. A row of the push provider (`pushedAt` = when it was delivered, UTC)
        /// names who WROTE: the message is in his chat or in a group with him, so both count (a muted one counts nothing); with no contact of
        /// that address its chat is not known, and it goes only when no chat is unread at all. While a contact request of his waits each row with
        /// his address stays: it can be the one of the request. Before its message was fetched nothing is known of it: it stays, and so
        /// does every row while the contact list is not loaded. An address that cannot be read is no contact. Any thread.
        /// </summary>
        public static bool rowGoes(bool call, string? from, DateTime? pushedAt)
        {
            if (call || !FriendList.contactsLoaded || pushedAt >= fetchedAt) return false;
            lock (FriendList.friends)
            {
                Friend? f = null;
                try { if (!string.IsNullOrEmpty(from)) f = FriendList.getFriend(new Address(from)); } catch (Exception) { }
                int unread = f?.metaData.unreadMessageCount ?? 0;
                if (pushedAt != null) unread = f == null ? FriendList.getUnreadMessageCount()
                    : unread + FriendList.friends.Where(g => g.type == FriendType.Group && g.users?.hasUser(f.walletAddress) == true).Sum(g => g.getUnreadMessageCount());
                return SeenGate.noticeGoes(call, f != null, f?.approved == true, unread);
            }
        }

        /// <summary>
        /// May a push be shown that the app could not fetch as a message? When the fetch works (OfflinePushMessages.fetchPushMessages), the message
        /// goes through Node.addMessageWithType and shouldNotify decides. When it does not, a row is made from the push itself, and this decides. It
        /// asks the switch for all notifications and the mute of a 1:1 contact. `fa` names the SENDER, also for a message in a group: the group is
        /// not known here, so its mute is not asked. In a process without the contact list a muted person's messages in groups stay silent too (see
        /// the body).
        /// </summary>
        public static bool shouldDisplayRawPush(string? fa)
        {
            try
            {
                if (!notificationsEnabled || accountDeleted)
                {
                    return false;
                }
                Address? sender = pushSender(fa);
                if (sender == null)
                {
                    // No address that we can read: show it. A push of an unknown sender may be a message that the user waits for.
                    return true;
                }
                bool listLoaded = FriendList.contactsLoaded;   // before the look-up: a load that ends in between does not make a contact a stranger
                Friend? friend = FriendList.getFriend(sender);
                /* No contact list in this process (a push started it, or nobody unlocked it): the stored mute of the address decides. A message of
                 * that person in a group cannot be told apart then, and stays silent too until Spixi is opened. An empty list that WAS loaded (a new
                 * account) is a loaded one. */
                if (friend == null && !listLoaded && isContactMuted(sender.ToString()))
                {
                    return false;
                }
                if (friend == null)
                {
                    /* A sender who is not a contact and whom the user has DECLINED stays silent: StreamProcessor drops the new request too. Every
                     * other unknown sender is shown. */
                    return !SRequestIgnore.contains(fa!);
                }

                /* With the list loaded the mute of a contact must not silence a message in a GROUP. `fa` is the sender there too, so getFriend(fa)
                 * finds the 1:1 contact. Only a genuine 1:1 contact is asked for the mute; anything else is shown (the switch for all is tested
                 * above). A message of a muted contact in a group must not be lost. */
                bool isOneToOne = friend.type != FriendType.Group
                    && !friend.bot
                    && (friend.metaData == null || friend.metaData.botInfo == null);
                if (!isOneToOne)
                {
                    return true;
                }
                return shouldNotify(friend);
            }
            catch (Exception e)
            {
                // The key of a mute holds the address: the type and a cleaned text only.
                Logging.error("shouldDisplayRawPush failed: "
                    + e.GetType().Name + ": " + SPIXI.Utils.logSafe(e.Message));
                return true;   // fail OPEN: a lost message is worse than an unwanted buzz
            }
        }

        /// <summary>The sender of a push, or null when `fa` is missing or is no address. It comes off the wire: never throws.</summary>
        public static Address? pushSender(string? fa)
        {
            try { return string.IsNullOrEmpty(fa) ? null : new Address(fa); }
            catch (Exception) { return null; }
        }

        /// <summary>Is this chat muted, for the page. It does NOT ask the switch for all notifications: that one is on its own page, and with it off
        /// every chat would look muted.</summary>
        public static bool isChatMuted(Friend? friend)
        {
            if (friend == null)
            {
                return false;
            }
            if (friend.metaData != null && friend.metaData.botInfo != null)
            {
                return !friend.metaData.botInfo.sendNotification;
            }
            return isContactMuted(friend.walletAddress?.ToString());
        }
    }
}
