// The agent chat, EXECUTED: Spixi/Utils/AgentChatRules.cs (who can be one, the state, the info row, the verb, when "offline" is
// known, the connection span, the arguments of the chat page's push, the chats row word), Spixi/Meta/SChatPrefs.Agent.cs (the two stored values) over the Preferences stub,
// the claim through SpixiProtocols, the batch's extra arguments and the three switches. The page glue (SAgentChat.cs, the three pages) is
// MAUI-bound: scripts/pins-ag1/a-cs.mjs, scripts/pins-ag2/a-cs.mjs and scripts/pins-ag3/a-cs.mjs hold its text.
// Deliberate breaks: scripts/pins-ag1/breaks-a.mjs, scripts/pins-ag2/breaks-a.mjs, scripts/pins-ag3/breaks-a.mjs.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;
using SPIXI.Meta;

[TestClass]
public class AgentChatTests
{
    // Core's FriendType: Normal, Temporary, Payment, Group · FriendState: RequestSent, RequestReceived, Approved, Ignored, Unknown
    private const int Normal = 0, Group = 3, Approved = 2;
    private static readonly List<byte[]> Agent = new List<byte[]> { Encoding.UTF8.GetBytes("spixi.reply.1"), Encoding.UTF8.GetBytes("spixi.agent.1") };

    /** A contact with these stored values and this claim, as SAgentChat.state reads it. */
    private static string stateOf(string address, IEnumerable<byte[]> ids, bool on = true, int type = Normal, bool bot = false) =>
        AgentChatRules.state(on && AgentChatRules.canBe(type, bot, true, Approved), SChatPrefs.isAgentChat(address), SChatPrefs.isAgentAsked(address),
            () => SpixiProtocols.supports(ids, SpixiProtocols.AgentId));

    private static void withCleanStore(Action body)
    {
        var d = Preferences.Default.d;
        var kept = new Dictionary<string, string>(d);
        d.Clear();
        try { body(); }
        finally { d.Clear(); foreach (var kv in kept) d[kv.Key] = kv.Value; }
    }

    [TestMethod]
    public void who_can_be_one()
    {
        for (int type = 0; type <= 4; type++)
            for (int state = 0; state <= 5; state++)
                foreach (bool bot in new[] { false, true })
                    foreach (bool approved in new[] { false, true })
                        Assert.AreEqual(type == Normal && state == Approved && !bot && approved, AgentChatRules.canBe(type, bot, approved, state),
                            "type " + type + " state " + state + " bot " + bot + " approved " + approved);
    }

    [TestMethod]
    public void the_claim_is_the_contacts_word_and_this_app_makes_none()
    {
        withCleanStore(() =>
        {
            Assert.AreEqual("ask", stateOf("A", Agent), "a stored list with the word, no answer yet → the question");
            foreach (string near in new[] { "spixi.agent.2", "spixi.agent.1 ", "Spixi.agent.1", "spixi.agent", "" })
                Assert.AreEqual("0", stateOf("A", new List<byte[]> { Encoding.UTF8.GetBytes(near) }), "no claim: '" + near + "'");
            Assert.AreEqual("0", stateOf("A", new List<byte[]>()), "an empty list");
            Assert.AreEqual("0", stateOf("A", Agent, type: Group), "a group whose list holds the word");
            Assert.AreEqual("0", stateOf("A", Agent, bot: true), "a bot whose list holds the word");
            SChatPrefs.setAgentAnswer("A", true);
            Assert.AreEqual("0", stateOf("A", Agent, type: Group), "a group, also with a stored yes");
            Assert.AreEqual("0", stateOf("A", Agent, bot: true), "a bot, also with a stored yes");
            foreach (bool hidden in new[] { false, true })
                Assert.IsFalse(SpixiProtocols.supports(SpixiProtocols.ids(hidden), SpixiProtocols.AgentId), "the app's own answer does not hold the word");
        });
    }

