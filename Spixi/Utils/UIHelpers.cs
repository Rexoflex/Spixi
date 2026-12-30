using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using Microsoft.Maui.ApplicationModel;
using Microsoft.Maui.Controls;
using SPIXI.Meta;
using System;
using System.Collections.Generic;
using System.Linq;

namespace SPIXI
{
    public static class UIHelpers
    {
        public static bool shouldRefreshContacts = false;
        public static bool shouldRefreshTransactions = false;
        public static bool shouldRefreshApps = false;
        public static bool refreshAppRequests = true;

        /* DOES ANOTHER MEMBER HAVE THIS MESSAGE? Yes, when it holds any reaction from an address that is not ours: nobody can read, load, like or tip
         * a message that they do not have. So the answer names no reaction key; a new kind of reaction needs no change here. The answer is a yes or
         * no, and the walk stops at the first proof. A caller that needs HOW MANY members writes its own method: a count has to compare the senders
         * of all keys with each other, and this one runs at each tick for each group row whose last message is ours. Our own reaction is no proof.
         * ownReactionAddresses gives our addresses; it reads the wallet, so it runs BEFORE the lock. `answerWhenUnreadable` = the answer when the set
         * cannot be read. It has no default value: the caller has to choose.
         *   · The bubble and the chats row pass FALSE: no sign of a delivery that nobody saw.
         *   · markGroupCopyFailed passes TRUE: a wrong "failed" can never be taken back (Core sets `errorSending` and never clears it).
         * Groups only: each caller tests the kind of the chat before it asks. */
        public static bool anyOtherMemberHasMessage(Friend? friend, FriendMessage? message, bool answerWhenUnreadable)
        {
            if (message == null)
            {
                return answerWhenUnreadable;
            }
            // Outside the lock: it reads the wallet and derives an address.
            List<Address> ownAddresses = ownReactionAddresses(friend);
            try
            {
                lock (message.reactions)
                {
                    // Every key, none by name.
                    var senders = message.reactions
                        .SelectMany(entry => entry.Value)
                        .Where(reaction => reaction != null && reaction.sender != null)
                        .Select(reaction => reaction.sender);
                    foreach (Address sender in senders)
                    {
                        bool isOwn = false;
                        foreach (Address mine in ownAddresses)
                        {
                            if (mine != null && sender.SequenceEqual(mine))
                            {
                                isOwn = true;
                                break;
                            }
                        }
                        if (isOwn)
                        {
                            continue;
                        }
                        // This sender is not us: one other member has the message, and that is the whole question.
                        return true;
                    }
                }
            }
            catch (Exception ex)
            {
                Logging.warn("anyOtherMemberHasMessage: the reaction set is unreadable. " + ex.Message);
                return answerWhenUnreadable;
            }
            // Every reaction is ours, or there is no reaction. There is no evidence.
            return false;
        }

        /* Our own addresses in the reactions of a message. In a blind group where we are not the owner, the `like` of SingleChatPage.onContextAction
         * stands under a DERIVED address; a tip always stands under the primary one. So both count as ours.
         * ⚠ The condition is the one of the writer, SingleChatPage.updateReactions, term by term (hidesParticipants AND botInfo). Change the two
         * together. When the derivation throws, the primary address alone is given. */
        private static List<Address> ownReactionAddresses(Friend? friend)
        {
            List<Address> addresses = new List<Address>();
            try
            {
                Address? primary = IxianHandler.getWalletStorage().getPrimaryAddress();
                if (primary == null)
                {
                    return addresses;
                }
                addresses.Add(primary);
                // The terms of the writer: keep the two equal.
                if (friend == null || !Utils.hidesParticipants(friend))
                {
                    return addresses;
                }
                var botInfo = friend.metaData?.botInfo;
                if (botInfo == null)
                {
                    return addresses;
                }
                Address? owner = friend.users?.getOwner();
                if (owner == null || owner.SequenceEqual(primary))
                {
                    return addresses;
                }
                addresses.Add(GroupChat.DeriveGroupAddress(primary, botInfo.randomId));
            }
            catch (Exception ex)
            {
                Logging.warn("ownReactionAddresses: the own address is not resolved. " + ex.GetType().Name);
            }
            return addresses;
        }

