// EXECUTED: the REAL MediaAutoFlags of Spixi/Utils/SpixiFlags.cs (capWord, read, the lazy property, flagsLine) over the stubbed
// Preferences / Logging of Stubs.cs + StubsS16.cs.
// Shown here: the word for each of the four inputs (switch × mirror) and its place in a caps list; the switch (its key, absent
// = ON, a stored 0 acts only in dev mode, its own key only, a throwing store = ON); the [FLAGS] line (fixed words, 0|1); the
// lazy read with ONE line per process.
// NOT shown: SingleChatPage.onLoad (MAUI-bound, not compiled here) — that the page appends capWord(AutoWord,
// SAutoDownload.loadPictures) to its setCaps list is pins-mediagate/b-page (text); what the shell does with the word is
// pins-mediagate/a-shell.
// DELIBERATE BREAKS (scripts/pins-mediagate/breaks.mjs, one mutation each in a copy, then node scripts/run-csh.mjs; the red
// tests in brackets):
//   c1 capWord `loadPictures ? ",mediaAutoOn" : ",mediaAutoOff"` → `!loadPictures ? …` [word_follows_the_mirror, word_in_a_caps_list, flags_read_lazily_one_line]
//   c2 capWord `!switchOn ? ""` → `switchOn ? ""` [switch_off_gives_no_word, word_follows_the_mirror, word_in_a_caps_list, flags_read_lazily_one_line]
//   c3 read `Get(AutoWordKey, 1)` → `, 0)` [flags_absent_is_on, flags_own_switch]
//   c4 read `effectiveFlag(dev, s)` → `effectiveFlag(true, s)` [flags_stored_zero_acts_only_in_dev_mode]
//   c5 flagsLine `(b & 1)` → `b` [flags_line_text]
using System;
using System.Collections.Generic;
using System.Reflection;
using System.Text.RegularExpressions;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class MediaAutoTests
{
    private static Preferences P => Preferences.Default;
    private static List<string> Lines => IXICore.Meta.Logging.lines;

    private static void freshProcess()
    {
        typeof(MediaAutoFlags).GetField("state", BindingFlags.NonPublic | BindingFlags.Static)!.SetValue(null, -1);
        Lines.Clear();
    }

    /** One body over its own preference dictionary; the dictionary found is put back. */
    private static void store(Action body)
    {
        var before = new Dictionary<string, string>(P.d);
        try { P.d.Clear(); freshProcess(); body(); }
        finally { P.d.Clear(); foreach (var kv in before) P.d[kv.Key] = kv.Value; freshProcess(); }
    }

    private static int readWith(bool? dev, int? word)
    {
        P.d.Clear();
        if (dev != null) P.Set("devMode", dev.Value);
        if (word != null) P.Set(MediaAutoFlags.AutoWordKey, word.Value);
        Lines.Clear();
        int b = MediaAutoFlags.read();
        Assert.AreEqual(0, Lines.Count, "read() logs nothing");
        return b;
    }

    /* ===================== the word ===================== */

    [TestMethod]
    public void word_follows_the_mirror()
    {
        Assert.AreEqual(",mediaAutoOn", MediaAutoFlags.capWord(true, true), "switch ON + pictures on");
        Assert.AreEqual(",mediaAutoOff", MediaAutoFlags.capWord(true, false), "switch ON + pictures off");
    }

    [TestMethod]
    public void switch_off_gives_no_word()
    {
        Assert.AreEqual("", MediaAutoFlags.capWord(false, true), "switch OFF + pictures on: the old path, no word");
        Assert.AreEqual("", MediaAutoFlags.capWord(false, false), "switch OFF + pictures off: the old path, no word");
    }

    /** The page appends the word to its comma list: each answer is "" or one more item, and never both words. */
    [TestMethod]
    public void word_in_a_caps_list()
    {
        var shape = new Regex(@"^(,mediaAuto(On|Off))?\z");
        foreach (bool sw in new[] { false, true })
        {
            foreach (bool pic in new[] { false, true })
            {
                string w = MediaAutoFlags.capWord(sw, pic);
                Assert.IsTrue(shape.IsMatch(w), "the shape of '" + w + "'");
                string[] items = ("tipResult,reply" + w).Split(',');
                Assert.AreEqual(sw ? 3 : 2, items.Length, "the list grows by one item only with the switch ON");
                Assert.AreEqual(sw && pic, Array.IndexOf(items, "mediaAutoOn") >= 0, "mediaAutoOn in the list (" + sw + ", " + pic + ")");
                Assert.AreEqual(sw && !pic, Array.IndexOf(items, "mediaAutoOff") >= 0, "mediaAutoOff in the list (" + sw + ", " + pic + ")");
            }
        }
    }

    /* ===================== the switch ===================== */

    [TestMethod]
    public void flags_key()
    {
        Assert.AreEqual("flagMediaAutoWord", MediaAutoFlags.AutoWordKey);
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
            P.Set(ImgurlFlags.MediaOriginKey, 0);
            P.Set(ImgurlFlags.MediaKeepKey, 0);
            P.Set(QuoteBox2Flags.SweepOnForgetKey, 0);
            Assert.AreEqual(1, MediaAutoFlags.read(), "another switch's stored 0 leaves it ON");
            P.d.Clear();
            P.Set("devMode", true);
            P.Set(MediaAutoFlags.AutoWordKey, 0);
            Assert.AreEqual(0, MediaAutoFlags.read(), "its own 0 turns it off");
            Assert.AreEqual(7, ImgurlFlags.read(), "…and changes no media-origin switch");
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
            Assert.AreEqual(1, MediaAutoFlags.read(), "a throwing store: ON");
            Assert.AreEqual(0, Lines.Count, "read() logs nothing on a throw");
            Assert.IsTrue(MediaAutoFlags.AutoWord, "the property: ON");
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
        Assert.AreEqual("[FLAGS] mediagate autoword=0", MediaAutoFlags.flagsLine(0));
        Assert.AreEqual("[FLAGS] mediagate autoword=1", MediaAutoFlags.flagsLine(1));
        var grammar = new Regex(@"^\[FLAGS\] mediagate autoword=[01]\z");
        foreach (int b in new[] { 0, 1, 2, 3, 7, -1, int.MaxValue, int.MinValue })
        {
            Assert.IsTrue(grammar.IsMatch(MediaAutoFlags.flagsLine(b)), "fixed words and 0|1 for " + b);
        }
    }

    [TestMethod]
    public void flags_read_lazily_one_line()
    {
        store(() =>
        {
            P.Set("devMode", true);
            P.Set(MediaAutoFlags.AutoWordKey, 0);
            Assert.AreEqual(0, Lines.Count, "nothing read or logged before the first use");
            Assert.IsFalse(MediaAutoFlags.AutoWord);
            Assert.AreEqual("", MediaAutoFlags.capWord(MediaAutoFlags.AutoWord, false), "switch OFF: no word, whatever the mirror says");
            P.Set(MediaAutoFlags.AutoWordKey, 1);
            Assert.IsFalse(MediaAutoFlags.AutoWord, "a store change after the first read acts at the next start");
            Assert.AreEqual("[FLAGS] mediagate autoword=0", string.Join("|", Lines), "ONE line, at the first read");
        });
        store(() =>
        {
            Assert.IsTrue(MediaAutoFlags.AutoWord, "absent: ON");
            Assert.AreEqual(",mediaAutoOff", MediaAutoFlags.capWord(MediaAutoFlags.AutoWord, false), "switch ON by default: the mirror's Off is told");
            Assert.AreEqual("[FLAGS] mediagate autoword=1", string.Join("|", Lines));
        });
    }
}
