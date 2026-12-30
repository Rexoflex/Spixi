// EXECUTED: the REAL PhoneFontRules (which files Android's answer may give, the block, its place in a page) and the switch PhoneFontFlags with
// its Developer row. NOT shown: what Android answers and what a WebView paints (PhoneFont.cs is Android only; its text: scripts/pins-look1/a-font.mjs).
// Deliberate breaks: scripts/pins-look1/breaks.mjs (kind csh).
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;
using System;
using System.Collections.Generic;
using System.Linq;

[TestClass]
public class PhoneFontTests
{
    private const string Dir = "/product/fonts/", Manner = "font-display:optional;ascent-override:92.77%;descent-override:24.41%;line-gap-override:0%";
    private static PhoneFontRules.Face f(string? path, int weight, bool italic = false, long bytes = 200_000, int ttc = 0, bool lost = false) => new(path, bytes, ttc, lost, weight, italic);

    /** What Android gives for 400, 500, 600, 700 and italic when the family has 400, 500, 700 and an italic (600 gives the bold). */
    private static PhoneFontRules.Face[] four() => new[] { f(Dir + "Own-Regular.ttf", 400), f(Dir + "Own-Medium.ttf", 500), f(Dir + "Own-Bold.ttf", 700), f(Dir + "Own-Bold.ttf", 700), f(Dir + "Own-Italic.otf", 400, true) };
    private static string block(params PhoneFontRules.Face[] drawn) => PhoneFontRules.block(drawn);
    private static string[] rules(string css) => css.Split("@font-face{").Skip(1).Select(x => x.Substring(x.IndexOf("url(\"file://") + 12, x.IndexOf("}") - x.IndexOf("url(\"file://") - 12)).ToArray();

    [TestMethod]
    public void pf_a_name_of_its_own()
    {
        foreach (string? n in new[] { null, "", " ", "sans-serif", " sans-serif " }) Assert.IsFalse(PhoneFontRules.named(n), "[" + n + "]");
        foreach (string n in new[] { "Rookery-Regular", "sans-serif-medium", "serif" }) Assert.IsTrue(PhoneFontRules.named(n), n);
    }

    [TestMethod]
    public void pf_one_rule_for_each_file()
    {
        string css = block(four());
        Assert.AreEqual(string.Join("|", Dir + "Own-Regular.ttf\");font-weight:400;font-style:normal;" + Manner, Dir + "Own-Medium.ttf\");font-weight:500;font-style:normal;" + Manner,
            Dir + "Own-Bold.ttf\");font-weight:700;font-style:normal;" + Manner, Dir + "Own-Italic.otf\");font-weight:400;font-style:italic;" + Manner), string.Join("|", rules(css)));
        Assert.IsTrue(css.StartsWith(string.Concat(new[] { "Regular.ttf", "Medium.ttf", "Bold.ttf", "Italic.otf" }.Select(n => "<link rel=\"preload\" as=\"font\" href=\"file://" + Dir + "Own-" + n + "\">")) + "<style>@font-face{"), "each file is asked for before the first paint: " + css);
        Assert.IsTrue(css.EndsWith("}:root{--font-ui-native:\"" + PhoneFontRules.Family + "\"," + PhoneFontRules.Stack + "}</style>"), "in front of the stack of today: " + css);
    }

    [TestMethod]
    public void pf_a_variable_font_spans_its_weights()
    {
        string v = Dir + "Var.ttf";
        Assert.AreEqual(v + "\");font-weight:400 700;font-style:normal;" + Manner, string.Join("|", rules(block(f(v, 400), f(v, 500), f(v, 600), f(v, 700), f(v, 400)))));
        Assert.AreEqual(v + "\");font-weight:400 700;font-style:normal;" + Manner, string.Join("|", rules(block(f(v, 400), f(v, 500), f(v, 600), f(v, 700), f(v, 400, true)))), "the same file for italic: the browser makes the slant");
    }

