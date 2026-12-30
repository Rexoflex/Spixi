// "Working" and Stop in an agent chat: AgentWorkRules (pure), the REAL SAgentWork over a temp folder and a recorder, the REAL SingleChatPage.Work.cs
// over the model page of StubsRevFix12.cs. The way of a packet through the real Ixian-Core: scripts/pins-ag4/work-run.mjs.
// h… = a packet that must change nothing, w… = "working", s… = Stop, m… = the mode.
using IXICore;
using IXICore.Meta;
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
public class AgentWorkTests
{
    private static int seed;
    private static readonly byte[] Protocol = CryptoManager.lib.sha3_512Trunc(Encoding.UTF8.GetBytes("spixi.agent.1"));
    private static string file(Friend f, int n = 0) => Path.Combine(Config.spixiUserFolder, "Chats", f.walletAddress + "." + n + SAgentWork.FileEnd);
    private static string[] said { get { lock (CoreStreamProcessor.sent) return CoreStreamProcessor.sent.ToArray(); } }

    /** An agent chat by the user's yes, on the page in the main chat, with thread 1. */
    private static Friend agent()
    {
        SThreads.forget(null);
        Directory.CreateDirectory(Path.Combine(Config.spixiUserFolder, "Chats"));
        SAgentChat.chat = SAgentChat.agent = SAgentChat.knows = true;
        FriendList.gone = false;
        Friend f = new Friend { walletAddress = new Address("Wrk" + ++seed) };
        FriendList.one = f;
        SThreads.forget(f.walletAddress.ToString());
        row(f, 0, "in the main chat"); row(f, 1, "in thread 1");
        Utils.page = new SingleChatPage(f);
        CoreStreamProcessor.sent.Clear(); CoreStreamProcessor.sending = null; UIHelpers.rows.Clear();
        return f;
    }

    private static FriendMessage row(Friend f, int channel, string text, bool mine = true)
    {
        int n = Interlocked.Increment(ref seed);
        FriendMessage m = new FriendMessage { id = new byte[] { 8, (byte)(n >> 8), (byte)n }, message = text, localSender = mine, timestamp = 1000 + n, receivedTimestamp = 1000 + n };
        f.getMessages(channel)!.Add(m);
        SThreads.arrived(f, channel, m);
        return m;
    }

    private static byte[] packet(byte[] json) => new[] { (byte)Protocol.Length }.Concat(Protocol).Concat(BitConverter.GetBytes(json.Length)).Concat(json).ToArray();
    private static byte[] packet(string json) => packet(Encoding.UTF8.GetBytes(json));
    private static string working(int t, string label = "terminal", string more = "") => "{\"v\":1,\"type\":\"status\",\"t\":" + t + ",\"state\":\"working\",\"label\":\"" + label + "\"" + more + "}";
    private static string idle(int t) => "{\"v\":1,\"type\":\"status\",\"t\":" + t + ",\"state\":\"idle\"}";
    private static string stopped(int t) => "{\"v\":1,\"type\":\"stopped\",\"t\":" + t + "}";
    private static bool comes(Friend? f, string json, Address? group = null) => SAgentWork.receive(f, packet(json), group);
    private static string state(Friend f, int n) => string.Join("|", SAgentWork.stateOf(f, n));
    private static string pushed(SingleChatPage p) { lock (p.pushes) return p.pushes.LastOrDefault(x => x.StartsWith("setAgentWork(")) ?? ""; }
    private static bool sends(Friend f, FriendMessage m, int channel, SpixiMessageCode code = SpixiMessageCode.chat) => !SAgentWork.hold(f, new SpixiMessage(code, Encoding.UTF8.GetBytes(m.message), channel), m.id);
    private static AgentWord? read(string json) => AgentWire.read(packet(json), Protocol.Length);
    private static int noise() { lock (Logging.lines) lock (Logging.warns) lock (Logging.errors) return Logging.lines.Count + Logging.warns.Count + Logging.errors.Count; }
    /** It is taken away here, and nothing changed: no state, no push, no word, no line in the log. */
    private static void nothing(Friend? f, byte[] raw, string why, Address? group = null)
    {
        int pushes = Utils.page!.pushes.Count, lines = noise();
        Assert.IsTrue(SAgentWork.receive(f, raw, group), why + ": it is not given to a mini app");
        Assert.AreEqual("0 0", state(Utils.page.friend, 0) + " " + state(Utils.page.friend, 1), why);
        Assert.AreEqual(pushes + " " + lines + " 0 0", Utils.page.pushes.Count + " " + noise() + " " + said.Length + " " + UIHelpers.rows.Count, why + ": no push, no line, no answer, no row");
    }

