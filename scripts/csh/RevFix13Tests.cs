// revfix13 (P179) — ArrivalGuard.change: the answer to a payment request ("paid", "declined") in each order with the loads of the chat, over CoreModel (ArrivalGuardTests.cs: Core's
// list, its files, its late writer). `plain` is the way without it: the row that the caller holds is changed and a write is asked for. The run with the real Core: scripts/pins-revfix13/pay-run.mjs.
using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class RevFix13Tests
{
    const int CH = 0, N = 60;   // 60 rows; row 55 is the request

    sealed class Chat
    {
        public readonly CoreModel core = new CoreModel(); public readonly ArrivalGuard<GMsg> guard = new ArrivalGuard<GMsg>(m => m.id, m => m.ts);
        public readonly byte[] id = BitConverter.GetBytes(55); public long now = 100000; public GMsg held; public readonly bool plain; public Action? beforeNote;
        public Chat(bool plain)
        {
            this.plain = plain;
            for (int i = 1; i <= N; i++) core.arrive(new GMsg(i, i), CH, null, i);
            core.writerPass(); core.freeMemory(); load(20);
            held = core.getMessages(CH).First(m => m.n == 55);
        }
        public static bool open(GMsg m) => !m.text.StartsWith(":");
        public bool answer(Func<List<GMsg>?>? list = null)
        {
            if (plain) { held.text = ":x"; core.requestWrite(CoreModel.A, CH); return true; }
            return guard.change(CoreModel.A, CH, id, list ?? (() => core.getMessages(CH)), open, m => m.text = ":x", () => { beforeNote?.Invoke(); return now; }, core);
        }
        public void load(int window, Action? before = null, Action? after = null)
        {
            guard.beforeReread(CoreModel.A, CH, core);
            before?.Invoke();
            var list = core.getMessages(CH, window);
            after?.Invoke();
            guard.afterReread(CoreModel.A, CH, list, now, core);
        }
        public string stored() { core.writerPass(); core.freeMemory(); return core.getMessages(CH, 51).First(m => m.n == 55).text; }
    }

    /** With the rule the answer is kept; `lost` = the plain way loses it in this order. */
    static void both(string order, bool lost, Action<Chat> steps)
    {
        var c = new Chat(false); steps(c);
        Assert.AreEqual(":x", c.core.getMessages(CH).First(m => m.n == 55).text, order + ": the list");
        Assert.AreEqual(":x", c.core.diskText(CH, 55), order + ": in the file, before the late writer");
        Assert.AreEqual(":x", c.stored(), order + ": after a restart");
        Assert.AreEqual(N, c.core.disk[CH].Count, order + ": no row is lost, none is there two times");
        var p = new Chat(true); steps(p);
        Assert.AreEqual(lost ? "m55" : ":x", p.stored(), order + ": the plain way");
    }

    [TestMethod] public void an_answer_is_in_the_file_at_once() => both("no load", false, c => c.answer());

    [TestMethod] public void a_load_before_the_answer() => both("the older rows, then the answer", true, c => { c.load(40); c.answer(); });

    [TestMethod] public void a_load_right_after_the_answer() => both("the answer, then the older rows", true, c => { c.answer(); c.load(40); });

    [TestMethod] public void a_chat_that_is_opened_again_after_the_answer() => both("the answer, then a new page", true, c => { c.answer(); c.core.freeMemory(); c.load(20); });

    [TestMethod] public void an_answer_in_the_middle_of_a_load_before_its_read() => both("before the read", true, c => c.load(40, before: () => c.answer()));

    [TestMethod] public void an_answer_in_the_middle_of_a_load_after_its_read() => both("after the read", true, c => c.load(40, after: () => c.answer()));

    [TestMethod]
    public void a_read_that_replaces_the_list_during_the_answer()
    {
        var c = new Chat(false); int asked = 0;
        // the first look gets the old list; then a whole load of another thread replaces it, before the row of the old list is changed
        Assert.IsTrue(c.answer(() => { var l = c.core.getMessages(CH); if (asked++ == 0) c.load(40); return l; }));
        Assert.IsTrue(asked >= 3, "it looks again until the row in the list is changed: " + asked);
        Assert.AreEqual(":x", c.core.getMessages(CH).First(m => m.n == 55).text); Assert.AreEqual(":x", c.stored());
    }

    [TestMethod]
    public void a_read_between_the_mark_and_the_write()
    {
        var c = new Chat(false); List<GMsg>? read = null;
        // the row is changed; then another thread's load reads the old file and replaces the list, and the write of the answer writes that list
        c.beforeNote = () => { c.beforeNote = null; read = c.core.getMessages(CH, 40); };
        Assert.IsTrue(c.answer());
        Assert.AreEqual(":x", c.core.diskText(CH, 55), "in the file at the end of the answer");
        c.guard.afterReread(CoreModel.A, CH, read!, c.now, c.core);
        Assert.AreEqual(":x", c.core.getMessages(CH).First(m => m.n == 55).text); Assert.AreEqual(":x", c.stored());
    }

    [TestMethod]
    public void a_shorter_read_between_the_mark_and_the_write()
    {
        var c = new Chat(false);
        // another thread's load leaves only the last 3 rows, and the write of the answer writes those: the look after the write finds it
        c.beforeNote = () => { c.beforeNote = null; c.core.getMessages(CH, 3); };
        Assert.IsTrue(c.answer(() =>
        {
            var l = c.core.getMessages(CH);   // as SPayments.rowsWith: a list without the row is read again whole
            if (l.All(m => m.n != 55)) { c.guard.beforeReread(CoreModel.A, CH, c.core); l = c.core.getMessages(CH, 1000); c.guard.afterReread(CoreModel.A, CH, l, c.now, c.core); }
            return l;
        }));
        Assert.AreEqual(":x", c.core.diskText(CH, 55), "in the file at the end of the answer"); Assert.AreEqual(N, c.core.disk[CH].Count);
    }

    [TestMethod]
    public void a_load_that_put_the_row_back_and_has_not_marked_it_yet()
    {
        var c = new Chat(false); int looks = 0;
        // another thread's load: it read the file from before the answer, and after the write of the answer it put the noted row into that list; its own mark comes later
        Assert.IsTrue(c.answer(() =>
        {
            if (looks++ != 1) return c.core.getMessages(CH);
            var noted = c.core.getMessages(CH).First(m => m.n == 55); c.core.disk[CH].First(m => m.n == 55).text = "m55";
            var l = c.core.getMessages(CH, 40); l[l.FindIndex(m => m.n == 55)] = noted; return l;
        }));
        Assert.AreEqual(":x", c.core.diskText(CH, 55), "in the file at the end of the answer"); Assert.AreEqual(N, c.core.disk[CH].Count);
    }

    [TestMethod]
    public void the_list_of_an_unfinished_load_gets_no_further_write()
    {
        // 300 old rows, ten in each second; the load of another thread has read the file with the answer in it, and has not cut its first second yet
        var core = new CoreModel(); var guard = new ArrivalGuard<GMsg>(m => m.id, m => m.ts);
        for (int i = 1; i <= 300; i++) core.arrive(new GMsg(i, i / 10), CH, null, i);
        core.writerPass(); core.freeMemory(); core.getMessages(CH, 21);
        int looks = 0;
        Assert.IsTrue(guard.change(CoreModel.A, CH, BitConverter.GetBytes(295), () => looks++ == 1 ? core.getMessages(CH, 45) : core.getMessages(CH), Chat.open, m => m.text = ":x", () => 1000, core));
        core.writerPass();
        Assert.AreEqual(":x", core.diskText(CH, 295)); Assert.AreEqual(300, core.disk[CH].Count, "no old row leaves the file");
    }

    [TestMethod]
    public void an_older_change_of_the_row_does_not_come_back()
    {
        var c = new Chat(false);
        c.core.update(CH, 55, "m55 again", c.guard, c.now);   // the ledger holds this row for 5 s
        c.load(40, after: () => c.answer());                   // the load has the copy from the file, the answer changes it, then the load asks the ledger
        Assert.AreEqual(":x", c.core.getMessages(CH).First(m => m.n == 55).text); Assert.AreEqual(":x", c.stored());
    }

    [TestMethod]
    public void messages_that_come_during_each_write_do_not_hold_it()
    {
        var c = new Chat(false); int n = 100;
        c.core.duringWrite = ch => { if (n < 400) c.core.arrive(new GMsg(n, n), CH, c.guard, c.now); n++; };
        int before = c.core.writes; Assert.IsTrue(c.answer());
        Assert.IsTrue(c.core.writes - before <= 3, "writes for one answer: " + (c.core.writes - before));
        c.core.duringWrite = null; Assert.AreEqual(":x", c.core.diskText(CH, 55));
        c.load(500); Assert.AreEqual(":x", c.stored()); Assert.IsTrue(c.core.onDisk(CH, n - 1), "and the messages are kept");
    }

    [TestMethod]
    public void a_row_that_is_deleted_during_the_answer_ends_it()
    {
        var c = new Chat(false);
        c.beforeNote = () => { c.beforeNote = null; c.core.deleteMessage(CH, 55); };
        Assert.IsTrue(c.answer()); Assert.IsFalse(c.core.inCache(CH, 55));
    }

    [TestMethod]
    public void an_answered_row_is_not_answered_again_and_a_row_that_is_not_there_changes_nothing()
    {
        var c = new Chat(false); Assert.IsTrue(c.answer()); int writes = c.core.writes;
        Assert.IsFalse(c.guard.change(CoreModel.A, CH, c.id, () => c.core.getMessages(CH), Chat.open, m => m.text = "::other", () => c.now, c.core), "answered already");
        Assert.IsFalse(c.guard.change(CoreModel.A, CH, BitConverter.GetBytes(999), () => c.core.getMessages(CH), Chat.open, m => m.text = ":y", () => c.now, c.core), "no such row");
        Assert.IsFalse(c.guard.change(CoreModel.A, CH, c.id, () => null, Chat.open, m => m.text = ":y", () => c.now, c.core), "no list");
        Assert.AreEqual(":x", c.stored()); Assert.AreEqual(writes, c.core.writes, "and nothing is written");
    }

    [TestMethod]
    public void a_message_that_came_a_moment_before_the_answer_is_kept_too()
    {
        var c = new Chat(false);
        c.core.arrive(new GMsg(61, 61), CH, c.guard, c.now); c.load(40, before: () => c.answer());
        Assert.AreEqual(":x", c.stored()); Assert.IsTrue(c.core.onDisk(CH, 61)); Assert.AreEqual(N + 1, c.core.disk[CH].Count);
    }
}
