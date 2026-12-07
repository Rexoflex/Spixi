// EXECUTED: the REAL UnobservedLogRules (Spixi/Utils/UnobservedLogRules.cs) and the REAL UnobservedFlags block of
// Spixi/Utils/SpixiFlags.cs over the stubbed Preferences / Logging of Stubs.cs + StubsS16.cs.
// Shown here: OFF = per call the full text, then a flush, in that order, every call, no count line, no window. ON: no flush
// ever; the first call of a window logs the full text; a call inside the window [start, start + 10 000) is only counted and
// does not build its text; the first call after the window writes ONE count line (n = the calls counted) when n > 0, then
// its own full entry, and opens the next window; a clock value below the window start opens a new window; the count line
// holds fixed words and the number only; N threads x M calls inside one window give one full entry and, after it, one count
// line of N*M - 1. The switch: absent = ON, a stored 0 acts only in dev mode, a store that throws = ON, one [FLAGS] line of
// fixed words and 0|1.
// NOT shown: App.xaml.cs (the handler's one call, the clock Environment.TickCount64, the subscription after
// SpixiFlags.init) is MAUI-bound and not compiled here — scripts/pins-idlefix/b-cs.mjs holds its text.
// DELIBERATE BREAKS: scripts/pins-idlefix/breaks-b.mjs (the u* and f* rows), one mutation each in a copy, then
// node scripts/run-csh.mjs.
using System;
using System.Collections.Generic;
using System.Text.RegularExpressions;
using System.Threading;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class UnobservedLogTests
{
    private const string Text = "System.AggregateException: A Task's exception(s) were not observed ---> System.TimeoutException at 10.0.0.1:10234";

    /** One recorder: the delegates of a handler call, the log in order ("E:<line>" / "F"), and how often the text was built. */
    private sealed class Rec
    {
        public readonly List<string> log = new List<string>();
        public int built;
        public void call(UnobservedLogRules r, bool on, long t) => r.handle(on, t, () => { Interlocked.Increment(ref built); return Text; },
            s => { lock (log) { log.Add("E:" + s); } }, () => { lock (log) { log.Add("F"); } });
        public int full => log.FindAll(x => x == "E:" + Text).Count;
        public int flushes => log.FindAll(x => x == "F").Count;
        public List<string> counts => log.FindAll(x => x.StartsWith("E:Unobserved task exceptions: ", StringComparison.Ordinal));
    }

    [TestMethod]
    public void on_one_call_one_full_entry()
    {
        var r = new UnobservedLogRules(); var c = new Rec();
        c.call(r, true, 0);
        Assert.AreEqual("E:" + Text, string.Join("|", c.log), "one full entry, nothing else");
        Assert.AreEqual(0, c.flushes, "no flush");
        Assert.AreEqual(1, c.built, "the text built once");
    }

    [TestMethod]
    public void on_inside_one_window_one_full_entry()
    {
        foreach (int n in new[] { 2, 51 })
        {
            var r = new UnobservedLogRules(); var c = new Rec();
            for (int i = 0; i < n; i++) c.call(r, true, n == 2 ? i * 9999L : i * 199L);   // t = 0 … 9 999 (51: 0 … 9 950)
            Assert.AreEqual(1, c.full, n + " calls: one full entry");
            Assert.AreEqual(1, c.log.Count, n + " calls: nothing but the one full entry");
            Assert.AreEqual(0, c.flushes, n + " calls: no flush");
            Assert.AreEqual(0, c.counts.Count, n + " calls: no count line inside the window");
            Assert.AreEqual(1, c.built, n + " calls: a counted call does not build the text");
        }
    }

    [TestMethod]
    public void on_after_the_window_the_count_then_the_entry()
    {
        var r = new UnobservedLogRules(); var c = new Rec();
        for (int i = 0; i < 51; i++) c.call(r, true, 1000 + i * 100L);   // start 1 000, the last at 6 000
        c.call(r, true, 1000 + UnobservedLogRules.WindowMs);              // the first value outside [start, start + 10 000)
        Assert.AreEqual("E:" + Text + "|E:" + UnobservedLogRules.countLine(50) + "|E:" + Text, string.Join("|", c.log),
            "the count line ONCE with n = 50, then its own full entry");
        Assert.AreEqual(0, c.flushes, "no flush");
        c.call(r, true, 1000 + UnobservedLogRules.WindowMs + 5000);        // inside the new window
        Assert.AreEqual(3, c.log.Count, "a new window starts at the late call: a call 5 s later is counted, not logged");
        c.call(r, true, 1000 + 2 * UnobservedLogRules.WindowMs);         // the new window's end
        Assert.AreEqual("E:" + UnobservedLogRules.countLine(1) + "|E:" + Text, string.Join("|", c.log.GetRange(3, c.log.Count - 3)),
            "after the new window: its count (1), then the full entry");
        Assert.AreEqual(3, c.built, "the text built only for the three full entries");
    }

    [TestMethod]
    public void on_a_window_of_one_call_writes_no_count()
    {
        var r = new UnobservedLogRules(); var c = new Rec();
        c.call(r, true, 500);
        c.call(r, true, 500 + UnobservedLogRules.WindowMs + 1);
        Assert.AreEqual("E:" + Text + "|E:" + Text, string.Join("|", c.log), "n = 0: no count line, one full entry each");
    }

    [TestMethod]
    public void on_a_clock_below_the_start_opens_a_new_window()
    {
        var r = new UnobservedLogRules(); var c = new Rec();
        c.call(r, true, 20000); c.call(r, true, 20001); c.call(r, true, 20002);
        c.call(r, true, 19999);
        Assert.AreEqual("E:" + Text + "|E:" + UnobservedLogRules.countLine(2) + "|E:" + Text, string.Join("|", c.log),
            "a value below the start: the count of the old window (2), then a full entry");
        c.call(r, true, 19999 + 9999);
        Assert.AreEqual(3, c.log.Count, "the new window starts at the lower value");
        var r2 = new UnobservedLogRules(); var c2 = new Rec();
        c2.call(r2, true, 7000); c2.call(r2, true, 0);
        Assert.AreEqual("E:" + Text + "|E:" + Text, string.Join("|", c2.log), "below the start after a window of one call: no count line, a full entry");
    }

    [TestMethod]
    public void the_count_line()
    {
        var re = new Regex(@"^Unobserved task exceptions: \d+ more in the same window, not logged in full$");
        foreach (int n in new[] { 1, 50, 12345 })
        {
            string l = UnobservedLogRules.countLine(n);
            Assert.IsTrue(re.IsMatch(l), "fixed words and the number: '" + l + "'");
            Assert.IsTrue(l.Contains(" " + n + " "), "the number " + n);
        }
        var r = new UnobservedLogRules(); var c = new Rec();
        c.call(r, true, 0); c.call(r, true, 1); c.call(r, true, 10000);
        string line = c.counts.Count == 1 ? c.counts[0].Substring(2) : "";
        Assert.IsTrue(re.IsMatch(line), "the written count line has the fixed shape: '" + line + "'");
        foreach (string part in new[] { "AggregateException", "Timeout", "10.0.0.1", "Task's", "observed ---" })
        {
            Assert.IsFalse(line.Contains(part), "no part of the exception text in the count line: " + part);
        }
        Assert.AreEqual(10000L, UnobservedLogRules.WindowMs, "the window is 10 s");
    }

    [TestMethod]
    public void off_error_then_flush_every_call()
    {
        var r = new UnobservedLogRules(); var c = new Rec();
        foreach (long t in new long[] { 0, 1, 2, 9999, 10000, 5, 30000 }) c.call(r, false, t);
        var want = new List<string>();
        for (int i = 0; i < 7; i++) { want.Add("E:" + Text); want.Add("F"); }
        Assert.AreEqual(string.Join("|", want), string.Join("|", c.log), "OFF: per call the full text, then a flush; no count line");
        Assert.AreEqual(7, c.built, "OFF: the text is built every call");
        c.call(r, true, 1);
        Assert.AreEqual("E:" + Text, c.log[c.log.Count - 1], "OFF opened no window: the first ON call logs in full");
        Assert.AreEqual(15, c.log.Count, "…and nothing else");
    }

    [TestMethod]
    public void threads_one_window_one_entry_then_one_count()
    {
        const int N = 8, M = 500;
        var r = new UnobservedLogRules(); var c = new Rec();
        var go = new Barrier(N);
        var ts = new Thread[N];
        for (int i = 0; i < N; i++)
        {
            ts[i] = new Thread(() => { go.SignalAndWait(); for (int k = 0; k < M; k++) c.call(r, true, 100 + k); });
            ts[i].Start();
        }
        foreach (var t in ts) t.Join();
        Assert.AreEqual(1, c.log.Count, "N x M calls inside one window: exactly one full entry");
        Assert.AreEqual(1, c.full, "…the full entry");
        Assert.AreEqual(1, c.built, "…and the text built once");
        c.call(r, true, 100 + UnobservedLogRules.WindowMs);
        Assert.AreEqual("E:" + UnobservedLogRules.countLine(N * M - 1) + "|E:" + Text, string.Join("|", c.log.GetRange(1, c.log.Count - 1)),
            "after the window: ONE count line of N*M - 1, then the full entry");
        Assert.AreEqual(0, c.flushes, "no flush");
    }

    [TestMethod]
    public void shared_is_one_instance()
    {
        Assert.IsTrue(UnobservedLogRules.Shared != null && ReferenceEquals(UnobservedLogRules.Shared, UnobservedLogRules.Shared), "one shared instance");
    }

    /* ===================== the switch: UnobservedFlags (SpixiFlags.cs) ===================== */

    private static Preferences P => Preferences.Default;
    private static List<string> Lines => IXICore.Meta.Logging.lines;

    /** read() over its own store; the store and the switch are put back (an empty store reads ON). */
    private static bool readWith(bool? dev, int? stored)
    {
        var before = new Dictionary<string, string>(P.d);
        try
        {
            P.d.Clear();
            if (dev != null) P.Set("devMode", dev.Value);
            if (stored != null) P.Set(UnobservedFlags.RateLimitKey, stored.Value);
            lock (Lines) { Lines.Clear(); }
            UnobservedFlags.read();
            Assert.AreEqual(UnobservedFlags.flagsLine(UnobservedFlags.RateLimit), string.Join("|", Lines), "read() logs its ONE [FLAGS] line");
            return UnobservedFlags.RateLimit;
        }
        finally
        {
            P.d.Clear(); UnobservedFlags.read(); foreach (var kv in before) P.d[kv.Key] = kv.Value;
            lock (Lines) { Lines.Clear(); }
        }
    }

    [TestMethod]
    public void flags_key_and_default()
    {
        Assert.AreEqual("flagUnobservedRateLimit", UnobservedFlags.RateLimitKey);
        foreach (bool? dev in new bool?[] { null, false, true }) Assert.IsTrue(readWith(dev, null), "absent (dev " + dev + ") → ON");
        foreach (int v in new[] { 1, 2, -1 }) Assert.IsTrue(readWith(true, v), "stored " + v + " in dev mode → ON: only a 0 turns it off");
    }

    [TestMethod]
    public void flags_stored_zero_acts_only_in_dev_mode()
    {
        Assert.IsTrue(readWith(false, 0), "a stored 0 with dev mode off → ON");
        Assert.IsTrue(readWith(null, 0), "a stored 0 with dev mode absent → ON");
        Assert.IsFalse(readWith(true, 0), "a stored 0 with dev mode on → OFF");
    }

    /** The stub throws by a null dictionary, so the first read (devMode) throws. */
    [TestMethod]
    public void flags_a_throwing_store_is_on()
    {
        Preferences was = Preferences.Default;
        var before = new Dictionary<string, string>(P.d);
        try
        {
            P.d.Clear(); P.Set("devMode", true); P.Set(UnobservedFlags.RateLimitKey, 0);
            UnobservedFlags.read();
            Assert.IsFalse(UnobservedFlags.RateLimit, "set up: OFF");
            Preferences.Default = new Preferences { d = null! };
            lock (Lines) { Lines.Clear(); }
            UnobservedFlags.read();
            Assert.IsTrue(UnobservedFlags.RateLimit, "a store that throws → ON");
            Assert.AreEqual("[FLAGS] idlefix unobservedlimit=1", string.Join("|", Lines), "…and its [FLAGS] line says 1");
        }
        finally
        {
            Preferences.Default = was;
            P.d.Clear(); UnobservedFlags.read(); foreach (var kv in before) P.d[kv.Key] = kv.Value;
            lock (Lines) { Lines.Clear(); }
        }
    }

    [TestMethod]
    public void flags_line()
    {
        Assert.AreEqual("[FLAGS] idlefix unobservedlimit=1", UnobservedFlags.flagsLine(true));
        Assert.AreEqual("[FLAGS] idlefix unobservedlimit=0", UnobservedFlags.flagsLine(false));
    }
}
