// The network pause in the background — NetPauseRules and NetPauseDriver of Spixi/Utils/NetPauseRules.cs, EXECUTED: the step
// table row by row, the thaw rule, the switch rule (default OFF; a stored 1 / 0 acts only in dev mode), the transfer rule,
// and the driver over a fake INetPauseEffects (a settable clock, holds, a socket count, effects that throw on demand; the
// calls recorded in order): no pause before WaitMs or in the foreground; the pause after WaitMs (the gates shut, then both
// managers); a call or a transfer holds it off and undoes it; the sweep only with a socket; the thaw at the return; the undo
// of both managers and both gates when one step threw; no public method throws; the gates saved once per pause; the log
// words and the whole seconds.
// NOT shown: NetPauseAndroid.cs (the Android effects), the MauiProgram hooks and the TransferManager read are not compiled
// here (the Android build compiles them; source-text pins hold their text).
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class NetPauseTests
{
    private const int N = NetPauseRules.WaitMs;

    private sealed class Fx : INetPauseEffects
    {
        public long now = 1_000_000;
        public bool call, transfer;
        public int conn, forced = 3, plain = 30, armed = -2;
        public readonly List<string> calls = new List<string>(), logs = new List<string>();
        public readonly HashSet<string> boom = new HashSet<string>(), boomOnce = new HashSet<string>();

        private void hit(string n) { if (boom.Contains(n) || boomOnce.Remove(n)) throw new InvalidOperationException(n); }
        private void act(string n) { calls.Add(n); hit(n); }
        public long nowMs() { hit("now"); return now; }
        public void arm(int ms) { hit("arm"); armed = ms; }
        public bool callActive() { hit("call"); return call; }
        public bool transferActive() { hit("transfer"); return transfer; }
        public int connected() { hit("connected"); return conn; }
        public void pauseClients() => act("pauseClients");
        public void pauseStream() => act("pauseStream");
        public void resumeClients() => act("resumeClients");
        public void resumeStream() => act("resumeStream");
        public int gate(bool f) { hit("gate"); return f ? forced : plain; }
        public void setGate(bool f, int v) { calls.Add("setGate:" + (f ? "forced" : "plain") + "=" + (v == int.MaxValue ? "max" : v.ToString())); hit("setGate"); if (f) forced = v; else plain = v; }
        public void log(string line) { hit("log"); logs.Add(line); }
        public string seq() { string s = string.Join(",", calls); calls.Clear(); return s; }
    }

    private const string PauseSeq = "setGate:forced=max,setGate:plain=max,pauseClients,pauseStream";
    private const string UndoSeq = "resumeClients,resumeStream,setGate:forced=3,setGate:plain=30";

    /** A new driver that entered the background at fx.now. */
    private static NetPauseDriver background(Fx fx, string why = "screen")
    {
        var d = new NetPauseDriver(fx);
        d.onBackground(why);
        return d;
    }

    private static void tick(NetPauseDriver d, Fx fx, long ms) { fx.now += ms; d.onTimer(); }

    [TestMethod]
    public void step_table_row_by_row()
    {
        Assert.AreEqual(NetPauseStep.None, NetPauseRules.step(false, N * 5, false, false, 3), "in front: nothing");
        Assert.AreEqual(NetPauseStep.None, NetPauseRules.step(false, N * 5, true, true, 3), "in front: nothing, also paused and held");
        Assert.AreEqual(NetPauseStep.Wait, NetPauseRules.step(true, N - 1, false, false, 0), "less than N: wait");
        Assert.AreEqual(NetPauseStep.Wait, NetPauseRules.step(true, 0, true, true, 2), "less than N: wait, before the hold");
        Assert.AreEqual(NetPauseStep.Hold, NetPauseRules.step(true, N, false, true, 0), "a hold, not paused: hold");
        Assert.AreEqual(NetPauseStep.Unpause, NetPauseRules.step(true, N, true, true, 2), "a hold while paused: unpause");
        Assert.AreEqual(NetPauseStep.Pause, NetPauseRules.step(true, N, false, false, 0), "N reached, no hold: pause");
        Assert.AreEqual(NetPauseStep.Pause, NetPauseRules.step(true, N * 9, false, false, 4), "not paused: pause, whatever the sockets");
        Assert.AreEqual(NetPauseStep.Sweep, NetPauseRules.step(true, N * 2, true, false, 1), "paused with a socket: sweep");
        Assert.AreEqual(NetPauseStep.Idle, NetPauseRules.step(true, N * 2, true, false, 0), "paused, no socket: idle");
    }

    [TestMethod]
    public void thaw_rule()
    {
        Assert.IsTrue(NetPauseRules.thaw(true, N, false), "due and not paused: thaw");
        Assert.IsFalse(NetPauseRules.thaw(true, N - 1, false), "not due");
        Assert.IsFalse(NetPauseRules.thaw(true, N * 3, true), "already paused");
        Assert.IsFalse(NetPauseRules.thaw(false, N * 3, false), "not in the background");
    }

    [TestMethod]
    public void switch_rule_default_off()
    {
        Assert.IsFalse(NetPauseRules.DefaultOn, "default OFF");
        Assert.IsFalse(NetPauseRules.effective(false, -1) || NetPauseRules.effective(true, -1), "absent → OFF (dev mode or not)");
        Assert.IsTrue(NetPauseRules.effective(true, 1), "dev mode + 1 → ON");
        Assert.IsFalse(NetPauseRules.effective(true, 0), "dev mode + 0 → OFF");
        Assert.IsFalse(NetPauseRules.effective(false, 1), "not dev mode + 1 → OFF");
        Assert.IsFalse(NetPauseRules.effective(true, 2) || NetPauseRules.effective(true, 7), "another value → the default");
        Assert.AreEqual(0, NetPauseFlags.rowAbsent(NetPauseFlags.PauseKey), "the Developer row's absent value = OFF");
        Assert.AreEqual(1, NetPauseFlags.rowAbsent(MemoryFlags.MemCollectKey), "any other row: absent = 1");
        Assert.AreEqual("[FLAGS] netpause pause=0", NetPauseFlags.flagsLine(0), "the flag line");
    }

    [TestMethod]
    public void transfer_rule()
    {
        Assert.IsFalse(NetPauseRules.transferRuns(0, 1000), "no activity");
        Assert.IsTrue(NetPauseRules.transferRuns(1000, 1000), "a packet now");
        Assert.IsTrue(NetPauseRules.transferRuns(1000, 1000 + NetPauseRules.TransferQuietSeconds - 1), "a packet 29 s ago");
        Assert.IsFalse(NetPauseRules.transferRuns(1000, 1000 + NetPauseRules.TransferQuietSeconds), "30 s quiet: no longer runs");
    }

    [TestMethod]
    public void no_pause_before_N()
    {
        var fx = new Fx();
        var d = background(fx);
        Assert.IsTrue(d.InBackground && fx.armed == N, "in the background, armed N (" + fx.armed + ")");
        tick(d, fx, 4000);
        Assert.IsTrue(!d.Paused && fx.seq() == "" && fx.armed == N - 4000, "an early timer: wait the rest (" + fx.armed + ")");
        tick(d, fx, N - 4001);
        Assert.IsTrue(!d.Paused && fx.seq() == "" && fx.armed == 1, "1 ms short: still no pause");
        d.onBackground("screen");
        Assert.AreEqual(1, fx.armed, "a second entry keeps the first stamp: the rest is armed");
    }

    [TestMethod]
    public void no_pause_in_the_foreground()
    {
        var fx = new Fx();
        var d = new NetPauseDriver(fx);
        tick(d, fx, N * 3);
        Assert.IsTrue(!d.Paused && fx.seq() == "" && fx.armed == -2, "never in the background: the timer does nothing");
        d.onBackground("screen");
        fx.now += 1000;
        d.onResume();
        Assert.IsTrue(!d.InBackground && fx.armed == -1 && fx.seq() == "", "back in front early: the timer off, nothing undone");
        tick(d, fx, N * 3);
        Assert.IsTrue(!d.Paused && fx.seq() == "", "a late timer after the return does nothing");
    }

    [TestMethod]
    public void pause_after_N_gates_then_both_managers()
    {
        var fx = new Fx();
        var d = background(fx);
        tick(d, fx, N);
        Assert.IsTrue(d.Paused, "paused");
        Assert.AreEqual(PauseSeq, fx.seq(), "the gates shut first, then the clients, then the stream");
        Assert.IsTrue(fx.forced == int.MaxValue && fx.plain == int.MaxValue, "both gates held");
        Assert.AreEqual(N, fx.armed, "armed N for the sweep");
        d.onResume();
        Assert.AreEqual(UndoSeq, fx.seq(), "the return: both managers, then both gates back");
        Assert.IsTrue(!d.Paused && !d.InBackground && fx.forced == 3 && fx.plain == 30 && fx.armed == -1, "all back, the timer off");
    }

    [TestMethod]
    public void a_call_holds_the_pause_off()
    {
        var fx = new Fx { call = true };
        var d = background(fx);
        tick(d, fx, N);
        Assert.IsTrue(!d.Paused && fx.seq() == "" && fx.armed == N, "a call: no pause, armed N");
        Assert.AreEqual("[BGPAUSE] hold why=call bg=10", fx.logs.Last(), "the hold line");
        fx.call = false;
        tick(d, fx, N);
        Assert.IsTrue(d.Paused && fx.seq() == PauseSeq, "the call ended: the pause at the next timer");
        fx = new Fx();
        fx.boom.Add("call");
        d = background(fx);
        tick(d, fx, N);
        Assert.IsTrue(!d.Paused && fx.seq() == "", "a call read that throws holds too");
    }

    [TestMethod]
    public void a_transfer_holds_the_pause_off()
    {
        var fx = new Fx { transfer = true };
        var d = background(fx);
        tick(d, fx, N);
        Assert.IsTrue(!d.Paused && fx.seq() == "", "a transfer: no pause");
        Assert.AreEqual("[BGPAUSE] hold why=transfer bg=10", fx.logs.Last(), "the hold line");
        fx = new Fx();
        fx.boom.Add("transfer");
        d = background(fx);
        tick(d, fx, N);
        Assert.IsTrue(!d.Paused && fx.seq() == "", "a transfer read that throws holds too");
    }

    [TestMethod]
    public void a_hold_while_paused_undoes()
    {
        var fx = new Fx();
        var d = background(fx);
        tick(d, fx, N);
        fx.seq();
        fx.transfer = true;
        tick(d, fx, N);
        Assert.AreEqual(UndoSeq, fx.seq(), "a transfer while paused: the undo");
        Assert.IsTrue(!d.Paused && d.InBackground && fx.forced == 3 && fx.plain == 30 && fx.armed == N, "not paused, still in the background, armed N");
        Assert.AreEqual("[BGPAUSE] resume why=transfer bg=20", fx.logs.Last(), "the resume line");
        fx.transfer = false;
        tick(d, fx, N);
        Assert.IsTrue(d.Paused && fx.seq() == PauseSeq, "the hold over: paused again");
    }

    [TestMethod]
    public void sweep_only_with_a_socket()
    {
        var fx = new Fx();
        var d = background(fx);
        tick(d, fx, N);
        fx.seq();
        tick(d, fx, N);
        Assert.IsTrue(fx.seq() == "" && fx.armed == N, "paused, no socket: nothing, armed N");
        fx.conn = 2;
        tick(d, fx, N);
        Assert.AreEqual("pauseClients,pauseStream", fx.seq(), "a socket came back: both managers paused again, the gates untouched");
        Assert.AreEqual("[BGPAUSE] sweep why=socket bg=30", fx.logs.Last(), "the sweep line");
        fx.boom.Add("connected");
        tick(d, fx, N);
        Assert.AreEqual("", fx.seq(), "a count that throws = 0: no sweep");
    }

    [TestMethod]
    public void thaw_at_the_return_pauses_then_undoes()
    {
        var fx = new Fx();
        var d = background(fx);
        fx.now += N * 6;   // the timer never ran (a frozen process)
        d.onResume();
        Assert.AreEqual(PauseSeq + "," + UndoSeq, fx.seq(), "the pause, then the undo");
        Assert.AreEqual("[BGPAUSE] thaw why=late bg=60|[BGPAUSE] pause why=thaw bg=60|[BGPAUSE] resume why=screen bg=60", string.Join("|", fx.logs), "the three lines");
        Assert.IsTrue(!d.Paused && !d.InBackground && fx.forced == 3 && fx.plain == 30 && fx.armed == -1, "all back");
        fx = new Fx();
        d = background(fx);
        fx.now += N - 1;
        d.onResume();
        Assert.IsTrue(fx.seq() == "" && fx.logs.Count == 0, "not due: no thaw, nothing to undo");
    }

    [TestMethod]
    public void return_undoes_both_when_pauseStream_threw()
    {
        var fx = new Fx();
        fx.boom.Add("pauseStream");
        var d = background(fx);
        tick(d, fx, N);
        Assert.IsTrue(d.Paused && fx.seq() == PauseSeq, "the stream pause threw: still paused (attempted)");
        fx.boom.Clear();
        d.onResume();
        Assert.AreEqual(UndoSeq, fx.seq(), "both managers and both gates back");
        Assert.IsTrue(!d.Paused && fx.forced == 3 && fx.plain == 30, "all back");
    }

    [TestMethod]
    public void return_undoes_both_when_setGate_threw_once()
    {
        var fx = new Fx();
        var d = background(fx);
        tick(d, fx, N);
        fx.seq();
        fx.boomOnce.Add("setGate");
        fx.boomOnce.Add("resumeClients");
        d.onResume();
        Assert.AreEqual(UndoSeq, fx.seq(), "every step ran, also after the throws");
        Assert.IsTrue(fx.forced == int.MaxValue && fx.plain == 30, "the plain gate back although the forced one threw");
        Assert.IsTrue(!d.Paused && !d.InBackground, "not paused");
        d.onBackground("screen");
        tick(d, fx, N);
        Assert.AreEqual(PauseSeq, fx.seq(), "the next pause runs again");
    }

    [TestMethod]
    public void no_public_method_throws_when_every_effect_throws()
    {
        var fx = new Fx();
        var d = background(fx);
        tick(d, fx, N);
        foreach (string n in new[] { "now", "arm", "call", "transfer", "connected", "pauseClients", "pauseStream", "resumeClients", "resumeStream", "gate", "setGate", "log" }) fx.boom.Add(n);
        d.onTimer(); d.onResume(); d.onBackground("screen"); d.onActivityCreate(); d.onTimer(); d.onResume();
        Assert.IsTrue(!d.Paused && !d.InBackground, "no throw out of any method; the state still moves");
        fx = new Fx();
        fx.boom.Add("now");
        d = background(fx);
        Assert.IsFalse(d.InBackground, "a clock that throws: no background entry, so no pause");
        fx = new Fx();
        fx.boom.Add("gate");
        d = background(fx);
        tick(d, fx, N);
        Assert.IsTrue(d.Paused && fx.seq() == "pauseClients,pauseStream" && fx.forced == 3, "a gate read that throws: the gates are not touched");
        d.onResume();
        Assert.AreEqual("resumeClients,resumeStream", fx.seq(), "…and not set back");
    }

    [TestMethod]
    public void gates_saved_once_per_pause()
    {
        var fx = new Fx();
        var d = background(fx);
        tick(d, fx, N);
        fx.conn = 1;
        tick(d, fx, N);
        tick(d, fx, N);
        fx.seq();
        Assert.IsTrue(fx.forced == int.MaxValue && fx.plain == int.MaxValue, "held over the sweeps");
        d.onResume();
        Assert.IsTrue(fx.forced == 3 && fx.plain == 30, "the old values back, never int.MaxValue");
        d.onBackground("screen");
        tick(d, fx, N);
        tick(d, fx, N);
        d.onResume();
        Assert.IsTrue(fx.forced == 3 && fx.plain == 30, "a second cycle: the old values back again");
    }

    [TestMethod]
    public void activity_create_stops_a_later_timer_pause()
    {
        var fx = new Fx();
        var d = background(fx, "start");
        d.onActivityCreate();
        Assert.IsFalse(d.InBackground, "in front");
        tick(d, fx, N * 2);
        Assert.IsTrue(!d.Paused && fx.seq() == "", "the timer does nothing");
    }

    [TestMethod]
    public void log_words_are_fixed_and_bg_in_whole_seconds()
    {
        var fx = new Fx();
        var d = background(fx, "start");
        tick(d, fx, 12_999);
        Assert.AreEqual("[BGPAUSE] pause why=start bg=12", fx.logs.Last(), "a push-started node: why=start, 12.999 s → 12");
        fx = new Fx();
        d = background(fx, "evil word=1");
        tick(d, fx, N);
        Assert.AreEqual("[BGPAUSE] pause why=screen bg=10", fx.logs.Last(), "an unknown why → screen");
        fx.now += 5_500;
        d.onResume();
        Assert.AreEqual("[BGPAUSE] resume why=screen bg=15", fx.logs.Last(), "the return line");
        var words = new Regex(@"^\[BGPAUSE\] (pause why=(screen|start|thaw)|resume why=(screen|call|transfer)|hold why=(call|transfer)|sweep why=socket|thaw why=late)( bg=\d+)?$");
        Assert.IsTrue(fx.logs.All(l => words.IsMatch(l)), "fixed words only: " + string.Join("|", fx.logs));
    }
}
