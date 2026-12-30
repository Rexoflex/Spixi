/* agt — the cases of ../thread-run.mjs. Keys in a scratch folder; no network. Each case has a contact of its own with one read message, "zero", in the main chat. */
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using IXICore;
using IXICore.Meta;
using IXICore.Network;
using IXICore.RegNames;
using IXICore.Storage;
using IXICore.Streaming;
using IXICore.Streaming.Models;
using IXICore.Utils;
using SPIXI;
using SPIXI.Meta;

namespace Microsoft.Maui.Controls { public class Application { public static Application Current; } }
namespace Spixi
{
    public class App : Microsoft.Maui.Controls.Application { public static bool isInForeground = true, returning; public bool isAppLockActive; }
    static class SPushService
    {
        public static List<string> shown = new();
        public static void showLocalNotification(int id, string title, string text, string data, bool alert, int unread, string kind, int chatUnread) => shown.Add(kind + " " + chatUnread);
        public static void clearRemoteNotifications(int n) { }
        public static void clearNotifications(int n) { }
        public static void cancelNotification(int id) { }
    }
    static class SSystemAlert { public static void flash() { } }
}
#if !CASES   // the cases of ../../pins-ag4/work-run.mjs have a store of their own, to turn a switch off
namespace Microsoft.Maui.Storage { public class Preferences { public static Preferences Default = new(); public T Get<T>(string key, T absent) => absent; } }
#endif
namespace SPIXI.Lang { static class SpixiLocalization { public static string _SL(string key) => null; } }

namespace SPIXI
{
#if !CASES
    /* "working" and Stop have cases of their own: ../../pins-ag4/work-run.mjs */
    static class SAgentWork { public static void forget(string a) { } public static void answered(Friend f, int channel, FriendMessage m) { } }
    static class S16PassRules { public static bool effectiveFlag(bool dev, int stored) => true; }
#endif
    static class P1Perf { public const bool enabled = false; public static void line(string s) { } }
    static class SReactionFlags { public static bool has(string address) => false; }
    static class SpixiContentPage { public static bool over; public static bool isCovered(PageBase page) => over; }
    static class ChatMediaStore { public static void deleteMessage(Address a, byte[] id) { } }
    static partial class Utils { public static SingleChatPage page; public static SingleChatPage getChatPage(Friend f) => page?.friend == f ? page : null; }
    static partial class UIHelpers
    {
        public static bool shouldRefreshContacts;
        public static void setContactStatus(Address a, bool on, int unread, string ex, long ts) { }
        public static void insertMessage(Friend f, int channel, FriendMessage m) => Utils.getChatPage(f)?.insertMessage(m, channel);
        public static void updateMessage(Friend f, int channel, FriendMessage m) { }
        public static void refreshChatRow(Friend f) { }
        public static bool anyOtherMemberHasMessage(Friend f, FriendMessage m, bool unreadable) => unreadable;
    }
    static partial class StreamProcessor
    {
        public static void fetchFriendsPresence(Friend f, bool now) { }
        public static int receipts; public static void sendSpixiMessage(Friend f, SpixiMessage m, object a, object b, bool c, bool d, bool e, bool g) { if (m.type == SpixiMessageCode.msgRead) System.Threading.Interlocked.Increment(ref receipts); }
    }
    sealed class FileTransfer { public int channel; public Address groupAddress; }
    static class TransferManager
    {
        public static FileTransfer made;
        public static bool hasOutgoing(string id) => false;
        public static bool claimRearm(string id) => true;
        public static bool rearmFailed(string id, Exception e) => true;
        public static FileTransfer prepareFileTransfer(string name, Stream s, string path, string id) { s.Dispose(); return made = new FileTransfer(); }
    }
    /** What a phone shows: the page of one contact. The cuts of the real one stand in gen/Page.cs, SingleChatPage.Seen.cs is whole. */
    public class PageBase { protected volatile bool isDisposed, leftCovered; protected virtual void onTornDown() { } }
    public partial class SingleChatPage : PageBase
    {
        public Friend friend; public int selectedChannel; public List<string> drawn = new();
        public SingleChatPage(Friend f)
        {
            friend = f; give(); Utils.page = this;
            onTheScreen = true; seenGate.open(true);
            enter();
            foreach (FriendMessage m in friend.getMessages(selectedChannel)) { drawn.Add(m.message); updateMessageReadStatus(m, selectedChannel); }
        }
#if THREADS
        public void insertMessage(FriendMessage m, int channel) { if (channel != selectedChannel) return; drawn.Add(m.message); countUnseenArrival(m, channel); updateMessageReadStatus(m, channel); }
#else
        public void insertMessage(FriendMessage m, int channel) { if (channel != selectedChannel) return; drawn.Add(m.message); countUnseenArrival(m); updateMessageReadStatus(m, channel); }
#endif
        public void deleteMessage(byte[] id, int channel) { }
        /* a tap on a row of the list; before the batch the page has no way to another channel */
        public bool go(int channel)
        {
#if THREADS
            selectedChannel = channel; SThreads.opened(friend, channel); enter();
            drawn.Clear(); foreach (FriendMessage m in friend.getMessages(channel)) { drawn.Add(m.message); updateMessageReadStatus(m, channel); }
            return true;
#else
            return selectedChannel == channel;
#endif
        }
#if THREADS
        internal bool shows(int channel) => ThreadRules.seenNow(true, SThreads.on(friend), selectedChannel, channel);
        internal void rowElsewhere(FriendMessage m, int channel) { }
#endif
        private void pushZeroedChatRow() { }
        private void clearReactionFlag() { }
        private void dropMediaBatch() { }
        private void mediaRevoke() { }
        private static void onMain(Action a) => a();
        public void close() { Utils.page = null; }
        /** The 2 s tick of the open chat, and the steps that it starts. */
        public void look() { seenCheck(); System.Threading.Thread.Sleep(60); }
    }
#if THREADS
    static class EveryThreadFlags { public static bool On = true; }
#endif
}

