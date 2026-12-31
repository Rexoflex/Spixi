// ProofStart of Spixi/Utils/ProofStart.cs, EXECUTED over the shape of Core's PendingTransactions (below) and a model of the pass of TransactionInclusion. With the real Core:
// scripts/pins-syncfix/sync-run.mjs. DELIBERATE BREAKS: scripts/pins-syncfix/breaks.mjs.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using IXICore;
using IXICore.Meta;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

namespace IXICore
{
    public partial class Transaction   // the fields and the one constructor that ProofStart uses: bytes = id, block in which it was made, block that the packet names
    {
        public byte[] id = Array.Empty<byte>();
        public ulong blockHeight, applied;
        public long timeStamp;
        public Transaction() { }
        public Transaction(byte[] b, bool includeApplied, bool forceV7) { id = b.Take(8).ToArray(); blockHeight = BitConverter.ToUInt64(b, 8); if (includeApplied) applied = BitConverter.ToUInt64(b, 16); }
    }
    public class PrefixInclusionTree   // an id stands after its length (8); the hash is made of all the bytes; it notes work that is done while the list of Core is locked
    {
        private byte[] tree = Array.Empty<byte>();
        public PrefixInclusionTree(byte hashLength, byte levels) { }
        public static int locked;
        private byte[] look() { if (Monitor.IsEntered(PendingTransactions.pendingTransactions)) locked++; return tree; }
        public void reconstructMinimumTree(byte[] b) { tree = b; look(); }
        public List<byte[]> getAllTransactions() => Enumerable.Range(0, Math.Max(0, look().Length - 11)).Where(i => tree.AsSpan(i, 4).SequenceEqual(new byte[] { 8, 0, 0, 0 })).Select(i => tree[(i + 4)..(i + 12)]).ToList();
        public bool contains(byte[] id) => getAllTransactions().Any(t => t.SequenceEqual(id));
        public byte[] calculateTreeHash() => System.Security.Cryptography.SHA256.HashData(look());
    }
    public class Block { public byte[] receivedPitChecksum; public Block(byte[] b, bool v10) { receivedPitChecksum = b[^32..]; } }   // a header: the version, the number, the hash of the tree
    public class PendingTransaction { public Transaction transaction = new(); }
    public class PendingTransactions
    {
        public static Dictionary<byte[], PendingTransaction> pendingTransactions = new(new IXICore.Utils.ByteArrayComparer());
        public static bool addIncomingTransaction(Transaction t) { lock (pendingTransactions) return pendingTransactions.TryAdd(t.id, new PendingTransaction { transaction = t }); }
        public static void remove(byte[] id) { lock (pendingTransactions) pendingTransactions.Remove(id); }
        public static List<PendingTransaction> all() { lock (pendingTransactions) return pendingTransactions.Values.ToList(); }
    }
}

[TestClass]
public class ProofStartTests
{
    private const ulong Asked = 250, Window = 10000;

    public ProofStartTests() { lock (PendingTransactions.pendingTransactions) PendingTransactions.pendingTransactions.Clear(); ProofStart.check(ulong.MaxValue, ulong.MaxValue); ProofStart.proof(new byte[] { 0, 0 }, 2, ulong.MaxValue, Asked); }

    private static byte[] packet(ulong id, ulong made, ulong named) => BitConverter.GetBytes(id).Concat(BitConverter.GetBytes(made)).Concat(BitConverter.GetBytes(named)).ToArray();

