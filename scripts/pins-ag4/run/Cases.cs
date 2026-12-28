/* ag4 — the cases of ../work-run.mjs, over the model of ../../pins-agt/run/Program.cs. */
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Threading.Channels;
using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using IXICore.Streaming.Models;
using SPIXI;
using SPIXI.Meta;

namespace SPIXI
{
    static class S16PassRules { public static bool effectiveFlag(bool dev, int stored) => stored != 0; }
    static class AgentChatRules { public static bool changed(ref string last, string now) { bool differs = last != now; last = now; return differs; } }
    /** The user's yes; who can be an agent chat is the app's rule (AgentChatRules.canBe). */
    static class SAgentChat
    {
        public static HashSet<string> yes = new();
        public static bool shown(Friend f) => f.type == FriendType.Normal && !f.bot && f.approved && f.state == FriendState.Approved && yes.Contains(f.walletAddress.ToString());
        public static bool claims(Friend f) => true;
    }
    static partial class Utils { public static List<string> pushes = new(); public static void sendUiCommand(SingleChatPage p, string command, params string[] a) { lock (pushes) pushes.Add(command + "(" + string.Join("|", a) + ")"); } }
    static partial class UIHelpers { public static List<string> rows = new(); public static void refreshChatRowLive(Friend f) => rows.Add(SAgentWork.rowOf(f) ?? "excerpt"); }
    public partial class SingleChatPage { private bool rendersNothing(FriendMessage m) => string.IsNullOrEmpty(m.message); internal bool verb(string url) => onWorkVerb(url); }
}

static partial class Bench
{
    const string Hash = "901eac11b68d582acf035f53e74e400fdfa735ec3f2c44f6ff6e710ca3898b61c2694bbe263bda5d9f737d15";   // sha3-512 of "spixi.agent.1", the first 44 bytes
    static readonly SpixiPendingQueue queue = new SpixiPendingQueue(Path.Combine(Path.GetTempPath(), "workrun-queue-" + Environment.ProcessId));
    static readonly CoreStreamProcessor stream = new CoreStreamProcessor(queue, StreamCapabilities.Incoming | StreamCapabilities.Outgoing);

    /** Core's queue, open but with no worker: what goes in stays there to be read. */
    sealed class SpixiPendingQueue : PendingMessageProcessor
    {
        readonly Channel<OffloadedMessage> box = Channel.CreateUnbounded<OffloadedMessage>();
        public SpixiPendingQueue(string path) : base(path, false) { set("running", true); set("msgQueue", box); }
        void set(string field, object value) => typeof(PendingMessageProcessor).GetField(field, BindingFlags.NonPublic | BindingFlags.Instance).SetValue(this, value);
        protected override void onMessageSent(Friend f, int channel, StreamMessage m) { }
        protected override void onMessageExpired(Friend f, int channel, StreamMessage m) { }
        /** "chat 1 words +queue+server" · "appProtocolData 0 {json}" */
        public List<string> read()
        {
            List<string> all = new();
            for (int i = 0; i < 20; i++) { while (box.Reader.TryRead(out OffloadedMessage o)) all.Add(say(o)); Thread.Sleep(2); }
            return all;
        }
        static string say(OffloadedMessage o)
        {
            SpixiMessage m = new SpixiMessage(o.msg.data); string text;
            if (m.type == SpixiMessageCode.appProtocolData) { var a = new AppDataMessage(m.data); text = (Convert.ToHexString(a.sessionId).ToLowerInvariant() == Hash ? "" : "ANOTHER HASH ") + Encoding.UTF8.GetString(a.data); }
            else text = Encoding.UTF8.GetString(m.data);
            return m.type + " " + m.channel + " " + text + (o.addToPendingMessages ? " +queue" : "") + (o.sendToServer ? "+server" : "") + (o.sendPushNotification ? "+push" : "") + (o.msg.requireRcvConfirmation ? "+receipt" : "");
        }
    }

    static Friend agent()
    {
        Friend f = chat(); f.aesKey = new byte[32]; f.chachaKey = new byte[32]; new Random(seed).NextBytes(f.aesKey); new Random(seed + 1).NextBytes(f.chachaKey); f.protocolVersion = 1; f.handshakeStatus = 3;
        SAgentChat.yes.Add(f.walletAddress.ToString()); writes(f, 1, "a question"); new SingleChatPage(f).go(0); Utils.pushes.Clear(); UIHelpers.rows.Clear(); queue.read();
        return f;
    }