namespace SPIXI.Meta
{
    public static class Config { public static string spixiUserFolder; }
    static class SPrivacyPrefs { public static bool readReceipts = true, hideOnline = false; }
    static class SNotificationPrefs
    {
        public static bool showSenderName = false;
        public static bool shouldNotify(Friend f) => true; public static bool isChatMuted(Friend f) => false;
        public static string displayNameFor(Friend f) => ""; public static int notificationIdFor(Address a, bool call) => 1;
    }
    static class SChatPrefs { public static int unreadTotalForBadge() => FriendList.getUnreadMessageCount(); }
    static class SSounds { public static int received; public static void messageReceived() => received++; public static void messageSent() { } }
    partial class Node : IxianNode
    {
        static string voiceFileNotificationText(Friend f, FriendMessage m) => null;
        static string voiceNotificationText(Friend f, FriendMessageType t, FriendMessage m) => null;
        static string fileOfferNotificationText(Friend f, FriendMessage m, Address a) => "";
        static string notificationTextForType(FriendMessageType t) => "";
        public override bool addTransaction(Transaction tx, List<Address> relays, List<ExtendedAddress> to, byte[] id, bool force) => false;
        public override Block getBlockHeader(ulong n) => null;
        public override byte[] getBlockHash(ulong n) => null;
        public override Block getLastBlock() => null;
        public override ulong getLastBlockHeight() => 6500000;
        public override int getLastBlockVersion() => Block.maxVersion - 1;
        public override ulong getHighestKnownNetworkBlockHeight() => 6500000;
        public override bool addIncomingTransaction(Transaction tx) => false;
        public override bool isAcceptingConnections() => false;
        public override void shutdown() { }
        public override IxiNumber getMinSignerPowDifficulty(ulong b, int v, long t) => 1;
        public override RegisteredNameRecord getRegName(byte[] name, bool useAbsoluteId = true) => null;
        public override void parseProtocolMessage(ProtocolMessageCode code, byte[] data, RemoteEndpoint endpoint) { }
    }
}

