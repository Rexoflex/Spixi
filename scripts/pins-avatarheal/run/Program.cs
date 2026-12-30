/* See ../run.mjs. One process, a scratch folder, keys made for the run. */
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Text;
using System.Threading;
using IXICore;
using IXICore.Inventory;
using IXICore.Meta;
using IXICore.Network;
using IXICore.RegNames;
using IXICore.Streaming;
using IXICore.Streaming.Models;
using IXICore.Utils;
using SPIXI;
using SPIXI.Meta;

namespace Microsoft.Maui.Storage
{
    public class Preferences
    {
        public static readonly Preferences Default = new();
        readonly Dictionary<string, object> d = new();
        public T Get<T>(string k, T def) => d.TryGetValue(k, out var v) ? (T)v : def;
        public void Set<T>(string k, T v) => d[k] = v;
        public void Remove(string k) => d.Remove(k);
    }
}

namespace SPIXI
{
    partial class StreamProcessor : CoreStreamProcessor
    {
        public StreamProcessor(PendingMessageProcessor p) : base(p, StreamCapabilities.Incoming) { }
        public bool answer(Address who, Address of) => handleGetAvatar(who, of);   // what Core does with the question
    }
}

namespace SPIXI.Meta
{
    static class Config { public static string spixiUserFolder = ""; }

    class Node : IxianNode
    {
        public static bool isRunning = true;
        public static StreamProcessor streamProcessor;
        public override Block getBlockHeader(ulong n) => null;
        public override byte[] getBlockHash(ulong n) => null;
        public override Block getLastBlock() => null;
        public override ulong getLastBlockHeight() => 1;
        public override int getLastBlockVersion() => Block.maxVersion;
        public override ulong getHighestKnownNetworkBlockHeight() => 1;
        public override bool addIncomingTransaction(Transaction tx) => false;
        public override bool addTransaction(Transaction tx, List<Address> r, List<ExtendedAddress> e, byte[] id, bool f) => false;
        public override bool isAcceptingConnections() => false;
        public override void shutdown() { }
        public override IxiNumber getMinSignerPowDifficulty(ulong b, int v, long t) => 0;
        public override RegisteredNameRecord getRegName(byte[] name, bool useAbsoluteId = true) => null;
        public override void parseProtocolMessage(ProtocolMessageCode code, byte[] data, RemoteEndpoint endpoint) { }
    }
}

/* Core's queue, open but with no reader: what the app gives to it stays in it */
sealed class Queue : PendingMessageProcessor
{
    readonly System.Threading.Channels.Channel<OffloadedMessage> q = System.Threading.Channels.Channel.CreateUnbounded<OffloadedMessage>();
    public Queue(string dir) : base(dir, false)
    {
        void set(string n, object v) => typeof(PendingMessageProcessor).GetField(n, BindingFlags.NonPublic | BindingFlags.Instance).SetValue(this, v);
        set("running", true); set("msgQueue", q);
    }
    protected override void onMessageSent(Friend friend, int channel, StreamMessage msg) { }
    protected override void onMessageExpired(Friend friend, int channel, StreamMessage msg) { }

    /** `<contact> <message>` of all that waits; a picture with its bytes, a question with the address in it. */
    public string take()
    {
        var all = new List<string>();
        while (q.Reader.TryRead(out var m))
        {
            var s = new SpixiMessage(m.msg.data);
            string what = s.type == SpixiMessageCode.getAvatar ? "ask " + (new Address(s.data).SequenceEqual(m.friend.walletAddress) ? "for his own" : "FOR ANOTHER")
                : s.type == SpixiMessageCode.avatar ? "picture " + (s.data == null ? "none" : Encoding.UTF8.GetString(s.data)) + (s.groupAddress == null || s.groupAddress.Length == 0 ? "" : " OF ANOTHER") : s.type.ToString();
            all.Add(m.friend.nickname + " " + what + (m.sendToServer && m.addToPendingMessages && !m.sendPushNotification ? "" : " (NOT AS TODAY)"));
        }
        return string.Join(" | ", all);
    }
}

static class Run
{
    public static bool connected = true;
    static int red, rows;
    static void row(string what, string got, string want) { rows++; if (got != want) red++; Console.WriteLine((got == want ? "ok  " : "RED ") + what + " → " + got + (got == want ? "" : "   WANTED " + want)); }