    [TestMethod]
    public void h1_a_packet_counts_only_from_a_contact_whose_chat_is_an_agent_chat()
    {
        Friend f = agent();
        nothing(null, packet(working(0)), "a stranger");
        nothing(f, packet(working(0)), "through a group", new Address("Member"));
        f.type = FriendType.Group; nothing(f, packet(working(0)), "a group"); f.type = FriendType.Normal;
        f.bot = true; nothing(f, packet(working(0)), "a bot"); f.bot = false;
        SAgentChat.chat = false; nothing(f, packet(working(0)), "a contact with no yes"); SAgentChat.chat = true;
        Assert.IsTrue(comes(f, working(0)) && state(f, 0) != "0", "the same packet from the agent counts");
        Assert.IsFalse(SAgentWork.receive(f, new byte[] { 3, 1, 2, 3, 0, 0, 0, 0 }, null), "another protocol goes its way");
        Assert.IsFalse(SAgentWork.receive(f, null, null) || SAgentWork.receive(f, Array.Empty<byte>(), null) || SAgentWork.receive(f, new byte[] { (byte)Protocol.Length, 1 }, null), "so does what is no packet");
    }

    [TestMethod]
    public void h2_each_field_has_one_type_and_a_wrong_one_refuses_the_packet()
    {
        Friend f = agent();
        string[] bad = {
            "", "null", "7", "[]", "\"working\"", "{", "{}", working(0) + "x",
            working(0).Replace("\"v\":1", "\"v\":2"), working(0).Replace("\"v\":1", "\"v\":\"1\""), working(0).Replace("\"v\":1", "\"v\":1.0"), working(0).Replace("\"v\":1,", ""),
            working(0).Replace("\"t\":0", "\"t\":-1"), working(0).Replace("\"t\":0", "\"t\":\"0\""), working(0).Replace("\"t\":0", "\"t\":0.5"), working(0).Replace("\"t\":0", "\"t\":2147483648"), working(0).Replace("\"t\":0", "\"t\":null"), working(0).Replace("\"t\":0,", ""),
            working(0).Replace("\"status\"", "1"), working(0).Replace("\"status\"", "\"ask\""), working(0).Replace("\"status\"", "\"mode\""), working(0).Replace("\"status\"", "\"working\""), working(0).Replace("\"status\"", "null"),
            working(0).Replace("\"working\"", "true"), working(0).Replace("\"working\"", "\"stopped\""), working(0).Replace("\"working\"", "\"Working\""), working(0).Replace("\"state\":\"working\",", ""),
            working(0).Replace("\"terminal\"", "5"), working(0).Replace("\"terminal\"", "null"), working(0).Replace("\"terminal\"", "{\"a\":1}"), working(0, "\\ud800"),
            working(0, "x", ",\"id\":9"), working(0, "x", ",\"id\":null"), working(0, "x", ",\"id\":\"" + new string('i', 65) + "\""),
        };
        foreach (string json in bad) { Assert.IsTrue(read(json) == null, json); nothing(f, packet(json), json); }
        Assert.AreEqual("working 0 terminal", read(working(0, more: ",\"step\":{\"n\":1},\"to\":[1]")) is AgentWord w ? w.what + " " + w.t + " " + w.label : "", "a field that this app does not know is no reason to refuse");
        Assert.AreEqual("2147483647", read(working(int.MaxValue))?.t.ToString(), "the largest number");
        Assert.AreEqual("idle stopped", read(idle(0))?.what + " " + read(stopped(0))?.what);
    }

