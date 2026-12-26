/* The storage of a community room: ONE gate, one way in for every row, the sure write, the way to an old row, and the state file.
 * Everything that replaces, empties or changes the list of a room in memory takes the gate first. The order of the locks: gate,
 * the flush of Core, the messages of the friend, the list, the files, the reactions. So Core is asked for a list or a flush with
 * the gate only, never inside the lock of the list. The UI thread never takes the gate, and inside it nothing waits for the UI
 * thread. No MAUI. Contract: docs/contract-commb1.md. */
using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Runtime.CompilerServices;
using System.Runtime.ExceptionServices;
using System.Threading;
using System.Threading.Tasks;

namespace SPIXI;

sealed partial class CommunityStore
{
    private static readonly ConditionalWeakTable<Friend, CommunityStore> stores = new();
    public static CommunityStore of(Friend room) => stores.GetValue(room, r => new CommunityStore(r));

    /** The chat list shows the row of this room again (the app sets it). */
    public static Action<Friend>? rowChanged;
    /** Is the page of this room open (the app sets it)? */
    public static Func<Friend, bool>? isShown;

    private const string StartLine = "This chat starts here";   // text in B2

    private readonly object gate = new();
    private readonly Friend room;
    private readonly CommunityQueue queue;
    private readonly Dictionary<int, long> newest = new();   // channel → the newest stamp ever given or read
    private readonly Dictionary<int, HashSet<long>> unwritten = new();   // the channels that changed since their last sure write, with the numbers of the rows

    private CommunityStore(Friend room)
    {
        this.room = room;
        bool whole = CommunityRules.readMark(room.supportedProtocols, out byte[] contact, out _);
        queue = CommunityQueue.of(Convert.ToHexString(whole ? contact : room.walletAddress.addressNoChecksum));
    }

    /** Runs the job on the queue of the contact, inside the gate. */
    public void post(Action job, bool keep = false) => queue.post(() => { lock (gate) { job(); } }, keep);

    /** The write of the stop of the node, after the job that runs now. */
    public Task last() => queue.last(() => writeAll());

    /** Does this thread hold the gate? */
    public bool held => Monitor.IsEntered(gate);

    /** The write before this load failed: the list in memory stays. */
    public bool keepsList { get; private set; }

    /** Runs the job here, inside the gate, with everything written before it. Never on the UI thread. */
    public void run(Action job)
    {
        lock (gate)
        {
            keepsList = !gone && !writeEverything();
            try
            {
                job();
            }
            finally
            {
                keepsList = false;
            }
        }
    }

    /** Our rows, and what the page asked to write (a read mark). */
    private bool writeEverything()
    {
        IxianHandler.localStorage.flush();
        return writeAll();
    }

    /** The room left the contact list (or another object took its place): nothing of it is written any more. */
    private bool gone => !CommunityGuard.isListed(room);

    /** The one way in for every row of a room, one or many of ONE channel, the oldest first. True = stored in memory and asked
     *  to be written; it counts as written only after sureWrite. */
    public bool insert(int channel, IReadOnlyList<FriendMessage> rows) => IxianHandler.status is not (NodeStatus.stopping or NodeStatus.stopped) && add(channel, rows);

    private bool add(int channel, IReadOnlyList<FriendMessage> rows)
    {
        lock (gate)
        {
            if (rows.Count == 0 || gone || room.getMessages(channel) is not { } list)
            {
                return false;
            }
            foreach (FriendMessage row in rows)
            {
                row.getBytes();   // checks the row first
            }
            long top = newestOf(channel);
            lock (list)
            {
                foreach (FriendMessage row in rows)
                {
                    top = CommunityRules.stamp(Clock.getTimestamp(), Math.Max(top, list.Count > 0 ? list[^1].receivedTimestamp : 0));
                    row.receivedTimestamp = top;   // before the row is in the list
                    row.read |= row.timestamp < room.addedTimestamp;
                    list.Add(row);
                }
            }
            newest[channel] = top;
            changed(channel, rows);
            FriendMessage last = rows[^1];
            room.metaData.setLastMessage(last, channel);
            room.metaData.setLastReceivedMessageIds(last.id, channel);
            room.saveMetaData();
            try
            {
                IxianHandler.localStorage.requestWriteMessages(room.walletAddress, channel);
            }
            catch (Exception e)
            {
                Logging.warn("Community: a write was not taken (" + e.GetType().Name + ")");   // the next sure write takes it
            }
            return true;
        }
    }

    private void changed(int channel, IEnumerable<FriendMessage> rows)
    {
        if (!unwritten.TryGetValue(channel, out HashSet<long>? numbers))
        {
            unwritten[channel] = numbers = new();
        }
        foreach (FriendMessage row in rows)
        {
            numbers.Add(numberOf(row));
            expect(channel, row);
        }
    }

