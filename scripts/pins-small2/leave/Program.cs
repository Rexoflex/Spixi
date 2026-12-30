/* small2 — the cases of ../leave-run.mjs. A run of the node = what start() does with the parts that stop() ends. Keys in a scratch folder; the server is a loopback HTTP server. */
using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web;
using IXICore;
using IXICore.Activity;
using IXICore.Meta;
using IXICore.Network;
using IXICore.RegNames;
using IXICore.Storage;
using IXICore.Streaming;
using IXICore.Streaming.Models;
using IXICore.Utils;
using SPIXI;
using SPIXI.Meta;

namespace SPIXI
{
    static class P1Perf { public const bool enabled = false; public static void line(string s) { } }
    static class PushFetchProbe { public static bool touched; public static void begin() { } public static void line(string a, bool b, ulong c) { } }
    static class TransferManager { public static void stop() { } }
    static class VoIPManager { public static long currentCallStartedTime, currentCallInitiated; public static void hangupCall(byte[] a, bool b) { } }
    class HomePage { public static HomePage InstanceOrNull() => null; public void OnUpdateUI() { } }
    class Quiet { public static Action at = () => { }; public void stop() { at(); } }   // the middle of stop()
    static class App { public static bool pushed; public static bool isInForeground => !pushed && Node.runsLoops; }   // left = the loops have the word to stop (App.OnSleep, OnPause)
    static class Utils { public static string logSafe(string s) => ""; }
    sealed class Pending : PendingMessageProcessor
    {
        public Pending(string dir) : base(dir, false) { }
        protected override void onMessageSent(Friend f, int c, StreamMessage m) { }
        protected override void onMessageExpired(Friend f, int c, StreamMessage m) { }
    }
    partial class StreamProcessor : CoreStreamProcessor
    {
        public StreamProcessor(string dir) : base(new Pending(dir), StreamCapabilities.Incoming | StreamCapabilities.IPN) { }
        /* before Core's own look at the node, and after the message is in the list */
        public static Action<int> before = _ => { }, after = _ => { }; static int n;
        public static void count() { n = 0; }
        ReceiveDataResponse receive(byte[] bytes, RemoteEndpoint endpoint, bool notify, bool alert)
        {
            int at = ++n; before(at);
            ReceiveDataResponse r = base.receiveData(bytes, endpoint);
            if (r?.spixiMessage.type == SpixiMessageCode.chat)
            {
                try   // as the app's: a throw of one message ends in the log
                {
                    var m = FriendList.addMessageWithType(FriendMessageType.standard, r.friend.walletAddress, 0, new ChatStreamMessage(r.streamMessage.id, Encoding.UTF8.GetString(r.spixiMessage.data), 0, false), false, r.groupSenderAddress, r.streamMessage.timestamp);
                    if (m.message != null) CoreMessageWriter.arrivals.note(r.friend.walletAddress.ToString(), 0, m.message, CoreMessageWriter.nowMs(), m.updated);
                    if (m.message != null && notify) Rows.show(SNotificationPrefs.notificationIdFor(r.friend.walletAddress, false), "of the chat");
                }
                catch (Exception e) { if (Node.keepsRow) CoreMessageWriter.arrivals.markDirty(r.friend.walletAddress.ToString(), 0); Logging.error("receive: " + e.Message); }
            }
            after(at);
            return r;
        }
    }
}

/* the notifications of the phone: one row for each id */
static class Rows
{
    static readonly Dictionary<int, string> rows = new(); public static int posts;
    public static void show(int id, string what) { lock (rows) { rows[id] = what; posts++; } }
    public static void clear() { lock (rows) { rows.Clear(); posts = 0; } }
    public static string all { get { lock (rows) return string.Join(", ", rows.Values); } }
    public static int count { get { lock (rows) return rows.Count; } }
}
enum PushAction { Suppress, PostOurs }
static partial class PushLane
{
    static PushAction decideFromAddress(string fa, string where) => PushAction.PostOurs;
    /* a push arrives: the real decision, then our own row as postOurPushRow gives it its id */
    public static PushAction arrives(Address from) { var a = decidePushUncached(from.ToString(), "run"); if (a == PushAction.PostOurs) Rows.show(SNotificationPrefs.notificationIdFor(SNotificationPrefs.pushSender(from.ToString()), false), "of the push"); return a; }
}