    [TestMethod]
    public void h3_the_size_is_measured_before_the_parse_and_the_depth_has_a_limit()
    {
        Friend f = agent();
        string pad(int size) => working(0, "x", ",\"p\":\"" + new string('p', size) + "\"");
        int room = AgentWire.MaxPacket - packet(pad(0)).Length;
        Assert.AreEqual("working", read(pad(room))?.what, "the largest one that is read");
        nothing(f, packet(pad(room + 1)), "one byte more");
        nothing(f, packet(new string('[', 1000) + new string(']', 1000)), "a deep one");
        nothing(f, packet(working(0, "x", ",\"p\":[[[[1]]]]")), "a little too deep");
        byte[] whole = packet(working(0));
        nothing(f, whole[..^1], "cut at the end");
        nothing(f, whole[..(Protocol.Length + 3)], "cut in the length");
        foreach (int length in new[] { int.MaxValue, -1, int.MinValue, 0 })
        {
            byte[] lies = (byte[])whole.Clone();
            BitConverter.GetBytes(length).CopyTo(lies, 1 + Protocol.Length);
            nothing(f, lies, "it says that it is " + length + " long");
        }
        byte[] huge = packet(new byte[20_000_000]);
        long before = GC.GetAllocatedBytesForCurrentThread();
        SAgentWork.receive(f, huge, null);
        Assert.IsTrue(GC.GetAllocatedBytesForCurrentThread() - before < 100_000, "a huge one is not copied");
    }

    [TestMethod]
    public void h4_a_thread_that_does_not_exist_is_not_made()
    {
        Friend f = agent();
        nothing(f, packet(working(7)), "no thread 7");
        Assert.AreEqual("0", state(f, 7));
        Assert.IsFalse(SThreads.exists(f, 7), "no thread was made");
        comes(f, working(1));
        Assert.AreEqual("0 1|1|1|terminal|1||", state(f, 0) + " " + state(f, 1), "thread 1 is there");
        Assert.AreEqual(0, f.metaData.unreadMessageCount, "it is no message");
    }

    [TestMethod]
    public void h5_ten_thousand_packets_change_the_page_one_time()
    {
        Friend f = agent();
        for (int i = 0; i < 10000; i++) comes(f, working(0, "label " + i));
        Assert.AreEqual("setAgentWork(1|0|1|label 0|1||)", pushed(Utils.page!), "one in each second counts");
        Assert.IsTrue(Utils.page!.pushes.Count <= 3 && UIHelpers.rows.Count <= 3, Utils.page.pushes.Count + " pushes, " + UIHelpers.rows.Count + " rows");
        for (int i = 0; i < 10000; i++) { comes(f, idle(0)); comes(f, stopped(0)); comes(f, idle(1)); }
        Assert.IsTrue(Utils.page!.pushes.Count <= 4, "idle and stopped have no limit and change nothing twice");
        Assert.AreEqual("0", state(f, 1), "idle makes no state");
    }

    [TestMethod]
    public void h6_the_label_is_one_short_line_of_plain_text()
    {
        Assert.AreEqual("abc", AgentWire.labelOf("\u202Ea\u2066b\u200Fc\u0007"), "no direction and no control characters");
        Assert.AreEqual("two lines", AgentWire.labelOf(" two\r\n\tlines "));
        Assert.AreEqual(new string('x', 24), AgentWire.labelOf(new string('x', 24)));
        Assert.AreEqual(new string('x', 24) + "…", AgentWire.labelOf(new string('x', 25)));
        Assert.AreEqual("", AgentWire.labelOf("\u202E\u2066 \u0000"), "nothing is left: no label");
        Assert.AreEqual("", AgentWire.labelOf("Working"), "the app says that word itself");
        Assert.AreEqual("<b>x</b>|1", AgentWire.labelOf("<b>x</b>|1"), "it stays as it is written");
    }

    [TestMethod]
    public void h7_a_packet_with_a_known_id_is_taken_one_time()
    {
        Friend f = agent();
        comes(f, working(0, "one", ",\"id\":\"a\"")); comes(f, idle(0).Replace("}", ",\"id\":\"b\"}"));
        SAgentWork.answered(f, 0, new FriendMessage()); Assert.AreEqual("0", state(f, 0));
        Thread.Sleep(1050);
        comes(f, working(0, "one", ",\"id\":\"a\"")); Assert.AreEqual("0", state(f, 0), "the same one again");
        comes(f, working(0, "two", ",\"id\":\"c\"")); Assert.AreEqual("1|0|1|two|1||", state(f, 0));
        for (int i = 0; i < 61; i++) comes(f, idle(0).Replace("}", ",\"id\":\"n" + i + "\"}"));
        Thread.Sleep(1050);
        comes(f, working(0, "three", ",\"id\":\"a\"")); Assert.IsFalse(state(f, 0).Contains("three"), "one of the last 64");
        comes(f, idle(0).Replace("}", ",\"id\":\"last\"}")); comes(f, working(0, "three", ",\"id\":\"a\"")); Assert.IsTrue(state(f, 0).Contains("three"), "and older than that");
    }

