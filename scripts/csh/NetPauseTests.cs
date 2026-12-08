// The network pause in the background — NetPauseRules and NetPauseDriver of Spixi/Utils/NetPauseRules.cs, EXECUTED: the step
// table row by row, the thaw rule, the switch rule (default OFF; a stored 1 / 0 acts only in dev mode), the transfer rule,
// and the driver over a fake INetPauseEffects (a settable clock, holds, a socket count, effects that throw on demand; the
// calls recorded in order): no pause before WaitMs or in the foreground; the pause after WaitMs (the gates shut, then both
// managers); a call or a transfer holds it off and undoes it; the sweep only with a socket; the thaw at the return only when
// the timer is late (WaitMs + ThawSlackMs after its last run or the entry) and no call or transfer holds it off; an activity
// create cancels only a push-started entry younger than WaitMs (both sides of the boundary: WaitMs - 1 cancelled; WaitMs and
// 30 s kept, they thaw at the return; the age counted from the entry, also after a hold run; a paused entry is kept, also
// with a clock read that throws); a second entry gets a new stamp; the undo of both managers
// and both gates when one step threw (a gate restore that threw keeps the gates held and retries; int.MaxValue is never
// saved as an old value); no public method throws; the gates saved once per pause; the log words and the whole seconds.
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
        public int conn, forced = 3, plain = 30, armed = -2, reads;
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
        public int gate(bool f) { reads++; hit("gate"); return f ? forced : plain; }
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

    private const int Late = N + NetPauseRules.ThawSlackMs;

    [TestMethod]
    public void thaw_rule()
    {
        Assert.AreEqual(2_000, NetPauseRules.ThawSlackMs, "the slack");
        Assert.IsTrue(NetPauseRules.thaw(true, Late, false, Late, false), "due, the timer late, no hold: thaw");
        Assert.IsTrue(NetPauseRules.thaw(true, N * 6, false, N * 5, false), "due, the last run long ago: thaw");
        Assert.IsFalse(NetPauseRules.thaw(true, N - 1, false, Late, false), "not due");
        Assert.IsFalse(NetPauseRules.thaw(true, N * 3, true, N * 3, false), "already paused");
        Assert.IsFalse(NetPauseRules.thaw(false, N * 3, false, N * 3, false), "not in the background");
        Assert.IsFalse(NetPauseRules.thaw(true, N * 3, false, N * 3, true), "a call or a transfer holds it off");
        Assert.IsFalse(NetPauseRules.thaw(true, N * 3, false, Late - 1, false), "the timer ran on time (1 ms short of late)");
        Assert.IsFalse(NetPauseRules.thaw(true, 10_500, false, 10_500, false), "10.5 s, the timer not run yet: not late");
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
    public void a_second_background_entry_starts_a_new_stamp()
    {
        var fx = new Fx();
        var d = background(fx);
        tick(d, fx, N);
        d.onResume();
        Assert.IsTrue(!d.Paused && fx.seq() == PauseSeq + "," + UndoSeq, "a full cycle: entry, pause, return");
        fx.logs.Clear();
        fx.now += N * 3;   // time in front
        d.onBackground("screen");
        Assert.AreEqual(N, fx.armed, "the second entry is stamped now: armed the whole WaitMs");
        fx.now += 1000;
        d.onResume();
        Assert.IsTrue(fx.seq() == "" && fx.logs.Count == 0, "a return 1 s later: no pause call, no thaw line (" + string.Join("|", fx.logs) + ")");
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

    /** A hold read true at the timer, then the process slept 60 s with the hold still on: the return does nothing. */
    private static void return_during_a_hold(Fx fx, string what)
    {
        var d = background(fx);
        tick(d, fx, N);
        Assert.IsTrue(!d.Paused && fx.seq() == "", what + ": held at N");
        fx.logs.Clear();
        fx.now += N * 6;
        d.onResume();
        Assert.AreEqual("", fx.seq(), what + ": no pause call and no undo effect at the return");
        Assert.AreEqual(0, fx.logs.Count, what + ": no thaw line (" + string.Join("|", fx.logs) + ")");
        Assert.IsTrue(!d.Paused && !d.InBackground && fx.forced == 3 && fx.plain == 30 && fx.armed == -1, what + ": all as before, the timer off");
    }

    [TestMethod]
    public void return_during_a_call_no_thaw() => return_during_a_hold(new Fx { call = true }, "a call");

    [TestMethod]
    public void return_during_a_transfer_no_thaw() => return_during_a_hold(new Fx { transfer = true }, "a transfer");

    [TestMethod]
    public void return_after_an_unpause_during_the_hold_no_thaw()
    {
        var fx = new Fx();
        var d = background(fx);
        tick(d, fx, N);
        fx.transfer = true;
        tick(d, fx, N);
        Assert.IsTrue(!d.Paused && fx.seq() == PauseSeq + "," + UndoSeq, "paused, then undone by the transfer");
        fx.logs.Clear();
        fx.now += N * 6;
        d.onResume();
        Assert.IsTrue(fx.seq() == "" && fx.logs.Count == 0, "the transfer still runs: no pause call, no thaw line, no undo");
        Assert.IsTrue(!d.Paused && !d.InBackground && fx.forced == 3 && fx.plain == 30, "all as before");
    }

    [TestMethod]
    public void return_10_5_s_after_the_entry_before_the_timer_no_thaw()
    {
        var fx = new Fx();
        var d = background(fx);
        fx.now += 10_500;   // due, but the timer (armed N) has not run yet: not late
        d.onResume();
        Assert.IsTrue(fx.seq() == "" && fx.logs.Count == 0, "no thaw, nothing to undo (" + string.Join("|", fx.logs) + ")");
        Assert.IsTrue(!d.Paused && !d.InBackground && fx.armed == -1, "in front, the timer off");
    }

    [TestMethod]
    public void return_long_after_the_last_hold_run_thaws()
    {
        var fx = new Fx { call = true };
        var d = background(fx);
        tick(d, fx, N);
        fx.call = false;
        fx.now += 5_000;   // the timer ran on time 5 s ago (Hold): it is not late
        d.onResume();
        Assert.IsTrue(fx.seq() == "" && !fx.logs.Any(l => l.Contains("thaw")), "a timer on time: no thaw");
        fx = new Fx { call = true };
        d = background(fx);
        tick(d, fx, N);
        fx.call = false;
        fx.logs.Clear();
        fx.now += N * 6;   // the hold ended, then the process slept: no timer run for 60 s
        d.onResume();
        Assert.AreEqual(PauseSeq + "," + UndoSeq, fx.seq(), "the thaw: the pause, then the undo");
        Assert.AreEqual("[BGPAUSE] thaw why=late bg=70|[BGPAUSE] pause why=thaw bg=70|[BGPAUSE] resume why=screen bg=70", string.Join("|", fx.logs), "the three lines");
        Assert.IsTrue(!d.Paused && !d.InBackground && fx.forced == 3 && fx.plain == 30 && fx.armed == -1, "all back");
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
        fx.now += 1000;
        d.onResume();
        Assert.AreEqual("resumeClients,resumeStream,setGate:forced=3,setGate:plain=30", fx.seq(), "the gate stays held: the next return tries again");
        Assert.IsTrue(fx.forced == 3 && fx.plain == 30, "both gates back at the next return");
        d.onBackground("screen");
        tick(d, fx, N);
        Assert.AreEqual(PauseSeq, fx.seq(), "the next pause runs again");
        d.onResume();
        Assert.IsTrue(fx.forced == 3 && fx.plain == 30, "after the next clean cycle: the old values, never int.MaxValue");
    }

    [TestMethod]
    public void a_restore_that_threw_keeps_the_saved_values()
    {
        var fx = new Fx();
        var d = background(fx);
        tick(d, fx, N);
        fx.boomOnce.Add("setGate");
        d.onResume();
        Assert.IsTrue(fx.forced == int.MaxValue && fx.plain == 30, "the forced restore threw");
        int reads = fx.reads;
        d.onBackground("screen");
        tick(d, fx, N);
        Assert.AreEqual(reads, fx.reads, "the next pause does not read (and save) the held gate");
        d.onResume();
        Assert.IsTrue(fx.forced == 3 && fx.plain == 30, "the next clean cycle: the old values back");
    }

    [TestMethod]
    public void a_gate_read_of_max_is_never_saved()
    {
        var fx = new Fx { forced = int.MaxValue };
        var d = background(fx);
        tick(d, fx, N);
        d.onResume();
        Assert.IsTrue(fx.forced == 3 && fx.plain == 30, "a read of int.MaxValue keeps the earlier value (before any save: CoreConfig's default 3)");
        fx.plain = int.MaxValue;
        d.onBackground("screen");
        tick(d, fx, N);
        d.onResume();
        Assert.IsTrue(fx.forced == 3 && fx.plain == 30, "the earlier saved value 30 kept");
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
    public void activity_create_keeps_an_overdue_start_entry_for_the_thaw()
    {
        var fx = new Fx();
        var d = background(fx, "start");
        fx.now += 3_600_000;   // the process suspended before the timer ran; opened an hour later from the notification
        d.onActivityCreate();
        Assert.IsTrue(d.InBackground && !d.Paused && fx.seq() == "", "an overdue push-started entry stays, nothing run yet");
        d.onResume();
        Assert.AreEqual(PauseSeq + "," + UndoSeq, fx.seq(), "the thaw: the pause, then the undo");
        Assert.AreEqual("[BGPAUSE] thaw why=late bg=3600|[BGPAUSE] pause why=thaw bg=3600|[BGPAUSE] resume why=screen bg=3600", string.Join("|", fx.logs), "the three lines");
        Assert.IsTrue(!d.Paused && !d.InBackground && fx.forced == 3 && fx.plain == 30 && fx.armed == -1, "all back");
    }

    /** The age boundary of onActivityCreate, from below: 1 ms before WaitMs (the timer not run yet) a start entry is cancelled. */
    [TestMethod]
    public void activity_create_1_ms_before_N_cancels_a_start_entry()
    {
        var fx = new Fx();
        var d = background(fx, "start");
        fx.now += N - 1;
        d.onActivityCreate();
        Assert.IsFalse(d.InBackground, "1 ms short of WaitMs: the start entry is cancelled");
        tick(d, fx, N * 6);   // the armed timer runs late
        Assert.IsTrue(!d.Paused && fx.seq() == "" && fx.logs.Count == 0, "a late timer run does nothing: no pause call, no line");
        d.onResume();
        Assert.IsTrue(fx.seq() == "" && fx.logs.Count == 0, "onResume: no thaw, nothing to undo (" + string.Join("|", fx.logs) + ")");
        Assert.IsTrue(!d.Paused && !d.InBackground && fx.forced == 3 && fx.plain == 30 && fx.armed == -1, "in front, the gates untouched, the timer off");
    }

    /** A start entry kept by onActivityCreate, then onResume late (no timer run since the entry): the thaw. */
    private static void kept_start_entry_thaws(long createAt, long resumeAt, string bgSeconds)
    {
        var fx = new Fx();
        var d = background(fx, "start");
        fx.now += createAt;   // the timer (armed N) has not run: the process was suspended
        d.onActivityCreate();
        Assert.IsTrue(d.InBackground && !d.Paused && fx.seq() == "" && fx.logs.Count == 0, createAt + " ms: the start entry stays, nothing run yet");
        fx.now += resumeAt - createAt;
        d.onResume();
        Assert.AreEqual(PauseSeq + "," + UndoSeq, fx.seq(), "the thaw: the pause, then the undo");
        Assert.AreEqual("[BGPAUSE] thaw why=late bg=" + bgSeconds + "|[BGPAUSE] pause why=thaw bg=" + bgSeconds + "|[BGPAUSE] resume why=screen bg=" + bgSeconds, string.Join("|", fx.logs), "the three lines");
        Assert.IsTrue(!d.Paused && !d.InBackground && fx.forced == 3 && fx.plain == 30 && fx.armed == -1, "all back, the timer off");
    }

    /** The age boundary of onActivityCreate, from above: at exactly WaitMs the start entry is kept; onResume at WaitMs + ThawSlackMs thaws. */
    [TestMethod]
    public void activity_create_at_N_keeps_a_start_entry_for_the_thaw() => kept_start_entry_thaws(N, Late, "12");

    /** A mid cutoff: at 30 s the start entry is kept; onResume at once thaws. */
    [TestMethod]
    public void activity_create_at_30_s_keeps_a_start_entry_for_the_thaw() => kept_start_entry_thaws(30_000, 30_000, "30");

    [TestMethod]
    public void activity_create_after_a_screen_entry_keeps_the_timer()
    {
        var fx = new Fx();
        var d = background(fx);
        d.onActivityCreate();   // a third-party activity, or one destroyed before its resume: OnResume may not follow
        Assert.IsTrue(d.InBackground, "a screen entry stays until onResume");
        tick(d, fx, N);
        Assert.IsTrue(d.Paused && fx.seq() == PauseSeq, "the timer still pauses at N");
    }

    /** A paused start entry is at least WaitMs old (the timer pauses at bg >= WaitMs), so the AGE term of onActivityCreate keeps
     *  it here; the `!paused` term acts only when the clock read throws (ago = 0): see the test with the clock that throws below. */
    [TestMethod]
    public void activity_create_while_paused_stays_paused_until_onResume()
    {
        var fx = new Fx();
        var d = background(fx, "start");
        tick(d, fx, N);
        Assert.IsTrue(d.Paused && fx.seq() == PauseSeq, "a push-started node paused at N");
        d.onActivityCreate();
        Assert.IsTrue(d.Paused && d.InBackground && fx.seq() == "", "an activity create does not undo and does not leave the background");
        d.onResume();
        Assert.AreEqual(UndoSeq, fx.seq(), "onResume undoes");
        Assert.IsTrue(!d.Paused && !d.InBackground && fx.forced == 3 && fx.plain == 30, "all back");
    }

    /** The age is counted from the ENTRY, not from the last timer run: a Hold at N stamps the last run, an activity create 1 s
     *  later sees an entry N + 1 s old and keeps it; the next run after the hold pauses. */
    [TestMethod]
    public void activity_create_after_a_hold_run_keeps_the_start_entry()
    {
        var fx = new Fx { call = true };
        var d = background(fx, "start");
        tick(d, fx, N);
        Assert.IsTrue(!d.Paused && fx.seq() == "", "a call holds the pause at N");
        fx.now += 1_000;
        d.onActivityCreate();
        Assert.IsTrue(d.InBackground, "the entry is N + 1 s old: kept");
        fx.call = false;
        tick(d, fx, N);
        Assert.IsTrue(d.Paused && fx.seq() == PauseSeq, "the next run after the hold pauses");
    }

    /** The `!paused` term: with a clock read that throws at the create (ago = 0), a paused start entry stays in the background. */
    [TestMethod]
    public void activity_create_with_a_clock_that_throws_keeps_a_paused_start_entry()
    {
        var fx = new Fx();
        var d = background(fx, "start");
        tick(d, fx, N);
        Assert.IsTrue(d.Paused && fx.seq() == PauseSeq, "paused at N");
        fx.boomOnce.Add("now");
        d.onActivityCreate();
        Assert.IsTrue(d.Paused && d.InBackground && fx.seq() == "", "still paused and in the background");
        d.onResume();
        Assert.AreEqual(UndoSeq, fx.seq(), "onResume undoes");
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
