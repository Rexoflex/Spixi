// revfix12 (P172). The REAL SeenGate.cs and SingleChatPage.Seen.cs over a model page (StubsRevFix12.cs), the REAL WipeRest.cs on real folders with real
// links, the REAL VoiceClips.cs over a stub recorder, and the names of SafetyRules.dialogName.
// NOT here (MAUI and platform code): the call sites (scripts/pins-revfix12/a-cs.mjs) and the phone (docs/walk-revfix12.md).
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading;
using IXICore.Streaming;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;
using SPIXI.VoIP;
using Spixi;

[TestClass]
public class RevFix12Tests
{
    /* ---- item 1: read only when it was on the screen ---- */
    internal static FriendMessage msg(byte n, bool mine = false, FriendMessageType type = FriendMessageType.standard) => new FriendMessage { id = new byte[] { 9, n }, localSender = mine, type = type, timestamp = 100 };

    internal static SingleChatPage page(int unread, params FriendMessage[] rows)
    {
        App.isInForeground = true;
        Microsoft.Maui.Controls.Application.Current = new App();
        SPushService.cleared.Clear();
        UIHelpers.pushed.Clear();
        FriendList.unread = 0;
        FriendList.gone = false;
        SPIXI.Meta.SNotificationPrefs.setContactMuted("A", false);
        SPIXI.Meta.SThreads.forget(null);
        SpixiContentPage.none(); App.returning = false;
        Friend f = new Friend();
        f.rows[0] = rows.ToList();
        f.metaData.unreadMessageCount = unread;
        return (SingleChatPage)SpixiContentPage.shows(new SingleChatPage(f));
    }

    static App app => (App)Microsoft.Maui.Controls.Application.Current!;
    internal static void until(Func<bool> done, string what) { for (int i = 0; i < 1200 && !done(); i++) Thread.Sleep(5); Assert.IsTrue(done(), what); }
    static void nothing(SingleChatPage p, int unread, string when)
    {
        Thread.Sleep(30);
        Assert.AreEqual(unread, p.friend.metaData.unreadMessageCount, when + ": the count stays");
        Assert.AreEqual(0, p.receipts.Count, when + ": no receipt");
        Assert.IsFalse(p.friend.rows[0].Any(m => m.read), when + ": no row is marked");
        Assert.AreEqual(0, SPushService.cleared.Count, when + ": the notifications stay");
        Assert.AreEqual(0, p.told.Count + UIHelpers.pushed.Count, when + ": the chats list hears nothing");
    }

    [TestMethod]
    public void a_hidden_page_marks_nothing_and_the_presented_one_marks_all()
    {
        SingleChatPage p = page(2, msg(1), msg(2), msg(3, mine: true));
        p.load();
        nothing(p, 2, "loaded, hidden");
        p.tick();
        nothing(p, 2, "the tick of a page that is still hidden");
        p.presented();
        until(() => SPushService.cleared.Count == 2, "the last step ran");
        Assert.AreEqual(0, p.friend.metaData.unreadMessageCount);
        Assert.AreEqual("0:0901 0:0902", string.Join(" ", p.receipts), "one receipt for each unread row, in order");
        Assert.AreEqual("row heart", string.Join(" ", p.told));
        Assert.AreEqual("count 0", string.Join(" ", UIHelpers.pushed));
        p.comes(msg(4));
        Assert.AreEqual("0:0904", p.receipts.Last(), "a message in a chat that was seen is marked at once");
        Assert.AreEqual(0, p.friend.metaData.unreadMessageCount);
    }

    [TestMethod]
    public void a_hidden_page_that_is_thrown_away_changes_nothing()
    {
        SingleChatPage p = page(1, msg(1));
        p.load();
        p.Dispose();
        p.presented();
        p.tick();
        p.Dispose();
        nothing2(p);
        void nothing2(SingleChatPage q) { q.told.RemoveAll(x => x == "photos" || x == "grants"); nothing(q, 1, "closed before it was shown"); }
    }

