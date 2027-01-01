// revfix6 (P184). EXECUTED: the REAL SeenGate.cs and SingleChatPage.Seen.cs over the model page of StubsRevFix12.cs, with the switch SeenNow ON and OFF
// (the table: what happens × where the chat is); the REAL FileMatch.cs and SFileOwners.cs over real files and the real store; the REAL PageFiles.cs on
// real folders; the rule of the Mac's notices.
// NOT here (MAUI and platform code): the call sites (scripts/pins-revfix6/a-cs.mjs) and a device (docs/walk-revfix6.md).
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading;
using IXICore;
using IXICore.Streaming;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;
using SPIXI.Meta;
using Spixi;

[TestClass]
public class RevFix6Tests
{
    static FriendMessage msg(byte n, bool mine = false, FriendMessageType type = FriendMessageType.standard) => RevFix12Tests.msg(n, mine, type);
    static App app => (App)Microsoft.Maui.Controls.Application.Current!;
    static void until(Func<bool> done, string what) => RevFix12Tests.until(done, what);
    static void settle() => Thread.Sleep(25);

    static void with(bool on, Action body)
    {
        var d = Preferences.Default.d; var kept = d.ToArray();
        try { d.Clear(); Preferences.Default.Set("devMode", true); Preferences.Default.Set(SeenNowFlags.Key, on ? 1 : 0); SeenNowFlags.read(); body(); }
        finally { d.Clear(); foreach (var k in kept) d[k.Key] = k.Value; SeenNowFlags.read(); }
    }

    /** A chat that the user looked at: one message of his own, nothing unread. */
    static SingleChatPage seen()
    {
        SingleChatPage p = RevFix12Tests.page(0, msg(1, mine: true));
        p.open(); p.presented();
        until(() => SPushService.cleared.Count == 2, "the open is over");
        SPushService.cleared.Clear(); p.told.Clear(); UIHelpers.pushed.Clear();
        return p;
    }

    /* ---- items 1 and 2: the table ---- */
    static readonly string[] Places = { "over the list", "right pane, info beside", "under another page", "another thread" };
    static readonly string[] Events = { "message comes", "return", "idle lock", "return to a lock", "lock shown in place", "another window", "screen off", "notice tapped" };

    /** One cell: "<at the arrival> <counted?> <notice?> > <after the event>". */
    static string cell(string place, string ev, bool read)
    {
        SingleChatPage p = seen();
        if (place == Places[1]) SpixiContentPage.shows(new SpixiContentPage(), 2);
        if (place == Places[2]) SpixiContentPage.shows(new SpixiContentPage());
        int channel = place == Places[3] ? 1 : 0;
        if (channel == 1) p.friend.rows[1] = new List<FriendMessage>();
        bool away = ev is "return" or "another window" or "screen off" or "notice tapped";
        if (away) App.isInForeground = false;
        if (ev is "idle lock" or "lock shown in place") app.isAppLockActive = true;   // the app stays in front
        if (ev == "return to a lock") { App.isInForeground = false; App.returning = true; App.isInForeground = true; }   // OnResume, the lock is not decided yet
        FriendMessage m = msg(7);
        bool notice = p.comes(m, channel);
        if (!away) p.tick();   // the tick stands still while the app is away
        if (ev == "return to a lock") { app.isAppLockActive = true; App.returning = false; p.tick(); }
        if (ev == "lock shown in place") p.load();   // the page under it draws its rows again
        settle();
        string then = (m.read ? "read" : "waits") + (p.friend.metaData.unreadMessageCount == 1 ? " counted" : "") + (notice ? " notice" : "");
        App.isInForeground = true;
        app.isAppLockActive = false;
        if (ev == "notice tapped" && channel == 1) { SThreads.want(p.friend, 1); p.openWanted(); }
        p.tick();
        if (read) until(() => p.receipts.Count > 0, place + ", " + ev + ": it is read");
        settle(); p.tick(); settle();   // a second look changes nothing
        Assert.IsTrue(p.receipts.Count <= 1 && (p.receipts.Count == 1) == m.read, place + ", " + ev + ": a receipt for a row that is marked, one time");
        Assert.AreEqual(m.read || p.friend.metaData.unreadMessageCount == 0 ? 0 : 1, p.friend.metaData.unreadMessageCount, place + ", " + ev);
        return then + " > " + (m.read ? "read" : "waits") + (p.friend.metaData.unreadMessageCount == 1 ? " counted" : "");
    }