    [TestMethod]
    public void w1_the_times_of_the_line_and_of_the_button()
    {
        AgentWord on = new AgentWord("working", 0, "a", ""), off = new AgentWord("idle", 0, "", "");
        AgentThreadWork s = new AgentThreadWork();
        string at(long now) => (s.working(now) ? "line" : "-") + (s.canStop(now) ? "+stop" : "");
        Assert.IsTrue(s.says(on, 1000)); Assert.AreEqual("line+stop", at(1000));
        Assert.IsFalse(s.says(on, 1999), "one in each second"); Assert.IsTrue(s.says(on, 2000));
        Assert.AreEqual("line+stop -", at(31999) + " " + at(32000), "30 seconds without a sign");
        s.says(on, 40000); s.says(off, 40100);
        Assert.AreEqual("line+stop +stop", (at(41599) + " " + at(41600)).Replace("-+", "+"), "idle: the line ends after a moment, Stop stays");
        s.answered(40200); Assert.AreEqual("-", at(40200), "the answer after idle ends both");
        s.says(on, 50000); s.answered(51000);
        Assert.AreEqual("-+stop -", at(51000) + " " + at(54000), "an answer without idle: more can follow, for 3 seconds");
        s.says(on, 52000); Assert.AreEqual("line+stop", at(52000), "and it did");
        s.says(new AgentWord("stopped", 0, "", ""), 52100); Assert.AreEqual("-", at(52100), "\"stopped\" without a word of the app: nothing runs any more");
    }

    [TestMethod]
    public void w2_working_stands_on_the_page_of_its_thread_and_in_the_row()
    {
        Friend f = agent(); SingleChatPage p = Utils.page!;
        f.isTyping = true;
        comes(f, working(1));
        Assert.AreEqual("", pushed(p), "the page shows the main chat");
        Assert.IsFalse(f.isTyping, "the row does not say \"typing\" too");
        Assert.AreEqual("working:terminal", string.Join(",", UIHelpers.rows), "the row says it for each thread");
        Assert.IsTrue(SAgentWork.speaks(f), "\"typing\" says nothing more");
        p.openThread(1);
        Assert.AreEqual("setAgentWork(1|1|1|terminal|1||)", pushed(p));
        p.tickWork(); int n = p.pushes.Count; p.tickWork(); Assert.AreEqual(n, p.pushes.Count, "on a change only");
        SAgentWork.answered(f, 1, new FriendMessage { localSender = true }); Assert.AreEqual("1|1|1|terminal|1||", state(f, 1), "my own message is no answer");
        SAgentWork.answered(f, 0, new FriendMessage()); Assert.AreEqual("1|1|1|terminal|1||", state(f, 1), "nor is one in another thread");
        comes(f, idle(1)); SAgentWork.answered(f, 1, new FriendMessage());
        Assert.AreEqual("setAgentWork(0)", pushed(p), "the answer is there");
        Assert.AreEqual("working:terminal,excerpt", string.Join(",", UIHelpers.rows), "and the row has its excerpt again");
        p.openThread(0); Assert.AreEqual("setAgentWork(0)", pushed(p));
    }

    [TestMethod]
    public void w3_a_row_goes_back_by_itself_when_the_time_is_over()
    {
        Friend f = agent();
        comes(f, working(0)); comes(f, idle(0));
        SAgentWork.tickRows(); Assert.AreEqual(1, UIHelpers.rows.Count, "nothing changed yet");
        Thread.Sleep((int)AgentThreadWork.GraceMs + 50);
        SAgentWork.tickRows(); SAgentWork.tickRows();
        Assert.AreEqual("working:terminal,excerpt", string.Join(",", UIHelpers.rows), "one time");
        Utils.page!.tickWork(); Assert.AreEqual("setAgentWork(1|0|0|terminal|1||)", pushed(Utils.page), "the line is gone, Stop is not");
    }

