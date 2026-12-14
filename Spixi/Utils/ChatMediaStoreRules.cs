/* The store engine of the chat media cache: a 320 px chat thumbnail and a voice message's "<durMs>|<40 peaks>" are
 * made once and kept in the app's cache area, so the next open reads them instead of decoding the photo or the Opus
 * clip again. Pure .NET (System.IO + SHA-256; no MAUI, no Core type): the harness runs every rule on a temp folder
 * (scripts/csh/ChatMediaStoreTests.cs). The MAUI glue is ChatMediaStore.cs; the callers are
 * SingleChatPage.chatThumbFor / voiceInfoFor.
 *
 * THE RULES (CLAUDE.md "C# touches no risky parts"):
 *   1. NAMES: C# names every file from its own values, hashed:
 *        <root>/<acct16>/<chat16>/<msg64>.t1|.v1
 *        acct16 = hex of the first 8 bytes of SHA-256("spixi-media-acct:" + own primary address)
 *        chat16 = hex of the first 8 bytes of SHA-256("spixi-media-chat:" + acct16 + ":" + chat address)
 *        msg64  = hex of SHA-256("spixi-media-msg:" + chat16 + ":" + idHex + ":" + kind)
 *      A message id is sender-chosen bytes: it is only hashed into a name (lower-case hex, so no case twin on a
 *      case-blind disk). No name, path or id from the WebView or the network is used as text in a path. The root is
 *      one folder of its own (RootFolderName); nothing outside it is written or deleted.
 *   2. NEVER STALE, NEVER FOREIGN: each file starts with a header
 *        magic "SPM1" · kind · SHA-256 of the key text · source tag · payload length · SHA-256 of the payload
 *      The key text is `acct|chat|idHex|kind|sourceVersion|dim` (kind "t1" / "v1"; dim 320 px / 40 bars).
 *      sourceVersion is `fullPath|size|mtimeTicks` for a file (fileVersion) and `t|length|SHA-256 of the text` for an
 *      inline voice row (inlineVersion). A free text is hashed by its UTF-16 code units: one text, one hash. So a
 *      changed source, another account's or chat's file under the right name, or two rows with the same id but other
 *      files all give another key hash: a miss. A read checks every header field and the payload's own shape (a
 *      thumbnail: <= ThumbMaxBytes, starts FF D8 FF; peaks: peaksInfoOk). Any mismatch is a miss and the file is
 *      deleted; a missing file is a plain miss, and any other read fault (a failed open too) deletes the file. A file
 *      shorter than a header, or a FIFO, a device or a socket under a store name (.NET reports these as plain files
 *      of length 0), is never opened or read, since the open of a FIFO waits for a writer: a get takes it for a file
 *      that fails the checks (it is deleted), the header scan skips it (it stays). A FIFO swapped in between that
 *      length look and the open still makes the open wait (.NET has no open that never waits). The
 *      payload hash catches a torn write; the source tag (16 bytes of SHA-256("spixi-media-src:" + acct16 + ":" +
 *      full path), zeros for an inline row) lets deleteSource remove the previews of a deleted file without knowing
 *      its message.
 *   3. WRITES: a C#-named temp file in the same folder (<32 hex>.tmp, never read), then a move over the final name.
 *      A failed write leaves no file that passes the read checks. Writes and deletes run under ONE lock, but for the
 *      tree delete of a folder renamed into the trash, the source scan, wipeKind's walk and the removal of a failed
 *      put's own temp file.
 *   4. DELETES: deleteMessage (both kinds of one message), deleteChat (the chat's folder), deleteSource, wipe (the
 *      whole root), wipeKind (every file of one kind), sweepOrphans (what no delete path named). A folder leaves by
 *      ONE rename under the lock (to a trash name of C#'s own inside the root); the tree delete runs off the caller's
 *      thread (the sweep, which runs off it already, deletes its trees in line). No listing, write, rename or delete
 *      follows a link (a reparse point): each looks at the folders it acts in (up to the root, never above it) right
 *      before it acts. A put looks after its count and prune, again before its move, and before a failed put removes
 *      its temp; each delete, rename or folder removal of a count, a prune, the source scan, wipeKind, a sweep, a wipe
 *      and a tree delete looks after the listing it acts on; a get, a discard, a message delete and a chat delete look
 *      at their check under the lock. What stays possible is a link that appears between that look and the act itself
 *      (.NET has no open, rename or delete relative to a folder). Each folder is listed
 *      whole and on its own before anything in it is renamed or deleted; a folder that left after its parent was
 *      listed has no entries and never ends the listing of the others. What a sweep or a wipe renamed is
 *      tree-deleted however it ended.
 *   5. GENERATIONS: a put that was being made when a delete ran must not put the file back, however late it comes.
 *      Every delete draws a new number from ONE growing counter (seq): a chat's number (deleteChat, deleteMessage, the
 *      chat sweep) or the account's (deleteSource, wipe, wipeKind, the sweep of an account folder); a chat's
 *      generation is the greater of the two. The caller reads it before it decodes and hands it back with the put; a
 *      put (and the caller's memory entry, through ifCurrent) is refused when the number moved. No clock is read for this.
 *      A deleted message is also remembered by name (bounded, for the process), so a job that starts after the delete
 *      is refused too.
 *   6. BOUND: at most MaxFilesPerAccount files and MaxBytesPerAccount bytes in an account folder. A write that would
 *      pass either runs the prune first: every file that is not a store name goes when its write time is older than
 *      StrayMinAgeMs or in the future (a temp a kill left), then the oldest store files (write time, then name) until
 *      PruneKeep files and PruneKeepBytes bytes are left. The count is taken when it is not known (at the first
 *      put, and after a delete that marks it unknown) and kept in step.
 *   7. NOTHING ELSE: no log line (no path, name, id or address can leak), no network, nothing new crosses the bridge.
 *      Every store operation never throws (the pure text and header rules expect the well-formed inputs their
 *      callers pass).
 * A change of what the thumbnail maker (SThumbnail.makeJpeg) or the peaks maker emits must bump KindThumbText /
 * KindPeaksText (and so the file extension): Android keeps the cache over an app update. */
using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

namespace SPIXI
{
    /** A small thread-safe LRU: a hit moves the entry to the fresh end; over the capacity the oldest entry goes. */
    public sealed class ChatMediaLru<TKey, TValue> where TKey : notnull
    {
        private readonly int capacity;
        private readonly Dictionary<TKey, LinkedListNode<(TKey key, TValue value)>> map;
        private readonly LinkedList<(TKey key, TValue value)> order = new();   // First = the freshest

        public ChatMediaLru(int capacity, IEqualityComparer<TKey>? comparer = null)
        {
            this.capacity = Math.Max(1, capacity);
            map = new(comparer);
        }

        public int count { get { lock (order) { return map.Count; } } }

        /** true = held (the value may itself be null: "known to have none"); the entry is now the freshest. */
        public bool tryGet(TKey key, out TValue value)
        {
            lock (order)
            {
                if (key != null && map.TryGetValue(key, out var node))
                {
                    order.Remove(node);
                    order.AddFirst(node);
                    value = node.Value.value;
                    return true;
                }
            }
            value = default!;
            return false;
        }

        /** Insert or replace; the entry is the freshest; over the capacity the oldest entries go. */
        public void put(TKey key, TValue value)
        {
            if (key == null) return;
            lock (order)
            {
                if (map.Remove(key, out var had)) { order.Remove(had); }
                map[key] = order.AddFirst((key, value));
                while (map.Count > capacity && order.Last != null)
                {
                    map.Remove(order.Last.Value.key);
                    order.RemoveLast();
                }
            }
        }

        public void clear() { lock (order) { map.Clear(); order.Clear(); } }
    }

    /** "This key had no preview" (the decoder gave nothing), remembered for at most keepMs and never refreshed: a hit
     *  does not move the time, and a second note of a key that is still held does not either. So a decode that failed
     *  for a passing reason (memory, a file still being written) is tried again after keepMs at the latest. The caller
     *  passes the time (milliseconds that never go back: Environment.TickCount64). Bounded; thread-safe. */
    public sealed class ChatMediaMisses
    {
        private readonly int capacity;
        private readonly long keepMs;
        private readonly Dictionary<string, long> notedAt = new(StringComparer.Ordinal);

        public ChatMediaMisses(int capacity, long keepMs)
        {
            this.capacity = Math.Max(1, capacity);
            this.keepMs = Math.Max(1, keepMs);
        }

