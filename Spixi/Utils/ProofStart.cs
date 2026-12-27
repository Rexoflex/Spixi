/* Where the search for the proof of an own payment starts. The packet of a synced block names the block of each transaction; the search of Core starts at the
 * block in which the transaction was made and walks forward, one proof for each step. Here it starts at the named block. The number is a first guess and no
 * proof: Core confirms a payment only with the proof of the block it stands at, checked against that block's own header, as before.
 *   When it is taken: a node sends with the transactions one proof for each of their blocks, before the headers; Core cannot use it yet and drops it. We keep it
 *   until the headers are here. Only when it holds the payment and fits the header of the named block, the number is used, just before Core reads the headers.
 *   So a node that names wrong blocks costs at most some headers. Only a proof as a node makes it is kept, until the next one comes after its headers.
 *   One step back: the search has passed the named block without the payment, or Core did not take the header of that block → the payment goes on, one time, with
 *   the search that it would have had. That search is not lost while the guess runs: it stands in `first`.
 *   Threads: Core reads and moves `applied` of the object that an entry of PendingTransactions holds, under a private lock that we cannot take. So we never
 *   write a field of an object that Core can see. Two objects of one transaction exist, and we only change WHICH of them the entry holds, under the lock of
 *   the list (it guards all state of this class too and is the only one taken here). A pass of Core that still holds the other object moves only that one, or
 *   confirms the payment with a real proof and removes the entry by its id.
 *   Nothing of a guess is stored: the wallet list keeps the block 0 of a waiting payment, so a restart searches as before.
 * The switch: ProofStartFlags (SpixiFlags.cs). Tests: scripts/csh/ProofStartTests.cs; the run with the real Core: scripts/pins-syncfix/sync-run.mjs. */
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using IXICore;
using IXICore.Meta;
using IXICore.Utils;

namespace SPIXI;

internal static class ProofStart
{
    /** `first`: the object of the search from the start; `named`: the same transaction at the block that the packet named; `from`: the first header that was still asked for. */
    private sealed record Start(Transaction first, Transaction named, ulong block, ulong from)
    {
        public bool runs;   // the entry holds `named`
    }

    private static readonly Dictionary<byte[], Start> starts = new(new ByteArrayComparer());
    private static readonly Dictionary<ulong, byte[]> trees = new();   // the proofs that came before their headers
    private const int TreesMax = 4 << 20;   // bytes
    private const int HeadersMax = 1000;   // more than one answer holds (Core asks for 250)

    /** May the search start at the named block? Only inside the asked range (above the last own header), above the block in which the payment was made, and only
     *  while at least half of the time that a payment has (`window` blocks) is left: a step back costs some headers, and they must never be the last ones. */
    internal static bool take(ulong named, ulong made, ulong last, ulong asked, ulong window) =>
        named > last && named <= last + asked && named > made && last + asked - made <= window / 2;

    /** After `tx` is new in the wallet list and waits. `bytes`: as the packet brought it; `last`: the last own header; `asked`: how many headers one request asks for. */
    internal static void offer(Transaction tx, byte[] bytes, ulong last, ulong asked, ulong window)
    {
        Transaction named = new Transaction(bytes, true, true) { timeStamp = tx.timeStamp };
        if (!take(named.applied, tx.blockHeight, last, asked, window)) return;
        lock (PendingTransactions.pendingTransactions) starts[tx.id] = new Start(tx, named, named.applied, last + 1);
    }

    /** The proof of a block (`data`: the packet: the block, the length, the tree), whose header is not here yet. */
    internal static void proof(byte[] data, ulong last, ulong asked)
    {
        var (block, at) = data.GetIxiVarUInt(0);
        lock (PendingTransactions.pendingTransactions)
        {
            foreach (ulong old in trees.Keys) if (old <= last || old > last + asked) trees.Remove(old);   // its headers are here, or another account is
            if (block <= last || block > last + asked) return;
            byte[] tree = data[(at + data.GetIxiVarUInt(at).bytesRead)..];
            if (trees.Values.Sum(t => t.Length) + tree.Length <= TreesMax && tree is [3, 3, 44, ..] && node(tree, 3, 0) == tree.Length) trees[block] = tree;
        }
    }

