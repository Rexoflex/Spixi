// Which message is the last one of a chat: LastMessageRule (pure) and the REAL SLastMessage over the model of Core in Stubs.cs. `store` is the
// two lines of Core and of Node that matter here; the real text runs with the real Ixian-Core in scripts/pins-agt/thread-run.mjs.
using IXICore;
using IXICore.Streaming;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;
using SPIXI.Meta;
using System;
using System.IO;

[TestClass]
public class LastMessageTests
{
    private static int seed;
    private const long T = 1800000000;

    private static Friend contact()
    {
        FriendList.gone = false; SThreads.forget(null);
        Friend f = new Friend { walletAddress = new Address("Last" + ++seed) };
        string dir = Path.Combine(SPIXI.Meta.Config.spixiUserFolder, "Chats", f.walletAddress.ToString());
        if (Directory.Exists(dir)) Directory.Delete(dir, true);
        FriendList.one = f;
        return f;
    }

    /** `sent` = the time of the sender, `now` = the time here, both after T. */
    private static FriendMessage store(Friend f, string text, long sent, long now, bool mine = false, int channel = 0)
    {
        ++seed; Clock.now = Math.Max(Clock.now, T + now);
        FriendMessage m = new FriendMessage { id = new byte[] { 8, (byte)(seed >> 8), (byte)seed }, message = text, localSender = mine, timestamp = T + sent, receivedTimestamp = T + now };
        var former = SLastMessage.before(f.walletAddress);
        f.getMessages(channel)!.Add(m); f.metaData.setLastMessage(m, channel);
        SThreads.arrived(f, channel, m); SLastMessage.stored(f, m, former); SThreads.count(f, channel);
        return m;
    }
    private sealed class Time : System.IDisposable { private readonly long was = Clock.now; public Time() { Clock.now = T; } public void Dispose() => Clock.now = was; }   // the harness has one clock
    private static string last(Friend f) => f.metaData.lastMessage == null ? "none" : f.metaData.lastMessage.message + " in " + f.metaData.lastMessageChannel;

    [TestMethod]
    public void a_late_message_does_not_take_the_row_and_is_counted()
    {
        using Time time = new Time();
        Friend f = contact();
        store(f, "early", 0, 0); store(f, "mine", 90000, 90000, mine: true);
        int unread = f.metaData.unreadMessageCount;
        store(f, "written yesterday", 1000, 90500);
        Assert.AreEqual("mine in 0", last(f));
        Assert.AreEqual(unread + 1, f.metaData.unreadMessageCount);
        store(f, "new", 91000, 91000);
        Assert.AreEqual("new in 0", last(f));
    }

    [TestMethod]
    public void a_late_message_of_another_thread_does_not_take_the_row()
    {
        using Time time = new Time();
        Friend f = contact();
        store(f, "one", 5000, 5000, channel: 1); store(f, "late", 100, 6000, channel: 2);
        Assert.AreEqual("one in 1", last(f));
        store(f, "late in the main chat", 200, 6100);
        Assert.AreEqual("one in 1", last(f));
    }

    [TestMethod]
    public void a_clock_that_is_ahead_holds_the_row_no_longer_than_its_message()
    {
        using Time time = new Time();
        Friend f = contact();
        store(f, "from the year 2100", 2000000000, 100);
        Assert.AreEqual("from the year 2100 in 0", last(f), "it came last");
        store(f, "mine", 300, 300, mine: true);
        Assert.AreEqual("mine in 0", last(f));
        Assert.AreEqual(50, LastMessageRule.written(50, 0, 100), "a row of before that has no time of arrival");
    }

    [TestMethod]
    public void two_clocks_that_differ_a_little_change_nothing()
    {
        using Time time = new Time();
        Friend f = contact();
        store(f, "question", 1000, 1000, mine: true); store(f, "answer", 1000 - LastMessageRule.Slack, 1003);
        Assert.AreEqual("answer in 0", last(f));
        store(f, "too old", 1000 - LastMessageRule.Slack - 1, 1004);
        Assert.AreEqual("answer in 0", last(f), "measured from the newest one, so small steps do not add up");
        Friend g = contact();
        store(g, "a", 7, 7); store(g, "b", 7, 7);
        Assert.AreEqual("b in 0", last(g), "the same second: the one that was stored later");
    }

