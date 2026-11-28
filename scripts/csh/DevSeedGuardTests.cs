// The dev seed's one-run gate (docs/contract-fixb6.md § 3c) — EXECUTED: the REAL SDevSeedGuard of Spixi/Utils/SDevSeedGuard.cs
// (compiled because csh.csproj defines SPIXI_DEV_COEXIST), over the stubbed Logging of Stubs.cs. The work and the push are the
// test's own: SDevSeed.seed / unseed and Utils.sendUiCommand are Core- and MAUI-bound and are not compiled here.
// Shown here: requests started at the same moment (8 threads behind one barrier, 400 rounds) start exactly ONE body; a request
// during a run returns false, starts nothing, logs the one fixed line and pushes the RUNNING request's text; an accepted run
// pushes its in-progress text, then the result; after a run ends a new request runs; a body that throws frees the gate; a
// starter that throws frees the gate; seed and remove share the gate; the result goes to the push of the newest request that
// asked (a refused request replaces the target); the page-load choice `inProgress ?? status`
// gives the in-progress text during a run.
// NOT shown: that SettingsPage sends every seed verb through SDevSeedGuard.Shared and holds no other Task.Run of the seed
// (pins-fixb6/c-seed-guard reads that as text); the card's text in the real WebView (the shell renders the pushed sentence verbatim).
// DELIBERATE BREAKS (one mutation each in a full copy, then node scripts/run-csh.mjs; the red tests in the report of this item):
//   g1 tryStart `Interlocked.CompareExchange(ref current, text, null)` → `Interlocked.CompareExchange(ref current, text, text)` (the gate is never taken)
//   g2 run's `finally { Volatile.Write(ref current, null); }` → `finally { Volatile.Write(ref current, text); }` (the gate is never freed)
//   g4 tryStart's refused branch `Volatile.Write(ref target, push);` removed → a_refused_request_takes_the_result_and_the_newest_wins and a_request_during_a_run_is_refused_and_keeps_the_text red
//   g5 `inProgress => Volatile.Read(ref current)` → `=> null` → the_page_load_choice_is_the_in_progress_text_during_a_run red
//   g3 tryStart's CompareExchange → a read, then a write (`Volatile.Read(ref current); if (held == null) Volatile.Write(…)`: not atomic;
//      red by chance, not by construction — the race of 8 threads hit in round 64–142 of 400 in three runs)
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class DevSeedGuardTests
{
    private const int WaitMs = 5000;
    private const int Rounds = 400, Askers = 8;

    private static bool waitFree(SDevSeedGuard g)
    {
        return SpinWait.SpinUntil(() => g.inProgress == null, WaitMs);
    }

    private sealed class Pushes
    {
        private readonly List<string> list = new List<string>();
        public void add(string s) { lock (list) list.Add(s); }
        public string[] all() { lock (list) return list.ToArray(); }
    }

    [TestMethod]
    public void simultaneous_requests_start_one_body()
    {
        for (int round = 0; round < Rounds; round++)
        {
            var g = new SDevSeedGuard();
            int bodies = 0, accepted = 0;
            using var release = new ManualResetEventSlim(false);
            using var barrier = new Barrier(Askers);
            var pushes = new Pushes();
            Func<string> work = () => { Interlocked.Increment(ref bodies); release.Wait(WaitMs); return "done"; };
            ThreadStart ask = () => { barrier.SignalAndWait(WaitMs); if (g.tryStart(false, pushes.add, work)) Interlocked.Increment(ref accepted); };
            var threads = Enumerable.Range(0, Askers).Select(_ => new Thread(ask)).ToArray();
            foreach (var t in threads) t.Start();
            foreach (var t in threads) t.Join();
            Assert.AreEqual(1, accepted, "round " + round + ": exactly one of " + Askers + " simultaneous requests is accepted");
            release.Set();
            Assert.IsTrue(waitFree(g), "round " + round + ": the run frees the gate");
            Assert.AreEqual(1, bodies, "round " + round + ": exactly one body ran");
        }
    }

    [TestMethod]
    public void a_request_during_a_run_is_refused_and_keeps_the_text()
    {
        var g = new SDevSeedGuard();
        using var started = new ManualResetEventSlim(false);
        using var release = new ManualResetEventSlim(false);
        var first = new Pushes();
        Assert.IsTrue(g.tryStart(false, first.add, () => { started.Set(); release.Wait(WaitMs); return "Seeded heavy: done."; }), "the first request is accepted");
        Assert.IsTrue(started.Wait(WaitMs), "the first body runs");
        IXICore.Meta.Logging.lines.Clear();
        var second = new Pushes();
        bool secondRan = false;
        bool r = g.tryStart(true, second.add, () => { secondRan = true; return "Removed"; });
        Assert.IsFalse(r, "a request during the run returns false");
        Assert.AreEqual(SDevSeedGuard.SeedingText, g.inProgress, "the gate still holds the running request's text");
        Assert.AreEqual("Seeding…", string.Join("|", second.all()), "the refused page is pushed the RUNNING text, not its own");
        Assert.AreEqual(SDevSeedGuard.RefusedLine, string.Join("|", IXICore.Meta.Logging.lines), "one fixed log line");
        release.Set();
        Assert.IsTrue(waitFree(g), "the run frees the gate");
        Assert.IsFalse(secondRan, "the refused request never ran its body");
        Assert.AreEqual("Seeding…", string.Join("|", first.all()), "the first page got its in-progress text; the result went to the newest page that asked");
        Assert.AreEqual("Seeding…|Seeded heavy: done.", string.Join("|", second.all()), "the refused page: the running text at its press, then the result");
    }

    [TestMethod]
    public void a_refused_request_takes_the_result_and_the_newest_wins()
    {
        var g = new SDevSeedGuard();
        using var started = new ManualResetEventSlim(false);
        using var release = new ManualResetEventSlim(false);
        var first = new Pushes(); var second = new Pushes(); var third = new Pushes();
        Assert.IsTrue(g.tryStart(false, first.add, () => { started.Set(); release.Wait(WaitMs); return "done"; }), "accepted");
        Assert.IsTrue(started.Wait(WaitMs), "the body runs");
        Assert.IsFalse(g.tryStart(false, second.add, () => "x"), "a press during the run is refused");
        Assert.IsFalse(g.tryStart(true, third.add, () => "y"), "a second press during the run is refused");
        release.Set();
        Assert.IsTrue(waitFree(g), "freed");
        Assert.AreEqual("Seeding…", string.Join("|", first.all()), "the starter's page gets no result");
        Assert.AreEqual("Seeding…", string.Join("|", second.all()), "an older refused page gets no result");
        Assert.AreEqual("Seeding…|done", string.Join("|", third.all()), "the newest page that asked gets the result");
        var next = new Pushes();
        Assert.IsTrue(g.tryStart(false, next.add, () => "again"), "the next run is accepted");
        Assert.IsTrue(waitFree(g), "freed");
        Assert.AreEqual("Seeding…|again", string.Join("|", next.all()), "the next run's result goes to its own page, not to an old target");
        Assert.AreEqual("Seeding…|done", string.Join("|", third.all()), "an old target gets nothing from the next run");
    }

    [TestMethod]
    public void the_page_load_choice_is_the_in_progress_text_during_a_run()
    {
        var g = new SDevSeedGuard();
        const string idle = "57 seeded contacts";
        Assert.AreEqual(idle, g.inProgress ?? idle, "free: the status text");
        using var started = new ManualResetEventSlim(false);
        using var release = new ManualResetEventSlim(false);
        Assert.IsTrue(g.tryStart(true, _ => { }, () => { started.Set(); release.Wait(WaitMs); return "r"; }), "a remove is accepted");
        Assert.IsTrue(started.Wait(WaitMs), "the body runs");
        Assert.AreEqual(SDevSeedGuard.RemovingText, g.inProgress ?? idle, "during the run: the in-progress text, not the status");
        release.Set();
        Assert.IsTrue(waitFree(g), "freed");
        Assert.AreEqual(idle, g.inProgress ?? idle, "after the run: the status text again");
    }

    [TestMethod]
    public void remove_pushes_removing_then_its_result()
    {
        var g = new SDevSeedGuard();
        var p = new Pushes();
        Assert.IsTrue(g.tryStart(true, p.add, () => "Removed 57 seeded contacts."), "accepted");
        Assert.IsTrue(waitFree(g), "freed");
        Assert.AreEqual("Removing…|Removed 57 seeded contacts.", string.Join("|", p.all()), "in-progress text, then the result");
    }

    [TestMethod]
    public void seed_and_remove_share_the_gate()
    {
        var g = new SDevSeedGuard();
        using var release = new ManualResetEventSlim(false);
        Assert.IsTrue(g.tryStart(true, _ => { }, () => { release.Wait(WaitMs); return "r"; }), "a remove is accepted");
        var p = new Pushes();
        Assert.IsFalse(g.tryStart(false, p.add, () => "s"), "a seed during a remove is refused");
        Assert.AreEqual("Removing…", string.Join("|", p.all()), "the refused seed is pushed the running remove's text");
        release.Set();
        Assert.IsTrue(waitFree(g), "freed");
    }

    [TestMethod]
    public void after_the_run_a_new_request_runs()
    {
        var g = new SDevSeedGuard();
        var p = new Pushes();
        Assert.IsTrue(g.tryStart(false, p.add, () => "one"), "the first request is accepted");
        Assert.IsTrue(waitFree(g), "the first run frees the gate");
        Assert.IsTrue(g.tryStart(false, p.add, () => "two"), "a request after the run ended is accepted");
        Assert.IsTrue(waitFree(g), "the second run frees the gate");
        Assert.AreEqual("Seeding…|one|Seeding…|two", string.Join("|", p.all()), "both runs pushed their texts");
    }

    [TestMethod]
    public void a_body_that_throws_frees_the_gate()
    {
        var g = new SDevSeedGuard();
        Assert.IsTrue(g.tryStart(false, _ => { }, () => throw new InvalidOperationException("x")), "accepted");
        Assert.IsTrue(waitFree(g), "a body that throws frees the gate in its finally");
        Assert.IsTrue(g.tryStart(false, _ => { }, () => "ok"), "the next request is accepted");
        Assert.IsTrue(waitFree(g), "freed");
    }

    [TestMethod]
    public void a_starter_that_throws_frees_the_gate()
    {
        var g = new SDevSeedGuard();
        bool threw = false;
        try { g.tryStart(false, _ => { }, () => "never", _ => throw new InvalidOperationException("no thread")); }
        catch (InvalidOperationException) { threw = true; }
        Assert.IsTrue(threw, "the starter's exception reaches the caller");
        Assert.AreEqual(null, g.inProgress, "a run that never began frees the gate before tryStart returns");
        Assert.IsTrue(g.tryStart(false, _ => { }, () => "ok"), "the next request is accepted");
        Assert.IsTrue(waitFree(g), "freed");
    }

    [TestMethod]
    public void shared_is_one_gate_and_starts_free()
    {
        Assert.IsTrue(ReferenceEquals(SDevSeedGuard.Shared, SDevSeedGuard.Shared), "one instance");
        Assert.AreEqual(null, SDevSeedGuard.Shared.inProgress, "free at start");
        Assert.AreEqual("Seeding…", SDevSeedGuard.SeedingText, "the seed text");
        Assert.AreEqual("Removing…", SDevSeedGuard.RemovingText, "the remove text");
    }
}