    static Friend contact(string nick, FriendType type = FriendType.Normal, int keys = 3, FriendState state = FriendState.Approved)
    {
        var pub = CryptoManager.lib.generateKeys(ConsensusConfig.defaultRsaKeySize, 1).publicKeyBytes;
        var f = new Friend(type, state, new Address(pub), pub, nick, new byte[32], new byte[32], 0, true);
        FriendList.friends.Add(f);
        f.handshakeStatus = keys;
        return f;
    }

    static int Main()
    {
        string dir = Directory.CreateTempSubdirectory("avatarheal-data-").FullName;
        try
        {
            Logging.consoleOutput = false;
            Config.spixiUserFolder = dir;
            var node = new Node();
            IxianHandler.init("run", node, NetworkType.main);
            CryptoManager.initLib();
            var ws = new WalletStorage(Path.Combine(dir, "w.wal"));
            ws.generateWallet("run");
            IxianHandler.addWallet(ws);
            IxianHandler.localStorage = new IXICore.Storage.LocalStorage(dir, null);
            FriendList.init(dir, true);
            IxianHandler.status = NodeStatus.ready;
            Address me = IxianHandler.primaryWalletAddress;
            names(me);
            FriendList.friends.Clear();
            pictures(dir, me);
        }
        finally { try { Directory.Delete(dir, true); } catch (Exception) { } }
        Console.WriteLine("RESULT rows=" + rows + " red=" + red);
        return red == 0 ? 0 : 1;
    }

    /** What the app of a member makes of the message that the creator's app sends. */
    static Friend join(Friend creator, string groupName, string name, Friend member, Address me, bool hidden)
    {
        var members = new OrderedDictionary<Address, string>(new AddressComparer()) { { me, null }, { member.walletAddress, name } };
        var sent = new CreateGroupMessage(Guid.NewGuid().ToByteArray(), groupName, members, new(), hidden).getBytes();
        var got = new CreateGroupMessage(sent);
        return GroupChat.JoinGroup(new Address(creator.publicKey), got.randomId, got.participants, got.groupName, got.hideParticipantAddresses, 1);
    }

    static void names(Address me)
    {
        Friend creator = contact("Creator"), mia = contact("Mia"), stranger = contact("x");
        FriendList.friends.Remove(stranger);
        string address = mia.walletAddress.ToString(), other = stranger.walletAddress.ToString();
        string named(Friend room, Friend who, bool now)
        {
            var m = new FriendMessage(new byte[] { 9 }, "hi", 1, false, FriendMessageType.standard, who.walletAddress);
            string s = now ? new Now { friend = room }.resolveNick("", who.walletAddress) + " / " + Now.resolveExcerptSender(room, m) : new Before { friend = room }.resolveNick("", who.walletAddress) + " / " + Before.resolveExcerptSender(room, m);
            return s.Replace(address, "<address>").Replace(other, "<his address>");
        }
        Friend g = join(creator, "Testers", address, mia, me, false);
        row("the creator had no name yet: a member who is a contact, before", named(g, mia, false), "<address> / <address>");
        row("…now", named(g, mia, true), "Mia / Mia");
        g = join(creator, "Others", other, stranger, me, false);
        row("…a member who is no contact: his address, as before", named(g, stranger, true), "<his address> / <his address>");
        g = join(creator, "Named", "Mia from the group", mia, me, false);
        row("a name in the list of the group stays first", named(g, mia, true), "Mia from the group / Mia from the group");
        g = join(creator, "Hidden", "Mia", mia, me, true);
        row("a group that hides its members: a name in its list", SMemberName.of(g, "Mia"), "Mia");
        Address hiddenMia = GroupChat.DeriveGroupAddress(mia.walletAddress, g.metaData.botInfo.randomId);
        g = join(creator, "Hidden too", address, mia, me, true); hiddenMia = GroupChat.DeriveGroupAddress(mia.walletAddress, g.metaData.botInfo.randomId);
        var said = new FriendMessage(new byte[] { 9 }, "hi", 1, false, FriendMessageType.standard, hiddenMia);
        row("…his address in its list, before", (new Before { friend = g }.resolveNick("", hiddenMia) + " / " + Before.resolveExcerptSender(g, said)).Replace(address, "<address>"), "<address> / <address>");
        row("…now: only the address that the group made for him, which the page never shows, and no name in the chats list", (new Now { friend = g }.resolveNick("", hiddenMia) + " / " + Now.resolveExcerptSender(g, said)).Replace(address, "<address>").Replace(hiddenMia.ToString(), "<made>"), "<made> / ");
        g = join(creator, "Sent now", MemberNameRule.orNone(address), mia, me, false);
        row("what a creator sends now: no name in the list", "[" + g.users.getUser(mia.walletAddress).getNick() + "] " + named(g, mia, true), "[] Mia / Mia");
    }

