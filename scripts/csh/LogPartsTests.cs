// LogParts of Spixi/Utils/LogParts.cs, EXECUTED on real folders: "Send log" gives every part of the log. The page: pins-pushfreeze/a-cs l1.
// LIMIT: Linux does not enforce Windows' share mode, so that the log can be read while the logger holds it open for writing is held by the pin l1 `share`;
// nor does it refuse to delete an open file, so that the zip is closed before its half is deleted is READ (`using` inside the try), not run.
using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class LogPartsTests
{
    private readonly string dir = Directory.CreateTempSubdirectory("logparts").FullName;
    private readonly List<string> left = new();

    private void put(string name, string text) => File.WriteAllText(Path.Combine(dir, name), text);
    private string? zip() => LogParts.zip(dir, (n, why) => left.Add(n + ":" + why));
    private static string read(string path) { using var z = ZipFile.OpenRead(path); return string.Join("|", z.Entries.Select(e => { using var r = new StreamReader(e.Open()); return e.FullName + "=" + r.ReadToEnd(); })); }

    [TestMethod]
    public void the_zip_holds_the_current_log_and_every_older_part()
    {
        put("ixian.log", "now"); for (int i = 0; i <= 10; i++) put("ixian." + i + ".log", "old" + i);
        foreach (string other in new[] { "ixian.log.tmp", "ixian.x.log", "ixian.0.log.bak", "myixian.log", "ixianxlog", "wallet.ixi", "account.ixi", "ixian-dev.log" }) put(other, "no");
        string? path = zip();
        Assert.AreEqual(Path.Combine(dir, "spixi-log.zip"), path);
        Assert.AreEqual("ixian.log=now|" + string.Join("|", Enumerable.Range(0, 11).Select(i => "ixian." + i + ".log=old" + i)), read(path!), "all parts, from new to old, and nothing else");
        Assert.AreEqual(0, left.Count);
    }

    [TestMethod]
    public void each_tap_makes_it_new_and_the_old_copy_goes()
    {
        put("ixian.log", new string('a', 100000)); put("ixian.0.log", "x"); put("spixi-log.txt", "the copy of an older version");
        zip();
        File.Delete(Path.Combine(dir, "ixian.0.log")); put("ixian.log", "b");
        Assert.AreEqual("ixian.log=b", read(zip()!), "no part and no tail of the zip before");
        Assert.AreEqual("ixian.log,spixi-log.zip", string.Join(",", Directory.GetFiles(dir).Select(f => Path.GetFileName(f)!).OrderBy(n => n)), "one copy stays");
    }

    [TestMethod]
    public void a_log_that_is_being_written_is_no_fault()
    {
        using var logger = File.Open(Path.Combine(dir, "ixian.log"), FileMode.OpenOrCreate, FileAccess.Write, FileShare.Read);   // as Ixian-Core opens it
        logger.Write("line 1\n"u8); logger.Flush();
        Assert.AreEqual("ixian.log=line 1\n", read(zip()!));
        logger.Write("line 2\n"u8); logger.Flush();
        Assert.AreEqual("ixian.log=line 1\nline 2\n", read(zip()!), "and the logger goes on");
    }

    [TestMethod]
    public void a_part_that_cannot_be_read_is_left_out_and_named()
    {
        put("ixian.log", "now"); put("ixian.1.log", "old1"); put("ixian.0.log", "held");
        using (File.Open(Path.Combine(dir, "ixian.0.log"), FileMode.Open, FileAccess.ReadWrite, FileShare.None))
            Assert.AreEqual("ixian.log=now|ixian.1.log=old1", read(zip()!), "the others are whole");
        Assert.AreEqual("ixian.0.log:IOException", string.Join(",", left));
    }

    [TestMethod]
    public void with_no_part_there_is_no_zip()
    {
        put("spixi-log.zip", "of before");
        Assert.IsTrue(zip() == null, "nothing to send");
        Assert.IsFalse(File.Exists(Path.Combine(dir, "spixi-log.zip")), "no empty zip stays");
    }

    [TestMethod]
    public void a_disk_that_is_full_keeps_no_half_zip()
    {
        if (!File.Exists("/dev/full")) return;   // Linux only: each write to it says that the disk is full
        string at = Path.Combine(dir, "spixi-log.zip"), why = "none";
        put("ixian.log", string.Concat(Enumerable.Range(0, 60000).Select(i => i.ToString()))); File.CreateSymbolicLink(at, "/dev/full");
        try { zip(); } catch (IOException e) { why = e.GetType().Name; }
        Assert.AreEqual("IOException", why, "the caller hears it");
        Assert.IsFalse(Directory.GetFileSystemEntries(dir).Contains(at), "the half goes");
        Assert.AreEqual(0, left.Count, "the part is not to blame");
    }

    [TestMethod]
    public void the_name_is_in_the_lists_of_what_a_system_backup_leaves_out() => Assert.IsTrue(SystemBackupList.LeftOut.Contains(LogParts.ZipName) && SystemBackupList.LeftOut.Contains(LogParts.OldCopy));
}
