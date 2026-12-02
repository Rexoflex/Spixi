// memlean L5 (MemoryFlags.InvSkipBlock, P131; contract docs/contract-memlean.md § 2 row "L5") — EXECUTED: the REAL
// Spixi/Utils/InvSkipRules.cs:
//   · InvSkipRules.skipBeforeAdd: both edges (blockNum = lastAccepted / lastAccepted + 1, blockNum = netBlockNum /
//     netBlockNum + 1), a network height below the last accepted one, 0 heights, ulong.MaxValue; the network height is
//     read only for a block above the last accepted height, and then once; a grid that holds the rule equal to the branch
//     of handleInventory2 that adds and then leaves the item pending.
// NOT executed here: the switch (MemoryFlags.InvSkipBlock) and the type gate (item.type == block) are in the caller,
// NetworkProtocol.handleInventory2 (MAUI- and Core-bound); they are held by the source pin scripts/pins-memlean/c-invskip.mjs
// row c2 only (with the `if`'s place in c1 and the rest of the file byte for byte in c3).
// DELIBERATE BREAKS (#802; each ONE mutation of a full copy, `node scripts/run-csh.mjs`, the red tests in brackets):
//   t1  skipBeforeAdd `blockNum > lastAccepted` → `blockNum >= lastAccepted` [invskip_last_accepted_edge,
//       invskip_network_below_last_accepted, invskip_zero_heights, invskip_max_value,
//       invskip_network_height_read_only_above_last_accepted, invskip_equals_the_old_pending_branch];
//   t2  skipBeforeAdd `blockNum > netBlockNum()` → `blockNum >= netBlockNum()` [invskip_network_height_edge,
//       invskip_zero_heights, invskip_max_value, invskip_equals_the_old_pending_branch];
//   t3  skipBeforeAdd `lastAccepted && blockNum` → `lastAccepted & blockNum` (no short-circuit: the height is always read)
//       [invskip_network_height_read_only_above_last_accepted].
using System;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class InvSkipTests
{
    private static Func<ulong> H(ulong v) => () => v;

    /** handleInventory2's branch after the add: not processed at once (blockNum <= lastAccepted) and not requested
     *  (blockNum > netBlockNum) = the item stays pending, unrequested. */
    private static bool oldStaysPending(ulong blockNum, ulong lastAccepted, ulong netBlockNum)
    {
        if (blockNum <= lastAccepted) return false;
        return blockNum > netBlockNum;
    }

    [TestMethod]
    public void invskip_last_accepted_edge()
    {
        Assert.IsFalse(InvSkipRules.skipBeforeAdd(100, 100, H(50)), "blockNum = lastAccepted: added (the old path marks it processed)");
        Assert.IsTrue(InvSkipRules.skipBeforeAdd(101, 100, H(50)), "blockNum = lastAccepted + 1, above the network height: skipped");
        Assert.IsFalse(InvSkipRules.skipBeforeAdd(99, 100, H(50)), "below lastAccepted: added");
    }

    [TestMethod]
    public void invskip_network_height_edge()
    {
        Assert.IsFalse(InvSkipRules.skipBeforeAdd(150, 100, H(150)), "blockNum = netBlockNum: added (the old path requests it)");
        Assert.IsTrue(InvSkipRules.skipBeforeAdd(151, 100, H(150)), "blockNum = netBlockNum + 1: skipped");
        Assert.IsFalse(InvSkipRules.skipBeforeAdd(101, 100, H(150)), "lastAccepted + 1, inside the network height: added and requested");
    }

    [TestMethod]
    public void invskip_network_below_last_accepted()
    {
        Assert.IsFalse(InvSkipRules.skipBeforeAdd(95, 100, H(90)), "between the network height and lastAccepted: added (marked processed)");
        Assert.IsFalse(InvSkipRules.skipBeforeAdd(100, 100, H(90)), "= lastAccepted, network lower: added");
        Assert.IsTrue(InvSkipRules.skipBeforeAdd(101, 100, H(90)), "lastAccepted + 1, network lower: skipped");
    }

    [TestMethod]
    public void invskip_zero_heights()
    {
        Assert.IsFalse(InvSkipRules.skipBeforeAdd(0, 0, H(0)), "block 0, both heights 0: added");
        Assert.IsTrue(InvSkipRules.skipBeforeAdd(1, 0, H(0)), "block 1, both heights 0 (no peer height known): skipped");
        Assert.IsTrue(InvSkipRules.skipBeforeAdd(101, 100, H(0)), "no peer height known (0): a block above lastAccepted is skipped");
        Assert.IsFalse(InvSkipRules.skipBeforeAdd(100, 100, H(0)), "no peer height known (0): = lastAccepted is added");
        Assert.IsFalse(InvSkipRules.skipBeforeAdd(5, 0, H(5)), "lastAccepted 0, = the network height: added");
    }

    [TestMethod]
    public void invskip_max_value()
    {
        ulong M = ulong.MaxValue;
        Assert.IsFalse(InvSkipRules.skipBeforeAdd(M, M, H(0)), "blockNum = lastAccepted = max: added");
        Assert.IsFalse(InvSkipRules.skipBeforeAdd(M, 0, H(M)), "blockNum = netBlockNum = max: added");
        Assert.IsTrue(InvSkipRules.skipBeforeAdd(M, M - 1, H(M - 1)), "max above both (max - 1): skipped");
        Assert.IsFalse(InvSkipRules.skipBeforeAdd(M - 1, M, H(M)), "max - 1 below both: added");
    }

    [TestMethod]
    public void invskip_network_height_read_only_above_last_accepted()
    {
        int calls = 0;
        Func<ulong> net = () => { calls++; return 150; };
        foreach (ulong b in new ulong[] { 0, 1, 99, 100 })
        {
            calls = 0;
            InvSkipRules.skipBeforeAdd(b, 100, net);
            Assert.AreEqual(0, calls, "blockNum " + b + " <= lastAccepted 100: the network height is not read");
        }
        foreach (ulong b in new ulong[] { 101, 150, 151, ulong.MaxValue })
        {
            calls = 0;
            InvSkipRules.skipBeforeAdd(b, 100, net);
            Assert.AreEqual(1, calls, "blockNum " + b + " > lastAccepted 100: the network height is read once");
        }
    }

    [TestMethod]
    public void invskip_equals_the_old_pending_branch()
    {
        ulong[] v = { 0, 1, 2, 99, 100, 101, 149, 150, 151, ulong.MaxValue - 1, ulong.MaxValue };
        int n = 0;
        foreach (ulong b in v)
            foreach (ulong la in v)
                foreach (ulong nb in v)
                {
                    Assert.AreEqual(oldStaysPending(b, la, nb), InvSkipRules.skipBeforeAdd(b, la, H(nb)), "block " + b + " last " + la + " net " + nb);
                    n++;
                }
        Assert.AreEqual(1331, n, "the grid ran whole");
    }
}
