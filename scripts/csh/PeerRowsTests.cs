using System;
using System.Collections.Generic;
using System.IO;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI.Meta;

/* The three sets of chat rows (SAppDeclines, SAppJoins, SVoicePlayed) are one class, SPeerRows. These tests hold what a
 * device already has: the key of each set, where its string lives, and the string itself, byte for byte.
 * The whole table "case -> what happens", against the classes of before: scripts/pins-clean1/storetrace-run.mjs (by hand). */
[TestClass]
public class PeerRowsTests
{
    static Microsoft.Maui.Storage.Preferences P => Microsoft.Maui.Storage.Preferences.Default;
    static string dir = "";

    static void fresh()
    {
        dir = Path.Combine(Path.GetTempPath(), "csh-peerrows-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(dir);
        SLocalOnlyStore.folder = () => dir;
        SLocalOnlyStore.resetForTests();
        P.d.Clear();
        SAppDeclines.clearAll(); SAppJoins.clearAll(); SVoicePlayed.clearAll();
        SLocalOnlyStore.flush();
    }

    // the next read parses what is stored, as after a start of the app
    static void restart()
    {
        SLocalOnlyStore.flush();
        SLocalOnlyStore.resetForTests();
        SAppDeclines.resetCacheForTest(); SAppJoins.resetCacheForTest(); SVoicePlayed.resetCacheForTest();
    }

    static string file() { SLocalOnlyStore.flush(); string p = SLocalOnlyStore.path(); return File.Exists(p) ? File.ReadAllText(p) : ""; }

    [TestMethod]
    public void a_file_of_an_older_version_is_read_and_goes_on_in_the_same_form()
    {
        fresh();
        File.WriteAllText(SLocalOnlyStore.path(), "{\"app_joins\":\"L|01,M|02\",\"voice_played\":\"L|0a\"}");
        restart();
        Assert.IsTrue(SAppJoins.has("L", "01") && SAppJoins.has("M", "02") && SVoicePlayed.has("L", "0A"), "the rows of the old file are there");
        Assert.IsFalse(SAppJoins.has("L", "0a") || SVoicePlayed.has("L", "01"), "each set reads its own key");
        Assert.IsTrue(SAppJoins.add("N", "03") && SVoicePlayed.add("N", "0B"), "two new rows");
        Assert.AreEqual("L|01,M|02,N|03", SLocalOnlyStore.get("app_joins"), "the joined rows: the old string and the new entry behind it");
        Assert.AreEqual("L|0a,N|0b", SLocalOnlyStore.get("voice_played"), "the played clips: the same form");
        Assert.IsTrue(file().Contains("\"app_joins\":\"L|01,M|02,N|03\"") && file().Contains("\"voice_played\":\"L|0a,N|0b\""), "…and so it stands in the file");
        Assert.AreEqual(0, P.d.Count, "nothing of the two goes into the preferences");
    }

    [TestMethod]
    public void a_preference_of_an_older_version_moves_into_the_local_only_file()
    {
        fresh();
        P.d["app_declines"] = "A|aa,B|bb";
        P.d["app_joins"] = "A|01";
        P.d["voice_played"] = " A|0a , junk,B|0b";
        SAppDeclines.resetCacheForTest(); SAppJoins.resetCacheForTest(); SVoicePlayed.resetCacheForTest();
        Assert.IsTrue(SAppDeclines.has("A", "AA") && SAppDeclines.has("B", "bb"), "the declined rows are read from the preference, one time");
        Assert.IsTrue(SAppJoins.has("A", "01") && SVoicePlayed.has("A", "0a") && SVoicePlayed.has("B", "0b"), "the other two as well");
        Assert.AreEqual(0, P.d.Count, "…and no preference is left: they moved to the local-only file");
        Assert.IsTrue(File.ReadAllText(SLocalOnlyStore.path()).Contains("\"app_declines\":\"A|aa,B|bb\""), "the file has them at once, before the preference goes");
        Assert.AreEqual("A|01", SLocalOnlyStore.get("app_joins"), "moved as it was");
        Assert.AreEqual(" A|0a , junk,B|0b", SLocalOnlyStore.get("voice_played"), "moved as it was, also a part that does not parse");
        Assert.IsTrue(SAppDeclines.add("C", "CC") && SAppJoins.add("C", "02") && SVoicePlayed.add("C", "0C"), "one new row each");
        Assert.AreEqual("A|aa,B|bb,C|cc", SLocalOnlyStore.get("app_declines"), "the declined rows in the file");
        Assert.AreEqual(0, P.d.Count, "nothing goes into the preferences again");
        Assert.AreEqual("A|01,C|02", SLocalOnlyStore.get("app_joins"), "the joined rows in the file");
        Assert.AreEqual("A|0a,B|0b,C|0c", SLocalOnlyStore.get("voice_played"), "a write keeps only the parts that parse");
        restart();
        Assert.IsTrue(SAppJoins.has("C", "02") && SVoicePlayed.has("C", "0c") && SAppDeclines.has("C", "cc"), "all three after a restart");
    }

    [TestMethod]
    public void an_old_list_is_not_lost_when_the_file_cannot_be_written()
    {
        fresh();
        P.d["app_declines"] = "A|aa";
        SLocalOnlyStore.folder = () => Path.Combine(dir, "not there");
        SLocalOnlyStore.resetForTests(); SAppDeclines.resetCacheForTest();
        Assert.IsTrue(SAppDeclines.has("A", "aa") && P.d.ContainsKey("app_declines"), "it is read, and the preference stays");
        SLocalOnlyStore.folder = () => dir;
        SLocalOnlyStore.resetForTests(); SAppDeclines.resetCacheForTest();
        Assert.IsTrue(SAppDeclines.has("A", "aa") && !P.d.ContainsKey("app_declines"), "the next start moves it");
    }

    [TestMethod]
    public void the_three_sets_share_no_entry_and_a_wipe_of_one_leaves_the_others()
    {
        fresh();
        SAppDeclines.add("P", "aa"); SAppJoins.add("P", "bb"); SVoicePlayed.add("P", "cc");
        Assert.IsTrue(SAppDeclines.has("P", "aa") && !SAppDeclines.has("P", "bb") && !SAppDeclines.has("P", "cc"), "declined");
        Assert.IsTrue(SAppJoins.has("P", "bb") && !SAppJoins.has("P", "aa") && !SAppJoins.has("P", "cc"), "joined");
        Assert.IsTrue(SVoicePlayed.has("P", "cc") && !SVoicePlayed.has("P", "aa") && !SVoicePlayed.has("P", "bb"), "played");
        SAppJoins.clearAll();
        Assert.IsTrue(SAppDeclines.has("P", "aa") && !SAppJoins.has("P", "bb") && SVoicePlayed.has("P", "cc"), "a wipe of one set");
        SAppDeclines.clear("P");
        Assert.IsTrue(!SAppDeclines.has("P", "aa") && SVoicePlayed.has("P", "cc") && SLocalOnlyStore.get("app_declines") == "", "a contact that leaves one set");
        var many = new List<string>(); for (int i = 0; i < SAppDeclines.CAP + 2; i++) { SAppDeclines.add("Q", i.ToString("x4")); many.Add("Q|" + i.ToString("x4")); }
        Assert.AreEqual(SPeerRows.serialize(many, SAppDeclines.CAP), SLocalOnlyStore.get("app_declines"), "at the cap the oldest entries go, in the set and in the string");
        Assert.IsTrue(!SAppDeclines.has("Q", "0001") && SAppDeclines.has("Q", "0002"), "…the same in memory");
    }
}
