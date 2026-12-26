using IXICore;
using IXICore.Meta;
using IXICore.SpixiBot;
using IXICore.Streaming;
using Spixi;                             // SPayments/SContacts et al. (review N-6: the #591 SSpixiCodecInfo note was stale — that symbol left this file in round 3)
using Microsoft.Maui.ApplicationModel;   // F5-2 r2 (loop A-4): the posted drained-marker breadcrumb
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using SPIXI.Lang;
using SPIXI.Meta;
using SPIXI.VoIP;                        // ★ #591: the Call action delegates to VoIPManager
using System;
using System.Collections.Generic;
using System.Web;

namespace SPIXI
{
    [XamlCompilation(XamlCompilationOptions.Compile)]
	public partial class ContactDetails : SpixiContentPage
	{
        private Friend friend = null;
        private bool customChatBtn = false;

        /* ★ #1194 (Damir: the desktop chat-info CLOSE flickers with ~9+ media tiles, or with previews — not sure which)
         * PROBE — TEMPORARY, retire with the [P1] set: the media-tile count and how many of them carry a preview, from
         * the LAST shared-items push of this page. HomePage adds them to its `[P1] infopane close` line (integers only;
         * -1 = no push yet). Written on the scan thread, read on the UI thread (ints: atomic). */
        internal volatile int p1MediaTiles = -1;
        internal volatile int p1MediaPreviews = -1;
        /* ★ #1194 (#46 r4 m3): what the shell DRAWS in place — at most 9 media tiles (#1195, shared-items.js SHARED_INLINE_MAX)
         * = the first 9 media rows in push order (parseSharedItems keeps C#'s order, reads the first 200 rows; sharedByKind
         * keeps it; createSharedSection slices 0..9) — and how many of THOSE carry a preview. tiles= / previews= stay the scan's. */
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
        // Unit 6 (#247): desktop pane hosting — "2" = the column beside the open
        // conversation, "1" = the detail slot, null = the mobile/full-span takeover.
        // Pushed to the shell BEFORE any content (SettingsPage setPaneMode pattern).
        private string paneCol = null;
        // #248 (Damir F5 item 1): entry-dependent surface — a chat header / chats
        // row-menu entry renders "Chat info"/"Group info" (context 'chat'); ONLY the
        // contacts directory keeps "Contact details" + the Message action.
        private bool chatContext = false;
        private bool isGroup = false; private string agentPushed = AgentChatRules.InfoUnsent;   // the last setAgentChat of this document
        // N50 (#370): the shell's overlay-stack state (ixian:cdoverlay mirror) —
        // volatile like homeShellOverlayOpen (nav thread writes, back path reads).
        public volatile bool shellOverlayOpen = false;
        // ★ #1166 V-3 (#46 r1 A-M2): the token of the LATEST sharedView tap — an older tap still queued at the decode gate
        // decodes and pushes nothing. Written on the UI thread, read on the pool thread (and again on the main thread before the
        // push). ★ fixb3 (#46 r1 S m-2): a history delete sets it to null — a decode of the deleted history pushes nothing.
        private volatile string? viewerLatest = null;
        // ★ fixb3 item 2 (#1744 (3)): the generation of this page's shared-items scans — only the LATEST scan pushes
        // setSharedItems (a late boot scan cannot repaint a deleted history after the re-scan). FixB3ChatInfoRules.cs.
        private readonly SharedScanGate sharedScanGate = new SharedScanGate();

		public ContactDetails (Friend lfriend, bool customChatButton = false, string paneColumn = null, bool chat_context = false)
		{
			InitializeComponent ();
            NavigationPage.SetHasNavigationBar(this, false);

            friend = lfriend;
            customChatBtn = customChatButton;
            paneCol = paneColumn;
            chatContext = chat_context;
            // #249 (Damir F5 r3): BOTS get the group surface too (members/notifications/
            // owner as a desktop pane) — the in-chat takeover overtook the conversation.
            isGroup = friend.type == FriendType.Group || friend.bot;

            /* ★ The [CDPERF] probe that lived here from 2026-08-29 is REMOVED (L10, #668).
             * It answered its question: docs/cdperf-2026-08-29-android.md holds BOTH
             * measurements and the trade the fix makes. The numbers are only there now. */
            loadPage(webView, "contact_details.html");
        }

        /* ★ #1176 (Damir, desktop): "Show in chat" from the chat-info pane BESIDE the conversation (column 2) used to
         * close the pane — the jump went requestJump → popPageAsync → HomePage.onChat for every layout. Beside an open
         * chat the pane now STAYS: requestJump alone scrolls that open chat (SingleChatPage.requestJump → its
         * applyPendingJumpWindow). Phone / column 1 / a full-span page / no open chat: today's close + open (the rule,
         * InfoPaneRules.showInChatClosesInfo, executed by scripts/csh). Runs on the WebView navigation (UI) thread,
         * where HomePage writes the pane state. */
        private void showInChat(SharedItem item)
        {
            SingleChatPage.requestJump(friend, item.id, item.depth);
            bool beside = HomePage.InstanceOrNull()?.isInfoPaneBeside(this) == true;
            if (!InfoPaneRules.showInChatClosesInfo(beside, Utils.getChatPage(friend) != null))
            {
                return;
            }
            popPageAsync();
            HomePage.Instance()?.onChat(friend.walletAddress, null);
        }

        // #247: HomePage's toggle/close routing compares by address, never by instance.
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
            // N50 (#370 loop A-3/B-4): a shell RELOAD (reloadAllPages on a theme or
            // language flip) builds a fresh document with no overlay open, and the
            // MutationObserver mirror only reports CHANGES — reset here or a stale
            // true swallows hardware back (the #337 homeShellOverlayOpen lesson).
            shellOverlayOpen = false; agentPushed = AgentChatRules.InfoUnsent;

            // #247: pane layout FIRST — coalesces ahead of the present, so the shell
            // never paints a takeover layout that reflows into the pane grammar.
            if (paneCol != null)
            {
                Utils.sendUiCommand(this, "setPaneMode", paneCol);
            }

            // #248: entry-dependent context (chat header/row-menu = 'chat' → "Chat
            // info"/"Group info", no Message action; contacts directory = 'contact').
            Utils.sendUiCommand(this, "setContext", chatContext ? "chat" : "contact");
            /* ★ C17 (Session AD): the RELATION, so a PENDING contact (our request sent, not
             * yet accepted) gets the minimal pending profile — one "Cancel request" action —
             * instead of a full contact page whose every action C# would refuse. The same
             * predicate the directory push and the group roster use. Rooms send nothing. */
            if (!isGroup)
            {
                Utils.sendUiCommand(this, "setRelation", contactRelationFor(friend.walletAddress));
            }

            /* ★★ #591 (audit MAJOR): the Call action is REVEALED, never assumed.
             * The shell has no notion of relation state, so an unconditional button
             * would ring on a contact who cannot receive it — send a request, open Chat
             * info, tap Call, and `initiateCall` runs the whole path: the permission
             * prompt, a call bubble written into history, CallPage presented, a dial
             * tone, power locks, 45 seconds of ringing, and the peer gets nothing. That
             * is the ⑪ delivery-lie class the composer lock (#275) exists to prevent,
             * one tap away on the same contact.
             * Same gate and the SAME VERB as the chat header — one rule for "can this
             * person be called", not two that can drift.
             * ★★ ROUND 2 (#46 loop, own sweep): that sentence was NOT TRUE when it was
             * written. The chat header tested only codecs and `state == Approved`, with no
             * room test, so a group and a bot room showed the phone action and a tap rang
             * a room address. The sibling now carries `!friend.bot && friend.type !=
             * FriendType.Group`, which is exactly this page's `!isGroup` (:46 = Group ||
             * bot), so the two gates are equal today.
             * ★★ ROUND 3 (review3-cs MAJOR-2) — THERE WERE THREE HOMES, NOT TWO, AND THE
             * THIRD ONE ANSWERED DIFFERENTLY. Every call bubble in the chat shell carries a
             * "Call back" link that sent `ixian:call` whatever either reveal decided. Both
             * start legs also lacked the AUDIO CODEC term that both reveals carried, so a
             * codec-less device could reach `VoIPManager.initiateCall` through them.
             * All four C# sites now ask ONE method — `SingleChatPage.canPlaceCall(friend)`.
             * Read its header; change the rule there.
             * ★★ AND THIS SITE NOW READS THE FRIEND LIVE (review3-cs MINOR-5). It used to
             * read `isGroup`, a field computed ONCE in the constructor at :46. `friend.bot`
             * has a private setter that Core's `setBotMode()` flips off the wire on the
             * network thread, and this page can be open and parked while that happens: the
             * snapshot then said "not a room" about a friend that had become one, and the
             * chat surface refused the identical friend. The money gate below KEEPS
             * `isGroup` on purpose — see its own note. */
            if (SingleChatPage.canPlaceCall(friend))
            {
                Utils.sendUiCommand(this, "showCallButton", "");
            }

