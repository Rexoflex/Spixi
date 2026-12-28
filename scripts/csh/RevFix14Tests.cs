// revfix14 (P185), EXECUTED on the real files.
// MUTE: SNotificationPrefs.shouldDisplayRawPush with and without the contact list (Core's list is a stub: `gone` = nobody is found, `contactsLoaded` = it was loaded).
// FILES: what stands in the user folder × Delete account (WipeRest, S20GRules.keptFolders) × Create over and Restore over an old account (RestoreMoves). The table
//   is `Table` below; each cell is one line of a test.
// NOT here (MAUI): the order inside SettingsPage.wipeEverything and the call sites (scripts/pins-revfix14/a-cs.mjs); Android's own push service.
// DELIBERATE BREAKS: scripts/pins-revfix14/breaks.mjs.
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using IXICore.Streaming;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;
using SPIXI.Meta;

[TestClass]
public class RevFix14Tests
{
    /* ---- a push in a process with, and without, the contact list ---- */
    const string Ana = "AnaAddress", Bob = "BobAddress";
    static bool shows(string? fa, bool listLoaded, Friend? inList = null)
    {
        try
        {
            FriendList.gone = inList == null; FriendList.one = inList; FriendList.contactsLoaded = listLoaded;
            return SNotificationPrefs.shouldDisplayRawPush(fa);
        }
        finally { FriendList.gone = false; FriendList.one = null; FriendList.contactsLoaded = true; }
    }
    static void muted(string who, Action test)
    {
        SNotificationPrefs.setContactMuted(who, true);
        try { test(); } finally { SNotificationPrefs.setContactMuted(who, false); }
    }
    static Friend friend(string who, FriendType type = FriendType.Normal) => new Friend { walletAddress = new IXICore.Address(who), type = type };

    [TestMethod]
    public void with_no_contact_list_the_stored_mute_of_the_address_decides()
    {
        muted(Ana, () =>
        {
            Assert.IsFalse(shows(Ana, false), "muted, the list was never loaded: silent (a group message of the same person too, ruling 3277)");
            Assert.IsTrue(shows(Bob, false), "an address with no stored mute shows its row");
            Assert.IsTrue(shows(null, false) && shows("", false), "a push with no sender shows");
        });
        Assert.IsTrue(shows(Ana, false), "the mute was taken back");
    }

    [TestMethod]
    public void with_the_list_loaded_nothing_changes()
    {
        muted(Ana, () =>
        {
            Assert.IsFalse(shows(Ana, true, friend(Ana)), "a muted 1:1");
            Assert.IsTrue(shows(Ana, true), "a new account with no contact: its list is loaded and empty, so the sender is a stranger, not a muted contact");
            Assert.IsTrue(shows(Ana, true, friend(Ana, FriendType.Group)), "the mute of an address never silences a group");
        });
        Assert.IsTrue(shows(Ana, true, friend(Ana)) && shows(Bob, true), "not muted, and unknown");
    }

    [TestMethod]
    public void the_master_and_a_declined_sender_decide_as_before_without_the_list()
    {
        SRequestIgnore.add(Bob);
        try { Assert.IsFalse(shows(Bob, false), "declined"); Assert.IsFalse(shows(Bob, true)); } finally { SRequestIgnore.remove(Bob); }
        SNotificationPrefs.notificationsEnabled = false;
        try { Assert.IsFalse(shows(Bob, false)); } finally { SNotificationPrefs.notificationsEnabled = true; }
    }

    /* ---- the files of an account ---- */
    const string W = "wallet.ixi", Copy = "wallet.ixi.4oldAcct.bak", Older = "wallet.ixi.3firstOn.bak", Side = "wallet.ixi.before-change", Backup = "spixi.account.backup.ixi";
    const string Stays = "stays", Aside = "aside", Gone = "gone";
    /* file: { Delete account, Create over, Restore over }. What Delete account takes in other steps of the wipe (Acc, account.ixi, the picture of the user: Core and SettingsPage) is
       not in its column. `stays` of the last backup file at Create / Restore: until the next start (the constructor of Node). */
    static readonly Dictionary<string, (string wipe, string create, string restore)> Table = new Dictionary<string, (string, string, string)>
    {
        [W] = (Gone, Aside, Aside), [Copy] = (Gone, Aside, Aside), [Older] = (Gone, Aside, Aside), [Side] = (Gone, Aside, Aside),
        ["account.ixi"] = ("", Aside, Aside), ["Acc/C1/account.ixi"] = ("", Aside, Aside), ["html/Avatars/avatar.jpg"] = ("", Aside, Aside),
        [Backup] = (Gone, Stays, Stays), ["avatar.jpg"] = (Gone, Stays, Stays), [W + ".tmp"] = (Gone, Stays, Stays), [W + ".tmp.zip"] = (Gone, Stays, Stays),
        // not ours, or not of this pattern, or not in this folder
        ["wallet.ixi.bak"] = (Stays, Stays, Stays), ["my-wallet.ixi.4oldAcct.bak"] = (Stays, Stays, Stays), ["wallet.ixi.4oldAcct.bak.txt"] = (Stays, Stays, Stays), ["notes.bak"] = (Stays, Stays, Stays),
        ["mine/wallet.ixi.4oldAcct.bak"] = (Stays, Stays, Stays), ["other.json"] = (Stays, Stays, Stays),
    };