namespace SPIXI.Meta
{
    public static class Config { public static bool enablePushNotifications = true; public static int checkPriceSeconds = 0; public static string priceServiceUrl; }
    static class PeerStorage { public static void savePeersFile(bool force = false) { } }
    partial class Node : IxianNode
    {
        static readonly object startLock = new();
        static bool running;
        public static bool isRunning => running;
        public static bool runsLoops => ctsLoop != null;
        public static Action opening = () => { };   // the storages are open, the stream processor does not run yet
        public static TransactionInclusion tiv; public static IActivityStorage activityStorage; public static IStorage storage; public static StreamProcessor streamProcessor;
        static readonly Quiet MiniAppManager = new(); static GenericAPIServer apiServer = null; static IxiNumber fiatPrice;
        static void updateFriendStatuses() { Bench.steps++; }
        static void connectToBotNodes() { }
        static class SAvatarHeal { public static void step() { } }   // the pictures after a restore (scripts/pins-avatarheal/run.mjs)
        public static long priceAt { get => lastPriceUpdate; set => lastPriceUpdate = value; }
#if LIMIT
        public static bool workLeft => !mainLoopTask.IsCompleted;
#else
        public static bool workLeft => false;
#endif
        /* the parts of start() that stop() ends, in its order */
        public static void begin()
        {
            running = true; IxianHandler.status = NodeStatus.warmUp;
            storage.prepareStorage(false); activityStorage.prepareStorage(false); opening();
            tiv.start(6400000, null, true); NetworkQueue.start(); streamProcessor.start(); resume();
            IxianHandler.status = NodeStatus.ready;
        }
        public override void shutdown() => stop();
        public override bool addTransaction(Transaction tx, List<Address> relays, List<ExtendedAddress> to, byte[] id, bool force) => false;
        public override Block getBlockHeader(ulong n) => null;
        public override byte[] getBlockHash(ulong n) => null;
        public override Block getLastBlock() => null;
        public override ulong getLastBlockHeight() => 6500000;
        public override int getLastBlockVersion() => Block.maxVersion - 1;
        public override ulong getHighestKnownNetworkBlockHeight() => 6500000;
        public override bool addIncomingTransaction(Transaction tx) => false;
        public override bool isAcceptingConnections() => false;
        public override IxiNumber getMinSignerPowDifficulty(ulong b, int v, long t) => 1;
        public override RegisteredNameRecord getRegName(byte[] name, bool useAbsoluteId = true) => null;
        public override void parseProtocolMessage(ProtocolMessageCode code, byte[] data, RemoteEndpoint endpoint) { }
    }
}

sealed class NoCallbacks : LocalStorageCallbacks { public void processMessage(Friend friend, int channel, FriendMessage m) { } }
sealed class TivCallbacks : TransactionInclusionCallbacks
{
    public void transactionVerified(Transaction tx) { } public void transactionRejected(Transaction tx) { } public void transactionExpired(Transaction tx) { }
    public void transactionCannotVerify(Transaction tx) { } public void receivedBlockHeader(Block b, bool v) { } public void blockReorg(Block b) { }
}