    [TestMethod]
    public void pf_a_weight_without_a_file_has_no_rule()
    {
        var one = f(Dir + "One.ttf", 400);
        Assert.AreEqual(Dir + "One.ttf\");font-weight:400;font-style:normal;" + Manner, string.Join("|", rules(block(one, one, one, one, one))));
    }

    [TestMethod]
    public void pf_no_change()
    {
        Assert.AreEqual("", block(), "no answer");
        Assert.AreEqual("", block(f(Dir + "Own-Italic.otf", 400, true), f(Dir + "Own-Bold.ttf", 700)), "the plain text weight is upright");
        var bad = new List<(string, PhoneFontRules.Face)> { ("no file", f(null, 500)), ("empty", f(Dir + "A.ttf", 500, bytes: 0)), ("too big", f(Dir + "A.ttf", 500, bytes: PhoneFontRules.MaxBytes + 1)), ("in a collection", f(Dir + "A.ttf", 500, ttc: 1)), ("an axis", f(Dir + "A.ttf", 500, lost: true)), ("weight", f(Dir + "A.ttf", 0)), ("weight", f(Dir + "A.ttf", 1001)) };
        foreach (string p in new[] { "", "A.ttf", Dir, Dir + ".ttf", Dir + "A.ttc", Dir + "A.woff2", Dir + "A", Dir + "../A.ttf", Dir + "sub/A.ttf", Dir + "..ttf", Dir + "A B.ttf", Dir + "A\".ttf", Dir + "A).ttf", Dir + "A<.ttf", Dir + "A'.ttf", Dir + "A\\.ttf", Dir + "A%2e.ttf",
            Dir + "A?.ttf", Dir + "A#.ttf", Dir + "A.ttf\n", Dir + "A.ttf ", " " + Dir + "A.ttf", "/data/fonts/files/A.ttf", "/data/data/x/fonts/A.ttf", "/sdcard/fonts/A.ttf", "/product/media/A.ttf", "/product//fonts/A.ttf", "/fonts/A.ttf", "file://" + Dir + "A.ttf", "/odd/product/fonts/A.ttf", Dir + "\u00c4.ttf", Dir + "\u212a.ttf", "/Product/fonts/A.ttf" })
            bad.Add(("[" + p + "]", f(p, 500)));
        foreach (var (why, face) in bad)
            for (int i = 0; i < 5; i++) { var d = four(); d[i] = face; Assert.AreEqual("", block(d), why + " at " + i); }
    }

    /** The pages have Roboto already. The FILE says it, not the answer for "sans-serif": a phone maker can draw that with his own font too (note 1). */
    [TestMethod]
    public void pf_roboto_is_known_by_its_file()
    {
        foreach (string p in new[] { "/system/fonts/Roboto-Regular.ttf", "/system/fonts/RobotoStatic-Regular.ttf", "/product/fonts/Roboto-Medium.ttf" })
        {
            Assert.AreEqual("", block(f(p, 400), f(p, 700)), p);
            Assert.AreEqual("rule=roboto weight=400 file=" + p.Split('/')[^1], PhoneFontRules.why(new[] { f(p, 400) }));
        }
        Assert.AreEqual("", block(f("/system/fonts/Roboto-Regular.ttf", 400, lost: true)), "whatever Android sets in it");
        foreach (string p in new[] { "/product/fonts/RookeryNew-Regular.ttf", "/system/fonts/RobotoFlex-Regular.ttf", "/system/fonts/NotRoboto-Regular.ttf" })
            Assert.AreEqual(1, rules(block(f(p, 400))).Length, p + " is not the Roboto of the pages");
        Assert.AreEqual(2, rules(block(f(Dir + "Own-Regular.ttf", 400), f("/system/fonts/Roboto-Italic.ttf", 400, true))).Length, "the plain text decides: the phone itself takes its italic from Roboto here");
    }

