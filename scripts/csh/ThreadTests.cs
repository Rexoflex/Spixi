// The threads of a 1:1 chat: ThreadRules (pure), the REAL SThreads over a temp folder, the REAL SingleChatPage.Threads.cs over the model page
// of StubsRevFix12.cs. The model of Node (`comes`) is the three lines of Node.addMessageWithType that matter here; the real text runs with
// the real Ixian-Core in scripts/pins-agt/thread-run.mjs. The numbers in the names are the conditions of the contract (docs/contract-agt.md).
using IXICore;
using IXICore.Streaming;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;
using SPIXI.Meta;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading;

[TestClass]
public class ThreadTests
{
    private static int seed;
    private static string folder(Friend f) => Path.Combine(Config.spixiUserFolder, "Chats", f.walletAddress.ToString());

    private static string file(Friend f) => folder(f) + SThreads.FileEnd;

    private static Friend contact()
    {
        Spixi.App.isInForeground = true;
        Microsoft.Maui.Controls.Application.Current = new Spixi.App();
        FriendList.gone = false;
        SAgentChat.knows = false;
        SThreads.forget(null);
        Friend f = new Friend { walletAddress = new Address("Thr" + ++seed) };
        if (Directory.Exists(folder(f))) Directory.Delete(folder(f), true);
        SThreads.forget(f.walletAddress.ToString());
        return f;
    }

    /** Core and Node: a new message; `page` = the open page of the contact. */
    private static FriendMessage comes(Friend f, int channel, string text, bool mine = false, SingleChatPage? page = null, FriendMessageType type = FriendMessageType.standard)
    {
        int n = Interlocked.Increment(ref seed);
        FriendMessage m = new FriendMessage { id = new byte[] { 9, (byte)(n >> 8), (byte)n }, message = text, localSender = mine, type = type, timestamp = 1000 + n, receivedTimestamp = 1000 + n };
        f.getMessages(channel)!.Add(m);
        f.metaData.setLastMessage(m, channel);
        Directory.CreateDirectory(Path.Combine(folder(f), channel.ToString()));
        SThreads.arrived(f, channel, m);
        if (!(page?.shows(channel) ?? false) && UnreadRule.countsAsUnread(type, mine, false)) SThreads.count(f, channel);
        page?.rowElsewhere(m, channel);
        if (page != null && page.shows(channel)) { SThreads.seen(f, channel); m.read = true; }
        return m;
    }

    private static SingleChatPage open(Friend f) { SingleChatPage p = new SingleChatPage(f); p.presented(); p.open(); return p; }
    private static string last(SingleChatPage p, string command) => p.pushes.LastOrDefault(x => x.StartsWith(command + "(")) ?? "";
    /** The app is new: nothing in memory, the files stay. */
    private static void restart()
    {
        Dictionary<string, byte[]> kept = Directory.GetFiles(Path.Combine(Config.spixiUserFolder, "Chats"), "*" + SThreads.FileEnd).ToDictionary(p => p, File.ReadAllBytes);
        SThreads.forget(null);
        foreach (var k in kept) File.WriteAllBytes(k.Key, k.Value);
    }

    [TestMethod]
    public void c1_a_message_of_a_thread_that_is_not_on_the_page_is_counted_and_can_be_reached()
    {
        Friend f = contact();
        comes(f, 0, "zero");
        SingleChatPage p = open(f);
        Assert.AreEqual(0, f.metaData.unreadMessageCount, "the main chat is seen");
        Assert.IsFalse(p.shows(1), "a message of thread 1 is not seen now");
        comes(f, 1, "one", page: p);
        Assert.AreEqual(1, f.metaData.unreadMessageCount, "the count of the contact");
        Assert.AreEqual("setThreads(1|0||1|0)", last(p, "setThreads"), "the title says that one waits elsewhere");
        Assert.IsTrue(p.verb("ixian:threads:open:1"), "the verb");
        Assert.AreEqual(1, p.selectedChannel, "the page shows it");
        Assert.AreEqual(0, f.metaData.unreadMessageCount, "and the count is gone");
        Assert.AreEqual("setThreads(1|1||0|0)", last(p, "setThreads"));
    }

