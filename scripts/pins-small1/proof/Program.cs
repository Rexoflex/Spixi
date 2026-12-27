/* The case pitData2 of NetworkProtocol.cs over packets that the real code of a node makes (PrefixInclusionTree, Ixian-Core), and over packets of another shape. `Node.tiv` here notes what comes to it
 * and reads it as Ixian-Core does. See ../run.mjs. */
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text;
using IXICore;
using IXICore.Meta;
using IXICore.Network;
using IXICore.Utils;
using SPIXI;

namespace SPIXI { static class ProofStartFlags { public static bool On; } }

static class Node
{
    public sealed class Tiv
    {
        public ulong blockHeadersToRequestInChunk = 250;
        public int came; public byte[] hash; public bool read = true;
        public void receivedPIT2(byte[] data, RemoteEndpoint endpoint)
        {
            came++;
            if (!read) return;
            using var r = new BinaryReader(new MemoryStream(data));
            r.ReadIxiVarUInt();
            var tree = new PrefixInclusionTree(44, 3); tree.reconstructMinimumTree(r.ReadBytes((int)r.ReadIxiVarUInt())); hash = tree.calculateTreeHash();
        }
    }
    public static readonly Tiv tiv = new();
}

sealed class Handle : IxianNode   // what IxianHandler asks for
{
    public override Block getBlockHeader(ulong n) => null; public override byte[] getBlockHash(ulong n) => null; public override Block getLastBlock() => null; public override ulong getLastBlockHeight() => 1000;
    public override int getLastBlockVersion() => Block.maxVersion - 1; public override ulong getHighestKnownNetworkBlockHeight() => 1000;
    public override bool addTransaction(Transaction tx, List<Address> r, List<ExtendedAddress> e, byte[] id, bool f) => false; public override bool isAcceptingConnections() => false; public override void shutdown() { }
    public override bool addIncomingTransaction(Transaction tx) => false;
    public override IxiNumber getMinSignerPowDifficulty(ulong b, int v, long t) => 1; public override IXICore.RegNames.RegisteredNameRecord getRegName(byte[] name, bool useAbsoluteId = true) => null;
    public override void parseProtocolMessage(ProtocolMessageCode code, byte[] data, RemoteEndpoint endpoint) { }
}

static class Run
{
    static int red; static readonly Random rnd = new(11);
    static void line(string name, bool ok, string more = "") { if (!ok) red++; Console.WriteLine((ok ? "ok  " : "RED ") + name + " " + more); }
    static byte[] packet(ulong block, byte[] tree) { using var m = new MemoryStream(); using var w = new BinaryWriter(m); w.WriteIxiVarInt(block); w.WriteIxiBytes(tree); return m.ToArray(); }
    static byte[] id(bool text) { var b = new byte[text ? 38 : 44]; rnd.NextBytes(b); return text ? Encoding.UTF8.GetBytes("1000-" + Convert.ToBase64String(b)) : b; }

