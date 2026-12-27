/* revfix13 — the cases of ../pay-run.mjs. Keys in a scratch folder; no network. Each case has a contact of its own with 300 old rows and one open request of 7 IXI. */
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using IXICore;
using IXICore.Activity;
using IXICore.Meta;
using IXICore.Network;
using IXICore.RegNames;
using IXICore.Storage;
using IXICore.Streaming;
using IXICore.Streaming.Models;
using IXICore.Utils;
using SPIXI;
using SPIXI.Meta;

namespace Microsoft.Maui.Controls { static class Device { public const string WinUI = "WinUI"; public static string RuntimePlatform = WinUI; } }
namespace Microsoft.Maui.Storage { sealed class Preferences { public static readonly Preferences Default = new(); public bool Get(string k, bool d) => d; } }
namespace Plugin.Fingerprint.Abstractions
{
    sealed class AuthenticationRequestConfiguration { public bool AllowAlternativeAuthentication, ConfirmationRequired; public AuthenticationRequestConfiguration(string a, string b) { } }
    sealed class AuthResult { public bool Authenticated = true; }
}
namespace Plugin.Fingerprint
{
    using Abstractions;
    sealed class CrossFingerprint { public static readonly CrossFingerprint Current = new(); public Task<bool> IsAvailableAsync(bool a) => Task.FromResult(false); public Task<AuthResult> AuthenticateAsync(AuthenticationRequestConfiguration c) => Task.FromResult(new AuthResult()); }
}
namespace SPIXI.Lang { static class SpixiLocalization { public static Dictionary<string, string> texts; public static string _SL(string key) => texts.TryGetValue(key, out var v) ? v : null; } }

namespace SPIXI
{
    static class UIHelpers { public static bool shouldRefreshTransactions; }
    static class P1Perf { public static void line(string s) { } }
    static class Utils
    {
        public static void sendUiCommand(SpixiContentPage page, string command, params string[] args) => page.pushes.Add(command + "|" + string.Join("|", args));
        public static string amountToLocalizedDisplayString(IxiNumber n) => n.ToString();
    }
    public class SpixiContentPage
    {
        public readonly List<string> pushes = new();
        public TaskCompletionSource<bool> dialog;
        public Task<bool> displaySpixiAlert(string title, string body, string ok, string cancel = null) { dialog = new(); return dialog.Task; }
    }
    public class SingleChatPage : SpixiContentPage
    {
        public string card = "open";   // what the card says on this page
        public void updateRequestFundsStatus(byte[] id, byte[] txid, string status) => card = status;
    }
}

namespace SPIXI.Meta
{
    partial class Node : IxianNode
    {
        public static ActivityStorage activityStorage;
        public static FriendMessage addMessageWithType(byte[] id, FriendMessageType type, Address address, int channel, string message, bool local = false)
        {
            var r = FriendList.addMessageWithType(type, address, channel, new ChatStreamMessage(id, message, 0, false), local);
            if (r.message != null) CoreMessageWriter.arrivals.note(address.ToString(), channel, r.message, CoreMessageWriter.nowMs(), r.updated);
            return r.message;
        }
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

sealed class NoCallbacks : LocalStorageCallbacks { public void processMessage(Friend friend, int channel, FriendMessage m) { } }

static class Bench
{
    public static bool breakAfterQueue; public static int answers; public static Action duringSend;
    public static void transactionSend(Transaction tx, List<ExtendedAddress> to, byte[] id) { var d = duringSend; duringSend = null; d?.Invoke(); if (breakAfterQueue) throw new InvalidOperationException("injected"); }
    public static Task sendMessage(Friend f, StreamMessage m) { answers++; return Task.CompletedTask; }

    static int bad, seed = 1;
    static string dir;
    const string Again = "The payment could not be sent. Please try again.", Look = "No response from the app. Check your wallet activity before you try again.";

