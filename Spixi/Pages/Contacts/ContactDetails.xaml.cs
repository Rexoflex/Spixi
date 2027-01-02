using IXICore;
using IXICore.Meta;
using IXICore.SpixiBot;
using IXICore.Streaming;
using Spixi;
using Microsoft.Maui.ApplicationModel;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using SPIXI.Lang;
using SPIXI.Meta;
using SPIXI.VoIP;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Web;

namespace SPIXI
{
    // Contact details, and the "Chat info" / "Group info" of a conversation. In the comments of this file "the shell" is
    // the page's own document in the WebView (contact_details.html); it sends the ixian: words that onNavigating takes.
    [XamlCompilation(XamlCompilationOptions.Compile)]
	public partial class ContactDetails : SpixiContentPage
	{
        private Friend friend = null;
        private bool customChatBtn = false;

        /* A TEMPORARY probe. The [P1] lines of the log are measurements; this one asks if the CLOSE of the desktop
         * chat-info pane flickers because of many media tiles (9 or more) or because of their previews: the count of
         * media tiles in the LAST shared-items push of this page, and how many of them carry a preview. HomePage adds
         * them to its `[P1] infopane` lines (integers only; -1 = no push yet). It goes when the [P1] lines go: these
         * fields, p1NoteShared and its two calls. Written on the scan thread, read on the UI thread (ints: atomic). */
        internal volatile int p1MediaTiles = -1;
        internal volatile int p1MediaPreviews = -1;
        /* What the shell DRAWS in place: at most 9 media tiles (shared-items.js SHARED_INLINE_MAX), the first 9 media rows in
         * push order of the first 200 rows that it reads, and how many of THOSE carry a preview. */
        private const int P1InlineMax = 9;        // = SHARED_INLINE_MAX
        private const int P1ShellRowsRead = 200;  // = parseSharedItems rows.slice(0, 200)
        internal volatile int p1MediaShown = -1;
        internal volatile int p1MediaShownPreviews = -1;
        internal System.Collections.Generic.List<SharedItem> p1NoteShared(System.Collections.Generic.List<SharedItem> items)
        {
            try
            {
                int tiles = 0, previews = 0, shown = 0, shownPreviews = 0, row = 0;
                foreach (SharedItem it in items)
                {
                    if (it.kind == "media")
                    {
                        tiles++;
                        if (it.thumb != null) previews++;
                        if (row < P1ShellRowsRead && shown < P1InlineMax)
                        {
                            shown++;
                            if (it.thumb != null) shownPreviews++;
                        }
                    }
                    row++;
                }
                p1MediaTiles = tiles;
                p1MediaPreviews = previews;
                p1MediaShown = shown;
                p1MediaShownPreviews = shownPreviews;
            }
            catch (Exception)
            {
            }
            return items;
        }
        // The desktop pane that hosts this page: "2" = the column beside the open conversation, "1" = the detail slot,
        // null = the phone or full-width page. Pushed to the shell BEFORE any content.
        private string paneCol = null;
        // How the page was entered: from a chat header or a chats row menu it reads "Chat info" / "Group info" (context
        // 'chat'); only the contacts directory keeps "Contact details" and the Message action.
        private bool chatContext = false;
        private bool isGroup = false; private string agentPushed = AgentChatRules.InfoUnsent; private bool threadsTold = false;   // the last setAgentChat and setThreads of this document
        /* What this document has: updateScreen looks at each value at each tick and sends it only when it differs. onLoad empties it: a reload makes a
         * new document. `ticked` = the tick has pushed from its own thread since the last look from the main thread. */
        private readonly SentValues pageHas = new SentValues();
        private bool ticked = false;
        private const long LastSeenAgainMs = 31000;   // the page makes "last seen … ago" at a push, and at most one time in 30 s
        // The overlay state of the shell (it tells it with ixian:cdoverlay). Volatile: the navigation thread writes, the
        // back path reads.
        public volatile bool shellOverlayOpen = false;
        // The token of the LATEST sharedView tap: an older tap that still waits at the decode gate decodes and pushes nothing.
        // Written on the UI thread, read on the pool thread (and again on the main thread before the push). A history delete
        // sets it to null, so a decode of the deleted history pushes nothing.
        private volatile string? viewerLatest = null;
        // The generation of this page's shared-items scans: only the LATEST scan pushes setSharedItems, so a late first scan
        // cannot repaint a deleted history (the class SharedScanGate, in FixB3ChatInfoRules.cs).
        private readonly SharedScanGate sharedScanGate = new SharedScanGate();

		public ContactDetails (Friend lfriend, bool customChatButton = false, string paneColumn = null, bool chat_context = false)
		{
			InitializeComponent ();
            NavigationPage.SetHasNavigationBar(this, false);

            friend = lfriend;
            customChatBtn = customChatButton;
            paneCol = paneColumn;
            chatContext = chat_context;
            // A bot room gets the group surface too (members, notifications, owner).
            isGroup = friend.type == FriendType.Group || friend.bot;

            loadPage(webView, "contact_details.html");
        }

        /* "Show in chat" from the chat-info pane BESIDE the conversation (column 2) keeps the pane: requestJump alone
         * scrolls the open chat. Phone, column 1, a full-width page or no open chat: close this page and open the chat
         * (InfoPaneRules.showInChatClosesInfo). Runs on the UI thread, where HomePage writes the pane state. */
        private void showInChat(SharedItem item)
        {
            SingleChatPage.requestJump(friend, item.id, item.depth, item.channel);
            bool beside = HomePage.InstanceOrNull()?.isInfoPaneBeside(this) == true;
            if (!InfoPaneRules.showInChatClosesInfo(beside, Utils.getChatPage(friend) != null))
            {
                return;
            }
            popPageAsync();
            HomePage.Instance()?.onChat(friend.walletAddress, null);
        }

        // HomePage compares panes by address, never by instance.
        public string friendAddressString()
        {
            return friend.walletAddress.ToString();
        }

        private void onNavigated(object sender, WebNavigatedEventArgs e)
        {
            // Deprecated due to WPF, use onLoad
        }