    /** The newest stamp of a channel: from the disk once, then from our own rows. */
    private long newestOf(int channel) => newest.TryGetValue(channel, out long top) ? top
        : IxianHandler.localStorage.readLastMessages(room, channel, 0, 1).LastOrDefault()?.receivedTimestamp ?? 0;

    /** Writes the channel and compares it with the disk. True = done: the
     *  newest row of the list and each row with a number that changed are on the disk. My own row that still waits has no number:
     *  only its place as the newest one is looked at. */
    public bool sureWrite(int channel)
    {
        lock (gate)
        {
            if (gone)
            {
                return false;
            }
            for (int attempt = 0; attempt < 2; attempt++)
            {
                try
                {
                    if (!room.channels!.hasChannel(channel))
                    {
                        forgetGone();
                        return true;
                    }
                    if (room.getMessages(channel) is { Count: > 0 } list)   // an empty channel has nothing to write
                    {
                        IxianHandler.localStorage.flush();
                        IxianHandler.localStorage.requestWriteMessages(room.walletAddress, channel);
                        IxianHandler.localStorage.flush();
                        if (!isWritten(channel, list))
                        {
                            continue;
                        }
                    }
                    unwritten.Remove(channel);
                    return true;
                }
                catch (Exception e)
                {
                    Logging.warn("Community: a write was not taken (" + e.GetType().Name + ")");
                }
            }
            return false;
        }
    }

    private bool isWritten(int channel, List<FriendMessage> list)
    {
        byte[] newestId;
        Dictionary<long, string> want = new();
        lock (list)
        {
            newestId = list[^1].id;
            if (unwritten.TryGetValue(channel, out HashSet<long>? numbers))
            {
                foreach (FriendMessage row in list)
                {
                    if (numberOf(row) is long number and not 0 && numbers.Contains(number))
                    {
                        want[number] = hash(row);
                    }
                }
            }
        }
        if (IxianHandler.localStorage.readLastMessages(room, channel, 0, 1).LastOrDefault()?.id.SequenceEqual(newestId) != true)
        {
            return false;
        }
        Dictionary<long, string> have = want.Count > 0 ? readBack(channel, want.Keys) : want;
        return want.All(w => have.TryGetValue(w.Key, out string? h) && h == w.Value);
    }

    /** Each channel with a change that is not written yet; one that fails does not stop the others. */
    public bool writeAll()
    {
        lock (gate)
        {
            return unwritten.Keys.ToList().Count(channel => !sureWrite(channel)) == 0;
        }
    }

    /** The page load, and every deeper read: a sure write first, then the list comes from the disk. */
    public List<FriendMessage>? load(int channel, int count)
    {
        lock (gate)
        {
            IxianHandler.localStorage.flush();
            if (unwritten.ContainsKey(channel) && !sureWrite(channel))
            {
                return room.getMessages(channel);   // not written: the list in memory stays
            }
            string key = room.walletAddress.ToString();
            CoreMessageWriter.arrivals.beforeReread(key, channel, CoreMessageWriter.instance);
            count = CommunityRules.window(count);
            List<FriendMessage>? list = room.getMessages(channel, count);
            if (list != null)
            {
                CoreMessageWriter.arrivals.trimSameSecondHead(list, list.Count >= count, Reserve - 1);
                CoreMessageWriter.arrivals.afterReread(key, channel, list, CoreMessageWriter.nowMs(), CoreMessageWriter.instance);
            }
            return list;
        }
    }

    /** Low memory: not while the page is open. */
    public void free()
    {
        lock (gate)
        {
            if (isShown?.Invoke(room) != true && writeEverything())
            {
                room.freeMemory();
            }
        }
    }

    /** Takes channels out of the room (`remove`), with their unread messages and their last message. */
    public void dropChannels(IReadOnlyCollection<int> channels, Action remove)
    {
        lock (gate)
        {
            writeAll();
            int unread = channels.Sum(c => unreadOf(c, CommunityRules.window((long)room.metaData.unreadMessageCount + 101)));
            remove();
            forgetGone();
            room.metaData.unreadMessageCount = Math.Max(0, room.metaData.unreadMessageCount - unread);
            if (channels.Contains(room.metaData.lastMessageChannel))
            {
                room.metaData.setLastMessage(null, 0);
            }
            room.saveMetaData();
            settle();
            rowChanged?.Invoke(room);
        }
    }