    [TestMethod]
    public void c1_each_thread_keeps_its_own_count_when_another_one_is_opened()
    {
        Friend f = contact();
        comes(f, 0, "a"); comes(f, 1, "b"); comes(f, 1, "c"); comes(f, 2, "d");
        Assert.AreEqual(4, f.metaData.unreadMessageCount);
        Assert.AreEqual("1 2 1", string.Join(" ", new[] { 0, 1, 2 }.Select(n => SThreads.unreadOf(f, n))));
        restart();
        Assert.AreEqual("1 2 1", string.Join(" ", new[] { 0, 1, 2 }.Select(n => SThreads.unreadOf(f, n))), "after a restart");
        SThreads.seen(f, 1);
        Assert.AreEqual("2: 1 0 1", f.metaData.unreadMessageCount + ": " + string.Join(" ", new[] { 0, 1, 2 }.Select(n => SThreads.unreadOf(f, n))));
        SThreads.seen(f, 0);
        Assert.AreEqual("1: 0 0 1", f.metaData.unreadMessageCount + ": " + string.Join(" ", new[] { 0, 1, 2 }.Select(n => SThreads.unreadOf(f, n))));
        f.metaData.unreadMessageCount = 0;   // the whole contact was set to "read"
        Assert.AreEqual(0, SThreads.unreadOf(f, 2), "no thread keeps a count that the contact does not have");
        comes(f, 2, "e");
        Assert.AreEqual("1: 0 0 1", f.metaData.unreadMessageCount + ": " + string.Join(" ", new[] { 0, 1, 2 }.Select(n => SThreads.unreadOf(f, n))));
    }

    [TestMethod]
    public void c1_what_waits_from_before_the_list_stands_in_its_thread()
    {
        Friend f = contact();
        foreach (int n in new[] { 0, 3, 5 }) Directory.CreateDirectory(Path.Combine(folder(f), n.ToString()));
        f.getMessages(0)!.Add(new FriendMessage { id = new byte[] { 1, 1 }, message = "x", read = true });
        f.getMessages(3)!.Add(new FriendMessage { id = new byte[] { 1, 2 }, message = "x" });
        f.getMessages(5)!.Add(new FriendMessage { id = new byte[] { 1, 3 }, message = "x", localSender = true });
        f.metaData.unreadMessageCount = 1;
        f.metaData.lastMessageChannel = 5;
        Assert.AreEqual("0 1 0", string.Join(" ", new[] { 0, 3, 5 }.Select(n => SThreads.unreadOf(f, n))));
        Assert.IsTrue(SThreads.any(f), "the folders of Core are the list");
        restart(); File.Delete(file(f));
        comes(f, 3, "the first one after the update");
        Assert.AreEqual("0 2 0", string.Join(" ", new[] { 0, 3, 5 }.Select(n => SThreads.unreadOf(f, n))), "it is counted one time");
    }

    [TestMethod]
    public void c1_a_page_that_is_still_hidden_counts_a_message_one_time_and_marks_only_what_it_shows()
    {
        Friend f = contact(); comes(f, 0, "zero"); comes(f, 1, "one"); SThreads.seen(f, 0); SThreads.seen(f, 1);
        SingleChatPage p = new SingleChatPage(f); p.open();   // not presented
        FriendMessage m = comes(f, 1, "two", page: p); f.getMessages(1)!.Remove(m); p.arrives(m, 1);   // Node, then the page
        Assert.AreEqual("1: 0 1", f.metaData.unreadMessageCount + ": " + SThreads.unreadOf(f, 0) + " " + SThreads.unreadOf(f, 1), "thread 1 counts it, the hidden page does not");
        FriendMessage a = new FriendMessage { id = new byte[] { 3, 3 }, message = "in the main chat" };
        p.comes(a, 0);
        Assert.AreEqual(1, SThreads.unreadOf(f, 0), "it counts one time: Node with the switch SeenNow, the page without it");
        p.openThread(1); p.presented();
        for (int i = 0; i < 400 && SThreads.unreadOf(f, 1) > 0; i++) Thread.Sleep(5);
        Thread.Sleep(30);
        Assert.AreEqual("1 0", SThreads.unreadOf(f, 0) + " " + SThreads.unreadOf(f, 1), "it was thread 1 that the user saw");
        Assert.IsFalse(a.read, "no mark and no receipt for the main chat");
    }

