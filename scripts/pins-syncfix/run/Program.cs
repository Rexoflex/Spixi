/* The stand-in node and the app's side of a sync, in one process, over a real TCP connection of the real Core (NetworkClient, NetworkQueue, TransactionInclusion, the two
 * RocksDB storages). See ../sync-run.mjs. Keys in a scratch folder; no other host. One run per process; the result is one line of JSON. */
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using System.Threading;
using System.Threading.Tasks;
using IXICore;
using IXICore.Activity;
using IXICore.Inventory;
using IXICore.Meta;
using IXICore.Network;
using IXICore.RegNames;
using IXICore.Storage;
using IXICore.Utils;
using SPIXI.Meta;
using SPIXI.Network;

namespace SPIXI
{
    static class ProofStartFlags { public static bool On = true; }
    static class UIHelpers { public static bool shouldRefreshTransactions; }
    static class TransferManager { public static int slow; public static void stop() { Thread.Sleep(slow); } }   // the gap of the old order
    class Quiet { public void stop() { } }
}

namespace SPIXI.Meta
{
    /* what the cut-out bodies of Node.cs stand on */
    partial class Node : IxianNode
    {
        static readonly object startLock = new();
        static bool running = true;
        public static TransactionInclusion tiv;
        public static IActivityStorage activityStorage;
        public static IStorage storage;
        static readonly Quiet MiniAppManager = new(), streamProcessor = new();
        static GenericAPIServer apiServer = null;
        static void pause() { storage?.sleep(); activityStorage?.sleep(); }
        static int stops; const int LOOP_END_MS = 0; static readonly Task mainLoopTask = Task.CompletedTask, updateUITask = Task.CompletedTask;   // the loops of the app do not run here
        public static void close() => stop();

        public override Block getBlockHeader(ulong n) => storage.getBlock(n);
        public override byte[] getBlockHash(ulong n) => storage.getBlockTotalSignerDifficulty(n).blockHash;
        public override Block getLastBlock() => tiv.getLastBlockHeader();
        public override ulong getLastBlockHeight() => tiv.getLastBlockHeader()?.blockNum ?? 0;
        public override int getLastBlockVersion() => Block.maxVersion - 1;
        public override ulong getHighestKnownNetworkBlockHeight() => Bench.top;
        public override bool addTransaction(Transaction tx, List<Address> r, List<ExtendedAddress> e, byte[] id, bool f) => false;
        public override bool isAcceptingConnections() => false;
        public override void shutdown() { }
        public override IxiNumber getMinSignerPowDifficulty(ulong b, int v, long t) => tiv.getMinSignerPowDifficulty(b, v, t);
        public override RegisteredNameRecord getRegName(byte[] name, bool useAbsoluteId = true) => null;
        public override void parseProtocolMessage(ProtocolMessageCode code, byte[] data, RemoteEndpoint endpoint)
        {
            try
            {
                if (code == ProtocolMessageCode.transactionsChunk3) ProtocolMessage.handleTransactionsChunk3(data, endpoint);
                else if (code == ProtocolMessageCode.blockHeaders4) ProtocolMessage.handleBlockHeaders4(data, endpoint);
                else if (code == ProtocolMessageCode.pitData2) ProtocolMessage.pitData2(data, endpoint);
            }
            catch (Exception e) { Bench.errors.Enqueue(e.GetType().Name + " " + e.Message); }
        }
    }
}

sealed class Callbacks : TransactionInclusionCallbacks   // the storage part of SpixiTransactionInclusionCallbacks.cs
{
    public void transactionVerified(Transaction tx) { var bh = IxianHandler.getBlockHeader(tx.applied); Node.activityStorage.updateStatus(tx.id, ActivityStatus.Final, tx.applied, bh.timestamp); }
    public void transactionRejected(Transaction tx) { tx.applied = 0; Node.activityStorage.updateStatus(tx.id, ActivityStatus.Rejected, 0); }
    public void transactionExpired(Transaction tx) { tx.applied = 0; Node.activityStorage.updateStatus(tx.id, ActivityStatus.Expired, 0); }
    public void transactionCannotVerify(Transaction tx) { tx.applied = 0; Node.activityStorage.updateStatus(tx.id, ActivityStatus.Unknown, 0); }
    public void receivedBlockHeader(Block b, bool verified) { IxianHandler.status = NodeStatus.ready; }
    public void blockReorg(Block b) { Bench.errors.Enqueue("reorg"); }
}