    [TestMethod]
    public void pf_why_names_the_rule_the_weight_and_the_file()
    {
        Assert.AreEqual("", PhoneFontRules.why(four()));
        Assert.AreEqual("rule=upright", PhoneFontRules.why(Array.Empty<PhoneFontRules.Face>()));
        Assert.AreEqual("rule=upright", PhoneFontRules.why(new[] { f(Dir + "A.ttf", 400, true) }));
        foreach (var (rule, face) in new[] { ("nofile weight=500 file=", f(null, 500)), ("place weight=500 file=A.ttf", f("/data/fonts/files/A.ttf", 500)), ("size weight=500 file=A.ttf", f(Dir + "A.ttf", 500, bytes: 0)),
            ("collection weight=500 file=A.ttf", f(Dir + "A.ttf", 500, ttc: 1)), ("axis weight=500 file=A.ttf", f(Dir + "A.ttf", 500, lost: true)), ("weight weight=0 file=A.ttf", f(Dir + "A.ttf", 0)), ("size weight=400i file=A.otf", f(Dir + "A.otf", 400, true, bytes: 0)) })
        {
            var d = four(); d[1] = face;
            Assert.AreEqual("rule=" + rule, PhoneFontRules.why(d));
        }
        Assert.AreEqual("A_B_.ttf", PhoneFontRules.name(f("/data/x/A\nB\u00c4.ttf", 400)), "one plain word for the log");
        Assert.AreEqual(64, PhoneFontRules.name(f(Dir + new string('a', 99), 400)).Length);
    }

    [TestMethod]
    public void pf_each_read_only_folder_and_the_size_limit()
    {
        foreach (string p in new[] { "/system/fonts/A.ttf", "/system_ext/fonts/A-b_1.otf", "/product/fonts/A.b.TTF", "/vendor/fonts/9.OTF" })
            Assert.AreEqual(1, rules(block(f(p, 400, bytes: PhoneFontRules.MaxBytes))).Length, p);
    }

    [TestMethod]
    public void pf_the_place_in_the_page()
    {
        const string html = "<html><head><style>:root{}</style></head><body></head></body></html>";
        Assert.AreEqual("<html><head><style>:root{}</style>[X]</head><body></head></body></html>", PhoneFontRules.page(html, "[X]"), "the last thing of the head, one time");
        Assert.IsTrue(ReferenceEquals(html, PhoneFontRules.page(html, "")), "no block: the page itself");
        const string bare = "<p>x</p>";
        Assert.IsTrue(ReferenceEquals(bare, PhoneFontRules.page(bare, "[X]")), "no head: the page itself");
    }

    [TestMethod]
    public void pf_the_switch_and_its_row()
    {
        string[] keys = { "devMode", "flagPhoneFont" };
        try
        {
            foreach (var (dev, stored, on) in new (bool, int?, bool)[] { (false, null, true), (true, null, true), (false, 0, true), (true, 0, false), (true, 1, true), (true, 7, true) })
            {
                foreach (string k in keys) Preferences.Default.Remove(k);
                Preferences.Default.Set("devMode", dev);
                if (stored != null) Preferences.Default.Set("flagPhoneFont", stored.Value);
                PhoneFontFlags.read();
                Assert.AreEqual(on, PhoneFontFlags.On, "dev " + dev + " stored " + stored);
                var L = IXICore.Meta.Logging.lines;
                lock (L) Assert.AreEqual("[FLAGS] phonefont on=" + (on ? "1" : "0"), L[L.Count - 1], "its line");
            }
        }
        finally { foreach (string k in keys) Preferences.Default.Remove(k); PhoneFontFlags.read(); }
        Assert.AreEqual(16, Array.FindIndex(SwitchRowRules.Rows, r => r.Name == "phonefont" && r.Key == PhoneFontFlags.OnKey), "the seventeenth Developer row");
        Assert.AreEqual(1, NetPauseFlags.rowAbsent(PhoneFontFlags.OnKey), "an absent key shows ON");
    }
}