    static void table(bool on, params string[] rows) => with(on, () =>
    {
        List<string> wrong = new List<string>();
        for (int e = 0; e < Events.Length; e++)
        {
            string[] want = rows[e].Split('|').Select(x => x.Trim()).ToArray();
            for (int c = 0; c < Places.Length; c++) { string got = cell(Places[c], Events[e], want[c].EndsWith("> read")); if (got != want[c]) wrong.Add(Events[e] + " / " + Places[c] + ": " + got + " (want " + want[c] + ")"); }
        }
        Assert.AreEqual("", string.Join("\n", wrong));
    });

    const string READ = "read > read", WAITS = "waits counted notice > read", STAYS = "waits counted notice > waits counted";

    [TestMethod]
    public void the_table_with_the_switch()
    {
        table(true,
            READ + "|" + READ + "|" + STAYS + "|" + STAYS,
            WAITS + "|" + WAITS + "|" + STAYS + "|" + STAYS,
            WAITS + "|" + WAITS + "|" + STAYS + "|" + STAYS,
            WAITS + "|" + WAITS + "|" + STAYS + "|" + STAYS,
            WAITS + "|" + WAITS + "|" + STAYS + "|" + STAYS,
            WAITS + "|" + WAITS + "|" + STAYS + "|" + STAYS,
            WAITS + "|" + WAITS + "|" + STAYS + "|" + STAYS,
            WAITS + "|" + WAITS + "|" + STAYS + "|" + WAITS);
    }

    [TestMethod]
    public void the_table_without_the_switch()
    {
        const string LOST = "waits notice > waits";
        table(false,
            READ + "|" + READ + "|" + READ + "|" + STAYS,
            LOST + "|" + LOST + "|" + LOST + "|" + STAYS,
            READ + "|" + READ + "|" + READ + "|" + STAYS,
            READ + "|" + READ + "|" + READ + "|" + STAYS,
            READ + "|" + READ + "|" + READ + "|" + STAYS,
            LOST + "|" + LOST + "|" + LOST + "|" + STAYS,
            LOST + "|" + LOST + "|" + LOST + "|" + STAYS,
            LOST + "|" + LOST + "|" + LOST + "|" + WAITS);
        with(false, () =>
        {
            SingleChatPage p = seen();
            SThreads.count(p.friend, 0);
            p.tick(); settle();
            Assert.AreEqual(0, p.told.Count, "one look, then the tick does nothing");
        });
    }

    [TestMethod]
    public void what_lies_over_a_page()
    {
        Assert.IsFalse(SeenGate.covered(false, true, Array.Empty<(bool, int)>()));
        Assert.IsTrue(SeenGate.covered(true, true, Array.Empty<(bool, int)>()), "a pushed page");
        Assert.IsFalse(SeenGate.covered(false, true, new[] { (false, 2) }), "chat info beside it");
        Assert.IsTrue(SeenGate.covered(false, false, new[] { (false, 2) }), "a narrow window: the same page takes all of it");
        Assert.IsTrue(SeenGate.covered(false, true, new[] { (false, 1) }) && SeenGate.covered(false, true, new[] { (false, -1) }) && SeenGate.covered(false, true, new[] { (false, 2), (false, 1) }));
        Assert.IsFalse(SeenGate.covered(false, true, new[] { (true, -1) }), "on its way out");
    }

    [TestMethod]
    public void a_page_that_goes_shows_the_chat_again()
    {
        with(true, () =>
        {
            SingleChatPage p = seen();
            Utils.pushed = new Microsoft.Maui.Controls.Page();
            p.comes(msg(7)); p.tick(); settle();
            Assert.AreEqual("0 1", p.receipts.Count + " " + p.friend.metaData.unreadMessageCount, "a mini app over the chat");
            Utils.pushed = null;
            p.tick();
            until(() => p.receipts.Count == 1 && p.friend.metaData.unreadMessageCount == 0 && p.told.Contains("row"), "the look after it");
        });
    }