        public int count { get { lock (notedAt) { return notedAt.Count; } } }

        private bool live(long at, long nowMs)
        {
            long age = nowMs - at;
            return age >= 0 && age < keepMs;
        }

        /** true = this key failed less than keepMs ago: do not decode it again yet. An entry whose time is over goes. */
        public bool has(string? key, long nowMs)
        {
            if (key == null) return false;
            lock (notedAt)
            {
                if (!notedAt.TryGetValue(key, out long at)) return false;
                if (live(at, nowMs)) return true;   // not refreshed: the time of the failure stays
                notedAt.Remove(key);
                return false;
            }
        }

        /** The decoder gave nothing for this key, now. A key that is still held keeps its first time. */
        public void note(string? key, long nowMs)
        {
            if (key == null) return;
            lock (notedAt)
            {
                if (notedAt.TryGetValue(key, out long at) && live(at, nowMs)) return;
                notedAt.Remove(key);
                if (notedAt.Count >= capacity)
                {
                    // bounded: the entries whose time is over go; still full, the oldest one
                    List<string> over = new();
                    string? oldest = null;
                    long oldestAt = long.MaxValue;
                    foreach (var kv in notedAt)
                    {
                        if (!live(kv.Value, nowMs)) { over.Add(kv.Key); }
                        else if (kv.Value < oldestAt) { oldestAt = kv.Value; oldest = kv.Key; }
                    }
                    foreach (string k in over) { notedAt.Remove(k); }
                    if (notedAt.Count >= capacity && oldest != null) { notedAt.Remove(oldest); }
                }
                notedAt[key] = nowMs;
            }
        }

        public void clear() { lock (notedAt) { notedAt.Clear(); } }
    }

    public sealed class ChatMediaStoreRules
    {
        public const string RootFolderName = "spixi-media1";
        public const char KindThumb = 't';
        public const char KindPeaks = 'v';
        public const string KindThumbText = "t1";   // in the key text and the name hash; the extension is "." + this
        public const string KindPeaksText = "v1";
        public const string TempExtension = ".tmp";

        public const int ThumbPx = 320;                    // = SingleChatPage.ChatThumbPx (the caller refuses the store when they differ)
        public const int ThumbMaxBytes = 64 * 1024;        // = SingleChatPage.ChatThumbMaxBytes
        public const int PeaksMaxBytes = 4096;
        public const int MaxFilesPerAccount = 4096;
        public const int PruneKeep = 3072;                 // what a prune leaves: the next 1024 writes need no prune
        public const long MaxBytesPerAccount = 64L * 1024 * 1024;   // 4096 files of 64 KB would be 268 MB: the folder is bounded in bytes too
        public const long PruneKeepBytes = 48L * 1024 * 1024;       // what a prune leaves in bytes
        public const int MemoryThumbs = 128;               // the page's memory LRU (JPEG bytes)
        public const int MemoryPeaks = 256;                // the page's memory LRU of "<durMs>|<csv>" texts kept by the store's key
        public const int MemoryMisses = 256;               // keys whose decode gave nothing (ChatMediaMisses)
        public const long MissKeepMs = 2 * 60 * 1000;      // each remembered for at most this long, never refreshed
        public const long NoGeneration = -1;               // "no store / no such chat": a put that carries it is refused
        public const string TrashPrefix = "del-";          // <root>/del-<32 hex>: a folder on its way out (C#'s own name)
        public const long StrayMinAgeMs = 10 * 60 * 1000;  // a file that is not a store name is left alone while this young (a write in flight)
        private const int DeadNamesMax = 4096;
        private const int ChatGensMax = 1024;
        private const int MaxIdHexChars = 128;
        private const int MaxAddressChars = 128;
        private const int MaxVersionChars = 8192;

        // the header
        public const int MagicAt = 0, KindAt = 4, KeyHashAt = 5, SourceTagAt = 37, LengthAt = 53, PayloadHashAt = 57, HeaderLength = 89;
        private static readonly byte[] magic = { (byte)'S', (byte)'P', (byte)'M', (byte)'1' };

        /** ONE lock for every write and delete of every store instance (a wipe is root-wide; an instance is per account). */
        private static readonly object writeLock = new object();
        /** The ONE counter every generation is drawn from (under writeLock). It only grows, so two deletes never write the
         *  same number, and "the greater of the chat's and the account's" names the last delete that concerns a chat. */
        private static long seq = 0;

        public readonly string root;          // the store root (full path; its leaf is RootFolderName)
        public readonly string account;       // the own primary address, as text
        public readonly string accountFolder; // acct16
        private readonly string accountDir;
        private readonly int maxFiles, pruneKeep;
        private readonly long maxBytes, pruneKeepBytes;

        /** What the process knows of ONE account folder, shared by every instance over that folder (under writeLock). */
        private sealed class State
        {
            public int fileCount = -1;   // files in the account folder; -1 = not counted yet
            public long byteCount = 0;   // and their bytes (valid while fileCount >= 0)
            /* the two generation stores are written under writeLock and read without it (generation(): Volatile + a
             * concurrent table), so a read never waits for the disk work the lock is held across */
            public long floor;           // the account's generation (a number of seq): no chat of it is older than this
            public readonly ConcurrentDictionary<string, long> chatGen = new(StringComparer.Ordinal);   // chat16 → the chat's own generation
            public volatile bool evicted;   // dropped from `states`: an instance that still holds it asks for the folder's state again
            public readonly HashSet<string> deadNames = new(StringComparer.Ordinal);   // "<chat16>/<file name>" of deleted messages
            public readonly Queue<string> deadNamesOrder = new();
        }

        private const int StatesMax = 64;   // the app has one account folder per process; the harness makes many
        private static readonly Dictionary<string, State> states = new(StringComparer.Ordinal);   // account folder path → its state (under writeLock)
        private volatile State st;   // written under writeLock (state()); read without it by generation()

        /** The state of one account folder, made on first use with a NEW account generation. Over StatesMax every state is
         *  dropped AND marked: its holders come here again, and the new state's generation is above every number handed
         *  out before, so a put that carries an old one is refused. Under writeLock. */
        private static State stateOf(string accountDir)
        {
            if (states.TryGetValue(accountDir, out State? had)) return had;
            if (states.Count >= StatesMax)
            {
                foreach (State s in states.Values) { s.evicted = true; }
                states.Clear();
            }
            had = new State();
            Volatile.Write(ref had.floor, ++seq);
            return states[accountDir] = had;
        }

        /** This instance's state. Under writeLock. */
        private State state()
        {
            if (st.evicted) { st = stateOf(accountDir); }
            return st;
        }

        private ChatMediaStoreRules(string root, string account, int maxFiles, int pruneKeep, long maxBytes, long pruneKeepBytes)
        {
            this.root = root;
            this.account = account;
            accountFolder = accountFolderOf(account);
            accountDir = Path.Combine(root, accountFolder);
            this.maxFiles = maxFiles;
            this.pruneKeep = pruneKeep;
            this.maxBytes = maxBytes;
            this.pruneKeepBytes = pruneKeepBytes;
            lock (writeLock) { st = stateOf(accountDir); }
        }

        /** A store over `root` for the account `account` (the own primary address as text); null = refused (a root that
         *  is not a rooted path ending in RootFolderName, an account that is not plain letters and digits). Creates nothing. */
        public static ChatMediaStoreRules? open(string? root, string? account)
            => openWith(root, account, MaxFilesPerAccount, PruneKeep, MaxBytesPerAccount, PruneKeepBytes);

#if SPIXI_CSH
        /** The harness's door (compiled only into scripts/csh): small bounds, so the prune runs on a handful of files. */
        public static ChatMediaStoreRules? open(string? root, string? account, int maxFiles, int pruneKeep, long maxBytes = MaxBytesPerAccount, long pruneKeepBytes = PruneKeepBytes)
            => openWith(root, account, maxFiles, pruneKeep, maxBytes, pruneKeepBytes);

        /** The harness's door: what runs "off the caller's thread" (null = the app's own way, a pool task). */
        internal static Action<Action>? harnessLater;

        /** The harness's door: called with a folder's full path right after that folder was listed (entriesOf), so a test
         *  can take a chat folder away, or put a link in its place, between the listing and the scan. true = "this
         *  listing broke off" (the caller is told: not whole); an exception it throws stands for a fault the caller of the
         *  listing sees. */
        internal static Func<string, bool>? harnessListed;

