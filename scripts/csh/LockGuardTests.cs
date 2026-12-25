// revfix2 (packet P160) — EXECUTED: the REAL Spixi/Utils/LockGuardRules.cs. The expected values are written out per row, not computed by the
// rule's own expression. NOT executed here (MAUI-bound): the callers SpixiContentPage.syncKeyCover, App.retryAppLock / holdLockCover /
// OnResume — held by the source pin scripts/pins-revfix2/a-cs.mjs.
// DELIBERATE BREAKS (scripts/pins-revfix2/breaks.mjs k1 to k5): k1 `lockStaging ||` dropped → keys_covered_truth_table · k2 `<` → `<=` in showAgain →
// show_again_is_bounded · k3 `latchUp &&` dropped in showAgain → show_again_only_while_locked · k4 `sincePresent >= 0 &&` dropped →
// a_clock_moved_back_is_not_just_now · k5 `!lockInReach &&` dropped → lock_lost_table
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class LockGuardTests
{
    [TestMethod]
    public void keys_covered_truth_table()
    {
        var rows = new (bool shown, bool staging, bool cover, bool want)[]
        {
            (false, false, false, false), (true, false, false, true), (false, true, false, true), (false, false, true, true),
            (true, true, false, true), (true, false, true, true), (false, true, true, true), (true, true, true, true),
        };
        foreach (var r in rows) Assert.AreEqual(r.want, LockGuardRules.keysCovered(r.shown, r.staging, r.cover), r.ToString());
    }

    [TestMethod]
    public void show_again_is_bounded()
    {
        int tries = 0;
        while (tries < 1000 && LockGuardRules.showAgain(tries, true)) tries++;
        Assert.AreEqual(5, tries);
        Assert.AreEqual(5, LockGuardRules.MaxShowAgain);
        Assert.AreEqual(1000, LockGuardRules.ShowAgainMs);
    }

    [TestMethod]
    public void show_again_only_while_locked()
    {
        for (int tries = 0; tries < 8; tries++) Assert.IsFalse(LockGuardRules.showAgain(tries, false), "tries=" + tries);
    }

    [TestMethod]
    public void lock_lost_table()
    {
        Assert.IsTrue(LockGuardRules.lockLost(true, false, 5.1, 5), "locked, nothing there, the present is old");
        Assert.IsTrue(LockGuardRules.lockLost(true, false, 6.3e10, 5), "a failed show resets the stamp to the year 1");
        Assert.IsFalse(LockGuardRules.lockLost(true, false, 5, 5), "a present in flight");
        Assert.IsFalse(LockGuardRules.lockLost(true, false, 0, 5), "a present that started now");
        Assert.IsFalse(LockGuardRules.lockLost(true, true, 100, 5), "a lock is there");
        Assert.IsFalse(LockGuardRules.lockLost(false, false, 100, 5), "the app is not locked");
    }

    [TestMethod]
    public void a_clock_moved_back_is_not_just_now()
    {
        Assert.IsTrue(LockGuardRules.lockLost(true, false, -1, 5));
        Assert.IsTrue(LockGuardRules.lockLost(true, false, -7200, 5));
    }
}
