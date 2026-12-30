/* The threads of the 1:1 chats — the app half of ThreadRules: one list per contact, in the file Chats/<address>.threads.json beside Core's
 * folder of the contact (not in it: Core removes that folder whole, and a file that is made in it at that moment stops the removal). No
 * backup takes this folder. `forget` takes the file away: with "Clear chat", with the contact, with the wipe.
 * Core's channel list (friend.channels) stays empty for a 1:1 contact: with one, Core refuses each number that is not in it.
 * Any thread may call. No Core call is made under the gate. A log line holds a fixed word and an exception type only. */
using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;

namespace SPIXI.Meta;

public static class SThreads
{
    public const string FileEnd = ".threads.json";
    private const long WantedMs = 15000;   // an open that never came does not choose the thread of a later one

    private static readonly object gate = new object();
    private static readonly Dictionary<string, ThreadList> lists = new Dictionary<string, ThreadList>(StringComparer.Ordinal);
    private static int forgets;   // how many times `forget` ran
    private static readonly Dictionary<string, bool> marks = new Dictionary<string, bool>(StringComparer.Ordinal);   // rowMark, for a chat whose list is not read yet
    private static (string address, int? n, long at) wanted = ("", null, 0);   // the thread that the next open of this chat shows; null = that of its notification

    public static bool on(Friend? f) => EveryThreadFlags.On && f != null && f.type == FriendType.Normal && !f.bot;

    private static string folderOf(string address) => Path.Combine(Config.spixiUserFolder, "Chats", address);
    private static string fileOf(string address) => folderOf(address) + FileEnd;

    /** Reads or changes the list of `f` under the gate; `change` answers whether the file has to be written. A chat with no thread has no
     *  file. The file gets the list of the moment, so the order of two writers does not matter. */
    private static void with(Friend f, Func<ThreadList, bool> change, FriendMessage? isNew = null)
    {
        string address = f.walletAddress.ToString();
        ThreadList? l;
        lock (gate) l = known(address);
        while (l == null)
        {
            int then;
            lock (gate) then = forgets;
            ThreadList built = fromCore(f, address, isNew);   // reads Core's lists: not under the gate
            lock (gate)
                if ((l = known(address)) == null && then == forgets) lists[address] = l = built;   // else what was read can be deleted since: again
        }
        bool write;
        lock (gate)
        {
            if (lists.TryGetValue(address, out ThreadList? now)) l = now; else lists[address] = l = new ThreadList();   // deleted since: a new one
            write = change(l) && l.rows.Count > 0;
        }
        if (!write || gone(f)) return;
        lock (gate)
        {
            if (!lists.TryGetValue(address, out ThreadList? still) || !ReferenceEquals(still, l)) return;   // forgotten since
            try
            {
                string path = fileOf(address);
                File.WriteAllBytes(path + ".tmp", l.toBytes());
                File.Move(path + ".tmp", path, true);
            }
            catch (Exception e) { Logging.warn("threads: the list was not written (" + e.GetType().Name + ")"); }
        }
    }

    /** A contact that is gone took its messages along: a write would bring its list back. */
    private static bool gone(Friend f) { try { return FriendList.getFriend(f.walletAddress) == null; } catch (InvalidOperationException) { return false; } }   // Core changed its list under the read

    /** The list in memory, else its file. Under the gate. */
    private static ThreadList? known(string address)
    {
        if (!lists.TryGetValue(address, out ThreadList? l) && (l = stored(address)) != null) lists[address] = l;
        return l;
    }

    /** The file; null = none yet, not readable, or left behind by messages that are gone. Under the gate: a delete never meets an open file. */
    private static ThreadList? stored(string address)
    {
        try
        {
            if (Directory.Exists(folderOf(address)) && File.Exists(fileOf(address))) return ThreadList.fromBytes(File.ReadAllBytes(fileOf(address)));
        }
        catch (Exception e) { Logging.warn("threads: the list was not read (" + e.GetType().Name + ")"); }
        return null;
    }

    /** The first list: Core's folders and the read marks of their messages. Core holds `isNew` already; its caller counts it. */
    private static ThreadList fromCore(Friend f, string address, FriendMessage? isNew)
    {
        ThreadList l = new ThreadList();
        foreach ((int n, long at) in onDisk(address).OrderByDescending(d => d.at).Take(ThreadList.Max))
        {
            List<FriendMessage> rows = snapshot(f, n);
            l.arrived(n, at, rows.Exists(m => m.localSender), null);
            l.row(n)!.unread = waiting(rows.FindAll(m => m != isNew));
        }
        l.settle(f.metaData.unreadMessageCount);
        return l;
    }

    private static int waiting(List<FriendMessage> rows) =>
        rows.Count(m => !m.read && UnreadRule.countsAsUnread(m.type, m.localSender, false, UnreadRule.isSystemLineId(m.id)));