    sealed class Chat
    {
        public Friend friend; public byte[] request; public SingleChatPage page = new(); public string hex => Crypto.hashToString(request);
        public FriendMessage row() => friend.getMessages(0).Find(x => x.id != null && x.id.SequenceEqual(request));
        public string mark() => word(row());
        public static string word(FriendMessage m) => m == null ? "none" : m.message.StartsWith("::") ? "declined" : m.message.StartsWith(":") ? "paid" : "open";
        /* the row in the files, read past Core's list */
        public string file() => word(IxianHandler.localStorage.readLastMessages(friend, 0, 0, 100000).Find(x => x.id != null && x.id.SequenceEqual(request)));
        /* the order of SingleChatPage.loadMessages; the two steps between can hold what another thread does there */
        public void load(int window, Action beforeRead = null, Action afterRead = null)
        {
            string a = friend.walletAddress.ToString();
            CoreMessageWriter.arrivals.beforeReread(a, 0, CoreMessageWriter.instance);
            beforeRead?.Invoke();
            var list = friend.getMessages(0, window);
            afterRead?.Invoke();
            CoreMessageWriter.arrivals.trimSameSecondHead(list, list.Count >= window, 1);
            CoreMessageWriter.arrivals.afterReread(a, 0, list, CoreMessageWriter.nowMs(), CoreMessageWriter.instance);
        }
        public void tapPay() => SPayments.handlePayRequest(page, friend, row(), hex);          // SingleChatPage.onPayRequest
        public void tapDecline() => SPayments.declineRequest(page, friend, row(), hex);        // SingleChatPage.onDeclineRequest
        public void confirm(bool yes = true) { var d = page.dialog; page.dialog = null; d?.SetResult(yes); }
        public int payments() { lock (PendingTransactions.pendingTransactions) return PendingTransactions.pendingTransactions.Values.Count(p => p.transaction.toList.ContainsKey(friend.walletAddress)); }
        public string said(string command) => page.pushes.LastOrDefault(x => x.StartsWith(command + "|")) ?? "nothing";
        /* a last tap on Pay, with a yes when the dialog comes: a second payment? */
        public int tapAgain() { tapPay(); confirm(); return payments(); }
    }

    static Chat chat()
    {
        var c = new Chat { request = Enumerable.Range(0, 16).Select(i => (byte)(seed * 7 + i)).ToArray() };
        var key = new byte[33]; new Random(seed++).NextBytes(key); key[0] = 0;
        c.friend = FriendList.addFriend(FriendType.Normal, FriendState.Approved, new Address(key), null, "test", null, null, 0);
        long t = 1700000000; var rows = c.friend.getMessages(0);
        for (int i = 0; i < 300; i++) rows.Add(row(i == 280 ? c.request : BitConverter.GetBytes(i), i == 280 ? "7.0" : "row " + i, i == 280 ? FriendMessageType.requestFunds : FriendMessageType.standard, t + i));
        IxianHandler.localStorage.requestWriteMessages(c.friend.walletAddress, 0); IxianHandler.localStorage.flush();
        c.load(51);
        return c;
    }
    static FriendMessage row(byte[] id, string text, FriendMessageType type, long t) => new(id, text, t, false, type) { receivedTimestamp = t };

    /* a new process holds no list and no ledger */
    static void restart(Chat c) { c.friend.freeMemory(); CoreMessageWriter.arrivals.clear(); }
    static void check(string name, bool good, string facts) { if (!good) bad++; Console.WriteLine((good ? "ok   " : "WRONG ") + name + ": " + facts); }

    /* the mark in Core's list, in the files at once (a crash), and after Core's own late write; then one more tap on Pay */
    static void marked(string name, string want, Action<Chat> steps)
    {
        var c = chat(); steps(c);
        string now = c.file(), list = c.mark();
        IxianHandler.localStorage.flush(); restart(c);   // Core's late write, then a restart
        c.load(51);
        string later = c.file(), after = c.mark(); int n = c.tapAgain(), must = want == "paid" ? 1 : 0;
        check(name, now == want && list == want && later == want && after == want && n == must, $"in the file at once {now}, in the list {list}, after a restart {after}; payments after one more tap on Pay: {n}");
    }

    static void breaks(string name, bool wantMark, int wantPayments, string wantText, Action set, Action unset, bool wallet = false)
    {
        var c = chat(); int before = answers;
        if (wallet) SPayments.handleSignSend(c.page, c.friend.walletAddress + ":7", c.friend.walletAddress); else c.tapPay();
        set(); c.confirm(); unset();
        string said = (wallet ? c.said("signSendResult") : c.said("payRequestResult")).Split('|').Last(); if (said == "") said = Again + " (the page's own text)";
        int n = c.payments(); string facts = $"payments that are out: {n}; the user reads \"{said}\"";
        if (wallet) { check(name, n == wantPayments && said == wantText, facts); return; }
        string card = c.page.card, list = c.mark(), file = c.file(); bool told = answers > before;
        restart(c); c.load(51); string after = c.mark();
        int again = c.tapAgain();   // out already: no second payment; not out: the request can still be paid
        bool good = again == 1 && n == wantPayments && said == wantText && (after == "paid") == wantMark && (file == "paid") == wantMark && (card != "open") == wantMark && told == wantMark;
        check(name, good, facts + $"; the card \"{card}\", in the list {list}, in the file {file}, after a restart {after}; the other side is told: {told}; payments after one more tap on Pay: {again}");
    }