    private static byte[] tree(params ulong[] ids) => shape(2, ids);
    /** The bytes of Core's list of transactions: one closed and one open branch in each of the `levels`, then a leaf with the ids. */
    private static byte[] shape(int levels, params ulong[] ids) => new byte[] { 3, 3, 44 }.Concat(Enumerable.Range(0, levels).SelectMany(_ => new byte[] { 254, 1, 9 }.Concat(new byte[44]).Concat(new byte[] { 1, 7 })))
        .Append((byte)255).Concat(BitConverter.GetBytes(ids.Length)).Concat(ids.SelectMany(i => BitConverter.GetBytes(8).Concat(BitConverter.GetBytes(i)))).ToArray();
    private static byte[] num(ulong n) => IXICore.Utils.IxiVarInt.GetIxiVarIntBytes(n);
    private static byte[] proofOf(ulong block, byte[] t) => num(block).Concat(num((ulong)t.Length)).Concat(t).ToArray();
    private static byte[] header(ulong block, byte[] t) { byte[] h = num(12).Concat(num(block)).Concat(System.Security.Cryptography.SHA256.HashData(t)).ToArray(); return num((ulong)h.Length).Concat(h).ToArray(); }

    /** As the case pitData2 of NetworkProtocol.cs: the look at the shape, then the proof. */
    private static void came(byte[] p, ulong last, ulong asked) { int at = ProofStart.treeAt(p); if (at >= 0) ProofStart.proof(p, at, last, asked); }

    /** As handleTransactionsChunk3: new in the list, then the offer. The object of the search of today comes back. */
    private static Transaction arrive(ulong id, ulong made, ulong named, ulong last)
    {
        byte[] b = packet(id, made, named);
        var tx = new Transaction(b, false, true) { timeStamp = 77 };
        Assert.IsTrue(PendingTransactions.addIncomingTransaction(tx));
        ProofStart.offer(tx, b, last, Asked, Window);
        return tx;
    }

    /** The answer of an honest node for one payment: it arrives, its proof, its header. */
    private static Transaction start(ulong id, ulong made, ulong named, ulong last)
    {
        var tx = arrive(id, made, named, last);
        came(proofOf(named, tree(id)), last, Asked);
        ProofStart.headers(header(named, tree(id)));
        return tx;
    }

    private static Transaction? held(ulong id) { lock (PendingTransactions.pendingTransactions) return PendingTransactions.pendingTransactions.TryGetValue(BitConverter.GetBytes(id), out var e) ? e.transaction : null; }

    [TestMethod]
    public void only_a_number_inside_the_asked_range_and_above_the_block_of_the_payment_is_taken()
    {
        bool take(ulong named, ulong made = 990, ulong last = 1000) => ProofStart.take(named, made, last, Asked, Window);
        Assert.IsTrue(take(1001) && take(1250), "the first and the last header that is asked for");
        Assert.IsFalse(take(1000) || take(999) || take(0), "a block that the app has already, and no number");
        Assert.IsFalse(take(1251) || take(ulong.MaxValue), "a block that is not asked for");
        Assert.IsFalse(take(1100, made: 1100) || take(1100, made: 1200) || take(1100, made: ulong.MaxValue), "not at or below the block in which the payment was made");
        Assert.IsTrue(take(1100, made: 1099));
        Assert.IsTrue(take(9000, made: 4000, last: 8750) && !take(9000, made: 3999, last: 8750), "at least half of the time of the payment is left");
        Assert.IsTrue(take(1, made: 0, last: 0), "no header yet");
    }

    [TestMethod]
    public void the_list_holds_the_named_object_and_the_search_of_today_is_kept_as_it_was()
    {
        var first = start(1, 1009, 1010, 1000);
        var now = held(1)!;
        Assert.IsTrue(!ReferenceEquals(now, first) && now.applied == 1010 && now.blockHeight == 1009 && now.timeStamp == 77 && now.id.SequenceEqual(first.id));
        Assert.AreEqual(0UL, first.applied, "what the wallet list has stored is not changed");
        var far = start(2, 1009, 5000, 1000);
        Assert.IsTrue(ReferenceEquals(held(2), far) && far.applied == 0, "a number outside: as today");
    }