    /** The channels that the room does not have any more: nothing of them is written or expected. */
    private void forgetGone()
    {
        lock (gate)
        {
            List<int> have = channels();
            unwritten.Keys.Where(c => !have.Contains(c)).ToList().ForEach(c => unwritten.Remove(c));
            cleared.RemoveWhere(c => !have.Contains(c));
            expected.Keys.Where(k => !have.Contains(k.channel)).ToList().ForEach(k => expected.Remove(k));
            newest.Keys.Where(c => !have.Contains(c)).ToList().ForEach(c => newest.Remove(c));
        }
    }

    /** Is this person the sender of a row in memory? */
    public bool hasSender(Address person)
    {
        foreach (int channel in channels())
        {
            if (room.getMessages(channel) is { } list)
            {
                lock (list)
                {
                    if (list.Exists(m => m.senderAddress != null && m.senderAddress.SequenceEqual(person)))
                    {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    private List<int> channels()
    {
        lock (room.channels!.channels)
        {
            return room.channels!.channels.Values.Select(c => c.index).ToList();
        }
    }

    // ---- a row that Core does not have in memory

    /** More rows than the number says: lines of the app and my own waiting rows have no number. */
    private const int Reserve = 8;

    /** Changes rows by their numbers, however old they are, and writes them before the gate opens. `change` gets the row inside
     *  the lock of the list; true = it changed the row. Several changes read once, at the deepest. `pageRows` = the rows that the
     *  open page shows. Returns how many rows changed. A number that is in no row reads the channel to its start: so a caller
     *  does not ask for one that is newer than everything it stored. An IOException says that the rows could not be looked for,
     *  because a write before it failed: that is not "not there". */
    public int change(int channel, IReadOnlyCollection<long> numbers, Func<long, FriendMessage, bool> change, int pageRows = 0)
    {
        lock (gate)
        {
            if (numbers.Count == 0 || gone || room.getMessages(channel) is not { } list)
            {
                return 0;
            }
            bool deep = false;
            if (!holds(list, numbers, out long rows))
            {
                deep = true;
                while (load(channel, CommunityRules.window(rows)) is { } read)
                {
                    list = read;
                    if (holds(list, numbers, out _) || read.Count < CommunityRules.window(rows) - Reserve)
                    {
                        break;   // every row is there, or the channel starts here
                    }
                    rows *= 2;
                }
                if (unwritten.ContainsKey(channel) && !holds(list, numbers, out _))
                {
                    throw new IOException("The rows of this channel are not written yet.");
                }
            }
            List<FriendMessage> found = new();
            int unread = 0;
            ExceptionDispatchInfo? failed = null;
            lock (list)
            {
                for (int i = 0; i < list.Count && failed == null; i++)
                {
                    FriendMessage row = list[i];
                    long number = numberOf(row);
                    if (number == 0 || !numbers.Contains(number))
                    {
                        continue;
                    }
                    bool waited = isUnread(row);
                    byte[] before = row.getBytes();
                    try
                    {
                        if (change(number, row))
                        {
                            row.getBytes();   // checks the row; an exception keeps the old one
                            found.Add(row);
                            unread += waited && row.message == "" ? 1 : 0;
                        }
                    }
                    catch (Exception e)
                    {
                        list[i] = new FriendMessage(before);
                        failed = ExceptionDispatchInfo.Capture(e);
                    }
                }
            }
            if (found.Count > 0)
            {
                changed(channel, found);
                CoreMessageWriter.arrivals.markDirty(room.walletAddress.ToString(), channel);
                sureWrite(channel);
                room.metaData.unreadMessageCount = Math.Max(0, room.metaData.unreadMessageCount - unread);
                byte[]? last = room.metaData.lastMessage?.id;
                if (last != null && found.Find(f => f.id.SequenceEqual(last)) is FriendMessage shown)
                {
                    room.metaData.setLastMessage(shown.message != "" ? shown : newestLive(), shown.message != "" ? channel : lastChannel);
                }
                room.saveMetaData();
                rowChanged?.Invoke(room);
            }
            if (deep)
            {
                load(channel, Math.Max(101, pageRows + 1));   // the small window again
            }
            failed?.Throw();   // after the rows before it are stored
            return found.Count;
        }
    }

    private static long numberOf(FriendMessage row) => CommunityRules.numberOf(row.id, row.transferId, row.localSender);

    /** Is each of the numbers in the list? If not: how many rows a read needs at least. My own row gets its number late, so it can
     *  stand below rows with a lower one: only the row itself, or the start of the channel, ends the search. */
    private static bool holds(List<FriendMessage> list, IReadOnlyCollection<long> numbers, out long rows)
    {
        long lowest = numbers.Min();
        lock (list)
        {
            List<long> have = list.Select(numberOf).Where(n => n != 0).ToList();
            rows = Math.Max(list.Count, have.Count > 0 ? have.Max() - lowest : 0) + 2 * Reserve;
            return numbers.All(have.Contains);
        }
    }

    // ---- the last message: without one a chat has no row in the chat list

    private int lastChannel;   // the channel of the row that newestLive found

    /** The newest row of all channels that still has a content; when each one is deleted, the newest row. The storage stamp orders
     *  the rows of one channel; between channels the time of the message decides. */
    private FriendMessage? newestLive()
    {
        FriendMessage? best = null, any = null;
        foreach (int channel in channels())
        {
            if (room.getMessages(channel) is not { } list)
            {
                continue;
            }
            lock (list)
            {
                FriendMessage? live = list.FindLast(m => ChatHeal.isLive(m.type, m.message)), row = live ?? list.LastOrDefault();
                if (live != null && (best == null || live.timestamp > best.timestamp))
                {
                    (best, lastChannel) = (live, channel);
                }
                if (best == null && row != null && (any == null || row.timestamp > any.timestamp))
                {
                    (any, lastChannel) = (row, channel);
                }
            }
        }
        return best ?? any;
    }

    /** At the end of each job, and once at each start: a room is never without a row in the chat list. At a start the last message
     *  must be a row that the room has; if it is not, it goes, and the unread count follows the rows. */
    public void settle(bool start = false)
    {
        lock (gate)
        {
            if (gone || room.metaData.botInfo == null)
            {
                return;
            }
            if (room.metaData.lastMessage is FriendMessage known)
            {
                if (!start || inMemory(room.metaData.lastMessageChannel, l => l.Exists(m => m.id.SequenceEqual(known.id) && m.message == known.message)))
                {
                    return;
                }
                room.metaData.setLastMessage(null, 0);
                room.metaData.unreadMessageCount = Math.Min(room.metaData.unreadMessageCount, channels().Sum(c => unreadOf(c, CommunityRules.window((long)room.metaData.unreadMessageCount + 101))));
            }
            if (newestLive() is FriendMessage last)
            {
                room.metaData.setLastMessage(last, lastChannel);
                room.saveMetaData();
            }
            else
            {
                FriendMessage line = new(CommunityRules.lineId(), StartLine, Clock.getTimestamp(), false, FriendMessageType.standard) { read = true };
                add(room.metaData.botInfo!.defaultChannel, new[] { line });   // also while the node stops or starts
                writeAll();
            }
            rowChanged?.Invoke(room);
        }
    }

    private bool inMemory(int channel, Func<List<FriendMessage>, bool> test)
    {
        if (room.getMessages(channel) is not { } list)
        {
            return false;
        }
        lock (list)
        {
            return test(list);
        }
    }

    private static bool isUnread(FriendMessage row) => !row.read && !row.localSender && row.message != "";

    /** The unread messages of a channel: from the newest row down to the first one of others that is read. */
    private int unreadOf(int channel, int rows)
    {
        List<FriendMessage> disk = IxianHandler.localStorage.readLastMessages(room, channel, 0, rows);
        int seen = disk.FindLastIndex(m => m.read && !m.localSender && m.message != "");
        return disk.Skip(seen + 1).Count(isUnread);
    }

    /** The state text that the last finished job of this queue kept, when a client runs: it can be newer than the file. Never a
     *  text that the client gives now: that one can name messages whose job still waits. */
    public Func<string?>? present;

    /** "Delete history" (a job of the queue): the messages, the state and the clean-up of the app, then the state again, so that
     *  the deleted messages do not come back, the one row of an empty room, and last the open page. */
    public void deleteHistory(Action cleanUp, Action show)
    {
        lock (gate)
        {
            if (gone)
            {
                return;
            }
            string? state = present?.Invoke() ?? readState();
            string folder = Path.GetDirectoryName(statePath(room))!;
            CoreMessageWriter.arrivals.forgetAddress(room.walletAddress.ToString());
            for (int attempt = 0; attempt < 3 && (attempt == 0 || Directory.Exists(folder)); attempt++)
            {
                IxianHandler.localStorage.flush();
                try
                {
                    room.deleteHistory();
                }
                catch (Exception e) when (e is IOException or UnauthorizedAccessException)
                {
                    Logging.warn("Community: the chat folder is in use (" + e.GetType().Name + ")");
                }
                room.flushHistory();
            }
            unwritten.Clear();
            forgetExpected();
            try
            {
                cleanUp();
                if (state != null)
                {
                    writeState(state);
                }
            }
            finally
            {
                settle();
                rowChanged?.Invoke(room);
                show();
            }
        }
    }
}