    static int Main()
    {
        string dir = Directory.CreateTempSubdirectory("small1-proof-").FullName; Logging.setOptions(5, 10, false); Logging.start(dir, 14);
        IxianHandler.init("run", new Handle(), NetworkType.main);
        var far = new RemoteEndpoint((_, _, _) => { }) { presenceAddress = new PresenceAddress(new byte[16], "127.0.0.1:1", 'M', "x", Clock.getNetworkTimestamp(), null), fullAddress = "127.0.0.1:1" };
        bool reaches(byte[] p) { int was = Node.tiv.came; Node.tiv.hash = null; try { Handler.pitData2(p, far); } catch (Exception) { } return Node.tiv.came == was + 1; }

        foreach (bool on in new[] { true, false })
        {
            ProofStartFlags.On = on; string sw = on ? "switch ON: " : "switch OFF: ";
            int good = 0, came = 0, empty = 0, broken = 0;
            foreach (bool text in new[] { false, true })
                foreach (int count in Enumerable.Range(0, 60).Concat(new[] { 100, 255, 256, 257, 1000, 2000, 5000 }))
                {
                    var ids = Enumerable.Range(0, count).Select(_ => id(text)).ToList();
                    var full = new PrefixInclusionTree(44, 3); foreach (var i in ids) full.add(i);
                    byte[] hash = full.calculateTreeHash();
                    foreach (int own in new[] { 0, 1, 2, 7, count })   // how many the filter of the app matches
                        foreach (ulong block in new ulong[] { 1100, 200, 70000, 6400000, 5000000000 })
                        {
                            if (own > count) continue;
                            byte[] p = packet(block, full.getMinimumTreeTXList(ids.OrderBy(_ => rnd.Next()).Take(own).ToList()));
                            Node.tiv.hash = null; try { Node.tiv.receivedPIT2(p, far); } catch (Exception) { }
                            if (Node.tiv.hash == null || !hash.SequenceEqual(Node.tiv.hash)) { broken++; continue; }   // 256 branches of one kind: the count is one byte, so Ixian-Core cannot read what it wrote
                            good++; if (count == 0) empty++;
                            if (reaches(p) && hash.SequenceEqual(Node.tiv.hash)) came++;
                        }
                }
            line(sw + "every packet of a node that Ixian-Core can read comes to it", good == came && empty > 0 && good > 3000, $"[{came} of {good}; {empty} of blocks with no transaction; {broken} that Ixian-Core cannot read]");

            var some = Enumerable.Range(0, 30).Select(_ => id(false)).ToList(); var pit = new PrefixInclusionTree(44, 3); foreach (var i in some) pit.add(i);
            byte[] tree = pit.getMinimumTreeTXList(some.Take(3).ToList()), leaf = pit.getMinimumTreeTXList(some);
            byte[] with(byte[] t, int at, byte v) { var c = t.ToArray(); c[at] = v; return c; }
            var other = new Dictionary<string, byte[]> { ["the kind for one transaction"] = pit.getMinimumTree(some[0]), ["the kind without names"] = pit.getMinimumTreeAnonymized(), ["other levels"] = with(tree, 1, 4), ["other hashes"] = with(tree, 2, 32), ["another kind of node"] = with(tree, 3, 7),
                ["one byte more"] = tree.Append((byte)0).ToArray(), ["one byte less"] = tree[..^1], ["the first half"] = tree[..(tree.Length / 2)], ["only the head"] = tree[..3], ["nothing"] = Array.Empty<byte>(), ["more closed branches"] = with(tree, 4, 255), ["more ids"] = with(leaf, leaf.Length - 49, 1 + 1) };
            var wrong = other.Where(o => reaches(packet(1100, o.Value))).Select(o => o.Key).ToList();
            byte[] length(ulong n) { using var m = new MemoryStream(); using var w = new BinaryWriter(m); w.WriteIxiVarInt(1100UL); w.WriteIxiVarInt(n); w.Write(tree); return m.ToArray(); }
            foreach (ulong n in new[] { 0UL, 1UL, (ulong)tree.Length - 1, (ulong)tree.Length + 1, (1UL << 32) + (ulong)tree.Length, ulong.MaxValue }) { other["the length " + n] = null; if (reaches(length(n))) wrong.Add("the length " + n); }
            line(sw + "a packet with a wrong shape is dropped", wrong.Count == 0 && reaches(packet(1100, tree)), $"[{other.Count} shapes; came through: {(wrong.Count == 0 ? "none" : string.Join(" | ", wrong))}]");
        }

        Node.tiv.read = false; ProofStartFlags.On = false;   // only the way through the case, without the reader
        foreach (int count in new[] { 5, 300, 2000 })
        {
            var ids = Enumerable.Range(0, count).Select(_ => id(false)).ToList(); var pit = new PrefixInclusionTree(44, 3); foreach (var i in ids) pit.add(i);
            byte[] p = packet(1100, pit.getMinimumTreeTXList(ids.Take(1).ToList()));
            double each(Action a, int n) { for (int i = 0; i < n; i++) a(); long t = Stopwatch.GetTimestamp(); for (int i = 0; i < n; i++) a(); return Stopwatch.GetElapsedTime(t).TotalMicroseconds / n; }
            double way = each(() => Handler.pitData2(p, far), 200000);
            Node.tiv.read = true; double core = each(() => Node.tiv.receivedPIT2(p, far), 3000); Node.tiv.read = false;
            Console.WriteLine($"TIME block of {count} transactions, one own, packet of {p.Length} bytes: the case {way:0.000} us, the reader of Ixian-Core {core:0.0} us");
        }
        Logging.flush();
        Console.WriteLine($"RESULT proof red={red}");
        try { Directory.Delete(dir, true); } catch (Exception) { }
        Environment.Exit(red == 0 ? 0 : 1); return 0;
    }
}
