using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;

namespace SPIXI
{
    /* DOWNLOADS: who sent each file, and where it is in the chat.
     *
     * A stored file belongs to a sender ONLY through a RECEIVED file message whose stored path leads to it AND that FileMatch.matches accepts (a path
     * is used again after a delete: the size, or the last message that wrote the name, decides; a message that knows no size is accepted by its path
     * alone). The newest such message wins. Never by the name: a second file of the same name is stored as `name-1.ext`, and a name does not say who
     * sent it. A file with no such message has no sender and no "Show in chat"; nothing is guessed.
     *
     * It runs OFF the UI thread, after the list is on the screen: it reads the history of each 1:1 chat and group from the disk, newest first, at
     * most HistoryCap messages for each channel (an older file shows no sender). Bots are left out. The log has counts and milliseconds only. The
     * page only sends back a file NAME (`ixian:showDownloadInChat:<name>`); it goes through TransferManager.resolveDownloadPath, as for open and
     * delete, and the path is then looked up in THIS index. */
    public sealed class DownloadSource
    {
        public Friend friend = null!;
        public string label = "";      // the conversation's display name
        public string key = "";        // an opaque per-scan key for the shell's filter (never an address)
        public string idHex = "";      // the file message id (C#'s own)
        public int channel = 0;
        public int depth = 0;          // messages newer than it in its channel (for the jump into the chat)
        public long receivedAt = 0;    // the newest message wins, across all chats
        public FriendMessage message = null!;   // tested again at each look-up: the path can be used again while the page is open
    }

    public static class DownloadsIndex
    {
        public const int HistoryCap = 20000;

        private static readonly object indexLock = new object();
        private static Dictionary<string, DownloadSource> byPath = new Dictionary<string, DownloadSource>(StringComparer.Ordinal);
        private static long generation = 0;   // of two builds at the same time only the NEWEST one publishes

        private static string norm(string full)
        {
            string p = Path.GetFullPath(full);
            return OperatingSystem.IsWindows() || OperatingSystem.IsMacCatalyst() || OperatingSystem.IsIOS() ? p.ToLowerInvariant() : p;
        }

        /** Every chat is gone: the index is empty, and a build that runs now publishes nothing. */
        public static void clear()
        {
            lock (indexLock)
            {
                generation++;
                byPath = new Dictionary<string, DownloadSource>(StringComparer.Ordinal);
            }
        }

        /** Makes the index (path → sender) again. Off the UI thread. null = a NEWER build started, or clear() ran, meanwhile: this caller pushes
         * nothing. */
        public static Dictionary<string, DownloadSource>? build()
        {
            System.Diagnostics.Stopwatch sw = System.Diagnostics.Stopwatch.StartNew();
            long myGen;
            lock (indexLock)
            {
                myGen = ++generation;
            }
            Dictionary<string, DownloadSource> map = new Dictionary<string, DownloadSource>(StringComparer.Ordinal);
            List<Friend> friends;
            lock (FriendList.friends)
            {
                friends = new List<Friend>(FriendList.friends);
            }
            int read = 0;
            int k = 0;
            foreach (Friend f in friends)
            {
                if (f == null || f.bot || (f.type != FriendType.Normal && f.type != FriendType.Group))
                {
                    continue;
                }
                string key = "s" + (k++).ToString(System.Globalization.CultureInfo.InvariantCulture);
                string nick = f.nickname ?? "", label = nick == "" || MemberNameRule.shown(nick) != "" ? nick : AddAgainRules.shortAddress(f.walletAddress.ToString());
                string root = Path.Combine(IxianHandler.localStorage.documentsPath, "Chats", f.walletAddress.ToString());
                if (!Directory.Exists(root))
                {
                    continue;
                }
                foreach (string dir in Directory.GetDirectories(root))
                {
                    if (!int.TryParse(Path.GetFileName(dir), System.Globalization.NumberStyles.Integer, System.Globalization.CultureInfo.InvariantCulture, out int ch))
                    {
                        continue;
                    }
                    List<FriendMessage> hist;
                    try
                    {
                        hist = IxianHandler.localStorage.readLastMessages(f, ch, 0, HistoryCap);
                    }
                    catch (Exception)
                    {
                        continue;
                    }
                    read += hist.Count;
                    int depth = 0;
                    for (int i = hist.Count - 1; i >= 0; i--, depth++)
                    {
                        FriendMessage fm = hist[i];
                        if (fm == null || fm.id == null || fm.localSender || fm.type != FriendMessageType.fileHeader || string.IsNullOrEmpty(fm.message))
                        {
                            continue;
                        }
                        string? full = SContacts.receivedMediaPathOfPublic(fm);
                        if (full == null)
                        {
                            continue;
                        }
                        if (!SharedItems.fileMatches(fm, full))
                        {
                            continue;   // the path was used again: the file there is not the one of this message
                        }
                        string n = norm(full);
                        long at = fm.receivedTimestamp > 0 ? fm.receivedTimestamp : fm.timestamp;
                        // Newest first inside a channel; across the chats the newest message that wrote this path wins.
                        if (!map.TryGetValue(n, out DownloadSource? had) || at > had.receivedAt)
                        {
                            map[n] = new DownloadSource { friend = f, label = label, key = key, idHex = Crypto.hashToString(fm.id), channel = ch, depth = depth, receivedAt = at, message = fm };
                        }
                    }
                }
            }
            lock (indexLock)
            {
                if (myGen != generation)
                {
                    return null;
                }
                byPath = map;
            }
            Logging.info("[DOWNLOADS] matched={0} read={1} ms={2}", map.Count, read, sw.ElapsedMilliseconds);   // counts only
            return map;
        }