/* the push server: a box for each address, one message after the other; an answer can be held */
sealed class PushServer
{
    public sealed record Mail(string id, string text, string data);
    public readonly ConcurrentDictionary<string, List<Mail>> boxes = new(); public readonly string url;
    public readonly ManualResetEventSlim fetchOpen = new(true), priceOpen = new(true); public readonly SemaphoreSlim asked = new(0), priceAsked = new(0);
    public int fetches, inWork, most, removeMs; public Action<Mail> removed = _ => { }; public readonly List<string> gone = new();
    public PushServer()
    {
        var probe = new System.Net.Sockets.TcpListener(IPAddress.Loopback, 0); probe.Start(); int port = ((IPEndPoint)probe.LocalEndpoint).Port; probe.Stop();
        url = "http://127.0.0.1:" + port; var l = new HttpListener(); l.Prefixes.Add(url + "/"); l.Start();
        new Thread(() => { while (true) { var c = l.GetContext(); new Thread(() => { try { answer(c); } catch (Exception) { } }) { IsBackground = true }.Start(); } }) { IsBackground = true }.Start();
    }
    void answer(HttpListenerContext c)
    {
        string path = c.Request.Url.AbsolutePath, body = "OK";
        if (path == "/register.php") body = "[\"key\"]";
        else if (path == "/price") { priceAsked.Release(); priceOpen.Wait(); body = "{\"ixicash\":{\"usd\":\"0.01\"}}"; }
        else if (path == "/fetch.php")
        {
            Interlocked.Increment(ref fetches); int now = Interlocked.Increment(ref inWork); if (now > most) most = now;
            string[][] mails; lock (boxes) mails = boxes.TryGetValue(c.Request.QueryString["tag"], out var b) ? b.Select(m => new[] { m.id, m.data, "" }).ToArray() : new string[0][];
            asked.Release(); fetchOpen.Wait(); Interlocked.Decrement(ref inWork); body = Newtonsoft.Json.JsonConvert.SerializeObject(mails);
        }
        else if (path == "/remove.php") lock (boxes) foreach (var b in boxes.Values) foreach (var m in b.Where(m => m.id == c.Request.QueryString["id"]).ToList()) { removed(m); b.Remove(m); gone.Add(m.text); }
        if (path == "/remove.php") Thread.Sleep(removeMs);
        byte[] a = Encoding.UTF8.GetBytes(body); c.Response.OutputStream.Write(a); c.Response.Close();
    }
    public int waiting(string tag) { lock (boxes) return boxes.TryGetValue(tag, out var b) ? b.Count : 0; }
}

static class Bench
{
    static int bad, seed = 1, mails; static string top, dir; static PushServer server; static WalletStorage me; static string tag => me.getPrimaryAddress().ToString();
    static readonly WalletStorage peer = new("peer"); static byte[] aes = new byte[32], chacha = new byte[32];
    static void check(string name, bool good, string facts) { if (!good) bad++; Console.WriteLine((good ? "ok    " : "WRONG ") + name + ": " + facts); }

    public static int steps; static readonly Dictionary<string, int> loops = new(); public static int mostLoops;
    public static void loopIn(string n) { lock (loops) { loops[n] = loops.GetValueOrDefault(n) + 1; if (loops[n] > mostLoops) mostLoops = loops[n]; } }
    public static void loopOut(string n) { lock (loops) loops[n]--; }

    static Address address(int s) { var key = new byte[33]; new Random(s).NextBytes(key); key[0] = 0; return new Address(key); }
    static readonly Address contact = address(77), room = address(78), second = address(79);
    static Friend addContact(Address a = null) { var f = FriendList.addFriend(FriendType.Normal, FriendState.Approved, a ?? contact, null, "peer", aes, chacha, 1); f.addedTimestamp = 0; f.online = true; return f; }
    static Friend addRoom() { var f = FriendList.addFriend(FriendType.Normal, FriendState.Approved, room, null, "room", null, null, 0); f.setBotMode(); f.addedTimestamp = 0; f.online = true; return f; }
    static string mail(bool ofRoom = false, Address from = null)
    {
        string text = "mail-" + (++mails).ToString("D4") + "-";
        var m = new StreamMessage(1) { type = StreamMessageCode.data, sender = from ?? contact, recipient = ofRoom ? room : me.getPrimaryAddress(), data = new SpixiMessage(SpixiMessageCode.chat, Encoding.UTF8.GetBytes(text)).getBytes(), requireRcvConfirmation = false };
        if (ofRoom) m.encryptionType = StreamMessageEncryptionCode.none; else if (!m.encrypt(null, aes, chacha)) throw new Exception("not encrypted");
        lock (server.boxes) server.boxes.GetOrAdd(tag, _ => new()).Add(new("i" + mails, text, Convert.ToBase64String(m.getBytes())));
        return text;
    }
    static bool onDisk(string text) => inFiles(dir, text);
    static bool inChat(string text) => inFiles(Path.Combine(dir, "Chats"), text);   // the details of a contact hold the text of the last message too: that is not the chat
    static bool inFiles(string folder, string text)
    {
        if (!Directory.Exists(folder)) return false;
        byte[] t = Encoding.UTF8.GetBytes(text);
        foreach (string f in Directory.EnumerateFiles(folder, "*", SearchOption.AllDirectories)) { try { if (File.ReadAllBytes(f).AsSpan().IndexOf(t) >= 0) return true; } catch (IOException) { } }
        return false;
    }
    /* the chats as the next start of the app reads them */
    static List<string> chatOnDisk(Friend f) => IxianHandler.localStorage.readLastMessages(f, 0, 0, 1000).Select(m => m.message).ToList();
    static void newWallet() { me = new WalletStorage(Path.Combine(dir, "w" + (++seed) + ".wal")); me.generateWallet("run"); IxianHandler.addWallet(me); }
    static bool until(Func<bool> f, int ms = 8000) { var s = Stopwatch.StartNew(); while (s.ElapsedMilliseconds < ms) { if (f()) return true; Thread.Sleep(5); } return f(); }
    static long time(Action a) { var s = Stopwatch.StartNew(); a(); return s.ElapsedMilliseconds; }
    static bool quiet() => until(() => { lock (loops) return loops.Values.All(v => v == 0) && server.inWork == 0; }) && Monitor.TryEnter(Node.pushFetchLock, 8000) && leave(Node.pushFetchLock);
    static bool quietPass() => server.asked.Wait(8000) && until(() => server.inWork == 0) && Monitor.TryEnter(Node.pushFetchLock, 8000) && leave(Node.pushFetchLock);   // the first pass has its answer
    static bool leave(object o) { Monitor.Exit(o); return true; }
    static int openDbs(object s) { for (var t = s.GetType(); t != null; t = t.BaseType) { var f = t.GetField("openDatabases", BindingFlags.NonPublic | BindingFlags.Instance); if (f != null) return ((System.Collections.IDictionary)f.GetValue(s)).Values.Cast<object>().Count(d => d.GetType().GetField("database", BindingFlags.NonPublic | BindingFlags.Public | BindingFlags.Instance)?.GetValue(d) != null); } return -1; }