static partial class Bench
{
    static int bad, seed = 1; static string dir;
    static void check(string name, bool good, string facts) { if (!good) bad++; Console.WriteLine((good ? "ok    " : "WRONG ") + name + ": " + facts); }

    static Friend chat()
    {
        Utils.page = null; Spixi.App.isInForeground = true; Spixi.SPushService.shown.Clear(); SSounds.received = 0;
        var key = new byte[33]; new Random(seed++).NextBytes(key); key[0] = 0;
        Friend f = FriendList.addFriend(FriendType.Normal, FriendState.Approved, new Address(key), null, "test", null, null, 0);
        f.addedTimestamp = 0; f.online = true;
        comes(f, 0, "zero"); new SingleChatPage(f).close(); Spixi.SPushService.shown.Clear();
        return f;
    }
    static FriendMessage put(Friend f, int channel, string text, FriendMessageType type, bool mine)
    {
        FriendMessage m = Node.addMessageWithType(type, f.walletAddress, channel, new ChatStreamMessage(Guid.NewGuid().ToByteArray(), text, 0, false), mine);
        m.receivedTimestamp = 1700000000 + seed++;   // Core has whole seconds; the cases are faster
#if THREADS
        SThreads.arrived(f, channel, m);
#endif
        f.metaData.setLastMessage(m, channel);
        return m;
    }
    static FriendMessage comes(Friend f, int channel, string text, FriendMessageType type = FriendMessageType.standard) => put(f, channel, text, type, false);
    static FriendMessage writes(Friend f, int channel, string text) => put(f, channel, text, FriendMessageType.standard, true);
    static long now() => Clock.getTimestamp();
    static FriendMessage sent(Friend f, string text, long time, bool mine) => Node.addMessageWithType(FriendMessageType.standard, f.walletAddress, 0, new ChatStreamMessage(Guid.NewGuid().ToByteArray(), text, 0, false), mine, null, time);
    static void opens(Friend f)
    {
#if THREADS
        SLastMessage.settle(f);
#endif
    }
    static void save(Friend f) { foreach (int n in new[] { 0, 1, 2, 3 }) if (f.getMessages(n).Count > 0) IxianHandler.localStorage.requestWriteMessages(f.walletAddress, n); IxianHandler.localStorage.flush(); }
    static void restart(Friend f)
    {
        save(f); f.freeMemory(); CoreMessageWriter.arrivals.clear();
#if THREADS
        var kept = Directory.GetFiles(Path.Combine(dir, "Chats"), "*" + SThreads.FileEnd).ToDictionary(p => p, File.ReadAllBytes);
        SThreads.forget(null);   // what is in memory; the files are of the disk
        foreach (var k in kept) File.WriteAllBytes(k.Key, k.Value);
#endif
    }
    /** The user looked at the chat; then `how` happens, `n` messages come in `channel`, `back` ends it, and the chat is looked at again. */
    static void reads(string name, Action how, Action back, int n, int channel, string want)
    {
        var f = chat(); var p = new SingleChatPage(f); StreamProcessor.receipts = 0; var app = (Spixi.App)Microsoft.Maui.Controls.Application.Current;
        how(); var m = Enumerable.Range(0, n).Select(i => comes(f, channel, "m" + i)).ToList(); if (Spixi.App.isInForeground) p.look();
        string then = m.Count(x => x.read) + " read, " + StreamProcessor.receipts + " receipts, unread " + unread(f) + ", " + Math.Min(1, Spixi.SPushService.shown.Count) + " notice, " + Math.Min(1, SSounds.received) + " sound";
        back(); p.look(); p.look();
        string got = then + " > " + m.Count(x => x.read) + " read, " + StreamProcessor.receipts + " receipts, unread " + unread(f);
        Spixi.App.isInForeground = true; app.isAppLockActive = false; SpixiContentPage.over = false; p.close();
        check("read " + name, got == want, got);
    }
    static int unread(Friend f) => f.metaData.unreadMessageCount;
    static string notices => Spixi.SPushService.shown.Count + " notice(s)";
    static string lastOf(Friend f) => f.metaData.lastMessage == null ? "none" : f.metaData.lastMessage.message + " in " + f.metaData.lastMessageChannel;