    [TestMethod]
    public void c2_the_main_chat_is_always_the_first_row_and_can_be_opened()
    {
        Friend f = contact();
        comes(f, 7, "seven"); comes(f, 0, "a call", type: FriendMessageType.sentFunds);
        Assert.AreEqual("0:1 7:1", string.Join(" ", SThreads.page(f, 0).rows.Select(r => r.n + ":" + r.unread)));
        SingleChatPage p = open(f);
        p.verb("ixian:threads:open:7"); p.verb("ixian:threads:open:0");
        Assert.AreEqual(0, p.selectedChannel);
        Assert.IsTrue(SThreads.exists(contact(), 0), "also with no message at all");
    }

    [TestMethod]
    public void c3_the_page_opens_on_the_thread_that_was_open_last_not_on_the_last_message()
    {
        Friend f = contact();
        comes(f, 0, "zero"); comes(f, 1, "one"); comes(f, 2, "two");
        Assert.AreEqual(0, open(f).selectedChannel, "nothing was open: the main chat");
        open(f).openThread(1);
        comes(f, 2, "the agent, or a reaction");
        restart();
        Assert.AreEqual(1, open(f).selectedChannel, "the one that was open last, after a restart too");
        SThreads.noticed(f, 2);
        Assert.AreEqual(1, open(f).selectedChannel, "a notification that nobody tapped changes nothing");
        Directory.Delete(folder(f), true); restart(); f.rows.Clear();
        Assert.AreEqual(0, open(f).selectedChannel, "its messages are gone (a restored account)");
    }

    [TestMethod]
    public void c3_a_tap_on_a_notification_opens_the_thread_of_that_message()
    {
        Friend f = contact();
        comes(f, 1, "one"); comes(f, 2, "two");
        open(f).openThread(2);
        SThreads.noticed(f, 1); restart();   // the system ended the app in between
        SThreads.want(f, null);
        Assert.AreEqual(1, open(f).selectedChannel);
        SThreads.want(f, null);
        Assert.AreEqual(1, open(f).selectedChannel, "seen: the thread that was open last (now 1)");
        open(f).openThread(2); SThreads.noticed(f, 1); SThreads.want(f, null);
        Assert.AreEqual(2, open(f).selectedChannel, "a notification of a message that was read since names nothing");
        SingleChatPage up = open(f); comes(f, 0, "a call"); SThreads.noticed(f, 0); SThreads.want(f, null);
        Assert.IsTrue(up.openWanted(), "the page is up on another thread");
        Assert.AreEqual(0, up.selectedChannel, "it goes to the main chat");
        Assert.IsFalse(up.openWanted(), "one time");
        SThreads.want(contact(), 5);
        Assert.IsFalse(up.openWanted(), "not for another contact");
        SingleChatPage loads = new SingleChatPage(f); loads.presented(); loads.selectedChannel = 0; SThreads.want(f, 2);
        Assert.IsTrue(loads.openWanted()); Assert.AreEqual(2, loads.selectedChannel, "a page that has not loaded yet gets it with its load");
        Assert.IsFalse(loads.pushes.Any(x => x.StartsWith("messages of")), "and no second load runs beside that one");
    }

    [TestMethod]
    public void c3_a_thread_that_is_chosen_while_the_page_loads_wins()
    {
        Friend f = contact();
        comes(f, 0, "zero"); comes(f, 1, "one");
        SingleChatPage p = new SingleChatPage(f); p.presented();
        p.duringLoad = () => p.selectedChannel = 1;
        p.open();
        Assert.AreEqual("messages of 1", p.pushes.Last(x => x.StartsWith("messages of")), "the last messages that the page gets");
    }