        /** The harness's door: called with the chat folder's full path between a put's temp write and its move. Private,
         *  so the type's non-private members (what the differential test compares) stay as they are; the test sets it by
         *  reflection. */
        private static Action<string>? harnessBeforeMove;
#endif

        private static ChatMediaStoreRules? openWith(string? root, string? account, int maxFiles, int pruneKeep, long maxBytes, long pruneKeepBytes)
        {
            try
            {
                string? full = storeRootOf(root);
                return full == null || !isAddressText(account) || maxFiles < 2 || pruneKeep < 1 || pruneKeep >= maxFiles
                    || pruneKeepBytes < 1 || pruneKeepBytes >= maxBytes ? null : new ChatMediaStoreRules(full, account!, maxFiles, pruneKeep, maxBytes, pruneKeepBytes);
            }
            catch { return null; }   // never throws: a store that cannot open is no store
        }

        /** Run `work` off the caller's thread (a tree delete, a header scan). `work` never throws. */
        private static void later(Action work)
        {
#if SPIXI_CSH
            Action<Action>? h = harnessLater;
            if (h != null) { h(work); return; }
#endif
            try { Task.Run(work); }
            catch
            {
                try { work(); } catch { }   // no pool: here and now, so the work is never dropped; it has no one to tell
            }
        }

        /** Off the caller's thread, for the glue (the orphan sweep). */
        internal static void runLater(Action work) => later(() => { try { work(); } catch { } });   // best effort: off the caller's thread there is no one to tell, and the store logs nothing

        // names and keys (pure)

        /** The full path of a store root, or null: only a ROOTED path whose last part is exactly RootFolderName (a wipe
         *  deletes this folder with everything in it, so nothing else may ever be taken for it). */
        public static string? storeRootOf(string? root)
        {
            try
            {
                if (!Path.IsPathRooted(root)) return null;   // null and empty are not rooted
                string full = Path.TrimEndingDirectorySeparator(Path.GetFullPath(root));
                return string.Equals(Path.GetFileName(full), RootFolderName, StringComparison.Ordinal) ? full : null;
            }
            catch { return null; }   // never throws: a path the OS refuses is no store root
        }

        /** An address as text: 1–128 ASCII letters and digits (base58 is a part of that), so it can never carry the key
         *  text's separator, a path character or a line break. */
        public static bool isAddressText(string? s)
        {
            if (string.IsNullOrEmpty(s) || s.Length > MaxAddressChars) return false;
            foreach (char c in s)
            {
                if (!char.IsAsciiLetterOrDigit(c)) return false;
            }
            return true;
        }

        /** C#'s message id text (Crypto.hashToString: lower-case hex) in lower case, or null (not 1–128 hex digits). */
        public static string? idHexOf(string? idHex)
        {
            if (string.IsNullOrEmpty(idHex) || idHex.Length > MaxIdHexChars) return null;
            foreach (char c in idHex)
            {
                if (!char.IsAsciiHexDigit(c)) return null;
            }
            return idHex.ToLowerInvariant();
        }

        /** The message id bytes as the text Crypto.hashToString gives (two lower-case hex digits per byte); null = no id. */
        public static string? idHexOfBytes(byte[]? id)
            => id == null || id.Length == 0 || id.Length * 2 > MaxIdHexChars ? null : hex(id, id.Length);

        public static string? kindTextOf(char kind) => kind == KindThumb ? KindThumbText : kind == KindPeaks ? KindPeaksText : null;

        /** The key's last field: what the payload was made for (the thumbnail edge · the number of bars). */
        public static int dimOf(char kind) => kind == KindThumb ? ThumbPx : VoiceCodec.PeakCount;

        private static string hex(byte[] bytes, int count) { return Convert.ToHexString(bytes, 0, count).ToLowerInvariant(); }

        private static byte[] sha(string text) { return SHA256.HashData(Encoding.UTF8.GetBytes(text)); }

        /** The hash of a text by its UTF-16 code units: one text = one hash, whatever it holds (a peer's text can hold a
         *  lone surrogate, which a UTF-8 encoder would replace: two texts, one hash). */
        private static byte[] shaOfChars(string text) => SHA256.HashData(MemoryMarshal.AsBytes(text.AsSpan()));

        public static string accountFolderOf(string account) { return hex(sha("spixi-media-acct:" + account), 8); }

        public static string chatFolderOf(string accountFolder, string chat) { return hex(sha("spixi-media-chat:" + accountFolder + ":" + chat), 8); }

        /** "<64 hex>.t1" / "<64 hex>.v1"; idHex is already idHexOf's output. */
        public static string fileNameOf(string chatFolder, string idHex, char kind)
        {
            string kt = kindTextOf(kind)!;
            return hex(sha("spixi-media-msg:" + chatFolder + ":" + idHex + ":" + kt), 32) + "." + kt;
        }

        /** Is `name` a name this store gives (64 lower-case hex digits + ".t1" / ".v1")? */
        public static bool isStoreName(string? name)
        {
            if (name == null || name.Length != 64 + 3 || name[64] != '.') return false;
            string ext = name.Substring(65);
            if (ext != KindThumbText && ext != KindPeaksText) return false;
            for (int i = 0; i < 64; i++)
            {
                if (!char.IsAsciiHexDigitLower(name[i])) return false;
            }
            return true;
        }

        /** `acct|chat|idHex|kind|sourceVersion|dim`, or null (an input the store refuses). Only sourceVersion can hold the
         *  separator; the four fields before it and the one after it cannot, so two different inputs never give one text. */
        public static string? keyText(string? account, string? chat, string? idHex, char kind, string? sourceVersion)
        {
            string? id = idHexOf(idHex);
            string? kt = kindTextOf(kind);
            return !isAddressText(account) || !isAddressText(chat) || id == null || kt == null || string.IsNullOrEmpty(sourceVersion) || sourceVersion.Length > MaxVersionChars
                ? null : account + "|" + chat + "|" + id + "|" + kt + "|" + sourceVersion + "|" + dimOf(kind).ToString(CultureInfo.InvariantCulture);
        }

        /** The source version of a FILE: the full path, the size, the write time (the key of the page's own thumbnail cache). */
        public static string fileVersion(string fullPath, long length, long lastWriteUtcTicks)
            => fullPath + "|" + length.ToString(CultureInfo.InvariantCulture) + "|" + lastWriteUtcTicks.ToString(CultureInfo.InvariantCulture);

        /** The source version of an INLINE voice row: "t|<length>|<SHA-256 hex of the text>". Never rooted, so it is never
         *  taken for a file version. */
        public static string inlineVersion(string text) => "t|" + text.Length.ToString(CultureInfo.InvariantCulture) + "|" + hex(shaOfChars(text), 32);

        /** The path inside a fileVersion (everything before its last two number fields), or null (an inline version, or
         *  not that shape). */
        public static string? sourcePathOf(string? sourceVersion)
        {
            if (string.IsNullOrEmpty(sourceVersion)) return null;
            int b = sourceVersion.LastIndexOf('|');
            int a = b > 0 ? sourceVersion.LastIndexOf('|', b - 1) : -1;
            if (a <= 0 || !allDigits(sourceVersion, a + 1, b) || !allDigits(sourceVersion, b + 1, sourceVersion.Length)) return null;
            string path = sourceVersion.Substring(0, a);
            try { return Path.IsPathRooted(path) ? path : null; }
            catch { return null; }   // a path the OS refuses is no source path
        }

        private static bool allDigits(string s, int from, int to) => to > from && !s.AsSpan(from, to - from).ContainsAnyExceptInRange('0', '9');

        /** The 16-byte tag of a source FILE of this account (the path as the file system spells it); null = no path. */
        public static byte[]? sourceTagOf(string accountFolder, string? path)
        {
            try
            {
                if (!Path.IsPathRooted(path)) return null;   // null and empty are not rooted
                return shaOfChars("spixi-media-src:" + accountFolder + ":" + Path.GetFullPath(path))[..16];
            }
            catch { return null; }   // never throws: a path the OS refuses has no tag
        }

        // the payload rules (pure)

        /** A thumbnail the store keeps and serves: 3 … ThumbMaxBytes bytes, a JPEG by its first bytes (FF D8 FF). */
        public static bool thumbOk(byte[]? jpeg)
            => jpeg != null && jpeg.Length >= 3 && jpeg.Length <= ThumbMaxBytes && jpeg[0] == 0xFF && jpeg[1] == 0xD8 && jpeg[2] == 0xFF;