            /* ★★ L1 (#640): declare that THIS build answers the two money composes.
             * The shell gates Pay and Request on these capabilities (#242 grammar), so a
             * build whose C# half is missing shows a dead tap instead of a legacy screen
             * that no longer exists. 1:1 ONLY — a group panel renders no money action.
             *
             * ★★ #46 loop O (MAJOR-2) — THE PUSH IS GATED ON THE RELATION, NOT ONLY ON
             * `!isGroup`. The old line declared both caps for EVERY non-group peer with no
             * state test. `SPayments.handleSendRequest` then refused every peer that is not
             * an approved FriendType.Normal contact and showed a native alert — but the
             * shell had already morphed the sheet to "Requested". A control must not report
             * an outcome it did not cause (Damir's ⑪ rule). Before L1 the same tap opened
             * the legacy page, which claimed nothing, so L1 INTRODUCED the false confirm.
             *
             * The gate is the SAME rule the callee applies (SPayments.cs:111-113): a real
             * 1:1 contact, not a bot, approved, and in FriendState.Approved. So the cap is
             * present only when the send can really happen. FIX AGENT F gates `onPay` and
             * `onRequest` in contact_details.html on these two caps, so an absent capability
             * renders NO action instead of a dead tap.
             *
             * The composer lock in SingleChatPage (:854-855) refuses the same set on the
             * chat surface. It keeps RequestReceived unlocked because the incoming-request
             * pane is that state's own affordance. This page has no such pane, and a money
             * compose to a peer who has not been accepted still cannot be delivered, so
             * RequestReceived gets no money action here.
             *
             * ★★ ROUND 2 (#46 loop, review-cs MINOR-8) — WHY THIS GATE AND THE CALL GATE
             * ABOVE ARE DELIBERATELY DIFFERENT, AND MUST STAY DIFFERENT. The review notes
             * that the Call reveal (:138-145) and this one disagree by two terms,
             * `friend.approved` and `type == FriendType.Normal`, so a FriendType that is
             * neither Normal nor Group would render a Call button and no money action on
             * one panel. That reads as drift and it is not. They are TWO RULES for TWO
             * CALLEES, and each one mirrors its own callee verbatim:
             *   · the call gate mirrors what VoIPManager can actually place — see the
             *     sibling test at SingleChatPage.xaml.cs:933;
             *   · this gate mirrors SPayments.cs:111-113, which refuses `friend == null ||
             *     friend.bot || friend.type != FriendType.Normal || !friend.approved ||
             *     friend.state != FriendState.Approved` and shows a native alert.
             * A control must not report an outcome it did not cause. Making the two tests
             * identical would break one mirror, whichever way it was unified.
             * ⚠ FriendType lives in Ixian-Core, which is FROZEN at 097341a and is NOT in
             * this checkout, so "is there a type that is neither Normal nor Group" cannot be
             * answered here. For MONEY the honest posture is to fail CLOSED, and mirroring
             * the callee does exactly that: an unknown type gets no money action, because
             * SPayments would refuse it anyway. Do not relax this to `!isGroup`. */
            if (!isGroup
                && friend != null
                && !friend.bot
                && friend.type == FriendType.Normal
                && friend.approved
                && friend.state == FriendState.Approved)
            {
                // ★ S17 F (#1340, P28): + moments — the first-payment moment before the review (flag SpixiFlags.S17Moments)
                Utils.sendUiCommand(this, "setCaps", "composeSend,composeRequest" + (SpixiFlags.S17Moments ? ",moments" : ""));
                SMoments.pushTo(this);
            }

            if (isGroup)
            {
                // #248 GROUP INFO shell-side (Damir F5 item 2): this page now carries
                // the group surface too, so group info gets the same desktop pane /
                // takeover behavior as 1:1. Meta + full roster (masking mirrors
                // SingleChatPage.loadContacts for blind groups).
                // ★★ #613: this line claimed to mirror SingleChatPage.loadContacts and did
                // not — that one qualifies on FriendType.Group, exactly as legacy does, and
                // this one did not. THIS is the live surface (#249 routes all group and bot
                // info here), so a public bot channel's whole roster rendered as [Unknown].
                bool blind = Utils.hidesParticipants(friend);
                bool amAdmin = friend.metaData.botInfo != null && friend.metaData.botInfo.admin && !CommunityGuard.isCommunity(friend);
                bool notifications = friend.metaData.botInfo == null || friend.metaData.botInfo.sendNotification;
                /* Owner address: identity-revealing → NEVER sent for a blind group.
                 *
                 * ★★ V-8 (#46 loop 2026-08-29): this gated on `!blind` ALONE, and three
                 * lines below `amOwner` is correctly gated on FriendType.Group with the
                 * reason written out — in a BOT room getOwner() degrades to "the first
                 * roster entry we happened to learn", reshuffled by the 500-cap eviction,
                 * so an arbitrary participant of a public channel was branded its owner.
                 * #616 fixed exactly this in SingleChatPage:721 — the surface #249 records
                 * as unreachable — and left the live one. #613 then WIDENED it: before
                 * #613 the read here was the raw flag, so a FLAGGED bot room suppressed
                 * the owner and afterwards pushed one.
                 * Same predicate as SingleChatPage:726, verbatim. */
                bool blindGroup = friend.type != FriendType.Group || blind || CommunityGuard.isCommunity(friend);   // the first user of a room is no owner
                string owner = "";
                if (!blindGroup)
                {
                    try { owner = friend.users.getOwner()?.ToString() ?? ""; } catch { }
                }
                // N48 (#370, Damir dial #369): MY OWN owner status, pushed for blind
                // groups too — it reveals only my own identity to my own UI, never
                // another member's ("If I am owner, I should know even in blind
                // groups"). Computed from the raw owner address, NOT the masked
                // `owner` string above, so the blind suppression stays intact.
                bool amOwner = false;
                // Loop A-5 (#370): GROUPS only. For a BOT room getOwner() degrades to
                // "the first roster entry we happened to learn" (BotUsers.First(), and
                // the 500-cap eviction reshuffles it) — a bot-room member could read a
                // false "You are the owner". A private group's roster is small and
                // creator-first, so the claim is reliable exactly where N48 aims.
                if (friend.type == FriendType.Group && !CommunityGuard.isCommunity(friend))
                {
                    try
                    {
                        var ownerAddress = friend.users.getOwner();
                        var selfAddress = IxianHandler.getWalletStorage().getPrimaryAddress();
                        amOwner = ownerAddress != null && selfAddress != null && ownerAddress.SequenceEqual(selfAddress);
                    }
                    catch { }
                }
                Utils.sendUiCommand(this, "setGroupInfo",
                    CommunityRooms.shownCount(friend).ToString(),
                    blind ? "1" : "0",
                    amAdmin ? "1" : "0",
                    notifications ? "1" : "0",
                    owner,
                    friend.type == FriendType.Group ? "group" : "bot",   // #249: surface kind
                    amOwner ? "1" : "0");                                // N48 (#370): additive — old shells ignore it
                /* ★★ L10 (2026-08-31): PRESENT BEFORE THE ROSTER BURST.
                 * Measured (docs/cdperf-2026-08-29-android.md): a bot room takes 250 ms
                 * from ixian:onload to present, against 111 ms for a private group and
                 * 106 ms for a 1:1. The +142 ms is right below — loadMembers walks the
                 * roster and does a file read plus a base64 encode (imageToDataUri) and
                 * one marshal PER MEMBER, synchronously on the UI thread, and a bot room
                 * is the only surface with a large one (up to a 500 cap). Everything
                 * above this line is a handful of pushes and costs nothing measurable,
                 * which is why the other two surfaces do not pay.
                 *
                 * ⚠⚠ AND A HOIST ALONE DOES NOTHING — but not for the reason a first
                 * cut of this comment gave, and the difference is the whole fix.
                 * That draft said presentPreload's body is QUEUED because it runs inside
                 * MainThread.BeginInvokeOnMainThread. It is not: that API runs the action
                 * INLINE when the caller is already on the main thread, and a Navigating
                 * handler is. This tree knows it — SpixiContentPage.cs writes
                 * `if (MainThread.IsMainThread) drop(); else MainThread.BeginInvoke…`,
                 * treating the two arms as equivalent. So the present below completes
                 * SYNCHRONOUSLY (four of the five ContactDetails push sites pass
                 * revealDelayMs: 0. The fifth, in ContactNewPage, passes only the 4000 ms
                 * TIMEOUT and leaves revealDelayMs at its 120 ms default: there the reveal
                 * AWAITS first and the burst can run ahead of it, so the L10 win simply does
                 * not apply on that one entry (review B MINOR-3); on the four that hold
                 * presentPreload has no await before its opacity flip), and a second
                 * BeginInvokeOnMainThread for the burst would have run inline too —
                 * leaving the roster exactly where it started and the fix measuring zero.
                 *
                 * What actually costs the user the 142 ms is that the UI THREAD NEVER
                 * RETURNS: the present is applied, but no frame can be composited until
                 * onLoad finishes, and onLoad is busy doing a file read and a base64 per
                 * member. So the burst has to leave the turn for real. Dispatcher.Dispatch
                 * always posts — that is the distinction it carries from
                 * DispatchIfRequired, which is the conditional one.
                 *
                 * ★ AND IT WAS MEASURED RATHER THAN ASSERTED. Two temporary [CDPERF] lines
                 * proved the post is real on Damir's device — `roster burst` landed AFTER
                 * `onLoad returned` on both opens (+18 ms, +15 ms), and `presented` moved
                 * 250 ms → 104 ms. The probe is gone; the numbers are in
                 * docs/cdperf-2026-08-29-android.md. ⚠ If you change this, put an
                 * instrument back FIRST: the old "presented" line improved either way, so
                 * a broken version of this fix reports itself as a success.
                 *
                 * ⚠ deferPreloadReady is deliberately NOT set. It would stop the base
                 * handler (SpixiContentPage.webViewNavigating) from presenting, and that
                 * call is the belt that covers a page which never reaches this line.
                 * presentPreload is one-shot via op.tryFinish(), so the later call is a
                 * harmless no-op and the belt is kept.
                 *
                 * Order: setPaneMode, setContext and setGroupInfo are all issued above,
                 * and the member COUNT rides setGroupInfo, so the panel knows how many
                 * rows to expect before one arrives. The roster now lands after
                 * setAddress and updateScreen too; contact_details.html funnels every
                 * push into its own state and paints on a coalesced settle, so it has no
                 * push-order dependency in either direction. */
                signalPreloadReady();
                Dispatcher.Dispatch(() =>
                {
                    // presentPreload's abandoned branch disposes the target, and with a
                    // real post there is now a window in which that can happen first.
                    if (isDisposed)
                    {
                        return;
                    }
                    loadMembers(blind);
                });
            }

