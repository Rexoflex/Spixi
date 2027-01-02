using Foundation;
using IXICore.Streaming;
using IXICore.Meta;
using SPIXI.Meta;
using System;
using System.Collections.Generic;
using System.IO;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Spixi
{
    /// <summary>
    /// THE APP'S HALF OF THE PUSH GATE ON THE iPHONE: it writes the shared store that the Notification Service Extension reads
    /// (<c>Spixi-PushService/SpixiPushGate.cs</c>, whose <c>Store</c> has the shape that is written here). The extension is a process of its own,
    /// with no node and no <c>Preferences</c>: what it must know stands in one file in the App Group, a folder that both may open.
    ///
    /// When it is written:
    ///   · at each change of the switch for all notifications, of the one for the sender's name, and of a mute (the setters of
    ///     <c>SNotificationPrefs</c>), and at each change of the list of declined senders (<c>SRequestIgnore</c>);
    ///   · at <c>App.OnSleep</c>, the last moment before a push can come while the app is not in front: names that changed since then are in it;
    ///   · NEVER while no wallet is loaded (the start, the retry and the lock page): the list of friends is empty then, and an empty store would take
    ///     the place of a good one;
    ///   · the wipe of the account DELETES it (<see cref="clear"/>); the last step of the wipe writes a store that says only "deleted"
    ///     (<see cref="setAccountDeleted"/>), until an account is there again.
    /// Before the first write there is no store, and the extension shows the push.
    ///
    /// What is in it: <c>muted</c> has the genuine 1:1 contacts that are muted, by the test of <c>shouldDisplayRawPush</c>, and the senders whose
    /// request the user has declined; never a group or a bot. A push for a message in a group names the sender and not the group, so a muted contact
    /// is silent there too. Names come from <c>displayNameFor</c> and are written ONLY while the switch for the sender's name is on. No text of a
    /// message and no key. The file is left out of the backup of the phone.
    /// The write (build, serialize, temp file, move) runs under ONE lock, so that a slow older write cannot take the place of a newer one, and the
    /// move is one step, so that the extension never reads half a file. Never throws. Never logs an address.
    /// </summary>
    [JsonSerializable(typeof(SPushPrefsShare.Store))]
    internal partial class SPushPrefsStoreContext : JsonSerializerContext { }

    public static class SPushPrefsShare
    {
        /// The App Group, from the Info.plist of the app (the push SDK reads the same key). ⚠ Keep it equal to the group in the entitlements and in the
        /// Info.plist of the extension.
        public static string APP_GROUP => NSBundle.MainBundle.ObjectForInfoDictionary("OneSignal_app_groups_key")?.ToString() ?? string.Empty;
        /// ⚠ Pinned equal to SpixiPushGate.FILE_NAME.
        public const string FILE_NAME = "spixi-push.json";
        /// ⚠ Pinned equal to SpixiPushGate.SCHEMA.
        public const int SCHEMA = 1;

        private static readonly object writeLock = new object();

        /// <summary>The shape the extension parses. Field names are the JSON keys.</summary>
        internal sealed class Store
        {
            public int v { get; set; } = SCHEMA;
            public bool enabled { get; set; } = true;
            public bool senderName { get; set; } = false;
            public List<string> muted { get; set; } = new List<string>();
            public Dictionary<string, string> nicks { get; set; } = new Dictionary<string, string>();
            /// Unix seconds of this write: the log line of the extension gives the AGE of the store.
            public long written { get; set; } = 0;
            /// The random salt of this phone for the tags in the log (see <see cref="traceSalt"/>).
            public string tagSalt { get; set; } = "";
            /// "The account of this phone was deleted": the extension shows no push (<see cref="setAccountDeleted"/>).
            public bool deleted { get; set; } = false;
        }

        /// <summary>The path of the store, or null when this binary may not open the App Group (no entitlement, or the profile does not have the
        /// group). Never throws.</summary>
        public static string? storePath()
        {
            try
            {
                NSUrl? url = NSFileManager.DefaultManager.GetContainerUrl(APP_GROUP);
                string? dir = url?.Path;
                if (string.IsNullOrEmpty(dir)) return null;
                return Path.Combine(dir, FILE_NAME);
            }
            catch (Exception)
            {
                return null;
            }
        }

        /// <summary>Writes the store from the live preferences and friend list. Returns true
        /// when a file was written. Never throws.</summary>
        public static bool sync()
        {
            try
            {
                string? path = storePath();
                if (path == null)
                {
                    return false;
                }
                if (!Node.isRunning)
                {
                    return false;   // no wallet loaded: an empty friend list must not replace the store
                }
                lock (writeLock)
                {
                    if (!Node.isRunning)
                    {
                        return false;   // re-checked INSIDE the lock: a syncLater() task that passed the gate before
                                        // wipeEverything() ran must not rebuild the wiped store from the old roster
                    }
                    Store store = build();
                    store.written = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
                    store.tagSalt = traceSalt();
                    write(path, store);
                    /* ONE line with fixed words for each write: the counts, and the SALTED tags of the muted contacts, never an address (the salt is
                     * in no log). The [SPUSH] line of the extension has the same tag for the sender of a push, so the two logs show if the extension
                     * had that contact as muted. */
                    Logging.info("[SPUSH-APP] store written: enabled=" + store.enabled + " senderName=" + store.senderName
                        + " muted=" + store.muted.Count + " nicks=" + store.nicks.Count
                        + " mutedTags=" + string.Join(",", store.muted.ConvertAll(a => tagOf(store.tagSalt, a)))
                        + " keyLens=" + string.Join(",", store.muted.ConvertAll(a => a.Length))
                        + " mutedNot1to1=" + lastMutedNotOneToOne);
                }
                return true;
            }
            catch (Exception e)
            {
                // The store has addresses, and the text of the exception can repeat one: the type and a cleaned text only.
                Logging.warn("SPushPrefsShare.sync failed: " + e.GetType().Name + ": " + SPIXI.Utils.logSafe(e.Message));
                return false;
            }
        }

        /// Under <see cref="writeLock"/>.
        private static void write(string path, Store store)
        {
            // source-generated: reflection JSON is IL2026 under iOS trimming
            string json = JsonSerializer.Serialize(store, SPushPrefsStoreContext.Default.Store);
            string tmp = path + ".tmp";
            File.WriteAllText(tmp, json);
            File.Move(tmp, path, true);
            excludeFromBackup(path);
        }

        /// <summary>The extension's copy of <c>SNotificationPrefs.accountDeleted</c>, its one caller. true: a store that says only this, after <see cref="clear"/>
        /// (no address, no name). false: the store goes; an account is there again, and the next <see cref="sync"/> writes the full one. Never throws.</summary>
        public static void setAccountDeleted(bool deleted)
        {
            if (!deleted) { clear(); return; }
            try
            {
                string? path = storePath();
                if (path == null) return;
                lock (writeLock) { write(path, new Store { deleted = true, written = DateTimeOffset.UtcNow.ToUnixTimeSeconds() }); }
            }
            catch (Exception e)
            {
                Logging.warn("SPushPrefsShare.setAccountDeleted failed: " + e.GetType().Name);
            }
        }

        /// <summary>Removes the store — the account wipe's step, beside the avatars and the
        /// history. A missing store is the extension's fail-open case. Never throws.</summary>
        public static void clear()
        {
            try
            {
                string? path = storePath();
                if (path == null) return;
                lock (writeLock)
                {
                    if (File.Exists(path)) File.Delete(path);
                    if (File.Exists(path + ".tmp")) File.Delete(path + ".tmp");
                }
            }
            catch (Exception e)
            {
                Logging.warn("SPushPrefsShare.clear failed: " + e.GetType().Name + ": " + SPIXI.Utils.logSafe(e.Message));
            }
        }

        /// <summary>Leaves this one file out of the backup of the phone; an App Group is in it by default. Never throws.</summary>
        private static void excludeFromBackup(string path)
        {
            try
            {
                using NSUrl url = NSUrl.FromFilename(path);
                if (!url.SetResource(NSUrl.IsExcludedFromBackupKey, NSNumber.FromBoolean(true), out NSError err) && err != null) Logging.warn("SPushPrefsShare: backup exclusion failed: " + SPIXI.Utils.logSafe(err.LocalizedDescription));
            }
            catch (Exception e)
            {
                Logging.warn("SPushPrefsShare: backup exclusion threw: " + e.GetType().Name);
            }
        }

        private const string KEY_TRACE_SALT = "push_trace_salt";

        /// <summary>
        /// The random salt of this phone for the tags in the log: made one time and kept in SLocalOnlyStore, a file that is not in the backup, so a
        /// tag stays the same after a restart (an old value in the preferences is moved there). It goes into the App Group store for the extension
        /// and into NO log. Never throws; "" on a failure, and both sides then print "-" and no tag.
        /// </summary>
        private static string traceSalt()
        {
            try
            {
                string salt = SPIXI.Meta.SLocalOnlyStore.getMigrating(KEY_TRACE_SALT);
                if (string.IsNullOrEmpty(salt))
                {
                    salt = Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(16)).ToLowerInvariant();
                    SPIXI.Meta.SLocalOnlyStore.set(KEY_TRACE_SALT, salt);
                }
                return salt;
            }
            catch (Exception)
            {
                return "";
            }
        }

        /// <summary>The same tag as SpixiPushGate.tagOf makes in the extension: the first 6 hex characters of HMAC-SHA256(salt, address). ⚠ Keep the
        /// two equal.</summary>
        internal static string tagOf(string? salt, string? address)
        {
            try
            {
                if (string.IsNullOrEmpty(salt) || string.IsNullOrEmpty(address)) return "-";
                using System.Security.Cryptography.HMACSHA256 h = new System.Security.Cryptography.HMACSHA256(System.Text.Encoding.UTF8.GetBytes(salt));
                byte[] d = h.ComputeHash(System.Text.Encoding.UTF8.GetBytes(address));
                return Convert.ToHexString(d, 0, 3).ToLowerInvariant();
            }
            catch (Exception)
            {
                return "-";
            }
        }

        /// <summary>Fire-and-forget from a UI toggle: the write is a few kilobytes but it is a
        /// file write, and the setters that call this run on the UI thread.</summary>
        public static void syncLater()
        {
            try
            {
                System.Threading.Tasks.Task.Run(() => sync());
            }
            catch (Exception)
            {
                // a failed schedule leaves the previous store — fail-open at the reader
            }
        }

        /* How many friends have a mute but are not in `muted`, because they do not read as a genuine 1:1 contact (a contact with a botInfo, for
         * example). A number for the log line. */
        private static int lastMutedNotOneToOne = 0;

        private static Store build()
        {
            Store store = new Store
            {
                v = SCHEMA,
                enabled = SNotificationPrefs.notificationsEnabled,
                senderName = SNotificationPrefs.showSenderName,
            };
            int notOneToOne = 0;
            List<Friend> friends;
            lock (FriendList.friends)
            {
                friends = new List<Friend>(FriendList.friends);
            }
            foreach (Friend friend in friends)
            {
                string? address = null;
                try { address = friend.walletAddress?.ToString(); } catch (Exception) { }
                if (string.IsNullOrEmpty(address))
                {
                    continue;
                }
                /* the same predicate shouldDisplayRawPush applies before it consults the
                 * per-chat mute: only a GENUINE 1:1 contact's mute travels */
                bool isOneToOne = friend.type != FriendType.Group
                    && !friend.bot
                    && (friend.metaData == null || friend.metaData.botInfo == null);
                if (isOneToOne && SNotificationPrefs.isContactMuted(address))
                {
                    store.muted.Add(address);
                }
                else if (!isOneToOne && SNotificationPrefs.isContactMuted(address))
                {
                    notOneToOne++;
                }
                if (store.senderName)
                {
                    string name = SNotificationPrefs.displayNameFor(friend);
                    if (!string.IsNullOrEmpty(name))
                    {
                        store.nicks[address] = name;
                    }
                }
            }
            /* A sender whose request was DECLINED is no friend, so the loop above does not find that sender: the address goes into the muted set too,
             * and the extension treats a push of that sender like one of a muted chat. */
            foreach (string ignored in SRequestIgnore.list())
            {
                if (!store.muted.Contains(ignored)) store.muted.Add(ignored);
            }
            lastMutedNotOneToOne = notOneToOne;
            return store;
        }
    }
}