    /** The end of the node at `at`, or -1: not what a node sends (a list of transactions, 3 levels, hashes of 44 bytes; every length inside the bytes; the empty one of an empty block is of no use here). */
    private static int node(byte[] tree, int at, int level)
    {
        if (at + 5 > tree.Length) return -1;
        if (tree[at] == 255)   // a leaf: how many ids, and for each its length and its bytes
        {
            int ids = BitConverter.ToInt32(tree, at + 1);
            for (at += 5; ids > 0; ids--)
            {
                int length = at + 4 > tree.Length ? -1 : BitConverter.ToInt32(tree, at);
                if (length < 0 || length > tree.Length - at - 4) return -1;
                at += 4 + length;
            }
            return at;
        }
        if (tree[at] != 254 || level == 3) return -1;
        at += 2 + 45 * tree[at + 1];   // the closed branches: a byte and a hash each
        if (at >= tree.Length) return -1;
        int open = tree[at++];
        for (; open > 0 && at >= 0; open--) at = node(tree, at + 1, level + 1);
        return at;
    }

    /** Before Core reads the headers of an answer (`data`: for each one its length and its bytes). Never throws: Core must get them in any case. */
    internal static void headers(byte[] data)
    {
        try
        {
            HashSet<ulong> wanted;
            lock (PendingTransactions.pendingTransactions) wanted = starts.Values.Where(s => !s.runs).Select(s => s.block).ToHashSet();
            for (int at = 0, n = 0; at < data.Length && n < HeadersMax && wanted.Count > 0; n++)
            {
                var (length, read) = data.GetIxiVarUInt(at);
                byte[] header = data[(at += read)..(at += (int)length)];
                ulong block = header.GetIxiVarUInt(header.GetIxiVarUInt(0).bytesRead).num;   // the version, the number
                byte[]? bytes;
                if (!wanted.Remove(block)) continue;
                lock (PendingTransactions.pendingTransactions) if (!trees.Remove(block, out bytes)) continue;   // each proof is read one time
                PrefixInclusionTree tree = new(44, 3);
                tree.reconstructMinimumTree(bytes);
                if (!tree.calculateTreeHash().SequenceEqual(new Block(header, true).receivedPitChecksum)) continue;
                SortedSet<byte[]> ids = new(tree.getAllTransactions(), new ByteArrayComparer());   // before the lock: a node chooses how many there are
                lock (PendingTransactions.pendingTransactions)
                {
                    foreach (Start s in starts.Values)
                    {
                        if (s.block != block || s.runs || !ids.Contains(s.first.id) || !held(s, out PendingTransaction? entry)) continue;
                        entry!.transaction = s.named;
                        s.runs = true;
                    }
                }
            }
        }
        catch (Exception e) { Logging.warn("Proof start: the headers could not be read: {0}", e.GetType().Name); }
    }

    /** After Core has read the headers of an answer. `from`: the first block of the answer; `last`: the last own header now. */
    internal static void check(ulong from, ulong last)
    {
        int back = 0, done = 0;
        lock (PendingTransactions.pendingTransactions)
        {
            foreach (var (id, s) in starts)   // a Remove inside the loop is allowed (.NET Core 3 and newer)
            {
                bool waits = held(s, out PendingTransaction? entry), here = from >= s.from;   // here: these are the headers that were asked for, or later ones
                if (waits && (s.runs ? Interlocked.Read(ref s.named.applied) == s.block && (s.block <= last || !here) : !here)) continue;
                if (s.runs && waits) { entry!.transaction = s.first; back++; } else if (s.runs) done++;
                starts.Remove(id);
            }
        }
        if (back + done > 0) Logging.info("Proof start: {0} at the named block, {1} one step back", done, back);
    }

    /** Does the payment still wait, with the object that we know? No: it is confirmed, or a reorg has added it again. */
    private static bool held(Start s, out PendingTransaction? entry) =>
        PendingTransactions.pendingTransactions.TryGetValue(s.first.id, out entry) && ReferenceEquals(entry.transaction, s.runs ? s.named : s.first);
}
