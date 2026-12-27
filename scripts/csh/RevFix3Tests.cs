// revfix3 (P168): the files of an account that is on the device, on real temporary folders.
// REPLACE (RestoreMoves with replaceWallet, S20GRules.oldAccountOnDevice, undoInterrupted): a caller that asked puts the old wallet file, contacts,
//   account file, own avatar and the side file of a password change aside; every failure and every cut-off run leaves the old account whole.
// PASSWORD (WalletPassChange): the change is confirmed from the disk; every failure ends with the file and the memory as before.
// The whole way through the pages and Ixian-Core, with a fault at each file call: scripts/pins-revfix3/flow-run.mjs (by hand).
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class RevFix3Tests
{
    const string W = "wallet.ixi", Side = "wallet.ixi.before-change";
    static readonly DateTime T = new DateTime(2026, 12, 26, 1, 2, 3, DateTimeKind.Local);
    static string newRoot() { string r = Path.Combine(Path.GetTempPath(), "rf3-" + Guid.NewGuid().ToString("N")); Directory.CreateDirectory(r); return r; }
    static void put(string path, string text) { Directory.CreateDirectory(Path.GetDirectoryName(path)!); File.WriteAllText(path, text); }
    static string read(string path) => File.Exists(path) ? File.ReadAllText(path) : "-";

    sealed class Dev
    {
        public string user = newRoot();
        public string tmp => Path.Combine(user, "tmp_zip");
        public string stash => Path.Combine(user, "tmp_restore_prev");
        public string avatar => Path.Combine(user, "html", "Avatars", "avatar.jpg");
        public string at(params string[] p) => Path.Combine(new[] { user }.Concat(p).ToArray());
        public Dev(bool full = true)
        {
            put(at(W), "old-wallet"); put(at("Acc", "C1", "account.ixi"), "old-contact"); put(at("account.ixi"), "old-account"); put(avatar, "old-avatar");
            put(Path.Combine(tmp, W), "new-wallet");
            if (full) { put(Path.Combine(tmp, "Acc", "N1", "account.ixi"), "new-contact"); put(Path.Combine(tmp, "account.ixi"), "new-account"); put(Path.Combine(tmp, "own_avatar.jpg"), "new-avatar"); }
        }
        public RestoreMoves.Result run(out string? why, bool ask = true, bool keep = true) => RestoreMoves.apply(RestoreMoves.plan(tmp, user, avatar, W, ask), stash, keep, out why);
        public string state() => read(at(W)) + "|" + read(at("Acc", "C1", "account.ixi")) + "|" + read(at("Acc", "N1", "account.ixi")) + "|" + read(at("account.ixi")) + "|" + read(avatar) + "|" + read(at(Side));
        public bool undo() => RestoreMoves.undoInterrupted(user, stash, avatar, W);
    }
    const string OldState = "old-wallet|old-contact|-|old-account|old-avatar|-", NewState = "new-wallet|-|new-contact|new-account|new-avatar|-";

    [TestMethod]
    public void asked_the_old_account_goes_aside_whole_and_the_new_one_is_in_its_place()
    {
        var d = new Dev();
        Assert.AreEqual(RestoreMoves.Result.Done, d.run(out var why), "" + why);
        Assert.AreEqual(NewState, d.state());
        string kept = RestoreMoves.keepPrevious(d.stash, d.user, T, out int n)!;
        Assert.AreEqual(d.at("restore-previous", "20261226-010203"), kept);
        Assert.AreEqual("old-wallet|old-contact|old-account|old-avatar|1", string.Join("|", read(Path.Combine(kept, W)), read(Path.Combine(kept, "Acc", "C1", "account.ixi")), read(Path.Combine(kept, "account.ixi")), read(Path.Combine(kept, "avatar.jpg")), n));
        Assert.AreEqual(1, S20GRules.keptFolders(d.user).Count, "Delete account finds it");
    }

    [TestMethod]
    public void not_asked_the_old_wallet_is_a_conflict_as_before()
    {
        var d = new Dev();
        Assert.AreEqual(RestoreMoves.Result.WalletConflict, d.run(out _, ask: false));
        Assert.AreEqual(OldState, d.state());
        Assert.IsFalse(Directory.Exists(d.stash));
    }

    [TestMethod]
    public void a_new_account_brings_no_contacts_so_none_are_there()
    {
        var d = new Dev(full: false);
        Assert.AreEqual(RestoreMoves.Result.Done, d.run(out _));
        Assert.AreEqual("new-wallet|-|-|-|-|-", d.state());
    }

    [TestMethod]
    public void two_times_in_the_same_second_keep_two_folders()
    {
        var d = new Dev();
        d.run(out _); string a = RestoreMoves.keepPrevious(d.stash, d.user, T, out _)!;
        put(Path.Combine(d.tmp, W), "third-wallet");
        Assert.AreEqual(RestoreMoves.Result.Done, d.run(out _)); string b = RestoreMoves.keepPrevious(d.stash, d.user, T, out _)!;
        Assert.AreEqual(a + "-2", b);
        Assert.AreEqual("old-wallet|new-wallet|third-wallet", read(Path.Combine(a, W)) + "|" + read(Path.Combine(b, W)) + "|" + read(d.at(W)));
    }

    [TestMethod]
    public void a_failure_at_each_step_changes_nothing_and_leaves_no_copy()
    {
        int steps = RestoreMoves.plan("t", "u", "a", W, true).Count;
        Assert.AreEqual(5, steps);
        for (int s = 0; s < steps; s++)
        {
            var d = new Dev(); int at = s; put(d.at(Side), "side");
            RestoreMoves.beforeMove = i => { if (i == at) throw new IOException("step " + at); };
            try { Assert.AreEqual(RestoreMoves.Result.Failed, d.run(out var why), "step " + s); Assert.AreEqual("IOException", why); }
            finally { RestoreMoves.beforeMove = null; }
            Assert.AreEqual(OldState[..^1] + "side", d.state(), "step " + s);
            Assert.IsFalse(Directory.Exists(d.stash), "step " + s + ": no copy stays");
            Assert.AreEqual("new-wallet", read(Path.Combine(d.tmp, W)), "step " + s + ": what came in is where it was");
        }
    }

    // the process ends before step s: the folder as it is, no roll-back; then the next launch page
    static Dev cutOff(int s, bool full = true)
    {
        var d = new Dev(full);
        string snap = newRoot();
        RestoreMoves.beforeMove = i => { if (i == s) copyTree(d.user, snap); };
        try { d.run(out _); } finally { RestoreMoves.beforeMove = null; }
        d.user = snap;
        return d;
    }
    static void copyTree(string a, string b)
    {
        foreach (string x in Directory.GetDirectories(a, "*", SearchOption.AllDirectories)) Directory.CreateDirectory(x.Replace(a, b));
        foreach (string x in Directory.GetFiles(a, "*", SearchOption.AllDirectories)) File.Copy(x, x.Replace(a, b));
    }

    [TestMethod]
    public void a_run_that_was_cut_off_at_each_step_is_taken_back_at_the_next_start()
    {
        for (int s = 0; s < 5; s++)
        {
            foreach (bool full in new[] { true, false })
            {
                var d = cutOff(s, full);
                Assert.AreEqual("old-wallet", read(d.at(W)), "the wallet file is the old one until the last step");
                Assert.AreEqual("old-wallet", read(Path.Combine(d.stash, W)), "and its copy is whole before the first");
                Directory.CreateDirectory(d.at("Acc"));   // Core makes an empty one at each start
                Assert.AreEqual(s > 0, d.undo(), "step " + s);
                Assert.IsFalse(RestoreMoves.cutOffRemains(d.user, d.stash, W), "step " + s + ": the next replace can start, also when nothing had to go back");
                Assert.AreEqual(OldState, d.state(), "step " + s + " full=" + full);
                Assert.IsFalse(d.undo(), "a second start has nothing to do");
                Assert.AreEqual(OldState, d.state());
            }
        }
    }

    [TestMethod]
    public void a_replace_that_was_done_is_never_taken_back()
    {
        var d = new Dev();
        d.run(out _);   // killed before keepPrevious: the stash still has its usual name
        Assert.IsFalse(d.undo());
        Assert.AreEqual(NewState, d.state());
        Assert.AreEqual("old-wallet", read(Path.Combine(d.stash, W)));
        File.Delete(d.at(W));
        Assert.IsFalse(d.undo(), "no wallet file: nothing says whose the stash is");
    }

    [TestMethod]
    public void a_backup_of_the_same_account_brings_the_same_wallet_bytes_and_stays()
    {
        var d = new Dev();
        put(Path.Combine(d.tmp, W), "old-wallet");
        Assert.AreEqual(RestoreMoves.Result.Done, d.run(out _));   // the stash could not be renamed: it still has its usual name
        put(d.at("Acc", "N2", "account.ixi"), "newer");
        Assert.IsFalse(d.undo());
        Assert.AreEqual("old-wallet|-|new-contact|new-account|new-avatar|-", d.state());
        Assert.AreEqual("newer", read(d.at("Acc", "N2", "account.ixi")));
    }

    [TestMethod]
    public void what_the_old_account_did_not_have_goes_away_again_and_what_it_gets_later_stays()
    {
        string snap = newRoot();
        var d = new Dev(); File.Delete(d.at("account.ixi")); File.Delete(d.avatar);
        RestoreMoves.beforeMove = i => { if (i == 4) copyTree(d.user, snap); };
        try { d.run(out _); } finally { RestoreMoves.beforeMove = null; }
        d.user = snap;
        Assert.AreEqual("new-account", read(d.at("account.ixi")));
        Assert.IsTrue(d.undo());
        Assert.AreEqual("old-wallet|old-contact|-|-|-|-", d.state());
        put(d.at("account.ixi"), "later"); put(d.avatar, "later-avatar");
        Assert.IsFalse(d.undo(), "taken back one time only");
        Assert.AreEqual("old-wallet|old-contact|-|later|later-avatar|-", d.state());
    }

    [TestMethod]
    public void a_roll_back_leaves_no_mark()
    {
        var d = new Dev(); File.Delete(d.at("account.ixi")); File.Delete(d.avatar);
        RestoreMoves.beforeMove = i => { if (i == 4) throw new IOException("injected"); };
        try { Assert.AreEqual(RestoreMoves.Result.Failed, d.run(out var why)); Assert.AreEqual("IOException", why); } finally { RestoreMoves.beforeMove = null; }
        Assert.AreEqual("old-wallet|old-contact|-|-|-|-", d.state());
        Assert.IsFalse(Directory.Exists(d.stash));
    }

    [TestMethod]
    public void a_cut_off_run_in_a_fresh_stash_is_found_too()
    {
        var d = cutOff(4);
        string fresh = S20GRules.freshStashPath(d.user, T)!;
        Directory.CreateDirectory(Path.GetDirectoryName(fresh)!);
        Directory.Move(d.stash, fresh);
        Assert.IsTrue(d.undo());
        Assert.AreEqual(OldState, d.state());
    }

    [TestMethod]
    public void a_roll_back_that_could_not_finish_is_finished_later()
    {
        var d = new Dev();
        // both places of account.ixi are taken when the roll-back wants them
        RestoreMoves.beforeMove = i => { if (i == 4) { File.Delete(d.at("account.ixi")); put(d.at("account.ixi", "x"), "x"); Directory.CreateDirectory(Path.Combine(d.tmp, "account.ixi", "y")); throw new IOException("injected"); } };
        try { Assert.AreEqual(RestoreMoves.Result.Failed, d.run(out var why)); Assert.AreEqual("RollbackIncomplete/IOException", why); }
        finally { RestoreMoves.beforeMove = null; }
        Assert.AreEqual("old-wallet", read(d.at(W)));
        Assert.AreEqual("old-wallet", read(Path.Combine(d.stash, W)), "the copy stays as the mark");
        Assert.IsTrue(d.undo());
        Assert.AreEqual(OldState, d.state());
    }

    [TestMethod]
    public void an_undo_that_is_stopped_goes_on_at_the_next_start()
    {
        var d = cutOff(4);
        Directory.Delete(d.at("html", "Avatars"), true); File.WriteAllText(d.at("html", "Avatars"), "in the way");
        d.undo();
        Assert.IsTrue(RestoreMoves.cutOffRemains(d.user, d.stash, W));
        File.Delete(d.at("html", "Avatars"));
        Assert.IsTrue(d.undo());
        Assert.AreEqual(OldState, d.state());
    }

    [TestMethod]
    public void a_wallet_file_that_cannot_be_read_counts_as_a_cut_off_run()
    {
        var d = cutOff(4);
        foreach (string held in new[] { Path.Combine(d.stash, W), d.at(W) })
        {
            using (new FileStream(held, FileMode.Open, FileAccess.Read, FileShare.None))
            {
                Assert.IsFalse(d.undo());
                Assert.IsTrue(RestoreMoves.cutOffRemains(d.user, d.stash, W));
            }
        }
        // and one in a later stash does not stop the undo of the usual one
        string fresh = S20GRules.freshStashPath(d.user, T)!;
        put(Path.Combine(fresh, W), "old-wallet");
        using (new FileStream(Path.Combine(fresh, W), FileMode.Open, FileAccess.Read, FileShare.None)) Assert.IsTrue(d.undo());
        Assert.AreEqual(OldState, d.state());
    }

    [TestMethod]
    public void contacts_made_after_a_cut_off_run_go_aside_and_are_not_deleted()
    {
        var d = cutOff(4);
        put(d.at("Acc", "Later", "account.ixi"), "later");
        Assert.IsTrue(d.undo());
        Assert.AreEqual(OldState, d.state());
        Assert.AreEqual("later", read(Path.Combine(d.stash, "new-Acc", "Later", "account.ixi")));
    }

    [TestMethod]
    public void a_replace_that_ended_before_its_mark_is_not_taken_back()
    {
        var d = new Dev();
        d.run(out _); File.Delete(Path.Combine(d.stash, "settled"));
        Assert.IsFalse(d.undo());
        Assert.AreEqual(NewState, d.state());
    }

    [TestMethod]
    public void a_cut_off_run_that_cannot_be_taken_back_is_seen_until_it_is()
    {
        var d = cutOff(4);
        Func<bool> remains = () => RestoreMoves.cutOffRemains(d.user, d.stash, W);
        Assert.IsTrue(remains());
        Assert.IsTrue(d.undo());
        Assert.IsFalse(remains(), "settled");
        d = new Dev(); Assert.IsFalse(remains(), "nothing was started");
        put(Path.Combine(d.tmp, W), "old-wallet"); d.run(out _); Assert.IsFalse(remains(), "a finished one, with the same wallet bytes");
        d = cutOff(4);
        string fresh = S20GRules.freshStashPath(d.user, T)!; Directory.CreateDirectory(Path.GetDirectoryName(fresh)!); Directory.Move(d.stash, fresh);
        Assert.IsTrue(remains(), "in a fresh stash too");
    }

    [TestMethod]
    public void an_old_file_that_cannot_go_back_is_counted()
    {
        var d = new Dev();
        // the parked account file is gone when the roll-back wants it: only the way back out of the stash fails
        RestoreMoves.beforeMove = i => { if (i == 4) { File.Delete(Path.Combine(d.stash, "account.ixi")); throw new IOException("injected"); } };
        try { Assert.AreEqual(RestoreMoves.Result.Failed, d.run(out var why)); Assert.AreEqual("RollbackIncomplete/IOException", why); }
        finally { RestoreMoves.beforeMove = null; }
    }

    [TestMethod]
    public void with_the_switch_off_the_stash_that_holds_a_wallet_is_kept_too()
    {
        var d = new Dev();
        Assert.AreEqual(RestoreMoves.Result.Done, d.run(out _, keep: false));
        Assert.AreEqual("old-wallet", read(Path.Combine(d.stash, W)));
    }

    [TestMethod]
    public void a_folder_in_the_place_of_the_wallet_goes_aside()
    {
        var d = new Dev(); File.Delete(d.at(W)); put(d.at(W, "x"), "inside");
        Assert.IsTrue(S20GRules.oldAccountOnDevice(d.user, W));
        Assert.AreEqual(RestoreMoves.Result.Done, d.run(out _));
        Assert.AreEqual(NewState, d.state());
        Assert.AreEqual("inside", read(Path.Combine(d.stash, W, "x")));
    }

    [TestMethod]
    public void what_counts_as_an_old_account_and_only_one_question()
    {
        string u = newRoot();
        Assert.IsFalse(S20GRules.oldAccountOnDevice(u, W));
        put(Path.Combine(u, "Acc", "C", "a"), "x");
        Assert.IsFalse(S20GRules.oldAccountOnDevice(u, W)); Assert.IsTrue(S20GRules.needsReplaceConfirm(u, W));
        put(Path.Combine(u, Side), "x");
        Assert.IsTrue(S20GRules.oldAccountOnDevice(u, W)); Assert.IsFalse(S20GRules.needsReplaceConfirm(u, W), "one question, not two");
    }

    [TestMethod]
    public void the_side_file_of_a_password_change_goes_with_its_account()
    {
        var d = new Dev(); put(d.at(Side), "old-side"); put(Path.Combine(d.tmp, Side), "from a backup");
        Assert.AreEqual(RestoreMoves.Result.Done, d.run(out _));
        Assert.AreEqual(NewState, d.state(), "nothing of a backup lands in the side file's place");
        Assert.AreEqual("old-side", read(Path.Combine(d.stash, Side)));
    }

    // ── the password change ──
    // a wallet file is "<password>|key"; `memory` = Core's own password field, set before the write as Core does
    sealed class Wal
    {
        public string file = Path.Combine(newRoot(), W), memory = "old";
        public Func<string, bool>? onWrite;
        public Wal() { File.WriteAllText(file, "old|key"); }
        public string side => WalletPassChange.sideFile(file);
        public bool write(string p) { memory = p; if (onWrite != null) return onWrite(p); File.WriteAllText(file, p + "|key"); return true; }
        public static bool opens(string f, string p) => File.ReadAllText(f) == p + "|key";
        public bool run(out string? why) => WalletPassChange.run(file, "old", "new", write, opens, out why);
        public string state() => read(file) + " " + memory + " " + read(side);
    }

    [TestMethod]
    public void a_good_change_is_confirmed_and_leaves_no_copy()
    {
        var w = new Wal();
        Assert.IsTrue(w.run(out var why), "" + why);
        Assert.AreEqual("new|key new -", w.state());
    }

    [TestMethod]
    public void a_write_that_failed_is_not_a_change()
    {
        var cases = new List<(string why, Func<Wal, Func<string, bool>> how)>
        {
            ("write", w => p => false),                                                                                       // refused: the file is as it was
            ("write", w => p => { File.WriteAllText(w.file, "ne"); return false; }),                                          // cut short
            ("write/IOException", w => p => { File.WriteAllText(w.file, ""); throw new IOException("full"); }),
            ("check", w => p => { if (p == "new") File.WriteAllText(w.file, "ne"); return true; }),                           // Core says yes, the disk says no
            ("check", w => p => { File.Delete(w.file); return true; }),
        };
        foreach (var (why, how) in cases)
        {
            var w = new Wal(); w.onWrite = how(w);
            Assert.IsFalse(w.run(out var got)); Assert.AreEqual(why, got);
            Assert.AreEqual("old|key old -", w.state(), why + ": the file and the memory as before, no copy left");
        }
    }

    [TestMethod]
    public void no_copy_no_write()
    {
        var w = new Wal(); Directory.CreateDirectory(w.side); int writes = 0; w.onWrite = p => { writes++; return true; };
        Assert.IsFalse(w.run(out var why)); Assert.IsTrue(why!.StartsWith("copy/")); Assert.AreEqual(0, writes); Assert.AreEqual("old", w.memory);
        var gone = new Wal(); File.Delete(gone.file);
        Assert.IsFalse(gone.run(out _)); Assert.AreEqual("old", gone.memory);
    }

    [TestMethod]
    public void a_copy_that_cannot_go_back_stays_and_opens_the_account_later()
    {
        var w = new Wal();
        w.onWrite = p => { if (File.Exists(w.file)) File.Delete(w.file); Directory.CreateDirectory(w.file); return false; };   // the place is taken
        Assert.IsFalse(w.run(out var why)); Assert.IsTrue(why!.EndsWith("/PutBackFailed")); Assert.AreEqual("old|key old", read(w.side) + " " + w.memory);
        Directory.Delete(w.file);
        Assert.IsFalse(WalletPassChange.takeBack(w.file, "wrong", Wal.opens)); Assert.AreEqual("old|key", read(w.side));
        Assert.IsTrue(WalletPassChange.takeBack(w.file, "old", Wal.opens)); Assert.AreEqual("old|key|-", read(w.file) + "|" + read(w.side));
        Assert.IsFalse(WalletPassChange.takeBack(w.file, "old", Wal.opens), "no copy: nothing to take back");
    }

    [TestMethod]
    public void a_copy_that_a_killed_run_left_is_never_overwritten_by_a_torn_file()
    {
        var torn = new Wal(); File.WriteAllText(torn.file, "ne"); File.WriteAllText(torn.side, "old|key");
        Assert.IsTrue(torn.run(out _)); Assert.AreEqual("new|key new -", torn.state());
        var stale = new Wal(); File.WriteAllText(stale.side, "older|key");
        Assert.IsTrue(stale.run(out _)); Assert.AreEqual("new|key new -", stale.state());
        var neither = new Wal(); File.WriteAllText(neither.file, "ne"); File.WriteAllText(neither.side, "other|key");
        Assert.IsFalse(neither.run(out var why)); Assert.AreEqual("leftover", why); Assert.AreEqual("ne old other|key", neither.state(), "nothing is touched");
    }

    [TestMethod]
    public void a_file_handle_that_the_failed_write_left_open_is_let_go()
    {
        var w = new Wal();
        w.onWrite = p => { leak(w.file); return false; };   // Core returns from a failed write with its writer open
        Assert.IsFalse(w.run(out _)); Assert.AreEqual("old|key old -", w.state());
        GC.Collect(); GC.WaitForPendingFinalizers();
        Assert.AreEqual("old|key", read(w.file), "no late flush of the lost writer reaches the file");
    }
    [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
    static void leak(string f) { var b = new BinaryWriter(new FileStream(f, FileMode.Create, FileAccess.ReadWrite, FileShare.ReadWrite)); b.Write("half"); }
}