        /** "<durMs>|<csv>" exactly as SingleChatPage.voiceInfoOf builds it: durMs = an invariant integer 0 …
         *  VoiceCodec.ParseMaxDurationMs with no sign and no leading zero; csv = VoiceCodec.peaksCsv of
         *  VoiceCodec.peaks(…, PeakCount): exactly PeakCount integers 0 … 100, one comma between two. Nothing else passes. */
        public static bool peaksInfoOk(string? info)
        {
            if (string.IsNullOrEmpty(info) || info.Length > PeaksMaxBytes) return false;
            int bar = info.IndexOf('|');
            if (bar < 1 || !plainNumber(info, 0, bar, VoiceCodec.ParseMaxDurationMs)) return false;
            int count = 0, from = bar + 1;
            while (true)
            {
                int comma = info.IndexOf(',', from);
                if (!plainNumber(info, from, comma < 0 ? info.Length : comma, 100)) return false;
                count++;
                if (comma < 0) return count == VoiceCodec.PeakCount;
                from = comma + 1;
            }
        }

        /** s[from, to) is 1–5 ASCII digits, no leading zero (but "0"), value <= max. */
        private static bool plainNumber(string s, int from, int to, int max)
        {
            int n = to - from;
            if (n < 1 || n > 5 || (n > 1 && s[from] == '0')) return false;
            int v = 0;
            for (int i = from; i < to; i++)
            {
                if (!char.IsAsciiDigit(s[i])) return false;
                v = v * 10 + (s[i] - '0');
            }
            return v <= max;
        }

        private static int maxPayloadOf(char kind) => kind == KindThumb ? ThumbMaxBytes : PeaksMaxBytes;

        private static bool payloadOk(char kind, byte[] payload)
            => kind == KindThumb ? thumbOk(payload)
                : kind == KindPeaks && payload.Length >= 1 && payload.Length <= PeaksMaxBytes
                    && Ascii.IsValid(payload) && peaksInfoOk(Encoding.ASCII.GetString(payload));   // the grammar is ASCII

        // the file image (pure)

        /** header + payload: what a put writes. */
        public static byte[] encode(char kind, byte[] keyHash, byte[]? sourceTag, byte[] payload)
        {
            byte[] file = new byte[HeaderLength + payload.Length];
            magic.CopyTo(file, MagicAt);
            file[KindAt] = (byte)kind;
            Buffer.BlockCopy(keyHash, 0, file, KeyHashAt, 32);
            if (sourceTag != null) { Buffer.BlockCopy(sourceTag, 0, file, SourceTagAt, 16); }
            for (int i = 0; i < 4; i++) { file[LengthAt + i] = (byte)(payload.Length >> (8 * i)); }   // little-endian
            SHA256.HashData(payload).CopyTo(file, PayloadHashAt);
            payload.CopyTo(file, HeaderLength);
            return file;
        }

        /** The payload of a file image when EVERY check passes for this kind, this key hash and this source tag (null =
         *  an inline row: sixteen zeros); else null. */
        public static byte[]? decode(char kind, byte[] keyHash, byte[]? sourceTag, byte[]? file)
        {
            if (file == null || keyHash == null || keyHash.Length != 32 || kindTextOf(kind) == null
                || file.Length <= HeaderLength || file.Length > HeaderLength + maxPayloadOf(kind)) return null;
            byte[] tag = sourceTag != null && sourceTag.Length == 16 ? sourceTag : new byte[16];
            long n = file[LengthAt] | ((long)file[LengthAt + 1] << 8) | ((long)file[LengthAt + 2] << 16) | ((long)file[LengthAt + 3] << 24);
            if (!sameAt(file, MagicAt, magic, magic.Length) || file[KindAt] != (byte)kind || !sameAt(file, KeyHashAt, keyHash, 32)
                || !sameAt(file, SourceTagAt, tag, 16) || n != file.Length - HeaderLength) return null;
            byte[] payload = file[HeaderLength..];
            return sameAt(file, PayloadHashAt, SHA256.HashData(payload), 32) && payloadOk(kind, payload) ? payload : null;
        }

        /** a[at, at + n) holds the first n bytes of b. */
        private static bool sameAt(byte[] a, int at, byte[] b, int n) => a.AsSpan(at, n).SequenceEqual(b.AsSpan(0, n));

        // one entry's place

        private sealed class Place
        {
            public string chatFolder = "", chatDir = "", name = "", path = "";
            public byte[] keyHash = Array.Empty<byte>();
            public byte[]? sourceTag;
        }

        private Place? placeOf(char kind, string? chat, string? idHex, string? sourceVersion)
        {
            string? key = keyText(account, chat, idHex, kind, sourceVersion);
            if (key == null) return null;
            Place p = new();
            p.chatFolder = chatFolderOf(accountFolder, chat!);
            p.chatDir = Path.Combine(accountDir, p.chatFolder);
            p.name = fileNameOf(p.chatFolder, idHexOf(idHex)!, kind);
            p.path = Path.Combine(p.chatDir, p.name);
            p.keyHash = shaOfChars(key);
            p.sourceTag = sourceTagOf(accountFolder, sourcePathOf(sourceVersion));
            return p;
        }

        /** The hex of the key hash: what a MEMORY cache keys this entry by (the account, the chat, the message, the kind,
         *  the source version and the size are all in it; no path or id as text). null = an input the store refuses. */
        public string? memoryKey(char kind, string? chat, string? idHex, string? sourceVersion)
        {
            try
            {
                string? key = keyText(account, chat, idHex, kind, sourceVersion);
                return key == null ? null : hex(shaOfChars(key), 32);
            }
            catch { return null; }   // never throws: no key, so the caller keeps no memory entry
        }

        // get

        /** The kept payload of exactly this key, or null (none, or a file that failed a check: that file is deleted). */
        public byte[]? get(char kind, string? chat, string? idHex, string? sourceVersion)
        {
            string? path = null;
            string chatDirOfPath = "";
            try
            {
                Place? p = placeOf(kind, chat, idHex, sourceVersion);
                if (p == null) return null;
                if (linked(p.chatDir)) { return null; }   // a link in the entry's path: a plain miss; nothing is read and nothing is discarded
                if (isLink(new FileInfo(p.path)))
                {
                    lock (writeLock)
                    {
                        if (!linked(p.chatDir))
                        {
                            removeLink(p.path);   // a FILE link under the entry's name goes as a link; its target is never read
                            state().fileCount = -1;
                        }
                    }
                    return null;
                }
                path = p.path;
                chatDirOfPath = p.chatDir;
                byte[]? file = readBounded(path, HeaderLength + maxPayloadOf(kind));
                if (file == null) return null;   // not there: a plain miss
                byte[]? payload = decode(kind, p.keyHash, p.sourceTag, file);
                if (payload == null) { discard(path, chatDirOfPath); }   // stale, foreign, torn or not ours: it goes, the caller makes it again
                return payload;
            }
            catch
            {
                if (path != null) { discard(path, chatDirOfPath); }   // an IO error mid-read: a miss; a file that cannot be read is not kept
                return null;
            }
        }

        /** Open `path` for a read that lets a write or a delete through, then fill `into` (null: a new buffer of `size`
         *  bytes, made only once the file is open) as far as the file goes; the buffer, and the bytes read in `n`. A file
         *  shorter than a header passes no check, and a FIFO, a device or a socket shows a length of 0 (.NET reports them
         *  as plain files): none is opened, since the open of a FIFO waits for a writer; n = 0 (a get then discards it,
         *  the header scan finds no header). A handle that cannot seek is no regular file: nothing is read from it. */
        private static byte[] readInto(string path, byte[]? into, int size, out int n)
        {
            n = 0;
            if (new FileInfo(path).Length < HeaderLength) return into ?? Array.Empty<byte>();   // not there: FileNotFoundException, as the open gives it
            using FileStream fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
            if (!fs.CanSeek) return into ?? Array.Empty<byte>();
            byte[] buf = into ?? new byte[size];
            int r;
            while (n < buf.Length && (r = fs.Read(buf, n, buf.Length - n)) > 0) { n += r; }
            return buf;
        }

        /** The whole file when it is there; an EMPTY array when it is longer than `max` (so the caller deletes it); null
         *  when it does not exist. Reads at most max + 1 bytes, never a length a file claims. */
        private static byte[]? readBounded(string path, int max)
        {
            try
            {
                byte[] buf = readInto(path, null, max + 1, out int n);
                return n > max ? Array.Empty<byte>() : buf[..n];
            }
            catch (IOException e) when (e is FileNotFoundException || e is DirectoryNotFoundException) { return null; }   // not there: a plain miss
        }

