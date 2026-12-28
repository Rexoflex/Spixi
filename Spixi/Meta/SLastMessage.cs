/* The last message of a chat (metaData.lastMessage: the text, the day and the place of its row in the chats list) — the app half of
 * LastMessageRule, over all threads of a 1:1 chat and over the one list of a private group. A bot room keeps Core's way: its history comes in
 * parts from its server. Core writes this field at each new message, at a reaction (a message that stands in no list), at a delete, and with
 * the marks of the same message; the calls here stand behind each of the first three, and at the open of a chat, which mends a saved one.
 * Any thread may call; not under the lock of a list of messages. No log line but a fixed word and an exception type. */
using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using System;
using System.Collections.Generic;
using System.Linq;

namespace SPIXI.Meta;

public static class SLastMessage
{
    private static bool on(Friend? f) => EveryThreadFlags.On && f != null && !f.bot && (f.type == FriendType.Normal || f.type == FriendType.Group);
    private static long written(FriendMessage m) => LastMessageRule.written(m.timestamp, m.receivedTimestamp, Clock.getTimestamp());

    /** The last message before Core stores another one. */
    public static (FriendMessage? message, int channel) before(Address address)
    {
        Friend? f = FriendList.getFriend(address);
        return on(f) ? (f!.metaData.lastMessage, f.metaData.lastMessageChannel) : (null, 0);
    }

    /** Core stored `m` as the last message. One that was written before `former` may not be it: then the question is asked anew. */
    public static void stored(Friend? f, FriendMessage m, (FriendMessage? message, int channel) former)
    {
        if (on(f) && former.message != null && LastMessageRule.asks(written(former.message), written(m))) settle(f!, former, null);
    }

    /** The saved last message against the messages that are here. True = it is another one now: its row wants a push. */
    public static bool settle(Friend? f) => on(f) && settle(f!, (f!.metaData.lastMessage, f.metaData.lastMessageChannel), null);

    /** After every delete of a message of this contact, by either side. True = the last message of the chat is another one now. */
    public static bool afterDelete(Friend f, byte[] deleted) =>
        on(f) ? settle(f, (f.metaData.lastMessage, f.metaData.lastMessageChannel), deleted) : CoreMessageWriter.clearDeletedLast(f, deleted);

    private static bool settle(Friend f, (FriendMessage? message, int channel) kept, byte[]? deleted)
    {
        try
        {
            FriendMessage? now = f.metaData.lastMessage;
            int nowChannel = f.metaData.lastMessageChannel;
            List<(FriendMessage m, int channel, long at)> rows = new List<(FriendMessage, int, long)>();
            long newest = 0;
            void look(int channel, List<FriendMessage> list)
            {
                long at = 0;   // a message with no time that says anything has the one of the message before it
                foreach (FriendMessage m in list)
                {
                    long time = written(m);
                    if (time != LastMessageRule.Unknown) at = time;
                    if (!ChatHeal.isLive(m.type, m.message) || (deleted != null && same(m.id, deleted))) continue;
                    rows.Add((m, channel, at));
                    newest = Math.Max(newest, at);
                }
            }
            List<FriendMessage> own = SThreads.snapshot(f, kept.channel);
            /* a reaction, or a message that the history lost: it stands in no list, so its copy goes in at the end, before a message that was stored after it */
            if (kept.message != null && !own.Exists(m => same(m.id, kept.message.id))) own.Insert(own.Count > 0 && same(own[^1].id, now?.id) ? own.Count - 1 : own.Count, kept.message);
            look(kept.channel, own);
            /* the main chat, then the threads with the newest arrival first: one that is quiet for longer than Slack cannot hold the last one */
            foreach ((int n, long at) in SThreads.arrivals(f))
                if (n != kept.channel && at >= newest - LastMessageRule.Slack) look(n, SThreads.snapshot(f, n));
            int i = LastMessageRule.pick(rows.Select(r => (r.at, r.m.receivedTimestamp)).ToList(), rows.FindIndex(r => r.channel == nowChannel && same(r.m.id, now?.id)));
            if (i < 0) return deleted != null && CoreMessageWriter.clearDeletedLast(f, deleted);   // no message is left: the row stays as Core leaves it
            (FriendMessage last, int lastChannel, _) = rows[i];
            if (now != null && nowChannel == lastChannel && same(last.id, now.id)) return false;
            if (!ReferenceEquals(now, f.metaData.lastMessage)) return false;   // another message came in between: its own call decides
            f.metaData.setLastMessage(last, lastChannel);
            f.saveMetaData();
            return true;
        }
        catch (Exception e) { Logging.warn("last message: not chosen (" + e.GetType().Name + ")"); return false; }
    }

    private static bool same(byte[]? a, byte[]? b) => a != null && b != null && a.AsSpan().SequenceEqual(b);
}