        private void onLoad()
        {
            // A shell RELOAD (a theme or language change) builds a new document with no overlay open, and the shell tells only
            // CHANGES: reset here, or a stale true swallows the hardware back.
            shellOverlayOpen = false; agentPushed = AgentChatRules.InfoUnsent; threadsTold = false;

            // The pane layout FIRST, so the shell never paints the full-page layout and then reflows into the pane.
            if (paneCol != null)
            {
                Utils.sendUiCommand(this, "setPaneMode", paneCol);
            }

            // The entry context: 'chat' (from a chat header or a row menu: "Chat info" / "Group info", no Message action) or
            // 'contact' (the contacts directory).
            Utils.sendUiCommand(this, "setContext", chatContext ? "chat" : "contact");
            /* The relation, so that a PENDING contact (our request sent, not accepted yet) gets the short pending profile and
             * not a full contact page whose every action C# would refuse. The same test that the directory push and the
             * group roster use. Rooms send nothing. */
            if (!isGroup)
            {
                Utils.sendUiCommand(this, "setRelation", contactRelationFor(friend.walletAddress));
            }

            /* The Call action is REVEALED, never assumed: a call to a contact who cannot receive it would run the whole
             * path (the permission prompt, a call bubble in the history, CallPage, 45 seconds of ringing) while the peer
             * gets nothing. Every C# site asks ONE method, SingleChatPage.canPlaceCall(friend): change the rule there. It
             * reads the friend LIVE, not `isGroup` (set once): Core can turn a contact into a bot room on the network thread
             * while this page is open. The money test below keeps `isGroup` on purpose; see its note. */
            if (SingleChatPage.canPlaceCall(friend))
            {
                Utils.sendUiCommand(this, "showCallButton", "");
            }

            /* Tell the shell that this build answers the two money composes: it shows Pay and Request only with these
             * capabilities. The test is the SAME as the callee's (SPayments.handleSendRequest refuses, with a native alert,
             * a bot, a peer of another type than Normal, and a contact that is not approved or not in
             * FriendState.Approved), so the actions are there only when the send can really happen; a contact whose
             * request is not accepted yet gets none.
             * This test and the call test above are DIFFERENT on purpose (`friend.approved`, `type == FriendType.Normal`):
             * each mirrors its own callee. For money an unknown FriendType fails CLOSED. Do not relax this to `!isGroup`. */
            if (!isGroup
                && friend != null
                && !friend.bot
                && friend.type == FriendType.Normal
                && friend.approved
                && friend.state == FriendState.Approved)
            {
                // + moments: the first-payment moment (switch SpixiFlags.S17Moments)
                Utils.sendUiCommand(this, "setCaps", "composeSend,composeRequest" + (SpixiFlags.S17Moments ? ",moments" : "") + ",requestAnswer");
                SMoments.pushTo(this);
            }

            if (isGroup)
            {
                // Group info: the meta data and the full roster. A blind group hides its participants (Utils.hidesParticipants).
                bool blind = Utils.hidesParticipants(friend);
                bool amAdmin = friend.metaData.botInfo != null && friend.metaData.botInfo.admin;
                bool notifications = friend.metaData.botInfo == null || friend.metaData.botInfo.sendNotification;
                /* The owner's address reveals an identity: NEVER sent for a blind group, and never for a bot room, where
                 * getOwner() is only the first roster entry that we happened to learn (the 500-entry cap reshuffles it). */
                bool blindGroup = friend.type != FriendType.Group || blind;
                string owner = "";
                if (!blindGroup)
                {
                    try { owner = friend.users.getOwner()?.ToString() ?? ""; } catch { }
                }
                // MY OWN owner status is pushed for a blind group too: it shows only my own identity to my own UI. It is made
                // from the raw owner address, NOT from the masked `owner` string above.
                // GROUPS only: in a bot room getOwner() is not reliable (see above), and a member could read a false "You are
                // the owner".
                bool amOwner = SContacts.amOwner(friend);
                Utils.sendUiCommand(this, "setGroupInfo",
                    friend.users.contacts.Count.ToString(),
                    blind ? "1" : "0",
                    amAdmin ? "1" : "0",
                    notifications ? "1" : "0",
                    owner,
                    friend.type == FriendType.Group ? "group" : "bot",   // the kind of surface
                    amOwner ? "1" : "0");
                /* PRESENT BEFORE THE ROSTER. loadMembers reads a file and encodes a base64 picture for each member (a bot room
                 * has up to 500), so the page is presented first and the roster leaves this turn of the UI thread.
                 * It must be Dispatcher.Dispatch, which always posts: MainThread.BeginInvokeOnMainThread runs INLINE on the
                 * main thread, and then no frame is drawn before the roster is done.
                 * deferPreloadReady is NOT set, on purpose: the base handler (SpixiContentPage.webViewNavigating) still presents
                 * a page that never reaches this line, and presentPreload runs one time only, so the second call does nothing.
                 * The member COUNT goes with setGroupInfo above; the shell paints from its own state, so the order of the
                 * roster against setAddress and updateScreen does not matter.
                 * Only for a push of this page with revealDelayMs: 0 (HomePage, SingleChatPage). ContactNewPage keeps the
                 * default reveal delay: there the reveal waits first, and the pushes of onLoad can run ahead of it.
                 * The measurements are in docs/cdperf-2026-08-29-android.md. Before a change here measure the time to the
                 * ROSTER too, not only the time to the presented page. */
                signalPreloadReady();
                Dispatcher.Dispatch(() =>
                {
                    // The page can be disposed between the post and this run.
                    if (isDisposed)
                    {
                        return;
                    }
                    loadMembers(blind);
                });
            }

            Utils.sendUiCommand(this, "setAddress", friend.walletAddress.ToString());

            /* The mute of a 1:1 contact is a LOCAL preference of this device: a 1:1 contact has no botInfo, and the mute tells
             * the sender nothing. A group or bot room carries its own value in setGroupInfo.
             * The READ test here must be the WRITE test of the two notification verbs (`botInfo != null`, not `isGroup`): a
             * room whose BotInfo has not arrived yet is muted locally, and the shell must show that. */
            if (friend.metaData == null || friend.metaData.botInfo == null)
            {
                Utils.sendUiCommand(this, "setContactNotifications",
                    SNotificationPrefs.isContactMuted(friend.walletAddress.ToString()) ? "0" : "1");
            }

            lock (pageHas) { pageHas.clear(); }   // a new document; here, AFTER setAddress: the page reads the name against the address
            updateScreen();
        }

        /* The full roster of the group surface, in chunks: 24 members (the frame batch of the shell), then
         * Dispatcher.Dispatch, so that a frame can be drawn after each chunk. The list is copied under the roster's lock,
         * and a newer loadMembers makes an older chain stop (membersLoadSeq): the clearMembers of a reload must never
         * interleave with the addMember calls of the chain before it. */
        private int membersLoadSeq = 0;
        private const int membersChunk = 24;

        private void loadMembers(bool blind)
        {
            Utils.sendUiCommand(this, "clearMembers");
            int seq = ++membersLoadSeq;
            // The LOCAL user is a participant too, but has no participant nick and no stored contact avatar: both come from
            // localStorage.
            Address selfAddress = IxianHandler.getWalletStorage().getPrimaryAddress();
            var contacts = friend.users.contacts;
            List<KeyValuePair<Address, BotContact>> entries = new List<KeyValuePair<Address, BotContact>>(contacts.Count);
            // BotUsers writes the WHOLE roster to disk while it holds this lock, so this copy can wait on the UI thread for
            // one such write (it would not, if Ixian-Core wrote outside the lock). A copy WITHOUT the lock would be a data race.
            lock (contacts)
            {
                foreach (var contact in contacts)
                {
                    entries.Add(contact);
                }
            }
            loadMembersChunk(entries, 0, blind, seq, selfAddress);
        }

        private void loadMembersChunk(List<KeyValuePair<Address, BotContact>> entries, int start, bool blind, int seq, Address selfAddress)
        {
            if (isDisposed || seq != membersLoadSeq)
            {
                return;   // page gone, or a newer loadMembers owns the surface
            }
            int end = Math.Min(start + membersChunk, entries.Count);
            for (int idx = start; idx < end; idx++)
            {
                var contact = entries[idx];
                var contactAddress = contact.Key;
                bool isSelf = selfAddress != null && contactAddress.SequenceEqual(selfAddress);
                string address = contactAddress.ToString();
                string? avatar = IxianHandler.localStorage.getAvatarPath(address);
                if (avatar == null && isSelf)
                {
                    avatar = IxianHandler.localStorage.getOwnAvatarPath();
                }
                if (avatar == null)
                {
                    avatar = "img/spixiavatar.png";
                }
                avatar = Utils.imageToDataUri(avatar);
                // The nick: the participant's own, else the nickname of the local contact; my own row falls back to MY nickname.
                string nick = SMemberName.of(friend, contact.Value.getNick());
                if (string.IsNullOrEmpty(nick))
                {
                    if (isSelf)
                    {
                        nick = IxianHandler.localStorage.nickname;
                    }
                    else
                    {
                        var local_fr = FriendList.getFriend(contactAddress);
                        if (local_fr != null)
                        {
                            nick = local_fr.nickname;
                        }
                    }
                }
                if (blind)
                {
                    if (string.IsNullOrEmpty(nick))
                    {
                        nick = "x" + contactAddress.ToString();
                    }
                    address = "[Unknown]";
                }
                // The last argument is the relation ("" on a blind row: no hint of an identity).
                Utils.sendUiCommand(this, "addMember", address, nick, avatar, contact.Value.getPrimaryRole().ToString(), blind ? "" : contactRelationFor(contactAddress));
            }
            if (end < entries.Count)
            {
                Dispatcher.Dispatch(() =>
                {
                    loadMembersChunk(entries, end, blind, seq, selfAddress);
                });
            }
        }