    [TestMethod]
    public void the_question_comes_one_time()
    {
        withCleanStore(() =>
        {
            SChatPrefs.setAgentAnswer("Yes", true);
            Assert.AreEqual("1", stateOf("Yes", Agent), "yes → an agent chat");
            SChatPrefs.setAgentAnswer("No", false);
            Assert.AreEqual("0", stateOf("No", Agent), "no → neither, and no question again");
            SChatPrefs.setAgentAnswer("Hand", true);
            Assert.AreEqual("1", stateOf("Hand", new List<byte[]>()), "an agent chat stays one when the claim is gone");
            SChatPrefs.setAgentAnswer("Hand", false);
            Assert.AreEqual("0", stateOf("Hand", Agent), "switched off by hand: a claim that comes later asks nothing");
            Assert.AreEqual("ask", stateOf("Other", Agent), "another contact is still asked");
            foreach (var (eligible, shown, asked) in new[] { (false, false, false), (true, true, false), (true, true, true), (true, false, true) })
                AgentChatRules.state(eligible, shown, asked, () => throw new InvalidOperationException("the list is read: " + eligible + " " + shown + " " + asked));
        });
    }

    [TestMethod]
    public void the_info_row_and_the_off_switch()
    {
        withCleanStore(() =>
        {
            foreach (bool eligible in new[] { false, true })
                foreach (bool shown in new[] { false, true })
                    foreach (bool claims in new[] { false, true })
                        Assert.AreEqual(!eligible ? "" : shown ? "1" : claims ? "0" : "", AgentChatRules.infoRow(eligible, shown, () => claims),
                            "the row: eligible " + eligible + " shown " + shown + " claims " + claims);
            Func<bool> unread = () => throw new InvalidOperationException("the list is read");
            Assert.AreEqual("", AgentChatRules.infoRow(false, true, unread), "no row with the switch OFF, and the list is not read");
            Assert.AreEqual("1", AgentChatRules.infoRow(true, true, unread), "an agent chat has the row, and the list is not read");
            SChatPrefs.setAgentAnswer("A", true);
            Assert.AreEqual("0", stateOf("A", Agent, on: false), "the switch OFF: a stored yes shows nothing");
            Assert.AreEqual("0", stateOf("B", Agent, on: false), "the switch OFF: a claim asks nothing");
            Assert.IsTrue(SChatPrefs.isAgentChat("A") && SChatPrefs.isAgentAsked("A"), "the stored values stay");
        });
    }

    [TestMethod]
    public void a_push_goes_out_once_per_change()
    {
        string last = AgentChatRules.ChatUnsent;
        Assert.IsFalse(AgentChatRules.changed(ref last, "0,0"), "a first \"0\" is never sent");
        Assert.IsTrue(AgentChatRules.changed(ref last, "ask,0"), "the question");
        Assert.IsFalse(AgentChatRules.changed(ref last, "ask,0"), "once");
        Assert.IsTrue(AgentChatRules.changed(ref last, "1,0") && AgentChatRules.changed(ref last, "1,1") && AgentChatRules.changed(ref last, "0,0"), "yes, offline, and back to \"0\"");
    }

    [TestMethod]
    public void the_values_are_stored_only_when_true_and_leave_with_the_contact()
    {
        withCleanStore(() =>
        {
            var d = Preferences.Default.d;
            SChatPrefs.setAgentAnswer("A", false);
            Assert.AreEqual("agentasked.A", string.Join(",", d.Keys), "a no stores one key");
            SChatPrefs.setAgentAnswer("A", true);
            SChatPrefs.setAgentAnswer("B", true);
            Assert.AreEqual("agentasked.A,agentasked.B,agentchat.A,agentchat.B", string.Join(",", d.Keys.OrderBy(k => k, StringComparer.Ordinal)), "a yes stores two");
            SChatPrefs.forgetAgent("A");
            Assert.AreEqual("agentasked.B,agentchat.B", string.Join(",", d.Keys.OrderBy(k => k, StringComparer.Ordinal)), "the removed contact's keys are gone, the other's stay");
            Assert.AreEqual("ask", stateOf("A", Agent), "added again: the question comes again");
            SChatPrefs.setAgentAnswer(null, true); SChatPrefs.setAgentAnswer("", true); SChatPrefs.forgetAgent(null);
            Assert.IsTrue(d.Count == 2 && !SChatPrefs.isAgentChat(null) && !SChatPrefs.isAgentAsked(""), "no address: nothing stored, nothing read");
            Preferences.Default.Clear();   // the account wipe's own call (SettingsPage.wipeEverything)
            Assert.IsFalse(SChatPrefs.isAgentChat("B") || SChatPrefs.isAgentAsked("B"), "the wipe covers both keys");
        });
    }

