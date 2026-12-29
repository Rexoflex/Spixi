// The developer half of the Developer screen, EXECUTED: Spixi/Pages/Dev/DevPage.Dev.cs compiles here under SPIXI_DEV_COEXIST (the
// harness defines it) over the three stubs below; the rules, the flag keys and the Preferences stub are the harness's own.
// LIMITS: DevPage.xaml.cs is MAUI-bound and is not compiled here (scripts/pins-s1devscreen/a-fence.mjs reads its text); the
// container push is inside #if ANDROID, so no push is seen for its verb; what dev.html does with a push is a-fence (e).
using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

namespace SPIXI.Meta { public static class SMoments { public static int resets; public static void resetForDev() { resets++; } } }
namespace SPIXI
{
    public static partial class Utils { public static Microsoft.Maui.Controls.Page? pushed; public static Microsoft.Maui.Controls.Page[] navigationStackSnapshot() => pushed == null ? new Microsoft.Maui.Controls.Page[0] : new[] { pushed };   /* over the home page */
        public static List<string> sent = new List<string>(); public static void sendUiCommand(DevPage page, string command, params string[] args) { sent.Add(command + "(" + string.Join("|", args) + ")"); }
        public static void sendUiCommand(SingleChatPage page, string command, params string[] args) { lock (page.pushes) page.pushes.Add(command + "(" + string.Join("|", args) + ")"); } }
    public partial class DevPage
    {
        partial void onNavigatingDev(string current_url);
        partial void onLoadDev();
        public void nav(string url) => onNavigatingDev(url);
        public void load() => onLoadDev();
    }
}

[TestClass]
public class DevPageTests
{
    /** The eight names of the table and the key that each one's own branch stored before the table. */
    private static readonly (string Name, string Key)[] Want = {
        ("s20size", "flagS20FileSize"), ("s20g", "flagS20G"), ("v1ixihelp", "flagV1IxiHelp"), ("v1hints", "flagV1Hints"),
        ("s17m", "flagS17Moments"), ("s17", "flagS17Bridge"), ("securepass", "flagSecureWalletPass"), ("mediagate", "flagMediaInputGate") };

    /** One verb over an empty store (dev mode as given) → what it stored ("key=value", sorted) and what it pushed (names). */
    private static (string Stored, string Pushed) run(string url, bool devMode = true, Action<DevPage>? act = null)
    {
        var d = Preferences.Default.d;
        var kept = new Dictionary<string, string>(d);
        try
        {
            d.Clear();
            Preferences.Default.Set("devMode", devMode);
            SPIXI.Utils.sent.Clear();
            var page = new DevPage();
            if (act != null) act(page); else page.nav(url);
            return (string.Join(",", d.Where(x => x.Key != "devMode").Select(x => x.Key + "=" + x.Value).OrderBy(x => x, StringComparer.Ordinal)),
                string.Join(",", SPIXI.Utils.sent.Select(s => s.Substring(0, s.IndexOf('(')))));
        }
        finally { d.Clear(); foreach (var kv in kept) d[kv.Key] = kv.Value; }
    }

    private const string FlagsEcho = "window.setFlagsDev,window.setFlagsDevS20,window.setFlagsDevS20G,window.setFlagsDevV1,window.setFlagsDevSafety";
    private const string FlashEcho = "window.setFlashDev";

    [TestMethod]
    public void each_table_name_stores_its_own_key_and_echoes()
    {
        foreach (var (name, key) in Want)
            foreach (string v in new[] { "0", "1" })
                Assert.AreEqual((key + "=" + v, FlagsEcho), run("ixian:devflash:" + name + ":" + v), name + ":" + v);
    }

    [TestMethod]
    public void a_bad_tail_or_dev_mode_off_stores_nothing_and_still_echoes()
    {
        foreach (var (name, _) in Want)
        {
            foreach (string tail in new[] { "", "2", "01", "1 ", " 1", "1:", "0:1", "on", "-1" })
                Assert.AreEqual(("", FlagsEcho), run("ixian:devflash:" + name + ":" + tail), name + " tail '" + tail + "'");
            Assert.AreEqual(("", FlagsEcho), run("ixian:devflash:" + name + ":0", false), name + " dev mode off");
        }
    }