    [TestMethod]
    public void under_a_lock_or_with_the_app_away_it_waits_for_the_user()
    {
        foreach (bool locked in new[] { true, false })
        {
            SingleChatPage p = page(1, msg(1));
            p.load();
            if (locked) app.isAppLockActive = true; else App.isInForeground = false;
            p.presented();
            p.tick();
            nothing(p, 1, locked ? "locked" : "away");
            app.isAppLockActive = false;
            App.isInForeground = true;
            p.tick();
            until(() => p.receipts.Count == 1 && SPushService.cleared.Count == 2, "the tick after the unlock or the return marks it");
            Assert.AreEqual(0, p.friend.metaData.unreadMessageCount);
        }
        Assert.IsTrue(SeenGate.canLook(true, false));
        Assert.IsFalse(SeenGate.canLook(true, true) || SeenGate.canLook(false, false) || SeenGate.canLook(false, true));
    }

    [TestMethod]
    public void an_app_that_goes_away_during_the_marks_loses_none()
    {
        SingleChatPage p = page(9, Enumerable.Range(1, 9).Select(i => msg((byte)i)).ToArray());
        p.load();
        lock (p.receipts)
        {
            p.presented();   // the first mark waits for this lock
            Thread.Sleep(20);
            App.isInForeground = false;
        }
        until(() => p.receipts.Count == 9, "each row that the user saw");
        Assert.AreEqual(0, p.friend.metaData.unreadMessageCount);
    }

    [TestMethod]
    public void a_chat_that_is_closed_before_the_tick_counts_as_read_when_the_user_saw_it()
    {
        foreach (bool unlocked in new[] { true, false })
        {
            SingleChatPage p = page(1, msg(1));
            app.isAppLockActive = true;
            p.load();
            p.presented();
            app.isAppLockActive = !unlocked;
            p.Dispose();
            p.presented();
            p.Dispose();
            if (unlocked) { until(() => p.receipts.Count == 1 && SPushService.cleared.Count >= 2 && p.friend.metaData.unreadMessageCount == 0, "seen between the unlock and the close"); Thread.Sleep(50); }
            else { p.told.RemoveAll(x => x == "photos" || x == "grants"); nothing(p, 1, "closed under the lock"); }
        }
    }

    [TestMethod]
    public void a_chat_that_was_removed_under_the_lock_is_not_written_again()
    {
        SingleChatPage p = page(1, msg(1));
        app.isAppLockActive = true;
        p.load();
        p.presented();
        FriendList.gone = true;
        app.isAppLockActive = false;
        p.tick();
        Assert.IsTrue(p.seen);
        nothing(p, 1, "removed");
        FriendList.gone = false;
    }

    [TestMethod]
    public void a_page_that_was_shown_before_its_rows_came_marks_them_at_the_load()
    {
        SingleChatPage p = page(1, msg(1));
        p.presented();
        Assert.IsTrue(p.seen);
        p.load();
        Assert.AreEqual(1, p.receipts.Count);
        Assert.AreEqual(0, p.friend.metaData.unreadMessageCount);
        Assert.AreEqual(2, SPushService.cleared.Count);
    }

    [TestMethod]
    public void a_message_that_comes_while_the_page_is_hidden_counts_until_the_page_is_seen()
    {
        SingleChatPage p = page(0, msg(1, mine: true));
        p.load();
        p.comes(msg(2));
        p.comes(msg(3, mine: true));
        p.comes(msg(4, type: FriendMessageType.voiceCall));
        FriendMessage old = msg(5); old.timestamp = -1;
        p.comes(old);
        Assert.AreEqual(1, p.friend.metaData.unreadMessageCount, "the one that the unread rule counts");
        Assert.AreEqual(1, p.ownDot, "it is this chat's own, not 'elsewhere'");
        SPIXI.Meta.SNotificationPrefs.setContactMuted("A", true);
        Assert.AreEqual(0, p.ownDot, "a muted chat is not in the sum");
        SPIXI.Meta.SNotificationPrefs.setContactMuted("A", false);
        p.presented();
        until(() => p.receipts.Contains("0:0902"), "marked when seen");
        Assert.AreEqual(0, p.friend.metaData.unreadMessageCount);
        Assert.AreEqual(0, p.ownDot);
        p.friend.metaData.unreadMessageCount = 1;
        Assert.AreEqual(SeenNowFlags.On ? 1 : 0, p.ownDot, "nothing waits any more: with the switch the shown chat is never 'elsewhere'");
    }

