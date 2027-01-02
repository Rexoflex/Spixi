using Foundation;
using System;
using System.Collections.Generic;
using System.IO;
using System.Text.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Serialization;
using UserNotifications;

namespace OneSignalNotificationServiceExtension
{
    /// <summary>
    /// THE PUSH GATE OF THE iPHONE, in the extension: the counterpart of Android's <c>SPushService.decidePush</c>.
    ///
    /// It runs in the PROCESS of the extension: no node, no <c>FriendList</c>, no <c>Preferences</c>. All that it may know comes from ONE file that
    /// the app writes into the App Group (<c>Spixi/Platforms/iOS/SPushPrefsShare.cs</c>): the switch for all notifications, the one for the sender's
    /// name, the muted senders and the names. <see cref="Store"/> is its shape.
    ///
    /// An extension may CHANGE a notification but not cancel it (docs/ios-nse-spec.md). So a muted push gets EMPTY content: no title, no text, no
    /// subtitle, no sound, no change of the number. Every other push with a sender keeps the text of OneSignal. It gets a thread for each SENDER (the
    /// push names the sender only, so a message in a group stands under its author) and, ONLY when the switch is on, the name of the sender as the
    /// title.
    ///
    /// An error SHOWS the push: when the store is missing, cannot be read or is from a newer app, the push comes as OneSignal sent it, with the
    /// thread id. There is NO store before the app has written the first one. A lost message is worse than one notification too many. Nothing here
    /// logs an address.
    /// </summary>
    [JsonSerializable(typeof(SpixiPushGate.Store))]
    internal partial class SpixiPushStoreContext : JsonSerializerContext { }

    public static class SpixiPushGate
    {
        /// The App Group both bundles are entitled to, from the Info.plist of this extension (the push SDK reads the same key). ⚠ Keep it equal to the group in the
        /// entitlements and in the Info.plist of the app. No key = no store, and the push is shown.
        public static string APP_GROUP => NSBundle.MainBundle.ObjectForInfoDictionary("OneSignal_app_groups_key")?.ToString() ?? string.Empty;
        /// The file name inside the group container. ⚠ Pinned equal to SPushPrefsShare.FILE_NAME.
        public const string FILE_NAME = "spixi-push.json";
        /// The store's schema version. A store with a HIGHER version is treated as absent.
        public const int SCHEMA = 1;

        public enum Action
        {
            /// Rewrite to empty content and deliver without OneSignal (a muted push earns no receipt).
            Suppress,
            /// No readable sender: our own neutral text, delivered without OneSignal.
            Neutral,
            /// Deliver through OneSignal, with the thread id and (when the switch is on) the name set first.
            Show,
        }

        public readonly struct Verdict
        {
            public readonly Action action;
            /// The title to set, or null to keep OneSignal's.
            public readonly string? senderName;
            /// The thread identifier to set, or null to leave it.
            public readonly string? thread;
            public Verdict(Action action, string? senderName, string? thread)
            {
                this.action = action; this.senderName = senderName; this.thread = thread;
            }
        }

        /// The shared store, as the app writes it. Unknown fields are ignored; a missing field has the value that stands here.
        public sealed class Store
        {
            public int v { get; set; } = 0;
            public bool enabled { get; set; } = true;
            public bool senderName { get; set; } = false;
            public List<string> muted { get; set; } = new List<string>();
            public Dictionary<string, string> nicks { get; set; } = new Dictionary<string, string>();
            /// When the app wrote this store, in Unix seconds (0 = the store has no such field). The log line gives the AGE of the store.
            public long written { get; set; } = 0;
            /// The random salt of this phone, made one time by the app. The log line has a SALTED TAG of the address of a push (see
            /// <see cref="tagOf"/>), never the address; the log of the app has the same tags for the muted contacts, so the two can be compared.
            public string tagSalt { get; set; } = "";
            /// The app deleted the account of this phone (SPushPrefsShare.setAccountDeleted): no push is shown. Missing = false.
            public bool deleted { get; set; } = false;
        }

        /// <summary>The path of the store, or null when this binary may not open the App Group (no entitlement, or the sandbox refuses it). Never
        /// throws.</summary>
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

        /// <summary>Reads the store. Null when it is not there, cannot be read, or is newer than this reader: the push is shown then. Never
        /// throws.</summary>
        public static Store? load()
        {
            try
            {
                string? path = storePath();
                if (path == null || !File.Exists(path)) return null;
                return parse(File.ReadAllText(path));
            }
            catch (Exception)
            {
                return null;
            }
        }

