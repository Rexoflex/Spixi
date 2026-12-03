// memlean L1 (MemoryFlags.MemCollect, P129) — EXECUTED: the REAL Spixi/Utils/MemCollectRules.cs:
//   · MemCollectGate: one collection per background entry; the timer and the trim of one entry (only the first takes);
//     a resume before the take refuses it; pause → resume → pause (the old entry refused, the new one taken); no take
//     without a pause; `current`; several threads taking one entry at once (exactly one wins).
//   · MemCollectRules.trimMayCollect over the levels the system sends (5 10 15 20 40 60 80), switch on and off; WaitMs.
// NOT executed here (MAUI-bound): Spixi/Utils/BackgroundMemory.cs (Android only), MauiProgram's OnPause / OnResume lambdas,
// MainApplication.OnTrimMemory — the source pin scripts/pins-memlean/a-collect.mjs holds their shape.
// DELIBERATE BREAKS (#802; each ONE mutation of a full copy, `node scripts/run-csh.mjs`, the red tests in brackets):
//   g1  take `collected == entry` → `false` [one_collection_per_entry, timer_and_trim_of_one_entry_take_once,
//       concurrent_takes_of_one_entry_one_wins];
//   g2  take `!background ||` → `false ||` [resume_before_take_refuses];
//   g3  take `forEntry != entry ||` → `false ||` [newer_pause_refuses_older_entry];
//   g4  trimMayCollect `level >= TrimRules.Background` → `level >= 20` [trim_collects_at_background_and_above_only];
//   g5  `WaitMs = 3000` → `WaitMs = 300` [wait_is_three_seconds].
using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class MemCollectTests
{
    [TestMethod]
    public void one_collection_per_entry()
    {
        var g = new MemCollectGate();
        long e = g.pause();
        Assert.IsTrue(g.take(e), "the first take of the entry passes");
        Assert.IsFalse(g.take(e), "a second take of the same entry is refused");
        Assert.IsFalse(g.take(e), "and a third");
    }

    [TestMethod]
    public void timer_and_trim_of_one_entry_take_once()
    {
        var g = new MemCollectGate();
        long e = g.pause();
        Assert.IsTrue(g.take(g.current), "the trim (current entry) takes first");
        Assert.IsFalse(g.take(e), "the timer of the same entry is refused");
        var h = new MemCollectGate();
        long f = h.pause();
        Assert.IsTrue(h.take(f), "the timer takes first");
        Assert.IsFalse(h.take(h.current), "the trim of the same entry is refused");
    }

    [TestMethod]
    public void resume_before_take_refuses()
    {
        var g = new MemCollectGate();
        long e = g.pause();
        g.resume();
        Assert.IsFalse(g.take(e), "in front again: never a collection");
        Assert.IsFalse(g.take(g.current), "not for the current entry either");
    }

    [TestMethod]
    public void newer_pause_refuses_older_entry()
    {
        var g = new MemCollectGate();
        long e1 = g.pause();
        g.resume();
        long e2 = g.pause();
        Assert.IsTrue(e1 != e2, "a new entry per pause");
        Assert.IsFalse(g.take(e1), "the first entry's timer is old: refused");
        Assert.IsTrue(g.take(e2), "the second entry's take passes");
        var h = new MemCollectGate();
        long f1 = h.pause();
        long f2 = h.pause();
        Assert.IsFalse(h.take(f1), "two pauses without a resume: the older entry is refused");
        Assert.IsTrue(h.take(f2), "the newer one passes");
    }

    [TestMethod]
    public void no_take_without_pause()
    {
        var g = new MemCollectGate();
        Assert.AreEqual(0L, g.current, "no entry before the first pause");
        Assert.IsFalse(g.take(0), "never in the background: refused");
        Assert.IsFalse(g.take(g.current), "the current entry (0): refused");
        Assert.IsFalse(g.take(1), "a future entry: refused");
    }

    [TestMethod]
    public void current_counts_pauses()
    {
        var g = new MemCollectGate();
        Assert.AreEqual(1L, g.pause());
        Assert.AreEqual(1L, g.current);
        g.resume();
        Assert.AreEqual(1L, g.current, "a resume does not change the entry");
        Assert.AreEqual(2L, g.pause());
        Assert.AreEqual(3L, g.pause());
        Assert.AreEqual(3L, g.current);
    }

    [TestMethod]
    public void concurrent_takes_of_one_entry_one_wins()
    {
        for (int round = 0; round < 50; round++)
        {
            var g = new MemCollectGate();
            long e = g.pause();
            const int n = 8;
            int wins = 0;
            using var start = new Barrier(n);
            var tasks = Enumerable.Range(0, n).Select(_ => Task.Factory.StartNew(() =>
            {
                start.SignalAndWait();
                if (g.take(e)) Interlocked.Increment(ref wins);
            }, TaskCreationOptions.LongRunning)).ToArray();
            Task.WaitAll(tasks);
            Assert.AreEqual(1, wins, "round " + round + ": exactly one of " + n + " threads takes the entry");
        }
    }

    [TestMethod]
    public void trim_collects_at_background_and_above_only()
    {
        foreach (int level in new[] { 5, 10, 15, 20 })
            Assert.IsFalse(MemCollectRules.trimMayCollect(true, level), "level " + level + ": left to the wait");
        foreach (int level in new[] { 40, 60, 80 })
            Assert.IsTrue(MemCollectRules.trimMayCollect(true, level), "level " + level + ": collects");
        foreach (int level in new[] { 5, 10, 15, 20, 40, 60, 80 })
            Assert.IsFalse(MemCollectRules.trimMayCollect(false, level), "switch off, level " + level + ": never");
    }

    [TestMethod]
    public void wait_is_three_seconds()
    {
        Assert.AreEqual(3000, MemCollectRules.WaitMs);
    }
}