        private void onNavigating(object sender, WebNavigatingEventArgs e)
        {
            string current_url = HttpUtility.UrlDecode(e.Url);
            /* CANCEL FIRST: a branch that throws must not leave the navigation for the WebView to load (Android would then
             * load "ixian:leave" as a page). The one real navigation, the shell's own file: load, is allowed again at the
             * tail. An unknown ixian: word stays on the page too. */
            e.Cancel = true;

            if (onNavigatingGlobal(current_url))
            {
                e.Cancel = true;
                return;
            }

            if (current_url.Equals("ixian:onload", StringComparison.Ordinal))
            {
                onLoad();
            }
            else if (current_url.StartsWith("ixian:cdoverlay:", StringComparison.Ordinal))
            {
                // The shell tells its overlay state (a sheet, the modal), so that the hardware back can be sent INTO the shell.
                // A display state only.
                shellOverlayOpen = current_url.EndsWith(":1", StringComparison.Ordinal);
            }
            else if (SAgentChat.onVerb(current_url, this, friend, ref agentPushed)) { } else if (current_url.Equals("ixian:back", StringComparison.Ordinal))
            {
                popPageAsync();
            }
            else if (current_url.StartsWith("ixian:removecontact:", StringComparison.Ordinal))
            {
                askRemoveContact(current_url.Substring("ixian:removecontact:".Length).Trim());
            }
            else if (current_url.Equals("ixian:removehistory", StringComparison.Ordinal))
            {
                askRemoveHistory();
            }
            else if (current_url.Equals("ixian:groupPhoto", StringComparison.Ordinal))
            {
                onGroupPhoto();   // the owner changes the picture of the group
            }
            else if (current_url.StartsWith("ixian:openChat:", StringComparison.Ordinal))
            {
                openSharedGroupChat(current_url.Substring("ixian:openChat:".Length).Trim());
            }
            else if (current_url.Equals("ixian:sharedItems", StringComparison.Ordinal))
            {
                pushSharedItems();   // the scan after a delete uses it too
            }
            else if (current_url.StartsWith("ixian:sharedShow:", StringComparison.Ordinal))
            {
                showSharedItemInChat(current_url.Substring("ixian:sharedShow:".Length));
            }
            else if (current_url.StartsWith("ixian:sharedOpen:", StringComparison.Ordinal))
            {
                openSharedItem(current_url.Substring("ixian:sharedOpen:".Length));
            }
            else if (current_url.Equals("ixian:sharedGroups", StringComparison.Ordinal))
            {
                pushSharedGroups();
            }
            else if (current_url.StartsWith("ixian:sharedView:", StringComparison.Ordinal))
            {
                viewSharedItem(current_url.Substring("ixian:sharedView:".Length));
            }
            else if (current_url.StartsWith("ixian:sharedDeleteLocal:", StringComparison.Ordinal))
            {
                deleteSharedItemLocal(current_url.Substring("ixian:sharedDeleteLocal:".Length));
            }
            else if (current_url.StartsWith("ixian:sharedShowInDownloads:", StringComparison.Ordinal))
            {
                showSharedItemInDownloads(current_url.Substring("ixian:sharedShowInDownloads:".Length));
            }
            /* The three money verbs are the SAME verbs that SingleChatPage answers, all with `<addr>:<amount>` and all in
             * SPayments: signSend (a native confirm, then sign), feeQuery (a quote only, spends nothing), sendrequest (a
             * chat MESSAGE, no signing). The WebView composes the INTENT only. */
            else if (current_url.StartsWith("ixian:signSend:", StringComparison.Ordinal))
            {
                SPayments.handleSignSend(this, current_url.Substring("ixian:signSend:".Length), friend.walletAddress);   // this page pays its own contact only
            }
            else if (current_url.StartsWith("ixian:feeQuery:", StringComparison.Ordinal))
            {
                SPayments.handleFeeQuery(this, current_url.Substring("ixian:feeQuery:".Length));
            }
            else if (current_url.StartsWith("ixian:sendrequest:", StringComparison.Ordinal))
            {
                SPayments.handleSendRequest(this, friend, current_url.Substring("ixian:sendrequest:".Length));
            }
            else if (current_url.Equals("ixian:call", StringComparison.Ordinal))
            {
                placeCall();
            }
            else if (current_url.Equals("ixian:chat", StringComparison.Ordinal))
            {
                openOwnChat();
            }
            else if (current_url.Equals("ixian:leave", StringComparison.Ordinal))   // the whole word: an "ixian:leave…" word of a later shell must not count as "leave"
            {
                askLeave();
            }
            else if (current_url.StartsWith("ixian:enableNotifications"))
            {
                enableNotifications();
            }
            else if (current_url.StartsWith("ixian:disableNotifications"))
            {
                disableNotifications();
            }
            else if (current_url.StartsWith("ixian:sendContactRequest:"))
            {
                // "Add contact" of the member sheet: the same guarded path that SingleChatPage uses
                // (SpixiContentPage.sendContactRequestGuarded).
                sendContactRequestGuarded(current_url.Substring("ixian:sendContactRequest:".Length));
            }
            else if (current_url.StartsWith("ixian:kick:"))
            {
                askKick(current_url.Substring("ixian:kick:".Length));
            }
            else if (current_url.StartsWith("ixian:ban:"))
            {
                askBan(current_url.Substring("ixian:ban:".Length));
            }
            else if (current_url.Contains("ixian:txdetails:"))
            {
                openTransaction(current_url);
            }else if(current_url.Contains("ixian:userdefinednick:"))
            {
                onUserDefinedNick(current_url);
            }
            else if (current_url.Trim().StartsWith("file:", StringComparison.OrdinalIgnoreCase))
            {
                // allow normal navigation only for local files
                e.Cancel = false;
                return;
            }
            e.Cancel = true;

        }

        /* The same verb as the chats row (HomePage.onRemoveContactFor), and removeContactNow calls the same helper
         * (SContacts.removeContact): one way to remove a contact. The argument is the leave flag alone ("1" = also leave
         * the groups that we share): this page IS one contact. */
        private void askRemoveContact(string leaveArg)
        {
            // A Cancel answers removeContactResult(<addr>, "cancelled"), so the sheet puts the contact back with no error.
            if (SafetyRules.needsConfirm(SpixiFlags.NativeConfirm, SafetyRules.ConfirmVerb.RemoveContact))
            {
                // with the leave flag the native text also says how many shared groups go too (two list entries a group)
                int alsoLeave = 0;
                if (leaveArg == "1" && !friend.bot && friend.type != FriendType.Group)
                {
                    try { alsoLeave = SContacts.sharedGroups(friend).Count / 2; } catch (Exception) { alsoLeave = 0; }
                }
                confirmThen(SafetyRules.ConfirmVerb.RemoveContact, "removeContactResult", () => removeContactNow(leaveArg), alsoLeaveGroups: alsoLeave);
            }
            else
            {
                removeContactNow(leaveArg);
            }
        }