    [TestMethod]
    public void a_second_load_while_hidden_sends_one_receipt_and_marks_the_row_that_core_holds()
    {
        FriendMessage first = msg(1), again = msg(1);
        SingleChatPage p = page(1, first);
        p.load();
        p.friend.rows[0] = new List<FriendMessage> { again };   // a re-read makes new objects
        p.load();
        p.presented();
        until(() => p.receipts.Count > 0 && SPushService.cleared.Count == 2, "marked");
        Thread.Sleep(20);
        Assert.AreEqual(1, p.receipts.Count);
        Assert.IsTrue(again.read && !first.read, "the object that is stored");
    }

    [TestMethod]
    public void a_step_is_held_or_runs_never_both_never_none()
    {
        for (int round = 0; round < 200; round++)
        {
            SeenGate g = new SeenGate();
            int ran = 0, n = 0;
            Thread t = new Thread(() => { for (int i = 0; i < 50; i++) { n++; if (!g.hold("k" + i, () => Interlocked.Increment(ref ran))) Interlocked.Increment(ref ran); } });
            t.Start();
            Thread.SpinWait(round * 20);
            foreach (Action a in g.open(true)) a();
            t.Join();
            Assert.AreEqual(n, ran, "round " + round);
            Assert.AreEqual(0, g.open(true).Count);
        }
    }

    [TestMethod]
    public void the_teardown_drops_the_photos_and_the_grants()
    {
        SingleChatPage p = page(0);
        p.Dispose();
        Assert.AreEqual("photos grants", string.Join(" ", p.told));
    }

    /* ---- item 2: what must go ---- */
    static string temp() { string d = Path.Combine(Path.GetTempPath(), "rf12-" + Guid.NewGuid().ToString("N")); Directory.CreateDirectory(d); return d; }
    static string put(params string[] parts) { string f = Path.Combine(parts); Directory.CreateDirectory(Path.GetDirectoryName(f)!); File.WriteAllText(f, "x"); return f; }

    [TestMethod]
    public void delete_account_takes_the_two_cache_folders_and_nothing_beside_them()
    {
        string root = temp(), cache = Path.Combine(root, "cache"), outside = put(root, "outside", "keep.txt");
        string picked = put(cache, WipeRest.PickerFolder, "a1", "letter.pdf"), shared = put(cache, "share", "b2", "photo.jpg"), late = put(cache, "share", "b3", "wallet.ixi");
        Directory.SetLastWriteTimeUtc(Path.GetDirectoryName(late)!, DateTime.UtcNow.AddMinutes(-61));
        string other = put(cache, "spixi-media1", "t.jpg"), file = put(cache, "shared"), above = put(root, "share", "keep.txt");
        Directory.CreateSymbolicLink(Path.Combine(cache, "share", "link"), Path.Combine(root, "outside"));
        List<string> failed = new List<string>();
        WipeRest.cacheCopies(cache, failed.Add);
        Assert.AreEqual(0, Directory.GetFileSystemEntries(Path.Combine(cache, "share")).Length + Directory.GetFileSystemEntries(Path.Combine(cache, WipeRest.PickerFolder)).Length, "both are empty: " + picked + shared + late);
        Assert.IsTrue(File.Exists(other) && File.Exists(file) && File.Exists(above) && Directory.Exists(cache), "the rest of the cache, the folder itself and its parent stay");
        Assert.IsTrue(File.Exists(outside), "a link inside goes as a link");
        WipeRest.cacheCopies(cache, failed.Add);
        Assert.AreEqual(0, failed.Count, "no folder is no failure");
        Directory.Delete(root, true);
    }