    sealed class Dev : IDisposable
    {
        public readonly string user = Path.Combine(Path.GetTempPath(), "rf14-" + Guid.NewGuid().ToString("N"));
        public string tmp => Path.Combine(user, "tmp_zip");
        public string stash => Path.Combine(user, "tmp_restore_prev");
        public string avatar => at("html/Avatars/avatar.jpg");
        public List<string> failed = new List<string>();
        public Dev() { foreach (string f in Table.Keys) put(at(f), "old " + f); }
        public string at(string f) => Path.Combine(user, f);
        public static void put(string path, string text) { Directory.CreateDirectory(Path.GetDirectoryName(path)!); File.WriteAllText(path, text); }
        public string read(string f) => File.Exists(at(f)) ? File.ReadAllText(at(f)) : "-";
        /** What goes in: a new account (its wallet, with the copy that Core made in the scratch folder) or a whole backup. */
        public void incoming(bool restore)
        {
            put(Path.Combine(tmp, W), "new wallet");
            if (!restore) { put(Path.Combine(tmp, "wallet.ixi.5newAcct.bak"), "new wallet"); return; }
            put(Path.Combine(tmp, "Acc/N1/account.ixi"), "new contact"); put(Path.Combine(tmp, "account.ixi"), "new account"); put(Path.Combine(tmp, "own_avatar.jpg"), "new picture");
        }
        public RestoreMoves.Result over() => RestoreMoves.apply(RestoreMoves.plan(tmp, user, avatar, W, true), stash, true, out _);
        public bool undo() => RestoreMoves.undoInterrupted(user, stash, avatar, W);
        /** Delete account, in the order of SettingsPage.wipeEverything (pin d2 holds it). */
        public void wipe(bool walletGoes = true)
        {
            WipeRest.namedFiles(user, W, failed.Add);
            if (Directory.Exists(stash)) Directory.Delete(stash, true);
            foreach (string kept in S20GRules.keptFolders(user)) Directory.Delete(kept, true);
            if (walletGoes) File.Delete(at(W));
            WipeRest.walletCopies(user, W, failed.Add);
        }
        public void Dispose() { try { Directory.Delete(user, true); } catch (Exception) { } }
    }

    [TestMethod]
    public void delete_account_takes_each_file_beside_the_wallet_file_and_no_other()
    {
        using var d = new Dev();
        d.wipe();
        foreach (var (f, want) in Table) if (want.wipe != "") Assert.AreEqual(want.wipe == Gone ? "-" : "old " + f, d.read(f), f);
        Assert.AreEqual(0, d.failed.Count);
        d.wipe();
        Assert.AreEqual(0, d.failed.Count, "nothing there is no failure");
    }

    [TestMethod]
    public void a_new_account_and_a_restore_put_the_old_account_aside_with_its_copies()
    {
        foreach (bool restore in new[] { false, true })
        {
            using var d = new Dev();
            d.incoming(restore);
            Assert.AreEqual(RestoreMoves.Result.Done, d.over());
            string kept = RestoreMoves.keepPrevious(d.stash, d.user, new DateTime(2026, 12, 28, 1, 2, 3, DateTimeKind.Local), out _)!;
            foreach (var (f, want) in Table)
            {
                string cell = restore ? want.restore : want.create, why = (restore ? "Restore over · " : "Create over · ") + f;
                string aside = Path.Combine(kept, f.StartsWith("html/") ? "avatar.jpg" : f);
                Assert.AreEqual(cell == Aside, File.Exists(aside) && File.ReadAllText(aside) == "old " + f, why + " · aside");
                Assert.AreEqual(cell == Stays, d.read(f) == "old " + f, why + " · in its place");
            }
            Assert.AreEqual("new wallet", d.read(W));
            Assert.AreEqual(0, RestoreMoves.walletCopies(d.user, W).Length, "no copy of the old account beside the new wallet; Core makes the one of the new account");
            Dev.put(d.at("wallet.ixi.5newAcct.bak"), "new wallet");
            d.wipe();
            Assert.AreEqual(0, RestoreMoves.walletCopies(d.user, W).Length, "Delete account after it: the copy of the new account goes");
            Assert.IsFalse(Directory.Exists(kept), "and what was put aside");
        }
    }