            Utils.sendUiCommand(this, "setAddress", friend.walletAddress.ToString());

            /* ★ NOTIF-2 (Damir's 2026-08-21 block) — the per-1:1 mute, the one surface in
             * his notifications ask that had no bridge verb at all (the shell carried
             * `notifications: OFF — no bridge verb (§9)` since #142).
             *
             * A 1:1 contact has NO botInfo — that object exists only for groups and bots
             * (GroupChat.cs:56/:103, CoreStreamProcessor.cs:2680) — so there is nowhere in
             * Ixian-Core to put the flag, and adding one would be a Core change this
             * session may not make. It is therefore a LOCAL, device-side preference:
             * muting someone changes what THIS device does and tells the sender nothing,
             * which is also the right privacy answer.
             *
             * Pushed for the 1:1 case only; the group surface already carries its own
             * value as setGroupInfo's fourth argument, and that one IS synced. */
            /* ⚠ AUDIT MINOR: the READ gate must match the WRITE gate. The writes below branch
             * on `friend.metaData.botInfo != null`, not on `isGroup` — so a group or bot whose
             * BotInfo has not arrived yet takes the LOCAL-mute write branch while this push
             * was skipped, and the shell then showed the default-ON group value over a mute
             * that was really in force. The toggle appeared to reset itself on reopen. Both
             * sides now ask the same question. */
            if (friend.metaData == null || friend.metaData.botInfo == null)
            {
                Utils.sendUiCommand(this, "setContactNotifications",
                    SNotificationPrefs.isContactMuted(friend.walletAddress.ToString()) ? "0" : "1");
            }

            updateScreen();
        }

        // #248: full participant roster for the group surface — same push contract
        // as SingleChatPage.loadContacts (CI1), incl. the blind-group masking.
        /* ★ Session H (Damir, L10's family): THE ROSTER LEAVES THE UI THREAD IN CHUNKS.
         * L10 moved the burst off onLoad's turn (one Dispatcher.Dispatch), which let the
         * page PRESENT at ~104 ms — but the burst itself was still one post: a file read,
         * a base64 (imageToDataUri, cached after the first open) and one
         * EvaluateJavaScriptAsync marshal PER MEMBER, synchronously, so no frame could
         * composite for its whole length and the shell's skeleton → real swap painted as
         * one late jump. Chunks of 24 (the shell's own measured frame batch) with a
         * Dispatcher.Dispatch between them let a frame through after every chunk.
         * The roster CONTENT and ORDER are byte-identical — the per-member body moved
         * verbatim. The snapshot is taken under lock (BotUsers' own convention — the old
         * foreach iterated the live OrderedDictionary unlocked, an inherited hazard) and
         * a generation counter orphans a superseded chain: a reload's clearMembers must
         * never interleave with the previous chain's addMember. */
        private int membersLoadSeq = 0;
        private const int membersChunk = 24;