        /* The methods below reach the home page through the navigation stack. The stack can be empty, and MainPage can be null, while a window opens
         * or closes, and the calls come from network threads: so `LastOrDefault()` and `?.`, never `Last()`. An exception here would go into the
         * message loop of Core. With no home page on top setContactStatus sets the refresh flag; the chat page gets its push through
         * Utils.getChatPage in any case. */
        public static void setContactStatus(Address address, bool online, int unread, string excerpt, long timestamp)
        {
            /* The online state that is SHOWN: friend.online stays true until the presence runs out (300 s). PresenceDisplay is for the display only;
             * the routing of Core does not use it. */
            if (online)
            {
                try
                {
                    Friend? pf = FriendList.getFriend(address);
                    if (pf != null && pf.type == FriendType.Normal)
                    {
                        online = PresenceDisplay.shownOnline(pf);
                    }
                }
                catch (Exception)
                {
                    // A network thread is here, and the list can change under the look-up: this push keeps the answer of Core.
                }
            }
            Page? page = Application.Current?.MainPage?.Navigation?.NavigationStack?.LastOrDefault();
            if (page != null && page is HomePage)
            {
                ((HomePage)page).setContactStatus(address, online, unread, excerpt, timestamp);
            }
            else
            {
                shouldRefreshContacts = true;
            }
        }

        /* ALL pages that are open with a document of ours, wherever they are held. Each sweep over the pages uses this one list: a new place that can
         * hold a page is added HERE.
         * Not in it: a page with a document that we did not make (MiniAppPage). `includeModal` = for a PUSH: also the modal stack, the page that
         * loads at the moment, the call and the lock. A RELOAD must leave those alone: it would end the document of a running call, or the one that a
         * page waits for. */
        private static List<SpixiContentPage> getLiveShellPages(bool includeModal)
        {
            List<SpixiContentPage> pages = new List<SpixiContentPage>();

            void add(Page? p)
            {
                /* The chat page that waits with no chat (friend == null) is never in the list: at a change of the theme it is dropped and made again,
                 * and a reload would end the start that it waits for. */
                if (p is SingleChatPage blankChat && blankChat.friend == null)
                {
                    return;
                }
                if (p is SpixiContentPage sp && sp.hasGeneratedContent && !pages.Contains(sp))
                {
                    pages.Add(sp);
                }
            }

            var nav = Application.Current?.MainPage?.Navigation;
            if (nav?.NavigationStack != null)
            {
                foreach (Page p in nav.NavigationStack)
                {
                    add(p);
                }
            }
            if (includeModal && nav?.ModalStack != null)
            {
                foreach (Page p in nav.ModalStack)
                {
                    // A modal is often wrapped in a NavigationPage — reach the page inside.
                    add(p);
                    if (p is NavigationPage np && np.Navigation?.NavigationStack != null)
                    {
                        foreach (Page inner in np.Navigation.NavigationStack)
                        {
                            add(inner);
                        }
                    }
                }
            }
            // Overlay pages are open pages outside the NavigationStack.
            foreach (SpixiContentPage overlay in SpixiContentPage.getOverlayPages())
            {
                add(overlay);
            }
            // The empty detail pane (HomePage.rightContent). InstanceOrNull: this must never MAKE a home page, there may be no account open yet.
            add(HomePage.InstanceOrNull()?.getDefaultDetailContent());
            /* The page that loads at the moment and is not shown yet: it is in no other collection. For a push only. A reload would end the document
             * whose `ixian:onload` its presentation waits for, and the page would never appear. */
            if (includeModal)
            {
                add(SpixiContentPage.getStagingPage());
                /* The call. It is normally a view inside the grid of the overlay host and in no collection. For a push only: no reload during a call. */
                add(CallPage.getLiveSurface());
                /* The lock that is up. One that lies over the open pages is in no collection. It needs the insets after a rotation, and its dialog
                 * follows the theme. For a push only: this page must stay as it is. */
                add(SpixiContentPage.liveLockPage());
            }

            return pages;
        }

#if ANDROID
        /* The insets of the system bars go to every open page when they change (a rotation, another kind of navigation bar): a page got the value
         * when its document was made and would keep the old one. Called by the insets listener on the UI thread, only for a new value. The document
         * of each page in the list has `setInsetTop`, `setInsetBottom` and `setInsetSides` in its head; a mini app is not in the list. The parked
         * Account page is in no list, so it is dropped: it would come back with the old inset, and the next open makes a new one. */
        public static void pushTopInsetToAllPages(string dip)
        {
            try
            {
                foreach (SpixiContentPage page in getLiveShellPages(true))
                {
                    try { Utils.sendUiCommand(page, "setInsetTop", dip); }
                    catch (Exception) { }
                }
            }
            catch (Exception) { }
            finally
            {
                SpixiContentPage.disposeParkedOverlay();   // always: the caller has noted the new value and does not push it again
            }
            /* The small call card gets its place from TopInsetDip, and the call page moves with this push: set the place here too, so that the two
             * agree after a rotation. */
            CallPage.relayoutStageForInsets();
        }