    static void pictures(string dir, Address me)
    {
        var q = new Queue(dir);
        Node.streamProcessor = new StreamProcessor(q);
        string own = IxianHandler.localStorage.getOwnAvatarPath(false);
        File.WriteAllText(own, "ME");

        Friend a = contact("Ann"), b = contact("Ben"), c = contact("Cid");
        contact("Bot").setBotMode(); contact("Room", FriendType.Group); contact("New", keys: 2); contact("Asked", state: FriendState.RequestSent);
        var order = new[] { a, b, c }.OrderBy(f => f.walletAddress.ToString(), StringComparer.Ordinal).ToArray();
        string asked(Friend f) => f.nickname + " ask for his own";
        string given(Friend f) => f.nickname + " picture ME";
        void wait() => Thread.Sleep(AvatarHeal.PaceMs + 50);
        void again() => typeof(SLocalOnlyStore).GetField("cache", BindingFlags.NonPublic | BindingFlags.Static).SetValue(null, null);   // a new start reads the file

        SAvatarHeal.answered(a, null); SAvatarHeal.step();
        row("an ordinary start, and a picture that comes", q.take(), "");
        SAvatarHeal.restored();
        connected = false; SAvatarHeal.step();
        row("after a restore, no connection", q.take(), "");
        connected = true; SAvatarHeal.step(); SAvatarHeal.step();
        row("two passes at one time: one contact", q.take(), asked(order[0]));
        again(); wait(); SAvatarHeal.step();
        row("a new start: the next one", q.take(), asked(order[1]));
        SAvatarHeal.chatOpened(order[2]);
        row("the chat of the third one opens first", q.take(), asked(order[2]));
        wait(); SAvatarHeal.step(); wait(); SAvatarHeal.step();
        row("…then the round does not ask again; nobody answered: no own picture", q.take(), "");
        SAvatarHeal.answered(order[1], me);
        wait(); SAvatarHeal.step();
        row("a picture that a room relayed is no answer", q.take(), "");
        SAvatarHeal.answered(order[1], null); again();
        wait(); SAvatarHeal.step(); wait(); SAvatarHeal.step();
        row("he answered: the own picture, one time, also after a new start", q.take(), given(order[1]));
        row("the round is over", "[" + SLocalOnlyStore.get(AvatarHeal.MarkKey) + "]", "[]");
        foreach (Friend f in order) SAvatarHeal.chatOpened(f);
        row("a chat with no picture, asked today", q.take(), "");
        FriendList.friends.Remove(a); SAvatarHeal.forget(a.walletAddress.ToString()); SAvatarHeal.forget(b.walletAddress.ToString());
        string left = SLocalOnlyStore.get(AvatarHeal.AskedKey);
        row("a contact who is gone leaves no address; one whose history was deleted keeps his day", (left + SLocalOnlyStore.get(AvatarHeal.OwnKey)).Contains(a.walletAddress.ToString()) + " " + left.Contains(b.walletAddress.ToString()), "False True");
        SLocalOnlyStore.clearAll(); again();
        File.WriteAllText(Path.Combine(IxianHandler.localStorage.avatarsPath, b.walletAddress + "_128.jpg"), "B");
        SAvatarHeal.chatOpened(b);
        row("a chat with a picture", q.take(), "");
        File.Delete(own);
        SAvatarHeal.restored(); wait(); SAvatarHeal.step(); SAvatarHeal.answered(order.First(f => f != a), null); wait(); SAvatarHeal.step(); wait(); SAvatarHeal.step(); wait(); SAvatarHeal.step();
        row("a restore with no own picture: questions only", q.take(), string.Join(" | ", order.Where(f => f != a).Select(asked)));
        SAvatarHeal.restored(); SLocalOnlyStore.clearAll(); wait(); SAvatarHeal.step();
        row("the account wipe takes the marks along", q.take(), "");

        Node.streamProcessor.answer(b.walletAddress, me);
        row("Core's answer without a picture", q.take(), "Ben picture none");
        File.WriteAllText(own, "ME");
        Node.streamProcessor.answer(b.walletAddress, me);
        row("Core's answer with one", q.take(), "Ben picture ME");
    }
}