    [TestMethod]
    public void the_verb_is_exact()
    {
        Assert.IsTrue(AgentChatRules.answer("ixian:agentchat:on") == true, "on");
        Assert.IsTrue(AgentChatRules.answer("ixian:agentchat:off") == false, "off");
        foreach (string? bad in new[] { null, "", "ixian:agentchat:", "ixian:agentchat", "ixian:agentchat:on:4abc", "ixian:agentchat:onx", "ixian:agentchat:On", "ixian:agentchat:OFF",
            "IXIAN:agentchat:on", "ixian:agentchat:on ", " ixian:agentchat:on", "ixian:agentchat:1", "ixian:agentchat:off\n" })
            Assert.IsTrue(AgentChatRules.answer(bad) == null, "refused: '" + bad + "'");
    }

    [TestMethod]
    public void the_verb_is_refused_with_one_word()
    {
        Func<bool> yes = () => true, no = () => false, unread = () => throw new InvalidOperationException("the list is read");
        Assert.AreEqual("", AgentChatRules.refusal(true, true, true, yes), "on, accepted");
        Assert.AreEqual("claim", AgentChatRules.refusal(true, true, true, no), "on, for a contact that does not say it is an agent");
        Assert.AreEqual("", AgentChatRules.refusal(true, true, false, unread), "off, accepted, with a claim or without");
        Assert.AreEqual("switch", AgentChatRules.refusal(false, true, true, unread), "the switch OFF");
        Assert.AreEqual("contact", AgentChatRules.refusal(true, AgentChatRules.canBe(Group, false, true, Approved), true, unread), "a group");
        Assert.AreEqual("form", AgentChatRules.refusal(true, true, null, unread), "another tail");
    }

    [TestMethod]
    public void offline_is_known_only_when_every_condition_holds()
    {
        const long now = 100000;
        Assert.AreEqual(150L, AgentChatRules.SeenOlderThanSec, "the time of the green dot");
        Assert.IsTrue(AgentChatRules.knownOffline(150, false, false, now - 151, now), "every condition at its border");
        Assert.IsFalse(AgentChatRules.knownOffline(149, false, false, now - 151, now), "connected for 149 s");
        Assert.IsFalse(AgentChatRules.knownOffline(150, false, false, now - 150, now), "seen 150 s ago");
        Assert.IsFalse(AgentChatRules.knownOffline(150, true, false, now - 151, now), "the presence is hidden");
        Assert.IsFalse(AgentChatRules.knownOffline(150, false, true, now - 151, now), "shown online");
        Assert.IsFalse(AgentChatRules.knownOffline(150, false, false, 0, now), "never seen");
        foreach (long sec in new long[] { 0, 149, 150, 5000 })
            foreach (bool hidden in new[] { false, true })
                foreach (bool online in new[] { false, true })
                    foreach (long seen in new long[] { 0, now + 50, now, now - 150, now - 151, now - 90000 })
                        Assert.AreEqual(sec >= 150 && !hidden && !online && seen > 0 && seen < now - 150, AgentChatRules.knownOffline(sec, hidden, online, seen, now),
                            sec + " " + hidden + " " + online + " " + seen);
    }

    [TestMethod]
    public void the_connection_counts_only_while_somebody_looks()
    {
        var s = new ConnectedSpan();
        long t = 5000, wall = 1700000000000;
        int asked = 0;
        long look(long step, bool on, long? wallStep = null) { t += step; wall += wallStep ?? step; return s.look(t, wall, () => { asked++; return on; }); }
        Assert.AreEqual(0L, look(0, true), "the first look starts the count");
        for (int i = 0; i < 74; i++) look(2000, true);
        Assert.AreEqual(150L, look(2000, true), "150 s of looks every 2 s");
        int before = asked;
        Assert.AreEqual(150L, look(999, true), "inside one second the last answer stands");
        Assert.AreEqual(before, asked, "…and the network is not asked");
        Assert.AreEqual(0L, look(2000, false), "a break");
        Assert.AreEqual(0L, look(2000, true), "connected again: from zero");
        Assert.AreEqual(10L, look(10000, true), "a gap of 10 s still counts");
        Assert.AreEqual(0L, look(10001, true), "a longer gap: nobody looked, from zero");
        look(4000, true);
        Assert.AreEqual(0L, look(2000, true, 3600000), "the device slept: the monotonic clock stood still, the wall clock moved an hour");
        look(4000, true);
        Assert.AreEqual(0L, look(2000, true, -60000), "the wall clock set back restarts it too");
    }

