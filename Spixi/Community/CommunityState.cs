/* The state file of a community room. It says up to where the messages of the service are stored, so a new one is
 * written only after a read back from the disk. Contract: docs/contract-commb1.md. */
using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;

namespace SPIXI;

sealed partial class CommunityStore
{
    /** In the chat folder of the room, beside the channel folders: it lives and dies with the messages, and Core reads only the
     *  channel folders there. */
    private static string statePath(Friend room) => Path.Combine(IxianHandler.localStorage.documentsPath, "Chats", room.walletAddress.ToString(), "community.state");
    public static bool hasState(Friend room) => File.Exists(statePath(room));

    /** What must be on the disk since the last saved state: channel and number → the hash of the row. */
    private readonly Dictionary<(int channel, long number), string> expected = new();
    private readonly HashSet<int> cleared = new();   // channels that began again: only the expected rows are there
    private long expectedSince;

    private void expect(int channel, FriendMessage row)
    {
        if (numberOf(row) is long number and not 0)
        {
            expectedSince = expected.Count + cleared.Count == 0 ? Environment.TickCount64 : expectedSince;
            expected[(channel, number)] = hash(row);
        }
    }

    private void forgetExpected()
    {
        expected.Clear();
        cleared.Clear();
    }

    private static string hash(FriendMessage row)
    {
        lock (row.reactions)
        {
            return CommunityRules.rowHash(row.message, row.reactions.TryGetValue("like", out List<ReactionData>? likes)
                ? likes.Select(l => Convert.ToHexString(l.sender.addressNoChecksum) + ":" + l.data) : Array.Empty<string>());
        }
    }

    /** Is it time to save the state (CommunityRules.stateDue)? */
    public bool stateDue()
    {
        lock (gate)
        {
            return CommunityRules.stateDue(expected.Count, expected.Count + cleared.Count == 0 ? 0 : Environment.TickCount64 - expectedSince);
        }
    }

    /** A sure write, the read back, and only then the state. False = the rows are not on the disk, also after a second write: the
     *  old state stays, and the messages come again with a new client. */
    public bool saveState(string state)
    {
        lock (gate)
        {
            if (gone || !writeAll())
            {
                return false;
            }
            if (!same())
            {
                expected.Keys.Select(k => k.channel).Distinct().ToList().ForEach(c => sureWrite(c));
                if (!same())
                {
                    Logging.warn("Community: the read back found other rows, the state is not saved.");
                    return false;
                }
            }
            writeState(state);
            forgetExpected();
            return true;
        }
    }

    public string? readState()
    {
        try
        {
            return hasState(room) ? File.ReadAllText(statePath(room)) : null;
        }
        catch (IOException)
        {
            return null;
        }
    }

    private void writeState(string state)
    {
        if (gone)
        {
            return;   // it left while this job ran: its folder does not come back
        }
        string path = statePath(room), fresh = path + ".new";
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        using (FileStream file = new(fresh, FileMode.Create))
        {
            file.Write(Encoding.UTF8.GetBytes(state));
            file.Flush(true);
        }
        File.Move(fresh, path, true);
    }

    /** The memory is no proof: an old row is not in it any more. So the rows are read from the disk, until each one is found. */
    private bool same()
    {
        foreach (int channel in expected.Keys.Select(k => k.channel).Concat(cleared).Distinct())
        {
            Dictionary<long, string> want = expected.Where(e => e.Key.channel == channel).ToDictionary(e => e.Key.number, e => e.Value);
            Dictionary<long, string> have = readBack(channel, cleared.Contains(channel) ? null : want.Keys);
            bool all = want.All(w => have.TryGetValue(w.Key, out string? h) && h == w.Value);
            if (!all || (cleared.Contains(channel) && have.Count != want.Count))
            {
                return false;
            }
        }
        return true;
    }

    private Dictionary<long, string> readBack(int channel, ICollection<long>? until)
    {
        for (long rows = 128; ; rows *= 2)
        {
            List<FriendMessage> disk = IxianHandler.localStorage.readLastMessages(room, channel, 0, (int)Math.Min(rows, int.MaxValue / 2));
            Dictionary<long, string> numbered = new();
            foreach (FriendMessage row in disk)
            {
                if (numberOf(row) is long number and not 0)
                {
                    numbered[number] = hash(row);
                }
            }
            if (disk.Count < rows || (until != null && until.All(numbered.ContainsKey)))
            {
                return numbered;
            }
        }
    }

    /** The service begins this channel again: its rows leave the disk and the memory. */
    public void reset(int channel)
    {
        lock (gate)
        {
            if (gone)
            {
                return;
            }
            IxianHandler.localStorage.flush();
            int unread = unreadOf(channel, CommunityRules.window((long)room.metaData.unreadMessageCount + 101));
            string folder = Path.Combine(Path.GetDirectoryName(statePath(room))!, channel.ToString(System.Globalization.CultureInfo.InvariantCulture));
            for (int attempt = 0; attempt < 3 && (attempt == 0 || Directory.Exists(folder)); attempt++)
            {
                IxianHandler.localStorage.flush();
                try
                {
                    if (Directory.Exists(folder))
                    {
                        Directory.Delete(folder, true);
                    }
                }
                catch (Exception e) when (e is IOException or UnauthorizedAccessException)
                {
                    Logging.warn("Community: a channel folder is in use (" + e.GetType().Name + ")");   // the read back of the state sees what stays
                }
                room.getMessages(channel, 101);
            }
            CoreMessageWriter.arrivals.forgetAddress(room.walletAddress.ToString());
            unwritten.Remove(channel);
            expectedSince = expected.Count + cleared.Count == 0 ? Environment.TickCount64 : expectedSince;
            expected.Keys.Where(k => k.channel == channel).ToList().ForEach(k => expected.Remove(k));
            cleared.Add(channel);
            room.metaData.unreadMessageCount = Math.Max(0, room.metaData.unreadMessageCount - unread);
            if (room.metaData.lastMessageChannel == channel)
            {
                room.metaData.setLastMessage(null, channel);
            }
            room.saveMetaData();
            rowChanged?.Invoke(room);
        }
    }
}