    [TestMethod]
    public void a_number_is_used_only_with_the_proof_of_that_block_that_holds_the_payment_and_fits_the_header()
    {
        bool runs(ulong id, Transaction first) => !ReferenceEquals(held(id), first);
        var a = arrive(1, 1009, 1010, 1000);
        ProofStart.headers(header(1010, tree(1)));
        Assert.IsFalse(runs(1, a), "no proof came");
        came(proofOf(1010, tree(7, 8)), 1000, Asked);
        ProofStart.headers(header(1010, tree(7, 8)));
        Assert.IsFalse(runs(1, a), "the proof of the named block does not hold it: a wrong number");
        came(proofOf(1010, tree(1)), 1000, Asked);
        ProofStart.headers(header(1010, tree(7, 8)));
        Assert.IsFalse(runs(1, a), "a proof that does not fit the header");
        ProofStart.headers(header(1010, tree(1)));
        Assert.IsFalse(runs(1, a), "a proof is read one time: the same header again and again costs nothing");
        came(proofOf(1010, tree(1)), 1000, Asked);
        ProofStart.headers(header(1011, tree(1)));
        Assert.IsFalse(runs(1, a), "the header of another block");
        ProofStart.headers(header(1009, tree(5)).Concat(header(1010, tree(1))).ToArray());
        Assert.IsTrue(runs(1, a), "the proof, the payment in it, the header: now");
        came(proofOf(1020, tree(2, 3)), 1000, Asked);
        var b = arrive(2, 1009, 1020, 1000); var c = arrive(3, 1009, 1020, 1000); var d = arrive(4, 1009, 1020, 1000);
        ProofStart.headers(header(1020, tree(2, 3)));
        Assert.IsTrue(runs(2, b) && runs(3, c) && !runs(4, d), "over a relay the proof can come before the payments; two in one block, one that is not in it");
    }

    [TestMethod]
    public void a_payment_that_got_no_start_is_forgotten_with_the_headers_of_its_answer()
    {
        var a = arrive(1, 1009, 1010, 1000);
        came(proofOf(1010, tree(1)), 1000, Asked);
        ProofStart.check(751, 1000);
        ProofStart.check(1001, 1250);
        came(proofOf(1010, tree(1)), 1000, Asked);
        ProofStart.headers(header(1010, tree(1)));
        Assert.IsTrue(ReferenceEquals(held(1), a), "the search of today runs on; nothing comes later");
    }

    [TestMethod]
    public void bytes_that_nobody_can_read_do_not_stop_the_headers()
    {
        var a = arrive(1, 1009, 1010, 1000);
        came(proofOf(1010, new byte[] { 1, 2, 3 }), 1000, Asked);
        ProofStart.headers(header(1010, tree(1)));
        ProofStart.headers(new byte[] { 200, 1, 2 });
        ProofStart.headers(new byte[] { 0 });
        ProofStart.headers(Array.Empty<byte>());
        Assert.IsTrue(ReferenceEquals(held(1), a), "no throw, no start");
    }

    [TestMethod]
    public void the_proofs_that_are_kept_have_a_limit_and_go_with_their_headers()
    {
        var a = arrive(1, 1009, 1249, 1000);
        byte[] large(ulong first) => tree(Enumerable.Range(0, 1453).Select(i => first + (ulong)i * 1000).ToArray());   // 17,542 bytes: 239 of them fit into 4 MB
        for (ulong n = 1001; n < 1249; n++) came(proofOf(n, large(9)), 1000, Asked);
        byte[] big = large(1);
        came(proofOf(1249, big), 1000, Asked);
        ProofStart.headers(header(1249, big));
        Assert.IsTrue(ReferenceEquals(held(1), a), "over the limit: not kept, the payment is searched as today");
        ProofStart.check(751, 1100);   // 100 headers are here
        came(proofOf(1249, big), 1100, Asked);
        came(proofOf(1100, big), 1100, Asked);
        ProofStart.headers(header(1249, big));
        Assert.IsTrue(!ReferenceEquals(held(1), a), "there is room again");
        for (ulong n = 1101; n < 1350; n++) came(proofOf(n, large(9)), 1100, Asked);
        came(proofOf(200, big), 100, Asked);
        var b = arrive(1001, 150, 200, 100);
        ProofStart.headers(header(200, big));
        Assert.IsTrue(!ReferenceEquals(held(1001), b), "another account starts at a lower block: what is kept from before goes");
    }

