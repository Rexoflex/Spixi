using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;

namespace SPIXI
{
    /* SHARED MEDIA, FILES AND LINKS for the chat info: one read of the history of a chat, off the UI thread, NEWEST FIRST, at most ItemCap items. 1:1
     * chats and groups; the caller leaves bots out.
     *   media = a FILE message whose name has the ending of an image (there is no type: the sender chooses the name); file  = any other file message;
     *   link  = each address in a text message, found by LinkRule (the same rule as in the page's message-bubble.js). The address of an image is a
     *   link here: the chat info fetches nothing from the net, because a fetch would tell the user's IP address.
     * Deleted rows (an empty `message`) and all other kinds are left out.
     *
     * What crosses to the page, and what comes back:
     *   · the page gets ids, kinds, labels, sizes, times and small data: thumbnails, NEVER a path;
     *   · the page sends back ONLY "<message id>:<link index>", and resolve() looks that up in the app's OWN last scan;
     *   · a file is opened only from a path that the app wrote down and that localPathOf accepts (received: inside the Downloads folder, by the rule
     *     of SContacts; sent: a full path that exists);
     *   · the log has counts and milliseconds only. */
    public sealed class SharedItem
    {
        public string id = "";        // message id (hex)
        public int n = 0;             // link index inside the message (0 for media/file)
        public int channel = 0;
        public string kind = "";      // media | file | link
        public string label = "";     // file name, or the URL as typed
        public ulong size = 0;        // file size in bytes (0 = unknown)
        public long ts = 0;           // message timestamp (sender's, seconds)
        public bool local = false;    // a local copy exists (C# resolved it)
        public int depth = 0;         // how many messages in its channel are NEWER (for the jump)
        [JsonIgnore] public string? path = null;   // C# ONLY — never serialized
        [JsonIgnore] public string? url = null;    // C# ONLY — the click target (https:// added to a scheme-less link)
        public string? thumb = null;  // data: URI (small local images only) or null
        /* A file that a contact sent: the 9th field of the tuple (new fields go at the end). The page offers "Delete from this device" and "Show in
         * Downloads" only for a received file that is here. */
        public bool received = false;
        [JsonIgnore] public FriendMessage? message = null;   // C# ONLY: tested again before a delete, because a path can be used again

        /** The same item without its thumbnail (MemoryFlags.CacheTrim: resolve()'s cache needs no data: URI). Every other
         *  field is the same value; `message` is the same object. */
        internal SharedItem withoutThumb()
        {
            SharedItem copy = (SharedItem)MemberwiseClone();
            copy.thumb = null;
            return copy;
        }
    }

    public static class SharedItems
    {
        public const int ItemCap = 200;           // newest first
        public const int ScanCap = 4000;          // messages read per channel at most (the disk bound)
        public const long ThumbMaxBytes = 64 * 1024;      // a file this small goes as it is; a larger one gets a thumbnail
        public const long ThumbSourceMax = 20L * 1024 * 1024;   // a file above this is never decoded (the tile keeps its icon)
        public const int ThumbPx = 160;                   // the side of the thumbnail (a tile is about 130 dp wide; about 10 to 15 KB)
        public const int ThumbMaxCount = 60;      // previews in one scan; the rest show the icon
        public const long ThumbTotalMax = 1536 * 1024;   // all previews of one push together
        public const int JumpCap = 1000;          // the jump into the chat makes its window at most this large

        private static readonly object cacheLock = new object();
        private static readonly Dictionary<string, List<SharedItem>> lastScan = new Dictionary<string, List<SharedItem>>();