    [TestMethod]
    public void s1_stop_ends_only_the_thread_on_the_page_and_the_line_stands_behind_its_last_row()
    {
        Friend f = agent(); SingleChatPage p = Utils.page!;
        string last = Crypto.hashToString(f.getMessages(1)![^1].id);
        comes(f, working(0)); comes(f, working(1));
        p.openThread(1);
        foreach (string bad in new[] { "0", "2", "", "x", "-1", "1:1", "+1", " 1", "99999999999" }) Assert.IsTrue(p.verb("ixian:agentstop:" + bad), bad);
        Assert.AreEqual("", string.Join("|", said), "none of these stops anything");
        p.verb("ixian:agentstop:1"); p.verb("ixian:agentstop:1");
        Assert.AreEqual("agent {\"v\":1,\"type\":\"stop\",\"t\":1}", string.Join("|", said), "one word to the agent, also for two taps");
        Assert.AreEqual("setAgentWork(1|1|1|terminal|2||" + last + ")", pushed(p));
        Assert.AreEqual("1|0|1|terminal|1||", state(f, 0), "the main chat works on");
        comes(f, working(1, "late")); Assert.IsTrue(state(f, 1).Contains("|2||"), "a sign does not end the stop");
        comes(f, stopped(1));
        Assert.AreEqual("setAgentWork(1|1|0|" + (state(f, 1).Contains("late") ? "late" : "terminal") + "|0|stopped|" + last + ")", pushed(p));
        Assert.AreEqual("1|0|1|terminal|1||", state(f, 0));
        p.openThread(0); p.openThread(1); Assert.IsTrue(pushed(p).Contains("|stopped|" + last), "it is there again when the thread is");
        comes(f, stopped(0)); Assert.AreEqual("0", state(f, 0), "\"stopped\" without a stop: nothing runs, and no line tells of a stop");
    }

    [TestMethod]
    public void s2_with_no_answer_the_stop_ends_at_the_limit_and_says_so()
    {
        Friend f = agent(); SingleChatPage p = Utils.page!;
        comes(f, working(0)); p.verb("ixian:agentstop:0");
        FriendMessage m = row(f, 0, "next");
        Assert.IsFalse(sends(f, m, 0), "it waits");
        Thread.Sleep((int)AgentThreadWork.StopMs - 2000); Assert.IsTrue(state(f, 0).Contains("|2||"), "not yet over"); Assert.AreEqual(1, said.Length);
        for (int i = 0; i < 500 && !state(f, 0).Contains("silent"); i++) Thread.Sleep(20);
        Assert.IsTrue(pushed(p).StartsWith("setAgentWork(1|0|0|terminal|0|silent|"), pushed(p));
        Assert.AreEqual("chat 0 next", said[^1], "and the message goes out");
        comes(f, stopped(0)); Assert.IsTrue(pushed(p).Contains("|0|stopped|"), "an answer that is late is still true");
        Assert.AreEqual(2, said.Length);
    }

    [TestMethod]
    public void s3_the_next_message_of_the_thread_waits_and_goes_out_in_order()
    {
        Friend f = agent(); SingleChatPage p = Utils.page!; p.openThread(1);
        comes(f, working(1)); p.verb("ixian:agentstop:1");
        FriendMessage a = row(f, 1, "first"), b = row(f, 1, "uid:photo.jpg"), c = row(f, 1, "third"), d = row(f, 1, "taken back"), o = row(f, 0, "other");
        Assert.AreEqual("True False False False False", sends(f, o, 0) + " " + sends(f, a, 1) + " " + sends(f, b, 1, SpixiMessageCode.fileHeader) + " " + sends(f, c, 1) + " " + sends(f, d, 1), "only the thread that stops");
        Assert.IsTrue(File.Exists(file(f, 1)) && !File.Exists(file(f)), "what waits is on the disk");
        c.message = "third, edited"; d.message = "";
        FriendMessage late = row(f, 1, "typed while they go out"); bool once = false;
        CoreStreamProcessor.sending = () => { if (!once) { once = true; Assert.IsFalse(sends(f, late, 1), "nothing overtakes them"); } };
        comes(f, stopped(1));
        Assert.AreEqual("chat 1 first|fileHeader 1 uid:photo.jpg|chat 1 third, edited|chat 1 typed while they go out", string.Join("|", said.Skip(1)));
        Assert.IsFalse(File.Exists(file(f, 1)), "and the file is gone");
        Assert.IsTrue(sends(f, row(f, 1, "after"), 1), "the next one goes out at once");
    }