        private void askRemoveHistory()
        {
            if (SafetyRules.needsConfirm(SpixiFlags.NativeConfirm, SafetyRules.ConfirmVerb.RemoveHistory))
            {
                confirmThen(SafetyRules.ConfirmVerb.RemoveHistory, "removeHistoryResult", onRemoveHistory);
            }
            else
            {
                onRemoveHistory();
            }
        }

        // A shared-group row opens the conversation of that group: close this page first, then the host's onChat. The
        // token comes from the page: it is parsed with care, and an unknown address does nothing.
        private void openSharedGroupChat(string target)
        {
            try
            {
                Address targetAddr = new Address(target);
                Friend? targetFriend = FriendList.getFriend(targetAddr);
                if (targetFriend != null)
                {
                    /* Android, full screen, a chat open under this page: this page is not closed now. The group chat is loaded
                     * above it, shown only when it is drawn, and this page and the old chat close together at that moment
                     * (SpixiContentPage.rideNextChatSwap: true = it took that work, and it closes this page itself if the
                     * chat never comes). Every other case closes first and then opens. */
                    bool rides = Utils.getChatPage(targetFriend) == null
                        && SpixiContentPage.rideNextChatSwap(this, "chat:" + targetFriend.walletAddress.ToString());
                    if (!rides)
                    {
                        popPageAsync();
                    }
                    HomePage.Instance()?.onChat(targetAddr, null);
                }
            }
            catch (Exception)
            {
                Logging.warn("ixian:openChat: malformed address");   // no ex.Message — carries the token
            }
        }

        /* The five words of a shared item (sharedShow, sharedOpen, sharedView, sharedDeleteLocal, sharedShowInDownloads):
         * the WebView names an item ("<message id hex>:<link index>") and NOTHING else, and C# resolves it from its OWN
         * last scan (SharedItems.resolve). This one, "Show in chat", opens the conversation AT the message: no file or
         * link is opened, nothing is fetched or deleted. */
        private void showSharedItemInChat(string token)
        {
            SharedItem? item = SharedItems.resolve(friend, token);
            if (item == null)
            {
                Logging.warn("ixian:sharedShow: no such item (len=" + token.Length + ")");
            }
            else
            {
                showInChat(item);
            }
        }

        /* A link opens through the external-link gate (the shell showed the address and asked first); a FILE with a
         * local copy that C# resolved opens; everything else (media, a file that is not on this device) opens the
         * conversation AT the message. */
        private void openSharedItem(string token)
        {
            SharedItem? item = SharedItems.resolve(friend, token);
            if (item == null)
            {
                Logging.warn("ixian:sharedOpen: no such item (len=" + token.Length + ")");
            }
            else if (item.kind == "link")
            {
                Utils.openExternal(item.url);
            }
            else if (item.kind == "file" && item.path != null && System.IO.File.Exists(item.path))
            {
                try
                {
                    if (item.message != null) FileMatch.opened(item.message, item.path); SFileOperations.open(item.path);
                }
                catch (Exception ex)
                {
                    Logging.warn("ixian:sharedOpen: the file did not open (" + ex.GetType().Name + ")");   // the type only
                }
            }
            else
            {
                showInChat(item);
            }
        }

        // The 1:1 strip "groups you are both in": read-only, name / address pairs (the shell renders them as text). The
        // same list that the remove-contact sheet shows.
        private void pushSharedGroups()
        {
            try
            {
                List<string> args = new List<string> { friend.walletAddress.ToString() };
                args.AddRange(SContacts.sharedGroups(friend));
                Utils.sendUiCommand(this, "setSharedGroups", args.ToArray());
            }
            catch (Exception ex)
            {
                Logging.warn("ixian:sharedGroups: " + ex.GetType().Name);   // no ex.Message: it can carry contact addresses
            }
        }

        /* A tap on a MEDIA tile with a local copy opens the in-app viewer. C# takes ITS path (SharedItems.localPathOf)
         * and makes the viewer image OFF the UI thread (ViewerImage: a type sniff, a 20 MB cap, a bounded decode, one at
         * a time). The answer is ONE push viewerImage(<the token>, <data:image/jpeg;base64,…> | ""); the token is echoed
         * only when it has the item grammar (ViewerRules.isItemToken), never a path or a name. A page that is gone pushes
         * nothing. Any failure = "" (the shell keeps the thumbnail and says so). */
        private void viewSharedItem(string token)
        {
            if (!ViewerRules.isItemToken(token))
            {
                Logging.warn("ixian:sharedView: malformed token (len=" + token.Length + ")");
            }
            else
            {
                SharedItem? item = SharedItems.resolve(friend, token);
                if (item == null)
                {
                    Logging.warn("ixian:sharedView: no such item (len=" + token.Length + ")");
                }
                ContactDetails page = this;
                viewerLatest = token;   // the latest tap wins: an older tap that still waits decodes and pushes nothing
                System.Threading.Tasks.Task.Run(async () =>
                {
                    Func<bool> stillWanted = () => token == page.viewerLatest && !page.isDisposed;
                    /* The path is resolved FRESH at tap time from the message (localPathOf), never taken from the last scan: a
                     * delete and a download of the same name from another sender can have reused that path. */
                    string? path = item != null && item.message != null && ViewerRules.mayView(item.kind, item.path != null)
                        ? SharedItems.localPathOf(item.message) : null;
                    string uri = path != null ? (await ViewerImage.dataUriOfAsync(path, stillWanted) ?? "") : "";
                    if (!stillWanted())
                    {
                        return;
                    }
                    MainThread.BeginInvokeOnMainThread(() =>
                    {
                        if (!stillWanted())   // read AGAIN on the main thread: a history delete (viewerLatest = null) or a newer tap can have come while this push waited
                        {
                            return;
                        }
                        Utils.sendUiCommand(page, "viewerImage", token, uri);
                    });
                });
            }
        }