        private void discard(string path, string chatDir)
        {
            try
            {
                lock (writeLock)
                {
                    State s = state();
                    if (linked(chatDir)) { return; }   // never a delete through a link
                    dropFile(s, new FileInfo(path), true);
                }
            }
            catch { }   // best effort: a file that cannot go now is read and checked again at the next get
        }

        /** Delete `f` (a link: as a link) and keep the count in step. `strictLength`: a length that cannot be read makes
         *  the count unknown (else it counts as 0 bytes). A failed delete throws. Under writeLock. */
        private static void dropFile(State s, FileInfo f, bool strictLength)
        {
            if (isLink(f))
            {
                removeLink(f.FullName);
                s.fileCount = -1;
                return;
            }
            if (!f.Exists) return;
            long length = 0;
            try { length = f.Length; } catch { if (strictLength) { s.fileCount = -1; } }   // no length: by strictLength
            f.Delete();
            if (s.fileCount > 0)
            {
                s.fileCount--;
                s.byteCount = Math.Max(0, s.byteCount - length);
            }
        }

        // the generations

        /** A chat's generation NOW: the greater of its own and its account's. Needs no lock: every number comes from the
         *  one growing counter, a write is finished before its delete returns, and the account's number is written BEFORE
         *  the chat table is emptied, so a read that starts after a delete returned sees that delete, and a read that
         *  overlaps one gives either the number before it (the put is then refused) or the number after. */
        private static long generationNow(State s, string chatFolder)
        {
            long floor = Volatile.Read(ref s.floor);
            return s.chatGen.TryGetValue(chatFolder, out long g) && g > floor ? g : floor;
        }

        /** A delete that concerns ONE chat: the chat gets a new number (a full table: the account does, so every chat of
         *  it moves, which is only wider). Under writeLock. */
        private static void bumpChat(State s, string chatFolder)
        {
            if (s.chatGen.Count >= ChatGensMax && !s.chatGen.ContainsKey(chatFolder)) { bumpAccount(s); }
            else { s.chatGen[chatFolder] = ++seq; }
        }

        /** A delete that concerns the whole ACCOUNT folder (a source file of any chat, a wipe, the sweep): every chat of
         *  it moves. Under writeLock. */
        private static void bumpAccount(State s)
        {
            Volatile.Write(ref s.floor, ++seq);   // first the account's number,
            s.chatGen.Clear();                    // then the table: no read sees an older number in between
        }

        /** What a caller reads BEFORE it resolves and decodes a source of `chat`, and hands back with its put: the number
         *  of the last delete that concerns this chat (in this process). NoGeneration = a chat the store refuses.
         *  Lock-free: it is called on the main thread and inside the page's message lock, and the store's lock is held
         *  across disk work (the first count, a prune, a sweep's listing). A put and ifCurrent still compare under the lock. */
        public long generation(string? chat)
        {
            try
            {
                if (!isAddressText(chat)) return NoGeneration;
                string chatFolder = chatFolderOf(accountFolder, chat!);
                State s = st;
                if (!s.evicted) return generationNow(s, chatFolder);
                lock (writeLock) { return generationNow(state(), chatFolder); }   // only after the process dropped this state (over StatesMax account folders: the harness)
            }
            catch { return NoGeneration; }   // never throws: no number, so the caller's put is refused
        }

        /** The caller's MEMORY entry for `chat`: `remember` runs (under the store's lock) only when no delete moved the
         *  chat's generation since `gen` was read. A delete moves the number first and clears the memory after, so an
         *  entry put here is either before the number moved (the delete's clear takes it) or refused. */
        public bool ifCurrent(string? chat, long gen, Action? remember) => ifCurrentFor('\0', chat, null, gen, remember);

        /** The same for the entry of ONE message: a message that was deleted (remembered by name) gets no memory entry
         *  either, also when its job only started after the delete. */
        public bool ifCurrent(char kind, string? chat, string? idHex, long gen, Action? remember)
        {
            string? id = idHexOf(idHex);
            if (id == null || kindTextOf(kind) == null) { return false; }
            return ifCurrentFor(kind, chat, id, gen, remember);
        }

        private bool ifCurrentFor(char kind, string? chat, string? id, long gen, Action? remember)
        {
            try
            {
                if (gen < 0 || remember == null || !isAddressText(chat)) return false;
                string chatFolder = chatFolderOf(accountFolder, chat!);
                lock (writeLock)
                {
                    State s = state();
                    if (gen != generationNow(s, chatFolder) || (id != null && s.deadNames.Contains(chatFolder + "/" + fileNameOf(chatFolder, id, kind)))) return false;
                    remember();
                    return true;
                }
            }
            catch { return false; }   // never throws: not remembered (a fault, or the caller's own remember threw)
        }

#if SPIXI_CSH
        /** The harness's door: run `inside` while the store's lock is held. */
        internal static void harnessHoldLock(Action inside) { lock (writeLock) { inside(); } }
#endif

        // put

#if SPIXI_CSH
        /** The harness's short form: read the generation now and put (no decode in between). Not in the app: there every
         *  put carries the generation its caller read before the decode. */
        public bool put(char kind, string? chat, string? idHex, string? sourceVersion, byte[]? payload) => put(kind, chat, idHex, sourceVersion, payload, generation(chat));
#endif

        /** Keep `payload` for exactly this key. `gen` = generation(chat) as the caller read it BEFORE it resolved and
         *  decoded the source. false = not kept (a refused input or payload, a delete that moved the generation since, a
         *  deleted message, a full folder that could not be pruned, an IO error): never an error for the caller, it
         *  shows what it made. */
        public bool put(char kind, string? chat, string? idHex, string? sourceVersion, byte[]? payload, long gen)
        {
            string? temp = null;
            try
            {
                if (gen < 0 || payload == null || !payloadOk(kind, payload)) return false;
                Place? p = placeOf(kind, chat, idHex, sourceVersion);
                if (p == null) return false;
                byte[] file = encode(kind, p.keyHash, p.sourceTag, payload);
                if (file.Length > maxBytes) return false;   // it could never fit: nothing is pruned for it
                lock (writeLock)
                {
                    State s = state();
                    if (gen != generationNow(s, p.chatFolder) || s.deadNames.Contains(p.chatFolder + "/" + p.name)) return false;   // deleted while this was being made (whenever that was): it is not put back
                    if (linked(p.chatDir)) { return false; }   // a link in the entry's path: nothing is counted, pruned or written through it
                    if (isLink(new FileInfo(p.path)))
                    {
                        removeLink(p.path);   // a FILE link under the entry's name goes as a link before the write
                        s.fileCount = -1;
                    }
                    if (s.fileCount < 0) { countAndSweep(s); }
                    long had = lengthOf(p.path);   // -1 = no file under this name yet
                    if (s.fileCount >= 0 && overBound(s, had, file.Length))
                    {
                        prune(s);
                        had = lengthOf(p.path);   // the prune may have taken it
                    }
                    if (s.fileCount < 0 || overBound(s, had, file.Length)) return false;   // the bounds hold even when the prune could not run or could not make room
                    if (linked(p.chatDir)) { s.fileCount = -1; return false; }   // a fresh look after the count and the prune: a folder that became a link while they listed gets no write (and what they counted behind it is counted again)
                    Directory.CreateDirectory(p.chatDir);
                    temp = Path.Combine(p.chatDir, Guid.NewGuid().ToString("N") + TempExtension);   // C#'s own name
                    using (FileStream fs = new FileStream(temp, FileMode.CreateNew, FileAccess.Write, FileShare.None)) { fs.Write(file, 0, file.Length); }
#if SPIXI_CSH
                    harnessBeforeMove?.Invoke(p.chatDir);
#endif
                    if (linked(p.chatDir)) { s.fileCount = -1; return false; }   // and again before the move: nothing is moved or deleted through a link; the temp stays where the write put it (never read)
                    File.Move(temp, p.path, true);
                    temp = null;
                    if (had < 0) { s.fileCount++; s.byteCount += file.Length; }
                    else { s.byteCount = Math.Max(0, s.byteCount - had) + file.Length; }
                    return true;
                }
            }
            catch
            {
                if (temp != null) { try { if (!linked(Path.GetDirectoryName(temp)!)) File.Delete(temp); } catch { } }   // best effort, and never through a link: a temp left behind is never read, and a count or a prune deletes it once it is old
                return false;
            }
        }

        /** The length of the file at `path`; -1 = there is none. */
        private static long lengthOf(string path)
        {
            FileInfo f = new FileInfo(path);
            return f.Exists ? f.Length : -1;
        }