    [TestMethod]
    public void an_unknown_name_falls_to_the_flash_verb_and_stores_nothing()
    {
        foreach (string rest in Want.SelectMany(w => new[] { w.Name, w.Name + "x:0", "x" + w.Name + ":0", w.Name.ToUpperInvariant() + ":0", w.Name + " :0" }).Concat(new[] { "nosuch:0", "", ":0" }))
            Assert.AreEqual(("", FlashEcho), run("ixian:devflash:" + rest), "'" + rest + "'");
    }

    [TestMethod]
    public void the_other_verbs_keep_their_rule()
    {
        string[] safety = { "flagSafeAppId", "flagSafeStorage", "flagSafePick", "flagNativeConfirm", "flagHistoryLock", "flagWinAppMarker" };
        for (int i = 0; i < safety.Length; i++)
            Assert.AreEqual((safety[i] + "=0", FlagsEcho), run("ixian:devflash:" + SafetyRules.DevSwitchNames[i] + ":0"), safety[i]);
        for (int i = 0; i < PerfB1Rules.DevSwitchNames.Length; i++)
            Assert.AreEqual((SpixiFlags.PerfB1DevKeys[i] + "=0", FlagsEcho), run("ixian:devflash:" + PerfB1Rules.DevSwitchNames[i] + ":0"), PerfB1Rules.DevSwitchNames[i]);
        foreach (var r in SwitchRowRules.Rows)
            Assert.AreEqual((r.Key + "=1", FlagsEcho), run("ixian:devflash:" + r.Name + ":1"), r.Name);
        foreach (string name in SafetyRules.DevSwitchNames.Concat(PerfB1Rules.DevSwitchNames).Concat(SwitchRowRules.Rows.Select(r => r.Name)))
        {
            Assert.AreEqual(("", FlagsEcho), run("ixian:devflash:" + name + ":0", false), name + " dev mode off");
            foreach (string tail in new[] { "", "2", "01", "1 " })
                Assert.AreEqual(("", FlagsEcho), run("ixian:devflash:" + name + ":" + tail), name + " tail '" + tail + "'");
        }
        Assert.AreEqual((S11ChatRules.ContainerPrefKey + "=2", ""), run("ixian:devflash:container:none"), "container");
        Assert.AreEqual(("", ""), run("ixian:devflash:container:none", false), "container, dev mode off");
        var flash = run("ixian:devflash:candidate:1");
        Assert.IsTrue(flash.Stored.StartsWith(S11ChatRules.FlashPrefKey + "=", StringComparison.Ordinal) && flash.Pushed == FlashEcho, "flash: " + flash);
        Assert.AreEqual(("", FlashEcho), run("ixian:devflash:candidate:1", false), "flash, dev mode off");
    }

    [TestMethod]
    public void the_reset_verb_is_exact_and_needs_dev_mode()
    {
        int n = SPIXI.Meta.SMoments.resets;
        foreach (string url in new[] { "ixian:devmoments:reset:1", "ixian:devmoments", "IXIAN:devmoments:reset", "ixian:back", "file:///x", "" })
            Assert.AreEqual(("", ""), run(url), "'" + url + "'");
        run("ixian:devmoments:reset", false);
        Assert.AreEqual(n, SPIXI.Meta.SMoments.resets, "nothing reset");
        Assert.AreEqual(("", ""), run("ixian:devmoments:reset"), "no store, no push");
        Assert.AreEqual(n + 1, SPIXI.Meta.SMoments.resets, "one reset");
    }

    [TestMethod]
    public void the_load_pushes_keep_their_order()
    {
        Assert.AreEqual(("", FlashEcho + "," + FlagsEcho + ",setCaps"), run("", true, p => p.load()));
        Assert.AreEqual("setCaps(devmoments)", SPIXI.Utils.sent[SPIXI.Utils.sent.Count - 1]);
    }
}