sealed class PhoneStorage : RocksDBStorage   // a read and a write cost about what they cost on the phone of the report
{
    readonly double readMs, writeMs;
    public PhoneStorage(string dir, double readMs, double writeMs) : base(dir, 10 << 20, CoreConfig.maxBlockHeadersPerDatabase, 3, RocksDBOptimizations.Mobiles, 0) { this.readMs = readMs; this.writeMs = writeMs; }
    static void spin(double ms) { long end = Stopwatch.GetTimestamp() + (long)(ms * Stopwatch.Frequency / 1000); while (Stopwatch.GetTimestamp() < end) Thread.SpinWait(20); }
    public override Block getBlock(ulong n) { spin(readMs); return base.getBlock(n); }
    public override bool insertBlock(Block b) { spin(writeMs); return base.insertBlock(b); }
}

sealed class AppClient : NetworkClient { public AppClient() : base(null) { } protected override void onInitialized() { } }

/* the node: the order of the packets is the one of Ixian-DLT (all transactions, one proof for each block with an own one, the headers) */
sealed class StandIn
{
    public readonly ulong first; public readonly Block[] blocks; public readonly byte[][] headers; public readonly Dictionary<ulong, Transaction> own = new();
    readonly TcpListener listen = new(IPAddress.Loopback, 0);
    readonly PriorityQueue<Action, long> due = new(); long order;
    readonly HashSet<ulong> asked = new(), proved = new(); readonly Random rnd = new(7);
    readonly string naming, lose; readonly int delayMs, workMs; readonly bool relay, fake;
    public int Port => ((IPEndPoint)listen.LocalEndpoint).Port;
    public int proofAsks, headerAsks;

    public StandIn(ulong first, int count, int ownBlocks, int made, Address me, string naming, string lose, int delayMs, int workMs, bool relay, bool fake)
    {
        this.first = first; this.naming = naming; this.lose = lose; this.delayMs = delayMs; this.workMs = workMs; this.relay = relay; this.fake = fake;
        blocks = new Block[count]; headers = new byte[count][];
        long t0 = Clock.getNetworkTimestamp() - count * 30L - 1000;
        var other = new Address("16LUmwUnU9M4Wn92nrvCStj83LDCRwvAaSio6Xtb3yvqqqCCz");
        for (int i = 0; i < count; i++)
        {
            ulong n = first + (ulong)i;
            var b = new Block() { version = BlockVer.v12, blockNum = n, timestamp = t0 + i * 30L, difficulty = 0, walletStateChecksum = new byte[64], regNameStateChecksum = new byte[64], totalFee = 1, signatureCount = 1, totalSignerDifficulty = 1, lastBlockChecksum = i == 0 ? new byte[64] : blocks[i - 1].blockChecksum, signatureFreezeChecksum = new byte[64] };
            bool super = n % ConsensusConfig.superblockInterval == 0;
            if (super) { b.signerBits = 1; b.lastSuperBlockNum = n - ConsensusConfig.superblockInterval; b.lastSuperBlockChecksum = i < 1000 ? new byte[64] : blocks[i - 1000].blockChecksum; }
            for (int k = 0; k < 3; k++) { var id = new byte[44]; rnd.NextBytes(id); b.addTransaction(id); }
            if (i >= 40 && i < 40 + ownBlocks)
            {
                ulong back = (ulong)(made <= 1 ? 1 : 1 + rnd.Next(Math.Min(made, i - 1)));
                var tx = new Transaction((int)Transaction.Type.StakingReward, Transaction.maxVersion) { blockHeight = n - back, nonce = i, pubKey = other, amount = 1000 + i, fee = 0, applied = n };
                tx.fromList.Add(new byte[] { 0 }, tx.amount);
                tx.toList.Add(me, new Transaction.ToEntry(tx.version, tx.amount));
                tx.generateChecksums();
                own[n] = tx; b.addTransaction(tx.id);
            }
            if (i == 0)   // the first block is stored only with its signatures
            {
                b.superBlockSegments.Add(n - 1, new SuperBlockSegment(n - 1, new byte[64]));
                b.signatures.Add(new BlockSignature { blockNum = n, blockHash = new byte[64], recipientPubKeyOrAddress = other, signature = new byte[64], powSolution = new SignerPowSolution(other) { blockNum = n - 1, checksum = new byte[64], solution = new byte[64], signingPubKey = new byte[64] } });
            }
            b.blockChecksum = b.calculateChecksum();
            blocks[i] = b;
            headers[i] = b.getBytes(true, true, true, false, !super, super, true);
        }
        listen.Start();
        new Thread(work) { IsBackground = true }.Start();
        Task.Run(async () => { while (true) { var s = await listen.AcceptSocketAsync(); var e = new RemoteEndpoint(handle); e.start(s); e.helloReceived = true; } });
    }