    [TestMethod]
    public void while_the_wallet_file_is_there_none_of_cores_copies_goes()
    {
        using var d = new Dev();
        d.wipe(walletGoes: false);
        Assert.AreEqual("old " + W + "|old " + Copy + "|old " + Older, d.read(W) + "|" + d.read(Copy) + "|" + d.read(Older));
    }

    [TestMethod]
    public void a_file_that_is_held_stops_no_other_one_and_only_its_type_is_told()
    {
        foreach (string held in new[] { Copy, Older, Backup, "avatar.jpg", Side })
        {
            using var d = new Dev();
            WipeRest.beforeDelete = p => { if (Path.GetFileName(p) == held) throw new IOException("held: " + p); };
            try { d.wipe(); } finally { WipeRest.beforeDelete = null; }
            string[] left = Table.Where(t => t.Value.wipe == Gone && d.read(t.Key) != "-").Select(t => t.Key).ToArray();
            Assert.AreEqual(held, string.Join(",", left), "only the held file is left");
            Assert.AreEqual("IOException", string.Join(",", d.failed), held);
        }
        List<string> failed = new List<string>();
        WipeRest.walletCopies(Path.Combine(Path.GetTempPath(), "rf14-none"), W, failed.Add);
        Assert.AreEqual(0, failed.Count, "no folder is no failure");
    }

    [TestMethod]
    public void a_replace_that_fails_or_is_cut_off_at_any_step_gives_the_old_copies_back()
    {
        int steps; using (var d = new Dev()) { d.incoming(true); steps = RestoreMoves.plan(d.tmp, d.user, d.avatar, W, true).Count; }
        Assert.AreEqual(7, steps, "contacts, account file, picture, side file, two copies, and the wallet file last");
        foreach (bool restore in new[] { false, true })
            for (int s = 0; s < steps; s++)
            {
                string why = (restore ? "restore" : "create") + " step " + s;
                using (var d = new Dev())   // a failure: rolled back at once
                {
                    d.incoming(restore);
                    RestoreMoves.beforeMove = i => { if (i == s) throw new IOException(); };
                    try { Assert.AreEqual(RestoreMoves.Result.Failed, d.over(), why); } finally { RestoreMoves.beforeMove = null; }
                    foreach (string f in Table.Keys) Assert.AreEqual("old " + f, d.read(f), why + " · " + f);
                    Assert.IsFalse(Directory.Exists(d.stash), why);
                }
                using (var d = new Dev()) using (var cut = new Dev())   // the process ends before step s, then the next launch page
                {
                    d.incoming(restore); Directory.Delete(cut.user, true);
                    RestoreMoves.beforeMove = i => { if (i == s) copyTree(d.user, cut.user); };
                    try { d.over(); } finally { RestoreMoves.beforeMove = null; }
                    cut.undo();
                    foreach (string f in Table.Keys) Assert.AreEqual("old " + f, cut.read(f), why + " cut off · " + f);
                    Assert.IsFalse(cut.undo(), why + ": a second start has nothing to do");
                }
            }
    }
    static void copyTree(string a, string b)
    {
        foreach (string x in Directory.GetDirectories(a, "*", SearchOption.AllDirectories)) Directory.CreateDirectory(x.Replace(a, b));
        foreach (string x in Directory.GetFiles(a, "*", SearchOption.AllDirectories)) File.Copy(x, x.Replace(a, b));
    }

    [TestMethod]
    public void a_backup_that_brings_such_a_file_gets_it_nowhere()
    {
        using var d = new Dev();
        d.incoming(true);
        Dev.put(Path.Combine(d.tmp, Copy), "crafted"); Dev.put(Path.Combine(d.tmp, "wallet.ixi.6crafted.bak"), "crafted");
        Assert.AreEqual(RestoreMoves.Result.Done, d.over());
        Assert.AreEqual(0, RestoreMoves.walletCopies(d.user, W).Length);
        Assert.AreEqual("old " + Copy, File.ReadAllText(Path.Combine(d.stash, Copy)));
        Assert.IsFalse(File.Exists(Path.Combine(d.stash, "wallet.ixi.6crafted.bak")));

        // the name of the old copy in other letters, and a stop before the last step: the old copy keeps its name and comes back
        using var a = new Dev(); using var cut = new Dev(); Directory.Delete(cut.user, true);
        a.incoming(true); Dev.put(Path.Combine(a.tmp, Copy.ToUpperInvariant().Replace("WALLET.IXI", W).Replace("BAK", "bak")), "crafted");
        int last = RestoreMoves.plan(a.tmp, a.user, a.avatar, W, true).Count - 1;
        RestoreMoves.beforeMove = i => { if (i == last) copyTree(a.user, cut.user); };
        try { a.over(); } finally { RestoreMoves.beforeMove = null; }
        cut.undo();
        Assert.AreEqual("old " + Copy, cut.read(Copy));
        Assert.AreEqual("old " + Copy, File.ReadAllText(Path.Combine(a.stash, Copy)));
    }
}