    [TestMethod]
    public void s4_what_waits_goes_out_after_a_restart()
    {
        Friend f = agent(); comes(f, working(0)); Utils.page!.verb("ixian:agentstop:0");
        FriendMessage a = row(f, 0, "one"), b = row(f, 0, "two"); sends(f, a, 0); sends(f, b, 0);
        byte[] kept = File.ReadAllBytes(file(f));
        SAgentWork.forget(null); Assert.IsFalse(File.Exists(file(f)), "the wipe takes the file");
        File.WriteAllBytes(file(f), kept);   // the process ended here
        SAgentWork.sendLeft(); SAgentWork.sendLeft();
        Assert.AreEqual("chat 0 one|chat 0 two", string.Join("|", said.Skip(1)));
        Assert.IsFalse(File.Exists(file(f)));
        File.WriteAllBytes(file(f), kept[..^1]); SAgentWork.sendLeft(); Assert.AreEqual("chat 0 one", said[^1], "a file that is cut gives what is whole");
        File.WriteAllBytes(file(f), new byte[] { 255, 255, 255, 127, 1 }); SAgentWork.sendLeft(); Assert.AreEqual(4, said.Length, "a file that is none gives nothing");
        FriendList.gone = true; File.WriteAllBytes(file(f), kept); SAgentWork.sendLeft(); FriendList.gone = false;
        Assert.AreEqual("4 True", said.Length + " " + File.Exists(file(f)), "the contact is not there: it waits for the next start");
        SAgentWork.sendLeft(); Assert.AreEqual("6 False", said.Length + " " + File.Exists(file(f)));
    }

    [TestMethod]
    public void s5_a_message_that_cannot_be_kept_goes_out_at_once()
    {
        Friend f = agent(); comes(f, working(0)); Utils.page!.verb("ixian:agentstop:0");
        Directory.CreateDirectory(file(f));
        try { Assert.IsTrue(sends(f, row(f, 0, "x"), 0)); } finally { Directory.Delete(file(f)); }
        comes(f, stopped(0)); Assert.AreEqual(1, said.Length, "and it is not sent a second time");
        f = agent(); comes(f, working(0)); Utils.page!.verb("ixian:agentstop:0"); sends(f, row(f, 0, "one"), 0);
        FriendMessage late = row(f, 0, "late"); FileStream? other = null;
        CoreStreamProcessor.sending = () => { if (other == null) { sends(f, late, 0); other = new FileStream(file(f), FileMode.Open, FileAccess.Read, FileShare.None); } };
        try { comes(f, stopped(0)); } finally { CoreStreamProcessor.sending = null; other?.Dispose(); }
        Assert.AreEqual("chat 0 one True", said[^1] + " " + File.Exists(file(f)), "a file that cannot be read stays");
        SAgentWork.sendLeft(); Assert.AreEqual("chat 0 late False", said[^1] + " " + File.Exists(file(f)));
    }

    [TestMethod]
    public void s6_clear_chat_sends_what_waits_and_a_contact_that_is_gone_gets_nothing()
    {
        Friend f = agent(); comes(f, working(0)); Utils.page!.verb("ixian:agentstop:0"); FriendMessage x = row(f, 0, "x"), y = row(f, 0, "y"); sends(f, x, 0); sends(f, y, 0);
        x.message = "x, edited"; y.message = "";
        SAgentWork.forget(f.walletAddress.ToString());   // SContacts.removeHistory: before the rows go
        f.getMessages(0)!.Clear(); SThreads.forget(f.walletAddress.ToString());
        Assert.AreEqual("2 chat 0 x, edited 0 False", said.Length + " " + said[^1] + " " + state(f, 0) + " " + File.Exists(file(f)));
        f = agent(); comes(f, working(0)); Utils.page!.verb("ixian:agentstop:0"); sends(f, row(f, 0, "x"), 0);
        FriendList.gone = true; SThreads.forget(f.walletAddress.ToString()); FriendList.gone = false;
        Assert.AreEqual("1 False", said.Length + " " + File.Exists(file(f)));
    }