    [TestMethod]
    public void c5_the_list_has_a_limit_and_a_message_past_it_is_counted_and_reached()
    {
        Friend f = contact();
        comes(f, 0, "zero");
        for (int n = 1; n <= ThreadList.Max + 20; n++) comes(f, n, "m" + n);
        Assert.AreEqual(ThreadList.Max + 21, f.metaData.unreadMessageCount, "each one is counted");
        List<int> seen = new List<int>(); bool more = true;
        for (int from = 0; more; from = seen.Count) { var pg = SThreads.page(f, from); seen.AddRange(pg.rows.Select(r => r.n)); more = pg.more; Assert.IsTrue(pg.rows.Count <= ThreadList.PageSize, "one push is bounded"); }
        Assert.AreEqual(ThreadList.Max + 21, seen.Distinct().Count(), "each one is in the pages of the list, one time");
        Assert.AreEqual(seen.Count, seen.Distinct().Count());
        restart();
        Assert.IsTrue(new FileInfo(file(f)).Length < 40000, "the file is small");
        SThreads.seen(f, 0);
        Assert.AreEqual(ThreadList.Max + 20, f.metaData.unreadMessageCount, "the main chat does not take what waits past the limit");
        SThreads.opened(f, 1); SThreads.seen(f, 1);
        Assert.AreEqual(ThreadList.Max + 19, f.metaData.unreadMessageCount, "a thread past the limit is opened, and seen");
        Assert.AreEqual(1, SThreads.openOn(f), "and it is in the list again");
        comes(f, 2, "again"); int total = f.metaData.unreadMessageCount;
        Assert.AreEqual(2, SThreads.unreadOf(f, 2), "one that had left the list brings its unread messages along with a new one");
        SThreads.opened(f, 2); SThreads.seen(f, 2);
        Assert.AreEqual(total - 2, f.metaData.unreadMessageCount);
        for (int from = 0; ; from += ThreadList.PageSize) { var pg = SThreads.page(f, from); foreach (ThreadRow r in pg.rows) { SThreads.opened(f, r.n); SThreads.seen(f, r.n); } if (!pg.more) break; }
        foreach (int n in seen) { SThreads.opened(f, n); SThreads.seen(f, n); }
        Assert.AreEqual(0, f.metaData.unreadMessageCount, "who opens all of them has nothing unread");
    }

    [TestMethod]
    public void c5_any_number_is_shown_and_none_below_zero_is_sent()
    {
        Friend f = contact();
        foreach (int n in new[] { -1, int.MinValue, int.MaxValue }) comes(f, n, "x");
        Assert.AreEqual(3, f.metaData.unreadMessageCount);
        Assert.AreEqual(4, SThreads.page(f, 0).rows.Count);
        SingleChatPage p = open(f);
        Assert.IsTrue(p.verb("ixian:threads:open:-1") && p.selectedChannel == -1, "a number below 0 can be read");
        Assert.AreEqual(0, ThreadRules.wordsTo(false, true, -1)); Assert.AreEqual(0, ThreadRules.wordsTo(true, true, -1));
        int made = SThreads.fresh(f);
        Assert.IsTrue(made > 0 && made < 2000000000, "a huge number of the contact does not use up the new ones: " + made);
    }

    [TestMethod]
    public void c5_the_verbs_take_a_whole_number_of_a_thread_that_exists()
    {
        foreach (string bad in new[] { "ixian:threads:", "ixian:threads:open", "ixian:threads:open:", "ixian:threads:open: 1", "ixian:threads:open:1:2", "ixian:threads:open:99999999999", "ixian:threads:list:-1", "ixian:threads:new:1", "ixian:threads:x:1", "ixian:threads:open:1.0" })
            Assert.AreEqual("", ThreadRules.verb(bad)?.word ?? "none", bad);
        Assert.IsTrue(ThreadRules.verb("ixian:thread:open:1") == null && ThreadRules.verb(null) == null && ThreadRules.verb("ixian:selectChannel:1") == null, "another verb");
        Friend f = contact(); comes(f, 0, "zero"); comes(f, 4, "four");
        SingleChatPage p = open(f);
        Assert.IsTrue(p.verb("ixian:threads:open:5") && p.selectedChannel == 0, "a number that has no thread opens nothing");
        Assert.IsTrue(p.verb("ixian:threads:new") && p.selectedChannel == 0, "no new thread with a contact that does not know them");
        Assert.IsFalse(p.verb("ixian:details"));
    }