    [TestMethod]
    public void a_backup_that_was_just_shared_stays_for_the_app_that_reads_it()
    {
        string root = temp(), cache = Path.Combine(root, "cache");
        string wallet = put(cache, "share", "b1", "wallet.ixi"), account = put(cache, "share", "b2", "spixi.account.backup.ixi"), photo = put(cache, "share", "b3", "photo.jpg");
        string picked = put(cache, WipeRest.PickerFolder, "a1", "wallet.ixi");
        WipeRest.cacheCopies(cache, _ => { });
        Assert.IsTrue(File.Exists(wallet) && File.Exists(account));
        Assert.IsFalse(File.Exists(photo) || File.Exists(picked), "a file of a chat goes, and what the picker copied");
        Directory.Delete(root, true);
    }

    [TestMethod]
    public void a_link_in_the_place_of_a_folder_is_not_followed()
    {
        string root = temp(), cache = Path.Combine(root, "cache"), keep = put(root, "outside", "keep.txt");
        Directory.CreateDirectory(cache);
        DirectoryInfo link = new DirectoryInfo(Directory.CreateSymbolicLink(Path.Combine(cache, "share"), Path.Combine(root, "outside")).FullName);
        WipeRest.cacheCopies(cache, _ => { });
        Assert.IsTrue(File.Exists(keep));
        Assert.IsTrue(link.LinkTarget != null, "the link is not ours: it stays");
        Directory.Delete(root, true);
    }

    [TestMethod]
    public void no_cache_folder_or_a_relative_one_deletes_nothing()
    {
        string root = temp(), was = Directory.GetCurrentDirectory(), keep = put(root, "share", "keep.txt");
        try
        {
            Directory.SetCurrentDirectory(root);
            foreach (string? dir in new[] { null, "", ".", "x/.." }) WipeRest.cacheCopies(dir, _ => { });
            Assert.IsTrue(File.Exists(keep));
        }
        finally { Directory.SetCurrentDirectory(was); Directory.Delete(root, true); }
        Assert.AreEqual("2203693cc04e0be7f4f024d5f9499e13 share", string.Join(" ", WipeRest.CacheFolders));
    }

    sealed class Host : IVoiceHost
    {
        public List<string> heard = new List<string>();
        public Host(string key) { voiceChatKey = key; }
        public string voiceChatKey { get; }
        public bool voiceHostAlive => true;
        public void pushVoiceRec(string state, int ms, Func<bool>? valid = null) { lock (heard) heard.Add(state); }
        public void pushVoiceState(string id, string state, int pos, int dur) { }
        public void pushVoiceRecLevel(int level, Func<bool>? valid = null) { }
    }

    static Host kept(string key) { Host h = new Host(key); Assert.AreEqual(VoiceRecStart.Started, VoiceClips.startRecording(h)); VoiceClips.interruptHost(h, "test"); Assert.IsTrue(VoiceClips.keptMs(key) > 0, key + " is kept"); return h; }

    [TestMethod]
    public void a_removed_chat_takes_its_recording_and_no_other()
    {
        VoiceClips.forget(null);
        kept("a"); kept("b");
        VoiceClips.forget("a");
        Assert.AreEqual(0, VoiceClips.keptMs("a"));
        Assert.IsTrue(VoiceClips.keptMs("b") > 0);
        Host c = new Host("c");
        VoiceClips.startRecording(c);
        VoiceClips.forget("b");
        Assert.IsTrue(VoiceClips.isRecording, "another chat's recording goes on");
        Assert.AreEqual(0, VoiceClips.keptMs("b"));
        VoiceClips.forget("c");
        Assert.IsFalse(VoiceClips.isRecording);
        Assert.AreEqual(0, VoiceClips.keptMs("c"), "a running one ends without a clip");
        Assert.AreEqual("idle", c.heard.Last(), "its bar goes back to the input");
    }