        private void loadMembers(bool blind)
        {
            Utils.sendUiCommand(this, "clearMembers");
            int seq = ++membersLoadSeq;
            // #249 (Damir F5 r3): the LOCAL user is a participant too, but has no
            // participant nick / stored contact avatar — resolve self from localStorage.
            Address selfAddress = IxianHandler.getWalletStorage().getPrimaryAddress();
            var contacts = friend.users.contacts;
            List<KeyValuePair<Address, BotContact>> entries = new List<KeyValuePair<Address, BotContact>>(contacts.Count);
            // ⚠ (review B MINOR-6): BotUsers' own mutators serialise the WHOLE roster to
            // disk while holding this lock (writeContactsToFile), so at the 500 cap this
            // snapshot can block the UI thread behind one such write. Accepted: the wait
            // is bounded by one file write, and snapshotting WITHOUT the lock is the data
            // race the old foreach had. A Core-side fix (write outside the lock) = BE.
            lock (contacts)
            {
                foreach (var contact in CommunityRooms.shown(friend))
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
                avatar = Utils.imageToDataUri(avatar);   // X1
                // nick resolution mirrors SingleChatPage.resolveNick's fallback chain
                // (participant nick → the local friend's nickname if we know them),
                // + the self row falls back to MY OWN nickname (#249).
                string nick = contact.Value.getNick();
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
                // D-5/N26 (#366): trailing relation ("" on blind rows — no identity hints).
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
            /* ★★ #797: CANCEL FIRST, like HomePage:594 and SingleChatPage:280. This page
             * set e.Cancel only at the END of the chain, so a branch that threw left the
             * navigation UNcancelled — Android's ShouldOverrideUrlLoading catches the
             * throw, reads Cancel == false, and lets the WebView load `ixian:leave` as a
             * page: "Webpage not available", the whole details surface gone. The one
             * legitimate navigation (the shell's own file: load) is re-allowed at the
             * tail. An unknown ixian: verb now stays on the page too (the #335 rule). */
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
                // N50 (#370): the shell mirrors its overlay-stack state (sheets, the
                // remove-blocked modal) so hardware back can be routed INTO the shell
                // — the homeoverlay grammar (#336). Display-state only, no payload.
                shellOverlayOpen = current_url.EndsWith(":1", StringComparison.Ordinal);
            }
            else if (SAgentChat.onVerb(current_url, this, friend, ref agentPushed)) { } else if (current_url.Equals("ixian:back", StringComparison.Ordinal))
            {
                popPageAsync();
            }
            /* ★ Session AF (#947, Damir's ruling on AE.13): the pending profile no longer offers
             * "Cancel request", so this page no longer answers `ixian:undorequest` — the C17
             * (Session AD) branch is DELETED rather than left as a WebView-reachable
             * removeFriend path nothing sends. ⚠ Since #562 the chat's outgoing waiting strip and
             * the chats row HIDE a request rather than cancel it; the only live sender of the verb
             * is the chat's INCOMING request pane (Decline → SingleChatPage). HomePage's
             * `ixian:undorequest:<addr>` has had no sender since #562 — a Damir dial (#947). */
            else if (current_url.StartsWith("ixian:removecontact:", StringComparison.Ordinal))
            {
                /* ★★ REMOVE-CONTACT SPEC §4 (Damir, screenshots 2026-08-28): ONE FLOW.
                 * This page used to answer a refusal with a dead end — "Cannot remove
                 * contact — this contact is a member of these groups: • seengroup" and a
                 * single OK. It named the obstacle and offered no way past it, while the
                 * chats row already had the actionable answer: tick the groups, leave
                 * them, remove the contact, in one gesture.
                 * The shell opens the SAME sheet now, so this page speaks the SAME verb
                 * and the SAME helper as HomePage.onRemoveContactFor — one implementation
                 * of "remove this contact", not two that can drift. The payload is the
                 * leave flag alone: this page IS one contact.
                 * `ixian:remove` and the removeBlocked push are RETIRED with it. */
                string leaveArg = current_url.Substring("ixian:removecontact:".Length).Trim();
                /* ★ Session Safety (S-5, m168, P35): flag ON → a native OK / Cancel first (SConfirm); a Cancel answers
                 * removeContactResult(<addr>, "cancelled") so the sheet puts the contact back with no error. The body is
                 * unchanged, moved into removeContactNow(). OFF = it runs at once, as before. */
                if (SafetyRules.needsConfirm(SpixiFlags.NativeConfirm, SafetyRules.ConfirmVerb.RemoveContact))
                {
                    // ★ #46 r2 (m-4): with the leave flag the native text names how many shared groups are left too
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
            else if (current_url.Equals("ixian:removehistory", StringComparison.Ordinal))
            {
                if (SafetyRules.needsConfirm(SpixiFlags.NativeConfirm, SafetyRules.ConfirmVerb.RemoveHistory))   // ★ Session Safety (S-5, P35)
                {
                    confirmThen(SafetyRules.ConfirmVerb.RemoveHistory, "removeHistoryResult", onRemoveHistory);
                }
                else
                {
                    onRemoveHistory();
                }
            }
            else if (current_url.Equals("ixian:groupPhoto", StringComparison.Ordinal))
            {
                onGroupPhoto();   // ★ S8 (#1231): the owner changes the group's picture
            }
            else if (current_url.StartsWith("ixian:openChat:", StringComparison.Ordinal))
            {
                // ★ A4: a shared-group row → that group's conversation. Close this
                // details overlay first, then the host's onChat (wide/narrow aware) —
                // the ixian:chat grammar, address-scoped. Peer-supplied token: parsed
                // defensively (the A-4 rule), unknown address = no-op.
                try
                {
                    string target = current_url.Substring("ixian:openChat:".Length).Trim();
                    Address targetAddr = new Address(target);
                    Friend? targetFriend = FriendList.getFriend(targetAddr);
                    if (targetFriend != null)
                    {
                        /* ★ S14 (#1283, Damir 13C-SWAP): Android, full screen, a chat open under this info → chat info RIDES the held
                         * swap: not closed now, the group chat is presented above it (held until drawn), and chat info + the old
                         * chat close together when the group's grounds come back. Every other case (desktop, iOS, wide, the
                         * target chat already open, a navigation in flight) → the old way: close first, then open. The ride
                         * itself falls back to that close on any path that does not take the held swap (SpixiContentPage.rideAlong). */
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
            else if (current_url.Equals("ixian:sharedItems", StringComparison.Ordinal))
            {
                pushSharedItems();   // ★★ #1106 — the body is pushSharedItems (★ fixb3 item 2: the delete re-scan shares it)
            }
            else if (current_url.StartsWith("ixian:sharedShow:", StringComparison.Ordinal))
            {
                /* ★ G-6 (#1120, 🟡 a NEW presentation verb — BE ask + T1): the long-press menu's "Show in chat". The WebView
                 * names an item ("<message id hex>:<link index>") — NOTHING else; C# resolves it from its OWN last scan and
                 * opens the conversation AT the message — the exact jump sharedOpen already makes for media and for a file
                 * with no local copy, now for any kind. Nothing is opened, fetched or deleted. */
                string token = current_url.Substring("ixian:sharedShow:".Length);
                SharedItem? item = SharedItems.resolve(friend, token);
                if (item == null)
                {
                    Logging.warn("ixian:sharedShow: no such item (len=" + token.Length + ")");
                }
                else
                {
                    showInChat(item);   // ★ #1176
                }
            }
            else if (current_url.StartsWith("ixian:sharedOpen:", StringComparison.Ordinal))
            {
                /* ★★ #1106: the WebView names an item ("<message id hex>:<link index>") — NOTHING else. C# resolves it
                 * from its OWN last scan: a link opens through the shared external-link gate (the shell showed the
                 * address and asked first); a FILE with a local copy C# resolved opens; everything else (media, a file
                 * not on this device) opens the conversation AT the message. */
                string token = current_url.Substring("ixian:sharedOpen:".Length);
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
                        SFileOperations.open(item.path);
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("ixian:sharedOpen: the file did not open (" + ex.GetType().Name + ")");   // (#46 r3 R3-5) the type only
                    }
                }
                else
                {
                    showInChat(item);   // ★ #1176
                }
            }
            else if (current_url.Equals("ixian:sharedGroups", StringComparison.Ordinal))
            {
                // ★ Batch A (#540) A4: the 1:1 info strip "groups you are both in" —
                // read-only, name/address pairs (each arg transport-escaped; the shell
                // renders via textContent). The same enumeration the remove-contact
                // refusal names (N27), now also asked up front.
                try
                {
                    List<string> args = new List<string> { friend.walletAddress.ToString() };
                    args.AddRange(SContacts.sharedGroups(friend));
                    Utils.sendUiCommand(this, "setSharedGroups", args.ToArray());
                }
                catch (Exception ex)
                {
                    Logging.warn("ixian:sharedGroups: " + ex.GetType().Name);   // sweep G-3: no ex.Message — the enumeration handles contact addresses
                }
            }
            else if (current_url.StartsWith("ixian:sharedView:", StringComparison.Ordinal))
            {
                /* ★ #1166 V-3 (#1144 / #1145 (1), 🟡 a NEW verb + push pair — BE ask): a tap on a MEDIA tile with a local
                 * copy opens the in-app viewer. The WebView names an item ("<message id hex>:<link index>") — NOTHING else;
                 * C# resolves it from its OWN last scan, takes ITS path (SharedItems.localPathOf), and makes the viewer
                 * image OFF the UI thread (ViewerImage.dataUriOf: sniff + 20 MB cap + a bounded decode, one at a time).
                 * The answer is ONE push viewerImage(<the token>, <data:image/jpeg;base64,…> | "") — the token is echoed
                 * only when it has the item grammar (ViewerRules.isItemToken), never a path or a name. A torn-down page
                 * pushes nothing. Any failure → "" (the shell keeps the thumbnail and says so). */
                string token = current_url.Substring("ixian:sharedView:".Length);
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
                    viewerLatest = token;   // (#46 r1 A-M2) latest tap wins: an older queued tap decodes and pushes nothing
                    System.Threading.Tasks.Task.Run(async () =>
                    {
                        Func<bool> stillWanted = () => token == page.viewerLatest && !page.isDisposed;
                        /* (#46 r1 A-M1) the path is resolved FRESH at tap time from the message (localPathOf: received →
                         * the Downloads-root rule + fileMatches, sent → an absolute existing path) — never the last scan's
                         * path, which a delete + a same-named download from another sender can have reused. */
                        string? path = item != null && item.message != null && ViewerRules.mayView(item.kind, item.path != null)
                            ? SharedItems.localPathOf(item.message) : null;
                        string uri = path != null ? (await ViewerImage.dataUriOfAsync(path, stillWanted) ?? "") : "";
                        if (!stillWanted())
                        {
                            return;
                        }
                        MainThread.BeginInvokeOnMainThread(() =>
                        {
                            if (!stillWanted())   // ★ fixb3 (#46 r1 S m-2): read AGAIN on the main thread — a history delete (viewerLatest = null) or a newer tap that ran while this push was queued wins
                            {
                                return;
                            }
                            Utils.sendUiCommand(page, "viewerImage", token, uri);
                        });
                    });
                }
            }
            else if (current_url.StartsWith("ixian:sharedDeleteLocal:", StringComparison.Ordinal))
            {
                /* ★ #1166 V-3 (#1154, 🟡 a NEW verb — BE ask): "Delete from this device" on a shared item's long-press sheet
                 * (the shell asked first, a destructive confirm). The WebView names an item — NOTHING else; C# resolves it
                 * from its OWN last scan and deletes ONLY a RECEIVED file's local copy inside the Downloads root that is
                 * still this message's file (SharedItems.deleteLocal → ViewerRules.mayDeleteLocal). A SENT file (the
                 * picker's original) is never deleted. Then a rescan + ONE setSharedItems re-push (off the UI thread). The
                 * message itself stays (the chat keeps its file row). Logs the exception TYPE only, on failure. */
                string token = current_url.Substring("ixian:sharedDeleteLocal:".Length);
                SharedItem? item = SharedItems.resolve(friend, token);
                if (item == null)
                {
                    Logging.warn("ixian:sharedDeleteLocal: no such item (len=" + token.Length + ")");
                }
                else
                {
                    Friend scanned = friend;
                    ContactDetails page = this;
                    bool deleted = false;   // ★ #1190: set on the task, read on the main thread below (after the scan)
                    int scanToken = sharedScanGate.begin();   // ★ fixb3 item 2 (#46 r1): this re-scan takes a token too — only the LATEST scan of the page pushes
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
                            if (deleted) { ChatMediaStore.deleteSource(item.path); }   // ★ photo1a PO-3 / PO-6 · review round 1 (F6): the FILE left this device (the message stays) — what was kept from that path goes; a later re-download is kept again (C#'s own path, the one deleteLocal deleted; never throws)
                            List<SharedItem> items = page.p1NoteShared(SharedItems.scan(scanned, remember: false));   // ★ #1194 probe — TEMPORARY · ★ fixb3 (#46 r1 S m-1): the cache is written below, after the gate
                            string json = SharedItems.toJson(items);
                            MainThread.BeginInvokeOnMainThread(() =>
                            {
                                /* ★★ #1190 (#1173 (3)): the OPEN chat learns of the delete. Before, nothing told it — the row kept
                                 * its in-memory preview, so Show in chat → a tap opened the viewer on it and C# answered "" ("This
                                 * image could not be opened"); a reopen rebuilt it as a dead glyph tile. Now the chat page of this
                                 * conversation (Utils.getChatPage: the stack, the desktop overlay, a staging page), if any, re-pushes
                                 * THIS row through refreshFileRow — the existing addFile push, whose 16th argument is now "0" → the
                                 * shell drops the preview and draws "… deleted from this device" (the VoIP card re-push is the
                                 * precedent). (#46 r4 M1) ONLY a row that page already holds: the scan reads far more rows than the
                                 * chat loads, and a row from outside its window would be CREATED there (a "new message"); and the
                                 * row's push only — no read-status side effects (SingleChatPage.fileRowsShown). Main thread:
                                 * getChatPage walks the navigation stack. No new push, no log. */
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
                                if (page.isDisposed || !page.sharedScanGate.isLatest(scanToken))   // ★ fixb3 item 2: an older scan never paints over a newer one (a history delete's re-scan)
                                {
                                    return;
                                }
                                SharedItems.remember(scanned, items);   // ★ fixb3 (#46 r1 S m-1): the cache = the list of this push, written only after the gate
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
            else if (current_url.StartsWith("ixian:sharedShowInDownloads:", StringComparison.Ordinal))
            {
                /* ★ #1166 V-3 (#1154, 🟡 a NEW verb — BE ask): "Show in Downloads". The WebView names an item — NOTHING else;
                 * C# resolves it from its OWN last scan and, for a RECEIVED file with a local copy in the Downloads root,
                 * opens the Downloads screen (DownloadsPage, its own WebView — the presentation SettingsPage's fallback
                 * branch already uses) with that row highlighted. The highlight key is the list's own row key (the stored
                 * file NAME, which the list already carries — never a path). */
                string token = current_url.Substring("ixian:sharedShowInDownloads:".Length);
                SharedItem? item = SharedItems.resolve(friend, token);
                string? name = SharedItems.downloadsNameOf(item);
                if (name == null)
                {
                    Logging.warn("ixian:sharedShowInDownloads: not in Downloads (len=" + token.Length + ")");
                }
                else
                {
                    pushPageLoaded(DownloadsPage.create(name));   // ★ S9 A3 #1173 (8): a centred dialog on desktop
                }
            }
            /* ★★ L1 (#640) — THE LEGACY MONEY BRANCHES ARE GONE.
             *
             * Damir, F5 2026-08-29: *"When on chat info or contact details, and pressing
             * SEND or RECEIVE it fires the LEGACY SEND and RECEIVE SCREENS. Nothing
             * legacy was supposed to exist in this app anymore, we need to clean it
             * out."* This page was the ONLY live route into `WalletSendPage` /
             * `WalletReceivePage`; both pages are deleted with this row, the way #635
             * deleted `WalletContactRequestPage`.
             *
             * `ixian:send` and `ixian:request` are no longer emitted by any shell and no
             * longer handled anywhere. The three verbs below replace them and are the
             * SAME verbs SingleChatPage answers — one money grammar for both surfaces:
             *   ixian:signSend:<addr>:<amount>  → SPayments (native confirm, then sign)
             *   ixian:feeQuery:<addr>:<amount>  → SPayments (quote only, spends nothing)
             *   ixian:sendrequest:<addr>:<amt>  → SPayments (a chat MESSAGE, no signing)
             * ★ SECURITY.md is unchanged: the WebView still composes INTENT only. */
            else if (current_url.StartsWith("ixian:signSend:", StringComparison.Ordinal))
            {
                if (!SPayments.refusesGroup(this, friend)) SPayments.handleSignSend(this, current_url.Substring("ixian:signSend:".Length), friend.walletAddress);   // ★ review MINOR-4: this surface is peer-locked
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
                /* ★ #591 (Damir's details mockup): the action row gained CALL, and this
                 * page had no such verb — SingleChatPage was the only handler, so the
                 * button would have been dead the day it shipped (#215).
                 *
                 * Delegates to the SAME VoIPManager entry the chat header uses, so the
                 * call surface, its ring, its timeout and its lock interaction are all
                 * unchanged (#270/#272). 1:1 ONLY, and the guard is here as well as in
                 * the shell: a group has no call target, and `friend` on a group page
                 * would hand VoIPManager a room address.
                 *
                 * ⚠ NO hangup branch, deliberately. The chat header is a TOGGLE because
                 * it lives inside the conversation the call belongs to; this row says
                 * "Call" and nothing else, so making it silently hang up an unrelated
                 * live call would be a destructive action behind a non-destructive
                 * label. An in-progress call is ended from the call surface itself. */
                /* ⚠ This is the belt for the reveal above: a contact can be removed, fall
                 * out of Approved, or be promoted to a bot room between the push and the
                 * tap. Without it this is the ② delivery lie (audit MAJOR).
                 * ★★ ROUND 3 (review3-cs MAJOR-2): ONE RULE. This leg used to spell the
                 * test out and it MISSED the audio-codec term that the reveal above carried,
                 * so a codec-less device that reached this verb dialled anyway. It also read
                 * the constructor's `isGroup` snapshot instead of the live friend
                 * (MINOR-5). Both are closed by asking the one method. */
                if (SingleChatPage.canPlaceCall(friend) && !VoIPManager.isInitiated())
                {
                    VoIPManager.initiateCall(friend);
                }
                else
                {
                    /* ⚠ NO push on this surface, deliberately. `Utils.sendUiCommand` emits
                     * the command name as a BARE GLOBAL, so a name this shell does not
                     * define throws in the WebView before the dispatcher can catch it
                     * (#258). `contact_details.html` has no refusal handler and it is not in
                     * this batch's file scope. The chat shell has one. Log only, here. */
                    Logging.warn("Call refused: this contact cannot be called, or a call is already in progress.");
                }
            }
            else if (current_url.Equals("ixian:chat", StringComparison.Ordinal))
            {
                if (customChatBtn)
                {
                    popPageAsync();
                    e.Cancel = true;
                    return;
                }
                else
                {
                    // #225: close this details overlay, then open the conversation via
                    // the host's onChat (tagged chat overlay, wide/narrow aware).
                    popPageAsync();
                    HomePage.Instance()?.onChat(friend.walletAddress, null);
                }
            }
            else if (current_url.Equals("ixian:leave", StringComparison.Ordinal))   // ★ review MINOR-7: was a bare-name PREFIX test — any future ixian:leave* verb from this shell would have been swallowed as "leave this room"
            {
                // #248 group surface: leave — mirrors SingleChatPage's ixian:leave
                // (group AND bot: sendLeave + immediate removeFriend, #567).
                if (friend.bot || friend.type == FriendType.Group)
                {
                    /* ★ Session Safety (S-5, m168, P35): flag ON → a native OK / Cancel first (SConfirm); the body is
                     * unchanged, moved into leaveRoomNow(). OFF = it runs at once, as before. */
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
            else if (current_url.StartsWith("ixian:enableNotifications"))
            {
                // #248: mirrors SingleChatPage — persist + bot action. Loop fix A-2:
                // onLoad tolerates a null botInfo (defaults the toggle ON), so the
                // forward must too — never NPE inside the navigating callback.
                if (friend.metaData.botInfo != null)
                {
                    friend.metaData.botInfo.sendNotification = true;
                    friend.saveMetaData();
                    if (!CommunityGuard.isCommunity(friend)) StreamProcessor.sendBotAction(friend, SpixiBotActionCode.enableNotifications, new byte[1] { 1 }, 0, true);
                }
                else
                {
                    // ★ NOTIF-2: the 1:1 case. The SAME verb rather than a new one — the
                    // shell is asking the identical question and only the storage differs,
                    // so an old shell that already sends this verb starts working the day
                    // the capability is enabled. Local only: nothing is sent to the peer.
                    SNotificationPrefs.setContactMuted(friend.walletAddress.ToString(), false);
                }
                /* ⚠ AUDIT MINOR: tell the CHAT LIST. Muting from here agreed with the row menu
                 * about STORAGE but never told the list, so on a wide layout the row kept
                 * showing un-muted (and its full badge) until some unrelated event happened to
                 * refresh contacts. Two surfaces, one truth. */
                UIHelpers.shouldRefreshContacts = true;
            }
            else if (current_url.StartsWith("ixian:disableNotifications"))
            {
                if (friend.metaData.botInfo != null)
                {
                    friend.metaData.botInfo.sendNotification = false;
                    friend.saveMetaData();
                    if (!CommunityGuard.isCommunity(friend)) StreamProcessor.sendBotAction(friend, SpixiBotActionCode.enableNotifications, new byte[1] { 0 }, 0, true);
                }
                else
                {
                    // ★ NOTIF-2: the 1:1 case — see the enable branch above.
                    SNotificationPrefs.setContactMuted(friend.walletAddress.ToString(), true);
                }
                /* ⚠ AUDIT MINOR: tell the CHAT LIST. Muting from here agreed with the row menu
                 * about STORAGE but never told the list, so on a wide layout the row kept
                 * showing un-muted (and its full badge) until some unrelated event happened to
                 * refresh contacts. Two surfaces, one truth. */
                UIHelpers.shouldRefreshContacts = true;
            }
            else if (current_url.StartsWith("ixian:sendContactRequest:"))
            {
                // N26 (#366): the group-info member sheet's Add-contact — the SAME
                // guarded path SingleChatPage uses (SpixiContentPage helper: self
                // guard · pendingDeletion heal · exists alert · requestAddSent marker).
                if (CommunityRooms.mayAdd(friend, current_url.Substring("ixian:sendContactRequest:".Length))) sendContactRequestGuarded(current_url.Substring("ixian:sendContactRequest:".Length));
            }
            else if (current_url.StartsWith("ixian:kick:"))
            {
                /* ★ Session Safety (S-5, m168, P35): flag ON → a native OK / Cancel first (SConfirm); the body is unchanged,
                 * moved into kickNow(). OFF = it runs at once, as before. */
                string kickArg = current_url.Substring("ixian:kick:".Length);
                if (SafetyRules.needsConfirm(SpixiFlags.NativeConfirm, SafetyRules.ConfirmVerb.Kick))
                {
                    confirmMember(SafetyRules.ConfirmVerb.Kick, kickArg, () => kickNow(kickArg));
                }
                else
                {
                    kickNow(kickArg);
                }
            }
            else if (current_url.StartsWith("ixian:ban:"))
            {
                /* ★ Session Safety (S-5, m168, P35): flag ON → a native OK / Cancel first (SConfirm); the body is unchanged,
                 * moved into banNow(). OFF = it runs at once, as before. */
                string banArg = current_url.Substring("ixian:ban:".Length);
                if (SafetyRules.needsConfirm(SpixiFlags.NativeConfirm, SafetyRules.ConfirmVerb.Ban))
                {
                    confirmMember(SafetyRules.ConfirmVerb.Ban, banArg, () => banNow(banArg));
                }
                else
                {
                    banNow(banArg);
                }
            }
            else if (current_url.Contains("ixian:txdetails:"))
            {
                string[] split = current_url.Split(new string[] { "ixian:txdetails:" }, StringSplitOptions.None);
                byte[] id = Transaction.txIdLegacyToV8(split[1]);

                var activity = Node.activityStorage.getActivityById(id, null, true);
                if (activity == null)
                {
                    e.Cancel = true;
                    return;
                }

                hostNav.PushAsync(new WalletSentPage(activity.transaction), Config.defaultXamarinAnimations);   // #225: root nav
            }else if(current_url.Contains("ixian:userdefinednick:"))
            {
                string[] split = current_url.Split(new string[] { "ixian:userdefinednick:" }, StringSplitOptions.None);
                string nick = split[1];
                friend.setUserDefinedNick(nick);
            }
            else if (current_url.Trim().StartsWith("file:", StringComparison.OrdinalIgnoreCase))
            {
                // allow normal navigation only for local files (#797: was "anything
                // unmatched", which let an unknown ixian: verb replace the page)
                e.Cancel = false;
                return;
            }
            e.Cancel = true;

        }

        /* ★ Session Safety (S-5, P35): the ixian:removecontact body, moved out of onNavigating unchanged. */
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
                // ★ Sweep G-3: no ex.Message. SContacts.removeContact builds an Address
                // from each shared-group id; that ctor is fenced inside SContacts today,
                // but the fence is in another file and the message answers nothing this
                // line needs.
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
                // iOS-28: the refresh flag is only consumed by the 2s tick, but that is
                // only consumed by the 2s updateUILoop tick (Node.cs:388 →
                // HomePage.updateScreen:2128) — so the deleted contact's chat row stayed
                // on screen for up to two seconds after the user popped back, reading as
                // "the delete did nothing". Flush NOW, exactly like onRemoveHistory
                // re-renders the live chat instead of trusting the tick (iOS-24, #283).
                // updateScreen() self-guards on the flag, so this is idempotent.
                homePage?.updateScreen();
            }
        }

        /* ★ Session Safety (S-5, P35): the ixian:leave body (group AND bot), moved out of onNavigating unchanged. */
        private void leaveRoomNow()
        {
            /* ★ F5-2 (#555, r2 per loop A-4/A-5) — BREADCRUMBS. The bot-group
             * removal crash reached no log. Each step logs BEFORE it runs, so
             * the last line in ixian.log brackets the crash site on the next
             * repro. No address in any line (the handover-gate log rule).
             * ⚠ ONE flush before the navigation work + one in the posted
             * drained-marker (A-5: Logging.flush is an unbounded spin on the
             * UI thread — the writer thread drains continuously anyway, the
             * flush is the belt, and four of them was ANR-shaped).
             * ⚠ "dispatched", not "done": popToRootAsync and the alert are
             * fire-and-forget — the async teardown runs on LATER main-thread
             * turns (A-4). The posted marker below is queued AFTER the nav
             * lambda, so it brackets that first async turn too; a crash after
             * it is in still-later navigation work. */
            IXICore.Meta.Logging.info("[CRASHDIAG] leave: start (bot=" + friend.bot + ")");
            // ★ #567: ONE grammar for group AND bot — sendLeave + immediate
            // removeFriend (the pendingDeletion wait fed the BE §1e-6 core
            // crash). ★ #797: ONE HOME too — SContacts.leaveGroup, which now
            // survives a leave notice with no route (the group whose members
            // are not in contacts); this page inlined the pair and was the copy
            // that threw out of onNavigating. The try is the A-4 belt.
            /* ★ #797 loop r2: report the LOCAL removal. leaveGroup returns the
             * removeFriend result, and a throw here means we never learned it.
             * Both cases leave the record in place, so the page must not pop
             * and the user must not read "Contact deleted." */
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
                /* ★ #46 loop B, MAJOR-1 — TELL THE SHELL THE ROOM IS GONE.
                 * This branch removed the friend and pushed nothing, so the shell
                 * kept every localStorage key that carries this address: the user's
                 * own unsent DRAFT first, then the eight per-conversation markers and
                 * the address inside spixi.pins. `leaveGroupResult` is the command
                 * name HomePage.onLeaveGroupFor already uses for this exact outcome,
                 * so this is a second CALL SITE, not a new push.
                 * ⚠ ORDER: sendUiCommand queues the eval on the main thread, and
                 * popToRootAsync below queues the teardown after it. The sweep
                 * therefore runs on a live WebView. This is the same order the
                 * ixian:removecontact branch above uses.
                 * ⚠ SUCCESS ONLY. A refused leave keeps the record, so the local data
                 * must stay — the refusal branch above pushes nothing on purpose. */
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

        /* ★ Session Safety (S-5, P35): the ixian:kick body, moved out of onNavigating unchanged (the payload is the verb tail). */
        private void kickNow(string verbArg)
        {
            // #248: admin kick/ban — mirrors SingleChatPage.onKickUser/onBanUser.
            // Loop fix A-4: the payload rides the WebView URL — parse defensively
            // (a malformed/masked address must never throw in onNavigating).
            string str_address = verbArg; if (CommunityGuard.isCommunity(friend)) { return; }
            try
            {
                StreamProcessor.sendBotAction(friend, SpixiBotActionCode.kickUser, new Address(str_address).addressWithChecksum, 0, true);
                displaySpixiAlert(String.Format(SpixiLocalization._SL("chat-modal-kicked-title"), str_address), String.Format(SpixiLocalization._SL("chat-modal-kicked-body"), str_address), SpixiLocalization._SL("global-dialog-ok"));
            }
            catch (Exception ex)
            {
                // ★ HANDOVER SWEEP G-3: no ex.Message. The token comes from the group
                // roster the BOT supplies, and Ixian-Core's Address ctor formats the
                // whole base58 into its exception text (Address.cs).
                Logging.warn("kick: invalid address payload: " + ex.GetType().Name);
            }
        }

        /* ★ Session Safety (S-5, P35): the ixian:ban body, moved out of onNavigating unchanged (the payload is the verb tail). */
        private void banNow(string verbArg)
        {
            string str_address = verbArg; if (CommunityGuard.isCommunity(friend)) { return; }
            try
            {
                StreamProcessor.sendBotAction(friend, SpixiBotActionCode.banUser, new Address(str_address).addressWithChecksum, 0, true);
                displaySpixiAlert(String.Format(SpixiLocalization._SL("chat-modal-banned-title"), str_address), String.Format(SpixiLocalization._SL("chat-modal-banned-body"), str_address), SpixiLocalization._SL("global-dialog-ok"));
            }
            catch (Exception ex)
            {
                Logging.warn("ban: invalid address payload: " + ex.GetType().Name);   // sweep G-3: no ex.Message — carries the token
            }
        }

        /** ★ Session Safety (S-5, m168, P35): run `act` only after a native OK (SConfirm, flag NativeConfirm). Cancel / busy /
         *  a dialog error → `cancelPush` (when given) answers (<this contact's address>, "cancelled") through the verb's EXISTING
         *  result push, so the shell restores its row with no error; an older shell reads it as a refusal. The dialog names the
         *  contact / room by its nickname, or `name` (a member) with `fallback` (its address). */
        private async void confirmThen(SafetyRules.ConfirmVerb verb, string? cancelPush, Action act, string? name = null, string? fallback = null, Action? onCancel = null, int alsoLeaveGroups = 0)
        {
            try
            {
                string who = name ?? friend.nickname;
                // ★ #46 r1 (R2 N-1): with no nickname the dialog names the contact / room by its address, never "Remove ?"
                var t = SConfirm.textsFor(verb, who, fallback ?? friend.walletAddress.ToString(), alsoLeaveGroups);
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

        /** ★ Session Safety (S-5, P35) + #46 r1 (R2 MAJOR-1): kick / ban parse the member address FIRST — a malformed payload is
         *  the action's own fixed warn and NO dialog (a page cannot put its own text into a native dialog); the dialog names the
         *  member by their declared nick, else the PARSED address. A Cancel re-sends the roster (R2 MINOR-1: the member sheet
         *  removed the row when it sent the verb). */
        private void confirmMember(SafetyRules.ConfirmVerb verb, string strAddress, Action act)
        { if (CommunityGuard.isCommunity(friend)) { return; }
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
                    nick = friend.users.getUser(a)?.getNick() ?? "";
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

        /* ★★ REMOVE-CONTACT SPEC §4: `onRemove()` and its `removeBlocked` push are GONE.
         * That method was the dead end — it re-ran Core's isFriendInGroup predicate only
         * to NAME the blocking groups in a modal with a single OK, and it was a second,
         * drifting implementation of "remove this contact" beside SContacts.removeContact.
         * The verb above uses the shared helper, which also knows how to LEAVE the
         * blocking groups first, which is the whole point of the sheet. */

        /* ★ fixb3 item 2 (#1744 (3), P85): ONE body for "Delete history" — SContacts.removeHistory, the chats-list path's
         * body (HomePage.onRemoveHistoryFor). It deletes the history (Core), clears the local stores (reaction flags,
         * declined invites, the peer-local stores), runs the Sent sweep (my Sent copies this history named go too — this
         * page did NOT run it before: fixb3 mechanisms § 0), deletes the kept thumbnails / peaks (ChatMediaStore.deleteChat),
         * forgets the arrivals, flushes the contacts and repaints an OPEN conversation (iOS-24, #283: clearMessages + the
         * empty reload). Then this page tells its own shell and re-scans its shared items: before, nothing asked for them
         * again, so a pane that stays open (Windows: chat info beside the chat) kept showing the deleted media and files. */
        private void onRemoveHistory()
        {
            if (SContacts.removeHistory(friend))
            {
                viewerLatest = null;   // ★ fixb3 (#46 r1 S m-2): a viewer decode of the deleted history still in flight pushes nothing (stillWanted reads it)
                SharedItems.remember(friend, new List<SharedItem>());   // ★ fixb3 (#46 r2 S n-1): the cache is emptied at the delete — resolve() answers no token of the deleted history before the re-scan's push writes the new list
                /* ★ #46 loop B, MAJOR-1 — THE CONVERSATION IS GONE ON DISK, SO SAY SO.
                 * Without this push the shell kept the user's own unsent DRAFT
                 * and the per-conversation markers for a chat that no longer exists.
                 * `removeHistoryResult` is the command name HomePage.onRemoveHistoryFor
                 * already uses for this outcome — a second call site, not a new push.
                 * ⚠ SCOPE: "history", not "contact". The CONTACT stays, so the shell keeps
                 * the two contact-STATE markers (hidereq · hsstage) and the pin.
                 * This page does not pop here, so the WebView is live when the sweep runs. */
                try { Utils.sendUiCommand(this, "removeHistoryResult", friend.walletAddress.ToString(), "ok"); } catch (Exception) { }
                pushSharedItems();   // ★ fixb3 item 2: the re-scan of the emptied history pushes [] — the shared section goes
                displaySpixiAlert(SpixiLocalization._SL("contact-details-deletedhistory-title"), SpixiLocalization._SL("contact-details-deletedhistory-text"), SpixiLocalization._SL("global-dialog-ok"));
            }
        }

        /* ★★ #1106 (be-cutover CI6): the shared media / files / links of this conversation. 1:1 + groups; a bot
         * room gets no answer (v1, Damir) and the shell keeps the section hidden. The scan reads history from
         * disk, so it runs OFF the UI thread; the answer is ONE push (ids, kinds, labels, sizes, times, small
         * data: thumbs — never a path).
         * ★ fixb3 item 2 (#1744 (3)): the boot ask (ixian:sharedItems) and the re-scan after a delete share this body. Each
         * scan takes a token BEFORE its task; on the main thread, right before the push, only the LATEST scan of a live
         * page pushes (SharedScanGate) — a late boot scan cannot paint the deleted history again after the re-scan.
         * ★ fixb3 (#46 r1 S m-1): the scan does NOT write SharedItems' cache itself (remember: false); the push that passed the gate
         * writes it (SharedItems.remember) — so resolve() (sharedView / sharedShow / sharedOpen / …) answers from the list the
         * shell holds, and a slow older scan cannot put the deleted history's items back after the re-scan. */
        private void pushSharedItems()
        {
            if (!CommunityGuard.isOpenRoom(friend))
            {
                Friend scanned = friend;
                ContactDetails page = this;
                int scanToken = sharedScanGate.begin();
                System.Threading.Tasks.Task.Run(() =>
                {
                    try
                    {
                        List<SharedItem> items = page.p1NoteShared(SharedItems.scan(scanned, remember: false));   // ★ #1194 probe — TEMPORARY · ★ fixb3 (#46 r1 S m-1): the cache is written below, by the scan that may push
                        string json = SharedItems.toJson(items);
                        MainThread.BeginInvokeOnMainThread(() =>
                        {
                            if (!page.sharedScanGate.isLatest(scanToken) || page.isDisposed)
                            {
                                return;
                            }
                            SharedItems.remember(scanned, items);   // ★ fixb3 (#46 r1 S m-1): resolve() answers from the list this push gives the shell — an older scan the gate dropped never writes it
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

        /** ★ fixb3 item 2: HomePage.onRemoveHistoryFor (the chats-list "Delete chat") tells an OPEN chat-info page of that
         *  contact to re-scan — the pane beside the chat (Windows) would keep the deleted media otherwise. Never throws. */
        public void refreshSharedItemsAfterDelete()
        {
            try
            {
                viewerLatest = null;   // ★ fixb3 (#46 r1 S m-2): a viewer decode of the deleted history still in flight pushes nothing (stillWanted reads it)
                SharedItems.remember(friend, new List<SharedItem>());   // ★ fixb3 (#46 r2 S n-1): the cache is emptied at the delete; the re-scan's push writes the new list
                pushSharedItems();
            }
            catch (Exception ex)
            {
                Logging.warn("refreshSharedItemsAfterDelete: " + ex.GetType().Name);   // the type only
            }
        }

        public void loadTransactions()
        {
            Utils.sendUiCommand(this, "clearRecentActivity");
            foreach (var activity in Node.activityStorage.getActivitiesByAddress(friend.walletAddress, null, null, 0, true))
            {
                Transaction transaction = Node.activityStorage.getActivityById(activity.id, null, true).transaction;
                
                /* ★ CI2 (Session AD): the DIRECTION and the STATUS are pushed as ENUMS, the
                 * way the wallet tab has pushed them since W1 — the shell used to derive the
                 * direction from the LOCALIZED label with a stem regex (German "ERHALTEN"
                 * never matched: every received payment showed as sent with a "-"), and the
                 * status collapsed Pending/Expired/Reverted/Rejected/Unknown into "error",
                 * which the shell showed as pending for ever. The localized label still
                 * rides for DISPLAY; the decisions are the two trailing args (new args LAST):
                 *   direction  `in` | `out`
                 *   status     `true` (Final) · `false` (Pending) · `unknown` · `error`
                 * A received amount is the NET amount, as the wallet tab shows it. */
                bool outgoing = activity.type == IXICore.Activity.ActivityType.TransactionSent
                    || activity.type == IXICore.Activity.ActivityType.IxiName;
                string tx_type = SpixiLocalization._SL(outgoing ? "global-sent" : "global-received");
                // iOS-55/#328 (W1 class): raw epoch seconds — the shell numeric-detects
                // and formats via formatTxTimestamp/docLocale (translated month names);
                // the old unixTimeStampToString was a hard-coded US "MM/dd/yyyy HH:mm:ss".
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

                IxiNumber amount = transaction.amount;
                if (!outgoing)
                {
                    amount = HomePage.calculateReceivedAmount(transaction);
                }

                Utils.sendUiCommand(this, "addPaymentActivity", transaction.getTxIdString(), tx_type, time, amount.ToString(), confirmed, outgoing ? "out" : "in");
            }
        }

        /** ★ S8 (#1231): am I this private GROUP's owner? The setGroupInfo `amOwner` rule (groups only — a bot room's
         *  getOwner() is not reliable), raw addresses, never thrown. */
        private bool amGroupOwner()
        {
            if (friend == null || friend.type != FriendType.Group || CommunityGuard.isCommunity(friend))
            {
                return false;
            }
            try
            {
                var ownerAddress = friend.users.getOwner();
                var selfAddress = IxianHandler.getWalletStorage().getPrimaryAddress();
                return ownerAddress != null && selfAddress != null && ownerAddress.SequenceEqual(selfAddress);
            }
            catch (Exception)
            {
                return false;
            }
        }

        /* ★ #46 r1 (A-NIT-5): one picker at a time — a second tap while the picker (or the send) runs does nothing. */
        private int groupPhotoBusy = 0;

        /* ★ S8 (#1231) — THE OWNER CHANGES THE GROUP PHOTO (`ixian:groupPhoto`, no args).
         * Owner only (a non-owner verb = ignored + warn). The SAME native picker + resize the own-avatar change uses
         * (SettingsPage.onChangeAvatarAsync: SFilePicker.PickImageAsync → ResizeImage 960×960 q80; the 128 px copy as
         * StreamProcessor's avatar case makes it). No temp file and no WebView path: the bytes stay in memory and are stored
         * by Core's FriendList.setAvatar(group, full, 128, null) (FriendList.cs:136 — a Group friend is not a bot, so the
         * group's own address). Then CoreStreamProcessor.sendAvatar(member, group) (CoreStreamProcessor.cs:2323: the group's
         * stored picture, group-addressed, no push) to every member that is a contact of mine — the receivers accept it
         * because it comes from the owner (GroupAvatarRule). A picture of 500 000 bytes or more is refused (every receiver
         * drops it: StreamProcessor's avatar case). Then the hero (`setAvatar`), the open chat's header and the chats list
         * are re-pushed. Cancel = nothing. The log names no address. */
        private void onGroupPhoto()
        {
            if (!amGroupOwner())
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
                // ★ #46 r1 (A-NIT-5): the picked stream is disposed on every path (a throw in CopyTo included)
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
                    return;   // ★ S8 picks (r5 NIT-2): no 128 px copy — no local setAvatar (it would wipe the thumb), no send
                }
                if (!amGroupOwner())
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
                        string avatar = IxianHandler.localStorage.getAvatarPath(groupAddress.ToString(), false) ?? "";
                        Utils.sendUiCommand(this, "setAvatar", Utils.imageToDataUri(avatar));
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

        // Executed every second
        public override void updateScreen()
        {
            Utils.sendUiCommand(this, "setNickname", friend.nickname); SAgentChat.push(this, friend, ref agentPushed);

            string avatar = IxianHandler.localStorage.getAvatarPath(friend.walletAddress.ToString(), false);
            if (avatar == null)
            {
                avatar = "";
            }
            avatar = Utils.imageToDataUri(avatar);   // X1

            Utils.sendUiCommand(this, "setAvatar", avatar);

            // #248 group surface: no presence line, no 1:1 payment activity — the
            // per-second tick only refreshes the group name/photo.
            if (isGroup)
            {
                return;
            }

            /* ★★ #1103: the DISPLAYED state (a sighting ≤ 150 s old) + the last sighting as LOCAL Unix seconds when not
             * online ("0" = unknown → nothing). An older shell ignores the trailing arg. */
            if (PresenceDisplay.shownOnline(friend))
            {
                Utils.sendUiCommand(this, "showIndicator", "true", "0");
            }
            else
            {
                Utils.sendUiCommand(this, "showIndicator", "false", PresenceDisplay.lastSeenArg(friend));
            }

            loadTransactions();
        }

        protected override bool OnBackButtonPressed()
        {
            // N50 (#370, #369 F5): a shell overlay (remove-blocked modal, member
            // sheet) consumes back before the page pops — the same order every
            // native surface keeps. The shell self-heals a stale flag (cdBack
            // re-syncs when nothing was open), so back can never wedge.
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