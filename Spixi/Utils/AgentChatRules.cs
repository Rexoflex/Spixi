/* The agent chat — the PURE half: who can be one, the state of the chat page and of the chat info row, the verb, when "offline"
 * is known, the word of the chats row. An agent chat changes the look only: the claim is the contact's own word (a protocol id in
 * its stored answer) and gives no right, no other message path and no trust. No MAUI, no Core type: the harness runs it
 * (scripts/csh/AgentChatTests.cs). SAgentChat.cs reads the contact, the store and the connection for it. */
using System;

namespace SPIXI;

public static class AgentChatRules
{
    public const string VerbPrefix = "ixian:agentchat:";
    /** The state argument of setAgentChat on the chat page: an agent chat, the question, neither. */
    public const string Chat = "1", Ask = "ask", None = "0";
    /** What a page counts as sent when its document is new, so that it is never the first push: neither and no label; no row. */
    public const string ChatUnsent = "0,0", InfoUnsent = "";
    /** "Offline" needs the own connection for this long: a contact's keepalive comes every 100 s, so after 150 s one was due. */
    public const long ConnectedMinSec = 150;
    /** "Offline" needs a last sighting older than this: the time after which a person's green dot goes away. */
    public const long SeenOlderThanSec = PresenceDisplay.OnlineWindowSec;

    /** An approved normal contact, not a bot, not a group. Core's FriendType and FriendState as ints. */
    public static bool canBe(int type, bool bot, bool approved, int state) =>
        type == AddAgainRules.TypeNormal && !bot && approved && state == AddAgainRules.StateApproved;

    /** `eligible` = the switch is ON and canBe. The stored answer wins; the question comes only while none is stored,
     *  so `claims` (the contact's list) is asked only then. */
    public static string state(bool eligible, bool shown, bool asked, Func<bool> claims) =>
        !eligible ? None : shown ? Chat : !asked && claims() ? Ask : None;

    /** setAgentChat on the chat page: (state, offline), and only for an agent chat two more: whether its answers are shown formatted
     *  (`format` = AgentFormatFlags.On) and whether it has its own message field (`field` = AgentFieldFlags.On). The list ends with
     *  the last of the two that is ON: the page reads a missing argument as OFF. */
    public static string[] chatArgs(string state, bool offline, bool format, bool field)
    {
        string[] all = [state, offline ? "1" : "0", format ? "1" : "0", "1"];
        return all[..(state != Chat ? 2 : field ? 4 : format ? 3 : 2)];
    }

    /** setAgentChat on the chat info page: the switch row with its position, or "" = no row. Only a contact that says it is an
     *  agent has the row, and an agent chat keeps it, also when the claim is gone, so that it can be switched off. */
    public static string infoRow(bool eligible, bool shown, Func<bool> claims) => !eligible ? "" : shown ? "1" : claims() ? "0" : "";

    /** True once per change of what a page was sent. */
    public static bool changed(ref string last, string now) { bool differs = last != now; last = now; return differs; }

    /** The whole verb, ordinal: on → true, off → false, any other text → null. */
    public static bool? answer(string? url) => url == VerbPrefix + "on" ? true : url == VerbPrefix + "off" ? false : null;

    /** The refusal of "on" for a contact that does not say it is an agent. */
    public const string NoClaim = "claim";
    /** Why the verb is refused, one fixed word; "" = accepted. "On" needs the contact's claim, "off" does not. */
    public static string refusal(bool on, bool can, bool? answer, Func<bool> claims) =>
        !on ? "switch" : answer == null ? "form" : !can ? "contact" : answer == true && !claims() ? NoClaim : "";

    /** Offline is KNOWN only when every condition holds; in every other case there is no label. Seconds; `seen` and `now` on the
     *  network clock, `seen` 0 = no sighting known. */
    public static bool knownOffline(long connectedSec, bool presenceHidden, bool shownOnline, long seen, long now) =>
        connectedSec >= ConnectedMinSec && !presenceHidden && !shownOnline && seen > 0 && now - seen > SeenOlderThanSec;

    /** The 15th argument of addChat; "" = not an agent chat, the argument is not sent (`offline` is then not asked). */
    public static string rowWord(bool agentChat, Func<bool> offline) => !agentChat ? "" : offline() ? "agent-offline" : "agent";

    /** What goes after the 14th argument of addChat: the word, then "1" for a chat with threads; nothing that is empty at the end. */
    public static string[] rowTail(string word, bool threads) => threads ? [word, "1"] : word.Length > 0 ? [word] : [];
}

/** For how long the app has had a connection without a break. Two clocks in ms: a monotonic one measures, and a gap on EITHER
 *  one between two looks restarts the count: nobody saw the connection in between, and the monotonic clock may stand still while
 *  the device sleeps. So a time that nobody watched never counts, and "offline" comes later, never too early. */
public sealed class ConnectedSpan
{
    public const long LookEveryMs = 1000, LookGapMs = 10000;
    private long since = -1, lastMono = long.MinValue / 2, lastWall = long.MinValue / 2;

    /** The seconds so far, 0 = not connected. `connected` is asked at most once per LookEveryMs. */
    public long look(long mono, long wall, Func<bool> connected)
    {
        lock (this)
        {
            long gap = Math.Max(Math.Abs(mono - lastMono), Math.Abs(wall - lastWall));
            if (gap >= LookEveryMs) (since, lastMono, lastWall) = (!connected() ? -1 : since < 0 || gap > LookGapMs ? mono : since, mono, wall);
            return since < 0 ? 0 : (lastMono - since) / 1000;
        }
    }
}
