// The Developer rows of twenty-one switches — SwitchRowRules, EXECUTED: the table (names and keys, in the contract's order), the dev
// verb map, the positions argument of the second setFlagsDevSafety argument (as DevPage reads it: absent = 1, the netpause
// row absent = 0 through NetPauseFlags.rowAbsent, and since fixb7 the pushrow row too; every other row, addagain and openfail too, absent = 1), and the store decision of the DevPage branch
// (dev mode on AND a known name AND parseFlagTail) run over the stubbed Preferences. The DevPage branch itself runs in DevPageTests.cs, and
// scripts/pins-mediagate2/b-cs.mjs pins its text (the same three tests, before the catch-all, then pushFlagsDev).
// Re-based by idlefix item 2: a seventh row, unobservedlimit → flagUnobservedRateLimit (UnobservedFlags.RateLimitKey); every
// rule of this file is unchanged.
// Merge train 5: the seventh row of idlefix and the eighth of bgpause (netpause; DevPage's reader devRead) together —
// eight rows; each digit string widened by its own rule, no rule changed.
// renewkeys re-base: the ninth row `addagain` -> flagAddAgain (AddAgainFlags.OnKey), absent = 1 (ON). Every digit string gains a
// ninth digit (absent = 1), the list of refused verbs gains the near misses of the new name, and the two count tests say nine; the
// test names keep their words (other batches' break lists name them). The ninth row's own tests: AddAgainRulesTests.switch_row_and_flag.
// honesttick re-base: the tenth row `openfail` -> flagOpenFail (OpenFailFlags.OnKey), absent = 1 (ON). Every digit string gains a tenth
// digit (absent = 1), the refused verbs gain the near misses of the new name, the count tests say ten; no rule changed, the test names
// keep their words. The tenth row's own tests: OpenFailRulesTests.the_tenth_developer_row.
// fixb7 re-base: the tenth row `pushrow` -> flagPushRow (PushRowFlags.OnKey), absent = 0 (default OFF, like netpause). Every digit
// string gains a tenth digit, the refused verbs gain the near misses of the new name, the counts say ten; no rule changed. The
// tenth row's own tests: PushRowTests.developer_row.
// Merge train 7: the two tenth rows together — openfail tenth, pushrow eleventh: eleven rows; each digit string widened by its
// own rule, no rule changed.
// The twelfth row `agentlook` -> flagAgentLook (AgentLookFlags.OnKey), absent = 1 (ON); its own tests: AgentChatTests.the_switch_and_its_row.
// The thirteenth row `agentformat` -> flagAgentFormat (AgentFormatFlags.OnKey), absent = 1 (ON); its own tests: AgentChatTests.the_format_switch_and_its_row.
// The fourteenth row `agentfield` -> flagAgentField (AgentFieldFlags.OnKey), absent = 1 (ON); its own tests: AgentChatTests.the_field_switch_and_its_row.
// The fifteenth row `everythread` -> flagEveryThread and the sixteenth `agentthreads` -> flagAgentThreads, both absent = 1 (ON); their own tests: ThreadTests.the_switches_and_their_rows.
// The seventeenth row `phonefont` -> flagPhoneFont (PhoneFontFlags.OnKey), absent = 1 (ON); its own tests: PhoneFontTests.pf_the_switch_and_its_row.
// The eighteenth row `seennow` -> flagSeenNow (SeenNowFlags.Key), absent = 1 (ON); its own tests: RevFix6Tests.the_switch_and_its_row.
// The nineteenth row `agentwork` -> flagAgentWork (AgentWorkFlags.WorkKey), absent = 1 (ON); its own tests: AgentWorkTests.the_switch_off_is_the_app_without_it.
// The twentieth row `albumgeo` -> flagD2AlbumGeo (AlbumGeoFlags.Key), absent = 1 (ON); its own tests: PhotoViewTests.the_switch_and_its_row.
// The twenty-first row `avatarheal` -> flagAvatarHeal (AvatarHealFlags.OnKey), absent = 1 (ON); its own tests: AvatarHealTests.ah_the_switch_and_its_row.
using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class SwitchRowTests
{
    private static readonly string[] WantNames = { "mediaautoword", "mediasettings", "mediaresend", "memcollect", "cachetrim", "invskipblock", "unobservedlimit", "netpause", "addagain", "openfail", "pushrow", "agentlook", "agentformat", "agentfield", "everythread", "agentthreads", "phonefont", "seennow", "agentwork", "albumgeo", "avatarheal" };
    private static readonly string[] WantKeys = { "flagMediaAutoWord", "flagMediaSettingsWord", "flagMediaWordResend", "flagMemCollect", "flagCacheTrim", "flagInvSkipBlock", "flagUnobservedRateLimit", "flagNetPause", "flagAddAgain", "flagOpenFail", "flagPushRow", "flagAgentLook", "flagAgentFormat", "flagAgentField", "flagEveryThread", "flagAgentThreads", "flagPhoneFont", "flagSeenNow", "flagAgentWork", "flagD2AlbumGeo", "flagAvatarHeal" };

    /** The DevPage branch's store decision, word for word: dev mode on, a name of the table, a tail of exactly "0" / "1". */
    private static bool apply(bool devMode, string? url)
    {
        if (!SwitchRowRules.devSwitchVerb(url, out string key, out string tail)) return false;
        if (devMode && S16PassRules.parseFlagTail(tail, out int value))
        {
            Preferences.Default.Set(key, value);
            return true;
        }
        return false;
    }

    /** DevPage's reader, word for word: the stored int, absent = NetPauseFlags.rowAbsent (1, the netpause row 0). */
    private static int devRead(string k) => Preferences.Default.Get(k, NetPauseFlags.rowAbsent(k));

    /** Runs `body` with the twenty-one keys absent, then puts back what the store held before. */
    private static void withCleanKeys(Action body)
    {
        var d = Preferences.Default.d;
        var kept = new Dictionary<string, string>();
        foreach (string k in WantKeys) { if (d.TryGetValue(k, out var v)) kept[k] = v; d.Remove(k); }
        try { body(); }
        finally
        {
            foreach (string k in WantKeys) d.Remove(k);
            foreach (var kv in kept) d[kv.Key] = kv.Value;
        }
    }

    [TestMethod]
    public void table_order_and_keys()
    {
        Assert.AreEqual(string.Join(",", WantNames), string.Join(",", SwitchRowRules.Rows.Select(r => r.Name)), "the names in the contract's order");
        Assert.AreEqual(string.Join(",", WantKeys), string.Join(",", SwitchRowRules.Rows.Select(r => r.Key)), "the keys in the same order");
        Assert.AreEqual(MediaAutoFlags.AutoWordKey + "," + MediaWordFlags.SettingsWordKey + "," + MediaWordFlags.ResendKey + ","
            + MemoryFlags.MemCollectKey + "," + MemoryFlags.CacheTrimKey + "," + MemoryFlags.InvSkipBlockKey + "," + UnobservedFlags.RateLimitKey + "," + NetPauseFlags.PauseKey + "," + AddAgainFlags.OnKey + "," + OpenFailFlags.OnKey + "," + PushRowFlags.OnKey + "," + AgentLookFlags.OnKey + "," + AgentFormatFlags.OnKey + "," + AgentFieldFlags.OnKey + "," + EveryThreadFlags.OnKey + "," + AgentThreadFlags.OnKey + "," + PhoneFontFlags.OnKey + "," + SeenNowFlags.Key + "," + AgentWorkFlags.WorkKey + "," + AlbumGeoFlags.Key + "," + AvatarHealFlags.OnKey, string.Join(",", SwitchRowRules.Rows.Select(r => r.Key)),
            "the keys are the switch consts");
        foreach (string n in SwitchRowRules.Rows.Select(r => r.Name))
        {
            Assert.IsFalse(Array.IndexOf(SafetyRules.DevSwitchNames, n) >= 0 || Array.IndexOf(PerfB1Rules.DevSwitchNames, n) >= 0,
                n + " is no name of another devflash family");
        }
    }

    [TestMethod]
    public void every_name_maps_to_its_key()
    {
        for (int i = 0; i < WantNames.Length; i++)
        {
            foreach (string t in new[] { "0", "1" })
            {
                Assert.IsTrue(SwitchRowRules.devSwitchVerb("ixian:devflash:" + WantNames[i] + ":" + t, out string key, out string tail)
                    && key == WantKeys[i] && tail == t, WantNames[i] + ":" + t + " → " + WantKeys[i]);
            }
        }
    }

    [TestMethod]
    public void other_verbs_are_refused()
    {
        foreach (string bad in new[] { "ixian:devflash:mediaauto:1", "ixian:devflash:media:1", "ixian:devflash:mem:0", "ixian:devflash:cache:1",
            "ixian:devflash:mediaautowordx:1", "ixian:devflash:mediaautoword", "ixian:devflash:memcollect", "ixian:devflash:mediagate:1",
            "ixian:devflash:safeappid:0", "ixian:devflash:warmidle:1", "ixian:devflash:candidate:1", "ixian:devflash:MEDIAAUTOWORD:1",
            "ixian:devflash:Memcollect:0", "IXIAN:DEVFLASH:cachetrim:0", "ixian:devflash:netpaus:1", "ixian:devflash:netpausex:1", "ixian:devflash:netpause", "ixian:devflash:NETPAUSE:1", "ixian:devflash:addagai:1", "ixian:devflash:addagainx:1", "ixian:devflash:addagain", "ixian:devflash:ADDAGAIN:1", "ixian:devflash:openfai:1", "ixian:devflash:openfailx:1", "ixian:devflash:openfail", "ixian:devflash:OPENFAIL:1", "ixian:devflash:pushro:1", "ixian:devflash:pushrowx:1", "ixian:devflash:pushrow", "ixian:devflash:agentloo:1", "ixian:devflash:agentlookx:1", "ixian:devflash:agentlook", "ixian:devflash:AGENTLOOK:1", "ixian:devflash:agentforma:1", "ixian:devflash:agentformatx:1", "ixian:devflash:agentformat", "ixian:devflash:AGENTFORMAT:1", "ixian:devflash:agentfiel:1", "ixian:devflash:agentfieldx:1", "ixian:devflash:agentfield", "ixian:devflash:AGENTFIELD:1", "ixian:devflash:phonefon:1", "ixian:devflash:phonefontx:1", "ixian:devflash:phonefont", "ixian:devflash:PHONEFONT:1", "ixian:devflash:seenno:1", "ixian:devflash:seennowx:1", "ixian:devflash:seennow", "ixian:devflash:SEENNOW:1", "ixian:devflash:albumge:1", "ixian:devflash:albumgeox:1", "ixian:devflash:albumgeo", "ixian:devflash:ALBUMGEO:1", "ixian:devflash:avatarhea:1", "ixian:devflash:avatarhealx:1", "ixian:devflash:avatarheal", "ixian:devflash:AVATARHEAL:1", "ixian:devflash:PUSHROW:1", "ixian:devflash:renew:1", "ixian:devflashcachetrim:0", "ixian:cachetrim:0", "cachetrim:0", "" })
        {
            Assert.IsFalse(SwitchRowRules.devSwitchVerb(bad, out string key, out string tail), "refused: '" + bad + "'");
            Assert.IsTrue(key == "" && tail == "", "a refused verb gives key '' and tail '' ('" + bad + "')");
        }
        Assert.IsFalse(SwitchRowRules.devSwitchVerb(null, out string nk, out string nt) || nk != "" || nt != "", "null → refused");
        // the tail is handed on unchanged; parseFlagTail (the DevPage test) accepts exactly "0" / "1"
        foreach (string t in new[] { "", "01", "1 ", " 0", "2", "-1", "10", "true", "0:1" })
        {
            Assert.IsTrue(SwitchRowRules.devSwitchVerb("ixian:devflash:invskipblock:" + t, out string key, out string tail)
                && key == "flagInvSkipBlock" && tail == t, "the tail '" + t + "' is passed on");
            Assert.IsFalse(S16PassRules.parseFlagTail(tail, out _), "…and parseFlagTail refuses '" + t + "'");
        }
    }

    [TestMethod]
    public void store_only_in_dev_mode_with_a_good_tail()
    {
        withCleanKeys(() =>
        {
            var d = Preferences.Default.d;
            Assert.IsFalse(apply(false, "ixian:devflash:memcollect:0"), "dev mode off → nothing stored");
            Assert.IsFalse(apply(true, "ixian:devflash:memcollect:2"), "a bad tail → nothing stored");
            Assert.IsFalse(apply(true, "ixian:devflash:memcollectx:0"), "an unknown name → nothing stored");
            Assert.IsFalse(apply(true, null), "null → nothing stored");
            foreach (string k in WantKeys) Assert.IsFalse(d.ContainsKey(k), k + " is still absent");
            for (int i = 0; i < WantNames.Length; i++)
            {
                Assert.IsTrue(apply(true, "ixian:devflash:" + WantNames[i] + ":0"), WantNames[i] + ":0 stored in dev mode");
                Assert.AreEqual(0, Preferences.Default.Get(WantKeys[i], 1), WantKeys[i] + " = 0");
            }
            Assert.IsTrue(apply(true, "ixian:devflash:mediaresend:1"), "mediaresend:1 stored");
            Assert.AreEqual(1, Preferences.Default.Get("flagMediaWordResend", 0), "flagMediaWordResend = 1, only that key");
            Assert.AreEqual("0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0", SwitchRowRules.positionsArg(devRead), "the echo reads the stored values");
            Assert.IsTrue(apply(true, "ixian:devflash:netpause:1"), "netpause:1 stored");
            Assert.AreEqual("0,0,1,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0", SwitchRowRules.positionsArg(devRead), "the netpause row ON");
        });
    }

    [TestMethod]
    public void positions_argument()
    {
        withCleanKeys(() =>
        {
            Assert.AreEqual("1,1,1,1,1,1,1,0,1,1,0,1,1,1,1,1,1,1,1,1,1", SwitchRowRules.positionsArg(devRead), "all absent → 1 each, the netpause row 0 (default OFF), the addagain, openfail, agentlook, agentformat, agentfield, phonefont, seennow, agentwork, albumgeo and avatarheal rows 1 (default ON), the pushrow row 0 (default OFF)");
            Assert.AreEqual("1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1", SwitchRowRules.positionsArg(k => Preferences.Default.Get(k, 1)), "a reader with absent = 1 → 1 each");
            Preferences.Default.Set("flagMediaAutoWord", 0);
            Preferences.Default.Set("flagMediaWordResend", 7);
            Preferences.Default.Set("flagCacheTrim", 0);
            Preferences.Default.Set("flagInvSkipBlock", -1);
            Assert.AreEqual("0,1,1,1,0,1,1,0,1,1,0,1,1,1,1,1,1,1,1,1,1", SwitchRowRules.positionsArg(devRead), "mixed: a stored 0 → 0, anything else (7, -1, absent) → 1, in the table order");
        });
        // the Developer row of a default-OFF switch (netpause) shows ON on a throwing store while the switch itself is OFF: a dev-only display gap, recorded
        Assert.AreEqual("1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1", SwitchRowRules.positionsArg(k => throw new InvalidOperationException("store")), "a store that throws → 1 each");
        Assert.AreEqual("0,1,0,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0", SwitchRowRules.positionsArg(k => k == "flagMediaSettingsWord" || k == "flagMemCollect" || k == "flagInvSkipBlock" ? throw new InvalidOperationException("store") : 0),
            "a read that throws → 1 for that key only");
        Assert.AreEqual("1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1", SwitchRowRules.positionsArg(null), "no reader → 1 each (the default before the read)");
    }

    [TestMethod]
    public void unobservedlimit_row()
    {
        Assert.IsTrue(SwitchRowRules.devSwitchVerb("ixian:devflash:unobservedlimit:0", out string key, out string tail)
            && key == "flagUnobservedRateLimit" && key == UnobservedFlags.RateLimitKey && tail == "0", "unobservedlimit:0 → flagUnobservedRateLimit, tail 0");
        Assert.IsTrue(SwitchRowRules.devSwitchVerb("ixian:devflash:unobservedlimit:1", out key, out tail) && key == "flagUnobservedRateLimit" && tail == "1", "unobservedlimit:1 → tail 1");
        foreach (string bad in new[] { "ixian:devflash:unobserved:0", "ixian:devflash:unobservedlimitx:0", "ixian:devflash:unobservedlimit", "ixian:devflash:UNOBSERVEDLIMIT:0" })
        {
            Assert.IsFalse(SwitchRowRules.devSwitchVerb(bad, out string k2, out string t2) || k2 != "" || t2 != "", "refused: '" + bad + "'");
        }
        Assert.AreEqual(6, Array.FindIndex(SwitchRowRules.Rows, r => r.Name == "unobservedlimit"), "the seventh row: the 7th digit of the positions argument");
    }

    [TestMethod]
    public void eight_rows_devpage_reader_absent()
    {
        // merge train 5: DevPage's reader over the merged table — an absent key shows the switch's own default: ON for the seven
        // rows whose switch is absent = ON (unobservedlimit included, as idlefix says), OFF only for netpause (default OFF)
        // renewkeys: nine rows now; the ninth, addagain, is absent = ON like the seven
        // honesttick: ten rows now; the tenth, openfail, is absent = ON like the seven
        Assert.AreEqual(21, SwitchRowRules.Rows.Length, "twenty-one rows (openfail tenth, pushrow eleventh, agentlook twelfth, agentformat thirteenth, agentfield fourteenth, everythread fifteenth, agentthreads sixteenth, phonefont seventeenth, seennow eighteenth, agentwork nineteenth, albumgeo twentieth, avatarheal twenty-first)");
        Assert.AreEqual(9, Array.FindIndex(SwitchRowRules.Rows, r => r.Name == "openfail" && r.Key == OpenFailFlags.OnKey), "openfail is the 10th row");
        Assert.AreEqual(8, Array.FindIndex(SwitchRowRules.Rows, r => r.Name == "addagain" && r.Key == AddAgainFlags.OnKey), "addagain is the 9th row");
        Assert.AreEqual(6, Array.FindIndex(SwitchRowRules.Rows, r => r.Name == "unobservedlimit" && r.Key == UnobservedFlags.RateLimitKey), "unobservedlimit is the 7th row");
        Assert.AreEqual(7, Array.FindIndex(SwitchRowRules.Rows, r => r.Name == "netpause" && r.Key == NetPauseFlags.PauseKey), "netpause is the 8th row");
        for (int i = 0; i < SwitchRowRules.Rows.Length; i++)
        {
            Assert.AreEqual(SwitchRowRules.Rows[i].Name == "netpause" || SwitchRowRules.Rows[i].Name == "pushrow" ? 0 : 1, NetPauseFlags.rowAbsent(SwitchRowRules.Rows[i].Key), SwitchRowRules.Rows[i].Name + ": its absent value");
        }
        withCleanKeys(() =>
        {
            string[] got = SwitchRowRules.positionsArg(devRead).Split(',');
            Assert.AreEqual(21, got.Length, "one digit per row");
            for (int i = 0; i < got.Length; i++)
            {
                Assert.AreEqual(SwitchRowRules.Rows[i].Name == "netpause" || SwitchRowRules.Rows[i].Name == "pushrow" ? "0" : "1", got[i], SwitchRowRules.Rows[i].Name + " absent → its digit");
            }
            Assert.AreEqual("1", got[6], "the absent unobservedlimit row shows ON");
        });
    }
}