        public static void pushBottomInsetToAllPages(string dip)
        {
            try
            {
                foreach (SpixiContentPage page in getLiveShellPages(true))
                {
                    try { Utils.sendUiCommand(page, "setInsetBottom", dip); }
                    catch (Exception) { }
                }
            }
            catch (Exception) { }
            finally
            {
                SpixiContentPage.disposeParkedOverlay();   // always: the caller has noted the new value and does not push it again
            }
        }

        public static void pushSideInsetsToAllPages(string leftDip, string rightDip)
        {
            try
            {
                foreach (SpixiContentPage page in getLiveShellPages(true))
                {
                    try { Utils.sendUiCommand(page, "setInsetSides", leftDip, rightDip); }
                    catch (Exception) { }
                }
            }
            catch (Exception) { }
            finally
            {
                SpixiContentPage.disposeParkedOverlay();   // always: the caller has noted the new value and does not push it again
            }
            CallPage.relayoutStageForInsets();   // the small call card stands beside the side insets
        }
#endif

        /* The theme changed: each open page gets a push and keeps its document. No reload: a new document of the home page goes to the Chats tab, and
         * a reload loses what the user has typed.
         * The name is read here at each push and never remembered: it is the answer of the system at this moment. No page is left out, also not the
         * Account page on which the user has just picked the theme: with "System" it needs the answer too. The page itself knows by its own selection
         * what the pushed name means. */
        public static void pushThemeToAllPages()
        {
            string themeName = ThemeManager.getResolvedAppearanceName();
            documentsHaveOldTheme = true;
            /* The chat page that waits with no chat gets no push, and its document has the old theme: drop it. The next warm-up makes one in the new
             * theme. */
            SpixiContentPage.dropSpareChat("theme");
            int pushed = 0;   // for the log line below
            foreach (SpixiContentPage page in getLiveShellPages(true))
            {
                try
                {
                    /* Each document of ours defines `setTheme`. */
                    Utils.sendUiCommand(page, "setTheme", themeName);
                    pushed++;
                    /* The native background behind the page changes with it: it shows before the first frame and behind the keyboard.
                     * ⚠ applyPageSurfaceColor, not applyPlatformPageChrome: on Android the second one also sets the system bars of the window, and
                     * the LAST page of this loop would decide their colour, not the one that the user sees. */
                    MainThread.BeginInvokeOnMainThread(() =>
                    {
                        try { page.applyPageSurfaceColor(); }
                        catch (Exception ex) { Logging.warn("pushThemeToAllPages (surface): " + ex.Message); }
                        // After that: the backgrounds behind the WebView of a chat, which is transparent.
                        try { SpixiContentPage.recolourStagedGrounds(page); }
                        catch (Exception ex) { Logging.warn("pushThemeToAllPages (grounds): " + ex.GetType().Name); }
                    });
                }
                catch (Exception ex) { Logging.warn("pushThemeToAllPages: " + ex.Message); }
            }
            /* The parked Account page is in no list on purpose. It is closed, so it is dropped, and the next open makes one in the new theme. */
            SpixiContentPage.disposeParkedOverlay();
            /* Last, the system bars once more, for the page that is on the screen. */
            MainThread.BeginInvokeOnMainThread(() =>
            {
                try { SpixiContentPage.repaintSystemBarsFor(null); }
                catch (Exception ex) { Logging.warn("pushThemeToAllPages (bars): " + ex.Message); }
            });
            Logging.info("[THEME] push name=" + S16FixRules.themeWord(themeName) + " pages=" + pushed);   // a fixed word and a number
        }