    static readonly object marks = Activator.CreateInstance(typeof(SPIXI.Network.SpixiPendingMessageProcessor), Path.Combine(Path.GetTempPath(), "threadrun-queue-" + Environment.ProcessId), false);
    /* Core reports both with channel 0, whatever the message has */
    static void core(string hook, Friend f, FriendMessage m)
    {
        StreamMessage s = new StreamMessage(1) { id = m.id, recipient = f.walletAddress };
        typeof(SPIXI.Network.SpixiPendingMessageProcessor).GetMethod(hook, BindingFlags.NonPublic | BindingFlags.Instance).Invoke(marks, new object[] { f, 0, s });
    }

    static int Main()
    {
        dir = Path.Combine(Path.GetTempPath(), "threadrun-data-" + Environment.ProcessId); Directory.CreateDirectory(dir); Config.spixiUserFolder = dir;
        Logging.setOptions(5, 10, false); Logging.start(dir, 14);
        IxianHandler.init("run", new Node(), NetworkType.main);
        CryptoManager.initLib(); var ws = new WalletStorage(Path.Combine(dir, "w.wal")); ws.generateWallet("run"); IxianHandler.addWallet(ws);
        NetworkClientManager.init(new NetworkClientManagerStatic(3)); StreamClientManager.init(3, true);
        FriendList.init(dir, true); FriendList.contactsLoaded = true;
        IxianHandler.localStorage = new LocalStorage(dir, new SpixiLocalStorageCallbacks()); IxianHandler.status = NodeStatus.ready;
        IxianHandler.localStorage.start(); IxianHandler.localStorage.stop();   // the late writer runs only where a case calls flush()
        typeof(LocalStorage).GetField("running", BindingFlags.NonPublic | BindingFlags.Instance).SetValue(IxianHandler.localStorage, true);
        Microsoft.Maui.Controls.Application.Current = new Spixi.App();
        try
        {
#if CASES
            cases(); if (bad >= 0) return bad == 0 ? 0 : 1;
#endif
            { var f = chat(); new SingleChatPage(f); comes(f, 1, "one");
              check("1 count: the page is on the main chat, a message comes in channel 1", unread(f) == 1, "unread " + unread(f));
              check("1 notice: the same message", Spixi.SPushService.shown.Count == 1, notices);
              check("1 sound: it does not sound as a message that the user sees", SSounds.received == 0, SSounds.received + " sound(s) of an open chat"); }
            { var f = chat(); new SingleChatPage(f); Spixi.App.isInForeground = false; comes(f, 1, "one");
              check("1 away: the same with the app in the background", unread(f) == 1 && Spixi.SPushService.shown.Count == 1, "unread " + unread(f) + ", " + notices); }
            { var f = chat(); comes(f, 1, "one"); comes(f, 2, "two"); var p = new SingleChatPage(f); int left = unread(f);
              check("1 opening one thread leaves the count of the others", left == 2 - (p.selectedChannel == 0 ? 0 : 1), "shown " + p.selectedChannel + ", unread " + left);
              bool one = p.go(1) && p.drawn.Contains("one"), two = p.go(2) && p.drawn.Contains("two");
              check("1 reach: both messages can be reached, then nothing is unread", one && two && unread(f) == 0, "one " + one + ", two " + two + ", unread " + unread(f)); }
            { var f = chat(); comes(f, 1, "one"); var p = new SingleChatPage(f); p.go(1); Spixi.SPushService.shown.Clear(); comes(f, 0, "7.0", FriendMessageType.requestFunds);
              check("2 main: a payment request comes while a thread is on the page", unread(f) == 1 && Spixi.SPushService.shown.Count == 1 && p.go(0) && p.drawn.Contains("7.0"), "unread " + unread(f) + ", " + notices); }
            { var f = chat(); comes(f, 1, "one"); int n = new SingleChatPage(f).selectedChannel; check("3 opens: the agent wrote last, in channel 1; the user had the main chat open", n == 0, "opens on " + n); }
            { var f = chat(); comes(f, 1, "one"); var p = new SingleChatPage(f); p.go(1); p.close(); comes(f, 2, "two"); restart(f); int n = new SingleChatPage(f).selectedChannel;
              check("3 opens: after a restart on the thread that was open last", n == 1, "opens on " + n); }
            { var f = chat(); comes(f, 1, "one"); comes(f, 2, "two"); restart(f); comes(f, 0, "three"); var p = new SingleChatPage(f); int left = unread(f);
              check("4 restart: the counts of the threads are kept", left == 2 && f.channels == null, "opens on " + p.selectedChannel + ", unread " + left); }
            { var f = chat(); comes(f, 0, "a"); comes(f, 1, "b"); comes(f, 1, "c"); save(f); f.freeMemory(); CoreMessageWriter.arrivals.clear();
#if THREADS
              SThreads.forget(null);
#endif
               comes(f, 1, "d"); var p = new SingleChatPage(f); int left = unread(f);
              check("4 first list: three messages waited, and the first one after the update comes in channel 1", p.selectedChannel == 0 && left == 3, "opens on " + p.selectedChannel + ", unread " + left); }
            { var f = chat(); foreach (int n in new[] { -1, int.MinValue, int.MaxValue, 5 }) comes(f, n, "x"); var p = new SingleChatPage(f); int at = p.selectedChannel, left = unread(f);
              check("5 any number is counted", at == 0 && left == 4, "opens on " + at + ", unread " + left); }
            { var f = chat(); var one = comes(f, 1, "one"); f.deleteMessage(one.id, 1); UIHelpers.deleteMessage(f, 1, one.id);   // Core's handleMsgDelete, then the app
              check("6 delete: the contact deletes its last message in channel 1", lastOf(f) == "zero in 0", "the last message is " + lastOf(f)); }
            { var f = chat(); var one = comes(f, 1, "u:pic.jpg:9", FriendMessageType.fileHeader); f.deleteMessage(one.id, 1); UIHelpers.deleteMessage(f, 1, one.id);
              check("6 delete: the same with a photo", lastOf(f) == "zero in 0", "the last message is " + lastOf(f)); }
            { var f = chat(); var m = writes(f, 1, "mine"); core("onMessageSent", f, m); check("7 sent: the push server has my message of channel 1", f.getMessage(1, m.id).sent, "sent " + f.getMessage(1, m.id).sent);
              var n = writes(f, 1, "mine too"); core("onMessageExpired", f, n); check("7 failed: my message of channel 1 ran out of time", f.getMessage(1, n.id).errorSending, "failed " + f.getMessage(1, n.id).errorSending); }
            { var f = chat(); string path = Path.Combine(dir, "sent.bin"); File.WriteAllText(path, "x"); var m = put(f, 3, "u:sent.bin:1", FriendMessageType.fileHeader, true); m.transferId = "u"; m.filePath = path; TransferManager.made = null; restart(f); f.getMessages(3);
              check("9 file: an unfinished file of channel 3 after a restart", TransferManager.made?.channel == 3, "its transfer names " + TransferManager.made?.channel); }
            /* the last message of the chat; Core gives a new message the time of its arrival, so the times of the sender and of the rows are set */
            { var f = chat(); f.getMessages(0)[0].timestamp = f.getMessages(0)[0].receivedTimestamp = now() - 90000; var m = sent(f, "mine", now() - 1000, true); m.receivedTimestamp = now() - 1000; f.metaData.setLastMessage(m, 0); sent(f, "late", now() - 80000, false);
              check("last: a message that was written yesterday comes after mine", lastOf(f) == "mine in 0" && unread(f) == 1, lastOf(f) + ", unread " + unread(f));
              sent(f, "ahead", now() + 900000, false); bool taken = lastOf(f) == "ahead in 0"; f.metaData.lastMessage.receivedTimestamp = f.getMessages(0)[^1].receivedTimestamp = now() - 1; sent(f, "mine too", now(), true);
              check("last: a clock that is ahead does not hold the row", taken && lastOf(f) == "mine too in 0", lastOf(f));
              f.metaData.setLastMessage(f.getMessages(0)[0], 0); f.saveMetaData(); opens(f); check("last: a saved one that is wrong is mended at the open", lastOf(f) == "mine too in 0", lastOf(f)); }
            { var f = chat(); f.getMessages(0)[0].timestamp = f.getMessages(0)[0].receivedTimestamp = now() - 90000; var m = sent(f, "mine", now() - 5000, true); m.receivedTimestamp = now() - 5000; sent(f, "late", now() - 80000, false); var n = sent(f, "newest", now(), true); f.deleteMessage(n.id, 0); UIHelpers.deleteMessage(f, 0, n.id);
              check("last: a late one does not get the row after a delete", lastOf(f) == "mine in 0", lastOf(f)); }
            /* the controls: the main chat alone, before and after the batch */
            { var f = chat(); var p = new SingleChatPage(f); comes(f, 0, "seen"); check("control: a message in the chat on the page", unread(f) == 0 && notices[0] == '0' && SSounds.received == 1 && p.drawn.Contains("seen"), "unread " + unread(f) + ", " + notices); p.close();
              var m = comes(f, 0, "waits"); check("control: the chat is closed", unread(f) == 1 && notices[0] == '1', "unread " + unread(f) + ", " + notices);
              f.deleteMessage(m.id, 0); UIHelpers.deleteMessage(f, 0, m.id); check("control: a delete", lastOf(f) == "seen in 0", lastOf(f));
              var s = writes(f, 0, "mine"); core("onMessageSent", f, s); var e = writes(f, 0, "mine too"); core("onMessageExpired", f, e); check("control: sent and failed", f.getMessage(0, s.id).sent && f.getMessage(0, e.id).errorSending, "found");
              check("control: no file of a list", Directory.GetFiles(Path.Combine(dir, "Chats"), "*threads.json", SearchOption.AllDirectories).All(x => !x.Contains(f.walletAddress.ToString())), "none"); }
            /* read = the user can look at it: in front, no lock, nothing over the chat */
            { var app = (Spixi.App)Microsoft.Maui.Controls.Application.Current; Action no = () => { };
              const string waits = "0 read, 0 receipts, unread 2, 1 notice, 0 sound > ";
              reads("open: the chat is on the screen", no, no, 2, 0, "2 read, 2 receipts, unread 0, 0 notice, 1 sound > 2 read, 2 receipts, unread 0");
              reads("return: they came while the app was away", () => Spixi.App.isInForeground = false, () => Spixi.App.isInForeground = true, 2, 0, waits + "2 read, 2 receipts, unread 0");
              reads("return: 120 of them", () => Spixi.App.isInForeground = false, () => Spixi.App.isInForeground = true, 120, 0, "0 read, 0 receipts, unread 120, 1 notice, 0 sound > 120 read, 120 receipts, unread 0");
              reads("lock: they came under the app lock", () => app.isAppLockActive = true, () => app.isAppLockActive = false, 2, 0, waits + "2 read, 2 receipts, unread 0");
              reads("return: they came while the lock was not decided", () => Spixi.App.returning = true, () => Spixi.App.returning = false, 2, 0, waits + "2 read, 2 receipts, unread 0");
              reads("page: another page lay over the chat", () => SpixiContentPage.over = true, () => SpixiContentPage.over = false, 2, 0, waits + "2 read, 2 receipts, unread 0");
              reads("thread: another thread is on the page", () => app.isAppLockActive = true, () => app.isAppLockActive = false, 2, 1, waits + "0 read, 0 receipts, unread 2"); }
        }
        finally { Logging.stop(); }
        Console.WriteLine("THREADRUN " + (bad == 0 ? "all as it must be" : bad + " WRONG"));
        Console.Out.Flush();
        try { Directory.Delete(dir, true); } catch (Exception) { }
        Environment.Exit(bad == 0 ? 0 : 1);
        return 0;
    }
}