        /* "Delete from this device" of a shared item's long-press sheet (the shell asked first). Deletes ONLY the local
         * copy of a RECEIVED file inside the Downloads root that is still this message's file (SharedItems.deleteLocal,
         * ViewerRules.mayDeleteLocal); a SENT file (the picker's original) is never deleted. After the delete, and after
         * a refusal too, a new scan (off the UI thread) and ONE setSharedItems push (on the main thread). The message
         * itself stays. On a failure the log gets the exception TYPE only. */
        private void deleteSharedItemLocal(string token)
        {
            SharedItem? item = SharedItems.resolve(friend, token);
            if (item == null)
            {
                Logging.warn("ixian:sharedDeleteLocal: no such item (len=" + token.Length + ")");
            }
            else
            {
                Friend scanned = friend;
                ContactDetails page = this;
                bool deleted = false;   // set on the task, read on the main thread below (after the scan)
                int scanToken = sharedScanGate.begin();   // only the LATEST scan of the page pushes
                System.Threading.Tasks.Task.Run(() =>
                {
                    try
                    {
                        if (!SharedItems.deleteLocal(item))
                        {
                            Logging.warn("ixian:sharedDeleteLocal: refused");   // a fixed word — no path, name or id
                        }
                        else
                        {
                            deleted = true;
                        }
                        if (deleted) { ChatMediaStore.deleteSource(item.path); }   // the FILE left this device (the message stays): what was kept from that path goes too (never throws)
                        List<SharedItem> items = page.p1NoteShared(SharedItems.scan(scanned, remember: false));   // p1NoteShared: the temporary probe at the head of the class; the cache is written below, behind the gate
                        string json = SharedItems.toJson(items);
                        MainThread.BeginInvokeOnMainThread(() =>
                        {
                            /* The OPEN chat learns of the delete: its page (Utils.getChatPage), if there is one, pushes THIS row again
                             * through refreshFileRow, so the shell drops the preview and draws "… deleted from this device". ONLY a row
                             * that the page already holds (the scan reads far more rows than the chat loads; a row from outside its
                             * window would be CREATED there), with no effect on the read status (SingleChatPage.fileRowsShown).
                             * Main thread: getChatPage walks the navigation stack. */
                            if (deleted && item.message != null)
                            {
                                try
                                {
                                    Utils.getChatPage(scanned)?.refreshFileRow(item.message, item.channel);
                                }
                                catch (Exception ex)
                                {
                                    Logging.warn("ixian:sharedDeleteLocal: chat row " + ex.GetType().Name);   // the type only
                                }
                            }
                            if (page.isDisposed || !page.sharedScanGate.isLatest(scanToken))   // an older scan never paints over a newer one (the scan after a history delete)
                            {
                                return;
                            }
                            SharedItems.remember(scanned, items);   // the cache = the list of this push, written only after the gate
                            Utils.sendUiCommand(page, "setSharedItems", json);
                        });
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("ixian:sharedDeleteLocal: " + ex.GetType().Name);   // the type only
                    }
                });
            }
        }

        /* "Show in Downloads": for a RECEIVED file with a local copy in the Downloads root, opens the Downloads screen
         * (DownloadsPage, its own WebView) with that row highlighted. The highlight key is the list's own row key: the
         * stored file NAME, never a path. */
        private void showSharedItemInDownloads(string token)
        {
            SharedItem? item = SharedItems.resolve(friend, token);
            string? name = SharedItems.downloadsNameOf(item);
            if (name == null)
            {
                Logging.warn("ixian:sharedShowInDownloads: not in Downloads (len=" + token.Length + ")");
            }
            else
            {
                pushPageLoaded(DownloadsPage.create(name));   // a centred dialog on desktop
            }
        }

        /* The same VoIPManager entry that the chat header uses. 1:1 ONLY, and the test stands here as well as in the
         * shell: a contact can be removed, leave the Approved state or become a bot room between the push of the
         * button and the tap. NO hang-up branch, on purpose: this row says "Call", and it must not end another live
         * call. A call is ended from the call screen. */
        private void placeCall()
        {
            if (SingleChatPage.canPlaceCall(friend) && !VoIPManager.isInitiated())
            {
                VoIPManager.initiateCall(friend);
            }
            else
            {
                /* NO push to the shell here, on purpose: Utils.sendUiCommand emits the command name as a BARE GLOBAL, and
                 * contact_details.html defines no handler for a refusal, so the call would throw in the WebView. Log
                 * only. */
                Logging.warn("Call refused: this contact cannot be called, or a call is already in progress.");
            }
        }

        private void openOwnChat()
        {
            if (customChatBtn)
            {
                popPageAsync();
                return;
            }
            else
            {
                popPageAsync();
                HomePage.Instance()?.onChat(friend.walletAddress, null);
            }
        }

        // Leave a group or a bot room, as SingleChatPage's ixian:leave does.
        private void askLeave()
        {
            if (friend.bot || friend.type == FriendType.Group)
            {
                if (SafetyRules.needsConfirm(SpixiFlags.NativeConfirm, SafetyRules.ConfirmVerb.Leave))
                {
                    confirmThen(SafetyRules.ConfirmVerb.Leave, "leaveGroupResult", leaveRoomNow);
                }
                else
                {
                    leaveRoomNow();
                }
            }
        }

        private void enableNotifications()
        {
            // A room that has its BotInfo: store the value and tell the bot. onLoad reads by the same test of botInfo.
            if (friend.metaData.botInfo != null)
            {
                friend.metaData.botInfo.sendNotification = true;
                friend.saveMetaData();
                StreamProcessor.sendBotAction(friend, SpixiBotActionCode.enableNotifications, new byte[1] { 1 }, 0, true);
            }
            else
            {
                // No BotInfo (a 1:1 contact, or a room that has not got it yet): the local mute. Nothing is sent to the peer.
                SNotificationPrefs.setContactMuted(friend.walletAddress.ToString(), false);
            }
            // Tell the chats list, so that its row shows the new state at once.
            UIHelpers.shouldRefreshContacts = true;
        }

        private void disableNotifications()
        {
            if (friend.metaData.botInfo != null)
            {
                friend.metaData.botInfo.sendNotification = false;
                friend.saveMetaData();
                StreamProcessor.sendBotAction(friend, SpixiBotActionCode.enableNotifications, new byte[1] { 0 }, 0, true);
            }
            else
            {
                // No BotInfo: the local mute, as in enableNotifications.
                SNotificationPrefs.setContactMuted(friend.walletAddress.ToString(), true);
            }
            // Tell the chats list, so that its row shows the new state at once.
            UIHelpers.shouldRefreshContacts = true;
        }

        // The address of a member, as the page sent it; kickNow parses it.
        private void askKick(string kickArg)
        {
            if (SafetyRules.needsConfirm(SpixiFlags.NativeConfirm, SafetyRules.ConfirmVerb.Kick))
            {
                confirmMember(SafetyRules.ConfirmVerb.Kick, kickArg, () => kickNow(kickArg));
            }
            else
            {
                kickNow(kickArg);
            }
        }

        private void askBan(string banArg)
        {
            if (SafetyRules.needsConfirm(SpixiFlags.NativeConfirm, SafetyRules.ConfirmVerb.Ban))
            {
                confirmMember(SafetyRules.ConfirmVerb.Ban, banArg, () => banNow(banArg));
            }
            else
            {
                banNow(banArg);
            }
        }

        private void openTransaction(string current_url)
        {
            string[] split = current_url.Split(new string[] { "ixian:txdetails:" }, StringSplitOptions.None);
            byte[] id = Transaction.txIdLegacyToV8(split[1]);

            var activity = Node.activityStorage.getActivityById(id, null, true);
            if (activity == null)
            {
                return;
            }

            hostNav.PushAsync(new WalletSentPage(activity.transaction), Config.defaultXamarinAnimations);
        }

        private void onUserDefinedNick(string current_url)
        {
            string[] split = current_url.Split(new string[] { "ixian:userdefinednick:" }, StringSplitOptions.None);
            string nick = split[1];
            friend.setUserDefinedNick(nick);
            UIHelpers.shouldRefreshContacts = true;   // the name stands in the directory, in this chat's row and in the rows of the groups
            lock (pageHas) { pageHas.forget("name"); }   // the page waits for the name, also when it is the same one
        }