    /** The bytes on the wire: encrypted for me with the keys of the contact, as Core sends them. Returns whether the app took the packet. */
    static string arrives(Friend from, string json, int thread = 0, string hash = Hash, byte[] aes = null)
    {
        byte[] data = new AppDataMessage(Convert.FromHexString(hash), Encoding.UTF8.GetBytes(json)).getBytes();
        StreamMessage s = new StreamMessage(1) { type = StreamMessageCode.data, sender = from.walletAddress, recipient = IxianHandler.getWalletStorage().getPrimaryAddress(), encryptionType = StreamMessageEncryptionCode.spixi2, requireRcvConfirmation = false };
        s.data = new SpixiMessage(SpixiMessageCode.appProtocolData, data, thread).getBytes();
        if (!s.encrypt(null, aes ?? from.aesKey, from.chachaKey)) return "not encrypted";
        ReceiveDataResponse r = stream.receiveData(s.getBytes(), null);
        return r == null ? "Core dropped it" : r.spixiMessage.type != SpixiMessageCode.appProtocolData ? "another type" : StreamProcessor.takes(r.friend, r.spixiMessage, r.groupSenderAddress) ? "taken" : "for a mini app";
    }
    static string pushed() { lock (Utils.pushes) return Utils.pushes.LastOrDefault() ?? "none"; }
    static string status(int t, string state, string label = null) => "{\"v\":1,\"type\":\"status\",\"t\":" + t + ",\"state\":\"" + state + "\"" + (label == null ? "" : ",\"label\":\"" + label + "\"") + "}";