    void later(int ms, Action a) { lock (due) due.Enqueue(a, (Environment.TickCount64 + ms) * 100000 + order++ % 100000); }
    void work()
    {
        while (true)
        {
            Action a = null;
            lock (due) if (due.TryPeek(out _, out long at) && at / 100000 <= Environment.TickCount64) a = due.Dequeue();
            if (a == null) Thread.Sleep(1); else try { a(); } catch (Exception e) { Bench.errors.Enqueue("node " + e.GetType().Name + " " + e.Message); }
        }
    }

    void handle(QueueMessageRaw m, MessagePriority p, RemoteEndpoint to)
    {
        using var r = new BinaryReader(new MemoryStream(m.data));
        if (m.code == ProtocolMessageCode.getBlockHeaders4)
        {
            ulong from = r.ReadIxiVarUInt(), count = r.ReadIxiVarUInt(); r.ReadIxiBytes();
            byte[] key = m.data.Take((int)r.BaseStream.Position).ToArray();
            Interlocked.Increment(ref headerAsks); later(delayMs + workMs, () => answer(from, count, key, to));
        }
        else if (m.code == ProtocolMessageCode.getPIT2)
        {
            ulong n = r.ReadIxiVarUInt(); var f = new Cuckoo(r.ReadBytes((int)r.ReadIxiVarUInt()));
            Interlocked.Increment(ref proofAsks);
            bool lost; lock (proved) lost = lose == "proof" && proved.Add(n);   // the first question for a block gets no answer
            if (!lost) later(delayMs, () => proof(n, f, to));
        }
    }

    ulong name(ulong n, ulong made, ulong from, ulong count) => naming switch
    {
        "honest" => n, "zero" => 0, "low" => made + 1 < n ? made + 1 + (ulong)rnd.Next((int)(n - made - 1)) : n, "high" => n + 1 + (ulong)rnd.Next(60), "end" => from + count - 1,
        "future" => n + 100000, "max" => ulong.MaxValue, "random" => from + (ulong)rnd.Next((int)count), "turn" => n < first + 540 || n >= first + 790 ? n : n + 1 + (ulong)rnd.Next(60), "half" => rnd.Next(2) == 0 ? n : from + (ulong)rnd.Next((int)count), _ => throw new ArgumentException(naming),
    };