        /** Would this write pass a bound? A NEW name counts one file more; an overwrite only its byte difference. */
        private bool overBound(State s, long had, long length)
            => had < 0 ? s.fileCount >= maxFiles || s.byteCount + length > maxBytes : s.byteCount - had + length > maxBytes;

        // links and listing

        /** A link (a symlink, a junction: FileAttributes.ReparsePoint; .NET reports it for a Unix symlink too) is never
         *  followed. Cannot tell = a link. */
        private static bool isLink(FileSystemInfo e)
        {
            try
            {
                FileAttributes a = e.Attributes;
                return (int)a != -1 && (a & FileAttributes.ReparsePoint) != 0;   // -1 = nothing is there (not a link)
            }
            catch { return true; }   // cannot tell: taken for a link, so it is never followed
        }

        /** Is the folder at `dir` a link? (A fresh look at the disk each time.) */
        private static bool linkDir(string dir) { return isLink(new DirectoryInfo(dir)); }

        /** Is the folder at `dir` (inside `root`), or one above it up to the root itself, a link? (A fresh look at each;
         *  nothing above the root is looked at.) */
        private static bool linkUp(string dir, string root)
        {
            for (string? d = dir; d != null && d.Length >= root.Length; d = Path.GetDirectoryName(d)) { if (linkDir(d)) return true; }
            return false;
        }

        /** The per-key paths (<root>/<acct16>/<chat16>/<file>): true when the root, the account folder or the chat folder
         *  of this entry is a link. Then nothing is read, written or deleted under it: a link planted there would lead a
         *  get's discard, a put or a message delete OUTSIDE the root. */
        private bool linked(string chatDir) { return linkDir(root) || linkDir(accountDir) || linkDir(chatDir); }

        /** Remove a link ITSELF (never what it points at). */
        private static void removeLink(string path)
        {
            try { File.Delete(path); } catch { }   // not a file link (or gone): the folder case below
            try
            {
                DirectoryInfo d = new DirectoryInfo(path);
                if (d.Exists && isLink(d)) { Directory.Delete(path, false); }   // a directory link on Windows: the link goes, its target stays
            }
            catch { }   // best effort: a link that stays is refused again at every look
        }

        /** The entries of ONE folder, listed whole before the caller acts on any of them. A folder that cannot be listed
         *  counts as NO entries and is never an exception: it left by a rename or a delete after the caller's own listing
         *  named it, the OS cleared the cache, an IO error. One folder that is gone must not end the caller's walk over the
         *  others. `whole` = false when the listing stopped on anything but "it is not there": a caller that COUNTS then
         *  says "could not tell"; a caller that deletes goes on with what was listed. No link is listed through. */
        private static List<FileSystemInfo> entriesOf(DirectoryInfo d, out bool whole)
        {
            List<FileSystemInfo> entries = new();
            whole = true;
            try
            {
                // a fresh look at the folder's place right before it is opened: `d` often comes from the parent's listing
                // and keeps what that listing saw, so a link put there since would be listed through
                if (isLink(new DirectoryInfo(d.FullName))) return entries;   // a link is never listed (and never counted): no entries
                foreach (FileSystemInfo e in d.EnumerateFileSystemInfos()) { entries.Add(e); }
            }
            catch (DirectoryNotFoundException) { entries.Clear(); }   // not there (any more): no entries
            catch { whole = false; }   // could not be read to its end: what was listed, and the caller is told
#if SPIXI_CSH
            Func<string, bool>? h = harnessListed;
            if (h != null && h(d.FullName)) { whole = false; }
#endif
            return entries;
        }

        /** Every file of the account folder in the store's own shape (<acct>/<file> and <acct>/<chat>/<file>): two levels,
         *  no deeper, and no link is followed or listed. Each folder is listed on its own (entriesOf): a chat folder that
         *  left after the account folder was listed gives no files, and the others are still listed. `whole` = false: a
         *  folder could not be read to its end. */
        private List<FileInfo> listFiles(out bool whole)
        {
            List<FileInfo> files = new();
            whole = true;
            DirectoryInfo dir = new DirectoryInfo(accountDir);
            if (!dir.Exists || isLink(dir) || linkDir(root)) return files;
            foreach (FileSystemInfo e in entriesOf(dir, out whole))
            {
                if (isLink(e)) continue;
                if (e is FileInfo f) { files.Add(f); }
                else if (e is DirectoryInfo d)
                {
                    List<FileSystemInfo> inner = entriesOf(d, out bool all);
                    foreach (FileSystemInfo e2 in inner)
                    {
                        if (e2 is FileInfo f2 && !isLink(e2)) { files.Add(f2); }
                    }
                    whole &= all;
                }
            }
            return files;
        }

        private static bool isStray(FileInfo f, DateTime nowUtc)
        {
            if (isStoreName(f.Name)) return false;
            double ageMs = (nowUtc - f.LastWriteTimeUtc).TotalMilliseconds;
            return ageMs < 0 || ageMs >= StrayMinAgeMs;   // a young one can be a write in flight (it is under the lock, but be safe)
        }

        private static long lengthOr0(FileInfo f)
        {
            try { return f.Length; } catch { return 0; }   // no length (gone, or not readable): it counts as 0 bytes
        }

        // the bound

        /** Every file of the account folder, for a count: a stray (not a store name, not young) goes on the way. Returns the
         *  store files with their write times; `others` = the files that are not store names and stay; `bytes` = the
         *  bytes of both; `whole` = false: a folder could not be read to its end. Under writeLock. */
        private List<(DateTime at, FileInfo f)> survey(out int others, out long bytes, out bool whole)
        {
            DateTime nowUtc = DateTime.UtcNow;
            List<(DateTime at, FileInfo f)> kept = new();
            others = 0;
            bytes = 0;
            foreach (FileInfo f in listFiles(out whole))
            {
                if (!isStoreName(f.Name))
                {
                    if (isStray(f, nowUtc))
                    {
                        if (linked(f.DirectoryName!)) { whole = false; }   // a fresh look: a folder that became a link after its listing is not deleted through, and the count could not tell
                        else { try { f.Delete(); continue; } catch { } }   // a stray that cannot go now is counted as a file
                    }
                    others++;
                }
                else
                {
                    DateTime at;
                    try { at = f.LastWriteTimeUtc; } catch { at = DateTime.MinValue; }
                    kept.Add((at, f));
                }
                bytes += lengthOr0(f);
            }
            return kept;
        }

        /** The first count of the process (files and bytes); a file that is not a store name (a temp a kill left) goes on
         *  the way. Sets s.fileCount (-1 = could not tell) and s.byteCount. Under writeLock. */
        private void countAndSweep(State s)
        {
            try
            {
                var kept = survey(out int others, out long bytes, out bool whole);
                s.fileCount = whole ? kept.Count + others : -1;   // a folder that could not be read to its end = could not tell (no put until a count works)
                s.byteCount = bytes;
            }
            catch { s.fileCount = -1; }
        }

        /** The folder is at a bound: strays go, then the OLDEST store files (write time, then name) until pruneKeep files
         *  AND pruneKeepBytes bytes are left; empty chat folders go. Sets s.fileCount / s.byteCount to what is really
         *  there (-1 = could not tell). Under writeLock. */
        private void prune(State s)
        {
            try
            {
                var kept = survey(out int others, out long bytes, out bool whole);
                kept.Sort((a, b) => { int c = a.at.CompareTo(b.at); return c != 0 ? c : string.CompareOrdinal(a.f.FullName, b.f.FullName); });
                int left = kept.Count;
                for (int i = 0; i < kept.Count && (left + others > pruneKeep || bytes > pruneKeepBytes); i++)
                {
                    try
                    {
                        long length = lengthOr0(kept[i].f);
                        if (linked(kept[i].f.DirectoryName!)) { whole = false; break; }   // its folder became a link after the listing: nothing is deleted through it, the prune stops and the count could not tell
                        kept[i].f.Delete();
                        left--;
                        bytes -= length;
                    }
                    catch { }   // a file that cannot go now stays counted
                }
                s.fileCount = whole ? left + others : -1;   // a folder that could not be read to its end = could not tell
                s.byteCount = Math.Max(0, bytes);
                try
                {
                    if (linkDir(root) || linkDir(accountDir)) return;
                    foreach (FileSystemInfo d in entriesOf(new DirectoryInfo(accountDir), out _))
                    {
                        if (linkDir(root) || linkDir(accountDir)) break;   // a fresh look: the account folder (or the root) became a link after its listing: no empty chat folder is removed through it
                        if (d is DirectoryInfo && !isLink(d))
                        {
                            try { Directory.Delete(d.FullName, false); } catch { }   // only an EMPTY chat folder goes; one with files stays
                        }
                    }
                }
                catch { }   // best effort: an empty chat folder that stays is harmless
            }
            catch { s.fileCount = -1; }
        }

