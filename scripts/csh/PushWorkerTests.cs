// PushWorker of Spixi/Utils/PushWorker.cs, EXECUTED: the one thread of the Android calls into the push SDK. The Android caller: scripts/pins-pushfreeze/push-run.mjs.
// DELIBERATE BREAKS: scripts/pins-pushfreeze/breaks.mjs.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Threading;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class PushWorkerTests
{
    private readonly List<string> did = new(), said = new();
    private readonly ManualResetEventSlim gate = new(false);
    private long clock;

    private void add(List<string> to, string s) { lock (to) to.Add(s); }
    private string all(List<string> of) { lock (of) return string.Join(",", of); }
    private PushWorker make(int lateMs = 60000) => new(s => add(said, s), lateMs, () => Interlocked.Read(ref clock));
    private static void until(Func<bool> f, string what) { var w = Stopwatch.StartNew(); while (!f()) { Assert.IsTrue(w.ElapsedMilliseconds < 5000, what); Thread.Sleep(2); } }
    /** A first call that does not come back until the gate opens, and is running when this returns. */
    private void hang(PushWorker w) { w.toWorker("hang", () => { add(did, "hang"); gate.Wait(); }); until(() => all(did) == "hang", "the first call runs"); }

    [TestMethod]
    public void a_caller_never_waits_and_the_calls_run_in_their_order_on_one_thread()
    {
        var w = make();
        hang(w);
        var threads = new HashSet<int>();
        var time = Stopwatch.StartNew();
        for (int i = 0; i < 50; i++) { int n = i; Assert.IsTrue(w.toWorker("c" + n, () => { threads.Add(Environment.CurrentManagedThreadId); add(did, "" + n); }), "left with the worker"); }
        Assert.IsTrue(time.ElapsedMilliseconds < 1000, "50 calls behind one that hangs: " + time.ElapsedMilliseconds + " ms");
        Assert.AreEqual("hang", all(did), "one at a time");
        gate.Set();
        until(() => { lock (did) return did.Count == 51; }, "all run");
        Assert.AreEqual("hang," + string.Join(",", Enumerable.Range(0, 50)), all(did), "in the order in which they were asked");
        Assert.IsTrue(threads.Count == 1 && !threads.Contains(Environment.CurrentManagedThreadId), "one thread, not the caller's");
    }

    [TestMethod]
    public void on_the_worker_a_call_goes_on_with_its_own_body()
    {
        var w = make();
        void outer() { if (w.toWorker("outer", outer)) return; add(did, "in"); inner(); add(did, "out"); }
        void inner() { if (w.toWorker("inner", inner)) return; add(did, "inner"); }
        outer();
        until(() => all(did).EndsWith("out"), "it ran");
        Assert.AreEqual("in,inner,out", all(did), "a call inside a call keeps its place");
    }

    [TestMethod]
    public void a_call_that_throws_ends_nothing_and_names_only_the_type()
    {
        var w = make();
        w.toWorker("bad", () => throw new InvalidOperationException("a secret text"));
        w.toWorker("next", () => add(did, "next"));
        until(() => all(did) == "next", "the next one runs");
        Assert.AreEqual("push: \"bad\" failed: InvalidOperationException", all(said));
        var deaf = new PushWorker(_ => throw new Exception("the log is closed"), 60000);
        deaf.toWorker("bad", () => throw new Exception());
        deaf.toWorker("next", () => add(did, "after"));
        until(() => all(did) == "next,after", "a log that throws ends nothing");
    }

    [TestMethod]
    public void of_the_sweeps_that_wait_one_is_enough()
    {
        var w = make();
        hang(w);
        for (int i = 0; i < 20; i++) { Interlocked.Add(ref clock, 1000); w.toWorker("clear", () => add(did, "clear"), 5000); }
        w.toWorker("tag", () => add(did, "tag"));
        gate.Set();
        until(() => all(did).Contains("tag"), "all run");
        Assert.AreEqual("hang,clear,tag", all(did), "20 seconds of ticks are one sweep, and the last tick keeps it fresh");
        w.toWorker("clear", () => add(did, "again"), 5000);
        until(() => all(did).EndsWith("again"), "a later sweep is a new one");
    }

    [TestMethod]
    public void a_sweep_that_nobody_asked_for_lately_is_dropped()
    {
        var w = make();
        hang(w);
        w.toWorker("clear", () => add(did, "clear"), 5000);
        w.toWorker("tag", () => add(did, "tag"));
        Interlocked.Add(ref clock, 5001);
        gate.Set();
        until(() => all(did).Contains("tag"), "the rest runs");
        Assert.AreEqual("hang,tag", all(did), "the user left the app; a notification that came since stays; a call without `fresh` is never dropped");
    }

    [TestMethod]
    public void two_calls_with_one_name_both_run_when_they_are_no_sweep()
    {
        var w = make();
        hang(w);
        w.toWorker("tag", () => add(did, "one"));
        w.toWorker("tag", () => add(did, "two"));
        gate.Set();
        until(() => all(did).Contains("two"), "both run");
        Assert.AreEqual("hang,one,two", all(did));
    }

    [TestMethod]
    public void the_log_says_one_time_that_push_waits_and_when_it_goes_on()
    {
        var w = make(60);
        hang(w);
        until(() => all(said) != "", "the late line");
        Assert.AreEqual("push waits: \"hang\" has not come back after 60 ms; the app goes on without it", all(said));
        Interlocked.Add(ref clock, 83000);
        gate.Set();
        until(() => all(said).Contains("goes on:"), "the end line");
        Assert.IsTrue(all(said).EndsWith("push goes on: \"hang\" came back after 83000 ms"), all(said));
        gate.Reset();
        w.toWorker("second", () => { add(did, "second"); gate.Wait(400); });
        w.toWorker("end", () => add(did, "end"));
        until(() => all(did).EndsWith("end"), "the second long call ended");
        Assert.AreEqual(2, said.Count, "one time in a process: " + all(said));
    }

    [TestMethod]
    public void a_quick_call_says_nothing()
    {
        var w = make(5000);
        w.toWorker("quick", () => add(did, "quick"));
        w.toWorker("end", () => add(did, "end"));
        until(() => all(did) == "quick,end", "they ran");
        Assert.AreEqual("", all(said));
    }
}