    void answer(ulong from, ulong count, byte[] key, RemoteEndpoint to)
    {
        if (from < first || from >= first + (ulong)blocks.Length) return;
        count = Math.Min(count, first + (ulong)blocks.Length - from);
        bool lost; lock (asked) lost = (lose == "headers" || lose == "all" || lose == "gap") && asked.Add(from) && ((from - first) / 250 % 3 == 1);   // one answer of three is lost the first time
        if (lost && lose == "all") return;
        var said = new Dictionary<ulong, ulong>(); for (ulong n = from; n < from + count; n++) if (own.TryGetValue(n, out var t)) said[n] = name(n, t.blockHeight, from, count);
        void proofs() { foreach (var (n, g) in said) { var f = new Cuckoo(4); f.Add(own[n].id); if (fake) forged(g, own[n].id, to); else proof(n, f, to); } }
        if (relay) proofs();
        using var head = new MemoryStream(); using var hw = new BinaryWriter(head);
        hw.Write(key);
        for (ulong n = from; n < from + count; n++)
        {
            if (!(lost && lose == "gap" && n == from + 120)) { byte[] h = headers[n - first]; hw.WriteIxiVarInt(h.Length); hw.Write(h); }
            if (!own.TryGetValue(n, out var tx)) continue;
            using var ms = new MemoryStream(); using var w = new BinaryWriter(ms);
            w.WriteIxiVarInt(n); w.WriteIxiVarInt(CoreConfig.maximumTransactionsPerChunk);
            w.WriteIxiBytes(new Transaction(tx) { applied = said[n] }.getBytes(true, true));
            to.sendData(ProtocolMessageCode.transactionsChunk3, ms.ToArray());
        }
        if (!relay) proofs();
        if (!lost || lose == "gap") to.sendData(ProtocolMessageCode.blockHeaders4, head.ToArray());
    }

    void forged(ulong n, byte[] id, RemoteEndpoint to)   // a tree that fits the number that was named and no header
    {
        var pit = new PrefixInclusionTree(44, 3); pit.add(id);
        using var ms = new MemoryStream(); using var w = new BinaryWriter(ms);
        w.WriteIxiVarInt(n); w.WriteIxiBytes(pit.getMinimumTreeTXList(new List<byte[]> { id }));
        to.sendData(ProtocolMessageCode.pitData2, ms.ToArray());
    }

    void proof(ulong n, Cuckoo f, RemoteEndpoint to)
    {
        if (n < first || n >= first + (ulong)blocks.Length) return;
        var pit = new PrefixInclusionTree(44, 3); var hit = new List<byte[]>();
        foreach (var id in blocks[n - first].transactions) { pit.add(id); if (f.Contains(id)) hit.Add(id); }
        using var ms = new MemoryStream(); using var w = new BinaryWriter(ms);
        w.WriteIxiVarInt(n); w.WriteIxiBytes(pit.getMinimumTreeTXList(hit));
        to.sendData(ProtocolMessageCode.pitData2, ms.ToArray());
    }
}

static class Bench
{
    public static ulong top; public static long threw; public static readonly System.Collections.Concurrent.ConcurrentQueue<string> errors = new();