        // the deletes

        /** A message is deleted: the chat's generation moves (a put that was being made is refused), its thumbnail and its
         *  peaks go, and it is remembered by name, so a put for it is refused for the rest of the process (a job that only
         *  starts after the delete). Never throws. */
        public void deleteMessage(string? chat, string? idHex)
        {
            try
            {
                string? id = idHexOf(idHex);
                if (!isAddressText(chat) || id == null) return;
                string chatFolder = chatFolderOf(accountFolder, chat!);
                lock (writeLock)
                {
                    State s = state();
                    bumpChat(s, chatFolder);
                    bool viaLink = linked(Path.Combine(accountDir, chatFolder));   // marked and moved, but no file is touched through a link
                    foreach (char kind in new[] { KindThumb, KindPeaks })
                    {
                        string name = fileNameOf(chatFolder, id, kind);
                        string dead = chatFolder + "/" + name;
                        if (s.deadNames.Add(dead))
                        {
                            s.deadNamesOrder.Enqueue(dead);
                            while (s.deadNamesOrder.Count > DeadNamesMax) { s.deadNames.Remove(s.deadNamesOrder.Dequeue()); }
                        }
                        if (viaLink) { continue; }
                        try { dropFile(s, new FileInfo(Path.Combine(accountDir, chatFolder, name)), false); }
                        catch { s.fileCount = -1; }
                    }
                }
            }
            catch { }   // never throws: a file that stays is never put back once its name is dead (a get still reads it); a prune or a wipe takes it
        }

        /** A chat's history is deleted / the contact is removed / the group is left: the chat's generation moves (no put
         *  that was being made is taken, however late), and the chat's folder leaves by one rename, both under the lock,
         *  on the caller's thread; the tree delete runs off it. Never throws. */
        public void deleteChat(string? chat)
        {
            try
            {
                if (!isAddressText(chat)) return;
                string chatFolder = chatFolderOf(accountFolder, chat!);
                string chatDir = Path.Combine(accountDir, chatFolder);
                string? trash;
                lock (writeLock)
                {
                    State s = state();
                    bumpChat(s, chatFolder);
                    s.fileCount = -1;   // counted again at the next put
                    if (linkDir(root)) { return; }   // the root's place holds a link: nothing is done through it (a wipe removes the link)
                    if (linkDir(accountDir)) { removeLink(accountDir); return; }   // the account folder's place holds a link: the link goes as a link, never <target>/<chat16>
                    trash = toTrash(root, chatDir);
                }
                if (trash != null) { later(() => deleteTree(root, trash, 0)); }
            }
            catch { }   // never throws: once the generation moved, nothing in a folder that stays is put back; a later sweep (when the chat left the list), a prune or a wipe takes it
        }

        /** A source FILE was deleted from the device: the ACCOUNT's generation moves (the file can belong to a message of
         *  any chat: no put that was being made is taken), then every kept payload made from that path goes. Returns the
         *  number deleted. Never throws. */
        public int deleteSource(string? path)
        {
            try
            {
                byte[]? tag = sourceMoved(path);
                return tag == null ? 0 : scanSource(tag);
            }
            catch { return 0; }   // never throws: nothing counted as deleted
        }

        /** The app's form of deleteSource: the generation moves NOW, on the caller's thread; the header scan runs off it. */
        public void deleteSourceSoon(string? path)
        {
            try
            {
                byte[]? tag = sourceMoved(path);
                if (tag != null) { later(() => scanSource(tag)); }
            }
            catch { }   // never throws: a preview that stays belongs to a file that is gone; a prune or a wipe takes it
        }

        private byte[]? sourceMoved(string? path)
        {
            byte[]? tag = sourceTagOf(accountFolder, path);
            if (tag != null) { lock (writeLock) { bumpAccount(state()); } }
            return tag;
        }

        /** Reads headers only, OUTSIDE the lock (a delete is always safe; the moved generation stops a late put). It runs
         *  beside the sweep and the chat deletes, which rename chat folders away under the lock: a folder that left after
         *  the account folder was listed has no files (listFiles / entriesOf) and the scan goes on over the others; what
         *  was in that folder goes with its own delete. */
        private int scanSource(byte[] tag)
        {
            int deleted = 0;
            try
            {
                byte[] head = new byte[HeaderLength];
                foreach (FileInfo f in listFiles(out _))
                {
                    try
                    {
                        if (!isStoreName(f.Name) || !headerHasTag(f.FullName, head, tag)) continue;
                        lock (writeLock)
                        {
                            if (linked(f.DirectoryName!)) continue;   // a fresh look: a folder that became a link after its listing is not deleted through
                            File.Delete(f.FullName);
                            state().fileCount = -1;
                        }
                        deleted++;
                    }
                    catch { }   // a file that cannot be read or deleted now: the scan goes on over the others
                }
            }
            catch { }   // never throws: the count of what was deleted
            return deleted;
        }

        private static bool headerHasTag(string path, byte[] head, byte[] tag)
        {
            readInto(path, head, 0, out int n);
            return n == head.Length && sameAt(head, MagicAt, magic, magic.Length) && sameAt(head, SourceTagAt, tag, 16);
        }

        /** Every state under `full` (a store root) is counted again at its next put; with `bump` its account generation
         *  moves first. Under writeLock. */
        private static void recountRoot(string full, bool bump)
        {
            foreach (var kv in states)
            {
                if (!kv.Key.StartsWith(full + Path.DirectorySeparatorChar, StringComparison.Ordinal)) continue;
                if (bump) { bumpAccount(kv.Value); }
                kv.Value.fileCount = -1;
            }
        }

        /** Delete all histories / the account wipe / the account restore / a new account: every account's generation
         *  under this root moves (no put that was being made is taken, however late), and every folder in the root
         *  leaves by a rename, under the lock, on the caller's thread; the tree deletes run off it, then the empty root
         *  goes. Needs no account. Never throws. */
        public static void wipe(string? root)
        {
            string? full = null;
            bool there = false;   // the root is a real folder: its entries were (or were being) taken out
            List<string> trash = new();
            try
            {
                full = storeRootOf(root);
                if (full == null) return;
                lock (writeLock)
                {
                    recountRoot(full, true);
                    DirectoryInfo? r = realDir(full);   // a link at the root's place goes as a link, nothing behind it is touched
                    if (r == null) return;
                    there = true;
                    foreach (FileSystemInfo e in entriesOf(r, out _))   // listed whole BEFORE the first rename: the listing cannot end between two renames
                    {
                        if (linkDir(full)) break;   // a fresh look: the root became a link after its listing: nothing in it is deleted or renamed through it
                        try
                        {
                            bool link = isLink(e);
                            if (!link && e is not DirectoryInfo) { e.Delete(); }
                            else { leave(e, link, full, true, trash); }
                        }
                        catch { }   // best effort: an entry that cannot go now goes with a later wipe
                    }
                }
            }
            catch { }   // never throws: the generations moved; what was renamed is still tree-deleted below
            if (full == null || !there) return;
            try
            {
                // outside the try above: whatever ended the renames early, the folders that did leave their place are
                // still tree-deleted in this process
                later(() =>
                {
                    foreach (string t in trash) { deleteTree(full, t, 0); }
                    lock (writeLock)
                    {
                        try { Directory.Delete(full, false); } catch { }   // only when EMPTY: a put after the wipe may have made a folder
                    }
                });
            }
            catch { }   // never throws: the trash waits for the next sweep
        }

