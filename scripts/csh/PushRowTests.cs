// The Settings row "Instant delivery via OneSignal" behind its own switch — PushRowRules of Spixi/Utils/PushRowRules.cs and the
// PushRowFlags block of Spixi/Utils/SpixiFlags.cs, EXECUTED. The cases come from docs/contract-fixb7.md § 3 (the interface and
// the state table of item 3), not from the code: every rule on its whole input table (effective, preference, capGiven,
// verbTaken, optInAtStart), the fixed texts (RefusedLine, the [FLAGS] line), the state table row by row (switch x stored value x
// platform: the preference every reader gets, the start rule, the cap and the seed, the verb), the unsubscribe of the Off path
// unreachable with the switch OFF (PushUnsubRules.atTrigger fed the preference), the switch read over the stubbed Preferences
// (absent, dev mode, a stray value, a throwing store, read once per process, one [FLAGS] line), and the eleventh Developer row (the tenth in fixb7; openfail of honesttick is the tenth in train 7).
// NOT shown: the glue is compiled by the real build only — SettingsPage.xaml.cs (the cap, the seed, the verb), SNotificationPrefs.cs
// (the getter, pushProviderStored), both Platforms/*/SPushService.cs (the start rule call); scripts/pins-fixb7/c-cs.mjs holds
// their text and scripts/pins-fixb7/c-row.mjs the built Settings page.
// DELIBERATE BREAKS: scripts/pins-fixb7/breaks-c.mjs (the kind 'csh' rows), one mutation each in a copy, then
// node scripts/run-csh.mjs.
using System;
using System.Linq;
using System.Reflection;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class PushRowTests
{
    private static readonly bool[] TF = { false, true };

    [TestMethod]
    public void default_is_off() => Assert.IsFalse(PushRowRules.DefaultOn, "the switch is OFF by default (v1: no row)");

    [TestMethod]
    public void effective_table()
    {
        foreach (int s in new[] { -1, 2, 7, -7, int.MinValue, int.MaxValue })
        {
            Assert.IsFalse(PushRowRules.effective(false, s) || PushRowRules.effective(true, s), "stored " + s + " → the default OFF (dev mode or not)");
        }
        Assert.IsTrue(PushRowRules.effective(true, 1), "dev mode + 1 → ON");
        Assert.IsFalse(PushRowRules.effective(true, 0), "dev mode + 0 → OFF");
        Assert.IsFalse(PushRowRules.effective(false, 1), "a stored 1 outside dev mode is ignored → OFF");
        Assert.IsFalse(PushRowRules.effective(false, 0), "a stored 0 outside dev mode → OFF");
    }

    [TestMethod]
    public void preference_table()
    {
        Assert.IsTrue(PushRowRules.preference(false, true), "OFF + stored On → On");
        Assert.IsTrue(PushRowRules.preference(false, false), "OFF + stored Off → On (the stored Off does not act)");
        Assert.IsTrue(PushRowRules.preference(true, true), "ON + stored On → On");
        Assert.IsFalse(PushRowRules.preference(true, false), "ON + stored Off → Off (the stored value decides)");
    }

    [TestMethod]
    public void cap_table()
    {
        Assert.IsTrue(PushRowRules.capGiven(true, true), "a push provider + ON → the cap and the seed");
        Assert.IsFalse(PushRowRules.capGiven(true, false), "a push provider + OFF → no cap, no seed");
        Assert.IsFalse(PushRowRules.capGiven(false, true), "no push provider (Windows, Mac) + ON → no cap");
        Assert.IsFalse(PushRowRules.capGiven(false, false), "no push provider + OFF → no cap");
    }

    [TestMethod]
    public void verb_table()
    {
        Assert.IsTrue(PushRowRules.verbTaken(true), "ON → the verb is taken");
        Assert.IsFalse(PushRowRules.verbTaken(false), "OFF → the verb is refused");
    }

    [TestMethod]
    public void opt_in_at_start_table()
    {
        Assert.IsTrue(PushRowRules.optInAtStart(false, false), "OFF + stored Off → opted in again at the start");
        Assert.IsFalse(PushRowRules.optInAtStart(false, true), "OFF + stored On → nothing more (the default path)");
        Assert.IsFalse(PushRowRules.optInAtStart(true, false), "ON + stored Off → the Off path as at the base, no opt-in");
        Assert.IsFalse(PushRowRules.optInAtStart(true, true), "ON + stored On → nothing more");
    }

    [TestMethod]
    public void fixed_texts()
    {
        Assert.AreEqual("SettingsPage: push provider verb refused, the row is out of this build", PushRowRules.RefusedLine, "the refusal line, word for word");
        Assert.IsTrue(PushRowRules.RefusedLine.All(c => c >= ' ' && c < 127), "the refusal line is printable ASCII (fixed words only)");
        Assert.AreEqual("[FLAGS] pushrow on=0", PushRowRules.flagsLine(false), "the flag line, OFF");
        Assert.AreEqual("[FLAGS] pushrow on=1", PushRowRules.flagsLine(true), "the flag line, ON");
        Assert.AreEqual(PushRowRules.flagsLine(true), PushRowFlags.flagsLine(true), "PushRowFlags gives the same line (ON)");
        Assert.AreEqual(PushRowRules.flagsLine(false), PushRowFlags.flagsLine(false), "PushRowFlags gives the same line (OFF)");
        Assert.AreEqual("flagPushRow", PushRowFlags.OnKey, "the key");
    }

    /** What one state-table row gives: the preference, the start rule, the cap + seed, the verb. */
    private static (bool pref, bool optIn, bool cap, bool verb) row(bool switchOn, bool stored, bool supported) =>
        (PushRowRules.preference(switchOn, stored), PushRowRules.optInAtStart(switchOn, stored), PushRowRules.capGiven(supported, switchOn), PushRowRules.verbTaken(switchOn));

    [TestMethod]
    public void state_table_rows()
    {
        // OFF, stored On / none (none = getBool's default true), Android and iPhone: the preference On, no opt-in, no row, the verb refused
        Assert.AreEqual((true, false, false, false), row(false, true, true), "OFF · On or none · Android / iPhone");
        // OFF, stored Off, Android and iPhone: the preference On, opted in again, no row, the verb refused
        Assert.AreEqual((true, true, false, false), row(false, false, true), "OFF · Off · Android / iPhone");
        // ON, any stored value, both phones: the stored value decides, no start opt-in, the cap + seed, the verb taken
        Assert.AreEqual((true, false, true, true), row(true, true, true), "ON · On · phones");
        Assert.AreEqual((false, false, true, true), row(true, false, true), "ON · Off · phones");
        // Windows / Mac (no push provider): never a row whatever the switch says; the verb has no row to come from
        foreach (bool sw in TF) foreach (bool st in TF)
            Assert.IsFalse(row(sw, st, false).cap, "no push provider · switch " + sw + " · stored " + st + " → no row");
    }

    [TestMethod]
    public void unsubscribe_unreachable_switch_off()
    {
        const string Id = "1b2c3d4e-5f60-4a7b-8c9d-0e1f2a3b4c5d", Token = "dXk3_Ab-9z:APA91bH-x9Yz_0Q";
        foreach (bool stored in TF) foreach (bool auto in TF)
        {
            Assert.AreEqual(PushUnsubStep.None, PushUnsubRules.atTrigger(PushRowRules.preference(false, stored), false, true, true, false, auto, long.MaxValue, Id, Token),
                "switch OFF · stored " + stored + " · auto " + auto + " → no unsubscribe, even with every other input allowing a try");
        }
        Assert.AreEqual(PushUnsubStep.Send, PushUnsubRules.atTrigger(PushRowRules.preference(true, false), false, true, true, false, false, long.MaxValue, Id, Token),
            "switch ON · stored Off → the unsubscribe of the base (pushoff) still runs");
    }

    private static void reset() => typeof(PushRowFlags).GetField("state", BindingFlags.NonPublic | BindingFlags.Static)!.SetValue(null, -1);

    [TestMethod]
    public void flag_from_store()
    {
        var P = Preferences.Default;
        P.d.TryGetValue("devMode", out string? keepDev); P.d.TryGetValue(PushRowFlags.OnKey, out string? keepKey);
        int from(bool? dev, int? stored)
        {
            P.d.Remove("devMode"); P.d.Remove(PushRowFlags.OnKey);
            if (dev != null) P.Set("devMode", dev.Value);
            if (stored != null) P.Set(PushRowFlags.OnKey, stored.Value);
            return PushRowFlags.fromStore();
        }
        try
        {
            Assert.AreEqual(0, from(null, null), "absent, no dev mode → OFF");
            Assert.AreEqual(0, from(true, null), "absent in dev mode → OFF");
            Assert.AreEqual(1, from(true, 1), "dev mode + 1 → ON");
            Assert.AreEqual(0, from(true, 0), "dev mode + 0 → OFF");
            Assert.AreEqual(0, from(false, 1), "a stored 1 outside dev mode → OFF");
            Assert.AreEqual(0, from(true, 7), "a stray value in dev mode → OFF");
            var keepP = Preferences.Default;
            try { Preferences.Default = null!; Assert.AreEqual(0, PushRowFlags.fromStore(), "a store that throws → OFF"); }
            finally { Preferences.Default = keepP; }
        }
        finally
        {
            P.d.Remove("devMode"); P.d.Remove(PushRowFlags.OnKey);
            if (keepDev != null) P.d["devMode"] = keepDev;
            if (keepKey != null) P.d[PushRowFlags.OnKey] = keepKey;
        }
    }

    [TestMethod]
    public void flag_read_once_one_line()
    {
        var P = Preferences.Default;
        var L = IXICore.Meta.Logging.lines;
        P.d.TryGetValue("devMode", out string? keepDev); P.d.TryGetValue(PushRowFlags.OnKey, out string? keepKey);
        int lines() { lock (L) return L.Count(x => x.StartsWith("[FLAGS] pushrow", StringComparison.Ordinal)); }
        try
        {
            reset(); P.Set("devMode", true); P.Set(PushRowFlags.OnKey, 1);
            int before = lines();
            Assert.IsTrue(PushRowFlags.On, "dev mode + 1 → ON at the first use");
            Assert.AreEqual(before + 1, lines(), "one [FLAGS] line at the first read");
            lock (L) Assert.AreEqual("[FLAGS] pushrow on=1", L.Last(x => x.StartsWith("[FLAGS] pushrow", StringComparison.Ordinal)), "the line says 1");
            P.Set(PushRowFlags.OnKey, 0);
            Assert.IsTrue(PushRowFlags.On && PushRowFlags.read() == 1, "read once per process: a later store change acts at the next start");
            Assert.AreEqual(before + 1, lines(), "no second line (the first use, then SpixiFlags.init's read, logs once)");
            reset(); P.d.Remove("devMode"); P.d.Remove(PushRowFlags.OnKey);
            Assert.AreEqual(0, PushRowFlags.read(), "init's read first: absent → OFF");
            lock (L) Assert.AreEqual("[FLAGS] pushrow on=0", L.Last(x => x.StartsWith("[FLAGS] pushrow", StringComparison.Ordinal)), "the line says 0");
            Assert.IsFalse(PushRowFlags.On, "the first use after init's read: still OFF, no new read");
            Assert.AreEqual(before + 2, lines(), "one line per read process");
        }
        finally
        {
            P.d.Remove("devMode"); P.d.Remove(PushRowFlags.OnKey);
            if (keepDev != null) P.d["devMode"] = keepDev;
            if (keepKey != null) P.d[PushRowFlags.OnKey] = keepKey;
            reset();
        }
    }

    [TestMethod]
    public void developer_row()
    {
        int i = Array.FindIndex(SwitchRowRules.Rows, r => r.Name == "pushrow");
        Assert.AreEqual(10, i, "pushrow is the eleventh row");
        Assert.AreEqual(SwitchRowRules.Rows.Length - 8, i, "…and the last but seven (the three of the agent chats, the two of the threads, phonefont and avatarheal follow)");
        Assert.AreEqual(PushRowFlags.OnKey, SwitchRowRules.Rows[i].Key, "its key is flagPushRow");
        Assert.AreEqual("openfail", SwitchRowRules.Rows[i - 1].Name, "right after openfail");
        Assert.IsTrue(SwitchRowRules.devSwitchVerb("ixian:devflash:pushrow:1", out string key, out string tail) && key == "flagPushRow" && tail == "1", "pushrow:1 → flagPushRow, tail 1");
        Assert.IsTrue(SwitchRowRules.devSwitchVerb("ixian:devflash:pushrow:0", out key, out tail) && key == "flagPushRow" && tail == "0", "pushrow:0 → tail 0");
        foreach (string bad in new[] { "ixian:devflash:pushro:1", "ixian:devflash:pushrowx:1", "ixian:devflash:pushrow", "ixian:devflash:PUSHROW:1" })
            Assert.IsFalse(SwitchRowRules.devSwitchVerb(bad, out string k2, out string t2) || k2 != "" || t2 != "", "refused: '" + bad + "'");
        Assert.AreEqual(0, NetPauseFlags.rowAbsent(PushRowFlags.OnKey), "the Developer row of an absent key shows OFF (the switch is OFF by default)");
        string got = SwitchRowRules.positionsArg(k => k == PushRowFlags.OnKey ? NetPauseFlags.rowAbsent(k) : 1);
        Assert.AreEqual("0", got.Split(',')[10], "the eleventh digit is the pushrow row, absent = 0");
    }
}