        /** A theme was pushed and the pages that were there still have the documents of before: a view that loads one again shows the old theme. */
        public static bool documentsHaveOldTheme { get; private set; }

        /* Makes the documents of all pages in the navigation stack again. One caller: MainActivity.OnCreate, when the documents have an old theme and the views of a new
         * activity are about to load them. A theme that changes in front of the user is pushed (pushThemeToAllPages); a new language has its own sweep in SettingsPage. */
        public static void reloadAllPages()
        {
            documentsHaveOldTheme = false;
            // It can be called with any stack of pages: one page that fails must not stop the ones after it.
            foreach (SpixiContentPage page in getLiveShellPages(false))
            {
                try { page.reload(); }
                catch (Exception ex) { Logging.warn("reloadAllPages: " + ex.Message); }
            }
            // The parked Account page is in no list: it would come back in the old theme and language. Drop it; the next open makes a new one.
            SpixiContentPage.disposeParkedOverlay();
            SpixiContentPage.dropSpareChat("reload");   // for the same reason
        }

        /* A small change (a receipt, a reaction, "typing…") changes ONE row of the chats list. While the home page is on top, the row was pushed
         * already (HomePage.updateChat makes it from the state of Core, and the page changes that one row), so no full refresh follows. When another
         * page is on top nothing was pushed: then the flag makes the next tick with the home page on top refresh the list. */
        private static HomePage? liveHome()
        {
            Page? page = Application.Current?.MainPage?.Navigation?.NavigationStack?.LastOrDefault();
            return page as HomePage;
        }

        /** The row push already happened through updateMessage / updateReactions → HomePage.updateChat: flag only when
         *  it could not (HomePage not the live root). */
        public static void flagChatsUnlessHomeLive()
        {
            try
            {
                if (liveHome() != null)
                {
                    return;
                }
            }
            catch (Exception)
            {
                // a navigation stack changing under the read → the old answer (the flag)
            }
            shouldRefreshContacts = true;
        }

        /** Re-push ONE chats row (typing start / end): a lone addChat when HomePage is the live root, else the flag. */
        /** ⚠ NEVER THROWS: the typing END edge runs on a System.Threading.Timer callback, where an exception is unhandled
         *  and ends the process. Any failure degrades to the flag (the old behaviour); the log line carries the TYPE only. */
        public static void refreshChatRowLive(Friend friend)
        {
            try
            {
                HomePage? home = liveHome();
                if (home != null)
                {
                    home.updateChat(friend, true);   // true = a start or an end of "typing…"
                    return;
                }
            }
            catch (Exception ex)
            {
                Logging.warn("refreshChatRowLive: " + ex.GetType().Name);
            }
            shouldRefreshContacts = true;
        }

        /** Pushes ONE row of the chats list again for a change that is not "typing…" (the unread count at the open of a chat): with the home page on
         *  top that is the whole change, else the flag is set. refreshChatRow sets the flag in both cases.
         *  ⚠ NEVER THROWS: any failure sets the flag; the log line has the type only. */
        public static void pushChatRowLive(Friend friend)
        {
            try
            {
                HomePage? home = liveHome();
                if (home != null)
                {
                    home.updateChat(friend, false);   // not a "typing…" change
                    return;
                }
            }
            catch (Exception ex)
            {
                Logging.warn("pushChatRowLive: " + ex.GetType().Name);
            }
            shouldRefreshContacts = true;
        }

        public static void updateMessage(Friend friend, int channel, FriendMessage msg)
        {
            Utils.getChatPage(friend)?.updateMessage(msg, channel);
            Page? page = Application.Current?.MainPage?.Navigation?.NavigationStack?.LastOrDefault();
            if (page != null && page is HomePage)
            {
                ((HomePage)page).updateChat(friend);
            }
        }