    [TestMethod]
    public void a_proof_that_has_not_the_shape_of_a_node_is_never_read()
    {
        var a = arrive(1, 1009, 1010, 1000);
        byte[] good = tree(1);
        byte[] with(int at, params byte[] v) { byte[] t = good.ToArray(); v.CopyTo(t, at); return t; }   // good: 3 bytes, 2 levels of 49, 255 at 101, the count at 102, the length of the id at 106, the id at 110
        var bad = new Dictionary<string, byte[]> { ["a level more"] = shape(3, 1), ["a level less"] = shape(1, 1), ["another kind"] = with(0, 1), ["other levels"] = with(1, 4), ["other hashes"] = with(2, 32),
            ["another node"] = with(101, 7), ["more ids than bytes"] = with(102, 2), ["a byte too many"] = good.Append((byte)0).ToArray(), ["a byte too few"] = good[..^1], ["cut in a branch"] = good[..60], ["cut before a leaf"] = good[..101],
            ["only the head"] = good[..3], ["more closed branches than bytes"] = with(4, 255), ["more open branches"] = with(50, 2),
            ["a length below zero"] = tree(1, 1)[..106].Concat(BitConverter.GetBytes(-4)).Concat(tree(1, 1)[106..]).ToArray(), ["a length past the end"] = tree(1, 1)[..106].Concat(BitConverter.GetBytes(int.MaxValue)).Concat(tree(1, 1)[106..]).ToArray() };
        foreach (var (why, t) in bad)
        {
            came(proofOf(1010, t), 1000, Asked);
            ProofStart.headers(header(1010, t));
            Assert.IsTrue(ReferenceEquals(held(1), a), why);
        }
        came(proofOf(1010, good), 1000, Asked);
        ProofStart.headers(header(1010, good));
        Assert.IsTrue(!ReferenceEquals(held(1), a), "the good one");
    }

    [TestMethod]
    public void the_tree_of_a_packet_is_found_only_when_it_has_the_shape_that_a_node_sends()
    {
        byte[] none = { 3, 3, 44, 254, 0, 0 }, closed = new byte[] { 3, 3, 44, 254, 2 }.Concat(new byte[90]).Append((byte)0).ToArray();
        foreach (byte[] t in new[] { none, closed, shape(2, 1), shape(2, 1, 2, 3) })
            foreach (ulong block in new ulong[] { 7, 1010, 70000, 6400000, ulong.MaxValue })
                Assert.AreEqual(proofOf(block, t).Length - t.Length, ProofStart.treeAt(proofOf(block, t)), "a block with no transaction, one with no own transaction, one with own ones");
        foreach (byte[] t in new[] { new byte[0], none[..3], none[..4], none[..5], none.Append((byte)0).ToArray(), closed[..^1], closed[..50], shape(0, 1), shape(1, 1), shape(3, 1), shape(2, 1)[..^1], new byte[] { 1 }.Concat(none[1..]).ToArray(), new byte[] { 2 }.Concat(none[1..]).ToArray(), new byte[] { 3, 3, 44, 255, 0, 0 }, new byte[] { 3, 3, 44, 254, 0, 1, 7, 255 } })
            Assert.AreEqual(-1, ProofStart.treeAt(proofOf(1010, t)), BitConverter.ToString(t));
        ulong n = (ulong)none.Length;
        foreach (ulong length in new ulong[] { 0, n - 1, n + 1, 300, int.MaxValue, uint.MaxValue, (1UL << 32) + n, ulong.MaxValue })
            Assert.AreEqual(-1, ProofStart.treeAt(num(1010).Concat(num(length)).Concat(none).ToArray()), "the length says " + length);
    }