    static void refused(string name, string want, string command, Action<Chat> steps)
    {
        var c = chat(); steps(c); string said = c.said(command);
        check(name, said.EndsWith(want) && c.payments() == 0 && c.mark() == "open", $"{said}; payments {c.payments()}; the request is {c.mark()}");
    }

    static int Main(string[] a)
    {
        dir = Path.Combine(Path.GetTempPath(), "payrun-data-" + Environment.ProcessId); Directory.CreateDirectory(dir);
        SPIXI.Lang.SpixiLocalization.texts = File.ReadAllLines(a[0]).Where(l => l.Contains(" = ") && !l.StartsWith("#")).GroupBy(l => l[..l.IndexOf(" = ")]).ToDictionary(g => g.Key, g => g.Last()[(g.Last().IndexOf(" = ") + 3)..]);
        Logging.setOptions(5, 10, false); Logging.start(dir, 14);
        var node = new Node(); IxianHandler.init("run", node, NetworkType.main);
        CryptoManager.initLib(); var ws = new WalletStorage(Path.Combine(dir, "w.wal")); ws.generateWallet("run"); IxianHandler.addWallet(ws);
        void money(long n) { IxianHandler.balances.Clear(); IxianHandler.balances.Add(ws.getPrimaryAddress(), new Balance(ws.getPrimaryAddress(), new IxiNumber(n))); }
        money(100000);
        void open() { Node.activityStorage = new ActivityStorage(Path.Combine(dir, "a"), 10 << 20, 0, RocksDBOptimizations.Mobiles, 0); Node.activityStorage.prepareStorage(false); }
        open();
        NetworkClientManager.init(new NetworkClientManagerStatic(3)); StreamClientManager.init(3, true);
        FriendList.init(dir, true); FriendList.contactsLoaded = true;
        IxianHandler.localStorage = new LocalStorage(dir, new NoCallbacks()); IxianHandler.status = NodeStatus.ready;
        IxianHandler.localStorage.start(); IxianHandler.localStorage.stop();   // the late writer runs only where a case calls flush()
        typeof(LocalStorage).GetField("running", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance).SetValue(IxianHandler.localStorage, true);
        try
        {
            marked("paid, no load", "paid", c => { c.tapPay(); c.confirm(); });
            marked("paid; the older rows came while the dialog was open", "paid", c => { c.tapPay(); c.load(102); c.confirm(); });
            marked("paid; the older rows come at once after it", "paid", c => { c.tapPay(); c.confirm(); c.load(102); });
            marked("paid; the chat was closed and opened while the dialog was open", "paid", c => { c.tapPay(); c.friend.freeMemory(); c.load(51); c.confirm(); });
            marked("paid between the two halves of a load, before the read", "paid", c => { c.tapPay(); c.load(102, beforeRead: () => c.confirm()); });
            marked("paid between the two halves of a load, after the read", "paid", c => { c.tapPay(); c.load(102, afterRead: () => c.confirm()); });
            marked("paid; a shorter load left the request out while the dialog was open", "paid", c => { c.tapPay(); c.load(10); c.confirm(); });
            marked("paid; a shorter load left the request out during the send", "paid", c => { c.tapPay(); duringSend = () => c.load(10); c.confirm(); });
            marked("declined, no load", "declined", c => c.tapDecline());
            marked("declined; the older rows come at once after it", "declined", c => { c.tapDecline(); c.load(102); });
            marked("declined; the chat is closed and opened at once", "declined", c => { c.tapDecline(); c.friend.freeMemory(); c.load(51); });
            marked("declined between the two halves of a load, before the read", "declined", c => c.load(102, beforeRead: () => c.tapDecline()));
            marked("declined between the two halves of a load, after the read", "declined", c => c.load(102, afterRead: () => c.tapDecline()));
            marked("declined on a second page while the dialog of the first is open, then yes", "declined", c => { c.tapPay(); c.load(51); var first = c.page; c.page = new(); c.tapDecline(); c.page = first; c.confirm(); });
            void throwing(bool on) => breakAfterQueue = on;
            breaks("wallet send, a throw after the queue step", true, 1, Look, () => throwing(true), () => throwing(false), wallet: true);
            breaks("paid request, a throw after the queue step", true, 1, Look, () => throwing(true), () => throwing(false));
            breaks("wallet send, Core refuses the chat line (its status is: stopping)", true, 1, Look, () => IxianHandler.status = NodeStatus.stopping, () => IxianHandler.status = NodeStatus.ready, wallet: true);
            breaks("paid request, Core refuses the chat line (its status is: stopping)", true, 1, Look, () => IxianHandler.status = NodeStatus.stopping, () => IxianHandler.status = NodeStatus.ready);
            breaks("wallet send, a throw before the queue step (the storage is closed)", false, 0, Look, () => Node.activityStorage.stopStorage(), open, wallet: true);
            breaks("paid request, a throw before the queue step (the storage is closed)", false, 0, Look, () => Node.activityStorage.stopStorage(), open);
            { var c = chat(); var other = chat(); other.page = c.page; SPayments.handleSignSend(c.page, c.friend.walletAddress + ":7", c.friend.walletAddress); c.confirm(); c.tapPay(); throwing(true); c.confirm(); throwing(false);
              var ids = PendingTransactions.pendingTransactions.Values.Where(p => p.transaction.toList.ContainsKey(c.friend.walletAddress)).Select(p => p.transaction.getTxIdString()).ToList(); var sent = c.friend.getMessages(0).Where(m => m.type == FriendMessageType.sentFunds).Select(m => m.message).ToList();
              check("an equal payment stands in the queue already: the request names its own", ids.Count == 2 && c.row().message == ":" + sent.Last() && sent[0] != sent[1], $"payments {ids.Count}; the request names the {(c.row().message == ":" + sent[0] ? "first" : c.row().message == ":" + sent.Last() ? "second" : "none")}"); }
            { var c = chat(); SPayments.handleSignSend(c.page, c.friend.walletAddress + ":7", c.friend.walletAddress); c.confirm(); c.tapPay(); Node.activityStorage.stopStorage(); c.confirm(); open();
              check("an equal payment stands in the queue, and a throw before the queue step: the request does not take it", c.payments() == 1 && c.mark() == "open", $"payments {c.payments()}; the request is {c.mark()}"); }
            { int lost = 0; for (int i = 0; i < 60; i++) { var c = chat(); using var stop = new System.Threading.CancellationTokenSource(); var other = Task.Run(() => { while (!stop.IsCancellationRequested) c.load(10); });
                System.Threading.Thread.Sleep(2); var r = c.row(); SPayments.declineRequest(c.page, c.friend, r ?? new FriendMessage(c.request, "7.0", 0, false, FriendMessageType.requestFunds), c.hex); stop.Cancel(); other.Wait(); if (c.file() != "declined") lost++; restart(c); }
              check("declined, while another thread loads 10 rows again and again (60 times)", lost == 0, $"answers that are not in the file: {lost}"); }
            { var c = chat(); c.tapPay(); c.row().message = ""; c.confirm(); int n = c.payments(); var d = chat(); d.row().message = ""; d.tapDecline();
              check("the asker deleted the request (before a yes, before a decline): gone", n == 0 && c.said("payRequestResult").EndsWith("|gone|") && d.said("payRequestResult").EndsWith("|gone|") && c.row().message == "" && d.row().message == "", $"payments {n}; {c.said("payRequestResult")}; {d.said("payRequestResult")}"); }
            refused("wallet send, no amount", "|fail|Please enter a valid amount.", "signSendResult", c => SPayments.handleSignSend(c.page, c.friend.walletAddress + ":0", c.friend.walletAddress));
            refused("wallet send, another address than the chat's", "|fail|" + SPIXI.Lang.SpixiLocalization._SL("global-invalid-address-text"), "signSendResult", c => SPayments.handleSignSend(c.page, ws.getPrimaryAddress() + ":7", c.friend.walletAddress));
            refused("wallet send, too much", "|fail|Insufficient Balance", "signSendResult", c => SPayments.handleSignSend(c.page, c.friend.walletAddress + ":900000", c.friend.walletAddress));
            refused("wallet send, no in the dialog", "|cancel|", "signSendResult", c => { SPayments.handleSignSend(c.page, c.friend.walletAddress + ":7", c.friend.walletAddress); c.confirm(false); });
            refused("paid request, no in the dialog", "|cancel|", "payRequestResult", c => { c.tapPay(); c.confirm(false); });
            refused("paid request, too much", "|fail|Insufficient Balance", "payRequestResult", c => { money(1); c.tapPay(); money(100000); });
            refused("a second dialog while one is open", "|fail|", "signSendResult", c => { c.tapPay(); SPayments.handleSignSend(c.page, c.friend.walletAddress + ":7", c.friend.walletAddress); var d = c.page.dialog; c.confirm(false); });
        }
        catch (Exception e) { bad++; Console.WriteLine("ERROR " + e); }
        Logging.flush();
        Console.WriteLine(bad == 0 ? "PAYRUN all as they must be" : "PAYRUN wrong: " + bad);
        if (a.Length < 2) try { Directory.Delete(dir, true); } catch (Exception) { }
        Environment.Exit(bad == 0 ? 0 : 1);
        return 0;
    }
}