        /** Every kept payload of ONE kind under this root goes (the Privacy switch "photo previews" turned off: every
         *  thumbnail; the peaks stay). Every account's generation moves first (under the lock, on the caller's thread);
         *  the file deletes run off it. Never throws. */
        public static void wipeKind(string? root, char kind)
        {
            try
            {
                string? full = storeRootOf(root);
                string? kt = kindTextOf(kind);
                if (full == null || kt == null) return;
                lock (writeLock) { recountRoot(full, true); }
                later(() =>
                {
                    // off the lock, beside the sweep and the chat deletes: each folder is listed on its own (gone = no
                    // entries), so a chat folder renamed to the trash after its account folder was listed does not end
                    // the wipe, which goes on folder by folder
                    try
                    {
                        DirectoryInfo r = new DirectoryInfo(full);
                        string ext = "." + kt;
                        foreach (FileSystemInfo acct in r.Exists && !isLink(r) ? entriesOf(r, out _) : new List<FileSystemInfo>())
                        {
                            try
                            {
                                if (acct is not DirectoryInfo a || isLink(acct)) continue;
                                foreach (FileSystemInfo chat in entriesOf(a, out _))
                                {
                                    try
                                    {
                                        if (chat is not DirectoryInfo c || isLink(chat)) continue;
                                        foreach (FileSystemInfo f in entriesOf(c, out _))
                                        {
                                            if (f is not FileInfo || isLink(f) || !isStoreName(f.Name) || !f.Name.EndsWith(ext, StringComparison.Ordinal)) continue;
                                            lock (writeLock)
                                            {
                                                if (linkUp(c.FullName, full)) break;   // a fresh look: the chat folder (or one above it, up to the root) became a link after its listing
                                                try { f.Delete(); } catch { }   // best effort: a file that cannot go now stays until a prune or a later wipe takes it
                                            }
                                        }
                                    }
                                    catch { }   // this chat folder failed: the wipe goes on with the next one
                                }
                            }
                            catch { }   // this account folder failed: the wipe goes on with the next one
                        }
                    }
                    catch { }   // the root could not be walked: the counts are still taken again below
                    lock (writeLock) { recountRoot(full, false); }
                });
            }
            catch { }   // never throws: what could not go now is taken by a later wipe or prune
        }

        /** THE ORPHAN SWEEP: what no delete path named (a request declined on the Chats list, a room the server dissolved,
         *  a contact a heal removed, a seed that was removed, a folder a kill left on its way out) still leaves the
         *  device. Inside the store root ONLY (every path is a child the root's own listing gave):
         *   · `others` = true: every folder in the root that is not THIS account's folder goes (another account's, a
         *     trash folder); the account generation of each moves first;
         *   · `chats` = the chats the app has now, as the texts the store names folders from (null or EMPTY = this part
         *     does not run: an empty list can be a load that failed, and it must never empty the store): every chat
         *     folder of this account that none of them names goes; its chat generation moves first;
         *   · `provenEmpty` = true: an EMPTY `chats` is the app's list as it IS (the caller read it loaded and non-empty
         *     earlier in this process, for this account, and reads it loaded and empty now: the last contact left), so
         *     every chat folder of this account goes. Never set for a list that was not read.
         *  The listing, the generations and the renames run under the lock; the tree deletes after it, on THIS thread
         *  (the caller is already off the UI thread). No link is followed. Returns the folders removed. Never throws. */
        public int sweepOrphans(bool others, ICollection<string>? chats, bool provenEmpty = false)
        {
            int removed = 0;
            List<string> trash = new();
            try
            {
                HashSet<string>? keep = null;
                if (chats != null && (chats.Count > 0 || provenEmpty))
                {
                    keep = new(StringComparer.Ordinal);
                    foreach (string c in chats)
                    {
                        if (!isAddressText(c)) { keep = null; break; }   // a chat the store cannot name: its folder cannot be told from an orphan, so no chat sweep
                        keep.Add(chatFolderOf(accountFolder, c));
                    }
                }
                lock (writeLock)
                {
                    DirectoryInfo r = new DirectoryInfo(root);
                    if (others && r.Exists && !isLink(r))
                    {
                        foreach (FileSystemInfo e in entriesOf(r, out _))   // listed whole BEFORE the first rename (a rename adds a del- entry to this very folder)
                        {
                            if (linkDir(root)) break;   // a fresh look: the root became a link after its listing: no other folder is renamed through it
                            try
                            {
                                bool link = isLink(e);
                                if (!link && (e is not DirectoryInfo || e.Name == accountFolder)) continue;   // this account's own folder · a file in the root (the wipe's)
                                if (states.TryGetValue(e.FullName, out State? other))
                                {
                                    bumpAccount(other);
                                    other.fileCount = -1;
                                }
                                leave(e, link, root, true, trash);
                                removed++;
                            }
                            catch { }   // best effort: an entry that cannot go now waits for the next sweep
                        }
                    }
                    DirectoryInfo a = new DirectoryInfo(accountDir);
                    if (keep != null && r.Exists && !isLink(r) && a.Exists && !isLink(a))
                    {
                        State s = state();
                        foreach (FileSystemInfo e in entriesOf(a, out _))
                        {
                            if (linkDir(root) || linkDir(accountDir)) break;   // a fresh look: the account folder (or the root) became a link after its listing: no chat folder is renamed through it
                            try
                            {
                                bool link = isLink(e);
                                if (!link && (e is not DirectoryInfo || keep.Contains(e.Name))) continue;   // a chat the app has · a file beside the chat folders (the prune's)
                                bumpChat(s, e.Name);
                                s.fileCount = -1;
                                leave(e, link, root, false, trash);
                                removed++;
                            }
                            catch { }   // best effort: a chat folder that cannot go now waits for the next sweep
                        }
                    }
                }
            }
            catch { }   // never throws: what was renamed is still tree-deleted below
            // outside the try: whatever ended the listing or the renames early, the folders that did leave their place
            // are tree-deleted now
            foreach (string t in trash) { deleteTree(root, t, 0); }
            return removed;
        }

        /** `e` (an entry of a store folder) leaves its place: a link as a link; a folder by a rename into the trash
         *  (toTrash), its trash path joins `trash`; with `asIs`, a folder already named as trash joins as it is. Under
         *  writeLock. */
        private static void leave(FileSystemInfo e, bool link, string root, bool asIs, List<string> trash)
        {
            if (link) { removeLink(e.FullName); }
            else if (asIs && e.Name.StartsWith(TrashPrefix, StringComparison.Ordinal)) { trash.Add(e.FullName); }   // a folder an earlier delete (or a kill) left on its way out
            else if (toTrash(root, e.FullName) is string t) { trash.Add(t); }
        }

        /** The folder at `dir` when a real one is there; null = none, or a link (removed as a link). */
        private static DirectoryInfo? realDir(string dir)
        {
            DirectoryInfo d = new DirectoryInfo(dir);
            if (isLink(d)) { removeLink(dir); return null; }
            return d.Exists ? d : null;
        }

        /** `dir` (a folder inside the root) leaves its place by ONE rename to <root>/del-<32 hex> (C#'s own name; the same
         *  volume): a later put for the same chat makes a NEW folder and is never touched by the tree delete that follows.
         *  Returns the trash path for that delete; null = nothing is left to delete (no folder there · a link, removed as
         *  a link · the rename failed and the tree was deleted in place). Under writeLock. */
        private static string? toTrash(string root, string dir)
        {
            try
            {
                if (realDir(dir) == null) return null;
                string trash = Path.Combine(root, TrashPrefix + Guid.NewGuid().ToString("N"));
                try
                {
                    Directory.Move(dir, trash);
                    return trash;
                }
                catch
                {
                    deleteTree(root, dir, 0);   // no rename (a file held open on another platform): here and now
                    return null;
                }
            }
            catch { return null; }   // nothing is left that this call could delete
        }

        private const int TreeDepthMax = 8;   // the store is two folders deep; nothing of ours is deeper

        /** The folder `dir` (inside the store root `root`) and everything in it, entry by entry: what can go, goes. A link
         *  inside is removed as a link and never followed. Never throws. */
        private static void deleteTree(string root, string dir, int depth)
        {
            try
            {
                DirectoryInfo? d = realDir(dir);
                if (d == null || depth > TreeDepthMax) return;
                foreach (FileSystemInfo e in entriesOf(d, out _))   // listed whole, then deleted entry by entry
                {
                    if (linkUp(dir, root)) return;   // a fresh look: this folder (or one above it, up to the root) became a link after its listing
                    try
                    {
                        if (isLink(e)) { removeLink(e.FullName); }
                        else if (e is DirectoryInfo) { deleteTree(root, e.FullName, depth + 1); }
                        else { e.Delete(); }
                    }
                    catch { }   // what cannot go now stays (and so does its folder); a later sweep, prune or wipe takes it
                }
                if (linkUp(dir, root)) return;   // and again before the folder itself goes
                Directory.Delete(dir, false);
            }
            catch { }   // never throws: what stays (in the trash, or a chat folder that could not be renamed) waits for a later sweep, prune or wipe
        }
    }
}