    [TestMethod]
    public void c6_after_a_delete_the_last_message_is_the_newest_of_all_threads()
    {
        Friend f = contact();
        FriendMessage zero = comes(f, 0, "zero"), one = comes(f, 1, "one"), two = comes(f, 2, "two");
        two.message = "";
        Assert.IsTrue(SLastMessage.afterDelete(f, two.id) && f.metaData.lastMessage == one && f.metaData.lastMessageChannel == 1, "the newest one is in thread 1");
        zero.message = "";
        Assert.IsFalse(SLastMessage.afterDelete(f, zero.id), "a delete of an older one changes nothing");
        Friend e = contact(); FriendMessage t1 = comes(e, 1, "of thread 1"), t2 = comes(e, 2, "of thread 2");
        t2.message = ""; Assert.IsTrue(SLastMessage.afterDelete(e, t2.id) && e.metaData.lastMessage == t1, "the main chat has no message at all");
        FriendMessage main = comes(e, 0, "main"); main.message = "";
        Assert.IsTrue(SLastMessage.afterDelete(e, main.id) && e.metaData.lastMessage == t1 && e.metaData.lastMessageChannel == 1, "its only one was deleted");
        one.message = ""; int asked = CoreMessageWriter.asked;
        SLastMessage.afterDelete(f, one.id);
        Assert.IsTrue(CoreMessageWriter.asked == asked + 1 && f.metaData.lastMessage == one, "none is left: the way of before, and the chat keeps its row");
        Friend g = contact(); asked = CoreMessageWriter.asked; g.bot = true;
        FriendMessage only = comes(g, 0, "only");
        SLastMessage.afterDelete(g, only.id);
        Assert.AreEqual(asked + 1, CoreMessageWriter.asked, "a bot room goes the way of before");
    }

    [TestMethod]
    public void c7_a_mark_of_my_message_finds_its_thread_by_the_id()
    {
        Friend f = contact();
        FriendMessage zero = comes(f, 0, "zero", mine: true), three = comes(f, 3, "three", mine: true);
        comes(f, 4, "the contact's own");
        Assert.AreEqual(3, SThreads.holding(f, three.id, 0));
        Assert.AreEqual(0, SThreads.holding(f, zero.id, 0));
        Assert.AreEqual(0, SThreads.holding(f, zero.id, 3), "a mark with a wrong number");
        Assert.AreEqual(0, SThreads.holding(f, new byte[] { 7, 7 }, 0), "an unknown id: the number that came");
        f.rows.Remove(4);
        SThreads.holding(f, new byte[] { 7, 7 }, 0);
        Assert.IsFalse(f.rows.ContainsKey(4), "a thread in which the user never wrote is not read for it");
    }

    [TestMethod]
    public void c8_new_words_leave_the_main_chat_only_to_an_agent_that_knows_threads()
    {
        foreach (var (threads, knows, shown, to) in new[] { (true, true, 5, 5), (true, false, 5, 0), (true, false, 0, 0), (true, true, 0, 0), (false, false, 5, 5), (false, true, 0, 0) })
            Assert.AreEqual(to, ThreadRules.wordsTo(threads, knows, shown), threads + " " + knows + " " + shown);
        Friend f = contact(); comes(f, 5, "five");
        SingleChatPage p = open(f); p.openThread(5);
        SAgentChat.knows = true; p.words();
        Assert.AreEqual(5, p.selectedChannel);
        SAgentChat.knows = false; p.words();   // the word went away
        Assert.AreEqual(0, p.selectedChannel, "the words go to the main chat, and the page shows it");
        Assert.AreEqual("messages of 0", p.pushes.Last(x => x.StartsWith("messages of")));
    }