    [TestMethod]
    public void many_messages_while_away_each_get_one_receipt_in_order()
    {
        with(true, () =>
        {
            SingleChatPage p = seen();
            App.isInForeground = false;
            for (byte n = 10; n < 130; n++) p.comes(msg(n));
            FriendMessage again = msg(10); p.friend.rows[0][1] = again;   // a re-read makes new objects
            p.load();
            App.isInForeground = true;
            p.tick(); p.tick();
            until(() => p.receipts.Count >= 120 && p.friend.metaData.unreadMessageCount == 0, "all of them, more than the 50 of the last page");
            settle();
            Assert.AreEqual(string.Join(" ", Enumerable.Range(10, 120).Select(n => "0:09" + n.ToString("x2"))), string.Join(" ", p.receipts));
            Assert.IsTrue(again.read, "the object that is stored");
        });
    }

    [TestMethod]
    public void each_time_away_has_its_own_steps()
    {
        with(true, () =>
        {
            SingleChatPage p = seen();
            for (int round = 1; round <= 3; round++)
            {
                SPushService.cleared.Clear();
                app.isAppLockActive = true;
                p.load();   // the page draws its rows again under the lock; nothing is unread
                Assert.AreEqual(0, SPushService.cleared.Count, "under the lock");
                app.isAppLockActive = false;
                p.tick();
                until(() => SPushService.cleared.Count == 2, "round " + round);
            }
        });
    }

    [TestMethod]
    public void the_return_waits_for_the_decision_about_the_lock()
    {
        with(true, () =>
        {
            SingleChatPage p = seen();
            App.isInForeground = false; App.returning = true; App.isInForeground = true;
            p.comes(msg(7)); p.tick(); settle();
            Assert.AreEqual(0, p.receipts.Count, "in front, and the lock is not decided");
            app.isAppLockActive = true; App.returning = false;
            p.tick(); settle();
            Assert.AreEqual(0, p.receipts.Count, "the lock came");
            app.isAppLockActive = false;
            p.tick();
            until(() => p.receipts.Count == 1, "unlocked");
        });
    }

    [TestMethod]
    public void a_missed_call_or_a_heart_goes_at_the_next_look()
    {
        with(true, () =>
        {
            SingleChatPage p = seen();
            app.isAppLockActive = true;
            Assert.IsFalse(p.seesNow(0), "VoIPManager and StreamProcessor count it");
            SThreads.count(p.friend, 0);
            p.tick(); settle();
            Assert.AreEqual(1, p.friend.metaData.unreadMessageCount);
            Assert.AreEqual(0, p.ownDot - 1, "it is this chat's own, not 'elsewhere'");
            app.isAppLockActive = false;
            p.tick();
            until(() => SPushService.cleared.Contains("call") && p.friend.metaData.unreadMessageCount == 0, "the count and the row of the call");
            p.told.Clear(); p.tick(); settle();
            Assert.AreEqual(0, p.told.Count, "nothing more to do");
            SReactionFlags.set(p.friend.walletAddress.ToString()); SPushService.cleared.Clear();
            Assert.IsFalse(p.seesNow(1), "a heart for a message of another thread");
            p.tick(); settle();
            Assert.AreEqual(0, p.told.Count + SPushService.cleared.Count, "it stays, and the row of a call too");
            app.isAppLockActive = true; Assert.IsFalse(p.seesNow(0), "a heart for this thread"); app.isAppLockActive = false;
            p.tick();
            until(() => p.told.Contains("heart"), "the heart");
            SReactionFlags.clear(p.friend.walletAddress.ToString());
        });
    }

    [TestMethod]
    public void a_chat_that_closes_counts_as_read_only_when_nothing_lay_over_it()
    {
        with(true, () =>
        {
            foreach (string how in new[] { "under a page, both go", "under a page that is pushed", "under the chat that takes its place", "the page over it goes, then the chat", "chat info stays beside it", "unlocked, then closed" })
            {
                SingleChatPage p = seen();
                bool covered = how[..5] == "under";
                SpixiContentPage? over = how.Contains("unlocked") || how.Contains("pushed") ? null : SpixiContentPage.shows(new SpixiContentPage(), how.Contains("beside") ? 2 : -1);
                if (how.Contains("pushed")) Utils.pushed = new Microsoft.Maui.Controls.Page();
                if (over == null || how.Contains("beside")) app.isAppLockActive = true;
                p.comes(msg(7));
                app.isAppLockActive = false;   // no tick comes before the close
                bool goesFirst = over != null && !how.Contains("place") && !how.Contains("beside");
                if (goesFirst) SpixiContentPage.close(over!);
                SpixiContentPage.close(p, later: goesFirst && !covered);
                if (!covered) until(() => p.receipts.Count > 0, "the last look");
                settle();
                Assert.AreEqual(covered ? 0 : 1, p.receipts.Count, how);
                Assert.AreEqual(covered ? 1 : 0, p.friend.metaData.unreadMessageCount);
            }
        });
    }

