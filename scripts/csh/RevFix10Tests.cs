// revfix10 (P170): "is the backup saved" and what the system backup leaves out. The REAL Spixi/Utils/BackupSaveRules.cs, MacSaveRules.backupAnswer and
// SystemBackupList.cs, on real temporary files and on streams that fail as a full disk, a held file, a provider that gives nothing or an app that was ended.
// The pages with the real Ixian-Core (the date by each answer, Create and Restore with a fault at each file call): scripts/pins-revfix3/flow-run.mjs.
// NOT here (MAUI and platform code): the call sites (scripts/pins-revfix10/a-cs.mjs), the picker, a provider of a real phone (the walk).
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class RevFix10Tests
{
    static readonly byte[] Backup = Enumerable.Range(0, 5000).Select(i => (byte)i).ToArray();

    /** The document of a picker: a real file. `modes` = what the provider knows; `room` = the bytes that fit; `closes` = false: the close fails. */
    sealed class Doc
    {
        public string file = Path.Combine(Path.GetTempPath(), "rf10-" + Guid.NewGuid().ToString("N"));
        public string modes = "wt w", used = "";
        public int room = int.MaxValue, removed;
        public bool closes = true, nothing, mayRemove = true, saysSize = true, cutsThenFails;
        public Doc(string? before = null) { File.WriteAllText(file, before ?? ""); }
        public Stream? open(string mode)
        {
            used += mode + " ";
            if (!modes.Split(' ').Contains(mode)) throw new ArgumentException("mode");
            if (cutsThenFails) { File.WriteAllText(file, ""); throw new IOException("open"); }
            return nothing ? null : new Limited(new FileStream(file, mode == "wt" ? FileMode.Create : FileMode.Open, FileAccess.Write), this);
        }
        public long size() => saysSize ? new FileInfo(file).Length : -1;
        public void remove() { removed++; if (!mayRemove) throw new NotSupportedException(); File.Delete(file); }
        public string copy(Func<byte[]?> source, out string why) => BackupSaveRules.copy(source, open, size, remove, out why);
        public string copy() => copy(() => Backup, out _);
        public bool whole => File.Exists(file) && File.ReadAllBytes(file).SequenceEqual(Backup);
    }

    sealed class Limited : Stream
    {
        readonly Stream to; readonly Doc doc;
        public Limited(Stream to, Doc doc) { this.to = to; this.doc = doc; }
        public override void Write(byte[] b, int o, int n) { int fits = Math.Min(n, doc.room); to.Write(b, o, fits); doc.room -= fits; if (fits < n) throw new IOException("no space"); }
        public override void Flush() => to.Flush();
        protected override void Dispose(bool d) { to.Dispose(); base.Dispose(d); if (d && !doc.closes) throw new IOException("close"); }
        public override bool CanRead => false; public override bool CanSeek => false; public override bool CanWrite => true;
        public override long Length => throw new NotSupportedException(); public override long Position { get => throw new NotSupportedException(); set => throw new NotSupportedException(); }
        public override int Read(byte[] b, int o, int n) => throw new NotSupportedException(); public override long Seek(long o, SeekOrigin s) => throw new NotSupportedException(); public override void SetLength(long v) => throw new NotSupportedException();
    }

    [TestMethod]
    public void only_a_written_file_stores_the_date_by_itself()
    {
        Assert.AreEqual(BackupSaveRules.Then.Stamp, BackupSaveRules.after("ok"));
        Assert.AreEqual(BackupSaveRules.Then.Nothing, BackupSaveRules.after("cancel"));
        Assert.AreEqual(BackupSaveRules.Then.Alert, BackupSaveRules.after("fail"));
        Assert.AreEqual(BackupSaveRules.Then.AlertAndForget, BackupSaveRules.after(BackupSaveRules.Lost));
        foreach (string? w in new[] { BackupSaveRules.Unknown, null, "", "OK", "done", "true", "denied" }) Assert.AreEqual(BackupSaveRules.Then.Ask, BackupSaveRules.after(w), w);
    }

    [TestMethod]
    public void the_mac_chooser_knows_a_cancel_and_a_failure_and_asks_for_the_rest()
    {
        string of(string c, string r) => MacSaveRules.backupAnswer(c, r);
        Assert.AreEqual("cancel", of(MacSaveRules.Cancel, MacSaveRules.Cancelled));
        Assert.AreEqual("cancel", of(MacSaveRules.Save, MacSaveRules.Cancelled));
        foreach (string c in new[] { MacSaveRules.Save, MacSaveRules.Share, MacSaveRules.Cancel }) Assert.AreEqual("fail", of(c, MacSaveRules.Failed), c);   // Cancel + Failed = the chooser itself did not show
        foreach (string r in new[] { MacSaveRules.Done, MacSaveRules.Cancelled }) Assert.AreEqual(BackupSaveRules.Unknown, of(MacSaveRules.Share, r), r);
        Assert.AreEqual(BackupSaveRules.Unknown, of(MacSaveRules.Save, MacSaveRules.Done), "the panel names a place, not a whole file: ask");
    }

    [TestMethod]
    public void a_whole_copy_is_ok()
    {
        var d = new Doc();
        Assert.AreEqual("ok", d.copy(() => Backup, out string why));
        Assert.IsTrue(d.whole && why == "" && d.removed == 0 && d.used == "wt ");
    }

    [TestMethod]
    public void an_older_longer_file_leaves_no_tail()
    {
        var d = new Doc(new string('x', 9000));
        Assert.AreEqual("ok", d.copy());
        Assert.IsTrue(d.whole);
    }

    [TestMethod]
    public void a_full_disk_is_a_failure_and_the_part_goes()
    {
        foreach (int room in new[] { 0, 1, 4999 })
        {
            var d = new Doc { room = room };
            Assert.AreEqual("fail", d.copy(() => Backup, out string why));
            Assert.IsTrue(!File.Exists(d.file) && why == "IOException", room.ToString());
        }
    }

    [TestMethod]
    public void a_close_that_fails_is_a_failure()
    {
        var d = new Doc { closes = false };
        Assert.AreEqual("fail", d.copy());
        Assert.IsFalse(File.Exists(d.file));
    }

    [TestMethod]
    public void no_stream_or_no_source_is_a_failure_and_the_empty_document_goes()
    {
        var a = new Doc { nothing = true };
        Assert.AreEqual("fail", a.copy());
        Assert.IsFalse(File.Exists(a.file));
        foreach (Func<byte[]?> gone in new Func<byte[]?>[] { () => null, () => Array.Empty<byte>(), () => File.ReadAllBytes("/no/such/file"), () => throw new UnauthorizedAccessException() })
        {
            var d = new Doc();
            Assert.AreEqual("fail", d.copy(gone, out string why));
            Assert.IsTrue(!File.Exists(d.file) && d.used == "" && why != "");
        }
    }

    [TestMethod]
    public void a_file_from_before_that_was_not_opened_stays()
    {
        foreach (var d in new[] { new Doc("an older backup") { nothing = true }, new Doc("an older backup") { modes = "" }, new Doc("an older backup") { modes = "w" } })
        {
            Assert.AreEqual("fail", d.copy());
            Assert.AreEqual("an older backup", File.ReadAllText(d.file));
        }
        var s = new Doc("an older backup");
        Assert.AreEqual("fail", s.copy(() => null, out _));
        Assert.AreEqual("an older backup", File.ReadAllText(s.file));
    }

    [TestMethod]
    public void a_failure_that_took_an_older_file_says_so()
    {
        foreach (var d in new[] { new Doc("an older backup") { room = 10 }, new Doc("an older backup") { room = 0 }, new Doc("an older backup") { closes = false }, new Doc("an older backup") { cutsThenFails = true } })
        {
            Assert.AreEqual(BackupSaveRules.Lost, d.copy());
            Assert.IsFalse(File.Exists(d.file));
        }
        Assert.AreEqual(BackupSaveRules.Lost, new Doc("an older backup") { room = 10, saysSize = false }.copy(), "a provider that does not say the size: there can have been one");
        var silent = new Doc("an older backup") { room = 10 };
        Assert.AreEqual(BackupSaveRules.Lost, BackupSaveRules.copy(() => Backup, silent.open, () => throw new IOException("size"), silent.remove, out _), "a size that cannot be asked: the same");
        var kept = new Doc("an older backup") { room = 10, mayRemove = false };
        Assert.AreEqual(BackupSaveRules.Lost, kept.copy(), "gone, also when a part of the new one stays");
    }

    [TestMethod]
    public void a_provider_that_knows_only_w_still_takes_a_new_backup()
    {
        foreach (bool says in new[] { true, false })
        {
            var d = new Doc { modes = "w", saysSize = says };
            Assert.AreEqual("ok", d.copy());
            Assert.IsTrue(d.whole && d.used == "wt w ");
        }
        var silent = new Doc();
        Assert.AreEqual("ok", BackupSaveRules.copy(() => Backup, silent.open, () => throw new IOException("size"), silent.remove, out _), "a provider whose size cannot be asked still takes a backup");
        Assert.IsTrue(silent.whole);
    }

    [TestMethod]
    public void a_provider_that_refuses_the_removal_is_no_error()
    {
        var d = new Doc { room = 10, mayRemove = false };
        Assert.AreEqual("fail", d.copy());
        Assert.AreEqual(1, d.removed);
        Assert.AreEqual("fail", BackupSaveRules.copy(() => Backup, _ => throw new IOException(), () => throw new IOException(), () => throw new IOException(), out _), "nothing answers");
    }

    [TestMethod]
    public void each_save_has_its_own_code_and_the_code_says_which_backup()
    {
        var seen = new Dictionary<int, BackupSaveRules.Save>();
        for (int i = 0; i < 500; i++)
        {
            int code = BackupSaveRules.begin(i % 2 == 0 ? Backup : null, out BackupSaveRules.Save save);
            Assert.IsTrue(BackupSaveRules.isSave(code) && BackupSaveRules.isWalletFile(code) == (i % 2 == 1) && code < 65536 && !seen.ContainsKey(code), code.ToString());
            seen[code] = save;
        }
        foreach (var s in seen)
        {
            Assert.IsTrue(ReferenceEquals(s.Value, BackupSaveRules.take(s.Key)));
            Assert.IsTrue(BackupSaveRules.take(s.Key) == null, "an answer counts one time");
        }
        foreach (int other in new[] { 0, 1000, 1001, 1002, 1999, 3000 }) Assert.IsFalse(BackupSaveRules.isSave(other) || BackupSaveRules.isWalletFile(other), other.ToString());
        Assert.IsTrue(BackupSaveRules.take(2001) == null, "a process that was started again knows no save");
    }

    [TestMethod]
    public void a_date_belongs_to_one_account()
    {
        string s = BackupSaveRules.stamp(1700000000, "addrA");
        Assert.AreEqual(1700000000, BackupSaveRules.dateOf(s, "addrA"));
        foreach (string other in new[] { "addrB", "", "addr" }) Assert.AreEqual(0, BackupSaveRules.dateOf(s, other), other);
        Assert.AreEqual(1700000000, BackupSaveRules.dateOf("1700000000", "addrB"), "a date of an older version has no account");
        Assert.AreEqual(1700000000, BackupSaveRules.dateOf(BackupSaveRules.stamp(1700000000, ""), "addrB"));
        foreach (string? bad in new[] { null, "", "0", "-5", "x", "x addrA", " ", " addrA", "0 addrA" }) Assert.AreEqual(0, BackupSaveRules.dateOf(bad, "addrA"), bad ?? "null");
    }

    static void same(IEnumerable<string> want, IEnumerable<string> got, string why = "") => Assert.AreEqual(string.Join(" ", want.OrderBy(x => x, StringComparer.Ordinal)), string.Join(" ", got.OrderBy(x => x, StringComparer.Ordinal)), why);

    static string repo(string f)
    {
        for (DirectoryInfo? d = new DirectoryInfo(AppContext.BaseDirectory); d != null; d = d.Parent) if (File.Exists(Path.Combine(d.FullName, f))) return File.ReadAllText(Path.Combine(d.FullName, f));
        throw new FileNotFoundException(f);
    }

    [TestMethod]
    public void iphone_and_mac_leave_out_what_android_leaves_out()
    {
        string android = Regex.Replace(repo("Spixi/Platforms/Android/Resources/xml/backup_rules.xml"), "<!--.*?-->", "", RegexOptions.Singleline);
        var rules = Regex.Matches(android, "<exclude domain=\"(\\w+)\" path=\"([^\"]+)\"").Select(m => m.Groups[1].Value + ":" + m.Groups[2].Value).ToList();
        const string Root = "file:Documents/Spixi/";
        same(rules.Where(r => r.StartsWith(Root)).Select(r => r.Substring(Root.Length)).ToList(), SystemBackupList.LeftOut.ToList(), "one list");
        // the differences, each by name: two rules of Android that are no paths of the user folder
        same(new[] { "root:app_webview", "sharedpref:." }, rules.Where(r => !r.StartsWith(Root)).ToList());
        foreach (string keep in new[] { "wallet.ixi", "wallet.ixi.before-change", "Acc", "account.ixi", "html", "peers.ixi", "" }) Assert.IsFalse(SystemBackupList.LeftOut.Contains(keep), keep);
        Assert.IsTrue(SystemBackupList.LeftOut.All(n => n.Trim() == n && n.IndexOfAny(new[] { '/', '\\', '*' }) < 0 && !n.StartsWith("wallet") && n != "." && n != ".."), "plain names only");
    }

    [TestMethod]
    public void the_list_marks_what_is_there_and_never_throws()
    {
        string root = Path.Combine(Path.GetTempPath(), "rf10-" + Guid.NewGuid().ToString("N"));
        foreach (string dir in new[] { "Downloads", "Chats", "Acc", "tmp" }) Directory.CreateDirectory(Path.Combine(root, dir));
        foreach (string f in new[] { "ixian.log", "wallet.ixi", "account.ixi", "ixian.3.log" }) File.WriteAllText(Path.Combine(root, f), "x");
        var marked = new List<string>();
        var failed = SystemBackupList.apply(root, p => { string n = Path.GetFileName(p); marked.Add(n); return n == "tmp" ? false : n == "Chats" ? throw new IOException() : true; });
        same(new[] { "Chats", "Downloads", "tmp", "ixian.log", "ixian.3.log" }, marked);
        same(new[] { "Chats", "tmp" }, failed);
        Assert.AreEqual(0, SystemBackupList.apply(Path.Combine(root, "none"), _ => throw new Exception()).Count);
    }
}