    [TestMethod]
    public void c4_a_new_thread_gets_a_number_that_was_never_used_and_the_first_words_as_its_name()
    {
        Friend f = contact(); comes(f, 0, "zero"); SAgentChat.knows = true;
        SingleChatPage p = open(f);
        Assert.AreEqual("setThreads(2|0||0|0)", last(p, "setThreads"), "the list with \"New thread\"");
        p.verb("ixian:threads:new");
        int first = p.selectedChannel;
        Assert.IsTrue(first > 0);
        Assert.AreEqual("setThreads(2|" + first + "||0|1)", last(p, "setThreads"));
        Assert.AreEqual(1, SThreads.page(f, 0).rows.Count, "it is in no list before its first message");
        p.verb("ixian:threads:new");
        Assert.AreEqual(first, p.selectedChannel, "a second tap on an empty one stays");
        comes(f, first, "Clean up\n  the photo disk", mine: true, page: p); p.tickThreads();
        Assert.AreEqual("setThreads(2|" + first + "|Clean up the photo disk|0|1)", last(p, "setThreads"));
        comes(f, first, "Second words", mine: true, page: p);
        comes(f, first, "I am the title now", page: p);
        Assert.AreEqual("Clean up the photo disk", SThreads.page(f, 0).rows[1].name, "neither later words nor the agent change it");
        Assert.AreEqual(first, open(f).selectedChannel, "the user had it open last");
        p.verb("ixian:threads:new");
        Assert.IsTrue(p.selectedChannel > first, "the next number is above it");
        SThreads.forget(f.walletAddress.ToString()); Directory.Delete(folder(f), true); Thread.Sleep(1100);
        Assert.IsTrue(SThreads.fresh(f) > first, "after \"Clear chat\" the numbers do not start again");
        ThreadList l = new ThreadList(); l.arrived(900, 1, false, null);
        Assert.AreEqual(901, l.fresh(0, _ => false), "the clock of the phone is wrong: above each number that is known");
        Assert.AreEqual(903, l.fresh(0, n => n < 903), "and none of the disk");
    }

    [TestMethod]
    public void c4_a_name_is_one_short_line_of_plain_text()
    {
        Assert.AreEqual("a b c", ThreadList.nameOf("  a\r\n\tb \u202E\u2066c\u0007 "));
        string cut = ThreadList.nameOf(string.Concat(Enumerable.Repeat("👩‍👩‍👧", 80)));
        Assert.AreEqual(ThreadList.NameMax + 1, new System.Globalization.StringInfo(cut).LengthInTextElements, "60 characters as a reader counts them, and the dots");
        Assert.IsTrue(ThreadList.nameOf(new string('\u0301', 100000)).Length <= 1002, "one character can carry marks without end");
        Friend f = contact();
        comes(f, 2, "📷", mine: true, type: FriendMessageType.fileHeader);
        Assert.AreEqual("", SThreads.page(f, 0).rows[1].name, "a file gives no name");
    }

    [TestMethod]
    public void c4_the_list_goes_with_the_messages_and_never_comes_back_for_a_contact_that_is_gone()
    {
        Friend f = contact(); comes(f, 1, "one");
        Assert.IsTrue(File.Exists(file(f)));
        SThreads.forget(f.walletAddress.ToString()); Directory.Delete(folder(f), true); f.rows.Clear();
        Assert.IsFalse(SThreads.any(f), "nothing is left in memory");
        FriendList.gone = true;
        SThreads.noticed(f, 1); comes(f, 1, "late");
        Assert.IsFalse(File.Exists(file(f)), "no file for a contact that is gone");
        FriendList.gone = false;
        Friend h = contact(); comes(h, 1, "my name stays", mine: true);
        Directory.Delete(folder(h), true); h.rows.Clear();   // Core deletes; a message comes before `forget`
        SThreads.noticed(h, 1); Assert.IsTrue(File.Exists(file(h)) && !Directory.Exists(folder(h)), "no file and no folder in the place that Core deletes");
        SThreads.forget(h.walletAddress.ToString());
        Assert.IsTrue(!File.Exists(file(h)) && !SThreads.any(h), "the file that was written in between goes, too");
        File.WriteAllText(file(h), "{\"open\":1,\"top\":1,\"rest\":0,\"rows\":[{\"n\":1,\"name\":\"left\",\"unread\":0,\"at\":1,\"mine\":true}]}");
        SThreads.forget("another"); Assert.IsFalse(SThreads.any(h), "a file whose messages are gone says nothing");
        SThreads.forget(null); Assert.IsFalse(File.Exists(file(h)), "the wipe takes each file");
        File.WriteAllText(file(f), "{ broken"); restart();
        Assert.IsTrue(SThreads.any(f), "a file that cannot be read: the folders of Core");
        Friend g = contact(); comes(g, 0, "zero"); open(g);
        Assert.IsFalse(File.Exists(file(g)), "a chat with the main chat only has no file");
    }