        /* The work of ixian:removecontact (after the native confirm, when the switch asks for one). */
        private void removeContactNow(string leaveArg)
        {
            bool leaveShared = leaveArg == "1";
            List<string> removeBlockers = new List<string>();
            string removeStatus = "fail";
            try
            {
                removeStatus = SContacts.removeContact(friend, leaveShared, out removeBlockers);
            }
            catch (Exception ex)
            {
                // no ex.Message: it can carry the address of a group
                Logging.error("ixian:removecontact failed: " + ex.GetType().Name);
            }
            try
            {
                List<string> args = new List<string> { friend.walletAddress.ToString(), removeStatus };
                args.AddRange(removeBlockers);   // name/address pairs on "blocked" — each arg transport-escaped
                Utils.sendUiCommand(this, "removeContactResult", args.ToArray());
            }
            catch (Exception) { }
            if (removeStatus == "ok" || removeStatus == "left")
            {
                UIHelpers.shouldRefreshContacts = true;
                popToRootAsync();
                var homePage = HomePage.Instance();
                homePage?.removeDetailContent();
                // Redraw the chats list NOW: the 2 s tick alone would leave the row of the removed contact on the screen for
                // up to two seconds. updateScreen() tests the flag itself.
                homePage?.updateScreen();
            }
        }

        /* The work of ixian:leave (a group or a bot room). */
        private void leaveRoomNow()
        {
            /* The [CRASHDIAG] lines: each step logs BEFORE it runs, so the last line in ixian.log shows where a crash was.
             * No address in any line. One flush before the navigation work and one in the posted marker, not more:
             * Logging.flush waits on the UI thread with no limit. "dispatched", not "done": popToRootAsync and the alert do their
             * work on LATER turns of the main thread; the posted marker stands behind the first of them. */
            IXICore.Meta.Logging.info("[CRASHDIAG] leave: start (bot=" + friend.bot + ")");
            /* One way to leave a group or a bot room: SContacts.leaveGroup (sendLeave, then removeFriend at once). It
             * answers whether the LOCAL record went. False = the record stays, so the page must not close and must not
             * say "Contact deleted". A throw is taken as false: the page says an error and stays, although the record
             * can be gone already. */
            bool left = false;
            try
            {
                left = SContacts.leaveGroup(friend);
            }
            catch (Exception)
            {
                Logging.error("ixian:leave failed");   // no ex.Message — Core formats the address into its text
            }
            if (!left)
            {
                IXICore.Meta.Logging.info("[CRASHDIAG] leave: refused, staying on the page");
                IXICore.Meta.Logging.flush();
                // Generic strings: the dictionary has no leave-failure text.
                displaySpixiAlert(SpixiLocalization._SL("global-dialog-error"), SpixiLocalization._SL("settings-deleted-error-text"), SpixiLocalization._SL("global-dialog-ok"));
            }
            else
            {
                IXICore.Meta.Logging.info("[CRASHDIAG] leave: sent, presenting the alert");
                /* Tell the shell that the room is gone, so that it drops what its localStorage keeps for this address
                 * (the unsent draft, the keys of this conversation, the address in spixi.pins). HomePage.onLeaveGroupFor
                 * sends the same command.
                 * ORDER: sendUiCommand queues the script before popToRootAsync queues the teardown, so it runs on a
                 * live WebView. SUCCESS ONLY: a refused leave keeps the record, so the local data must stay. */
                try { Utils.sendUiCommand(this, "leaveGroupResult", friend.walletAddress.ToString(), "left"); } catch (Exception) { }
                displaySpixiAlert(SpixiLocalization._SL("contact-details-removedcontact-title"), SpixiLocalization._SL("contact-details-removedcontact-text"), SpixiLocalization._SL("global-dialog-ok"));
                IXICore.Meta.Logging.info("[CRASHDIAG] leave: popping to root");
                IXICore.Meta.Logging.flush();
                popToRootAsync();
                HomePage.Instance()?.removeDetailContent();
                IXICore.Meta.Logging.info("[CRASHDIAG] leave: teardown dispatched");
                MainThread.BeginInvokeOnMainThread(() =>
                {
                    IXICore.Meta.Logging.info("[CRASHDIAG] leave: first async nav turn drained");
                    IXICore.Meta.Logging.flush();
                });
            }
        }

        /* The work of ixian:kick; the argument is the text after the word. */
        private void kickNow(string verbArg)
        {
            // The address comes from the WebView: a malformed or masked one must never throw out of this method (it runs
            // from onNavigating, or after the native confirm).
            string str_address = verbArg;
            try
            {
                StreamProcessor.sendBotAction(friend, SpixiBotActionCode.kickUser, new Address(str_address).addressWithChecksum, 0, true);
                displaySpixiAlert(String.Format(SpixiLocalization._SL("chat-modal-kicked-title"), str_address), String.Format(SpixiLocalization._SL("chat-modal-kicked-body"), str_address), SpixiLocalization._SL("global-dialog-ok"));
            }
            catch (Exception ex)
            {
                // no ex.Message: the Address constructor of Ixian-Core puts the whole token into its exception text
                Logging.warn("kick: invalid address payload: " + ex.GetType().Name);
            }
        }

        /* The work of ixian:ban; the argument is the text after the word. */
        private void banNow(string verbArg)
        {
            string str_address = verbArg;
            try
            {
                StreamProcessor.sendBotAction(friend, SpixiBotActionCode.banUser, new Address(str_address).addressWithChecksum, 0, true);
                displaySpixiAlert(String.Format(SpixiLocalization._SL("chat-modal-banned-title"), str_address), String.Format(SpixiLocalization._SL("chat-modal-banned-body"), str_address), SpixiLocalization._SL("global-dialog-ok"));
            }
            catch (Exception ex)
            {
                Logging.warn("ban: invalid address payload: " + ex.GetType().Name);   // no ex.Message: it carries the token
            }
        }

        /** Runs `act` only after a native OK (SConfirm). Each caller tests the switch first (SafetyRules.needsConfirm
         *  with SpixiFlags.NativeConfirm): with the switch off the work runs at once. Every other answer of
         *  SConfirm.askAsync (Cancel, another dialog open, a dialog error, an OK that came too fast, the app lock) is a
         *  cancel: `cancelPush` (when given) answers (<this contact's address>, "cancelled") through the result push that
         *  the verb already has, so the shell puts its row back with no error, and `onCancel` (when given) runs. The dialog
         *  names the contact or room by its nickname, or by `name` (a member) with `fallback` (its address);
         *  `alsoLeaveGroups` > 0 adds the count of shared groups to the text. */
        private async void confirmThen(SafetyRules.ConfirmVerb verb, string? cancelPush, Action act, string? name = null, string? fallback = null, Action? onCancel = null, int alsoLeaveGroups = 0)
        {
            try
            {
                string who = name ?? friend.nickname;
                // with no nickname the dialog names the contact or room by its address
                var t = SConfirm.textsFor(verb, who, fallback ?? friend.walletAddress.ToString(), alsoLeaveGroups, SContacts.amOwner(friend));
                if (!await SConfirm.askAsync(this, verb, t.title, t.text, t.ok))
                {
                    if (cancelPush != null)
                    {
                        try { Utils.sendUiCommand(this, cancelPush, friend.walletAddress.ToString(), SafetyRules.CancelledStatus); } catch (Exception) { }
                    }
                    if (onCancel != null)
                    {
                        try { onCancel(); } catch (Exception) { }
                    }
                    return;
                }
                act();
            }
            catch (Exception ex)
            {
                Logging.error("[CONFIRM] " + SafetyRules.verbWord(verb) + " failed (" + ex.GetType().Name + ")");
            }
        }

