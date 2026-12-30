/* The heal of the last message: the chats-list excerpt can show a message that the open chat does not.
 *
 * Why: Core adds an arrival to the in-memory list and saves its COPY at once as `metaData.lastMessage`, but the list
 * reaches the disk only through a delayed write request, and LocalStorage can drop that request while the same
 * chat is being written. So the saved excerpt can hold a message that the next disk read does not.
 *
 * The heal (SingleChatPage.loadMessages, after the re-read): when the saved last message is an INCOMING message (not in a bot room) of
 * the read channel that is not a reaction, its id is NOT in the loaded list, and it is not older than the newest
 * loaded row, the saved copy is inserted in receivedTimestamp order and the channel is written. Never a duplicate
 * id; never older than the end of the window (an older row is history outside the window, not a loss); never a
 * reaction (Core saves a SYNTHETIC reaction "last message" whose id is that of the reacted message).
 * A DELETED message is never healed back: Core's delete blanks the text and `eligible` refuses an empty excerpt;
 * where the delete did not find the row, the delete site replaces the excerpt (CoreMessageWriter.clearDeletedLast).
 * PURE: generic over the message type; the harness runs it (scripts/csh/S7bRulesTests.cs). */
using System;
using System.Collections.Generic;
using IXICore.Streaming;

namespace SPIXI
{
    public static class ChatHeal
    {
        /** The heal predicate on the saved last message's own fields — incoming (not localSender), not a
         *  synthetic reaction excerpt, not Core's delete tombstone (empty text), not a bot room (no ArrivalGuard there), the
         *  read channel. An EMPTY call row (a missed call) is refused too: it is indistinguishable from a deleted one. */
        public static bool eligible(bool localSender, bool isReaction, string? text, bool bot, int lastChannel, int readChannel)
        {
            return !localSender && !isReaction && !string.IsNullOrEmpty(text) && !bot && lastChannel == readChannel;
        }

        /** The insert position for `last` in `list` (ordered by `orderOf`), or -1 = no heal. `list` is read under the caller's
         *  lock. `isEligible` = eligible(...) for `last`. */
        public static int healAt<T>(IList<T>? list, T? last, bool isEligible, Func<T, byte[]?> idOf, Func<T, long> orderOf) where T : class
        {
            if (list == null || last == null || !isEligible)
            {
                return -1;
            }
            byte[]? id = idOf(last);
            if (id == null || id.Length == 0)
            {
                return -1;
            }
            if (indexOfId(list, id, idOf) >= 0)
            {
                return -1;   // already loaded — never a duplicate
            }
            long order = orderOf(last);
            if (list.Count > 0 && order < orderOf(list[list.Count - 1]))
            {
                return -1;   // older than the newest loaded row: not the lost tail
            }
            int at = list.Count;
            while (at > 0 && orderOf(list[at - 1]) > order)
            {
                at--;
            }
            return at;
        }

        /** After a delete of `deletedId`, the saved last message still IS that message with its text (Core's delete did not
         *  find the row): the caller must replace it. A tombstone ("": Core already blanked it) or another id → false. */
        public static bool deleteLeftLast(byte[]? lastId, string? lastText, byte[]? deletedId)
        {
            return lastId != null && deletedId != null && !string.IsNullOrEmpty(lastText) && sameId(lastId, deletedId);
        }

        /* Core's delete blanks the row (`message = ""`) and then takes as last message a row whose type is not standard or
         * whose text is not empty. A fileHeader row passes that test with EMPTY text, so the blanked row of a deleted photo
         * or file can become the excerpt. The live test, used everywhere Spixi recomputes: an empty text on a standard OR
         * a fileHeader row = deleted. */
        public static bool isLive(FriendMessageType type, string? text)
        {
            return !(string.IsNullOrEmpty(text) && (type == FriendMessageType.standard || type == FriendMessageType.fileHeader));
        }

        /** The deleteLeftLast twin that also sees Core's FILE tombstone: the saved last message IS the deleted id AND
         *  (its text is still there, OR it is a fileHeader: Core's own recompute can pick the blanked file row): the
         *  caller replaces it. */
        public static bool deleteLeftLast(byte[]? lastId, bool lastIsFileHeader, string? lastText, byte[]? deletedId)
        {
            return lastId != null && deletedId != null && (!string.IsNullOrEmpty(lastText) || lastIsFileHeader) && sameId(lastId, deletedId);
        }

        /** The newest row (from the end) that `isLive` accepts and whose id is not `skipId`, or -1 (then the excerpt is cleared). */
        public static int newestLive<T>(IList<T>? list, Func<T, bool> isLive, Func<T, byte[]?> idOf, byte[]? skipId) where T : class
        {
            if (list == null)
            {
                return -1;
            }
            for (int i = list.Count - 1; i >= 0; i--)
            {
                T m = list[i];
                byte[]? id = idOf(m);
                if (skipId != null && id != null && sameId(id, skipId))
                {
                    continue;
                }
                if (isLive(m))
                {
                    return i;
                }
            }
            return -1;
        }

        private static bool sameId(byte[] a, byte[] b)
        {
            if (a.Length != b.Length)
            {
                return false;
            }
            for (int k = 0; k < a.Length; k++)
            {
                if (a[k] != b[k])
                {
                    return false;
                }
            }
            return true;
        }

        /** The position of the row with this id, or -1. */
        public static int indexOfId<T>(IList<T>? list, byte[]? id, Func<T, byte[]?> idOf) where T : class
        {
            if (list == null || id == null)
            {
                return -1;
            }
            for (int i = 0; i < list.Count; i++)
            {
                byte[]? x = idOf(list[i]);
                if (x != null && x.Length == id.Length)
                {
                    bool same = true;
                    for (int k = 0; k < x.Length; k++)
                    {
                        if (x[k] != id[k])
                        {
                            same = false;
                            break;
                        }
                    }
                    if (same)
                    {
                        return i;
                    }
                }
            }
            return -1;
        }
    }
}