    [TestMethod]
    public void c9_a_row_that_the_user_made_in_the_main_chat_is_said_in_a_thread()
    {
        Friend f = contact(); comes(f, 0, "zero"); comes(f, 1, "one");
        SingleChatPage p = open(f); p.openThread(1);
        comes(f, 0, "7", mine: true, page: p, type: FriendMessageType.sentFunds);
        Assert.AreEqual("threadRowElsewhere(0)", last(p, "threadRowElsewhere"));
        int said = p.pushes.Count(x => x.StartsWith("threadRowElsewhere"));
        comes(f, 0, "7", page: p, type: FriendMessageType.requestFunds);
        Assert.AreEqual(said, p.pushes.Count(x => x.StartsWith("threadRowElsewhere")), "one of the contact is counted, not said");
        Assert.AreEqual("setThreads(1|1||1|0)", last(p, "setThreads"));
        p.openThread(0);
        comes(f, 0, "8", mine: true, page: p, type: FriendMessageType.sentFunds);
        Assert.AreEqual(said, p.pushes.Count(x => x.StartsWith("threadRowElsewhere")), "on the page it is seen");
    }

    [TestMethod]
    public void a_chat_with_only_the_main_chat_gets_no_push_and_a_group_goes_the_way_of_before()
    {
        Friend f = contact(); comes(f, 0, "zero");
        SingleChatPage p = open(f); comes(f, 0, "more", page: p); p.words(); p.tickThreads();
        Assert.AreEqual("messages of 0", string.Join(" ", p.pushes));
        Friend g = contact(); g.type = FriendType.Group; g.metaData.lastMessageChannel = 4; g.metaData.unreadMessageCount = 3;
        Assert.AreEqual(4, SThreads.openOn(g)); Assert.AreEqual(3, SThreads.unreadOf(g, 9)); Assert.IsTrue(new SingleChatPage(g).shows(9));
        SThreads.count(g, 9); SThreads.seen(g, 9);
        Assert.AreEqual(0, g.metaData.unreadMessageCount);
        g.type = FriendType.Normal; g.bot = true;
        Assert.IsFalse(SThreads.on(g));
        Assert.IsFalse(Directory.Exists(folder(g)));
    }

    [TestMethod]
    public void the_cleared_chat_shows_the_main_chat()
    {
        Friend f = contact(); comes(f, 1, "one");
        SingleChatPage p = open(f); p.openThread(1);
        f.rows.Clear(); Directory.Delete(folder(f), true); SThreads.forget(f.walletAddress.ToString()); f.metaData.unreadMessageCount = 0;
        p.loadCleared();
        Assert.AreEqual("setThreads(0)", last(p, "setThreads"));
        Assert.AreEqual("messages of 0", p.pushes.Last(x => x.StartsWith("messages of")));
    }

