/* The stubs and the tables of equal-run.mjs, which adds the classes Old and New (each: Stubs + ISide) behind this text. */
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;

public enum FriendMessageType { standard, fileHeader, requestFunds }
public class FriendMessage { public byte[]? id; public FriendMessageType type; public bool localSender, completed; public string? transferId; public string n = ""; }
public class Friend { public string walletAddress = "A"; public List<FriendMessage>? rows; public bool throws; public List<FriendMessage>? getMessages(int c) => throws ? throw new InvalidOperationException("list") : rows; }
public class Pane { public bool IsVisible; }
public static class DevicePlatform { public const string WinUI = "WinUI", MacCatalyst = "MacCatalyst"; }
public static class DeviceInfo { public static string Platform = ""; }
public static class CoreConfig { public static readonly int maxMessageIdSize = 16; }
public static class T   // what a run did, in its order
{
    public static readonly List<string> log = new List<string>();
    public static readonly HashSet<string> transfers = new HashSet<string>();
    public static bool removeThrows; public static int recMs, keptMs;
}
public static class Logging { public static void warn(string s) => T.log.Add("warn " + s); public static void error(string s) => T.log.Add("error " + s); }
public static class TransferManager   // as the app's: nothing for "" or null, nothing for a uid that is not in the list
{
    public static void removeOutgoingTransfer(string? uid)
    {
        if (string.IsNullOrEmpty(uid)) return;
        if (T.removeThrows) throw new IOException("x");
        if (T.transfers.Remove(uid)) T.log.Add("transfer " + uid);
    }
}
public static class ChatMediaStore { public static void deleteMessage(string a, byte[] id) => T.log.Add("kept " + a + Convert.ToHexString(id)); }
public static class Crypto { public static byte[] stringToHash(string s) => Convert.FromHexString(s); }
public static class VoiceClips { public static int recordingMs(object o) => T.recMs; public static int keptMs(string k) => T.keptMs; }
public class S : MemoryStream { public bool bad; protected override void Dispose(bool d) { T.log.Add("dispose"); if (bad) throw new IOException("d"); } }
public class Stubs
{
    public int sendPreparedStage; public string? sendPreparedUid; public int selectedChannel; public Friend friend = new Friend(); public string voiceChatKey = "k"; public Pane rightContent = new Pane();
    protected static void deleteOwnMediaFile(string? p) => T.log.Add("file " + p);
    protected static void deleteOwnVoiceFile(string p) => T.log.Add("ogg " + p);
    protected static void deleteSentCopyOf(FriendMessage? m) => T.log.Add("sent " + m!.n);
    protected void pushVoiceRec(string s, int ms) => T.log.Add("rec " + s + " " + ms);
}
public interface ISide
{
    void failFile(Stream? s, string p); void failVoice(Stream? s, string p); void failPhoto(Stream? s, string p); void del(byte[] id); FriendMessage? row(string id, int v); void voiceStarted();
    bool hexId(string? s); bool voiceId(string? s); int first(List<FriendMessage>? l, byte[]? id); int last(List<FriendMessage>? l, byte[]? id); byte[] head(string p); string pane(bool vis, string plat);
}
public static class P
{
    static readonly SortedDictionary<string, int> differ = new SortedDictionary<string, int>(StringComparer.Ordinal), cases = new SortedDictionary<string, int>(StringComparer.Ordinal);
    static string trace(ISide s, Action<ISide, Stubs> go)
    {
        T.log.Clear(); T.transfers.Clear(); string end = "";
        try { go(s, (Stubs)s); } catch (Exception e) { end = " THROW " + e.GetType().Name; }
        return string.Join(" | ", T.log) + end;
    }
    static void same(string table, string name, Action<ISide, Stubs> go, Func<string, string>? expected = null)
    {
        cases[table] = cases.GetValueOrDefault(table) + 1; differ.TryAdd(table, 0);
        string a = trace(new Old(), go), b = trace(new New(), go);
        if (expected != null) a = expected(a);
        if (a == b) return;
        if (differ[table]++ < 3) Console.WriteLine("DIFFERENT " + table + " " + name + "\n  old " + a + "\n  new " + b);
    }
    public static void Main()
    {
        bool[] tf = { false, true };
        int photoLines = 0;
        foreach (string route in new[] { "file", "voice", "photo" }) foreach (int stage in new[] { 0, 1 }) foreach (string? uid in new[] { null, "u1" }) foreach (bool held in tf) foreach (int stream in new[] { 0, 1, 2 }) foreach (bool bad in tf)
            same("withdraw", $"{route} {stage} {uid} {held} {stream} {bad}", (s, x) =>
            {
                T.removeThrows = bad; if (held) T.transfers.Add("u1");
                x.sendPreparedStage = stage; x.sendPreparedUid = uid;
                Stream? st = stream == 0 ? null : new S { bad = stream == 2 };
                if (route == "file") s.failFile(st, "p"); else if (route == "voice") s.failVoice(st, "p"); else s.failPhoto(st, "p");
                T.log.Add($"state {x.sendPreparedStage} {x.sendPreparedUid} {string.Join(",", T.transfers)}");
            }, old =>
            {
                // the photo route: the same line as the other two when the transfer or the stream throws
                bool threw = stage == 1 && uid != null ? bad : stream == 2;
                if (route != "photo" || !threw) return old;
                photoLines++;
                int at = old.IndexOf("state ", StringComparison.Ordinal);
                return old.Substring(0, at) + "warn Media: the unsent transfer could not be removed (IOException) | " + old.Substring(at);
            });
        T.removeThrows = false;
        byte[] mid = { 1, 2 };
        same("delete", "no list", (s, x) => { x.friend.rows = null; s.del(mid); });
        same("delete", "no row", (s, x) => { x.friend.rows = new List<FriendMessage> { new FriendMessage { id = null }, new FriendMessage { id = new byte[] { 1 } } }; s.del(mid); });
        foreach (FriendMessageType type in Enum.GetValues<FriendMessageType>()) foreach (bool mine in tf) foreach (bool done in tf) foreach (bool held in tf) foreach (string? uid in new[] { null, "", "u1" }) foreach (bool bad in tf)
            same("delete", $"{type} {mine} {done} {held} {uid} {bad}", (s, x) =>
            {
                T.removeThrows = bad; if (held) T.transfers.Add("u1");
                x.friend.rows = new List<FriendMessage> { new FriendMessage { id = mid, type = type, localSender = mine, completed = done, transferId = uid, n = "m" } };
                s.del(mid); T.log.Add("left " + string.Join(",", T.transfers));
            });
        T.removeThrows = false;
        foreach (int v in new[] { 0, 1, 2 }) foreach (string? hex in new[] { "0102", "01", "", "zz", "012", null, "0a0B" }) foreach (int list in new[] { 0, 1, 2, 3 })
            same("row", $"{v} {hex} {list}", (s, x) =>
            {
                x.friend.throws = list == 3;
                x.friend.rows = list == 0 ? null : list == 1 ? new List<FriendMessage>() : new List<FriendMessage> { new FriendMessage { id = null, n = "0" }, new FriendMessage { id = new byte[] { 1 }, n = "1" }, new FriendMessage { id = mid, n = "2" }, new FriendMessage { id = mid, n = "3" }, new FriendMessage { id = new byte[] { 10, 11 }, n = "4" } };
                T.log.Add("row " + (s.row(hex!, v)?.n ?? "null"));
            });
        foreach (int rec in new[] { -1, 0, 1, 900 }) foreach (int kept in new[] { -1, 0, 1, 700 }) same("voice", rec + " " + kept, (s, x) => { T.recMs = rec; T.keptMs = kept; s.voiceStarted(); });
        Random r = new Random(7);
        const string Hex = "0123456789abcdefABCDEF", Odd = "gG/:@`xZ ١é\0";
        void hexCase(string? t) => same("hex", t ?? "null", (s, x) => T.log.Add(s.hexId(t) + " " + s.voiceId(t)));
        hexCase(null);
        for (int n = 0; n <= 140; n++) { hexCase(new string('a', n)); if (n > 0) hexCase(new string('F', n - 1) + "g"); }
        for (int i = 0; i < 60000; i++)
        {
            StringBuilder b = new StringBuilder(); int n = r.Next(0, i % 2 == 0 ? 40 : 140); bool clean = r.Next(3) > 0;
            for (int k = 0; k < n; k++) b.Append(clean || r.Next(20) > 0 ? Hex[r.Next(Hex.Length)] : Odd[r.Next(Odd.Length)]);
            hexCase(b.ToString());
        }
        same("index", "no list", (s, x) => T.log.Add(s.first(null, mid) + " " + s.last(null, mid)));
        for (int i = 0; i < 20000; i++)
        {
            byte[]? id() { if (r.Next(8) == 0) return null; byte[] b = new byte[r.Next(0, 4)]; for (int k = 0; k < b.Length; k++) b[k] = (byte)r.Next(0, 2); return b; }
            List<FriendMessage> l = Enumerable.Range(0, r.Next(0, 7)).Select(_ => new FriendMessage { id = id() }).ToList(); byte[]? want = id();
            same("index", "list " + i, (s, x) => T.log.Add(s.first(l, want) + " " + s.last(l, want)));
        }
        string f = Path.GetTempFileName();
        for (int n = 0; n <= 40; n++) { File.WriteAllBytes(f, Enumerable.Range(1, n).Select(k => (byte)k).ToArray()); same("head", n + " bytes", (s, x) => T.log.Add(Convert.ToHexString(s.head(f)))); }
        File.Delete(f); same("head", "no file", (s, x) => s.head(f));
        foreach (bool vis in tf) foreach (string plat in new[] { "WinUI", "MacCatalyst", "Android", "iOS", "" }) same("pane", vis + " " + plat, (s, x) => T.log.Add(s.pane(vis, plat)));
        Console.WriteLine("cases " + string.Join(" · ", cases.Select(c => c.Key + " " + c.Value)) + " · photo log lines expected " + photoLines);
        Console.WriteLine("RESULT {" + string.Join(",", differ.Select(d => "\"" + d.Key + "\":" + d.Value)) + "}");
    }
}
