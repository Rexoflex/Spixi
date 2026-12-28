/* "Working" and Stop in an agent chat — the app half of AgentWorkRules: the one place that takes a packet of the agent protocol, says "mode" and
 * "stop" to an agent, and keeps what each thread does, in memory only. A packet counts only from a normal contact whose chat the user chose to
 * see as an agent chat, and only for a thread that is there; each other one is dropped without an answer and without a line in the log. It can
 * change a line on the page and the excerpt of a row, no more. Nothing here holds the device awake.
 * While a stop runs, new messages of the user in that thread wait: they are in the chat, and in the file Chats/<address>.<thread>.held, a line for
 * each one, until they went out.
 * Any thread may call. No Core call is made under the gate. */
using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using Microsoft.Maui.Storage;
using SPIXI.Meta;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;

namespace SPIXI;

public static class SAgentWork
{
    public const string FileEnd = ".held";
    private const long ModeEveryMs = 10000, TypingMs = 5000, KnownIds = 64;

    private static readonly object gate = new object();
    private static readonly Dictionary<(string address, int n), AgentThreadWork> works = new Dictionary<(string, int), AgentThreadWork>();
    private static readonly Dictionary<string, string?> rows = new Dictionary<string, string?>(StringComparer.Ordinal);   // the label that the row of a chat went out with; null = none
    private static readonly Dictionary<string, long> modeAt = new Dictionary<string, long>(StringComparer.Ordinal);
    private static readonly Queue<string> knownIds = new Queue<string>();
    private static byte[]? hash;

    private static byte[] protocol => hash ??= CryptoManager.lib.sha3_512Trunc(Encoding.UTF8.GetBytes(SpixiProtocols.AgentId));
    private static long now => Environment.TickCount64;
    private static bool on(Friend? f) => AgentWorkFlags.On && f != null && SAgentChat.shown(f);
    private static string folder => Path.Combine(Config.spixiUserFolder, "Chats");
    private static string key(Friend f) => f.walletAddress.ToString();
    private static Friend? friend(string address) { lock (FriendList.friends) return FriendList.getFriend(new Address(address)); }

    // both under the gate: the state of one thread, null = none; all of a contact
    private static AgentThreadWork? of(Friend f, int n) => works.GetValueOrDefault((key(f), n));
    private static IEnumerable<AgentThreadWork> of(string address) => works.Where(w => w.Key.address == address).Select(w => w.Value);

    /** Data of an app protocol came in; `group` = the member that sent it into a group. True = it is of the agent protocol, and done with here. */
    public static bool receive(Friend? f, byte[]? raw, Address? group)
    {
        if (!AgentWorkFlags.On || !AgentWire.isFor(raw, protocol)) return false;
        if (group != null || !on(f) || AgentWire.read(raw!, protocol.Length) is not AgentWord w || !SThreads.exists(f!, w.t)) return true;
        lock (gate)
        {
            if (w.id.Length > 0 && knownIds.Contains(key(f!) + w.id)) return true;
            knownIds.Enqueue(key(f!) + w.id);
            if (knownIds.Count > KnownIds) knownIds.Dequeue();
            AgentThreadWork? s = of(f!, w.t);
            if (s == null && w.what == AgentWire.Working) works[(key(f!), w.t)] = s = new AgentThreadWork();
            if (s?.says(w, now) != true) return true;
        }
        if (w.what == AgentWire.Working) f!.isTyping = false;   // the line says more
        if (w.what == AgentWire.Stopped) end(f!, w.t, AgentWire.Stopped);
        show(f!);
        return true;
    }

    /** A new message of the contact was stored in this thread. */
    public static void answered(Friend? f, int channel, FriendMessage m)
    {
        if (m.localSender || !on(f)) return;
        lock (gate) { if (of(f!, channel) is not AgentThreadWork s) return; s.answered(now); }
        show(f!);
    }