    [TestMethod]
    public void many_payments_of_one_block_are_looked_up_in_a_proof_of_any_size_without_the_lock()
    {
        ulong[] ids = Enumerable.Range(1, 300).Select(i => (ulong)i * 1000).ToArray();
        var first = ids.Select(i => arrive(i, 1009, 1010, 1000)).ToList(); var other = arrive(5, 1009, 1010, 1000);
        byte[] t = tree(Enumerable.Range(1, 3000).Select(i => (ulong)i * 1000).ToArray());
        PrefixInclusionTree.locked = 0;
        came(proofOf(1010, t), 1000, Asked);
        ProofStart.headers(header(1010, t));
        Assert.IsTrue(ids.Zip(first).All(x => !ReferenceEquals(held(x.First), x.Second)) && ReferenceEquals(held(5), other), "each one that the proof holds");
        Assert.AreEqual(0, PrefixInclusionTree.locked, "the home page waits for that lock");
    }

    [TestMethod]
    public void an_answer_with_more_headers_than_a_node_sends_is_not_read_to_its_end()
    {
        var a = arrive(1, 1009, 1010, 1000);
        byte[] many(int n) => Enumerable.Range(0, n).SelectMany(_ => header(5, tree(5))).Concat(header(1010, tree(1))).ToArray();
        came(proofOf(1010, tree(1)), 1000, Asked);
        ProofStart.headers(many(1000));
        Assert.IsTrue(ReferenceEquals(held(1), a), "1,000 are read");
        ProofStart.headers(many(999));
        Assert.IsTrue(!ReferenceEquals(held(1), a), "an answer has 250");
    }

    [TestMethod]
    public void a_payment_that_is_confirmed_or_replaced_in_between_is_left_alone()
    {
        byte[] b = packet(1, 1009, 1010);
        var tx = arrive(1, 1009, 1010, 1000);
        came(proofOf(1010, tree(1)), 1000, Asked);
        PendingTransactions.remove(tx.id);
        ProofStart.headers(header(1010, tree(1)));
        Assert.IsTrue(held(1) == null, "gone before the start: it does not come back");
        var other = new Transaction(b, false, true);
        PendingTransactions.addIncomingTransaction(other);
        came(proofOf(1010, tree(1)), 1000, Asked);
        ProofStart.headers(header(1010, tree(1)));
        Assert.IsTrue(ReferenceEquals(held(1), other), "another object of the same payment");
        PendingTransactions.remove(other.id);
        ProofStart.check(1001, 1250);
        start(1, 1259, 1260, 1250);
        held(1)!.applied = 1261;
        PendingTransactions.remove(other.id);
        PendingTransactions.addIncomingTransaction(other);   // a reorg adds it again
        other.applied = 1261;
        ProofStart.check(1251, 1500);
        Assert.IsTrue(ReferenceEquals(held(1), other), "the entry of a reorg is not ours");
    }

    [TestMethod]
    public void while_the_named_block_can_still_answer_nothing_moves()
    {
        start(1, 1009, 1200, 1000);
        var named = held(1);
        ProofStart.check(751, 1000);   // a late copy of the answer before: its headers cannot hold the block
        Assert.IsTrue(ReferenceEquals(held(1), named), "the headers that were asked for are not here yet");
        ProofStart.check(1001, 1250);
        ProofStart.check(1251, 1500);
        Assert.IsTrue(ReferenceEquals(held(1), named) && named!.applied == 1200, "the header is here, the proof is not");
    }

    [TestMethod]
    public void a_proof_without_the_payment_gives_one_step_back_and_only_one()
    {
        var first = start(1, 1009, 1200, 1000);
        first.applied = 1009;   // a pass of Core had it before the change
        held(1)!.applied++;     // the proof of 1200 came without it
        ProofStart.check(1251, 1500);
        Assert.IsTrue(ReferenceEquals(held(1), first) && first.applied == 1009, "the search of today goes on where it stood");
        first.applied = 1201;   // it passes the named block and goes on
        ProofStart.check(1501, 1750);
        Assert.IsTrue(ReferenceEquals(held(1), first) && first.applied == 1201, "no second step");
    }

