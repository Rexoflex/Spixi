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
    /// ★ NOTIF-2 / SND (Damir's 2026-08-21 block) — the ONE home for the global
    /// notification and in-app-sound preferences, plus the per-chat mute for a 1:1
    /// contact.
    ///
    /// Why this file exists at all: before it there was NO global notification setting
    /// anywhere in the app. `createNotificationsScreen` has been built since #147 but
    /// gated on `capabilities.globalNotifications`, which the production shell never
    /// set — a screen that has shipped dark for months. The same gate hid the
    /// "In-app sounds" switch, which is why the notifications block and the
    /// sound-effects block share one wiring job.
    ///
    /// ★ WHERE MUTE LIVES, and why it is split:
    ///   · GROUPS and BOTS already have a mute — `friend.metaData.botInfo.sendNotification`
    ///     — which is SYNCED to the other side by a bot action (SingleChatPage
    ///     ixian:enableNotifications). That stays exactly where it is; NOTIF-1 fixed the
    ///     gate that was ignoring it for private groups.
    ///   · A 1:1 CONTACT has no botInfo at all (it is created only by GroupChat.CreateGroup
    ///     / JoinGroup / CoreStreamProcessor for bots), so there is nowhere in Core to put
    ///     the flag. Adding one would be an Ixian-Core change, and this session is
    ///     explicitly no-BE. So a 1:1 mute is a LOCAL, device-side preference: it changes
    ///     what this device does with an incoming message and tells the sender nothing.
    ///     That is also the honest privacy answer — muting someone should not notify them.
    ///
    /// ⚠ The 1:1 mute deliberately does NOT touch the unread badge. Ixian-Core's
    /// `Friend.getUnreadMessageCount()` (:513-520) zeroes the badge whenever
    /// `botInfo.sendNotification` is false, so muting a GROUP already hides its badge
    /// today — a behaviour this session did not introduce and did not change, but did
    /// raise as a product question (see the DECISIONS row). The 1:1 path has no such
    /// coupling, so a muted contact still shows its unread count. If Damir wants the two
    /// to agree, that is one decision and a small change — in Core for groups, or here
    /// for 1:1.
    ///
    /// Every value is a plain bool or a per-address bool. NO message content and no user
    /// data enters preferences (the standing security gate).
    /// </summary>
    public static class SNotificationPrefs
    {
        // Global master. Default TRUE — the app has always notified.
        private const string KEY_ENABLED = "notif_enabled";
        // Include the SENDER'S NAME in the notification. Default FALSE, which is
        // byte-identical to what ships today: AND-15 (#334) deliberately writes a
        // per-TYPE line ("New Message", "Payment received", …) with no sender name and
        // no message text at all.
        //
        // ⚠ VERIFY-FIRST CORRECTION: the built settings row is labelled "Show message
        // previews" with the sub "Off = sender and text hidden on the lock screen", but
        // there is nothing to hide today — a preview toggle wired to the current
        // notification would have been a switch that does nothing, which is exactly the
        // dead-control class this project keeps shipping. So it is wired to the one
        // thing it CAN control, the sender name, and the copy is corrected to say so.
        // Message TEXT is still never included, on any setting.
        // ★ S17 (#1346, Damir 2026-10-11 23:32: "the only one off by default … feels weird"): the default is now TRUE — a
        // notification names the sender unless the user turns the switch off (the per-TYPE line stays when it is off). A
        // stored value (either way) is kept. iOS: the extension's shared store carries the value at its next write
        // (SPushPrefsShare); until then the extension's own default (false) applies.
        private const string KEY_SENDER_NAME = "notif_sender_name";
        // In-app sound effects. Default TRUE, but note that with no assets shipped yet
        // every effect is a fail-soft no-op, so the default cannot change behaviour.
        private const string KEY_SOUNDS = "notif_sounds";
        // ★ E-W4 (#1114 (4), #1118: Damir asked for a "Call ringtone" on/off): the local ring of an incoming call.
        // Default TRUE — today's behaviour. Display-side only: the call itself, its notification and its UI are untouched.
        private const string KEY_CALL_RINGTONE = "call_ringtone";
        // Per-1:1 mute: KEY_MUTE_PREFIX + the address string.
        private const string KEY_MUTE_PREFIX = "notif_mute_";

        /* ⚠ AUDIT MINOR: these are read on the MESSAGE-RECEIVE path (Node.cs, stream
         * thread) and again at SettingsPage.onLoad before the rest of the Account state is
         * pushed. A throw in either place is destructive out of all proportion to a
         * preference read, and the sibling mute helpers below already treat this API as
         * throwable — the file must not disagree with itself about that. Same guard, same
         * fail-safe direction: the shipped default. */
        private static bool getBool(string key, bool fallback)
        {
            try
            {
                return Preferences.Default.Get(key, fallback);
            }
            catch (Exception e)
            {
                /* ★ Handover sweep O-26 (second pass): the KEY carries a peer wallet
                  * address for the mute family (muteKey below), and the exception text can
                  * repeat it. ixian.log is rendered by DevPage and shared in one tap.
                  * Utils.logSafe redacts a long base58 run and leaves a type name readable. */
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
                // ★ Sweep O-26 (second pass): same key and same exception rule as getBool.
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
            get { return getBool(KEY_SENDER_NAME, true); }   // ★ S17 (#1346): default ON (Damir)
            set { setBool(KEY_SENDER_NAME, value); shareForPushExtension(); }
        }

        /* ★ #919/#915 (Session AC): the iOS Notification Service Extension is a separate
         * process and cannot read these preferences. Every setter that changes what the
         * extension must decide on re-writes the shared App Group store
         * (Spixi/Platforms/iOS/SPushPrefsShare.cs) — off the UI thread, fail-soft. The other
         * platforms have no such process: a no-op there, by the #if, not by a runtime check. */
        private static void shareForPushExtension()
        {
#if IOS
            Spixi.SPushPrefsShare.syncLater();
#endif
        }

        // ★ #597 (Damir, 2026-08-27): the one-shot #589 migration is DELETED with the row
        // it served. The switch was internal-only and never reached a build a real user
        // ran, so it mutated preference state for nobody — and left in place it would
        // have reset the restored mobile row on the next launch, once, silently.

        public static bool inAppSounds
        {
            get { return getBool(KEY_SOUNDS, true); }
            set { setBool(KEY_SOUNDS, value); }
        }

        /** ★ E-W4: ring locally on an incoming call (VoIPManager → SPlatformUtils.startRinging). */
        public static bool callRingtone
        {
            get { return getBool(KEY_CALL_RINGTONE, true); }
            set { setBool(KEY_CALL_RINGTONE, value); }
        }

        /* ★★ P2 (#708, privacy work order 2026-08-29 §P2) — THE THIRD-PARTY PUSH OPT-OUT.
         * `notificationsEnabled` gates DISPLAY only; with it off the OneSignal SDK was still
         * initialised and still registered, so a token, device metadata and an IP address
         * kept reaching a US third party. This is the genuine choice. Default TRUE — today's
         * behaviour, byte for byte. Read by SPushService.initialize() (skip / withhold
         * consent when off) and applied at runtime by SPushService.applyPushProviderPreference()
         * (OptOut / OptIn). Android polls and raises a LOCAL notification without it; iOS
         * receives nothing until the app is opened — the settings row says which. */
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

        /* ★ DELETE ACCOUNT. Three marks, written by SPushService.forgetAccount as the last step of the wipe (which empties the preferences before it).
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
        /// ★ The notification display name, with the #211/#212 truncation canon applied.
        /// `friend.nickname` falls back to `_nick`, which two call sites seed with the raw
        /// address — so this can otherwise be 60+ characters of base58 in a notification.
        /// Returns "" when there is no usable name, and the caller then omits the prefix.
        /// </summary>
        public static string displayNameFor(Friend? friend)
        {
            try
            {
                /* ★ S17 (#1346, #46 security r3 MINOR-1): the nickname is PEER-CONTROLLED and, with the sender name ON by default,
                 * reaches every lock screen — controls, separators, format and bidi characters go first (the #1178 member-name
                 * rule, FileRowRules.sanitizeMemberName), and a usable name is capped (memberNameForNotification). */
                string name = FileRowRules.sanitizeMemberName(friend?.nickname);
                if (string.IsNullOrEmpty(name))
                {
                    return "";
                }
                string address = friend?.walletAddress?.ToString() ?? "";
                // The address echoed back as a nick — the pending/no-nick contact case.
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
                /* ★ handover sweep O-26: the KEY READ HERE EMBEDS THE PEER ADDRESS
                 * (`muteKey` = KEY_MUTE_PREFIX + address). A platform `Preferences` failure
                 * whose message names the key would put that address into `ixian.log`. The
                 * sibling helpers `getBool`/`setBool` log their key too, and those are only
                 * ever called with compile-time constants; this is the one site that breaks
                 * that discipline. Log the TYPE and a sanitised message —
                 * `SPIXI.Utils.logSafe` redacts an address-shaped token. */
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
                    // Remove rather than store false, so the key set stays bounded by the
                    // number of chats a user has actually muted rather than by every chat
                    // they have ever opened.
                    Preferences.Default.Remove(muteKey(address));
                }
                shareForPushExtension();   // #919: the extension's copy of the mute set
            }
            catch (Exception e)
            {
                // ★ Sweep O-26 (second pass): this method composes muteKey(address).
                Logging.error("SNotificationPrefs.setContactMuted failed: "
                    + e.GetType().Name + ": " + SPIXI.Utils.logSafe(e.Message));
            }
        }

        /// <summary>
        /// ★ S15 (O-06, #1293): the contact is REMOVED — its per-contact mute key (muteKey embeds the peer's wallet
        /// address in a native preference name) leaves with it. Called from every APP-SIDE site that removes a friend
        /// (SContacts removeContact / leaveGroup, the two pendingDeletion re-add heals, the two decline-request paths, the
        /// dev unseed).
        /// ★ S15 #46 r1: NOT every removal. ⚠ RESIDUAL — removals inside Ixian-Core (a bot's leaveConfirmed, a group
        /// owner's handleLeave, the Payment-friends path) call FriendList.removeFriend with no app hook, so their mute key
        /// stays until an un-mute or a full Preferences.Clear(). Recorded in the gate doc, not fixed here (no Core edit).
        /// A re-added contact therefore starts UNMUTED (Damir accepted it: #1293, the gate doc's O-04 / O-06 "how much to
        /// forget" note row). The same removal
        /// setContactMuted(false) does — one code path, its catch and its #919 push-extension resync included. Safe on a
        /// null/empty address. NOT for a history delete: the contact stays, and so does its mute.
        /// </summary>
        public static void forgetContact(string? address)
        {
            setContactMuted(address, false);
        }

        /// <summary>
        /// ★ THE ONE PREDICATE the fire site asks. True = show a notification for this
        /// friend. Order: the global master, then the shared group/bot mute, then the
        /// local 1:1 mute.
        ///
        /// The group/bot clause is NOTIF-1's fix, kept here so there is a single place
        /// that answers the question: `botInfo` is non-null for groups and bots ONLY, so
        /// a 1:1 contact falls through it untouched. It deliberately does NOT consult
        /// `friend.bot`, which has a private setter turned on only by setBotMode()
        /// (Ixian-Core Friend.cs:250-253) — a private group is built by setGroupMode()
        /// and never sets it, which is why the old `friend.bot == false ||` short-circuit
        /// ignored the toggle for every private group.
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
            /* ⚠ AUDIT MINOR — a deliberate BEHAVIOUR-PRESERVING exception, and the one place
             * `friend.bot` is still the right question. The OLD predicate returned FALSE for a
             * bot whose BotInfo had not arrived yet (`bot == false || (botInfo != null && …)`
             * — both clauses false). Falling through to the 1:1 default would flip that window
             * from silent to notifying. NOTIF-1's finding was that `friend.bot` is the wrong
             * gate for GROUPS, which never set it; it remains a correct test for "is this a
             * bot", which is all it is used for here. */
            if (friend.bot)
            {
                return false;
            }
            return !isContactMuted(friend.walletAddress?.ToString());
        }

        /* ★★ #586 round-2 MINOR-5 — RINGING IS NOT NOTIFYING, so it gets its own predicate.
         *
         * `shouldNotify` returns false the moment the GLOBAL notifications master is off,
         * and that master is a tray setting: a user who turned off message banners has not
         * asked to stop receiving calls. Gating the ring on it made an incoming call
         * completely invisible — no ring, no notification, no UI — surfacing 45 s later as
         * a missed call.
         *
         * The evidence Damir supplied was a MUTED CONTACT, and that is what this answers:
         * the per-contact mute and the bot's own sendNotification flag silence the ring;
         * the global master does not. A muted contact still cannot ring, which is the
         * defect that was reported. */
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
        /// ★ NOTIF-4 / 3.14 — the notification id for a chat, in ONE place so the poster and
        /// the canceller cannot drift apart.
        ///
        /// Messages use CRC32 of the CHAT ADDRESS, so a new message REPLACES that chat's row
        /// instead of stacking (Damir's "five notifications for one chat"). Calls take the
        /// same id XORed, because they route to a DIFFERENT channel and must not overwrite —
        /// or be overwritten by — the message row: a text arriving after a missed call was
        /// silently replacing the missed-call notification.
        ///
        /// ⚠ addressNoChecksum, NOT getInputBytes(): the latter returns the PUBLIC KEY when
        /// one is populated (Ixian-Core Address.cs:426-437), so the same chat would hash two
        /// different ways and the one-row-per-chat property would flap.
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
        /// ★ NOTIF-5 (Damir device round 2026-08-21) — the gate for the RAW OneSignal push,
        /// which is a SECOND notification path that no mute has ever touched.
        ///
        /// `SPushService.handleNotificationReceived` first tries to pull the real message
        /// over Ixian (`OfflinePushMessages.fetchPushMessages`); when that succeeds the
        /// message goes through `Node.addMessageWithType` and NOTIF-1's mute applies, which is
        /// why muting appeared to work sometimes. When the fetch FAILS — push server
        /// unreachable, registration failed, a parse error, an HTTP throw — the code fell
        /// through to `e.Notification.display()` and posted the raw push with no gate at all.
        ///
        /// That one fall-through produced three separate device failures:
        ///   · 3.7 — a muted private group still notified
        ///   · 3.4 — the global master "sometimes works, sometimes doesn't"
        ///   · 3.12 — a second, unformatted "legacy-looking" notification beside ours
        ///
        /// ⚠ WHAT THIS CANNOT FIX, and it must not be claimed: for a GROUP message the push
        /// payload's `fa` is the SENDER'S address, not the group's — which is why tapping one
        /// opened a 1:1 instead of the group. So the recipient cannot identify the group and
        /// cannot apply the group's mute. That needs the payload to carry the group address
        /// and is a push-server/protocol change — BE. Until then a muted group can still leak
        /// a notification through this path whenever the fetch fails, and the honest scope of
        /// this fix is: the global master, and 1:1 chats. The one exception is a process without the
        /// contact list (#3277, in the body): there a muted person's group messages stay silent too.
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
                    // No readable addressee — show it. A push we cannot attribute is not a push
                    // we can prove the user muted, and silently dropping it would lose mail.
                    return true;
                }
                bool listLoaded = FriendList.contactsLoaded;   // before the look-up: a load that ends in between does not make a contact a stranger
                Friend? friend = FriendList.getFriend(sender);
                /* No contact list in this process (a push started it, or nobody unlocked it): the stored mute of the address decides (#3277, #3331).
                 * A group message of that person cannot be told apart then, and stays silent too until Spixi is opened. An empty list that WAS loaded
                 * (a new account) is a loaded one. */
                if (friend == null && !listLoaded && isContactMuted(sender.ToString()))
                {
                    return false;
                }
                if (friend == null)
                {
                    /* ★ #978 (#970): an unknown sender the user DECLINED is the one unknown we can
                     * prove the user does not want to hear from — its re-sent request is dropped
                     * in StreamProcessor, so its raw push row must not arrive either. Every other
                     * unknown sender still errs toward showing. */
                    return !SRequestIgnore.contains(fa!);
                }

                /* ⚠ AUDIT MAJOR — with the contact list loaded, this gate must not apply a 1:1 mute to a GROUP message
                 * (without the list Damir ruled the other way, #3277: above).
                 * `fa` on a group push is the SENDER'S address (that mis-attribution is the
                 * BE gap this whole finding rests on), so `getFriend(fa)` resolves to that
                 * person's 1:1 record. Consulting the per-chat mute there would mean: mute
                 * your 1:1 with Alice, and Alice's messages to a group you are in get
                 * silently dropped whenever the fetch fails. That is a LOST MESSAGE, and it
                 * contradicts the fail-open rule every other path in this method follows —
                 * while being the MOST likely path to hit, because it is exactly the case
                 * the payload cannot describe.
                 *
                 * So the per-chat mute is consulted only when the resolved friend is a
                 * genuine 1:1. Anything else (a group, a bot, a friend whose kind we cannot
                 * establish) falls through to the global master alone, which was already
                 * checked above. The honest scope stays what the docblock claims. */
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
                // ★ Sweep O-26 (second pass): this path reads a per-address preference.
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

        /// <summary>Muted state for the UI, for either kind of chat. The inverse of the
        /// per-chat half of shouldNotify — it does NOT consult the global master, because
        /// the global master is a separate switch on its own screen and folding it in
        /// would show every chat as muted the moment notifications are turned off.</summary>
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