    /** Does the agent say what it does: then the "typing" that comes along says nothing more. */
    public static bool speaks(Friend? f) { lock (gate) return on(f) && of(key(f!)).Any(s => now - s.signAt < TypingMs); }

    /** setAgentWork(on, thread, line, label, stop, note, after) for the thread on the page: line "1" = "Working" shows · stop "1" = it can be stopped, "2" = it
     *  stops now · note = how the last stop ended ("stopped", "silent"), after = the row that the note stands behind. No state: "0" alone. */
    public static string[] stateOf(Friend f, int n)
    {
        lock (gate)
            return on(f) && of(f, n) is AgentThreadWork s && (s.working(now) || s.canStop(now) || s.note.Length > 0)
                ? ["1", n.ToString(), s.working(now) ? "1" : "0", s.label, s.stopping ? "2" : s.canStop(now) ? "1" : "0", s.note, s.after] : ["0"];
    }

    /** Does the row of this chat show something else than what it went out with. Under the gate. */
    private static bool rowChanged(string address) => rows.GetValueOrDefault(address) !=
        (rows[address] = of(address).Where(s => s.working(now)).OrderByDescending(s => s.signAt).FirstOrDefault()?.label);

    /** What the row of this chat shows in the place of its excerpt; null = the excerpt. */
    public static string? rowOf(Friend f) { lock (gate) { rowChanged(key(f)); return on(f) ? rows.GetValueOrDefault(key(f)) : null; } }

    private static void show(Friend f)
    {
        Utils.getChatPage(f)?.pushWork();
        bool row;
        lock (gate) row = rowChanged(key(f));
        if (row) UIHelpers.refreshChatRowLive(f);   // as "typing": it is no message, so it brings no deleted row back
    }

    /** The home tick: a row whose state ended by time alone goes out again, once. */
    public static void tickRows()
    {
        List<string> ended;
        lock (gate) ended = works.Keys.Select(k => k.address).Distinct().Where(rowChanged).ToList();
        foreach (string address in ended) if (friend(address) is Friend f) UIHelpers.refreshChatRowLive(f);
    }

    /** The tap on Stop in thread `n`; `after` = the last row there. */
    public static void stop(Friend f, int n, string after)
    {
        long at = now;
        lock (gate) { if (!on(f) || of(f, n) is not AgentThreadWork s || !s.canStop(at)) return; s.stop(after, at); }
        say(f, AgentWire.stop(n));
        show(f);
        System.Threading.Tasks.Task.Delay((int)AgentThreadWork.StopMs).ContinueWith(_ => { end(f, n, AgentThreadWork.Silent, at); show(f); });
    }

    /** The stop of this thread is over; `at` = only the one that began then. What waited goes out first, so that nothing newer overtakes it. */
    private static void end(Friend f, int n, string how, long at = -1)
    {
        for (int sent = 0; ;)
        {
            string path = Path.Combine(folder, key(f) + "." + n + FileEnd);
            string[] go = [];
            lock (gate)
            {
                if (of(f, n) is not { stopping: true } s || (at >= 0 && s.stopAt != at)) return;
                bool read = File.Exists(path) && done("read what waited", () => go = linesOf(path).Skip(sent).ToArray());
                if (go.Length == 0) { s.ended(how); if (read) done("delete a file", () => File.Delete(path)); return; }
            }
            foreach (string line in go) { send(f, line); sent++; }
        }
    }

    /** A message of the user, stored already. True = its thread stops now, so it waits here; the caller does not send it. False too when the file failed. */
    internal static bool hold(Friend f, SpixiMessage m, byte[] id)
    {
        lock (gate)
            return on(f) && of(f, m.channel)?.stopping == true && done("keep a message", () =>
                File.AppendAllText(Path.Combine(folder, key(f) + "." + m.channel + FileEnd), "\n" + Convert.ToBase64String(id) + " " + Convert.ToBase64String(m.getBytes())));
    }