    [TestMethod]
    public void one_caller_marks_a_row()
    {
        with(true, () =>
        {
            for (int round = 0; round < 40; round++)
            {
                SingleChatPage p = seen();
                app.isAppLockActive = true;
                for (byte n = 10; n < 60; n++) p.comes(msg(n));
                app.isAppLockActive = false;
                Thread t = new Thread(() => p.load());
                t.Start(); p.tick(); t.Join();
                until(() => p.friend.rows[0].TrueForAll(m => m.read || m.localSender), "all marked");
                until(() => p.receipts.Count >= 50, "all sent"); settle();
                Assert.AreEqual(50, p.receipts.Count, "round " + round);
            }
        });
    }

    [TestMethod]
    public void the_first_look_is_the_same_with_and_without_the_switch()
    {
        foreach (bool on in new[] { true, false })
            with(on, () =>
            {
                RevFix12Tests t = new RevFix12Tests();
                t.a_hidden_page_marks_nothing_and_the_presented_one_marks_all();
                t.a_hidden_page_that_is_thrown_away_changes_nothing();
                t.under_a_lock_or_with_the_app_away_it_waits_for_the_user();
                t.an_app_that_goes_away_during_the_marks_loses_none();
                t.a_chat_that_is_closed_before_the_tick_counts_as_read_when_the_user_saw_it();
                t.a_chat_that_was_removed_under_the_lock_is_not_written_again();
                t.a_page_that_was_shown_before_its_rows_came_marks_them_at_the_load();
                t.a_message_that_comes_while_the_page_is_hidden_counts_until_the_page_is_seen();
                t.a_second_load_while_hidden_sends_one_receipt_and_marks_the_row_that_core_holds();
            });
    }

    [TestMethod]
    public void the_switch_and_its_row()
    {
        foreach (var (dev, stored, on) in new (bool, int?, bool)[] { (false, null, true), (true, null, true), (false, 0, true), (true, 0, false), (true, 1, true) })
            with(true, () =>
            {
                Preferences.Default.d.Clear(); Preferences.Default.Set("devMode", dev);
                if (stored != null) Preferences.Default.Set("flagSeenNow", stored.Value);
                SeenNowFlags.read();
                Assert.AreEqual(on, SeenNowFlags.On, "dev " + dev + " stored " + stored);
                var L = IXICore.Meta.Logging.lines;
                lock (L) Assert.AreEqual("[FLAGS] seennow on=" + (on ? "1" : "0"), L[L.Count - 1], "its line");
            });
        int i = Array.FindIndex(SwitchRowRules.Rows, r => r.Name == "seennow" && r.Key == SeenNowFlags.Key);
        Assert.IsTrue(i > 0 && SwitchRowRules.Rows[i - 1].Name == "phonefont", "its Developer row, right after phonefont");
        Assert.AreEqual(1, NetPauseFlags.rowAbsent(SeenNowFlags.Key), "an absent key shows ON");
    }

    /* ---- item 3: whose file is it ---- */
    static void store(Action<string> body)
    {
        string dir = Path.Combine(Path.GetTempPath(), "rf6-" + Guid.NewGuid().ToString("N")); Directory.CreateDirectory(dir);
        var was = SLocalOnlyStore.folder;
        try { SLocalOnlyStore.resetForTests(); SLocalOnlyStore.folder = () => dir; body(dir); }
        finally { SLocalOnlyStore.resetForTests(); SLocalOnlyStore.folder = was; Directory.Delete(dir, true); }
    }
    static FriendMessage file(byte n, ulong size, string name = "a.docx") => new FriendMessage { id = new byte[] { 3, n }, type = FriendMessageType.fileHeader, message = "u:" + name + ":" + size, fileSize = size };
    static string put(string dir, int bytes, string name = "a.docx") { string p = Path.Combine(dir, name); File.WriteAllBytes(p, new byte[bytes]); return p; }
    static string hex(FriendMessage m) => Crypto.hashToString(m.id);