    /* a first pass that waits for the answer of its fetch, with `n` messages in the box */
    static List<string> waits(int n)
    {
        server.fetchOpen.Set(); shutdown(); quiet(); restart(); while (server.asked.Wait(0)) { } while (server.priceAsked.Wait(0)) { } server.fetches = server.most = 0; mostLoops = 0; steps = 0; server.gone.Clear(); server.removed = _ => { }; server.removeMs = 0; StreamProcessor.count(); StreamProcessor.before = StreamProcessor.after = _ => { }; Rows.clear();
        var t = Enumerable.Range(0, n).Select(_ => mail()).ToList();
        server.fetchOpen.Reset(); OfflinePushMessages.resetCooldown();
        return t;
    }
    static void begins() { Node.begin(); if (!server.asked.Wait(8000)) throw new Exception("no fetch"); Thread.Sleep(200); }   // Core's sender of waiting messages must be up before a stop
    static long shutdown() => time(IxianHandler.shutdown);
    /* a message is lost when it is neither on the disk nor on the server */
    static int lost(List<string> t) { lock (server.boxes) return t.Count(x => !inChat(x) && !server.boxes.Values.Any(b => b.Any(m => m.text == x))); }
    static void restart() { IxianHandler.localStorage.start(); }

    /* the steps of SettingsPage.wipeEverything that touch Core, in their order */
    static long wipe()
    {
        NetworkUtils.isolate();   // Core's own 1 s of a rest is not this batch
        long ms = shutdown();
        PendingTransactions.clear(); Node.storage.stopStorage(); Node.activityStorage.stopStorage(); Node.storage.deleteData(); Node.activityStorage.deleteData(); Node.tiv.clearCache();
        var l = IxianHandler.localStorage; l.deleteAllAvatars(); l.deleteAccountFile(); l.deleteAllDownloads();
        CoreStreamProcessor.deletePendingMessages(); FriendList.deleteEntireHistory(); FriendList.deleteAccounts(); FriendList.clear();
        me.deleteWallet(); IxianHandler.wallets.Clear(); IxianHandler.balances.Clear(); CoreMessageWriter.arrivals.clear();
        return ms;
    }

