/* The agent chat — the app half of AgentChatRules: reads the contact, the two stored values (SChatPrefs.Agent.cs), the presence
 * and the connection; the push and the verb of the chat page and the chat info page; the agent word of the chats rows. With the
 * switch OFF nothing is sent or stored here and the stored values are not read. */
using IXICore;
using IXICore.Meta;
using IXICore.Network;
using IXICore.Streaming;
using SPIXI.Meta;
using System;
using System.Collections.Generic;
using System.Linq;

namespace SPIXI;

public static class SAgentChat
{
    private static readonly ConnectedSpan span = new ConnectedSpan();
    private static readonly Dictionary<string, string> rows = new Dictionary<string, string>(StringComparer.Ordinal);   // address → the word of its row; agent chats only
    private static long rowsAt;

    private static bool canBe(Friend f) => AgentChatRules.canBe((int)f.type, f.bot, f.approved, (int)f.state);
    private static bool eligible(Friend f) => AgentLookFlags.On && canBe(f);
    internal static bool shown(Friend f) => eligible(f) && SChatPrefs.isAgentChat(f.walletAddress.ToString());

    // the test of the connectivity warning bar
    private static long connectedSec() => span.look(Environment.TickCount64, DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
        () => NetworkClientManager.getConnectedClients(true).Count() > 0);

    // a throw = Core changed the list under the read: no claim this time
    internal static bool claims(Friend f) { try { return SpixiProtocols.supports(f.supportedProtocols, SpixiProtocols.AgentId); } catch (Exception) { return false; } }

    /** An agent chat whose contact says that it knows threads: only then the app sends in a number other than 0. */
    public static bool knowsThreads(Friend f)
    {
        try { return AgentThreadFlags.On && shown(f) && SpixiProtocols.supports(f.supportedProtocols, SpixiProtocols.ThreadsId); } catch (Exception) { return false; }
    }

    private static string state(Friend f) => AgentChatRules.state(eligible(f), shown(f),
        eligible(f) && SChatPrefs.isAgentAsked(f.walletAddress.ToString()), () => claims(f));

    private static bool offline(Friend f) => AgentChatRules.knownOffline(connectedSec(), PresenceDisplay.presenceHidden(f),
        PresenceDisplay.shownOnline(f), PresenceDisplay.lastSightingNetwork(f), Clock.getNetworkTimestamp());

    // chatArgs for the chat page, (row) for the chat info page
    private static string[] args(SpixiContentPage page, Friend f) =>
        page is SingleChatPage ? AgentChatRules.chatArgs(state(f), shown(f) && offline(f), AgentFormatFlags.On, AgentFieldFlags.On) : [AgentChatRules.infoRow(eligible(f), shown(f), () => claims(f))];

    /** setAgentChat to a page, on a change only; `sent` = the page's latch. The tick (a pool thread) and the verb (the UI thread)
     *  both come here: read and send are one step, so an older state never goes out after a newer one. */
    public static void push(SpixiContentPage page, Friend f, ref string sent)
    {
        lock (page) { string[] now = args(page, f); if (AgentChatRules.changed(ref sent, string.Join(",", now))) Utils.sendUiCommand(page, "setAgentChat", now); }
    }

    /** The verb of a page, for the page's own contact `f`. False = another verb. */
    public static bool onVerb(string url, SpixiContentPage page, Friend f, ref string sent)
    {
        if (!url.StartsWith(AgentChatRules.VerbPrefix, StringComparison.Ordinal)) return false;
        bool? answer = AgentChatRules.answer(url);
        string refused = AgentChatRules.refusal(AgentLookFlags.On, canBe(f), answer, () => claims(f));
        // the page showed "on" at the tap: with no claim it gets the state again
        if (refused.Length > 0) { Logging.warn("ixian:agentchat refused: " + refused); if (refused == AgentChatRules.NoClaim) lock (page) { sent = "?"; push(page, f, ref sent); } return true; }
        bool was = shown(f);
        SChatPrefs.setAgentAnswer(f.walletAddress.ToString(), answer == true);
        SAgentWork.chosen(f, was, answer == true);
        push(page, f, ref sent);
        UIHelpers.pushChatRowLive(f);
        return true;
    }

    private static string rowWord(Friend f) => AgentChatRules.rowWord(shown(f), () => offline(f));

    /** Before a row is pushed: keep the word it goes out with. */
    public static void noteRow(Friend f, string address) { string word = rowWord(f); lock (rows) { if (word.Length > 0) rows[address] = word; else rows.Remove(address); } }

    private static string noted(string address) { lock (rows) { return rows.GetValueOrDefault(address, ""); } }

    /** Utils.sendUiCommand for one addChat row of 14 arguments: an agent chat's word goes after them as the 15th, the mark of a chat with
     *  threads (SThreads.rowMark) as the 16th. */
    public static void sendUiCommand(HomePage page, string command, params string[] row) =>
        Utils.sendUiCommand(page, command, AgentChatRules.rowTail(noted(row[0]), SThreads.rowMark(row[0])) is { Length: > 0 } tail ? row.Concat(tail).ToArray() : row);

    /** The same for the row just added to a full flush, which has 13 arguments. */
    internal static void extendRow(ChatsBatch batch, string address) { if (AgentChatRules.rowTail(noted(address), SThreads.rowMark(address)) is { Length: > 0 } tail) batch.extendLast(["", .. tail]); }

    /** The home tick: looks at the connection, and pushes a row again when time alone changed its word (once: the push notes it). */
    public static void tickRows()
    {
        if (!AgentLookFlags.On || Environment.TickCount64 - rowsAt < ConnectedSpan.LookEveryMs) return;
        rowsAt = Environment.TickCount64;
        connectedSec();
        KeyValuePair<string, string>[] pushed;
        lock (rows) { pushed = rows.ToArray(); }
        foreach (KeyValuePair<string, string> row in pushed)
        {
            Friend? f;
            lock (FriendList.friends) { f = FriendList.getFriend(new Address(row.Key)); }
            if (f != null && rowWord(f) == row.Value) continue;
            lock (rows) { rows.Remove(row.Key); }
            if (f != null) UIHelpers.pushChatRowLive(f);
        }
    }
}
