// The switch QuoteBox2Flags (absent = ON, a stored 0 acts only in developer mode, its own key, a store that throws = ON, one line in
// the log at the first read), and the match of a reply to the row that it quotes: the real ReplyQuote.tryMatch and Index over a chat
// of 1000 rows, with the window of an opened chat and the deeper read of it.
// Not here: SingleChatPage, which needs MAUI: the index below is built in the way of buildReplyIndex.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using IXICore.Streaming;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class QuoteBox2Tests
{
    private static Preferences P => Preferences.Default;
    private static List<string> Lines => IXICore.Meta.Logging.lines;

    private static void freshProcess()
    {
        typeof(QuoteBox2Flags).GetField("state", BindingFlags.NonPublic | BindingFlags.Static)!.SetValue(null, -1);
        Lines.Clear();
    }

    /** One body over its own preference dictionary; the dictionary found is put back. */
    private static void store(Action body)
    {
        var before = new Dictionary<string, string>(P.d);
        try { P.d.Clear(); freshProcess(); body(); }
        finally { P.d.Clear(); foreach (var kv in before) P.d[kv.Key] = kv.Value; freshProcess(); }
    }

    private static int readWith(bool? dev, int? sweep)
    {
        P.d.Clear();
        if (dev != null) P.Set("devMode", dev.Value);
        if (sweep != null) P.Set(QuoteBox2Flags.SweepOnForgetKey, sweep.Value);
        Lines.Clear();
        int b = QuoteBox2Flags.read();
        Assert.AreEqual(0, Lines.Count, "read() logs nothing");
        return b;
    }

    /* ===================== the switch (§ 3a) ===================== */

    [TestMethod]
    public void flags_key()
    {
        Assert.AreEqual("flagSweepOnForget", QuoteBox2Flags.SweepOnForgetKey);
    }

    [TestMethod]
    public void flags_absent_is_on()
    {
        store(() =>
        {
            foreach (bool? dev in new bool?[] { null, false, true })
            {
                Assert.AreEqual(1, readWith(dev, null), "no key (dev " + dev + ") → ON");
            }
            foreach (int v in new[] { 1, 2, -1, int.MaxValue, int.MinValue })
            {
                Assert.AreEqual(1, readWith(true, v), "stored " + v + " in dev mode → ON: only a 0 turns it off");
            }
        });
    }

    [TestMethod]
    public void flags_stored_zero_acts_only_in_dev_mode()
    {
        store(() =>
        {
            Assert.AreEqual(0, readWith(true, 0), "dev on + 0 → OFF");
            Assert.AreEqual(1, readWith(false, 0), "dev off + 0 → ON");
            Assert.AreEqual(1, readWith(null, 0), "dev absent + 0 → ON");
        });
    }

    [TestMethod]
    public void flags_own_switch()
    {
        store(() =>
        {
            P.d.Clear();
            P.Set("devMode", true);
            P.Set(SmallFixFlags.DeclineClearsKey, 0);
            P.Set(SmallFixFlags.OpusManagedOnlyKey, 0);
            P.Set("flagLockSecondClock", 0);
            Assert.AreEqual(1, QuoteBox2Flags.read(), "another switch's stored 0 leaves it ON");
            P.d.Clear();
            P.Set("devMode", true);
            P.Set(QuoteBox2Flags.SweepOnForgetKey, 0);
            Assert.AreEqual(0, QuoteBox2Flags.read(), "its own 0 turns it off");
            Assert.AreEqual(3, SmallFixFlags.read(), "…and changes no fixb5 switch");
        });
    }

    /** The stub throws by a null dictionary, so the FIRST read (devMode) throws. */
    [TestMethod]
    public void flags_a_throwing_store_is_on()
    {
        Preferences was = Preferences.Default;
        try
        {
            Preferences.Default = new Preferences { d = null! };
            freshProcess();
            Assert.AreEqual(1, QuoteBox2Flags.read(), "a throwing store: ON");
            Assert.AreEqual(0, Lines.Count, "read() logs nothing on a throw");
            Assert.IsTrue(QuoteBox2Flags.SweepOnForget, "the property: ON");
        }
        finally
        {
            Preferences.Default = was;
            freshProcess();
        }
    }

    [TestMethod]
    public void flags_line_text()
    {
        Assert.AreEqual("[FLAGS] quotebox2 sweeponforget=0", QuoteBox2Flags.flagsLine(0));
        Assert.AreEqual("[FLAGS] quotebox2 sweeponforget=1", QuoteBox2Flags.flagsLine(1));
    }

    [TestMethod]
    public void flags_read_lazily_one_line()
    {
        store(() =>
        {
            P.Set("devMode", true);
            P.Set(QuoteBox2Flags.SweepOnForgetKey, 0);
            Assert.AreEqual(0, Lines.Count, "nothing read or logged before the first use");
            Assert.IsFalse(QuoteBox2Flags.SweepOnForget);
            P.Set(QuoteBox2Flags.SweepOnForgetKey, 1);
            Assert.IsFalse(QuoteBox2Flags.SweepOnForget, "a store change after the first read acts at the next start");
            Assert.AreEqual("[FLAGS] quotebox2 sweeponforget=0", string.Join("|", Lines), "ONE line, at the first read");
        });
        store(() =>
        {
            Assert.IsTrue(QuoteBox2Flags.SweepOnForget, "absent: ON");
            Assert.AreEqual("[FLAGS] quotebox2 sweeponforget=1", string.Join("|", Lines));
        });
    }

    /* ===================== the match of a reply to its row ===================== */

    private static ReplyQuote.Candidate cand(string id, string text, long ts) => new ReplyQuote.Candidate
    {
        idHex = id, type = FriendMessageType.standard, text = text, timestamp = ts, nameKey = "", expectedName = "",
    };

    private static bool found(string text, long ts, string self, ReplyQuote.Index idx, out ReplyQuote.Match? m) =>
        ReplyQuote.tryMatch(text, ts, self, idx, null, out m) && m != null;

    [TestMethod]
    public void the_time_and_the_own_row_are_looked_at()
    {
        var idx = new ReplyQuote.Index(new[] { cand("aa", "t", 10_000), cand("bb", "t", 0) });
        Assert.IsFalse(found("> t\nbody", 0, "bb", idx, out _), "a row long after the reply, and the reply itself, are no target");
        Assert.IsTrue(found("> t\nbody", 0, "cc", idx, out _), "the same rows for another reply: the one of the same time");
    }

    private const int Rows = 1000;
    private const int Window = 51;   // the window of an opened chat: 50 rows and one more

    private sealed class Row { public int j; public string text = ""; public long ts; public int targetJ = -1; }

    private static string idOf(int j) => j.ToString("x32");

    /** 1000 rows, 37 s apart, each with its own text; four of them (A to D, from the newest) quote a row far above. */
    private static List<Row> chat()
    {
        var l = Enumerable.Range(0, Rows).Select(j => new Row { j = j, text = "line " + j, ts = 1_700_000_000 + j * 37L }).ToList();
        foreach (var (reply, target) in new[] { (999, 679), (998, 584), (829, 514), (769, 359) })
        {
            l[reply].text = "> line " + target + "\nthe answer";
            l[reply].targetJ = target;
        }
        return l;
    }

    private static ReplyQuote.Candidate candOf(Row m) => new ReplyQuote.Candidate
    {
        idHex = idOf(m.j), type = FriendMessageType.standard, text = m.text, sequence = 0,
        timestamp = m.ts, localSender = m.j % 2 == 1, nameKey = "", expectedName = ReplyQuote.nameFor(""),
    };

    /** As SingleChatPage.buildReplyIndex: the deeper rows that the window does not hold, then the rows of the window. */
    private static ReplyQuote.Index indexOf(List<Row> window, IEnumerable<Row>? deep)
    {
        var live = new HashSet<int>(window.Select(m => m.j));
        var all = (deep ?? new List<Row>()).Where(m => !live.Contains(m.j)).Select(candOf).ToList();
        all.AddRange(window.Select(candOf));
        return new ReplyQuote.Index(all);
    }

    /** Which of A, B, C and D find their row, and never another one: "ABCD", "A-C-". */
    private static string hits(List<Row> plan, ReplyQuote.Index idx)
    {
        string got = "";
        foreach (var (k, j) in new[] { ('A', 999), ('B', 998), ('C', 829), ('D', 769) })
        {
            bool f = found(plan[j].text, plan[j].ts, idOf(j), idx, out ReplyQuote.Match? m);
            if (f) Assert.AreEqual(idOf(plan[j].targetJ), m!.targetIdHex, "reply " + k + " finds the row that it quotes");
            got += f ? k : '-';
        }
        return got;
    }

    [TestMethod]
    public void the_whole_chat_finds_all_four()
    {
        var plan = chat();
        Assert.AreEqual("ABCD", hits(plan, indexOf(plan.Skip(Rows - Window).ToList(), plan)));
        Assert.AreEqual("ABCD", hits(plan, indexOf(new List<Row>(), plan)), "the deeper read alone");
    }

    [TestMethod]
    public void a_row_that_was_not_read_is_not_found()
    {
        var plan = chat();
        var window = plan.Skip(Rows - Window).ToList();
        Assert.AreEqual("AB-D", hits(plan, indexOf(window, plan.Where(m => m.j != 514))), "without the row of C");
        Assert.AreEqual("----", hits(plan, indexOf(window, null)), "the window alone");
        var idx = indexOf(window, plan.Take(500));
        Assert.AreEqual(551, idx.Count, "the window and the 500 oldest rows");
        Assert.AreEqual("---D", hits(plan, idx));
    }

    [TestMethod]
    public void a_row_later_than_the_reply_counts_within_the_skew_only()
    {
        foreach (var (late, want) in new[] { (ReplyQuote.SkewSeconds, "ABCD"), (ReplyQuote.SkewSeconds + 1, "AB-D") })
        {
            var plan = chat();
            plan[514].ts = plan[829].ts + late;
            Assert.AreEqual(want, hits(plan, indexOf(plan.Skip(Rows - Window).ToList(), plan)), late + " s after the reply");
        }
    }

    /** The name before ": " is tried up to MaxNameProbeChars: the lengths around that end. */
    [TestMethod]
    public void the_name_probe_ends_at_its_limit()
    {
        int matched = 0, asked = 0;
        foreach (int len in new[] { 64, 65, 66, 67, 68 })
            foreach (int pos in new[] { 61, 62, 63, 64, 65 })
            {
                int tailLen = len - pos - 2;
                if (tailLen < 1) continue;   // no room for ": " and a tail
                string tail = new string('z', tailLen), name = new string('n', pos);
                var idx = new ReplyQuote.Index(new[] { cand("0a", tail, 0) });
                asked++;
                bool f = found("> " + name + ": " + tail + "\nbody", 0, "ff", idx, out _);
                Assert.AreEqual(pos <= ReplyQuote.MaxNameProbeChars - 1, f, "a quote of " + len + " characters, \": \" at " + pos);
                if (f) matched++;
            }
        Assert.IsTrue(asked >= 7 && matched >= 5 && matched < asked, "both sides of the limit were asked (" + matched + " of " + asked + ")");
        var one = new ReplyQuote.Index(new[] { cand("0a", "z", 0) });
        Assert.IsFalse(found("> " + new string('n', 62) + ": \nbody", 0, "ff", one, out _), "an empty tail matches nothing");
    }
}