        public static void insertMessage(Friend friend, int channel, FriendMessage msg)
        {
            Utils.getChatPage(friend)?.insertMessage(msg, channel);
            Page? page = Application.Current?.MainPage?.Navigation?.NavigationStack?.LastOrDefault();
            if (page != null && page is HomePage)
            {
                ((HomePage)page).updateChat(friend);
            }
        }

        /* The page's part of a delete that comes over the NETWORK (StreamProcessor, msgDelete): one of a contact or of a group member, and in a bot
         * room also the user's own, which the server sends back. Core has changed the row in memory before this (receiveData). Here the bubble goes,
         * and the chats row is pushed again from the last message that Core has now. In a chat that is no bot room the user's own delete does not
         * come here: SingleChatPage does its steps itself and calls refreshChatRow. */
        public static void deleteMessage(Friend friend, int channel, byte[] msgId)
        {
            // Core changed the row in memory only: it must be on the disk before a chat open reads the list again.
            CoreMessageWriter.arrivals.markDirty(friend.walletAddress.ToString(), channel);
            Utils.getChatPage(friend)?.deleteMessage(msgId, channel);
            ChatMediaStore.deleteMessage(friend.walletAddress, msgId);   // the kept thumbnail and the voice peaks go with the message, also when no chat page is open (never throws)
            SLastMessage.afterDelete(friend, msgId);   // Core can have kept the deleted message as the last one of the chat
            refreshChatRow(friend);
        }

        /// <summary>
        /// Pushes one row of the chats list again, from the last message that Core has NOW, when the home page is on top (a chat in an overlay leaves
        /// it there), and always sets the flag too: the next tick then refreshes the list.
        /// </summary>
        public static void refreshChatRow(Friend friend)
        {
            Page? page = Application.Current?.MainPage?.Navigation?.NavigationStack?.LastOrDefault();
            if (page != null && page is HomePage)
            {
                ((HomePage)page).updateChat(friend);
            }
            shouldRefreshContacts = true;
        }

        public static void updateReactions(Friend friend, int channel, byte[] msgId)
        {
            Utils.getChatPage(friend)?.updateReactions(msgId, channel);
            Page? page = Application.Current?.MainPage?.Navigation?.NavigationStack?.LastOrDefault();
            if (page != null && page is HomePage)
            {
                ((HomePage)page).updateChat(friend);
            }
        }

        /* The excerpt of a reaction in the chats list. `reaction` is text from a contact and has no limit of its own: it is cut to REACTION_MAX units
         * here, before it goes to the page. The cut never splits a surrogate pair. This is a limit of the size only; the page writes the text with
         * textContent. */
        private const int REACTION_MAX = 64;

        public static void updateChatReaction(Friend friend, Address reactor_address, string reaction)
        {
            string bounded = reaction ?? "";
            if (bounded.Length > REACTION_MAX)
            {
                int cut = REACTION_MAX;
                if (char.IsHighSurrogate(bounded[cut - 1]))
                {
                    cut = cut - 1;   // never cut a surrogate pair in half
                }
                bounded = bounded.Substring(0, cut);
            }
            Page? page = Application.Current?.MainPage?.Navigation?.NavigationStack?.LastOrDefault();
            if (page != null && page is HomePage)
            {
                ((HomePage)page).updateChatReaction(friend, reactor_address, bounded);
            }
        }

        public static void updateGroupChatNicks(Friend friend, Address realSenderAddress, string nick)
        {
            Utils.getChatPage(friend)?.updateGroupChatNicks(realSenderAddress, nick);
        }

        /** Is a message of this channel seen now: the chat's page shows its thread and the user can look at it (the switch SeenNow OFF: the page
         *  is up; whether the app is in front is then the caller's question). */
        public static bool isMessageSeenNow(Friend friend, int channel) => Utils.getChatPage(friend)?.seesNow(channel) == true;

        /** The chat's page is up; which messages it shows is isMessageSeenNow. */
        public static bool isChatScreenDisplayed(Friend friend)
        {
            return Utils.getChatPage(friend) != null ? true : false;
        }
    }
}