        private static readonly string[] imageExts = { ".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".heic", ".avif" };

        public static bool isImageName(string name)
        {
            string ext = "";
            try { ext = Path.GetExtension(name ?? "").ToLowerInvariant(); } catch (Exception) { }
            return imageExts.Contains(ext);
        }


        /** The two rules are in FileMatch.cs, where a test can run them; these are the names for the callers. */
        public static bool fileMatches(FriendMessage fm, string full) => FileMatch.matches(fm, full);
        public static bool parseFileHeader(string? msg, out string name, out ulong size) => FileMatch.parseFileHeader(msg, out name, out size);

        /** The local file of a file message, resolved by C# only; null = none. */
        public static string? localPathOf(FriendMessage fm)
        {
            if (fm == null || fm.type != FriendMessageType.fileHeader || string.IsNullOrEmpty(fm.filePath))
            {
                return null;
            }
            try
            {
                if (!fm.localSender)
                {
                    string? full = SContacts.receivedMediaPathOfPublic(fm);
                    return full != null && File.Exists(full) && fileMatches(fm, full) ? full : null;   // not the later file of another sender under the same name
                }
                // our own sent file: the absolute path the picker gave C# (a bare name is the legacy rebuild of a
                // header — never resolved relative to anything)
                if (Path.IsPathRooted(fm.filePath) && File.Exists(fm.filePath))
                {
                    return fm.filePath;
                }
                /* Our own copy in the Sent folder, written down when the app folder had another path (iOS moves it at an update): the same file name
                 * in the Sent folder of today. */
                string? rerooted = SPIXI.PhotoRules.rerootSent(fm.filePath, Path.Combine(SPIXI.Meta.Config.spixiUserFolder, SPIXI.PhotoRules.SentFolderName));
                return rerooted != null && File.Exists(rerooted) ? rerooted : null;
            }
            catch (Exception)
            {
                return null;
            }
        }

        /* localArgOf gives the page the word for a file row: "1" = the file is here, "0" = it is not, "" = not known. `pathCase` = a word for the log
         * line of a developer build, never the path. It runs on the UI thread for each file row of a load: so the cache folder, which does not
         * change, is read one time (a failure = null = not known). */
        private static readonly Lazy<string?> cacheDirOnce = new Lazy<string?>(() =>
        {
            try { return Microsoft.Maui.Storage.FileSystem.CacheDirectory; } catch (Exception) { return null; }
        });

        public static string localArgOf(FriendMessage fm, out string pathCase)
        {
            pathCase = FileRowRules.CaseNone;
            try
            {
                if (fm == null || fm.type != FriendMessageType.fileHeader)
                {
                    return "";
                }
                if (!fm.completed)
                {
                    /* Not finished yet, in either direction: the page draws "0" on a finished row only, so the disk is not asked. */
                    pathCase = FileRowRules.CasePending;
                    return "";
                }
                /* The remaining cost, COMPLETE rows only: localPathOf = one File.Exists (sent) or SContacts.receivedMediaPathOfPublic
                 * + File.Exists + fileMatches (received; a stat, and a size read) — a few stats per complete file row, the
                 * same check the chat-info scan already makes per item. */
                pathCase = FileRowRules.localPathCase(fm.filePath, localPathOf(fm) != null, cacheDirOnce.Value);
                return FileRowRules.localArg(fm.localSender, fm.completed, pathCase);
            }
            catch (Exception)
            {
                return "";   // not known: the page shows the row as it is
            }
        }

        /** For SpixiFlags.PhotoFewerFileChecks: the SAME value and word as localArgOf(fm, out pathCase), and `path` = the file that localPathOf found
         *  (null = none, or not looked for: an unfinished row). The size of the row is then read from that path, and it is not looked for a second
         *  time. */
        public static string localArgOf(FriendMessage fm, out string pathCase, out string? path)
        {
            path = null;
            if (fm == null || fm.type != FriendMessageType.fileHeader)
            {
                pathCase = FileRowRules.CaseNone;
                return "";
            }
            return PhotoOpenRules.localArgOnce(fm.localSender, fm.completed, fm.filePath, () => localPathOf(fm), () => cacheDirOnce.Value, out pathCase, out path);
        }

        /* The thumbnails of this process, one for each version of a file (path, size, time of the last write): a second open of the chat info decodes
         * nothing. */
        private static readonly object thumbLock = new object();
        private static readonly Dictionary<string, string?> thumbCache = new Dictionary<string, string?>(StringComparer.Ordinal);
        private static int thumbDrops = 0;   // a decode that began before a drop puts nothing back
        private const int ThumbCacheMax = 200;   // at most 200 of at most 64 KB

        /** Every chat is gone: the last list of each chat and the thumbnails go. */
        internal static void clear()
        {
            lock (cacheLock)
            {
                lastScan.Clear();
            }
            dropThumbs();
        }

        /** MemoryFlags.CacheTrim (SpixiContentPage.cacheTrim): the thumbnails go; thumbOf decodes again on its next miss. */
        internal static void dropThumbs()
        {
            lock (thumbLock)
            {
                thumbDrops++;
                thumbCache.Clear();
            }
        }

        internal static byte[] readHead(string path)   // ViewerImage reads the same 16 bytes
        {
            byte[] head = new byte[16];
            using (FileStream fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
            {
                int n = fs.Read(head, 0, head.Length);
                if (n < head.Length)
                {
                    Array.Resize(ref head, Math.Max(n, 0));
                }
            }
            return head;
        }

        private static string? thumbOf(string path)
        {
            try
            {
                FileInfo fi = new FileInfo(path);
                if (!fi.Exists || fi.Length <= 0)
                {
                    return null;
                }
                string ext = fi.Extension.ToLowerInvariant();
                string? mime = ext == ".jpg" || ext == ".jpeg" ? "image/jpeg"
                    : ext == ".png" ? "image/png"
                    : ext == ".gif" ? "image/gif"
                    : ext == ".webp" ? "image/webp"
                    : null;
                if (mime != null && fi.Length <= ThumbMaxBytes)
                {
                    return "data:" + mime + ";base64," + Convert.ToBase64String(File.ReadAllBytes(path));   // small: as is
                }
                /* A larger photo, or a format that the WebView may not draw (HEIC, BMP, AVIF): a small picture that the platform decodes
                 * (Platforms/<os>/SThumbnail.cs), never the whole file. The file comes from a CONTACT and is decoded without a tap: so its FIRST
                 * BYTES must be those of an image format that we know (the ending of the name is not enough), and it must not be larger than
                 * ThumbSourceMax. */
                if (fi.Length > ThumbSourceMax || Array.IndexOf(imageExts, ext) < 0 || !ImageSniff.looksLikeImage(readHead(fi.FullName)))
                {
                    return null;
                }
                string key = fi.FullName + "|" + fi.Length.ToString(System.Globalization.CultureInfo.InvariantCulture)
                    + "|" + fi.LastWriteTimeUtc.Ticks.ToString(System.Globalization.CultureInfo.InvariantCulture);
                int drops;
                lock (thumbLock)
                {
                    drops = thumbDrops;
                    if (thumbCache.TryGetValue(key, out string? hit))
                    {
                        return hit;
                    }
                }
                byte[]? jpeg = Spixi.SThumbnail.makeJpeg(fi.FullName, ThumbPx);
                string? uri = jpeg != null && jpeg.Length > 0 && jpeg.Length <= ThumbMaxBytes
                    ? "data:image/jpeg;base64," + Convert.ToBase64String(jpeg)
                    : null;
                lock (thumbLock)
                {
                    if (drops != thumbDrops)
                    {
                        return uri;
                    }
                    if (thumbCache.Count >= ThumbCacheMax)
                    {
                        thumbCache.Clear();   // bounded: a rare full reset beats an LRU here
                    }
                    thumbCache[key] = uri;
                }
                return uri;
            }
            catch (Exception)
            {
                return null;
            }
        }

        /** The channels a conversation's history lives in (1:1 → its channel dirs; a group → every channel dir). */
        private static List<int> channelsOf(Friend friend)
        {
            List<int> chans = new List<int>();
            try
            {
                string root = Path.Combine(IxianHandler.localStorage.documentsPath, "Chats", friend.walletAddress.ToString());
                if (Directory.Exists(root))
                {
                    foreach (string d in Directory.GetDirectories(root))
                    {
                        if (int.TryParse(Path.GetFileName(d), System.Globalization.NumberStyles.Integer, System.Globalization.CultureInfo.InvariantCulture, out int c))
                        {
                            chans.Add(c);
                        }
                    }
                }
            }
            catch (Exception)
            {
            }
            if (chans.Count == 0)
            {
                chans.Add(0);
            }
            return chans;
        }

        /** One channel's newest ScanCap messages: disk (oldest → newest) merged with Core's in-memory list, so a row
         *  written in the last debounce window (and a just-completed download) is current. Never REPLACES Core's
         *  cache (localStorage is read directly — the CORE-8 hazard of getMessages(ch, n != 100)). */
        private static List<FriendMessage> historyOf(Friend friend, int channel)
        {
            List<FriendMessage> disk;
            try
            {
                disk = IxianHandler.localStorage.readLastMessages(friend, channel, 0, ScanCap);
            }
            catch (Exception)
            {
                disk = new List<FriendMessage>();
            }
            List<FriendMessage>? mem = null;
            try
            {
                if (friend.channels == null || friend.channels.hasChannel(channel))
                {
                    mem = friend.getMessages(channel);
                }
            }
            catch (Exception)
            {
                mem = null;
            }
            if (mem == null || mem.Count == 0)
            {
                return disk;
            }
            List<FriendMessage> memCopy;
            lock (mem)
            {
                memCopy = new List<FriendMessage>(mem);
            }
            Dictionary<string, int> at = new Dictionary<string, int>();
            for (int i = 0; i < disk.Count; i++)
            {
                if (disk[i].id != null)
                {
                    at[Crypto.hashToString(disk[i].id)] = i;
                }
            }
            foreach (FriendMessage m in memCopy)
            {
                if (m.id == null)
                {
                    continue;
                }
                string key = Crypto.hashToString(m.id);
                if (at.TryGetValue(key, out int idx))
                {
                    disk[idx] = m;
                }
                else
                {
                    disk.Add(m);
                }
            }
            return disk;
        }

        /** Off the UI thread. Newest first, at most ItemCap. The list is remembered for resolve(). With remember: false the caller does that itself
         *  with remember(friend, items): the chat info does it on the main thread, only when its scan is still the newest one, so that a slow OLDER
         *  scan cannot bring back items of a deleted history. */
        public static List<SharedItem> scan(Friend friend, bool remember = true)
        {
            System.Diagnostics.Stopwatch sw = System.Diagnostics.Stopwatch.StartNew();
            List<SharedItem> all = new List<SharedItem>();
            int read = 0;
            foreach (int ch in channelsOf(friend))
            {
                List<FriendMessage> hist = historyOf(friend, ch);
                read += hist.Count;
                int depth = 0;
                for (int i = hist.Count - 1; i >= 0; i--, depth++)
                {
                    FriendMessage fm = hist[i];
                    if (fm == null || fm.id == null || string.IsNullOrEmpty(fm.message))
                    {
                        continue;   // a deleted row
                    }
                    string id = Crypto.hashToString(fm.id);
                    if (fm.type == FriendMessageType.fileHeader)
                    {
                        if (!parseFileHeader(fm.message, out string name, out ulong size))
                        {
                            continue;
                        }
                        string? local = localPathOf(fm);
                        /* A RECEIVED file that was loaded and is not on this device any more is left out: it would be an icon that opens nothing. Its
                         * row in the chat says that it was deleted. */
                        if (local == null && !fm.localSender && fm.completed
                            && FileRowRules.isDeletedReceived(fm.localSender, fm.completed, localArgOf(fm, out _)))
                        {
                            continue;
                        }
                        all.Add(new SharedItem
                        {
                            id = id, channel = ch, kind = isImageName(name) ? "media" : "file", label = name,
                            size = size != 0 ? size : fm.fileSize, ts = fm.timestamp, local = local != null, path = local, depth = depth,
                            received = !fm.localSender, message = fm,
                        });
                    }
                    else if (fm.type == FriendMessageType.standard)
                    {
                        if (VoiceCodec.tryPeekInline(fm.message, out _))
                        {
                            continue;   // a voice message in the text: no link in it
                        }
                        /* The links of the text itself. The quoted line of a reply is taken out: its links belong to the quoted message. */
                        List<string> links = LinkRule.extract(ReplyQuote.stripForExcerpt(fm.message));
                        for (int k = 0; k < links.Count; k++)
                        {
                            string u = links[k];
                            all.Add(new SharedItem
                            {
                                id = id, n = k, channel = ch, kind = "link", label = u, ts = fm.timestamp, depth = depth,
                                url = Regex.IsMatch(u, "^https?://", RegexOptions.IgnoreCase) ? u : "https://" + u,
                            });
                        }
                    }
                }
            }
            List<SharedItem> items = all.OrderByDescending(x => x.ts).ThenBy(x => x.n).Take(ItemCap).ToList();
            int thumbs = 0;
            int tries = 0;   // a decode that failed counts too
            long thumbBytes = 0;
            foreach (SharedItem it in items)
            {
                if (thumbs >= ThumbMaxCount || tries >= ThumbMaxCount || thumbBytes >= ThumbTotalMax)
                {
                    break;
                }
                if (it.kind == "media" && it.path != null)
                {
                    tries++;
                    it.thumb = thumbOf(it.path);
                    if (it.thumb != null)
                    {
                        thumbs++;
                        thumbBytes += it.thumb.Length;
                    }
                }
            }
            if (remember)
            {
                lock (cacheLock)
                {
                    lastScan[friend.walletAddress.ToString()] = items;
                }
            }
            Logging.info("[SHARED] n={0} read={1} thumbs={2} ms={3}", items.Count, read, thumbs, sw.ElapsedMilliseconds);   // counts only
            return items;
        }

        /** Writes the list that resolve() reads, for a caller that scanned with remember: false. ContactDetails calls it on the main thread right
         *  after the test of its scan and before the push: so the stored list is always the one that the page got last. The list must not change
         *  after this call. Never throws; a null friend, address or list writes nothing. */
        public static void remember(Friend friend, List<SharedItem> items)
        {
            try
            {
                if (friend == null || friend.walletAddress == null || items == null)
                {
                    return;
                }
                string key = friend.walletAddress.ToString();
                if (MemoryFlags.CacheTrim)
                {
                    /* the thumbnails were made for the push the caller already serialized; nothing reads `thumb` after this
                     * call, so the cache keeps a copy of each item without it (same order, every other field the same) */
                    items = items.Select(x => x.withoutThumb()).ToList();
                }
                lock (cacheLock)
                {
                    lastScan[key] = items;
                }
            }
            catch (Exception)
            {
                // the list of before stays, and resolve() answers from it (no log line: this file logs counts only)
            }
        }

        public static string toJson(List<SharedItem> items)
        {
            // The 9th field is `received` (1 / 0). New fields go at the end.
            return JsonConvert.SerializeObject(items.Select(x => new object?[] { x.id, x.n, x.kind, x.label, x.size, x.ts, x.local ? 1 : 0, x.thumb, x.received ? 1 : 0 }));
        }

        /* "Delete from this device": the local copy of a RECEIVED file, from the app's OWN last scan and tested again NOW: it is received, its path
         * is inside the Downloads folder (TransferManager.isInsideDownloadsRoot), and the file there is STILL the one of this message (fileMatches: a
         * path is used again after a delete). A SENT file is the user's original and is never deleted. No text of the page comes here. Off the UI
         * thread. true = deleted, false = refused; an error of the disk THROWS, and the caller logs its type. */
        public static bool deleteLocal(SharedItem? item)
        {
            if (item == null || item.message == null || item.message.localSender)
            {
                return false;
            }
            string? p = item.path;
            bool inside = p != null && TransferManager.isInsideDownloadsRoot(p);
            if (!ViewerRules.mayDeleteLocal(item.kind, item.received, p != null, inside) || p == null)
            {
                return false;
            }
            if (!File.Exists(p) || !fileMatches(item.message, p))
            {
                return false;
            }
            File.Delete(p);
            return true;
        }

        /* "Show in Downloads": the key of the row in the Downloads list, which is the NAME of the stored file, for a RECEIVED file whose copy is in
         * the Downloads folder;
         * null = not shown there. Never a path. */
        public static string? downloadsNameOf(SharedItem? item)
        {
            try
            {
                if (item == null || item.message == null || item.message.localSender)
                {
                    return null;
                }
                string? p = item.path;
                bool inside = p != null && TransferManager.isInsideDownloadsRoot(p);
                if (!ViewerRules.mayShowInDownloads(item.kind, item.received, p != null, inside) || p == null || !File.Exists(p))
                {
                    return null;
                }
                string name = Path.GetFileName(p);
                return string.IsNullOrEmpty(name) ? null : name;
            }
            catch (Exception)
            {
                return null;
            }
        }

        /** The item the WebView named ("<hex id>:<n>"), from C#'s OWN last scan of this conversation; null = unknown. */
        public static SharedItem? resolve(Friend friend, string token)
        {
            if (friend == null || string.IsNullOrEmpty(token) || token.Length > 200)
            {
                return null;
            }
            int sep = token.LastIndexOf(':');
            string id = sep > 0 ? token.Substring(0, sep) : token;
            int n = 0;
            if (sep > 0 && !int.TryParse(token.Substring(sep + 1), System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out n))
            {
                return null;
            }
            if (id.Length == 0 || !id.All(Uri.IsHexDigit))
            {
                return null;
            }
            lock (cacheLock)
            {
                if (!lastScan.TryGetValue(friend.walletAddress.ToString(), out List<SharedItem>? items))
                {
                    return null;
                }
                return items.FirstOrDefault(x => x.id.Equals(id, StringComparison.OrdinalIgnoreCase) && x.n == n);
            }
        }
    }
}