    [TestMethod]
    public void s7_a_stop_that_came_too_late_says_nothing_beside_the_whole_answer()
    {
        Friend f = agent(); SingleChatPage p = Utils.page!;
        comes(f, working(0)); comes(f, idle(0)); p.verb("ixian:agentstop:0");
        SAgentWork.answered(f, 0, new FriendMessage()); comes(f, stopped(0));
        Assert.AreEqual("setAgentWork(0)", pushed(p), "nothing was stopped");
        Thread.Sleep(1050); comes(f, working(0)); p.verb("ixian:agentstop:0");
        SAgentWork.answered(f, 0, new FriendMessage()); comes(f, idle(0)); comes(f, stopped(0));
        Assert.IsTrue(pushed(p).Contains("|stopped|"), "a part of the answer came, then it was stopped");
    }

    [TestMethod]
    public void m1_the_mode_goes_out_at_each_open_and_when_the_agent_chat_ends()
    {
        const string on = "agent {\"v\":1,\"type\":\"mode\",\"on\":true}", off = "agent {\"v\":1,\"type\":\"mode\",\"on\":false}";
        Friend f = agent();
        SAgentWork.opened(f); SAgentWork.opened(f); Assert.AreEqual(on, string.Join("|", said), "one time in 10 seconds");
        comes(f, working(0));
        SAgentChat.chat = false; SAgentWork.chosen(f, true, false); Assert.AreEqual(on + "|" + off, string.Join("|", said));
        Assert.AreEqual("setAgentWork(0)", pushed(Utils.page!), "nothing of it stays");
        SAgentWork.opened(f); Assert.AreEqual(2, said.Length, "no agent chat: nothing");
        SAgentWork.chosen(f, false, false); Assert.AreEqual(2, said.Length, "\"no\" to the question: nothing");
        SAgentChat.chat = true; SAgentWork.chosen(f, false, true); Assert.AreEqual(on + "|" + off + "|" + on, string.Join("|", said), "and on again at once");
        SAgentChat.agent = false; f = agent(); SAgentChat.agent = false;
        SAgentWork.opened(f); SAgentWork.chosen(f, true, false); Assert.AreEqual(0, said.Length, "an agent with no word \"spixi.agent.1\"");
    }

    [TestMethod]
    public void the_switch_off_is_the_app_without_it()
    {
        Friend f = agent(); string[] keys = { "devMode", "flagAgentWork" };
        try
        {
            foreach ((bool dev, int? stored, bool on) in new[] { (false, (int?)null, true), (false, 0, true), (true, 0, false), (true, 1, true), (true, (int?)null, true) })
            {
                foreach (string k in keys) Preferences.Default.Remove(k);
                Preferences.Default.Set("devMode", dev); if (stored != null) Preferences.Default.Set("flagAgentWork", stored.Value);
                AgentWorkFlags.read(); Assert.AreEqual(on, AgentWorkFlags.On, dev + " " + stored);
                lock (Logging.lines) Assert.AreEqual("[FLAGS] agentwork on=" + (on ? 1 : 0), Logging.lines[^1]);
            }
            Preferences.Default.Set("flagAgentWork", 0); AgentWorkFlags.read();
            Assert.IsFalse(comes(f, working(0)), "a packet goes the way of every app protocol");
            SAgentWork.opened(f); SAgentWork.chosen(f, true, false); SAgentWork.stop(f, 0, ""); SAgentWork.tickRows();
            Assert.AreEqual("0 0 True False -", said.Length + " " + state(f, 0) + " " + sends(f, row(f, 0, "x"), 0) + " " + SAgentWork.speaks(f) + " " + (SAgentWork.rowOf(f) ?? "-"));
            Assert.AreEqual("", pushed(Utils.page!));
        }
        finally { foreach (string k in keys) Preferences.Default.Remove(k); AgentWorkFlags.read(); }
        Assert.AreEqual("seennow agentwork:flagAgentWork", SwitchRowRules.Rows[17].Name + " " + SwitchRowRules.Rows[18].Name + ":" + SwitchRowRules.Rows[18].Key, "the nineteenth Developer row");
    }
}