    [TestMethod]
    public void headers_that_come_without_the_named_block_give_the_step_back()
    {
        var first = start(1, 1001, 1240, 1000);
        ProofStart.check(1001, 1003);   // the end of the chain: three headers
        Assert.IsTrue(ReferenceEquals(held(1), first));
    }

    [TestMethod]
    public void a_pass_of_Core_that_is_in_the_middle_of_a_step_loses_nothing()
    {
        var first = start(1, 1009, 1200, 1000);
        var seen = held(1)!;
        seen.applied = 1201;
        ulong read = seen.applied;      // `tx.applied++` of Core: read …
        ProofStart.check(1251, 1500);
        seen.applied = read + 1;        // … and written after our step
        Assert.IsTrue(ReferenceEquals(held(1), first) && held(1)!.applied == 0, "the late write goes to the object that nobody holds");
    }

    [TestMethod]
    public void two_threads_and_a_node_that_lies_every_payment_ends_with_the_proof_of_its_own_block()
    {
        const int n = 400;
        var truth = new Dictionary<ulong, ulong>(); var proof = new Dictionary<ulong, ulong>();
        var rnd = new Random(3); object pitCache = new(); long last = 1000; bool stop = false;
        void pass()   // processUnverifiedTransactions, with every proof at hand
        {
            lock (pitCache) foreach (var e in PendingTransactions.all())
            {
                var tx = e.transaction;
                if (tx.applied == 0) tx.applied = tx.blockHeight;
                if (tx.applied > (ulong)Interlocked.Read(ref last)) continue;
                ulong id = BitConverter.ToUInt64(tx.id);
                if (truth[id] == tx.applied) { proof.Add(id, tx.applied); PendingTransactions.remove(tx.id); } else tx.applied++;
            }
        }
        var core = new Thread(() => { while (!Volatile.Read(ref stop)) pass(); });
        for (ulong id = 0; id < n; id++) truth[id] = 1002 + (ulong)rnd.Next(240);
        core.Start();
        var said = new Dictionary<ulong, ulong>();
        for (ulong id = 0; id < n; id++)
        {
            said[id] = id % 3 == 0 ? truth[id] : 1001 + (ulong)rnd.Next(250);   // the node makes a proof and a header that fit its lie, so the wrong number runs
            arrive(id, truth[id] - 1, said[id], 1000);
        }
        for (ulong from = 1001; from < 1251; from += 50)
        {
            foreach (var g in said.Where(x => x.Value >= from && x.Value < from + 50).GroupBy(x => x.Value))
            {
                byte[] t = tree(g.Select(x => x.Key).ToArray());
                came(proofOf(g.Key, t), from - 1, Asked); ProofStart.headers(header(g.Key, t));
            }
            Interlocked.Exchange(ref last, (long)from + 49); ProofStart.check(from == 1201 ? from : 700, from + 49); Thread.Sleep(1);
        }
        for (int k = 0; k < 2000 && PendingTransactions.all().Count > 0; k++) { Interlocked.Increment(ref last); ProofStart.check(1251, 1400); Thread.Sleep(1); }
        Volatile.Write(ref stop, true); core.Join();
        Assert.AreEqual(n, proof.Count, "each one is confirmed");
        Assert.IsTrue(proof.All(p => truth[p.Key] == p.Value), "with the proof of its own block");
    }

    [TestMethod]
    public void the_switch_is_on_and_a_stored_0_acts_only_in_dev_mode()
    {
        var p = Preferences.Default;
        try
        {
            ProofStartFlags.read(); Assert.IsTrue(ProofStartFlags.On, "absent");
            p.Set(ProofStartFlags.OnKey, 0); ProofStartFlags.read(); Assert.IsTrue(ProofStartFlags.On, "a stored 0 without dev mode");
            p.Set("devMode", true); ProofStartFlags.read(); Assert.IsFalse(ProofStartFlags.On, "a stored 0 in dev mode");
            Assert.AreEqual("[FLAGS] proofstart on=0", Logging.lines.Last());
        }
        finally { p.Remove(ProofStartFlags.OnKey); p.Remove("devMode"); ProofStartFlags.read(); }
    }
}