        /// <summary>The parse on its own, so a test can feed it text. Never throws.</summary>
        public static Store? parse(string? json)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(json)) return null;
                // source-generated: reflection JSON is IL2026 under iOS trimming, and this project
                // treats warnings as errors
                Store? s = JsonSerializer.Deserialize(json, SpixiPushStoreContext.Default.Store);
                if (s == null || s.v > SCHEMA) return null;
                s.muted ??= new List<string>();
                s.nicks ??= new Dictionary<string, string>();
                return s;
            }
            catch (Exception)
            {
                return null;
            }
        }

        /// <summary>
        /// The address of the sender, which OneSignal carries as additional data. On the iPhone it stands at <c>custom → a → fa</c>; a <c>fa</c> at
        /// the top is taken too. Null when it is missing or cannot be read (see <see cref="decide"/>). Never throws.
        /// </summary>
        public static string? readFa(NSDictionary? userInfo)
        {
            try
            {
                if (userInfo == null) return null;
                /* `out var`: the type of this parameter is `NSObject?` in some versions of the binding and `NSObject` in others, and a written type
                 *   gives a warning in one of them; warnings are errors in this project. */
                if (userInfo.TryGetValue(new NSString("custom"), out var custom) && custom is NSDictionary customDict
                    && customDict.TryGetValue(new NSString("a"), out var a) && a is NSDictionary aDict
                    && aDict.TryGetValue(new NSString("fa"), out var faNested))
                {
                    string? nested = faNested?.ToString();
                    if (!string.IsNullOrEmpty(nested)) return nested;
                }
                if (userInfo.TryGetValue(new NSString("fa"), out var faFlat))
                {
                    string? flat = faFlat?.ToString();
                    if (!string.IsNullOrEmpty(flat)) return flat;
                }
                return null;
            }
            catch (Exception)
            {
                return null;
            }
        }

        /// <summary>
        /// The decision, as <c>SNotificationPrefs.shouldDisplayRawPush</c> makes it, as far as another process can: first a deleted account and the
        /// switch for all notifications; no address that we can read → our own neutral text; a sender in <c>muted</c> → empty; everything else →
        /// shown.
        /// <c>muted</c> has the genuine 1:1 contacts that are muted, and the senders whose request the user has declined; never a group or a bot.
        /// <c>fa</c> is the SENDER, also in a push for a message in a group, and the push does not name the group. So a muted contact is silent in
        /// groups too, and the mute of a group is not known here. Android decides the same when it has no contact list. Never throws; no state, so a
        /// test can call it with any store.
        /// </summary>
        public static Verdict decide(Store? store, string? fa)
        {
            try
            {
                if (store != null && (store.deleted || !store.enabled)) return new Verdict(Action.Suppress, null, null);
                if (fa == null || !looksLikeAddress(fa)) return new Verdict(Action.Neutral, null, null);
                if (store == null) return new Verdict(Action.Show, null, fa);
                if (store.muted != null && store.muted.Contains(fa)) return new Verdict(Action.Suppress, null, null);
                string? name = null;
                if (store.senderName && store.nicks != null && store.nicks.TryGetValue(fa, out string? nick) && !string.IsNullOrEmpty(nick))
                {
                    name = nick;
                }
                return new Verdict(Action.Show, name, fa);
            }
            catch (Exception)
            {
                return new Verdict(Action.Show, null, fa);
            }
        }

        /// <summary>
        /// A muted push: title, subtitle, text and sound are emptied, the number stays as it is (null = do not touch it), and the level is passive
        /// with no relevance: when iOS shows the empty row, it must not break through a Focus or stand above real rows.
        /// ⚠ Each field of the content that a user can see or hear must be emptied here: one that is left out is shown. ⚠ <c>Passive2</c>, not
        /// <c>Passive</c>: the first one has a wrong number in the binding and is obsolete.
        /// </summary>
        public static void empty(UNMutableNotificationContent content)
        {
            content.Title = string.Empty;
            content.Subtitle = string.Empty;
            content.Body = string.Empty;
            content.Sound = null;
            content.Badge = null;
            try { content.InterruptionLevel = UNNotificationInterruptionLevel.Passive2; content.RelevanceScore = 0; } catch (Exception) { /* pre-15 runtime: the fields do not exist; the text is already gone */ }
        }

        /// <summary>The shape of an Ixian address: 40 to 100 characters of the base58 alphabet. This process has no Ixian code, so the checksum is
        /// not tested.</summary>
        public static bool looksLikeAddress(string fa)
        {
            if (fa.Length < 40 || fa.Length > 100) return false;
            foreach (char c in fa) if ("123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz".IndexOf(c) < 0) return false;
            return true;
        }

        /// <summary>Our own words in place of what the push carries: its text, picture, buttons and link go. Only the id of the push stays in the
        /// user info (custom → i): with it the SDK still hands a push that comes while the app is open to the app, which fetches the messages. A tap opens Spixi and
        /// nothing else. The sound and the number stay as they came.</summary>
        public static void neutral(UNMutableNotificationContent content)
        {
            content.Title = "Spixi";
            content.Subtitle = string.Empty;
            content.Body = "New Message";
            content.Attachments = new UNNotificationAttachment[0];
            content.CategoryIdentifier = string.Empty;
            content.UserInfo = content.UserInfo?.TryGetValue(new NSString("custom"), out var custom) == true && custom is NSDictionary all && all.TryGetValue(new NSString("i"), out var id) && id != null
                ? NSDictionary.FromObjectAndKey(NSDictionary.FromObjectAndKey(id, new NSString("i")), new NSString("custom")) : new NSDictionary();
        }

        /// <summary>
        /// The log of the extension. <c>Console.WriteLine</c> from this process does not reach the log of the phone: so <c>os_log</c>
        /// (<c>CoreFoundation.OSLog</c>, which writes the text as public), under ONE subsystem and category for the filter of Console.app. The words
        /// are FIXED: a caller gives only words and numbers of this file, never an address, a name or the thread id (it IS an address). Never throws.
        /// </summary>
        public const string LOG_SUBSYSTEM = "com.ixilabs.spixi.push";
        public const string LOG_CATEGORY = "spush";
        /* The FULL name is needed: Microsoft.iOS has a global namespace `OSLog` too, and C# looks there before it looks at the `using` lines. A bare
         * `OSLog` does not compile. */
        private static global::CoreFoundation.OSLog? log;
        public static void write(string line)
        {
            try
            {
                log ??= new global::CoreFoundation.OSLog(LOG_SUBSYSTEM, LOG_CATEGORY);
                log.Log(global::CoreFoundation.OSLogLevel.Default, line);
            }
            catch (Exception)
            {
                try { Console.WriteLine(line); } catch (Exception) { }
            }
        }

        /// <summary>
        /// A SALTED TAG of an address: the first 6 hex characters of HMAC-SHA256(salt, address). The salt stands only in the App Group store and in a
        /// file of the app, never in a log. SPushPrefsShare.tagOf makes the same tag, so the log of the app and the one of the extension name a
        /// contact alike. ⚠ Keep the two equal. "-" when one of the two values is missing. Never throws.
        /// </summary>
        public static string tagOf(string? salt, string? address)
        {
            try
            {
                if (string.IsNullOrEmpty(salt) || string.IsNullOrEmpty(address)) return "-";
                using HMACSHA256 h = new HMACSHA256(Encoding.UTF8.GetBytes(salt));
                byte[] d = h.ComputeHash(Encoding.UTF8.GetBytes(address));
                return Convert.ToHexString(d, 0, 3).ToLowerInvariant();
            }
            catch (Exception)
            {
                return "-";
            }
        }

        /// <summary>
        /// ONE line with fixed words for each push: was there a store, its AGE and its number of muted contacts, did the push have an address, where
        /// the store has that address (<c>muted</c> / <c>nick</c> = it has a name and no mute / <c>none</c>), its salted tag, and the decision. Never
        /// the address, never a name. Never throws.
        /// </summary>
        public static void trace(Store? store, string? fa, Verdict verdict)
        {
            try
            {
                string hit = "none";
                if (store != null && !string.IsNullOrEmpty(fa))
                {
                    if (store.muted != null && store.muted.Contains(fa)) hit = "muted";
                    else if (store.nicks != null && store.nicks.ContainsKey(fa)) hit = "nick";
                }
                string age = "-";
                if (store != null && store.written > 0)
                {
                    age = Math.Max(0, DateTimeOffset.UtcNow.ToUnixTimeSeconds() - store.written).ToString();
                }
                write("[SPUSH] store=" + (store != null ? "ok" : "none")
                    + " age=" + age
                    + " muted=" + (store?.muted?.Count ?? 0)
                    + " fa=" + (string.IsNullOrEmpty(fa) ? "none" : "present")
                    + " faLen=" + (fa?.Length ?? 0)
                    + " hit=" + hit
                    + " tag=" + tagOf(store?.tagSalt, fa)
                    + " verdict=" + verdict.action
                    + " name=" + (string.IsNullOrEmpty(verdict.senderName) ? "no" : "yes")
                    + " thread=" + (string.IsNullOrEmpty(verdict.thread) ? "no" : "yes"));
            }
            catch (Exception) { }
        }

        /// <summary>
        /// The thread id of the content that goes to the FINAL handler, against the one that the gate has set: <c>kept</c> (the same), <c>lost</c>
        /// (empty, set again), <c>changed</c> (another one, set again), <c>none</c> (the gate has set none). The ids are compared and never printed.
        /// A test runs it.
        /// </summary>
        public static string threadState(string? want, string? had)
        {
            if (string.IsNullOrEmpty(want)) return "none";
            if (had == want) return "kept";
            return string.IsNullOrEmpty(had) ? "lost" : "changed";
        }

        /// <summary>Applies a Show verdict's thread and name to the content. Never throws.</summary>
        public static void apply(UNMutableNotificationContent content, Verdict verdict)
        {
            try
            {
                if (!string.IsNullOrEmpty(verdict.thread)) content.ThreadIdentifier = verdict.thread;
                if (!string.IsNullOrEmpty(verdict.senderName)) content.Title = verdict.senderName;
            }
            catch (Exception)
            {
                // a failed decoration leaves OneSignal's own content — the fail-open side
            }
        }
    }
}