    [TestMethod]
    public void a_file_that_the_user_edited_is_still_his()
    {
        store(dir =>
        {
            FriendMessage a = file(1, 20), b = file(2, 30);
            string p = put(dir, 20);
            SFileOwners.wrote("a.docx", hex(a), true);
            put(dir, 25);
            Assert.IsTrue(FileMatch.matches(a, p), "edited");
            Assert.IsFalse(FileMatch.matches(b, p), "another message that had this name before");
            SLocalOnlyStore.flush(); SLocalOnlyStore.resetForTests();
            Assert.IsTrue(FileMatch.matches(a, p), "after a restart");
            File.Delete(p);
            Assert.IsFalse(FileMatch.matches(a, p), "deleted is deleted");
            put(dir, 30); SFileOwners.wrote("a.docx", hex(b), true);
            Assert.IsFalse(FileMatch.matches(a, p), "another file took the path");
            Assert.IsTrue(FileMatch.matches(b, p));
            put(dir, 31);
            Assert.IsTrue(FileMatch.matches(b, p) && !FileMatch.matches(a, p), "and was edited");
            put(dir, 20);
            Assert.IsTrue(FileMatch.matches(a, p), "the size of the message is enough, as before");
            put(dir, 31); SFileOwners.wrote("a.docx", "", true);
            Assert.IsFalse(FileMatch.matches(a, p) || FileMatch.matches(b, p), "a file that no message has: the old owner goes");
            SFileOwners.wrote("a.docx", hex(b), true);
            Assert.IsTrue(FileMatch.matches(b, p));
            SFileOwners.clear();
            Assert.IsFalse(FileMatch.matches(b, p), "a wipe takes the store");
        });
    }

    [TestMethod]
    public void a_file_from_before_the_store_gets_its_owner_when_it_is_opened()
    {
        store(dir =>
        {
            FriendMessage a = file(1, 20), b = file(2, 20), mine = file(3, 20); mine.localSender = true;
            string p = put(dir, 20);
            FileMatch.opened(mine, p); FileMatch.opened(file(4, 99), p); FileMatch.opened(a, null);
            FileMatch.opened(a, p); FileMatch.opened(b, p);
            put(dir, 21);
            Assert.IsTrue(FileMatch.matches(a, p), "opened, then edited");
            Assert.IsFalse(FileMatch.matches(b, p) || FileMatch.matches(mine, p) || FileMatch.matches(file(4, 99), p), "the first word stays; an own file and a file of another size get none");
        });
    }

    [TestMethod]
    public void two_spellings_of_one_name_have_one_owner()
    {
        store(dir =>
        {
            foreach (var (one, two) in new[] { ("caf\u00e9.txt", "cafe\u0301.txt"), ("A.TXT", "a.txt"), ("\u03bf\u03c2.txt", "\u03bf\u03c3.txt") })
            {
                FriendMessage a = file(1, 20), b = file(2, 30);
                SFileOwners.wrote(one, hex(a), true); SFileOwners.wrote(two, hex(b), true);
                Assert.IsFalse(FileMatch.matches(a, put(dir, 31, one)), one);
                Assert.IsTrue(FileMatch.matches(b, put(dir, 31, two)), two);
            }
        });
    }

    [TestMethod]
    public void the_store_keeps_the_newest_and_no_name()
    {
        store(dir =>
        {
            string p = put(dir, 1, "0.bin"), q = put(dir, 1, "n,a|m e.bin");
            SFileOwners.wrote("0.bin", hex(file(1, 9)), true);
            SFileOwners.wrote("n,a|m e.bin", hex(file(2, 9)), true);
            Assert.IsTrue(FileMatch.matches(file(1, 9, "x"), p) && FileMatch.matches(file(2, 9, "x"), q), "any sign in a name");
            string raw = SLocalOnlyStore.get("file_owners");
            Assert.IsFalse(raw.Contains("bin") || raw.Contains("m e"), raw);
            for (int i = 1; i < SFileOwners.CAP; i++) SFileOwners.wrote(i + ".txt", hex(file(5, 9)), true);
            Assert.IsFalse(FileMatch.matches(file(1, 9, "x"), p), "the oldest is out");
            Assert.IsTrue(FileMatch.matches(file(2, 9, "x"), q));
            Assert.AreEqual(SFileOwners.CAP, SLocalOnlyStore.get("file_owners").Split(',').Length);
        });
    }

