// memlean L2 · CacheTrim (P130; switch MemoryFlags.CacheTrim) — EXECUTED: the REAL Spixi/Utils/CacheTrimRules.cs:
//   · CacheTrimRules.drops: every level the system sends (5 10 15 20 40 60 80) with the switch on and off;
//   · CacheTrimRules.keepShell: chat.html and index.html kept, every other shell of Spixi/Resources/Raw/html/*.html dropped,
//     null / "" / a case variant dropped (ordinal).
// NOT executed here: SharedItem.withoutThumb (SharedItems.cs: the class carries a Core FriendMessage field, so the file does not
// compile in this harness) and SpixiContentPage.cacheTrim / SingleChatPage.dropThumbs (MAUI-bound) — the source pin
// scripts/pins-memlean/b-cachetrim.mjs holds them.
// DELIBERATE BREAKS (#802; each ONE mutation of a full copy, `node scripts/run-csh.mjs`, the red tests in brackets):
//   c1  CacheTrimRules.drops `level >= TrimRules.Background` → `level >= 20`
//       [cachetrim_below_background_drops_nothing: "level 20 (UI_HIDDEN / RUNNING_*): nothing"];
//   c2  CacheTrimRules.drops `flagOn &&` → `true &&` [cachetrim_switch_off_drops_nothing];
//   c3  CacheTrimRules.keepShell `file == KeepHome` → `file == KeepChat` [cachetrim_keeps_chat_and_home];
//   c4  CacheTrimRules.keepShell `file == KeepChat ||` → `file?.ToLowerInvariant() == KeepChat ||` [cachetrim_keep_is_ordinal];
//   c5  CacheTrimRules.keepShell `file == KeepHome` → `file != KeepChat` [cachetrim_drops_every_other_shell, cachetrim_keep_is_ordinal].
using System;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class CacheTrimTests
{
    private static readonly string[] OtherShells =
    {
        "app_details.html", "app_new.html", "call.html", "contact_details.html", "contact_new.html", "contributors.html",
        "dev.html", "downloads.html", "empty_detail.html", "intro.html", "lock.html", "scan.html", "settings.html",
        "settings_backup.html", "settings_encryption.html", "wallet_sent.html",
    };

    [TestMethod]
    public void cachetrim_below_background_drops_nothing()
    {
        foreach (int level in new[] { 5, 10, 15, 20 })
        {
            Assert.IsFalse(CacheTrimRules.drops(true, level), "level " + level + " (UI_HIDDEN / RUNNING_*): nothing");
        }
    }

    [TestMethod]
    public void cachetrim_background_and_above_drop()
    {
        foreach (int level in new[] { 40, 60, 80 })
        {
            Assert.IsTrue(CacheTrimRules.drops(true, level), "level " + level + ", switch on: the caches go");
        }
        Assert.AreEqual(40, TrimRules.Background, "the threshold is TrimRules.Background");
    }

    [TestMethod]
    public void cachetrim_switch_off_drops_nothing()
    {
        foreach (int level in new[] { 5, 10, 15, 20, 40, 60, 80 })
        {
            Assert.IsFalse(CacheTrimRules.drops(false, level), "switch off, level " + level);
        }
    }

    [TestMethod]
    public void cachetrim_keeps_chat_and_home()
    {
        Assert.IsTrue(CacheTrimRules.keepShell("chat.html"), "chat.html: the costly one to localize again");
        Assert.IsTrue(CacheTrimRules.keepShell("index.html"), "index.html: the home page");
    }

    [TestMethod]
    public void cachetrim_drops_every_other_shell()
    {
        Assert.AreEqual(16, OtherShells.Length, "18 shells in Spixi/Resources/Raw/html, 2 kept");
        foreach (string f in OtherShells)
        {
            Assert.IsFalse(CacheTrimRules.keepShell(f), f + ": dropped at a trim");
        }
    }

    [TestMethod]
    public void cachetrim_keep_is_ordinal()
    {
        Assert.IsFalse(CacheTrimRules.keepShell(null), "null");
        Assert.IsFalse(CacheTrimRules.keepShell(""), "empty");
        Assert.IsFalse(CacheTrimRules.keepShell("CHAT.HTML"), "ordinal: another case is another key");
        Assert.IsFalse(CacheTrimRules.keepShell("Index.html"), "ordinal: another case is another key");
        Assert.IsFalse(CacheTrimRules.keepShell("html/chat.html"), "the key is the bare file name");
    }
}