    [TestMethod]
    public void the_open_mends_a_saved_last_message_that_is_not_the_last_one()
    {
        using Time time = new Time();
        Friend f = contact();
        FriendMessage old = store(f, "old", 0, 0); store(f, "mine", 5000, 5000, mine: true); store(f, "three", 4000, 4000, channel: 3);
        f.metaData.setLastMessage(old, 0);
        Assert.IsTrue(SLastMessage.settle(f)); Assert.AreEqual("mine in 0", last(f));
        Assert.IsFalse(SLastMessage.settle(f), "one time");
        store(f, "same second", 5000, 5000, channel: 3); Assert.AreEqual("same second in 3", last(f));
        Assert.IsFalse(SLastMessage.settle(f), "of two in one second the one that is the last now stays"); Assert.IsFalse(SLastMessage.settle(f));
        store(f, "newest", 9000, 9000, channel: 3); f.metaData.setLastMessage(old, 0);
        Assert.IsTrue(SLastMessage.settle(f)); Assert.AreEqual("newest in 3", last(f), "over all threads");
        Friend g = contact(); g.metaData.setLastMessage(old, 0);
        Assert.IsFalse(SLastMessage.settle(g)); Assert.AreEqual("old in 0", last(g), "a message that the history lost stays in the row");
    }

    [TestMethod]
    public void a_clock_of_this_device_that_was_ahead_does_not_hold_the_row()
    {
        using Time time = new Time();
        Friend f = contact();
        store(f, "mine, next week", 600000, 600000, mine: true); Clock.now = T; store(f, "after the clock was put right", 100, 100, mine: true);
        Assert.AreEqual("after the clock was put right in 0", last(f));
        Assert.IsFalse(SLastMessage.settle(f)); Assert.AreEqual("after the clock was put right in 0", last(f), "also at an open");
        Friend g = contact(); store(g, "before", 0, 0); store(g, "in a thread", 1000, 1000, channel: 3); Clock.now = T + 86400;   // a day ahead
        store(g, "hello", 3600, 86400); Clock.now = T + 3700;
        Assert.IsFalse(SLastMessage.settle(g)); Assert.AreEqual("hello in 0", last(g), "the time of the sender is right");
        Clock.now = T + 86400; store(g, "my answer", 86405, 86405, mine: true); Clock.now = T + 3800;
        Assert.IsFalse(SLastMessage.settle(g)); Assert.AreEqual("my answer in 0", last(g), "no time of it is right: it stands behind the one before it");
        store(g, "the next one", 3900, 3900); Assert.AreEqual("the next one in 0", last(g));
        Assert.IsFalse(SLastMessage.settle(g));
        Assert.AreEqual(0, LastMessageRule.written(long.MinValue, 5, 5), "a sender can name any time");
    }

    [TestMethod]
    public void a_reaction_stays_the_last_one_until_something_newer_comes()
    {
        using Time time = new Time();
        Friend f = contact(); store(f, "mine", 1000, 1000, mine: true);
        FriendMessage heart(long sent, long now) => new FriendMessage { id = new byte[] { 5, (byte)now }, message = "heart", type = FriendMessageType.reaction, timestamp = T + sent, receivedTimestamp = T + now };
        f.metaData.setLastMessage(heart(1000, 1000), 0);   // Core: a reaction stands in no list
        Assert.IsFalse(SLastMessage.settle(f)); Assert.AreEqual("heart in 0", last(f), "also in the same second");
        store(f, "late", 10, 1100); Assert.AreEqual("heart in 0", last(f));
        store(f, "next", 2000, 2000); Assert.AreEqual("next in 0", last(f));
        f.metaData.setLastMessage(heart(20, 2100), 0);
        Assert.IsTrue(SLastMessage.settle(f)); Assert.AreEqual("next in 0", last(f), "a reaction that comes late");
    }

    [TestMethod]
    public void after_a_delete_a_late_message_does_not_get_the_row()
    {
        using Time time = new Time();
        Friend f = contact();
        store(f, "a", 0, 0); store(f, "b", 5000, 5000, mine: true); store(f, "late", 100, 5500); FriendMessage c = store(f, "c", 6000, 6000);
        c.message = ""; f.metaData.setLastMessage(f.getMessages(0)![2], 0);   // Core: the row before it in the list
        Assert.IsTrue(SLastMessage.afterDelete(f, c.id)); Assert.AreEqual("b in 0", last(f));
        FriendMessage lost = new FriendMessage { id = new byte[] { 4 }, message = "lost", timestamp = T + 7000, receivedTimestamp = T + 7000 };
        f.metaData.setLastMessage(lost, 0);   // it stands in the row only, and Core's delete did not find it
        Assert.IsTrue(SLastMessage.afterDelete(f, lost.id)); Assert.AreEqual("b in 0", last(f));
    }

    [TestMethod]
    public void a_group_has_the_rule_and_a_bot_room_has_not()
    {
        using Time time = new Time();
        Friend g = contact(); g.type = FriendType.Group;
        store(g, "new", 5000, 5000); store(g, "late", 0, 5100);
        Assert.AreEqual("new in 0", last(g));
        Friend b = contact(); b.bot = true;
        store(b, "new", 5000, 5000, channel: 2); store(b, "late", 0, 5100, channel: 2);
        Assert.AreEqual("late in 2", last(b)); Assert.IsFalse(SLastMessage.settle(b));
    }
}
