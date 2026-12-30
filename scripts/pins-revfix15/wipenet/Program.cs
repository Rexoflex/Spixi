/* revfix15 — the network part of Delete account, then the end of the process. See ../wipe-net-run.mjs. */
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Threading;
using System.Threading.Tasks;
using IXICore;
using IXICore.Meta;
using IXICore.Network;
using IXICore.RegNames;

namespace SPIXI.Meta
{
    static class Logging { public static readonly List<string> errors = new(); public static void error(string s) => errors.Add(s); }
    partial class Node : IxianNode
    {
        public override void shutdown() => stopNetwork();
        public override bool addTransaction(Transaction tx, List<Address> relays, List<ExtendedAddress> to, byte[] id, bool force) => false;
        public override Block getBlockHeader(ulong n) => null;
        public override byte[] getBlockHash(ulong n) => null;
        public override Block getLastBlock() => null;
        public override ulong getLastBlockHeight() => 1;
        public override int getLastBlockVersion() => Block.maxVersion - 1;
        public override ulong getHighestKnownNetworkBlockHeight() => 1;
        public override bool addIncomingTransaction(Transaction tx) => false;
        public override bool isAcceptingConnections() => false;
        public override IxiNumber getMinSignerPowDifficulty(ulong b, int v, long t) => 1;
        public override RegisteredNameRecord getRegName(byte[] name, bool useAbsoluteId = true) => null;
        public override void parseProtocolMessage(ProtocolMessageCode code, byte[] data, RemoteEndpoint endpoint) { }
    }
}

static class Run
{
    static int bad;
    static void check(string name, bool good, object facts) { if (!good) bad++; Console.WriteLine((good ? "ok    " : "WRONG ") + name + ": " + facts); }
    static object manager(Type t, string field) => t.GetField(field, BindingFlags.NonPublic | BindingFlags.Public | BindingFlags.Static).GetValue(null);
    static object inside(object o, string field) => typeof(NetworkClientManagerBase).GetField(field, BindingFlags.NonPublic | BindingFlags.Instance).GetValue(o);

    static int Main(string[] args)
    {
        var probe = new TcpListener(IPAddress.Loopback, 0); probe.Start(); int port = ((IPEndPoint)probe.LocalEndpoint).Port; probe.Stop();
        IxianHandler.init("run", new SPIXI.Meta.Node(), NetworkType.main);
        IxianHandler.publicPort = port;   // a relay told the app its port, as after each connect (NetworkProtocol.cs)
        NetworkUtils.seedNodes.Clear();
        NetworkClientManager.init(new NetworkClientManagerStatic(3)); StreamClientManager.init(3, true);
        NetworkClientManager.start(); StreamClientManager.start();
        object net = manager(typeof(NetworkClientManager), "clientManagerBase"), stream = manager(typeof(StreamClientManager), "streamClientManager");
        bool paused(object m) => (bool)inside(m, "paused");
        check("control: both managers run", !paused(net) && !paused(stream) && inside(net, "ctsLoop") != null && inside(stream, "ctsLoop") != null, "yes");
        var clock = Stopwatch.StartNew(); SPIXI.Meta.Node.wipeNetwork(); long ms = clock.ElapsedMilliseconds;
        check("the wipe pauses both client managers, and does not wait", paused(net) && paused(stream) && ms < 500, ms + " ms");
        if (args.Contains("thread")) new Thread(() => Thread.Sleep(Timeout.Infinite)).Start();   // the control: a thread that stays
        IxianHandler.shutdown(); Thread.Sleep(300);
        check("the stop ends both managers", inside(net, "ctsLoop") == null && inside(stream, "ctsLoop") == null, "yes");
        SPIXI.Meta.Node.resumeNetwork();
        check("the next connect resumes both", !paused(net) && !paused(stream), "yes");
        check("no step threw", SPIXI.Meta.Logging.errors.Count == 0, string.Join(" | ", SPIXI.Meta.Logging.errors));
        Console.WriteLine("END OF MAIN");
        return bad == 0 ? 0 : 1;   // no Environment.Exit: the process ends only when no foreground thread is left
    }
}