        /** Kick and ban parse the member's address FIRST: a malformed one gets the fixed warn line and NO dialog (a page
         *  cannot put its own text into a native dialog). The dialog names the member by the declared nick, else by the
         *  PARSED address. A Cancel sends the roster again, because the member sheet removed the row when it sent the verb. */
        private void confirmMember(SafetyRules.ConfirmVerb verb, string strAddress, Action act)
        {
            Address a;
            try
            {
                a = new Address(strAddress);
            }
            catch (Exception ex)
            {
                Logging.warn(SafetyRules.verbWord(verb) + ": invalid address payload: " + ex.GetType().Name);
                return;
            }
            string nick = "";
            try
            {
                if (friend.users != null && friend.users.hasUser(a))
                {
                    nick = SMemberName.of(friend, a);
                }
            }
            catch (Exception)
            {
            }
            confirmThen(verb, null, act, nick, a.ToString(), () =>
            {
                if (friend.users != null && !isDisposed)
                {
                    loadMembers(Utils.hidesParticipants(friend));
                }
            });
        }

        /* "Delete history" has one body, SContacts.removeHistory (the chats list uses it too): it deletes the history and
         * what this device keeps for it, and repaints an OPEN conversation. Then this page tells its own shell and scans
         * its shared items again: a pane that stays open (chat info beside the chat) must not go on showing the deleted
         * media and files. */
        private void onRemoveHistory()
        {
            if (SContacts.removeHistory(friend))
            {
                viewerLatest = null;   // a viewer decode of the deleted history that still runs pushes nothing (stillWanted reads it)
                SharedItems.remember(friend, new List<SharedItem>());   // the cache is emptied at the delete: resolve() answers no token of the deleted history before the push of the new scan
                /* Tell the shell that the conversation is gone on disk, so that it drops the unsent draft and the keys of
                 * this conversation in its localStorage. HomePage.onRemoveHistoryFor sends the same command. "history",
                 * not "contact": the CONTACT stays, so the shell keeps the two keys of the state of the contact (hidereq,
                 * hsstage) and the pin. This page does not close here, so the WebView is live. */
                try { Utils.sendUiCommand(this, "removeHistoryResult", friend.walletAddress.ToString(), "ok"); } catch (Exception) { }
                pushSharedItems();   // the scan of the emptied history pushes []: the shared section goes
                displaySpixiAlert(SpixiLocalization._SL("contact-details-deletedhistory-title"), SpixiLocalization._SL("contact-details-deletedhistory-text"), SpixiLocalization._SL("global-dialog-ok"));
            }
        }

        /* The shared media, files and links of this conversation: 1:1 and groups; a bot room gets no answer, and the shell
         * keeps the section hidden. The scan reads the history from disk, so it runs OFF the UI thread; the answer is ONE
         * push (ids, kinds, labels, sizes, times, small data: thumbs; never a path). The first ask (ixian:sharedItems)
         * and the scan after a delete share this body. Each scan takes a token BEFORE its task; on the main thread, right
         * before the push, only the LATEST scan of a live page pushes (SharedScanGate). The scan does NOT write the cache
         * of SharedItems itself (remember: false): the push that passed the gate writes it, so resolve() answers from the
         * list that the shell holds, and a slow older scan cannot bring back the items of a deleted history. */
        private void pushSharedItems()
        {
            if (!friend.bot)
            {
                Friend scanned = friend;
                ContactDetails page = this;
                int scanToken = sharedScanGate.begin();
                System.Threading.Tasks.Task.Run(() =>
                {
                    try
                    {
                        List<SharedItem> items = page.p1NoteShared(SharedItems.scan(scanned, remember: false));   // p1NoteShared: the temporary probe at the head of the class; the cache is written below, behind the gate
                        string json = SharedItems.toJson(items);
                        MainThread.BeginInvokeOnMainThread(() =>
                        {
                            if (!page.sharedScanGate.isLatest(scanToken) || page.isDisposed)
                            {
                                return;
                            }
                            SharedItems.remember(scanned, items);   // resolve() answers from the list that this push gives the shell; a scan that the gate dropped never writes it
                            Utils.sendUiCommand(page, "setSharedItems", json);
                        });
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("ixian:sharedItems: " + ex.GetType().Name);   // the type only — no path, name or address
                    }
                });
            }
        }

        /** HomePage.onRemoveHistoryFor (the "Delete chat" of the chats list) tells an OPEN chat-info page of that contact to
         *  scan again: the pane beside the chat would keep the deleted media otherwise. Never throws. */
        public void refreshSharedItemsAfterDelete()
        {
            try
            {
                viewerLatest = null;   // a viewer decode of the deleted history that still runs pushes nothing (stillWanted reads it)
                SharedItems.remember(friend, new List<SharedItem>());   // the cache is emptied at the delete; the push of the new scan writes the new list
                pushSharedItems();
            }
            catch (Exception ex)
            {
                Logging.warn("refreshSharedItemsAfterDelete: " + ex.GetType().Name);   // the type only
            }
        }

        /* The payments between this contact and me. They are read only when a payment changed since the last look (UIHelpers.transactionChanges), and
         * they go out only when a row differs from what the document has. The caller holds the lock of `pageHas`. */
        public void loadTransactions()
        {
            string changes = UIHelpers.transactionChanges + SpixiLocalization._SL("global-sent");   // taken BEFORE the read: a payment that comes meanwhile is read at the next tick. With a word of the rows: they follow the language
            if (pageHas.holds("payments read", changes))
            {
                return;
            }
            List<string[]> rows = new List<string[]>();
            foreach (var activity in Node.activityStorage.getActivitiesByAddress(friend.walletAddress, null, null, 0, true))
            {
                Transaction transaction = Node.activityStorage.getActivityById(activity.id, null, true).transaction;
                
                /* The DIRECTION (`in` | `out`) and the STATUS (`true` = Final · `false` = Pending · `unknown` · `error`) go
                 * as fixed words in the two last arguments (a new argument goes behind them, never between); the localized
                 * label is for DISPLAY only. The amount is what went between this contact and me. */
                bool outgoing = activity.type == IXICore.Activity.ActivityType.TransactionSent
                    || activity.type == IXICore.Activity.ActivityType.IxiName;
                string tx_type = SpixiLocalization._SL(outgoing ? "global-sent" : "global-received");
                // The raw Unix seconds: the shell formats the time in the language of the page.
                string time = activity.timestamp.ToString();

                string confirmed = "error";
                if (activity.status == IXICore.Activity.ActivityStatus.Final)
                {
                    confirmed = "true";
                }
                else if (activity.status == IXICore.Activity.ActivityStatus.Pending)
                {
                    confirmed = "false";
                }
                else if (activity.status == IXICore.Activity.ActivityStatus.Unknown)
                {
                    confirmed = "unknown";
                }

                IxiNumber amount = outgoing ? PaymentAmounts.sentTo(transaction, friend.walletAddress) : PaymentAmounts.of(transaction, false).amount;

                rows.Add(new[] { transaction.getTxIdString(), tx_type, time, amount.ToString(), confirmed, outgoing ? "out" : "in" });
            }
            if (pageHas.changed("payments", string.Join("\n", rows.Select(row => string.Join("\t", row)))))
            {
                Utils.sendUiCommand(this, "clearRecentActivity");
                foreach (string[] row in rows)
                {
                    Utils.sendUiCommand(this, "addPaymentActivity", row);
                }
            }
            pageHas.note("payments read", changes);
        }

        /* One picker at a time: a second tap while the picker (or the send) runs does nothing. */
        private int groupPhotoBusy = 0;