    /** One line of the file. A text goes out as it stands in the chat now; one that was deleted while it waited does not. */
    private static void send(Friend f, string line) => done("send what waited", () =>
    {
        byte[][] part = line.Split(' ').Select(Convert.FromBase64String).ToArray();   // the id, the message
        SpixiMessage m = new SpixiMessage(part[1]);
        FriendMessage? row = f.getMessage(m.channel, part[0]);
        if (row != null && m.type == SpixiMessageCode.chat) m.data = Encoding.UTF8.GetBytes(row.message);
        if (row == null || !string.IsNullOrEmpty(row.message)) CoreStreamProcessor.sendSpixiMessage(f, m, null, part[0]);
    });

    private static string[] linesOf(string path) => File.ReadAllLines(path).Where(l => l.Length > 0).ToArray();

    /** The files of one contact ("*" = of all) go away; what is in them goes out first, when it shall. One that cannot be read stays; so does one
     *  whose contact is not there when the app starts: its list of contacts may not be whole. */
    private static void empty(string address, bool goesOut) => done("look for files", () =>
    {
        foreach (string path in Directory.Exists(folder) ? Directory.GetFiles(folder, address + ".*" + FileEnd) : [])
            done("empty a file", () =>
            {
                Friend? f = goesOut ? friend(Path.GetFileName(path).Split('.')[0]) : null;
                if (f != null) foreach (string line in linesOf(path)) send(f, line);
                if (f != null || !goesOut || address != "*") File.Delete(path);
            });
    });

    /** The app started: what waited when it was closed goes out now. The switch is not asked. */
    public static void sendLeft() => empty("*", true);

    /** The messages of the contact are gone, or all of them (null). What waited goes out first, if the contact is still there. */
    public static void forget(string? address)
    {
        lock (gate) foreach (var k in works.Keys.Where(k => address == null || k.address == address).ToList()) works.Remove(k);
        empty(address ?? "*", address != null);
    }

    private static bool done(string what, Action act)
    {
        try { act(); return true; } catch (Exception e) { Logging.warn("agent work: could not " + what + " (" + e.GetType().Name + ")"); return false; }
    }

    /** "mode" for the agent: it hears it when the chat opens, one time in ModeEveryMs, because it forgets it when it starts again. */
    public static void opened(Friend f)
    {
        lock (gate) if (!on(f) || (modeAt.TryGetValue(key(f), out long at) && now - at < ModeEveryMs)) return;
        mode(f, true);
    }

    private static void mode(Friend f, bool show)
    {
        if (!SAgentChat.claims(f)) return;
        lock (gate) modeAt[key(f)] = now;
        say(f, AgentWire.mode(show));
    }

    private static void say(Friend f, string words) => done("send", () => CoreStreamProcessor.sendAppProtocolData(f, protocol, Encoding.UTF8.GetBytes(words)));

    /** The user chose the agent chat, or turned it off (`was` = it was one): then nothing of it stays. */
    public static void chosen(Friend f, bool was, bool agentChat)
    {
        if (!AgentWorkFlags.On || (!agentChat && !was)) return;
        mode(f, agentChat);
        if (!agentChat) forget(key(f));
        Utils.getChatPage(f)?.pushWork();
    }
}

/* One switch; OFF = the app says nothing to an agent and takes nothing from it but its messages: no "working", no Stop, no mode, and a packet of
 * the agent protocol goes the way of every app protocol. Absent = ON; a stored 0 acts only in dev mode (S16PassRules.effectiveFlag);
 * a store that throws keeps it ON. Read once, by SpixiFlags.init; the one [FLAGS] line holds fixed words and 0|1 only. */
public static class AgentWorkFlags
{
    public const string WorkKey = "flagAgentWork";
    public static bool On { get; private set; } = true;

    internal static void read()
    {
        try { On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(WorkKey, 1)); } catch (Exception) { On = true; }
        try { Logging.info(flagsLine(On)); } catch (Exception) { }
    }

    public static string flagsLine(bool on) => "[FLAGS] agentwork on=" + (on ? 1 : 0);
}
