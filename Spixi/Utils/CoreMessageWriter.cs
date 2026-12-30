/* The Core side of ArrivalGuard (Spixi/Utils/ArrivalGuard.cs): the ONE guard instance and the adapter to Core's
 * LocalStorage. Kept out of the pure file so that the harness can run the guard against a model of Core.
 * Both calls are Core's own public API (LocalStorage.requestWriteMessages, flush); no Core change. */
using System;
using System.Collections.Generic;
using IXICore;
using IXICore.Meta;
using IXICore.Streaming;

namespace SPIXI
{
    public sealed class CoreMessageWriter : IMessageWriter
    {
        public static readonly CoreMessageWriter instance = new CoreMessageWriter();

        /** Every message Spixi adds goes through Node.addMessageWithType → note() here. */
        public static readonly ArrivalGuard<FriendMessage> arrivals =
            new ArrivalGuard<FriendMessage>(m => m.id, m => m.receivedTimestamp);

        /** The app goes to the BACKGROUND (Android OnPause, App.OnSleep) — every dirty channel (an arrival
         *  or a change ArrivalGuard knows is not on disk yet) is drained + requested + flushed (afterPushBatch → writeNow)
         *  BEFORE the caller's plain flush, which writes only requests that still exist. Never throws. */
        public static void writeArrivalsNow()
        {
            try
            {
                arrivals.afterPushBatch(instance);
            }
            catch (Exception e)
            {
                Logging.warn("[P0] background write skipped: " + e.GetType().Name);
            }
        }

        /** The heal of ChatHeal.cs: put the saved last message's COPY back into the re-read `list` when
         *  ChatHeal.healAt allows it — in Core's storage order (receivedTimestamp, the guard's own order). Returns the
         *  position, or -1 (nothing changed). The caller writes the channel. */
        public static int healLast(List<FriendMessage> list, FriendMessage last, int lastChannel, int readChannel, bool bot)
        {
            lock (list)
            {
                // the whole predicate is ChatHeal.eligible (executed in scripts/csh)
                bool eligible = ChatHeal.eligible(last.localSender, last.type == FriendMessageType.reaction, last.message, bot, lastChannel, readChannel);
                int at = ChatHeal.healAt(list, last, eligible, m => m.id, m => m.receivedTimestamp);
                if (at >= 0)
                {
                    list.Insert(at, new FriendMessage(last.getBytes()));   // a copy: the metadata object stays its own
                }
                return at;
            }
        }

        /** Call after EVERY friend.deleteMessage. Core's delete recomputes metaData.lastMessage only when it finds the row;
         *  when the row exists only as that saved excerpt, the excerpt keeps the deleted text and the next loadMessages
         *  would heal it back. So: replace it with the newest live row of its channel (ChatHeal.isLive), or clear it, and
         *  save (also when the excerpt is the blanked fileHeader row that Core's own recompute kept). Returns true when it changed. Never throws. */
        public static bool clearDeletedLast(Friend friend, byte[] msgId)
        {
            try
            {
                FriendMessage? last = friend.metaData.lastMessage;
                // a fileHeader excerpt is replaced even when Core already blanked it (its recompute kept it)
                if (last == null || !ChatHeal.deleteLeftLast(last.id, last.type == FriendMessageType.fileHeader, last.message, msgId))
                {
                    return false;
                }
                int ch = friend.metaData.lastMessageChannel;
                FriendMessage? next = null;
                List<FriendMessage>? list = friend.getMessages(ch);
                if (list != null)
                {
                    lock (list)
                    {
                        int at = ChatHeal.newestLive(list, m => ChatHeal.isLive(m.type, m.message), m => m.id, msgId);   // a blanked file row is dead too
                        next = at >= 0 ? list[at] : null;
                    }
                }
                friend.metaData.setLastMessage(next, ch);
                friend.saveMetaData();
                P1Perf.line("chat heal cleared-last=1");
                return true;
            }
            catch (Exception e)
            {
                Logging.warn("clear deleted last skipped (" + e.GetType().Name + ")");
                return false;
            }
        }

        public static long nowMs()
        {
            return Environment.TickCount64;
        }

        public void requestWrite(string address, int channel)
        {
            try
            {
                IxianHandler.localStorage?.requestWriteMessages(new Address(address), channel);
            }
            catch (Exception e)
            {
                // Core throws when its storage is not running. The rows stay in memory over a stop, so the channel stays marked for the next start; a wipe clears the marks.
                arrivals.markDirty(address, channel);
                Logging.warn("[P0] write request skipped: " + e.GetType().Name);
            }
        }

        public void flush()
        {
            IxianHandler.localStorage?.flush();
        }
    }
}