    private static List<(int n, long at)> onDisk(string address)
    {
        List<(int, long)> found = new List<(int, long)>();
        try
        {
            if (Directory.Exists(folderOf(address)))
                foreach (DirectoryInfo d in new DirectoryInfo(folderOf(address)).GetDirectories())
                    if (int.TryParse(d.Name, System.Globalization.NumberStyles.AllowLeadingSign, System.Globalization.CultureInfo.InvariantCulture, out int n) && n != 0)
                        found.Add((n, new DateTimeOffset(d.LastWriteTimeUtc).ToUnixTimeSeconds()));
        }
        catch (Exception e) { Logging.warn("threads: the folders were not read (" + e.GetType().Name + ")"); }
        return found;
    }

    /** Node stored a new message (never an update of one). */
    public static void arrived(Friend? f, int channel, FriendMessage m)
    {
        if (channel == 0 || !on(f)) return;
        string? words = m.localSender && m.type == FriendMessageType.standard && !VoiceCodec.tryPeekInline(m.message, out _) ? ReplyQuote.stripForExcerpt(m.message) : null;
        bool away = false; int waits = 0;
        with(f!, l => { away = l.rest > 0 && l.row(channel) == null; return false; }, m);
        if (away) waits = waiting(snapshot(f!, channel).FindAll(x => x != m));   // it had left the list: its unread ones come back with it
        with(f!, l => { l.arrived(channel, m.receivedTimestamp, m.localSender, words, waits); if (m.localSender) l.open = channel; return true; }, m);   // he writes only in the thread on his page
    }

    /** One more unread message: Core's count of the contact, and the thread's own. The caller saves the contact. */
    public static void count(Friend f, int channel)
    {
        if (!on(f)) { f.metaData.unreadMessageCount++; return; }
        with(f, l => { bool write = l.settle(f.metaData.unreadMessageCount) || channel != 0; l.count(channel); f.metaData.unreadMessageCount++; return write; });
    }

    public static int unreadOf(Friend f, int channel)
    {
        int unread = f.metaData.unreadMessageCount;
        if (on(f)) with(f, l => { bool write = l.settle(unread); unread = l.unreadOf(channel, unread); return write; });
        return unread;
    }

    /** The user sees this thread now. The count of the contact keeps what waits in the others. The caller saves the contact. */
    public static void seen(Friend f, int channel)
    {
        if (!on(f)) { f.metaData.unreadMessageCount = 0; return; }
        with(f, l => { f.metaData.unreadMessageCount = l.seen(channel, f.metaData.unreadMessageCount); return true; });
    }

    /** A notification was shown for a message of this thread: a tap on it opens the thread. */
    public static void noticed(Friend f, int channel) { if (on(f)) with(f, l => { bool write = l.notice != channel; l.notice = channel; return write; }); }

    /** The next open of this chat shows this thread; null = the thread of its last notification. */
    public static void want(Friend f, int? channel) { lock (gate) { wanted = (f.walletAddress.ToString(), channel, Environment.TickCount64); } }

    /** What `want` asked for this chat, one time; null = nothing. */
    public static int? takeWanted(Friend f)
    {
        int? n = null;
        if (on(f)) with(f, l =>
        {
            if (wanted.address != f.walletAddress.ToString()) return false;
            if (Environment.TickCount64 - wanted.at < WantedMs) n = wanted.n ?? l.openOn(true, f.metaData.unreadMessageCount);
            wanted = ("", null, 0);
            return false;
        });
        return n;
    }

    /** Which thread does the page of `f` open on: the one that was asked for, else the one that the user had open last. */
    public static int openOn(Friend f)
    {
        if (!on(f)) return f.metaData.lastMessageChannel;
        int n = 0;
        if (takeWanted(f) is int asked) n = asked; else with(f, l => { n = l.openOn(false, 0); return false; });
        opened(f, n);
        return n;
    }

    /** The page shows this thread now. */
    public static void opened(Friend f, int channel)
    {
        if (!on(f)) return;
        bool known = false;
        with(f, l => { known = channel == 0 || l.row(channel) != null; bool write = known && l.open != channel; if (known) l.open = channel; return write; });
        if (known) return;
        List<FriendMessage> rows = snapshot(f, channel);
        if (rows.Count == 0) return;   // a new thread gets into the list with its first message
        (long, int, bool) facts = (rows[^1].receivedTimestamp, waiting(rows), rows.Exists(m => m.localSender));
        with(f, l => { l.opened(channel, () => facts); return true; });
    }

    public static int fresh(Friend f)
    {
        int n = 0;
        HashSet<int> used = onDisk(f.walletAddress.ToString()).Select(d => d.n).ToHashSet();
        with(f, l => { n = l.fresh(DateTimeOffset.UtcNow.ToUnixTimeSeconds(), used.Contains); return false; });
        return n;
    }