    /* ---- item 4: the page files of the start ---- */
    [TestMethod]
    public void the_page_files_are_ours_after_a_start()
    {
        string root = Path.Combine(Path.GetTempPath(), "rf6-" + Guid.NewGuid().ToString("N")), a = Path.Combine(root, "app"), u = Path.Combine(root, "user");
        Directory.CreateDirectory(a); Directory.CreateDirectory(u);
        try
        {
            string ours = Path.Combine(a, "p.js"), there = Path.Combine(u, "p.js"), other = Path.Combine(root, "other.js");
            string text = new string('o', other.Length), bad = "0" + text[1..];   // as long as the target of the link below: a link has that size here
            File.WriteAllText(ours, text);
            void start(string why) { if (!PageFiles.same(ours, there)) PageFiles.put(ours, there); Assert.AreEqual(text, File.ReadAllText(there), why); Assert.IsTrue(PageFiles.same(ours, there), why + ": the next start only reads"); }
            Assert.IsFalse(PageFiles.same(ours, there), "not there");
            start("a new file");
            DateTime at = File.GetLastWriteTimeUtc(ours);
            File.SetLastWriteTimeUtc(there, at.AddDays(-1));
            Assert.IsTrue(PageFiles.same(ours, there), "the time alone says nothing");
            File.WriteAllText(there, bad); File.SetLastWriteTimeUtc(there, at);
            Assert.IsFalse(PageFiles.same(ours, there), "the same size and time");
            start("the same size and time");
            File.WriteAllText(there, text + "longer"); start("another size");
            File.WriteAllText(there, bad); File.SetAttributes(there, FileAttributes.ReadOnly); start("read-only");
            File.WriteAllText(other, text); File.Delete(there); File.CreateSymbolicLink(there, other);
            Assert.IsFalse(PageFiles.same(ours, there), "a link to the same bytes");
            start("a link");
            Assert.IsTrue(new FileInfo(there).LinkTarget == null && File.ReadAllText(other) == text);
            File.WriteAllText(there + ".new", "of a start that ended in the middle");
            File.WriteAllText(there, "old");
            bool held = false;
            using (new FileStream(ours, FileMode.Open, FileAccess.Read, FileShare.None))
                try { PageFiles.put(ours, there); } catch (IOException) { held = true; }
            Assert.IsTrue(held);
            Assert.AreEqual("old", File.ReadAllText(there), "ours cannot be read now: what is there stays");
            start("the next start");
            Assert.AreEqual(1, Directory.GetFiles(u).Length, "nothing is left beside it");
            Directory.CreateDirectory(Path.Combine(u, "q.js"));
            bool threw = false; try { PageFiles.put(ours, Path.Combine(u, "q.js")); } catch (Exception) { threw = true; }
            Assert.IsTrue(threw && File.ReadAllText(ours) == text, "what cannot be put there is said");
        }
        finally { foreach (string f in Directory.GetFiles(u)) File.SetAttributes(f, FileAttributes.Normal); Directory.Delete(root, true); }
    }

    /* ---- item 5: the Mac's notices ---- */
    [TestMethod]
    public void only_the_notices_of_a_chat_that_was_read_go()
    {
        Assert.IsTrue(SeenGate.noticeGoes(false, true, true, 0), "read");
        Assert.IsFalse(SeenGate.noticeGoes(false, true, true, 1), "unread");
        Assert.IsTrue(SeenGate.noticeGoes(false, false, false, 0), "the contact is gone");
        Assert.IsFalse(SeenGate.noticeGoes(false, false, false, 1), "its chat is not known, and one is unread");
        Assert.IsFalse(SeenGate.noticeGoes(false, true, false, 0), "a contact request that waits");
        foreach (bool known in new[] { true, false }) Assert.IsFalse(SeenGate.noticeGoes(true, known, true, 0), "a call row stays until its chat is open");
    }
}