    [TestMethod]
    public void the_rows_of_the_list_hold_the_kind_or_the_text_of_the_last_message()
    {
        Friend f = contact();
        comes(f, 0, "u:pic.jpg", type: FriendMessageType.fileHeader); comes(f, 1, "> Me: before\nThe \"answer\"\nand more"); comes(f, 2, "u:a.pdf", type: FriendMessageType.fileHeader); comes(f, 3, "1", type: FriendMessageType.requestFunds);
        SingleChatPage p = open(f);
        p.verb("ixian:threads:list:0");
        for (int i = 0; i < 400 && last(p, "addThreads").Length == 0; i++) Thread.Sleep(5);
        string push = last(p, "addThreads");
        Assert.IsTrue(push.EndsWith("|0|0)"), push);
        using var doc = System.Text.Json.JsonDocument.Parse(push["addThreads(".Length..push.LastIndexOf("|0|0)")]);
        Assert.AreEqual("0:image: 3:payment: 2:file: 1::The \"answer\" and more", string.Join(" ", doc.RootElement.EnumerateArray().Select(r => r.GetProperty("n") + ":" + r.GetProperty("kind") + ":" + r.GetProperty("text"))));
    }

    [TestMethod]
    public void the_switches_and_their_rows()
    {
        var d = Preferences.Default.d; var kept = new Dictionary<string, string>(d);
        try
        {
            foreach (var (dev, every, agent, on1, on2) in new (bool, int?, int?, bool, bool)[] { (false, null, null, true, true), (false, 0, 0, true, true), (true, null, null, true, true), (true, 0, null, false, false), (true, 1, 0, true, false), (true, 0, 1, false, false) })
            {
                d.Clear();
                Preferences.Default.Set("devMode", dev);
                if (every != null) Preferences.Default.Set("flagEveryThread", every.Value);
                if (agent != null) Preferences.Default.Set("flagAgentThreads", agent.Value);
                EveryThreadFlags.read(); AgentThreadFlags.read();
                Assert.AreEqual(on1 + " " + on2, EveryThreadFlags.On + " " + AgentThreadFlags.On, dev + " " + every + " " + agent);
                Assert.AreEqual(on1, SThreads.on(contact()));
            }
            Friend f = contact();
            d.Clear(); Preferences.Default.Set("devMode", true); Preferences.Default.Set("flagEveryThread", 0); EveryThreadFlags.read(); AgentThreadFlags.read();
            f.metaData.lastMessageChannel = 6; f.metaData.unreadMessageCount = 2;
            SThreads.noticed(f, 3); SThreads.want(f, 3);
            Assert.AreEqual(6, SThreads.openOn(f), "OFF: the channel of the last message");
            Assert.IsTrue(new SingleChatPage(f).shows(1), "OFF: an open page shows each channel");
            SThreads.seen(f, 6); Assert.AreEqual(0, f.metaData.unreadMessageCount, "OFF: the whole count");
            Assert.AreEqual(0, SThreads.holding(f, new byte[] { 1 }, 0)); Assert.IsFalse(SThreads.any(f) || SThreads.rowMark(f.walletAddress.ToString()));
            Assert.AreEqual(0, AgentChatRules.rowTail("", false).Length); Assert.AreEqual("agent", string.Join("|", AgentChatRules.rowTail("agent", false))); Assert.AreEqual("|1", string.Join("|", AgentChatRules.rowTail("", true)));
            lock (IXICore.Meta.Logging.lines) Assert.IsTrue(IXICore.Meta.Logging.lines.Contains("[FLAGS] everythread on=0") && IXICore.Meta.Logging.lines.Contains("[FLAGS] agentthreads on=0"));
        }
        finally { d.Clear(); foreach (var k in kept) d[k.Key] = k.Value; EveryThreadFlags.read(); AgentThreadFlags.read(); }
        Assert.AreEqual("everythread:flagEveryThread agentthreads:flagAgentThreads", string.Join(" ", SwitchRowRules.Rows.Skip(14).Take(2).Select(r => r.Name + ":" + r.Key)), "the fifteenth and the sixteenth Developer row (phonefont follows)");
        Assert.AreEqual("spixi.agent.threads.1", SpixiProtocols.ThreadsId);
        Assert.IsFalse(SpixiProtocols.ids(true).Any(i => Encoding.UTF8.GetString(i).StartsWith("spixi.agent")), "this app is no agent");
    }
}