    static void cases()
    {
        typeof(CoreStreamProcessor).GetField("running", BindingFlags.NonPublic | BindingFlags.Instance).SetValue(stream, true);
        const string stopped0 = "{\"v\":1,\"type\":\"stopped\",\"t\":0}", stopped1 = "{\"v\":1,\"type\":\"stopped\",\"t\":1}";
        { var f = agent(); var t = System.Diagnostics.Stopwatch.StartNew(); string got = arrives(f, status(0, "working", "terminal"));
          check("working: from the wire to the page", got == "taken" && pushed() == "setAgentWork(1|0|1|terminal|1||)" && t.ElapsedMilliseconds < 2000, got + ", " + pushed() + ", " + t.ElapsedMilliseconds + " ms");
          check("working: the row of the chats list", string.Join(",", UIHelpers.rows) == "terminal", string.Join(",", UIHelpers.rows));
          check("working: it is no message", unread(f) == 0 && f.getMessages(0).Count == 1 && Spixi.SPushService.shown.Count == 0 && queue.read().Count == 0, "unread " + unread(f) + ", " + f.getMessages(0).Count + " message(s), " + notices);
          arrives(f, status(0, "idle")); comes(f, 0, "the answer");
          check("the answer ends it", pushed() == "setAgentWork(0)" && UIHelpers.rows[^1] == "excerpt", pushed() + ", " + UIHelpers.rows[^1]); }
        { var f = agent(); arrives(f, status(0, "working", "a")); arrives(f, status(1, "working", "b"), 1); var p = Utils.page; p.selectedChannel = 1; p.pushWork(); queue.read();
          p.verb("ixian:agentstop:1"); var out1 = queue.read(); var m = writes(f, 1, "the next question"); var o = writes(f, 0, "in the main chat");
          bool waits = SAgentWork.hold(f, new SpixiMessage(SpixiMessageCode.chat, Encoding.UTF8.GetBytes(m.message), 1), m.id), goes = !SAgentWork.hold(f, new SpixiMessage(SpixiMessageCode.chat, Encoding.UTF8.GetBytes(o.message), 0), o.id);
          check("stop: one word to the agent, not queued", string.Join(",", out1) == "appProtocolData 0 {\"v\":1,\"type\":\"stop\",\"t\":1}", string.Join(",", out1));
          check("stop: the next message of the thread waits, one of the main chat does not", waits && goes && queue.read().Count == 0, waits + " " + goes);
          arrives(f, stopped1, 1); var out2 = queue.read();
          check("stopped: the message goes out as each chat message does", string.Join(",", out2) == "chat 1 the next question +queue+server+push+receipt", string.Join(",", out2));
          check("stopped: the page says so, behind the row that was the last one at the tap", pushed().StartsWith("setAgentWork(1|1|0|b|0|stopped|") && pushed().EndsWith(Crypto.hashToString(f.getMessages(1)[0].id) + ")"), pushed());
          check("stopped: the main chat works on", SAgentWork.stateOf(f, 0)[2] == "1", string.Join("|", SAgentWork.stateOf(f, 0))); }
        { var f = agent(); arrives(f, status(0, "working")); Utils.page.verb("ixian:agentstop:0"); var m = writes(f, 0, "kept"); SAgentWork.hold(f, new SpixiMessage(SpixiMessageCode.chat, Encoding.UTF8.GetBytes(m.message), 0), m.id); queue.read();
          string file = Path.Combine(dir, "Chats", f.walletAddress + ".0" + SAgentWork.FileEnd); byte[] kept = File.ReadAllBytes(file);
          SAgentWork.forget(null); f.freeMemory(); File.WriteAllBytes(file, kept); SAgentWork.sendLeft(); var outp = queue.read();
          check("the app was closed while a message waited: it goes out at the next start", string.Join(",", outp) == "chat 0 kept +queue+server+push+receipt" && !File.Exists(file), string.Join(",", outp)); }
        { var f = agent(); arrives(f, status(0, "working")); Utils.page.verb("ixian:agentstop:0"); queue.read(); Thread.Sleep((int)AgentThreadWork.StopMs + 200);
          check("the agent starts again in the middle: the stop ends at the limit", pushed().StartsWith("setAgentWork(1|0|0||0|silent|"), pushed());
          arrives(f, status(0, "working")); check("… and its next sign shows again", pushed().StartsWith("setAgentWork(1|0|1||1|silent|"), pushed()); }
        { var f = agent(); SAgentWork.opened(f); SAgentWork.chosen(f, true, false); var outp = queue.read();
          check("mode: at the open and at the end", string.Join(",", outp) == "appProtocolData 0 {\"v\":1,\"type\":\"mode\",\"on\":true},appProtocolData 0 {\"v\":1,\"type\":\"mode\",\"on\":false}", string.Join(",", outp)); }
        { var f = agent(); SAgentChat.yes.Clear(); string got = arrives(f, status(0, "working", "x"));
          check("hostile: a contact with no yes", got == "taken" && pushed() == "none" && queue.read().Count == 0, got + ", " + pushed()); }
        { var f = agent(); string got = arrives(f, status(0, "working", "x"), aes: new byte[32]);
          check("hostile: the name of the contact with other keys", got != "taken" && pushed() == "none", got + ", " + pushed()); }
        { var f = agent(); FriendList.removeFriend(f); string got = arrives(f, status(0, "working", "x"));
          check("hostile: a stranger", got != "for a mini app" && pushed() == "none" && queue.read().Count == 0, got + ", " + pushed()); }
        { var f = agent(); string got = arrives(f, stopped0) + "," + arrives(f, "{\"v\":1,\"type\":\"ask\",\"t\":0,\"id\":\"1\",\"title\":\"Pay\"}") + "," + arrives(f, new string('[', 500)) + "," + arrives(f, status(9, "working", "x")) + "," + arrives(f, "");
          check("hostile: no stop, an unknown type, a deep one, a thread that is not there, nothing", got == "taken,taken,taken,taken,taken" && pushed() == "none" && queue.read().Count == 0 && !SThreads.exists(f, 9), got + ", " + pushed()); }
        { var f = agent(); string got = arrives(f, status(0, "working", "x"), 0, new string('a', 88)); check("control: another protocol goes to the mini apps", got == "for a mini app" && pushed() == "none", got + ", " + pushed()); }
        { var f = agent(); Microsoft.Maui.Storage.Preferences.on = 0; AgentWorkFlags.read(); string got = arrives(f, status(0, "working", "x")); SAgentWork.opened(f); var m = writes(f, 0, "x"); bool goes = !SAgentWork.hold(f, new SpixiMessage(SpixiMessageCode.chat, new byte[1], 0), m.id); Microsoft.Maui.Storage.Preferences.on = 1; AgentWorkFlags.read();
          check("control: the switch OFF", got == "for a mini app" && goes && pushed() == "none" && queue.read().Count == 0, got + ", " + pushed()); }
        Console.WriteLine(bad == 0 ? "WORKRUN all as it must be" : "WORKRUN " + bad + " wrong");
    }
}
namespace Microsoft.Maui.Storage { static class Preferences { public static int on = 1; public static class Default { public static bool Get(string key, bool other) => other; public static int Get(string key, int other) => on; } } }