    [TestMethod]
    public void the_row_word_and_the_batch()
    {
        Assert.AreEqual("", AgentChatRules.rowWord(false, () => false), "not an agent chat: no argument");
        Assert.AreEqual("", AgentChatRules.rowWord(false, () => throw new InvalidOperationException("asked")), "…and offline is not asked");
        Assert.AreEqual("agent", AgentChatRules.rowWord(true, () => false), "an agent chat");
        Assert.AreEqual("agent-offline", AgentChatRules.rowWord(true, () => true), "an agent chat known offline");
        var b = new ChatsBatch();
        b.add("addChat", "a1", "x"); b.add("addChat", "a2", "y"); b.extendLast("", "agent"); b.add("addChat", "a3", "z");
        Assert.AreEqual("{\"strs\":[],\"items\":[{\"f\":\"addChat\",\"a\":[\"a1\",\"x\"]},{\"f\":\"addChat\",\"a\":[\"a2\",\"y\",\"\",\"agent\"]},{\"f\":\"addChat\",\"a\":[\"a3\",\"z\"]}]}", b.toJson(),
            "only the row added last gets the two arguments");
    }

    [TestMethod]
    public void the_switch_and_its_row()
    {
        withCleanStore(() =>
        {
            var L = IXICore.Meta.Logging.lines;
            string last() { lock (L) { return L[L.Count - 1]; } }
            try
            {
                foreach (var (dev, stored, on) in new (bool, int?, bool)[] { (false, null, true), (true, null, true), (false, 0, true), (true, 0, false), (true, 1, true), (true, 7, true) })
                {
                    Preferences.Default.Clear();
                    Preferences.Default.Set("devMode", dev);
                    if (stored != null) Preferences.Default.Set("flagAgentLook", stored.Value);
                    AgentLookFlags.read();
                    Assert.AreEqual(on, AgentLookFlags.On, "dev " + dev + " stored " + stored);
                    Assert.AreEqual("[FLAGS] agentlook on=" + (on ? "1" : "0"), last(), "its line");
                }
            }
            finally { Preferences.Default.Clear(); AgentLookFlags.read(); }
        });
        Assert.AreEqual(11, Array.FindIndex(SwitchRowRules.Rows, r => r.Name == "agentlook" && r.Key == AgentLookFlags.OnKey), "the twelfth Developer row");
        Assert.AreEqual(1, NetPauseFlags.rowAbsent(AgentLookFlags.OnKey), "an absent key shows ON");
    }

    [TestMethod]
    public void the_third_argument_only_for_an_agent_chat_with_the_formatting()
    {
        foreach (string state in new[] { "0", "ask", "1" })
            foreach (bool offline in new[] { false, true })
                foreach (bool format in new[] { false, true })
                    Assert.AreEqual(state + (offline ? ",1" : ",0") + (state == "1" && format ? ",1" : ""), string.Join(",", AgentChatRules.chatArgs(state, offline, format, false)),
                        "state " + state + " offline " + offline + " format " + format);
        Assert.AreEqual(AgentChatRules.ChatUnsent, string.Join(",", AgentChatRules.chatArgs(AgentChatRules.None, false, true, false)), "a chat that is no agent chat still gets no first push");
    }

