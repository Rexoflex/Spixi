
using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using System;
using System.Collections.Generic;
using System.Linq;

namespace SPIXI.Network
{
    internal class SpixiPendingMessageProcessor : PendingMessageProcessor
    {
        public SpixiPendingMessageProcessor(string root_storage_path, bool enable_push_notification_server) : base(root_storage_path, enable_push_notification_server)
        {
        }

        /* The single check: the message has left this device. `onMessageSent` is reached ONLY after
         * `OfflinePushMessages.sendPushMessage` RETURNS TRUE (PendingMessageProcessor): the push server has taken
         * the message.
         * One exception, in Core: sendPushMessage also returns true on its skip path (the recipient is no longer a
         * friend: the queue entry is dropped WITHOUT a post). That can only be a chat whose row and history were
         * just deleted, so nobody sees that check. Do not build anything new on "returned true = posted".
         * It fires for the push-server path only (the peer is offline, forcePush is set, or the direct send
         * failed). After a direct send the relay reports nothing, and the bubble goes from the clock to the double
         * check with the receipt.
         * In a GROUP the plain call writes nowhere: `sendGroupSpixiMessage` fans the send out per MEMBER, so
         * `friend` here is a member, and its message list does not hold the group message (`setMessageSent` finds
         * nothing). forEachGroupHolding finds the group. */
        protected override void onMessageSent(Friend friend, int channel, StreamMessage msg)
        {
            channel = SPIXI.Meta.SThreads.holding(friend, msg.id, channel);   // Core names 0 for each message of a 1:1 chat
            friend.setMessageSent(channel, msg.id);
            CoreMessageWriter.arrivals.markDirty(friend.walletAddress.ToString(), channel);   // "sent" survives a quick re-open
            UIHelpers.shouldRefreshContacts = true;
            var fm = friend.getMessage(channel, msg.id);
            if (fm != null)
            {
                UIHelpers.updateMessage(friend, channel, fm);
            }
            if (P1Perf.enabled)
            {
                P1Perf.line("push handoff bytes=" + p1Bytes(msg));   // The handed-off size (an int) — no id, no address
            }
            markGroupCopySent(msg.id, channel);
        }

        /** Dev-only: the serialized size of a handed-off message (0 if it cannot be serialized). */
        private static int p1Bytes(StreamMessage msg)
        {
            try
            {
                return msg.getBytes().Length;
            }
            catch (Exception)
            {
                return 0;
            }
        }

        /* Land the flag on the GROUP's copy as well. One member's hand-off to the
         * push server is enough — the message is off this device either way, and that is
         * the whole claim a single check makes. Idempotent: `setMessageSent` no-ops when
         * `sent` is already true, so the later members' hand-offs cost nothing. */
        private static void markGroupCopySent(byte[] msgId, int channel)
        {
            forEachGroupHolding(msgId, channel, (f, ch, gm) =>
            {
                if (gm.sent)
                {
                    /* NO LOG LINE HERE, on purpose: Core fans the send out per MEMBER, so this arm runs once per member
                     * of the group after the first hand-off. */
                    return;
                }
                f.setMessageSent(ch, msgId);
                CoreMessageWriter.arrivals.markDirty(f.walletAddress.ToString(), ch);
                UIHelpers.shouldRefreshContacts = true;
                var fresh = f.getMessage(ch, msgId) ?? gm;
                UIHelpers.updateMessage(f, ch, fresh);
            });
        }

        /* The shared group resolver. Core keys the pending queue by RECIPIENT, and a group send is fanned out per
         * member, so every hook in this class is handed a member's Friend. This finds the group that holds the id.
         * Fail-soft; it runs only on a hand-off or an expiry, never per message.
         * It does NOT trust the channel argument: Core's PendingMessageProcessor calls `onMessageExpired(friend, 0, …)`
         * with a fixed 0, though it passes the real channel to `onMessageSent`; and a group can have a default
         * channel that is not 0 (a BotInfo off the wire can set one). So the channel is resolved from the message
         * id, and the caller gets the channel on which the message was FOUND.
         * The no-match exit is logged (below); the log line carries no message content and no address. */
        private static void forEachGroupHolding(byte[] msgId, int channel, Action<Friend, int, FriendMessage> act)
        {
            if (msgId == null)
            {
                return;
            }
            try
            {
                List<Friend> snapshot;
                lock (FriendList.friends)
                {
                    snapshot = new List<Friend>(FriendList.friends);
                }
                int groups = 0;
                bool held_by_other = false;
                foreach (var f in snapshot)
                {
                    if (f == null || f.type != FriendType.Group)
                    {
                        continue;
                    }
                    groups++;
                    int ch = channel;
                    var gm = f.getMessage(ch, msgId);
                    if (gm == null)
                    {
                        // ONE HOME for this walk: StreamProcessor owns the resolver.
                        // Fully qualified: this file is in SPIXI.Network, the resolver is in SPIXI.
                        ch = SPIXI.StreamProcessor.resolveChannelForMessage(f, msgId, channel);
                        if (ch != channel)
                        {
                            gm = f.getMessage(ch, msgId);
                        }
                    }
                    if (gm == null)
                    {
                        continue;
                    }
                    if (!gm.localSender)
                    {
                        // A group holds this id, but somebody else sent it. Neither the
                        // single check nor the red state applies to a message we received.
                        held_by_other = true;
                        continue;
                    }
                    act(f, ch, gm);
                    return;
                }
                /* Read this line with `groups`. Both hooks run for EVERY send, so a 1:1 message reaches here too, and
                 * no group holds it: that is normal. In a group send it is the failure signal: the id was not found
                 * on any channel of any group, so neither the single check nor the red state can land. The line is
                 * gated on `groups > 0`: an account with no group is silent here; an account that HAS a group still
                 * prints it for a 1:1 send (`friend` is a MEMBER on a group fan-out, so the hook cannot test the
                 * friend's type). */
                if (groups > 0)
                {
                    Logging.info("forEachGroupHolding: no group copy. channel={0} groups={1} heldByOther={2}",
                        channel, groups, held_by_other);
                }
            }
            catch (Exception ex)
            {
                Logging.warn("forEachGroupHolding: " + ex.GetType().Name);
            }
        }

