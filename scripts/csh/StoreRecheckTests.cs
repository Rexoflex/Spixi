// The media store's second look (DECISIONS 2242 I-1 … I-3), EXECUTED on the REAL engine (Spixi/Utils/ChatMediaStoreRules.cs)
// in temp folders: a folder that turns into a link AFTER the store checked it — while a count, a prune, a scan, a thumbnail
// wipe or a tree delete lists it, or between a put's temp write and its move — gets no write, no move and no delete through
// the link, and the link's target stays as it was. A FIFO under a store name never makes a get, a count, a prune or a source
// scan wait (each runs with a time limit; a run that hangs is freed by opening the FIFO's other end).
// The link appears at a fixed point through the harness doors harnessListed (after a folder's listing) and
// harnessBeforeMove (private: set here by reflection). Unix only, like the link tests of ChatMediaStoreTests.cs.
// NOT shown: a link or a FIFO that appears between the second look and the act itself (.NET has no open relative to a
// folder); the after-open check of readInto (a handle that cannot seek) is reached only by such a race.
// DELIBERATE BREAKS: scripts/pins-fixb7/breaks-a.mjs, one mutation each in a copy, then node scripts/run-csh.mjs.
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Threading.Tasks;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class StoreRecheckTests
{
    private static readonly string V = MediaT.ver(MediaT.rooted("recheck.jpg"));
    private static byte[] J(int seed) => MediaT.jpeg(400 + seed, seed);
    private static readonly FieldInfo beforeMove = typeof(ChatMediaStoreRules).GetField("harnessBeforeMove", BindingFlags.NonPublic | BindingFlags.Static)
        ?? throw new AssertFailed("the harness door harnessBeforeMove is missing");

    [DllImport("libc", SetLastError = true)]
    private static extern int mkfifo(string path, uint mode);

    private static string chatDirOf(ChatMediaStoreRules s, string chat) => Path.GetDirectoryName(MediaT.pathOf(s, MediaT.T, chat, MediaT.Id1))!;

    /** The real folder at `place` moves to `outside` (a new path beside the root) and a link to it stands in its place. */
    private static void swap(string place, string outside)
    {
        Directory.Move(place, outside);
        Directory.CreateSymbolicLink(place, outside);
    }

    /** Every entry under `dir` with its kind, length and content hash, in one text. */
    private static string tree(string dir)
        => string.Join("\n", Directory.GetFileSystemEntries(dir, "*", SearchOption.AllDirectories).OrderBy(x => x, StringComparer.Ordinal)
            .Select(p => p.Substring(dir.Length) + (File.Exists(p) ? " " + new FileInfo(p).Length + " " + Convert.ToHexString(SHA256.HashData(File.ReadAllBytes(p))) : " dir")));

    private static void withListed(Func<string, bool> h, Action a)
    {
        ChatMediaStoreRules.harnessListed = h;
        try { a(); }
        finally { ChatMediaStoreRules.harnessListed = null; }
    }

    private static void withBeforeMove(Action<string> h, Action a)
    {
        beforeMove.SetValue(null, h);
        try { a(); }
        finally { beforeMove.SetValue(null, null); }
    }

    private static void fifo(string path)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        Assert.AreEqual(0, mkfifo(path, Convert.ToUInt32("600", 8)), "the premise: mkfifo made " + Path.GetFileName(path));
    }

    /** `f` within 5 s; a run that hangs is freed (the FIFO's other end is opened and closed) and fails the test. */
    private static T within<T>(string fifoPath, string what, Func<T> f)
    {
        Task<T> t = Task.Run(f);
        if (t.Wait(TimeSpan.FromSeconds(5))) return t.Result;
        Task.Run(() => { try { using FileStream w = new FileStream(fifoPath, FileMode.Open, FileAccess.Write, FileShare.ReadWrite); } catch (Exception) { } }).Wait(TimeSpan.FromSeconds(5));
        t.Wait(TimeSpan.FromSeconds(5));
        throw new AssertFailed(what + ": it waited on the FIFO (no answer within 5 s)");
    }

    // —— I-1 put ——

    [TestMethod]
    public void put_aChatFolderThatBecomesALinkWhileTheCountLists_getsNoWrite()
    {
        using MediaSandbox sb = new MediaSandbox();
        ChatMediaStoreRules s = sb.store();
        Assert.IsTrue(s.put(MediaT.T, "PeerA", MediaT.Id1, V, J(1)), "a first entry: the chat folder is there");
        string chatA = chatDirOf(s, "PeerA"), outside = Path.Combine(sb.parent, "outside-chat");
        s.deleteChat("Unused");   // "not counted yet": the next put counts the folder (and lists it)
        string? before = null;
        withListed(p =>
        {
            if (before != null || !string.Equals(p, chatA, StringComparison.Ordinal)) return false;
            swap(chatA, outside);
            before = tree(outside);
            return false;
        }, () => Assert.IsFalse(s.put(MediaT.T, "PeerA", MediaT.Id2, V, J(2)), "the put whose chat folder became a link during the count is refused"));
        Assert.IsTrue(before != null, "the premise: the chat folder became a link after the put's own check, while the count listed it");
        Assert.AreEqual(before, tree(outside), "nothing was written into the link's target (no temp, no entry)");
    }

    [TestMethod]
    public void put_anAccountFolderThatBecomesALinkWhileTheCountLists_getsNoWrite()
    {
        using MediaSandbox sb = new MediaSandbox();
        ChatMediaStoreRules s = sb.store();
        Assert.IsTrue(s.put(MediaT.T, "PeerA", MediaT.Id1, V, J(1)), "a first entry");
        string acctDir = Path.Combine(sb.root, s.accountFolder), outside = Path.Combine(sb.parent, "outside-acct");
        s.deleteChat("Unused");
        string? before = null;
        withListed(p =>
        {
            if (before != null || !string.Equals(p, acctDir, StringComparison.Ordinal)) return false;
            swap(acctDir, outside);
            before = tree(outside);
            return false;
        }, () => Assert.IsFalse(s.put(MediaT.T, "PeerB", MediaT.Id1, V, J(2)), "the put whose account folder became a link during the count is refused"));
        Assert.IsTrue(before != null, "the premise: the account folder became a link while the count listed it");
        Assert.AreEqual(before, tree(outside), "no chat folder, temp or entry was made in the link's target");
    }

    [TestMethod]
    public void put_aFolderThatBecomesALinkAfterTheTempWrite_isNotMovedThrough()
    {
        foreach (bool atAccount in new[] { false, true })
        {
            using MediaSandbox sb = new MediaSandbox();
            ChatMediaStoreRules s = sb.store();
            Assert.IsTrue(s.put(MediaT.T, "PeerA", MediaT.Id1, V, J(1)), "a first entry");
            string place = atAccount ? Path.Combine(sb.root, s.accountFolder) : chatDirOf(s, "PeerA"), outside = Path.Combine(sb.parent, "outside");
            string what = atAccount ? "the account folder" : "the chat folder";
            string? before = null;
            withBeforeMove(dir =>
            {
                if (before != null) return;
                swap(place, outside);   // the temp written a moment ago moves out with the real folder
                before = tree(outside);
            }, () => Assert.IsFalse(s.put(MediaT.T, "PeerA", MediaT.Id2, V, J(2)), what + " became a link between the temp write and the move: the put is refused"));
            Assert.IsTrue(before != null, "the premise: " + what + " became a link after the temp write");
            Assert.AreEqual(before, tree(outside), what + ": nothing was moved (or deleted) in the link's target");
            Assert.IsFalse(File.Exists(Path.Combine(outside, atAccount ? Path.GetFileName(chatDirOf(s, "PeerA")) : "", Path.GetFileName(MediaT.pathOf(s, MediaT.T, "PeerA", MediaT.Id2)))), what + ": no entry under the store name behind the link");
        }
    }

    [TestMethod]
    public void prune_aChatFolderThatBecomesALinkAfterItsListing_deletesNothingThroughIt()
    {
        using MediaSandbox sb = new MediaSandbox();
        ChatMediaStoreRules s = sb.small(4, 2);
        foreach (string id in new[] { "a1", "a2", "a3" }) Assert.IsTrue(s.put(MediaT.T, "PeerA", id, V, J(1)), "fill PeerA " + id);
        Assert.IsTrue(s.put(MediaT.T, "PeerB", "b1", V, J(2)), "fill PeerB: the folder is at its bound (4 of 4)");
        foreach (string id in new[] { "a1", "a2", "a3" }) File.SetLastWriteTimeUtc(MediaT.pathOf(s, MediaT.T, "PeerA", id), DateTime.UtcNow.AddHours(-3));   // the oldest: the prune takes them first
        string chatA = chatDirOf(s, "PeerA"), outside = Path.Combine(sb.parent, "outside-chat");
        string? before = null;
        withListed(p =>
        {
            if (before != null || !string.Equals(p, chatA, StringComparison.Ordinal)) return false;
            swap(chatA, outside);
            before = tree(outside);
            return false;
        }, () => s.put(MediaT.T, "PeerB", "b2", V, J(3)));
        Assert.IsTrue(before != null && before.Split('\n').Length == 3, "the premise: PeerA's folder (its three oldest files) became a link after the prune listed it");
        Assert.AreEqual(before, tree(outside), "the prune deleted nothing through the link");
    }

    [TestMethod]
    public void count_aStrayInAChatFolderThatBecomesALinkAfterItsListing_isNotDeletedThroughIt()
    {
        using MediaSandbox sb = new MediaSandbox();
        ChatMediaStoreRules s = sb.store();
        Assert.IsTrue(s.put(MediaT.T, "PeerA", MediaT.Id1, V, J(1)), "a first entry");
        string chatA = chatDirOf(s, "PeerA"), outside = Path.Combine(sb.parent, "outside-chat"), stray = Path.Combine(chatA, "old.tmp");
        File.WriteAllBytes(stray, new byte[5]);
        File.SetLastWriteTimeUtc(stray, DateTime.UtcNow.AddHours(-3));   // old enough for the count to take it
        s.deleteChat("Unused");
        string? before = null;
        withListed(p =>
        {
            if (before != null || !string.Equals(p, chatA, StringComparison.Ordinal)) return false;
            swap(chatA, outside);
            before = tree(outside);
            return false;
        }, () => Assert.IsTrue(s.put(MediaT.T, "PeerB", MediaT.Id1, V, J(2)), "a put into another chat counts the folder and is kept"));
        Assert.IsTrue(before != null && File.Exists(Path.Combine(outside, "old.tmp")), "the premise: the folder with the stray became a link after the count listed it");
        Assert.AreEqual(before, tree(outside), "the count's stray delete did not reach through the link");
    }

    // —— I-2 the walkers off the lock ——

    [TestMethod]
    public void scan_aChatFolderThatBecomesALinkAfterItsListing_deletesNothingThroughIt()
    {
        using MediaSandbox sb = new MediaSandbox();
        ChatMediaStoreRules s = sb.store();
        string src = MediaT.rooted("scan-recheck.jpg");
        Assert.IsTrue(s.put(MediaT.T, "PeerA", MediaT.Id1, MediaT.ver(src), J(1)) && s.put(MediaT.T, "PeerA", MediaT.Id2, MediaT.ver(src), J(2)) && s.put(MediaT.T, "PeerB", MediaT.Id1, MediaT.ver(src), J(3)), "three entries made from one source");
        string chatA = chatDirOf(s, "PeerA"), outside = Path.Combine(sb.parent, "outside-chat");
        string? before = null;
        int deleted = -1;
        withListed(p =>
        {
            if (before != null || !string.Equals(p, chatA, StringComparison.Ordinal)) return false;
            swap(chatA, outside);
            before = tree(outside);
            return false;
        }, () => deleted = s.deleteSource(src));
        Assert.IsTrue(before != null, "the premise: PeerA's folder became a link after the scan listed it");
        Assert.AreEqual(before, tree(outside), "the scan deleted nothing through the link");
        Assert.AreEqual(1, deleted, "only PeerB's entry (in a real folder) was deleted");
    }

    [TestMethod]
    public void wipeKind_aChatFolderThatBecomesALinkAfterItsListing_deletesNothingThroughIt()
    {
        using MediaSandbox sb = new MediaSandbox();
        ChatMediaStoreRules s = sb.store();
        Assert.IsTrue(s.put(MediaT.T, "PeerA", MediaT.Id1, V, J(1)) && s.put(MediaT.T, "PeerA", MediaT.Id2, V, J(2)) && s.put(MediaT.T, "PeerB", MediaT.Id1, V, J(3)), "three thumbnails");
        string chatA = chatDirOf(s, "PeerA"), outside = Path.Combine(sb.parent, "outside-chat");
        string? before = null;
        withListed(p =>
        {
            if (before != null || !string.Equals(p, chatA, StringComparison.Ordinal)) return false;
            swap(chatA, outside);
            before = tree(outside);
            return false;
        }, () => ChatMediaStoreRules.wipeKind(sb.root, MediaT.T));
        Assert.IsTrue(before != null, "the premise: PeerA's folder became a link after the wipe listed it");
        Assert.AreEqual(before, tree(outside), "the thumbnail wipe deleted nothing through the link");
        Assert.IsFalse(File.Exists(MediaT.pathOf(s, MediaT.T, "PeerB", MediaT.Id1)), "PeerB's thumbnail (in a real folder) went");
    }

    [TestMethod]
    public void treeDelete_aTrashFolderThatBecomesALinkAfterItsListing_deletesNothingThroughIt()
    {
        using MediaSandbox sb = new MediaSandbox();
        ChatMediaStoreRules s = sb.store();
        Assert.IsTrue(s.put(MediaT.T, "PeerA", MediaT.Id1, V, J(1)) && s.put(MediaT.T, "PeerA", MediaT.Id2, V, J(2)), "two entries in PeerA");
        string outside = Path.Combine(sb.parent, "outside-trash");
        string? before = null;
        withListed(p =>
        {
            if (before != null || !string.Equals(Path.GetDirectoryName(p), sb.root, StringComparison.Ordinal) || !Path.GetFileName(p).StartsWith(ChatMediaStoreRules.TrashPrefix, StringComparison.Ordinal)) return false;
            swap(p, outside);   // the chat's trash folder, listed by its tree delete, becomes a link
            before = tree(outside);
            return false;
        }, () => s.deleteChat("PeerA"));
        Assert.IsTrue(before != null && before.Split('\n').Length == 2, "the premise: the trash folder (two files) became a link after the tree delete listed it");
        Assert.AreEqual(before, tree(outside), "the tree delete deleted nothing through the link");
        Assert.AreEqual(1, s.sweepOrphans(true, new List<string> { "PeerB" }), "the sweep takes the trash link away");
        Assert.AreEqual(before, tree(outside), "…as a link: its target stays");
    }

    [TestMethod]
    public void treeDelete_aTrashFolderThatBecomesALinkWhileItsSubfolderIsListed_deletesNothingThroughIt()
    {
        using MediaSandbox sb = new MediaSandbox();
        ChatMediaStoreRules s = sb.store();
        Assert.IsTrue(s.put(MediaT.T, "PeerA", MediaT.Id1, V, J(1)) && s.put(MediaT.T, "PeerA", MediaT.Id2, V, J(2)) && s.put(MediaT.T, "PeerB", MediaT.Id1, V, J(3)), "two chats");
        string outside = Path.Combine(sb.parent, "outside-trash");
        string? before = null;
        withListed(p =>
        {
            string? up = Path.GetDirectoryName(p);
            if (before != null || up == null || !string.Equals(Path.GetDirectoryName(up), sb.root, StringComparison.Ordinal) || !Path.GetFileName(up).StartsWith(ChatMediaStoreRules.TrashPrefix, StringComparison.Ordinal)) return false;
            swap(up, outside);   // a chat folder inside the account's trash is listed: the TRASH folder above it becomes a link
            before = tree(outside);
            return false;
        }, () => ChatMediaStoreRules.wipe(sb.root));
        Assert.IsTrue(before != null && before.Split('\n').Length == 5, "the premise: the account's trash (two chat folders, three files) became a link while a chat folder in it was listed");
        Assert.AreEqual(before, tree(outside), "the tree delete deleted nothing through the link above it");
    }

    // —— I-3 a FIFO under a store name ——

    [TestMethod]
    public void get_aFifoUnderAStoreName_isAMissThatDoesNotWait()
    {
        using MediaSandbox sb = new MediaSandbox();
        ChatMediaStoreRules s = sb.store();
        Assert.IsTrue(s.put(MediaT.T, "PeerA", MediaT.Id1, V, J(1)), "a first entry");
        string name = MediaT.pathOf(s, MediaT.T, "PeerA", MediaT.Id2);
        fifo(name);
        Assert.IsTrue(within(name, "get", () => s.get(MediaT.T, "PeerA", MediaT.Id2, V)) == null, "get of a FIFO is a miss");
        Assert.IsFalse(File.Exists(name), "the FIFO failed the read checks and went (unlinked, never opened)");
        Assert.IsTrue(MediaT.same(J(1), within(name, "get of a real entry", () => s.get(MediaT.T, "PeerA", MediaT.Id1, V))), "the real entry beside it is served");
    }

    [TestMethod]
    public void countPruneScan_withAFifoUnderAStoreName_doNotWait()
    {
        using MediaSandbox sb = new MediaSandbox();
        ChatMediaStoreRules s = sb.small(5, 2);
        string src = MediaT.rooted("fifo-src.jpg");
        Assert.IsTrue(s.put(MediaT.T, "PeerA", MediaT.Id1, MediaT.ver(src), J(1)) && s.put(MediaT.T, "PeerB", MediaT.Id1, MediaT.ver(src), J(2)), "two entries from one source");
        string name = MediaT.pathOf(s, MediaT.T, "PeerA", MediaT.Id2);
        fifo(name);
        Assert.AreEqual(2, within(name, "the source scan", () => s.deleteSource(src)), "the scan deletes both entries and skips the FIFO (it reads no header from it)");
        Assert.IsTrue(File.Exists(name), "the scan deleted nothing it could not read");
        s.deleteChat("Unused");
        Assert.IsTrue(within(name, "the count", () => s.put(MediaT.T, "PeerB", "b1", V, J(3))), "the count (with the FIFO in it) does not wait; the put is kept");
        foreach (string id in new[] { "b2", "b3", "b4" }) Assert.IsTrue(within(name, "a put", () => s.put(MediaT.T, "PeerB", id, V, J(4))), "fill " + id + " (the FIFO counts as a file: 5 of 5)");
        Assert.IsTrue(within(name, "the prune", () => s.put(MediaT.T, "PeerB", "b5", V, J(5))), "at the bound the prune runs over the FIFO without waiting; the put is kept");
        Assert.IsTrue(sb.storeFiles().Length <= 5, "the bound holds");
    }
}
