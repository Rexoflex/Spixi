/* Which message is the last one of a chat: the one that the chats row shows. Core takes each message that it stores as the last one; one that
 * was written long ago and arrives now then puts an old text and an old day into the row. PURE: scripts/csh runs it (LastMessageTests.cs);
 * SLastMessage.cs asks it at a new message, a reaction, a delete and the open of a chat. */
using System;
using System.Collections.Generic;

namespace SPIXI;

public static class LastMessageRule
{
    /** Two clocks differ by some seconds, and an answer must not count as older than its question for that. */
    public const long Slack = 120;

    /** When a message was written: the time of its sender, but never after its arrival here, so a clock that is ahead holds the row no longer
     *  than its message does. `received` 0 = not known. */
    public static long written(long sent, long received) => received > 0 && received < sent ? received : sent;

    /** Does a message that was just stored need the whole question? Not when it was written at the time of the last one, or later. */
    public static bool asks(long lastWritten, long newWritten) => newWritten < lastWritten;

    /** The place of the last message, -1 = none: the one that was stored last of those that were written at most Slack before the newest one.
     *  `rows` in the order in which they were stored, as far as the times of arrival do not say it. */
    public static int pick(IReadOnlyList<(long written, long received)> rows)
    {
        long newest = long.MinValue;
        foreach ((long written, long _) in rows) newest = Math.Max(newest, written);
        int best = -1;
        for (int i = 0; i < rows.Count; i++)
            if (rows[i].written >= newest - Slack && (best < 0 || rows[i].received >= rows[best].received)) best = i;
        return best;
    }
}