    static int Main(string[] a)
    {
        var o = a.Select(x => x.Split('=')).ToDictionary(x => x[0], x => x[1]);
        string s(string k, string d) => o.TryGetValue(k, out var v) ? v : d; int i(string k, int d) => int.Parse(s(k, d.ToString()));
        string dir = s("dir", Path.Combine(Path.GetTempPath(), "syncrun-" + Environment.ProcessId)); Directory.CreateDirectory(dir);
        SPIXI.ProofStartFlags.On = s("on", "1") == "1"; SPIXI.TransferManager.slow = i("gap", 0);
        int count = i("blocks", 3000), secs = i("secs", 60), closeAt = i("close", 0);
        Logging.setOptions(5, 10, false); Logging.start(dir, int.Parse(s("log", "14")));
        var node = new Node(); IxianHandler.init("run", node, NetworkType.main);
        CryptoManager.initLib(); var ws = new WalletStorage(Path.Combine(dir, "w.wal")); ws.generateWallet("run"); IxianHandler.addWallet(ws);
        const ulong first = 6400000; top = first + (ulong)count - 1;
        var far = new StandIn(first, count, i("own", count), i("made", 1), ws.getPrimaryAddress(), s("name", "honest"), s("lose", "none"), i("delay", 200), i("work", 0), s("relay", "0") == "1", s("fake", "0") == "1");
        Node.storage = new PhoneStorage(Path.Combine(dir, "h"), double.Parse(s("read", "0.12")), i("write", 0)); Node.activityStorage = new ActivityStorage(Path.Combine(dir, "a"), 10 << 20, 0, RocksDBOptimizations.Mobiles, 0);
        Node.storage.prepareStorage(false); Node.activityStorage.prepareStorage(false);
        PeerStorage.init(dir); NetworkClientManager.init(new NetworkClientManagerStatic(3)); StreamClientManager.init(3, true);
        IxianHandler.localStorage = new IXICore.Storage.LocalStorage(dir, null);
        PresenceList.myPresenceType = 'C'; IxianHandler.status = NodeStatus.ready;
        var c = new AppClient(); c.connectToServer("127.0.0.1", far.Port, ws.getPrimaryAddress()).Wait();
        c.presenceAddress = new PresenceAddress(new byte[16], "127.0.0.1:1", 'M', "x", Clock.getNetworkTimestamp(), null); c.presence = new Presence(ws.getPrimaryAddress(), null, null, c.presenceAddress);
        c.blockHeight = top; c.helloReceived = true;
        lock (NetworkClientManager.networkClients) NetworkClientManager.networkClients.Add(c);
        NetworkQueue.start();
        Node.tiv = new TransactionInclusion(Node.storage, new Callbacks(), TIVBlockVerificationMode.Minimal);
        var sw = Stopwatch.StartNew();
        Node.tiv.start(first, far.blocks[0].blockChecksum, true);
        ulong at() => IxianHandler.getLastBlockHeight();
        if (s("press", "0") == "1")   // the pass of Core on one more thread, without a pause: it meets each change of an entry
        {
            var pass = typeof(TransactionInclusion).GetMethod("processUnverifiedTransactions", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance);
            new Thread(() => { while (true) { try { pass.Invoke(Node.tiv, null); } catch (Exception) { Interlocked.Increment(ref threw); } Thread.Sleep(0); } }) { IsBackground = true }.Start();
        }
        double headersAt = 0; long closeMs = 0;
        while (sw.Elapsed.TotalSeconds < secs)
        {
            Thread.Sleep(closeAt > 0 ? 1 : 100);
            if (closeAt > 0 && at() >= first + (ulong)closeAt) break;
            if (headersAt == 0 && at() >= top) headersAt = sw.Elapsed.TotalSeconds;
            if (headersAt > 0 && (PendingTransactions.pendingTransactionCount() == 0 || sw.Elapsed.TotalSeconds > headersAt + i("rest", 20))) break;
        }
        double took = headersAt > 0 ? headersAt : sw.Elapsed.TotalSeconds; ulong got = at() - first, asks = (ulong)far.proofAsks;
        if (closeAt > 0)
        {
            Thread.Sleep(i("wait", 0)); var cl = Stopwatch.StartNew(); Node.close(); closeMs = cl.ElapsedMilliseconds;
            Node.storage = new RocksDBStorage(Path.Combine(dir, "h"), 10 << 20, CoreConfig.maxBlockHeadersPerDatabase, 3, RocksDBOptimizations.Mobiles, 0); Node.storage.prepareStorage(false); Node.activityStorage = new ActivityStorage(Path.Combine(dir, "a"), 10 << 20, 0, RocksDBOptimizations.Mobiles, 0); Node.activityStorage.prepareStorage(false);
            got = Node.storage.getHighestBlockInStorage() - first;
        }
        int final = 0, wrong = 0, pending = 0, expired = 0, unknown = 0, missing = 0;
        foreach (var (n, tx) in far.own)
        {
            if (n > first + got) continue;
            var act = Node.activityStorage.getActivityById(tx.id, null);
            if (act == null) missing++;
            else if (act.status == ActivityStatus.Final) { final++; if (act.appliedBlockHeight != n) wrong++; }
            else if (act.status == ActivityStatus.Pending) pending++;
            else if (act.status == ActivityStatus.Expired) expired++; else unknown++;
        }
        Logging.flush();
        Console.WriteLine($"RESULT {{\"headers\":{got},\"seconds\":{took:0.0},\"perMinute\":{got / took * 60:0},\"final\":{final},\"wrongBlock\":{wrong},\"pending\":{pending},\"expired\":{expired},\"unknown\":{unknown},\"missing\":{missing},\"proofAsks\":{asks},\"closeMs\":{closeMs},\"window\":{ConsensusConfig.getRedactedWindowSize()},\"passThrew\":{threw},\"errors\":{errors.Count}}}");
        foreach (var e in errors.Distinct().Take(5)) Console.WriteLine("ERROR " + e);
        Environment.Exit(0);
        return 0;
    }
}