        /* `channel` here is a fixed 0: Core's PendingMessageProcessor calls `onMessageExpired(friend, 0, …)`. So the
         * plain calls below do not use the argument. A BOT ROOM is `FriendType.Normal`, so it never reaches
         * forEachGroupHolding, and it CAN store its messages on another channel (`botInfo.defaultChannel`, set from
         * a BotInfo off the wire). With 0, `setMessageError` and `getMessage` would find no message there, and the
         * bubble would keep its clock. So the channel is resolved from the message id.
         * FAIL-SOFT: the resolver returns the fallback when no channel holds the id. It finds the channel of a bot
         * room and the thread of a 1:1 chat (SThreads.holding); a message on channel 0 keeps its answer. It cannot
         * write to a channel that does not hold the message.
         * `markGroupCopyFailed` is still handed the ARGUMENT, not `ch`: that walk starts on a GROUP, and `ch` is
         * the channel of a BOT ROOM, a different room. The group walk does its own resolve per group. */
        protected override void onMessageExpired(Friend friend, int channel, StreamMessage msg)
        {
            // ONE HOME for this walk: StreamProcessor owns the resolver.
            // Fully qualified: this file is in SPIXI.Network, the resolver is in SPIXI.
            int ch = SPIXI.StreamProcessor.resolveChannelForMessage(friend, msg.id, channel);
            removeMessage(friend, msg.id);
            friend.setMessageError(ch, msg.id);
            UIHelpers.shouldRefreshContacts = true;
            var fm = friend.getMessage(ch, msg.id);
            if (fm != null)
            {
                UIHelpers.updateMessage(friend, ch, fm);
            }
            markGroupCopyFailed(msg.id, channel);
        }

        /* ONE decline line per message, not one per member: `onMessageExpired` is handed a MEMBER's Friend on a
         * group fan-out, so `markGroupCopyFailed` runs once per member. The members of one fan-out arrive together,
         * so it is enough to remember the LAST id that was logged. It is a log gate and nothing else: a false
         * answer costs one missing or one repeated line, never a state change. */
        private static byte[]? lastDeclineLogId = null;
        private static readonly object declineLogLock = new object();

        private static bool shouldLogDecline(byte[] msgId)
        {
            if (msgId == null)
            {
                return false;
            }
            lock (declineLogLock)
            {
                if (lastDeclineLogId != null && lastDeclineLogId.SequenceEqual(msgId))
                {
                    return false;
                }
                lastDeclineLogId = msgId;
                return true;
            }
        }

        /* ═══ THE RED RETRY STATE, FOR A GROUP ═════════════════
         * Marked failed ONLY when nothing at all says somebody has the message. */
        private static void markGroupCopyFailed(byte[] msgId, int channel)
        {
            forEachGroupHolding(msgId, channel, (f, ch, gm) =>
            {
                if (gm.confirmed)
                {
                    if (shouldLogDecline(msgId))
                    {
                        Logging.info("markGroupCopyFailed: the group copy is confirmed. It is not failed.");
                    }
                    return;
                }
                /* ONE HOME: this site asks the same method as the bubble tick and the chats row
                 * (UIHelpers.anyOtherMemberHasMessage). Do not spell the rule out here. Any reaction from any address
                 * that is not the local user is evidence.
                 * THIS SITE PASSES `true` AS THE UNREADABLE ANSWER, AND THE OTHER TWO PASS `false`, on purpose: a
                 * false red FAILED cannot be undone (`errorSending` is written in one place in Ixian-Core and cleared
                 * nowhere), while a missed double check on a bubble corrects itself at the next reaction.
                 * Only a GROUP reaches this callback: `forEachGroupHolding` skips every friend whose type is not
                 * FriendType.Group. */
                bool anyEvidence = UIHelpers.anyOtherMemberHasMessage(f, gm, true);
                if (anyEvidence)
                {
                    if (shouldLogDecline(msgId))
                    {
                        Logging.info("markGroupCopyFailed: a member has the message. It is not failed.");
                    }
                    return;
                }
                f.setMessageError(ch, msgId);
                UIHelpers.shouldRefreshContacts = true;
                var fresh = f.getMessage(ch, msgId) ?? gm;
                UIHelpers.updateMessage(f, ch, fresh);
            });
        }
    }
}
