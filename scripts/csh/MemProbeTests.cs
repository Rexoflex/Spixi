// memtour (docs/contract-memtour.md I1 / I2) — the [P1] mem line's pure half, EXECUTED: MemProbe.tagOf (the six tags,
// ordinal and whole; every other text refused; the result is the list's own literal, never the caller's string object),
// the 5 s forced-collection gate (the first call passes, a second inside 5 s is refused, +5000 ms passes, a clock that
// goes back is refused, two threads never both pass), the I1 body (11 tokens in the fixed order, the token grammar, -1
// only for the caller's values, never a negative GC number) and emit (exactly ONE line through the stubbed Logging,
// `[P1] mem tag=`; a refused tag logs nothing; a tick never collects; a second forced collection inside 5 s is not run).
// The Android half (onIntent, the WebView count, the tick timer, up and jheapkb) is Android-bound:
// scripts/pins-memtour/a-probe.mjs pins its source.
using System;
using System.Linq;
using System.Text.RegularExpressions;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class MemProbeTests
{
    private static readonly string[] Order = { "mem", "tag", "up", "gc0", "gc1", "heapkb", "allockb", "commitkb", "fragkb", "wv", "jheapkb" };
    private static readonly Regex TokenRe = new Regex("^[a-z0-9_.=-]{1,40}$");

    /** A fresh string object with the same characters (not the interned literal). */
    private static string fresh(string s) => new string(s.ToCharArray());

    private static string[] tokens(string body) => body.Split(' ');

    private static void checkBody(string body, string tag)
    {
        string[] t = tokens(body);
        Assert.AreEqual(11, t.Length, "11 tokens: " + body);
        Assert.IsTrue(t.All(x => TokenRe.IsMatch(x)), "every token matches the [P1] grammar: " + body);
        Assert.AreEqual("mem", t[0], "the first token");
        Assert.AreEqual("tag=" + tag, t[1], "the tag token");
        for (int i = 1; i < Order.Length; i++)
        {
            Assert.IsTrue(t[i].StartsWith(Order[i] + "=", StringComparison.Ordinal), "token " + i + " is " + Order[i] + "=: " + body);
        }
        for (int i = 2; i < t.Length; i++)
        {
            string v = t[i].Substring(t[i].IndexOf('=') + 1);
            Assert.IsTrue(Regex.IsMatch(v, "^(-1|0|[1-9][0-9]*)$"), "token " + i + " is a whole number in invariant digits: " + t[i]);
        }
        foreach (int i in new[] { 3, 4, 5, 6, 7, 8 })
        {
            Assert.IsFalse(t[i].Contains("=-"), "a GC number is never negative: " + t[i]);
        }
    }

    [TestMethod]
    public void accepts_the_six_tags_as_the_list_literal()
    {
        foreach (string s in new[] { "s0", "s1", "s2", "s3", "s4", "s5" })
        {
            string input = fresh(s);
            string? got = MemProbe.tagOf(input);
            Assert.AreEqual(s, got, "accepted: " + s);
            Assert.IsFalse(ReferenceEquals(input, got), "the result is not the caller's string object: " + s);
            Assert.IsTrue(ReferenceEquals(string.IsInterned(s), got), "the result is the interned list literal: " + s);
        }
    }

    [TestMethod]
    public void refuses_every_other_text()
    {
        string[] refused = { "", "tick", "S1", "s6", "s1 ", " s1", "s01", "s1\0", "s1,gc=1", "s", "1", "s-1", "ѕ" + "1", "s١", new string('s', 100000) };
        Assert.IsTrue(MemProbe.tagOf(null) == null, "null refused");
        foreach (string s in refused)
        {
            Assert.IsTrue(MemProbe.tagOf(s) == null, "refused: '" + (s.Length > 20 ? s.Substring(0, 20) + "…(" + s.Length + ")" : s) + "'");
        }
    }

    [TestMethod]
    public void gate_first_passes_then_five_seconds()
    {
        long last = long.MinValue;
        Assert.IsTrue(MemProbe.gcGate(ref last, 1000), "the first call passes");
        Assert.AreEqual(1000L, last, "the gate keeps the time of the pass");
        Assert.IsFalse(MemProbe.gcGate(ref last, 1001), "+1 ms refused");
        Assert.IsFalse(MemProbe.gcGate(ref last, 5999), "+4999 ms refused");
        Assert.AreEqual(1000L, last, "a refusal does not move the gate");
        Assert.IsTrue(MemProbe.gcGate(ref last, 6000), "exactly +5000 ms passes");
        Assert.IsFalse(MemProbe.gcGate(ref last, 6000), "the same moment again refused");
        Assert.IsTrue(MemProbe.gcGate(ref last, 60000), "much later passes");
    }

    [TestMethod]
    public void gate_first_call_passes_at_any_clock_value()
    {
        foreach (long t in new[] { 0L, 1L, -5L, long.MaxValue })
        {
            long last = long.MinValue;
            Assert.IsTrue(MemProbe.gcGate(ref last, t), "the first call passes at " + t);
        }
    }

    [TestMethod]
    public void gate_refuses_a_clock_that_goes_back()
    {
        long last = long.MinValue;
        Assert.IsTrue(MemProbe.gcGate(ref last, 100000), "the first call passes");
        Assert.IsFalse(MemProbe.gcGate(ref last, 99999), "back by 1 ms refused");
        Assert.IsFalse(MemProbe.gcGate(ref last, 0), "back to 0 refused");
        Assert.IsFalse(MemProbe.gcGate(ref last, 90000), "back by 10 s refused");
        Assert.AreEqual(100000L, last, "a refusal does not move the gate");
    }

    [TestMethod]
    public void gate_lets_one_of_many_threads_pass()
    {
        for (int round = 0; round < 20; round++)
        {
            long last = long.MinValue;
            int passed = 0;
            using (var go = new System.Threading.ManualResetEventSlim(false))
            {
                var th = Enumerable.Range(0, 8).Select(_ => new System.Threading.Thread(() =>
                {
                    go.Wait();
                    if (MemProbe.gcGate(ref last, 7000)) System.Threading.Interlocked.Increment(ref passed);
                })).ToList();
                th.ForEach(x => x.Start());
                go.Set();
                th.ForEach(x => x.Join());
            }
            Assert.AreEqual(1, passed, "exactly one thread passes, round " + round);
        }
    }

    [TestMethod]
    public void body_has_the_eleven_tokens_in_order()
    {
        string b = MemProbe.body("s2", 123, 4, 56789, GC.GetGCMemoryInfo());
        checkBody(b, "s2");
        string[] t = tokens(b);
        Assert.AreEqual("up=123", t[2], "up as given");
        Assert.AreEqual("wv=4", t[9], "wv as given");
        Assert.AreEqual("jheapkb=56789", t[10], "jheapkb as given");
    }

    [TestMethod]
    public void body_writes_minus_one_for_a_value_not_read()
    {
        foreach (long bad in new[] { -1L, -2L, -1000L, long.MinValue })
        {
            string b = MemProbe.body("tick", bad, bad, bad, GC.GetGCMemoryInfo());
            checkBody(b, "tick");
            string[] t = tokens(b);
            Assert.AreEqual("up=-1", t[2], "up -1 for " + bad);
            Assert.AreEqual("wv=-1", t[9], "wv -1 for " + bad);
            Assert.AreEqual("jheapkb=-1", t[10], "jheapkb -1 for " + bad);
        }
        checkBody(MemProbe.body("s0", 0, 0, 0, GC.GetGCMemoryInfo()), "s0");
        checkBody(MemProbe.body("s5", long.MaxValue, long.MaxValue, long.MaxValue, GC.GetGCMemoryInfo()), "s5");
    }

    [TestMethod]
    public void body_uses_invariant_digits_under_another_culture()
    {
        var before = System.Globalization.CultureInfo.CurrentCulture;
        try
        {
            var c = (System.Globalization.CultureInfo)System.Globalization.CultureInfo.InvariantCulture.Clone();
            c.NumberFormat.NegativeSign = "~";
            c.NumberFormat.NativeDigits = new[] { "٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩" };
            System.Globalization.CultureInfo.CurrentCulture = c;
            Assert.AreEqual("~1", (-1L).ToString(), "the culture is active (its own negative sign)");
            checkBody(MemProbe.body("s1", -1, 1234567, -1, GC.GetGCMemoryInfo()), "s1");
        }
        finally
        {
            System.Globalization.CultureInfo.CurrentCulture = before;
        }
    }

    [TestMethod]
    public void emit_logs_exactly_one_line()
    {
        IXICore.Meta.Logging.lines.Clear();
        IXICore.Meta.Logging.warns.Clear();
        Assert.IsFalse(MemProbe.emit(fresh("s3"), false, 2, 10, 2048), "no collection asked");
        Assert.AreEqual(1, IXICore.Meta.Logging.lines.Count, "exactly one line");
        string line = IXICore.Meta.Logging.lines[0];
        Assert.IsTrue(line.StartsWith("[P1] mem tag=", StringComparison.Ordinal), "the line starts with [P1] mem tag=: " + line);
        Assert.IsTrue(P1Perf.isValidLine(line), "the line passes the [P1] gate");
        checkBody(line.Substring("[P1] ".Length), "s3");
        Assert.AreEqual(0, IXICore.Meta.Logging.warns.Count, "no dropped warning");
        IXICore.Meta.Logging.lines.Clear();
    }

    [TestMethod]
    public void emit_of_a_refused_tag_logs_nothing()
    {
        IXICore.Meta.Logging.lines.Clear();
        foreach (string s in new[] { "", "S1", "s6", "s1 ", "s1,gc=1", "mem", new string('s', 100000) })
        {
            Assert.IsFalse(MemProbe.emit(s, true, 1, 1, 1), "refused, no collection: " + s.Length);
        }
        Assert.AreEqual(0, IXICore.Meta.Logging.lines.Count, "no line for a refused tag");
    }

    [TestMethod]
    public void emit_tick_never_collects()
    {
        IXICore.Meta.Logging.lines.Clear();
        Assert.IsFalse(MemProbe.emit("tick", true, -1, 60, -1), "a tick never collects, even when asked");
        Assert.AreEqual(1, IXICore.Meta.Logging.lines.Count, "one tick line");
        checkBody(IXICore.Meta.Logging.lines[0].Substring("[P1] ".Length), "tick");
        IXICore.Meta.Logging.lines.Clear();
    }

    [TestMethod]
    public void emit_forced_collection_runs_once_per_five_seconds()
    {
        // The ONLY test that asks emit for a collection with a listed tag: the static gate starts unused here.
        IXICore.Meta.Logging.lines.Clear();
        int g2 = GC.CollectionCount(2);
        Assert.IsTrue(MemProbe.emit("s0", true, 3, 5, 100), "the first forced collection runs");
        Assert.IsTrue(GC.CollectionCount(2) >= g2 + 2, "two gen-2 collections ran (Collect, finalizers, Collect)");
        int g2b = GC.CollectionCount(2);
        Assert.IsFalse(MemProbe.emit("s5", true, 3, 6, 100), "a second one inside 5 s does not collect");
        Assert.AreEqual(g2b, GC.CollectionCount(2), "the gen-2 count did not move");
        Assert.AreEqual(2, IXICore.Meta.Logging.lines.Count, "both lines are logged");
        checkBody(IXICore.Meta.Logging.lines[0].Substring("[P1] ".Length), "s0");
        checkBody(IXICore.Meta.Logging.lines[1].Substring("[P1] ".Length), "s5");
        IXICore.Meta.Logging.lines.Clear();
    }
}
