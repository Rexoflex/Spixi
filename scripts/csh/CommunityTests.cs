// The community rooms, EXECUTED: Spixi/Community/CommunityRules.cs (the mark of a room, the received list, the search for an address,
// the stamp, the ids, the hash of a row, the state, the window, the menu of a read-only room) and CommunityQueue.cs (one job after
// the other, the last job). The hooks in the app are source text: scripts/pins-commb1/a-ground.mjs. Breaks: scripts/pins-commb1/breaks.mjs.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class CommunityTests
{
    private static byte[] W(string s) => Encoding.UTF8.GetBytes(s);
    private static byte[] Bytes(int n, byte first = 1) => Enumerable.Range(0, n).Select(i => (byte)(first + i)).ToArray();
    private static string Text(IEnumerable<byte[]> l) => string.Join(",", l.Select(b => Encoding.UTF8.GetString(b)));

    [TestMethod]
    public void the_mark_is_whole_or_it_names_nothing()
    {
        List<byte[]> m = CommunityRules.mark(Bytes(45), Bytes(16, 100));
        Assert.IsTrue(CommunityRules.hasMark(m) && CommunityRules.readMark(m, out byte[] c, out byte[] r) && c.SequenceEqual(Bytes(45)) && r.SequenceEqual(Bytes(16, 100)));
        Assert.IsTrue(CommunityRules.readMark(CommunityRules.mark(Bytes(33), Bytes(16)), out _, out _), "the short form of an address");
        foreach (List<byte[]>? bad in new[] { null, new(), new() { m[0] }, new() { m[0], m[1] }, new() { m[1], m[0], m[2] }, new() { m[0], m[1], m[2], W("spixi.voice.1") }, CommunityRules.mark(Bytes(44), Bytes(16)), CommunityRules.mark(Bytes(45), Bytes(15)), new() { m[0], null!, m[2] } })
        {
            Assert.IsFalse(CommunityRules.readMark(bad, out c, out r) || c.Length + r.Length > 0);
        }
        Assert.IsTrue(CommunityRules.hasMark(new List<byte[]> { W("x"), m[0] }), "the word alone already guards");
        Assert.IsFalse(CommunityRules.hasMark(null) || CommunityRules.hasMark(new List<byte[]> { W("spixi.community.room.10"), W("spixi.community.1") }));
        Assert.IsFalse(SpixiProtocols.ids(false).Any(i => CommunityRules.hasMark(new[] { i })), "this app never says the room word");
    }

    [TestMethod]
    public void the_tag_of_the_anchor_never_changes()
    {
        Assert.AreEqual(45, CommunityRules.tagAddress().Length);
        Assert.AreEqual("01" + Convert.ToHexString(W("spixi.community.anchor.tag.fixed.constant.01")), Convert.ToHexString(CommunityRules.tagAddress()));
    }

    [TestMethod]
    public void a_received_list_loses_the_room_word_and_no_other()
    {
        byte[] room = W(CommunityRules.RoomId), community = W("spixi.community.1"), agent = W("spixi.agent.1"), voice = W("spixi.voice.1");
        foreach (byte[][] l in new[] { new[] { community, agent }, new[] { agent, community }, new[] { community, room, agent }, new[] { room, agent, community, voice }, new[] { agent, room, room, community }, new[] { room } })
        {
            Assert.AreEqual(Text(l.Where(x => x != room)), Text(CommunityRules.received(l.ToList())!));
        }
        List<byte[]> same = new() { community, agent };
        Assert.IsTrue(ReferenceEquals(same, CommunityRules.received(same)));
        Assert.IsTrue(CommunityRules.received(null) == null);
        Assert.IsTrue(SpixiProtocols.supports(CommunityRules.received(new() { room, agent, community }), "spixi.agent.1") && SpixiProtocols.supports(CommunityRules.received(new() { room, agent, community }), "spixi.community.1"), "both words stay");
    }

    [TestMethod]
    public void an_address_is_found_at_any_place()
    {
        byte[] a = Bytes(45, 7), b = Bytes(45, 90); byte[][] own = { a, b };
        foreach (int before in new[] { 0, 1, 500, 20000 }) foreach (int after in new[] { 0, 3 }) foreach (byte[] x in own)
        {
            Assert.IsTrue(CommunityRules.holds(new byte[before].Concat(x).Concat(new byte[after]).ToArray(), own), before + "/" + after);
        }
        Assert.IsFalse(CommunityRules.holds(new byte[300], own) || CommunityRules.holds(a.Take(44).ToArray(), own) || CommunityRules.holds(null, own) || CommunityRules.holds(a, Array.Empty<byte[]>()));
    }

    [TestMethod]
    public void the_stamp_always_grows()
    {
        Assert.AreEqual(100, CommunityRules.stamp(100, 0)); Assert.AreEqual(101, CommunityRules.stamp(100, 100)); Assert.AreEqual(161, CommunityRules.stamp(100, 160)); Assert.AreEqual(200, CommunityRules.stamp(200, 160));
    }

    [TestMethod]
    public void a_row_has_the_number_that_was_put_in()
    {
        foreach (long n in new[] { 1L, 77, 4_000_000_000, long.MaxValue })
        {
            Assert.AreEqual(n, CommunityRules.numberOf(CommunityRules.messageId(5, n), null, false));
            Assert.AreEqual(n, CommunityRules.numberOf(Guid.NewGuid().ToByteArray(), CommunityRules.ownNumber(n), true), "my own row");
            Assert.AreEqual(0, CommunityRules.numberOf(new byte[16], CommunityRules.ownNumber(n), false), "only my own row has it there");
        }
        Assert.IsFalse(CommunityRules.messageId(5, 1).SequenceEqual(CommunityRules.messageId(6, 1)), "the channel is a part");
        Assert.AreEqual(0, CommunityRules.numberOf(CommunityRules.lineId(), null, false)); Assert.AreEqual(16, CommunityRules.lineId().Length); Assert.IsFalse(CommunityRules.lineId().SequenceEqual(CommunityRules.lineId()));
        foreach (string? t in new[] { null, "", "c:", "c:x", "c:-1", "c: 1", "1", "C:1" }) Assert.AreEqual(0, CommunityRules.numberOf(new byte[16], t, true), t);
        Assert.AreEqual(0, CommunityRules.numberOf(null, null, true));
    }

    [TestMethod]
    public void the_hash_sees_the_text_and_the_hearts_in_any_order()
    {
        string h = CommunityRules.rowHash("hello", new[] { "A:1", "B:2" });
        Assert.AreEqual(h, CommunityRules.rowHash("hello", new[] { "B:2", "A:1" })); Assert.AreEqual(16, h.Length);
        foreach (string other in new[] { CommunityRules.rowHash("hellO", new[] { "A:1", "B:2" }), CommunityRules.rowHash("hello", new[] { "A:1" }), CommunityRules.rowHash("hello", new[] { "A:1", "B:3" }), CommunityRules.rowHash("", new[] { "A:1", "B:2" }), CommunityRules.rowHash("A:1", new[] { "hello", "B:2" }) }) Assert.IsTrue(h != other);
    }

    [TestMethod]
    public void the_state_the_window_and_the_menu()
    {
        Assert.IsFalse(CommunityRules.stateDue(299, 1999)); Assert.IsTrue(CommunityRules.stateDue(300, 0) && CommunityRules.stateDue(1, 2000));
        Assert.AreEqual(101, CommunityRules.window(100)); Assert.AreEqual(99, CommunityRules.window(99)); Assert.AreEqual(1, CommunityRules.window(-5)); Assert.IsTrue(CommunityRules.window(long.MaxValue) > 1_000_000);
        foreach (string a in new[] { "tip", "cancelInvite", "sendContactRequest" }) Assert.AreEqual(a, CommunityRules.readOnlyAction(a));
        foreach (string a in new[] { "like", "react", "deleteMessage", "kickUser", "banUser", "report", "", "Tip" }) Assert.AreEqual("", CommunityRules.readOnlyAction(a));
    }

    [TestMethod]
    public void one_queue_runs_one_job_after_the_other()
    {
        CommunityQueue q = CommunityQueue.of("a"); Assert.IsTrue(ReferenceEquals(q, CommunityQueue.of("a")) && !ReferenceEquals(q, CommunityQueue.of("b")));
        List<int> ran = new(); int inside = 0, most = 0; using ManualResetEventSlim end = new();
        for (int i = 0; i < 200; i++)
        {
            int n = i;
            q.post(() => { most = Math.Max(most, Interlocked.Increment(ref inside)); Thread.SpinWait(20000); ran.Add(n); Interlocked.Decrement(ref inside); if (n == 50) throw new InvalidOperationException("a job that fails"); });
        }
        q.post(end.Set);
        Assert.IsTrue(end.Wait(10000)); Assert.AreEqual(1, most); Assert.IsTrue(ran.SequenceEqual(Enumerable.Range(0, 200)), "in their order, also after a job that fails");
    }

    [TestMethod]
    public void the_last_job_leaves_the_waiting_events_and_keeps_what_the_user_asked_for()
    {
        CommunityQueue q = CommunityQueue.of("last"); List<string> ran = new(); using ManualResetEventSlim runs = new(), go = new();
        q.post(() => { runs.Set(); go.Wait(10000); ran.Add("runs"); }); Assert.IsTrue(runs.Wait(10000));
        q.post(() => ran.Add("event")); q.post(() => ran.Add("kept"), true); q.post(() => ran.Add("event"));
        System.Threading.Tasks.Task last = q.last(() => ran.Add("last"));
        Assert.IsFalse(last.Wait(50), "it waits for the job that runs"); go.Set();
        Assert.IsTrue(last.Wait(10000)); Assert.AreEqual("runs,kept,last", string.Join(",", ran));
        Assert.IsTrue(q.last(() => throw new InvalidOperationException()).Wait(10000), "also when the job fails");
    }
}