    static int Main()
    {
        top = Path.Combine(Path.GetTempPath(), "leaverun-data-" + Environment.ProcessId); dir = Path.Combine(top, "app"); string log = Path.Combine(top, "log"); Directory.CreateDirectory(dir); Directory.CreateDirectory(log);
        Logging.setOptions(5, 10, false); Logging.start(log, 14);
        server = new PushServer(); Config.priceServiceUrl = server.url + "/price";
        var node = new Node(); IxianHandler.init("run", node, NetworkType.main); CryptoManager.initLib(); new Random(5).NextBytes(aes); new Random(6).NextBytes(chacha);
        newWallet();
        IXICore.PeerStorage.init(dir); NetworkClientManager.init(new NetworkClientManagerStatic(3)); StreamClientManager.init(3, true);
        FriendList.init(dir, true); FriendList.contactsLoaded = true;
        IxianHandler.localStorage = new LocalStorage(dir, new NoCallbacks());
        Node.storage = new RocksDBStorage(Path.Combine(dir, "blocks"), 10 << 20, CoreConfig.maxBlockHeadersPerDatabase, 3, RocksDBOptimizations.Mobiles, 0); Node.activityStorage = new ActivityStorage(Path.Combine(dir, "activity"), 10 << 20, 0, RocksDBOptimizations.Mobiles, 0);
        Node.tiv = new TransactionInclusion(Node.storage, new TivCallbacks(), TIVBlockVerificationMode.Minimal); Node.streamProcessor = new StreamProcessor(dir);
        OfflinePushMessages.init(server.url, Node.streamProcessor); PresenceList.myPresenceType = 'C';
        try
        {
            Friend f = addContact(), r; restart();
            Node.priceAt = Clock.getTimestamp() + 100000;   // no price request, but for its own case
            void late(int ms) => Task.Run(() => { Thread.Sleep(ms); server.fetchOpen.Set(); });

            { var t = waits(0); begins(); late(3000); long ms = time(Node.pause); check("leave: the first pass waits for the server", ms < 200, ms + " ms"); quiet(); Node.resume(); }
            { var t = waits(4); var early = new List<string>(); server.removed = m => { if (!inChat(m.text)) early.Add(m.text); }; begins(); late(1500); long ms = time(Node.pause);
              bool all = until(() => server.waiting(tag) == 0); quiet(); restartRead(f, out var disk);
              check("late, the app stays away: each message is on the disk before the server forgets it", all && early.Count == 0 && t.All(disk.Contains), "left " + ms + " ms; on the disk " + t.Count(disk.Contains) + " of 4; forgotten before " + early.Count); Node.resume(); }
            { var t = waits(4); begins(); Task.Run(() => { Thread.Sleep(3000); server.fetchOpen.Set(); }); long ms = time(Node.pause); Node.resume(); Thread.Sleep(500); int before = server.fetches;
              bool all = until(() => server.waiting(tag) == 0); string more = mail(); OfflinePushMessages.resetCooldown(); bool next = until(() => server.waiting(tag) == 0); Node.pause(); quiet(); restartRead(f, out var disk);
              check("the app comes back at once: every message one time, one loop at a time, no second fetch beside the first", all && next && ms < 200 && t.Append(more).All(x => disk.Count(y => y == x) == 1) && before == 1 && server.most == 1 && mostLoops <= 1,
                "away after " + ms + " ms; stored " + t.Append(more).Count(disk.Contains) + " of 5; fetches while it waited " + before + ", most at one time " + server.most + "; most loops at one time " + mostLoops + "; the loop goes on: " + next); Node.resume(); }
            { var t = waits(2); begins(); late(4000); var ms = new List<long>(); for (int i = 0; i < 30; i++) { ms.Add(time(Node.pause)); Node.resume(); }
              Node.pause(); Node.resume(); bool all = until(() => server.waiting(tag) == 0); Node.pause(); quiet(); restartRead(f, out var disk);
              check("away and back 30 times while it waits", all && ms.Max() < 200 && t.All(x => disk.Count(y => y == x) == 1) && server.most == 1 && mostLoops <= 1, "longest " + ms.Max() + " ms; stored " + t.Count(disk.Contains) + " of 2; most fetches " + server.most + ", most loops " + mostLoops); Node.resume(); }
            { var t = waits(1); begins(); server.priceOpen.Reset(); Node.priceAt = 0; server.fetchOpen.Set(); bool asked = server.priceAsked.Wait(8000); Task.Run(() => { Thread.Sleep(3000); server.priceOpen.Set(); });
              long ms = time(Node.pause), end = time(() => until(() => { lock (loops) return loops.Values.All(v => v == 0); })); Node.resume(); bool again = server.priceAsked.Wait(2500); server.priceOpen.Set(); until(() => Node.priceAt > 0);
              check("leave: the price request has no answer; it is asked again after the return", asked && ms < 200 && end < 1000 && again, "left " + ms + " ms, the pass ended " + end + " ms later, asked again " + again); Node.priceAt = Clock.getTimestamp() + 100000; }
            { var t = waits(3); begins(); late(4000); long ms = shutdown(); int left = server.waiting(tag); quiet(); int written = t.Count(onDisk), dbs = openDbs(Node.storage) + openDbs(Node.activityStorage);
              check("stop: the answer comes after the end of the node: the messages stay on the server, nothing is written, no storage opens", ms < 2500 && server.waiting(tag) == 3 && written == 0 && dbs == 0 && lost(t) == 0, "stopped in " + ms + " ms; on the server " + server.waiting(tag) + " of 3, on the disk " + written + ", lost " + lost(t) + ", open databases " + dbs);
              restart(); Node.begin(); bool all = until(() => server.waiting(tag) == 0); Node.pause(); quiet(); restartRead(f, out var disk);
              check("stop, then a new start: they come one time", all && t.All(x => disk.Count(y => y == x) == 1), "stored " + t.Count(disk.Contains) + " of 3"); Node.resume(); }
            { var t = waits(3); begins(); late(2500); long ms = time(() => { IxianHandler.shutdown(); restart(); Node.begin(); }); int first = server.fetches; bool all = until(() => server.waiting(tag) == 0); Node.pause(); quiet(); restartRead(f, out var disk);
              check("stop and start at once, the old answer comes in the new run", all && t.All(x => disk.Count(y => y == x) == 1) && server.most == 1 && mostLoops <= 1, "in " + ms + " ms; stored " + t.Count(disk.Contains) + " of 3, most fetches " + server.most + ", most loops " + mostLoops); Node.resume(); }
            foreach (bool core in new[] { true, false })
            {
                var t = waits(4); var stopped = new ManualResetEventSlim();
                Action<int> stops = n => { if (n != 2) return; Task.Run(() => { shutdown(); stopped.Set(); }); until(() => IxianHandler.status == NodeStatus.stopping); if (!core) Thread.Sleep(100); };
                if (core) StreamProcessor.before = stops; else StreamProcessor.after = stops;
                begins(); server.fetchOpen.Set(); stopped.Wait(8000); quiet();
                check("stop in the middle of a message, " + (core ? "before Core looks at the node" : "after it is in the list"), lost(t) == 0, "lost " + lost(t) + "; on the server " + server.waiting(tag) + " of 4, in the chat " + t.Count(inChat));
                restart(); server.boxes.Clear(); Node.begin();
            }
            { var t = waits(2); begins(); Node.streamProcessor.stop(); server.fetchOpen.Set(); Thread.Sleep(500); quiet(); int l = lost(t);
              check("the receiver of the messages does not run (yet): they stay on the server", l == 0, "lost " + l + "; on the server " + server.waiting(tag) + " of 2"); Node.streamProcessor.start(); server.boxes.Clear(); }
            foreach (bool fresh in new[] { false, true })
            {
                r = addRoom(); server.boxes.Clear(); string old = tag; string inRoom = null; var t = waits(3); lock (server.boxes) { inRoom = mail(true); var b = server.boxes[old]; b.Insert(0, b[^1]); b.RemoveAt(b.Count - 1); } t.Add(inRoom);
                begins(); if (!fresh) late(3000); else Task.Run(() => { Thread.Sleep(20000); server.fetchOpen.Set(); });
                long ms = wipe();
                if (fresh) { restart(); newWallet(); f = addContact(); r = addRoom(); Node.begin(); Thread.Sleep(300); server.fetchOpen.Set(); }
                quiet(); if (fresh) { Thread.Sleep(3500); IxianHandler.localStorage.flush(); }
                bool nothing = !t.Any(onDisk) && !onDisk(old), box = server.waiting(old) == 4; int shown = fresh ? f.getMessages(0).Count + r.getMessages(0).Count : 0;
                check("Delete account while the pass waits, the answer comes " + (fresh ? "into a new account with the same contact and the same room" : "after the delete"), ms < 2500 && nothing && box && shown == 0 && (fresh || !Directory.Exists(Path.Combine(dir, "Chats", contact.ToString()))),
                  "in " + ms + " ms; of the old account on the disk " + t.Count(onDisk) + " of 4, its address " + (onDisk(old) ? "yes" : "no") + ", shown " + shown + "; on the server " + server.waiting(old) + " of 4");
                if (fresh) { string mine = mail(); OfflinePushMessages.resetCooldown(); bool came = until(() => server.waiting(tag) == 0); Node.pause(); quiet(); restartRead(f, out var disk); check("control: the new account gets its own messages", came && disk.Contains(mine), "stored " + disk.Count); Node.resume(); }
                else { restart(); newWallet(); f = addContact(); Node.begin(); }
            }
            { var t = waits(3); string old = tag; begins(); var inIt = new ManualResetEventSlim(); StreamProcessor.after = n => { if (n == 2) { inIt.Set(); Thread.Sleep(1500); } }; server.fetchOpen.Set(); inIt.Wait(8000);
              long ms = wipe(); quiet(); check("Delete account in the middle of a message", ms < 2500 && !t.Any(onDisk) && !onDisk(old), "in " + ms + " ms; of the old account on the disk " + t.Count(onDisk) + " of 3, its address " + (onDisk(old) ? "yes" : "no"));
              restart(); newWallet(); f = addContact(); server.boxes.Clear(); Node.begin(); }
            { /* the fetch begins while stop() is in work */
              r = addRoom(); waits(0); server.boxes.Clear(); Node.begin(); server.fetchOpen.Set(); quietPass(); string old = tag, inRoom = mail(true); mail(); server.fetchOpen.Reset(); while (server.asked.Wait(0)) { } bool during = false;
              Quiet.at = () => { OfflinePushMessages.resetCooldown(); during = server.asked.Wait(4000); }; long ms = wipe(); Quiet.at = () => { };
              restart(); newWallet(); f = addContact(); r = addRoom(); Node.begin(); Thread.Sleep(300); server.fetchOpen.Set(); quiet(); Thread.Sleep(1500); IxianHandler.localStorage.flush();
              check("Delete account, a pass comes to its fetch while the node stops", r.getMessages(0).Count == 0 && f.getMessages(0).Count == 0 && server.waiting(old) == 2 && !onDisk(inRoom), "a fetch began in the stop " + during + "; in the new account " + (r.getMessages(0).Count + f.getMessages(0).Count) + "; on the server " + server.waiting(old) + " of 2"); server.boxes.Clear(); }
            { /* the storage stops after Core has the row in its list and before the write is asked for; then a new start in the same process */
              var t = waits(1); var open = new ManualResetEventSlim(); var held = new ManualResetEventSlim(); object list = typeof(Friend).GetField("messages", BindingFlags.NonPublic | BindingFlags.Public | BindingFlags.Instance).GetValue(f);
              var storageRuns = typeof(LocalStorage).GetField("running", BindingFlags.NonPublic | BindingFlags.Instance);
              StreamProcessor.before = n => { new Thread(() => { lock (list) { held.Set(); open.Wait(8000); } }) { IsBackground = true }.Start(); held.Wait(); Task.Run(() => { Thread.Sleep(500); shutdown(); }); Task.Run(() => { until(() => !(bool)storageRuns.GetValue(IxianHandler.localStorage)); Thread.Sleep(50); open.Set(); }); };
              begins(); server.fetchOpen.Set(); until(() => IxianHandler.status == NodeStatus.stopped, 9000); quiet(); int left = server.waiting(tag); bool memory = f.getMessages(0).Any(m => m.message == t[0]);
              StreamProcessor.before = _ => { }; restart(); Node.begin(); OfflinePushMessages.resetCooldown(); until(() => server.waiting(tag) == 0); Node.pause(); quiet(); restartRead(f, out var disk);
              check("stop between Core's list and its write, then a new start", disk.Count(x => x == t[0]) == 1, "after the stop: on the server " + left + ", in memory " + memory + "; after the new start: on the server " + server.waiting(tag) + ", in the chat file " + disk.Count(x => x == t[0])); Node.resume(); }
            foreach (int one in new[] { 1, 2 }) foreach (int two in one == 2 ? new[] { 0, 1 } : new[] { 0 })
            {   /* a push wakes the closed app: the push way asks while the storages open */
                var g = FriendList.getFriend(second) ?? addContact(second); waits(0); server.boxes.Clear(); server.fetchOpen.Set(); server.fetches = 0; int early = -1; var actions = new List<PushAction>();
                var t = Enumerable.Range(0, one).Select(_ => mail()).ToList(); var u = Enumerable.Range(0, two).Select(_ => mail(false, second)).ToList();
                Node.opening = () => { foreach (var _ in t) actions.Add(PushLane.arrives(contact)); foreach (var _ in u) actions.Add(PushLane.arrives(second)); early = server.fetches; }; int unwritten = 0; server.removed = m => { if (!inChat(m.text)) unwritten++; }; App.pushed = true; Node.begin(); Node.opening = () => { };
                bool all = until(() => server.waiting(tag) == 0); Node.pause(); quiet(); App.pushed = false; restartRead(f, out var disk); var other = chatOnDisk(g);
                check("a push wakes the app, " + one + " from one sender" + (two > 0 ? ", " + two + " from another" : ""), all && early == 0 && unwritten == 0 && actions.All(a => a == PushAction.PostOurs) && t.All(x => disk.Count(y => y == x) == 1) && u.All(x => other.Count(y => y == x) == 1) && Rows.count == (two > 0 ? 2 : 1) && !Rows.all.Contains("of the push"),
                  "fetches before the node takes messages " + early + "; forgotten by the server before they were on the disk " + unwritten + "; stored " + (t.Count(disk.Contains) + u.Count(other.Contains)) + " of " + (one + two) + "; rows at the end " + Rows.count + " (" + Rows.all + ")"); Node.resume();
            }
            { /* the start of the node fails before the stream processor starts (a broken storage folder, a full disk): `running` stays true, and the return of the app starts the loop */
              waits(0); server.boxes.Clear(); server.fetchOpen.Set(); server.fetches = 0; var t = new List<string> { mail(), mail() }; bool failed = false;
              Node.opening = () => throw new IOException("the storage does not open"); try { Node.begin(); } catch (IOException) { failed = true; } Node.opening = () => { };
              App.pushed = true; OfflinePushMessages.resetCooldown(); Node.resume(); var a = PushLane.arrives(contact); Thread.Sleep(3500); int asked = server.fetches, left = server.waiting(tag); string row = Rows.all;
              check("the start of the node fails: nothing is fetched, by the push or by the loop", failed && Node.isRunning && asked == 0 && left == 2 && lost(t) == 0 && a == PushAction.PostOurs && row == "of the push", "fetches " + asked + "; on the server " + left + " of 2, lost " + lost(t) + "; the push: " + a + ", row " + row);
              Node.pause(); quiet(); Node.begin(); bool all = until(() => server.waiting(tag) == 0); Node.pause(); quiet(); App.pushed = false; restartRead(f, out var disk);
              check("after a good start they come one time", all && t.All(x => disk.Count(y => y == x) == 1) && Rows.count == 1 && Rows.all == "of the chat", "stored " + t.Count(disk.Contains) + " of 2; rows " + Rows.count + " (" + Rows.all + ")"); Node.resume(); }
            { /* the app runs behind another one: the push way fetches, as before */
              waits(0); server.boxes.Clear(); server.fetchOpen.Set(); Node.begin(); quietPass(); Node.pause(); quiet(); var t = new List<string> { mail() }; Rows.clear(); var a = PushLane.arrives(contact); restartRead(f, out var disk);
              check("control: a push while the app is away", a == PushAction.Suppress && server.waiting(tag) == 0 && disk.Contains(t[0]) && Rows.count == 1 && Rows.all == "of the chat", a + "; stored " + t.Count(disk.Contains) + " of 1; rows " + Rows.count); Node.resume(); }
            { var t = waits(3); begins(); server.fetchOpen.Set(); bool all = until(() => server.waiting(tag) == 0); Thread.Sleep(200); restartRead(f, out var disk); check("control: a pass with nobody away", all && t.All(x => disk.Count(y => y == x) == 1), "stored " + t.Count(disk.Contains) + " of 3"); }

                        void restartRead(Friend x, out List<string> disk) { disk = chatOnDisk(x); }
        }
        catch (Exception e) { bad++; Console.WriteLine("ERROR " + e); }
        finally { Logging.stop(); }
        Console.WriteLine("LEAVERUN " + (bad == 0 ? "all as it must be" : bad + " WRONG"));
        if (Environment.GetEnvironmentVariable("LEAVERUN_KEEP") == null) try { Directory.Delete(top, true); } catch (Exception) { } else Console.WriteLine(top);
        Environment.Exit(bad == 0 ? 0 : 1); return 0;
    }
}