    [TestMethod]
    public void the_fourth_argument_only_for_an_agent_chat_with_its_field()
    {
        var want = new Dictionary<(bool, bool), string> { [(false, false)] = "", [(true, false)] = ",1", [(false, true)] = ",0,1", [(true, true)] = ",1,1" };   // (format, field) → what follows the label
        foreach (string state in new[] { AgentChatRules.None, AgentChatRules.Ask, AgentChatRules.Chat })
            foreach (bool offline in new[] { false, true })
                foreach (var ((format, field), tail) in want)
                    Assert.AreEqual(state + (offline ? ",1" : ",0") + (state == "1" ? tail : ""), string.Join(",", AgentChatRules.chatArgs(state, offline, format, field)),
                        "state " + state + " offline " + offline + " format " + format + " field " + field);
        string sent = AgentChatRules.ChatUnsent;
        bool goes(string state, bool offline, bool format, bool field) => AgentChatRules.changed(ref sent, string.Join(",", AgentChatRules.chatArgs(state, offline, format, field)));
        Assert.IsFalse(goes(AgentChatRules.None, false, true, true), "no first push for a chat that is no agent chat, with both switches ON");
        Assert.IsTrue(goes(AgentChatRules.Chat, false, true, true) && !goes(AgentChatRules.Chat, false, true, true), "an agent chat: one push, no second one without a change");
        Assert.IsTrue(goes(AgentChatRules.Chat, true, true, true) && goes(AgentChatRules.None, false, true, true), "a changed label goes out, and so does the end of the agent chat");
    }

    [TestMethod]
    public void the_format_switch_and_its_row()
    {
        withCleanStore(() =>
        {
            var L = IXICore.Meta.Logging.lines;
            string last() { lock (L) { return L[L.Count - 1]; } }
            try
            {
                foreach (var (dev, stored, on) in new (bool, int?, bool)[] { (false, null, true), (true, null, true), (false, 0, true), (true, 0, false), (true, 1, true), (true, 7, true) })
                {
                    Preferences.Default.Clear();
                    Preferences.Default.Set("devMode", dev);
                    Preferences.Default.Set("flagAgentLook", 1 - (stored ?? 1));   // the other switch has no say
                    if (stored != null) Preferences.Default.Set("flagAgentFormat", stored.Value);
                    AgentFormatFlags.read();
                    Assert.AreEqual(on, AgentFormatFlags.On, "dev " + dev + " stored " + stored);
                    Assert.AreEqual("[FLAGS] agentformat on=" + (on ? "1" : "0"), last(), "its line");
                }
            }
            finally { Preferences.Default.Clear(); AgentFormatFlags.read(); }
        });
        Assert.AreEqual(12, Array.FindIndex(SwitchRowRules.Rows, r => r.Name == "agentformat" && r.Key == AgentFormatFlags.OnKey), "the thirteenth Developer row");
        Assert.AreEqual(1, NetPauseFlags.rowAbsent(AgentFormatFlags.OnKey), "an absent key shows ON");
    }

    [TestMethod]
    public void the_field_switch_and_its_row()
    {
        withCleanStore(() =>
        {
            var L = IXICore.Meta.Logging.lines;
            string last() { lock (L) { return L[L.Count - 1]; } }
            try
            {
                foreach (var (dev, stored, on) in new (bool, int?, bool)[] { (false, null, true), (true, null, true), (false, 0, true), (true, 0, false), (true, 1, true), (true, 7, true) })
                {
                    Preferences.Default.Clear();
                    Preferences.Default.Set("devMode", dev);
                    foreach (string other in new[] { "flagAgentLook", "flagAgentFormat" }) Preferences.Default.Set(other, 1 - (stored ?? 1));   // the other switches have no say
                    if (stored != null) Preferences.Default.Set("flagAgentField", stored.Value);
                    AgentFieldFlags.read();
                    Assert.AreEqual(on, AgentFieldFlags.On, "dev " + dev + " stored " + stored);
                    Assert.AreEqual("[FLAGS] agentfield on=" + (on ? "1" : "0"), last(), "its line");
                }
            }
            finally { Preferences.Default.Clear(); AgentFieldFlags.read(); }
        });
        Assert.AreEqual(13, Array.FindIndex(SwitchRowRules.Rows, r => r.Name == "agentfield" && r.Key == AgentFieldFlags.OnKey), "the fourteenth Developer row");
        Assert.AreEqual(SwitchRowRules.Rows.Length - 5, 13, "…and the last but four (the two of the threads, phonefont and avatarheal follow)");
        Assert.AreEqual(1, NetPauseFlags.rowAbsent(AgentFieldFlags.OnKey), "an absent key shows ON");
    }
}