        /* The owner changes the group photo (`ixian:groupPhoto`, no arguments). Owner only: the verb of another member is
         * ignored, with a warn line. The native picker and the resize are those of the own-avatar change (960×960, quality
         * 80; a 128 px copy). No temp file and no WebView path: the bytes stay in memory, and Core stores them
         * (FriendList.setAvatar, under the group's own address). Then StreamProcessor.sendAvatar to every member that
         * is a contact of mine; the receivers accept it because it comes from the owner (GroupAvatarRule). A picture of
         * 500 000 bytes or more is refused, because every receiver drops it. Then the hero picture (`setAvatar`), the
         * header of the open chat and the chats list are pushed again. Cancel = nothing. The log names no address. */
        private void onGroupPhoto()
        {
            if (!SContacts.amOwner(friend))
            {
                Logging.warn("ixian:groupPhoto: not the group owner — ignored");
                return;
            }
            if (System.Threading.Interlocked.CompareExchange(ref groupPhotoBusy, 1, 0) != 0)
            {
                return;   // the picker is already open
            }
            _ = changeGroupPhotoAsync();
        }

        private async System.Threading.Tasks.Task changeGroupPhotoAsync()
        {
            try
            {
                var picked = await SFilePicker.PickImageAsync();
                if (picked == null || picked.stream == null)
                {
                    return;   // cancel
                }
                byte[]? full;
                // the picked stream is disposed on every path (also when CopyTo throws)
                using (System.IO.Stream src = picked.stream)
                using (System.IO.MemoryStream ms = new System.IO.MemoryStream())
                {
                    src.CopyTo(ms);
                    full = SFilePicker.ResizeImage(ms.ToArray(), 960, 960, 80);
                }
                if (full == null || full.Length == 0)
                {
                    return;
                }
                if (full.Length >= 500000)
                {
                    Logging.warn("ixian:groupPhoto: the picture is too large for the receivers — refused");
                    await displaySpixiAlert(SpixiLocalization._SL("intro-new-avatarerror-title"), "", SpixiLocalization._SL("global-dialog-ok"));
                    return;
                }
                byte[]? small = SFilePicker.ResizeImage(full, 128, 128, 100);
                if (small == null || small.Length == 0)
                {
                    return;   // no 128 px copy: no local setAvatar (it would wipe the small picture), no send
                }
                if (!SContacts.amOwner(friend))
                {
                    return;   // the roster changed while the picker was open
                }
                Address groupAddress = friend.walletAddress;
                FriendList.setAvatar(groupAddress, full, small, null);
                Friend group = friend;
                int sent = 0;
                await System.Threading.Tasks.Task.Run(() =>
                {
                    List<Address> members = new List<Address>();
                    lock (group.users.contacts)
                    {
                        foreach (var kv in group.users.contacts)
                        {
                            members.Add(kv.Key);
                        }
                    }
                    foreach (Address member in members)
                    {
                        try
                        {
                            if (IxianHandler.getWalletStorage().isMyAddress(member))
                            {
                                continue;
                            }
                            Friend? pf = FriendList.getFriend(member);
                            if (pf == null)
                            {
                                continue;   // not a contact of mine — Core's group send skips it the same way
                            }
                            StreamProcessor.sendAvatar(pf, groupAddress);
                            sent++;
                        }
                        catch (Exception ex)
                        {
                            Logging.warn("ixian:groupPhoto: a member send failed (" + ex.GetType().Name + ")");
                        }
                    }
                });
                Logging.info("ixian:groupPhoto: stored, sent to " + sent + " member(s)");
                MainThread.BeginInvokeOnMainThread(() =>
                {
                    try
                    {
                        updateScreen();
                        Utils.getChatPage(group)?.pushHeaderAvatar();
                        UIHelpers.shouldRefreshContacts = true;
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("ixian:groupPhoto: the re-push failed (" + ex.GetType().Name + ")");
                    }
                });
            }
            catch (Exception e)
            {
                Logging.warn("ixian:groupPhoto failed (" + e.GetType().Name + ")");
            }
            finally
            {
                System.Threading.Interlocked.Exchange(ref groupPhotoBusy, 0);
            }
        }

        // Each UI tick (two seconds), on a pool thread; and from onLoad.
        public override void updateScreen()
        {
            SAgentChat.push(this, friend, ref agentPushed); if (threadsTold != SThreads.any(friend)) Utils.sendUiCommand(this, "setThreads", (threadsTold = !threadsTold) ? "1" : "0");

            lock (pageHas)
            {
                try
                {
                    pushChanges();
                }
                finally
                {
                    /* A push from the main thread runs at once, before the ones that the tick has posted: an older value of the tick can then be the
                     * last one on the page. So after such a look the memory is empty, and the next tick sends each value one more time. */
                    if (!MainThread.IsMainThread)
                    {
                        ticked = true;
                    }
                    else if (ticked)
                    {
                        ticked = false;
                        pageHas.clear();
                    }
                }
            }
        }

        // The caller holds the lock of `pageHas`.
        private void pushChanges()
        {
            if (pageHas.changed("name", friend.nickname))
            {
                Utils.sendUiCommand(this, "setNickname", friend.nickname);
            }
            pushPhoto();

            // A group or bot room has no presence line and no payment list: the tick looks at the name and the picture only.
            if (isGroup)
            {
                return;
            }

            /* The state that is SHOWN (PresenceDisplay.shownOnline: Core says online, no setting hides the presence —
             * this user's own "Hide my online status" hides everybody's, a contact can hide its own —, and there is a
             * sighting of the last 150 s), and the last sighting as LOCAL Unix seconds when not
             * online ("0" = not known: nothing is shown). */
            if (PresenceDisplay.shownOnline(friend))
            {
                if (pageHas.changed("presence", "online"))
                {
                    Utils.sendUiCommand(this, "showIndicator", "true", "0");
                }
            }
            else
            {
                long minute = PresenceDisplay.lastSeenEpoch(friend) / 60;   // by the minute: the second comes from two clocks and can jump by one at each tick
                if (minute == 0 ? pageHas.changed("presence", "not known") : pageHas.due("presence", "seen " + minute, LastSeenAgainMs, DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()))
                {
                    Utils.sendUiCommand(this, "showIndicator", "false", PresenceDisplay.lastSeenArg(friend));
                }
            }

            loadTransactions();
        }

        /* The picture at full size, when the file is another one than the document has: its path, its time and its length decide, and only then it is read. A
         * read that failed gives the path back (Utils.imageToDataUri): that one is not remembered, so the next tick tries again. */
        private void pushPhoto()
        {
            string avatar = IxianHandler.localStorage.getAvatarPath(friend.walletAddress.ToString(), false, false) ?? "";
            System.IO.FileInfo? file = avatar == "" ? null : new System.IO.FileInfo(avatar);
            string photo = file?.Exists == true ? avatar + "?" + file.LastWriteTimeUtc.Ticks + "?" + file.Length : "";
            if (pageHas.holds("photo", photo))
            {
                return;
            }
            avatar = photo == "" ? "" : Utils.imageToDataUri(avatar);
            Utils.sendUiCommand(this, "setAvatar", avatar);
            if (avatar == "" || avatar.StartsWith("data:", StringComparison.Ordinal))
            {
                pageHas.note("photo", photo);
            }
        }

        protected override bool OnBackButtonPressed()
        {
            // An overlay of the shell (a sheet, the member sheet) takes the back press before the page closes. The shell
            // corrects a stale flag itself (cdBack tells its state again when nothing was open), so back cannot get stuck.
            if (shellOverlayOpen)
            {
                Utils.sendUiCommand(this, "cdBack");
                return true;
            }
            popPageAsync();

            return true;
        }
    }
}