        /** The sender of the file at `full` (C#-resolved path), from the last build; null = none. */
        public static DownloadSource? sourceOf(string full)
        {
            if (string.IsNullOrEmpty(full))
            {
                return null;
            }
            string n;
            try { n = norm(full); } catch (Exception) { return null; }
            DownloadSource? hit;
            lock (indexLock)
            {
                hit = byPath.TryGetValue(n, out DownloadSource? s) ? s : null;
            }
            // The file there must STILL be the one that the message wrote: a delete and a new download of the same name use the path again.
            return hit != null && FileMatch.matches(hit.message, full) ? hit : null;
        }

        /** The two pushes with the senders, from ONE state of the index, so that names and pictures cannot come from two builds. Off the UI thread
         * (it reads the picture files).
         *  senders = [[file name, name of the sender, key of the sender], …] for the files that HAVE a sender. avatars (setDownloadAvatars) = [[key
         *  of the sender, data URI], …] for the senders that HAVE a picture file on this device; nothing is fetched. What is no such picture or is
         *  too large is left out (S10FixRules.avatarUriOk; the page tests the same); one entry for each key, at most S10FixRules.MaxAvatarEntries.
         *  The address is never sent: the key is "s<n>" and is valid for one build only. */
        public static void pushJson(IEnumerable<string> fullPaths, out string senders, out string avatars)
        {
            Dictionary<string, DownloadSource> snap;
            lock (indexLock)
            {
                snap = byPath;
            }
            List<string[]> rows = new List<string[]>();
            List<string[]> faces = new List<string[]>();
            HashSet<string> seen = new HashSet<string>(StringComparer.Ordinal);
            foreach (string p in fullPaths)
            {
                DownloadSource? s = sourceIn(snap, p);
                if (s == null)
                {
                    continue;
                }
                rows.Add(new string[] { Path.GetFileName(p), s.label, s.key });
                if (faces.Count >= S10FixRules.MaxAvatarEntries || !seen.Add(s.key))
                {
                    continue;
                }
                try
                {
                    string? avatar = IxianHandler.localStorage.getAvatarPath(s.friend.walletAddress.ToString());
                    if (string.IsNullOrEmpty(avatar))
                    {
                        continue;
                    }
                    string uri = Utils.imageToDataUri(avatar);
                    if (S10FixRules.avatarUriOk(uri))
                    {
                        faces.Add(new string[] { s.key, uri });
                    }
                }
                catch (Exception)
                {
                    // no avatar for this sender
                }
            }
            senders = JsonConvert.SerializeObject(rows);
            avatars = JsonConvert.SerializeObject(faces);
        }

        /** sourceOf against a snapshot taken once by the caller. */
        private static DownloadSource? sourceIn(Dictionary<string, DownloadSource> snap, string full)
        {
            if (string.IsNullOrEmpty(full))
            {
                return null;
            }
            string n;
            try { n = norm(full); } catch (Exception) { return null; }
            DownloadSource? hit = snap.TryGetValue(n, out DownloadSource? s) ? s : null;
            return hit != null && FileMatch.matches(hit.message, full) ? hit : null;
        }
    }
}