    /** What the page's title needs: has the chat threads · the name of this one · what is unread in the others · the user wrote in it. */
    public static (bool any, string name, int elsewhere, bool own) titleOf(Friend f, int channel)
    {
        (bool, string, int, bool) t = (false, "", 0, false);
        with(f, l =>
        {
            int all = f.metaData.unreadMessageCount;
            t = (l.rows.Count > 0 || channel != 0, l.row(channel)?.name ?? "", Math.Max(0, all - l.unreadOf(channel, all)), l.row(channel)?.mine == true);
            return false;
        });
        return t;
    }

    public static bool exists(Friend f, int channel)
    {
        bool here = channel == 0;
        with(f, l => { here |= l.row(channel) != null; return false; });
        return here || onDisk(f.walletAddress.ToString()).Exists(d => d.n == channel);
    }

    /** Has the chat of this row more than the main chat: the question before "Delete chat" says that all threads go. One look at the disk
     *  per chat, for its file only. */
    public static bool rowMark(string address)
    {
        if (!EveryThreadFlags.On) return false;
        lock (gate)
        {
            if (lists.TryGetValue(address, out ThreadList? l)) return l.rows.Count > 0;
            if (!marks.TryGetValue(address, out bool has)) marks[address] = has = File.Exists(fileOf(address));
            return has;
        }
    }

    public static bool any(Friend? f) { bool has = false; if (on(f)) with(f!, l => { has = l.rows.Count > 0; return false; }); return has; }

    /** A page of the panel from the place `from`: the main chat, then ThreadList.order; `more` = there are others behind it. Off the UI thread. */
    public static (List<ThreadRow> rows, bool more) page(Friend f, int from)
    {
        List<int> disk = onDisk(f.walletAddress.ToString()).Select(d => d.n).ToList();
        List<ThreadRow> rows = new List<ThreadRow>();
        bool more = false;
        int total = f.metaData.unreadMessageCount;
        with(f, l =>
        {
            List<int> all = l.order(disk).Prepend(0).ToList();
            foreach (int n in all.Skip(from).Take(ThreadList.PageSize)) { ThreadRow? r = l.row(n); rows.Add(new ThreadRow { n = n, name = r?.name ?? "", mine = r?.mine == true, unread = l.unreadOf(n, total), at = r?.at ?? 0 }); }
            more = all.Count > (long)from + ThreadList.PageSize;
            return false;
        });
        return (rows, more);
    }

    /** The thread that holds this message of mine, `fallback` = none does. Core names thread 0 when it reports "sent" and "failed". */
    public static int holding(Friend f, byte[] id, int fallback)
    {
        if (!on(f) || f.getMessage(fallback, id) != null) return fallback;
        List<int> mine = new List<int>();
        with(f, l => { mine = l.rows.Where(r => r.mine).OrderByDescending(r => r.at).Select(r => r.n).ToList(); return false; });
        foreach (int n in mine.Prepend(0)) if (n != fallback && f.getMessage(n, id) != null) return n;
        return fallback;
    }

    /** The main chat, then the threads, each with the time of its newest arrival (the main chat: always worth a look), the newest first. */
    internal static List<(int n, long at)> arrivals(Friend f)
    {
        List<(int n, long at)> all = new List<(int, long)>();
        if (on(f)) with(f, l => { all = l.rows.Select(r => (r.n, r.at)).OrderByDescending(r => r.at).ToList(); return false; });
        return all.Prepend((0, long.MaxValue)).ToList();
    }

    internal static List<FriendMessage> snapshot(Friend f, int channel)
    {
        List<FriendMessage>? rows = f.getMessages(channel);
        if (rows == null) return new List<FriendMessage>();
        lock (rows) return new List<FriendMessage>(rows);
    }

    /** The messages of the contact are gone, or all of them (null): the list and its file go too, also one that was written since. */
    public static void forget(string? address)
    {
        SAgentWork.forget(address);
        lock (gate)
        {
            forgets++;
            if (address == null) { lists.Clear(); marks.Clear(); } else { lists.Remove(address); marks.Remove(address); }
            string[] files = address != null ? new[] { fileOf(address), fileOf(address) + ".tmp" } : Array.Empty<string>();
            try { if (address == null) files = Directory.GetFiles(Path.Combine(Config.spixiUserFolder, "Chats"), "*" + FileEnd + "*"); } catch (Exception e) { Logging.warn("threads: no folder of the lists (" + e.GetType().Name + ")"); }
            foreach (string file in files)
                try { File.Delete(file); } catch (Exception e) { Logging.warn("threads: a list was not deleted (" + e.GetType().Name + ")"); }
        }
    }
}
