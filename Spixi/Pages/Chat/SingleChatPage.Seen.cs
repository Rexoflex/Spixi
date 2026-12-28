using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using SPIXI.Meta;
using Spixi;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace SPIXI
{
    /* When this chat counts as read (SeenGate). The page is on the screen from onPreloadPresented (an overlay, each platform) or OnAppearing (a
     * pushed page). `away` is the one answer to "can the user look at it now": the rows of this page ask it, and so do the count, the notice,
     * the sound and the heart of a message (UIHelpers). updateScreen, the 2 s tick of an open chat, looks again: after a
     * return, after an unlock, and when the page over the chat is gone. */
    public partial class SingleChatPage
    {
        private readonly SeenGate seenGate = new SeenGate();
        private volatile bool onTheScreen = false;
        private volatile bool countWaits = false;   // this chat's own unread count still stands although its rows are loaded
        private volatile bool wasCovered = false;   // since the last look a step waited because another page lay over this one

        internal static bool userCanLook => SeenGate.canLook(App.isInForeground && !App.returning, (Microsoft.Maui.Controls.Application.Current as App)?.isAppLockActive == true);

        /** The user cannot look at this page now. The switch OFF: never (SeenGate knows one look only). Any thread. */
        private bool away()
        {
            if (!SeenNowFlags.On) return false;
            bool covered = SpixiContentPage.isCovered(this);
            if (covered) wasCovered = true;
            return covered || !onTheScreen || !userCanLook;
        }

        /** A message of this thread is seen the moment it comes. */
        internal bool seesNow(int channel) => shows(channel) && !away();

        private void cameOnScreen()
        {
            if (isDisposed) return;
            onTheScreen = true;
            seenCheck();
        }

        /** Any thread. The steps run off the UI thread, in order; one that fails never stops the next. A chat that is gone by then gets none:
         *  they would write its files again. */
        private void seenCheck(bool closing = false)
        {
            bool again = seenGate.isSeen;
            if (again && !SeenNowFlags.On) return;
            bool covered = SeenNowFlags.On && (closing ? wasCovered : SpixiContentPage.isCovered(this));   // a page that closes is in no list any more
            bool looks = onTheScreen && (closing || !isDisposed) && userCanLook && !covered;
            List<Action> steps = seenGate.open(looks);
            if (looks) wasCovered = false;
            // a missed call or a heart that came meanwhile has no row that waits
            if (looks && again && ((friend.metaData.unreadMessageCount > 0 && SThreads.unreadOf(friend, selectedChannel) > 0) || SReactionFlags.has(friend.walletAddress.ToString()))) steps.InsertRange(0, new Action[] { enteredChat, clearSeenNotes });
            if (steps.Count == 0) return;
            Task.Run(() =>
            {
                try { if (FriendList.getFriend(friend.walletAddress) == null) return; } catch (Exception) { }   // the list is read without a lock: a throw is no answer
                foreach (Action step in steps)
                {
                    try { step(); } catch (Exception e) { Logging.warn("chat seen: a step failed (" + e.GetType().Name + ")"); }
                }
            });
        }

        /** An open load (not an older page): TRUE = the page is still hidden, enteredChat runs when it is seen. */
        private bool enterWaits()
        {
            countWaits = true;
            if (seenGate.hold("enter", enteredChat, away())) return true;
            countWaits = false;
            return false;
        }

        /** The unread messages of the shown thread inside SChatPrefs.unreadTotalForBadge while they wait: the "unread elsewhere" dot leaves them out. */
        private int ownUnreadWaiting() => !(countWaits || SeenNowFlags.On) || !friend.approved || SNotificationPrefs.isChatMuted(friend) ? 0 : SThreads.unreadOf(friend, selectedChannel);

        /** The open's own step: the unread count and the reaction heart of the chats list. */
        private void enteredChat()
        {
            if (SThreads.unreadOf(friend, selectedChannel) > 0)
            {
                SThreads.seen(friend, selectedChannel);
                friend.saveMetaData();
                UIHelpers.setContactStatus(friend.walletAddress, friend.online, friend.metaData.unreadMessageCount, "", 0);
                pushZeroedChatRow();
            }
            countWaits = false;
            clearReactionFlag();
        }

        /** TRUE = the user cannot see it yet: the mark and the receipt of this row wait (its own message, a read one and a contact request need none).
         *  The row is read again from Core's list by its id: a load in between makes new objects. Another thread on the page since: not seen. */
        private bool readWaits(FriendMessage message, int channel)
        {
            bool gone = away();
            if (seenGate.isSeen && !gone) return false;
            return message.read || message.localSender || message.type == FriendMessageType.requestAdd
                || seenGate.hold(channel + ":" + Crypto.hashToString(message.id), () => { if (shows(channel)) updateMessageReadStatus(friend.getMessage(channel, message.id) ?? message, channel, true); }, gone);
        }

        private static readonly object readGate = new object();

        /** One caller marks a row, and that one sends its receipt: the steps that waited run beside a load. */
        private static bool claimRead(FriendMessage message) { lock (readGate) { if (message.read) return false; return message.read = true; } }

        /** The switch OFF: a message of the shown thread that comes while the page is still hidden: Node took it for a seen one and did not count it. */
        private void countUnseenArrival(FriendMessage message, int channel)
        {
            if (SeenNowFlags.On || !shows(channel) || seenGate.isSeen || message.read || friend.addedTimestamp > message.timestamp
                || !UnreadRule.countsAsUnread(message.type, message.localSender, false, UnreadRule.isSystemLineId(message.id))) return;
            SThreads.count(friend, channel);
            friend.saveMetaData();
        }

        private void notesWhenSeen() { if (!seenGate.hold("notes", clearSeenNotes, away())) clearSeenNotes(); }

        /** The notifications that an open chat answers: all of them when nothing is unread, and this contact's call row. */
        private void clearSeenNotes()
        {
            int unreadCount = FriendList.getUnreadMessageCount();
            if (unreadCount == 0)
            {
                SPushService.clearNotifications(unreadCount);
            }

            /* ★ D1 (#549, loop r1 MAJOR-3): the call-row cancel lives on the load
             * path that runs on EVERY open — App.OnResume dispatches onResume() to the
             * NavigationPage's CurrentPage only, and since #225 a conversation is an
             * OVERLAY inside HomePage, so SingleChatPage.onResume never fires in overlay
             * mode. The message sweep now spares call rows; THIS is the one place the
             * missed call is "seen" (its bubble is in this log), so this contact's call
             * row clears on open. Other contacts' missed calls stay. */
            try
            {
                if (friend != null && friend.walletAddress != null)
                {
                    SPushService.cancelNotification(SPIXI.Meta.SNotificationPrefs.notificationIdFor(friend.walletAddress, true));
                }
            }
            catch (Exception ex)
            {
                Logging.warn("onLoad: could not clear the call row: " + ex.GetType().Name);
            }
        }

        /** The page is gone, an overlay too (it gets no OnDisappearing). A chat that the user looked at until now counts as read, also when no
         *  tick came since the unlock or the return. Its prepared photos and its media grants go; a send took its photos out of the batch before. */
        protected override void onTornDown()
        {
            seenCheck(closing: true);
            onMain(dropMediaBatch);
            onMain(mediaRevoke);
        }
    }
}