    [TestMethod]
    public void a_wipe_takes_all_and_a_recording_that_is_stopping_leaves_no_clip()
    {
        kept("a"); kept("b");
        Host d = new Host("d");
        VoiceClips.startRecording(d);
        SAudioRecorder.stopping = () => VoiceClips.forget(null);   // the wipe comes while the recorder stops
        VoiceClips.interruptHost(d, "test");
        foreach (string k in new[] { "a", "b", "d" }) Assert.AreEqual(0, VoiceClips.keptMs(k), k);
        Assert.AreEqual("idle", d.heard.Last());
        Host e = kept("e");
        SAudioRecorder.stopping = null;
        Assert.AreEqual("stopped", e.heard.Last(), "a stop with no wipe keeps the clip, as before");
        VoiceClips.forget(null);
    }

    /* ---- item 3: a name in a native question ---- */
    [TestMethod]
    public void a_name_that_shows_nothing_gives_the_address()
    {
        foreach (string n in new[] { "\u200B", "\u2060", "\u3164", "\uFE0F", "\u200D", "\u200C\u200D", "\u00AD", "\u2800", "\u115F\u1160", "\uFFA0", "\uFEFF", "\u034F", "\u180E", "\u2061\u2064", " \u3164 \uFE0F ", "\U000E0067\U000E007F", "\U000E0100", "\u202E\u200B", "\u2065", "\uFFF3", "\U000E0002\U000E01F5", "\U0001D159", "\u180B\u180E" })
            Assert.AreEqual("4Addr", SafetyRules.dialogName(n, "4Addr"), string.Join(" ", n.Select(c => ((int)c).ToString("X4"))));
        Assert.AreEqual("", SafetyRules.dialogName("\u200B", "\u2060"), "nothing in both");
    }

    [TestMethod]
    public void emoji_and_scripts_with_joiners_stay_as_they_are()
    {
        foreach (string n in new[]
        {
            "\U0001F468\u200D\U0001F469\u200D\U0001F467\u200D\U0001F466",   // a family
            "\u2764\uFE0F\u200D\U0001F525 Ana", "1\uFE0F\u20E3", "\U0001F3F3\uFE0F\u200D\U0001F308",
            "\U0001F1F8\U0001F1EE", "\U0001F3F4\U000E0067\U000E0062\U000E0065\U000E006E\U000E0067\U000E007F",   // two flags
            "\u0915\u094D\u200D\u0937", "\u0930\u093E\u091C", "\u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u0645",   // Hindi, Persian
            "Jo\u0301zef", "\u0627\u06DD", "\uD55C\uAE00", "Bob Smith", "\u5F20\u3000\u4F1F",
            "\u845B\U000E0100\u57CE", "\u1820\u180B\u1828\u180E\u1820", "\U00011083\U000110BD",   // Japanese and Mongolian forms, the Kaithi number sign
        })
            Assert.AreEqual(n, SafetyRules.dialogName(n, "?"), string.Join(" ", n.Select(c => ((int)c).ToString("X4"))));
    }

    [TestMethod]
    public void signs_that_show_nothing_leave_a_name()
    {
        Assert.AreEqual("Bob", SafetyRules.dialogName("B\u200Bo\u2060b\uFEFF", "?"));
        Assert.AreEqual("Bob", SafetyRules.dialogName("Bob\u200D", "?"));
        Assert.AreEqual("Bob", SafetyRules.dialogName("Bob\U000E0067\U000E007F", "?"), "tags that follow no flag");
        Assert.AreEqual("\u2764\uFE0F", SafetyRules.dialogName("\u2764\uFE0F\uFE0F\uFE0F", "?"));
        Assert.AreEqual("A B", SafetyRules.dialogName("A\u3164B", "?"));
    }
}
