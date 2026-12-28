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

        /* ═══ ★★ #647 ROUND 4 — "DOES ANY OTHER MEMBER HAVE THIS MESSAGE?" ════════
         *
         * ★ THE RULE, AS DAMIR RULED IT (2026-08-27):
         *   Any reaction on a message, from any address that is NOT the local user, is
         *   evidence that this member has the message.
         *
         * The rule names NO reaction key, and that is the point. You cannot read a
         * message that you do not have. You cannot download it. You cannot like it. You
         * cannot tip it. Every reaction is evidence. Nothing can be added to the rule,
         * so the rule can never need a fourth patch.
         *
         * ★ WHY A RULE REPLACED A LIST. The old answer was an enumerated list of
         * reaction keys. Each review round added one more key, and each round found one
         * more surface that still held the old list:
         *     session A   `received`
         *     round 1     `received` or `seen`
         *     round 2     `received` or `seen` or `fileReceived`
         *     round 3     `like` and `tip` are receipts too, and the shell then counted
         *                 three keys while C# counted two.
         * The list is open-ended. THAT is the defect, not any one missing key.
         *
         * ★★ THE ANSWER IS A BOOLEAN, AND THE WALK STOPS AT THE FIRST PROOF.
         * (Round 4, `_review/review4.md` MAJOR-2.) One reaction record from an address
         * that is not ours proves that at least one other member has the message. The
         * walk returns TRUE there. It reads no more records. The answer is exact.
         *
         * ⚠ THERE IS NO MEMBER COUNT HERE ANY MORE. DO NOT ADD ONE BACK.
         * The old body also counted DISTINCT senders. A distinct count must
         * de-duplicate ACROSS the reaction keys, because one member can hold a `seen`
         * AND a `like`, and Ixian-Core de-duplicates by sender inside ONE key only.
         * That test was pairwise: n(n-1)/2 `SequenceEqual` calls for n reaction
         * records. It ran inside `lock (message.reactions)`, on the OnUpdateUI tick,
         * about every one to two seconds, for every group row whose last message is
         * ours and is not yet `confirmed`. `confirmed` latches only at the FULL member
         * count, so a large private group stays on that branch permanently.
         * NO C# caller read the count. It is DELETED, not kept behind a flag: dead code
         * with a guarantee attached is worse than the gap, and this project deleted two
         * `deliveryTicks` call sites for exactly that reason.
         *
         * ⚠ A LATER CALLER THAT NEEDS "HOW MANY" MUST WRITE ITS OWN METHOD, with its
         * own name and a live caller in the same batch. A count question costs more
         * than this boolean question. Do not make every caller pay for one caller.
         *
         * ★ IT EXCLUDES THE LOCAL USER. The `like` case and the tip leg in
         * `SingleChatPage.onContextAction` store OUR OWN reaction on the message. Our
         * own like is not evidence that another member has the message. See
         * `ownReactionAddresses` below: a blind group stores our like under a DERIVED
         * address, so both of our addresses are excluded. The early return makes this
         * exclusion MORE important, not less. It is the only test between a reaction
         * record and a TRUE answer.
         *
         * ★ IT IS READ-ONLY AND IT TAKES THE INNERMOST LOCK. `lock (message.reactions)`
         * is the lock the three former readers took. It is also the lock the reaction
         * push takes. The wallet read and the address derivation run BEFORE the lock, so
         * nothing calls out while the lock is held.
         *
         * ★★ IT FAILS SOFT, AND THE SAFE ANSWER BELONGS TO THE CALLER.
         * `answerWhenUnreadable` carries that asymmetry. Do not remove it. Do not give
         * it a default value.
         *   · The bubble tick and the chats row pass FALSE. An unreadable set must not
         *     claim a delivery that we cannot see.
         *   · `markGroupCopyFailed` passes TRUE. A false red FAILED is UNRECOVERABLE,
         *     because `errorSending` is written in one place in Ixian-Core and is
         *     cleared NOWHERE.
         * One method, two directions, stated once. Do not flatten them.
         *
         * ⚠ GROUPS ONLY. All three call sites test the room type before they call. A 1:1
         * chat and a BOT room never reach this method, so their behaviour does not
         * change. Keep that gate at the call site. */
        public static bool anyOtherMemberHasMessage(Friend? friend, FriendMessage? message, bool answerWhenUnreadable)
        {
            if (message == null)
            {
                return answerWhenUnreadable;
            }
            // The wallet read and the derivation run OUTSIDE the lock. See the header.
            List<Address> ownAddresses = ownReactionAddresses(friend);
            try
            {
                lock (message.reactions)
                {
                    // The walk reads EVERY reaction key. It names none of them.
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
                        /* ★ THE EARLY ANSWER. This sender is not us. That is proof that
                         * one other member has the message. The caller asked a boolean
                         * question, so stop here. Do not read the remaining records, and
                         * do not compare this sender with any other sender. */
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

        /* ★ THE LOCAL USER CAN HOLD TWO ADDRESSES ON ONE MESSAGE.
         *
         * The `like` case in `SingleChatPage.onContextAction` stores our reaction under a
         * DERIVED address when the room is blind and we are not the owner. The tip leg
         * stores its reaction under the primary address. Exclude both addresses.
         *
         * ⚠ THE CONDITION IS COPIED FROM THE WRITER, TERM FOR TERM. Read
         * `SingleChatPage.updateReactions(FriendMessage)` for why the `botInfo` term
         * stays beside `Utils.hidesParticipants`. That predicate fails CLOSED, and
         * `GroupChat.DeriveGroupAddress` needs `botInfo.randomId`. A reader that derives
         * on a condition the writer does not use reads the wrong address.
         *
         * ⚠ IT FAILS TO THE PRIMARY ADDRESS ALONE, and that is a known small risk. If
         * the derivation throws in a blind group, our own `like` is then counted as a
         * member. The bubble can show a double check that one member does not support.
         * The opposite failure — returning no address at all — counts our own like in
         * EVERY room, so this direction is the smaller error. */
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
                // Every term below is copied from the WRITER. Keep the two equal.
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

        /* ★★ #46 loop ROUND 2 (review-cs MAJOR-3) — SIX MORE `Last()` SITES.
         *
         * Round 1 replaced `Last()` with `LastOrDefault()` at HomePage.xaml.cs:3326 and
         * stopped there. The same statement stood SIX more times in this file, at the exit
         * of every method below. `Last()` THROWS "Sequence contains no elements" on an
         * empty NavigationStack, and the stack is empty during a teardown window — a
         * language change, an account switch, a shutdown.
         *
         * ★ THE COST IS NOT THE SAME AT EVERY CALLER, WHICH IS WHY ALL SIX ARE FIXED:
         *   · `StreamProcessor.receiveData` wraps its switch in a try/catch, so a throw
         *     there costs the rest of one message.
         *   · `SpixiPendingMessageProcessor.onMessageSent` and `onMessageExpired` have NO
         *     try/catch on the Spixi side, so a throw leaves our code and enters Core's
         *     pending-message loop, on the NETWORK thread.
         *   · `setContactStatus` threw BEFORE its own `else { shouldRefreshContacts =
         *     true; }` fallback, so the fallback could never run.
         *
         * ★ NO REAL UI PUSH IS DROPPED BY THIS. Every site already tests `page != null &&
         * page is HomePage`, so a null answer takes the path the code always took when the
         * top page was not HomePage. In `setContactStatus` that path is the refresh flag,
         * which is the correct recovery. The chat-page push above each site is a separate
         * statement through `Utils.getChatPage`, and it is untouched.
         *
         * ★ The `?.` chain covers `MainPage` as well. It is null before CreateWindow
         * assigns it and during teardown, and these hooks run on the network thread, which
         * does not wait for either. A NullReferenceException there is the same crash class
         * as the throw this fix removes. */
        public static void setContactStatus(Address address, bool online, int unread, string excerpt, long timestamp)
        {
            /* ★★ #1103: the DISPLAYED online state — friend.online alone stays true for the whole 300 s presence expiry.
             * One gate for every chats-row / contacts push (PresenceDisplay is display-only; Core's routing is untouched). */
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
                    // (#46 r1 A8) this hook runs on network threads and was hardened never to throw; a list changing under
                    // the lookup keeps Core's answer for this one push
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

        /* ★ N71 (#421) — THE ONE PLACE THAT LISTS THE LIVE SHELL SURFACES.
         *
         * Every "re-theme them all" helper this project has written has missed a
         * collection, and each miss cost a Damir F5: #251 (the EmptyDetail resting
         * pane), #284 (getChatPages), #288 MAJOR-1 (the open tx-detail pane kept the
         * old hide flag). The pattern is always the same — a new live surface is added
         * somewhere, and the enumerations that should have grown do not, because there
         * is no single one to grow. So there is one now, and both sweeps below run on
         * it. A new live surface is added HERE, once.
         *
         * Skipped by design: a page whose content we did NOT generate (MiniAppPage —
         * ★ N66 review MAJOR-1). We cannot re-theme third-party content, and reload()
         * would only restart it.
         *
         * `includeModal` is the ONE real difference between the two callers, and it is
         * not a wart — it is the reason MINOR-2 was left open in #385. The MODAL stack
         * (ContributorsPage, DevPage, the call-surface fallback) must never be
         * RELOADED on a theme flip: reloading a page during a live call is exactly the
         * risk that kept it out. A setTheme PUSH carries none of that risk — it swaps
         * a CSS attribute on a document that keeps running — so the push path sweeps
         * the modal stack and the reload path still does not. */
        private static List<SpixiContentPage> getLiveShellPages(bool includeModal)
        {
            List<SpixiContentPage> pages = new List<SpixiContentPage>();

            void add(Page? p)
            {
                /* ★ Session P: the blank chat spare (SingleChatPage, friend == null) is in
                 * no collection this method walks, and this is the belt (prewarm-chat-spec
                 * §3, last row): a theme push at it is wasted work — it is DROPPED on every
                 * flip and rebuilt in the new theme — and a reload() of it would destroy
                 * the boot signal its warm is waiting for. */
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
            // #225: overlay pages are live surfaces OUTSIDE the NavigationStack.
            foreach (SpixiContentPage overlay in SpixiContentPage.getOverlayPages())
            {
                add(overlay);
            }
            // #251: the default detail (EmptyDetail in HomePage.rightContent) is in
            // none of the collections above.
            // AND-1 (#329): read-only — must NEVER construct (pre-login theme reload).
            add(HomePage.InstanceOrNull()?.getDefaultDetailContent());
            /* ★ #46 audit: the STAGING slot, and PUSH-ONLY. pushPageLoaded is
             * load-then-present, so for the whole boot window the incoming page lives in
             * activePreload and is in no other collection — a theme flip landing there
             * reached nothing, and the page presented in the old theme and stayed there
             * (its document was generated with the old baked *SL{SpixiThemeName}).
             * It must NOT join the reload path: a reload mid-stage destroys the
             * ixian:onload signal the present is waiting for, and the page never appears.
             * Same reasoning, and the same slot, as #340's B-MAJOR-1 close-audit. */
            if (includeModal)
            {
                add(SpixiContentPage.getStagingPage());
                /* ★ #46 audit: the in-place CALL surface. CallPage normally stages itself
                 * as a ContentView inside the overlay host's grid and is held in a private
                 * static — no NavigationStack, no ModalStack, no overlayStack — so only its
                 * modal FALLBACK path was ever reachable here. Pre-existing (the old
                 * reloadAllPages missed it too), but this method now CLAIMS to be the one
                 * complete list, and a claim like that has to be true or it is worse than
                 * no claim. Push-only, like the staging slot: reloading a page during a
                 * live call is precisely the risk that kept the modal stack out of the
                 * reload sweep in the first place (#385 MINOR-2). */
                add(CallPage.getLiveSurface());
                /* ★ #926 (r-review MINOR-3): the LIVE LOCK. An in-place lock is in no navigation
                 * collection at all (the modalOverlayOp slot). The inset pushes need it: a rotation
                 * with the lock up left lock.html on the portrait top inset and a 0 bottom. The
                 * theme push now reaches it too, and that is safe AND wanted: lock.html defines
                 * setTheme, its own surface is pinned dark, and the "Use a different wallet?"
                 * dialog mounted on body outside the dark pin now follows an OS theme flip while
                 * the lock is up (r2 NIT-1). Push-only, like the two slots above; a reload here is
                 * the #385 MINOR-2 risk on the one surface that must stay up. */
                add(SpixiContentPage.liveLockPage());
            }

            return pages;
        }

        /* ★ N71 (#421) — the OS-theme-flip path PUSHES, it no longer reloads.
         *
         * The explicit Light/Dark pick has always pushed `setTheme` (SettingsPage's
         * ixian:appearance branch) and it works. The OS-follow path called
         * reloadAllPages instead, and once #385/N66 made that path REACHABLE the cost
         * arrived with it — N78: an evening OS auto-switch builds a fresh document,
         * home.html's Fix #8 unconditionally sends ixian:tab:tab1 on every boot, and
         * the user is yanked from wherever they were to Chats with every empty-state
         * gate re-armed. A reload also discards unsaved input (#385 MINOR-3: a typed
         * nickname, a picked avatar, a half-typed password).
         *
         * A PUSH creates no new document, so Fix #8 never fires and there is nothing
         * to re-arm. That is why N71 closes BOTH halves of the report, and why Fix #8
         * must NOT be patched on its own — it is correct for the case it was written
         * for (the Save-from-Account reload echo, #8).
         *
         * ★ #410: the name is READ here, per push, never remembered.
         * getResolvedAppearanceName resolves through isPlatformDark() live, so it is
         * the current OS answer and not the boot one. */
        /* ★ N71(a) — DAMIR F5 2026-08-19, and the sharpest lesson in this batch.
         *
         * There is NO exclusion here, and there must not be one. The #46 review round
         * asked for an `except = this` on the pick path, reasoning that the picker had
         * already applied the theme locally and that a self-push would poison its cached
         * "what does System resolve to" answer. The reasoning about the poisoning was
         * right. The remedy was wrong, and shipping it ALONGSIDE the shell-side guard
         * re-opened the exact defect this batch was written to close:
         *
         *   OS dark - appearance Light - the Account is open, so its document booted
         *   LIGHT and cached autoTheme='light'. The user picks SYSTEM. The shell paints
         *   from its cache, so light. C# resolves automatic to dark and pushes it to
         *   every surface EXCEPT this one. The whole app goes dark and the Account stays
         *   light: Damir's report, and the R5 N71(a) repro verbatim.
         *
         * The shell-side guard alone is correct AND complete, because it keys on the
         * SELECTED appearance rather than on who sent the push:
         *   - pick Light/Dark -> state.theme != 0 -> the pushed name is the PICK, so the
         *     cache is left alone. No poisoning. That is the review's concern, handled.
         *   - pick System     -> state.theme == 0 -> the pushed name IS the OS answer, so
         *     the cache refreshes and the Account follows. That is N71(a), handled.
         * One rule, both cases, and the page that owns the picker is never left out of
         * the sweep it is supposed to be part of.
         *
         * The parameter is GONE rather than left unused: an unused exclusion hook on a
         * sweep is an invitation to re-add exactly this bug. */
#if ANDROID
        /* ★ AND-45 (Session Y): the nav-bar inset can change at runtime — gesture ⇄ 3-button
         * mode, a rotation that moves the bar to a side edge (never a keyboard round: the
         * published value is keyboard-independent, MainActivity.publishBottomInset) — and the
         * carrier is baked at generatePage time, so every LIVE shell gets the new value
         * pushed. Same enumerator as the theme push (#421: one list, grown once), push-only,
         * fenced per page; a page whose document has no `setInsetBottom` global is not in
         * this list (mini-apps have no generated content). Called from the insets listener
         * on the UI thread. */
        /* ★ #924: the TOP inset's live push — the mirror of the bottom's below. The status bar
         * changes height on rotation on a cutout phone (portrait clears the punch-hole, landscape
         * does not), and every open document must follow or its chrome pads by the old value.
         * Every redesigned shell defines window.setInsetTop in its head script (AND-7). The parked
         * Account (#315) is dropped for the same reason as in the other two pushes: it would
         * re-present with a stale inset. */
        /* #922 (r-review MAJOR-2): every inset push drops the PARKED warm Account (#315) — it is in
         * none of the collections, it would re-present with yesterday's inset, and a value that
         * has not changed since is never re-pushed. Same answer as the theme path: the next open
         * rebuilds. */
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
                SpixiContentPage.disposeParkedOverlay();   // #926 NIT-9: ALWAYS — the latch already holds the value, a throw must not strand a parked page on a stale inset
            }
            /* ★ #926 (r-review MINOR-4): the in-call strip's NATIVE height is 64 + TopInsetDip
             * (CallPage.applyStageLayout), re-read only on a host-grid size change; call.html's
             * --safe-top now moves on this push, a separate event with no guaranteed order.
             * Re-assert the stage here so the two cannot disagree across a rotation. */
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
                SpixiContentPage.disposeParkedOverlay();   // #926 NIT-9: ALWAYS — the latch already holds the value, a throw must not strand a parked page on a stale inset
            }
        }

        /* ★ #922 (Session AC): the side insets ride the same enumerator and the same fence — every
         * generated document defines `setInsetSides` in its head (a bare-global push into a document
         * without the handler throws before the dispatcher can catch it, #258), mini-apps are not in
         * this list. Called from the insets listener on the UI thread, only on a CHANGE. */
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
                SpixiContentPage.disposeParkedOverlay();   // #926 NIT-9: ALWAYS — the latch already holds the value, a throw must not strand a parked page on a stale inset
            }
            CallPage.relayoutStageForInsets();   // ★ #1074: the in-call CARD's side margins carry the side insets
        }
#endif

        public static void pushThemeToAllPages()
        {
            string themeName = ThemeManager.getResolvedAppearanceName();
            /* ★ Session P (prewarm-chat-spec §2): the blank chat spare's document was
             * generated in the OLD theme and it receives no push (it is in no enumerator).
             * Drop it here — the ONE home both theme paths share — and the next warm
             * rebuilds it in the new theme. The #315 lesson, applied before it can recur. */
            SpixiContentPage.dropSpareChat("theme");
            int pushed = 0;   // ★ S16 (#1311 (a)): the [THEME] push line's count
            foreach (SpixiContentPage page in getLiveShellPages(true))
            {
                try
                {
                    /* ★ Session N (legacy purge): the branch that reload()ed pages which
                     * could not re-theme from a push (`!page.rethemesByPush`) is GONE with
                     * the four legacy documents that were its only members — their theme
                     * was a <link href="css/*SL{SpixiThemeMode}"> baked at generatePage
                     * time. Every page this sweep enumerates now loaded a redesigned
                     * shell, which defines the setTheme global (17 via theme-runtime.js, #421;
                     * empty_detail.html — the one bundle-less shell — defines its own
                     * window.setTheme by hand), so the push below is the whole sweep. The staging-slot guard that
                     * lived inside that branch went with it: a staged page is never
                     * reloaded here because nothing here reloads any more. Reversal: git
                     * restore this branch + SpixiContentPage.rethemesByPush. */
                    Utils.sendUiCommand(page, "setTheme", themeName);
                    pushed++;
                    /* ★ #46 audit: the NATIVE backing has to move with the shell. reload()
                     * ran applyPageSurfaceColor on the way through; a push does not, and
                     * pageSurfaceColor is baked at loadPage time. Left stale it is visible
                     * exactly where it was introduced to help — the pre-paint frame (N1/N3)
                     * and the keyboard/transition backing — as a light band behind a dark
                     * shell. Marshalled because it touches BackgroundColor.
                     *
                     * ★ break-my-verdict MAJOR-1: this is applyPageSurfaceColor and NOT
                     * applyPlatformPageChrome, which was the first cut. That method looks
                     * page-local and is not — on Android it calls setEdgeToEdge, which
                     * paints the ONE activity root view and the ONE window insets
                     * controller, so running it per page made the LAST page enumerated
                     * decide the system-bar glyph colour and silently overwrote the
                     * repaintSystemBarsFor(null) that both callers run from the VISIBLE
                     * page just before the sweep. On the Wallet tab that is dark glyphs
                     * over the dark hero: the #407–#410 bar round, undone. */
                    MainThread.BeginInvokeOnMainThread(() =>
                    {
                        try { page.applyPageSurfaceColor(); }
                        catch (Exception ex) { Logging.warn("pushThemeToAllPages (surface): " + ex.Message); }
                        // ★ S10 #46 r1 M5: AFTER the surface pass — the chat's stage + content grounds (its WebView stays transparent, F1)
                        try { SpixiContentPage.recolourStagedGrounds(page); }
                        catch (Exception ex) { Logging.warn("pushThemeToAllPages (grounds): " + ex.GetType().Name); }
                    });
                }
                catch (Exception ex) { Logging.warn("pushThemeToAllPages: " + ex.Message); }
            }
            /* #315: the PARKED overlay (the warm Account, iOS-46) is deliberately in
             * none of the collections. It stays DISPOSED rather than pushed, and that
             * is a deliberate choice, not an oversight: a parked page is closed, so
             * dropping it costs the user nothing visible and the next open rebuilds it
             * correct — whereas pushing into a WebView that is parented but never
             * presented is an unverified claim, and the failure mode is the #315 one
             * (Account re-presents in yesterday's theme, forever). */
            SpixiContentPage.disposeParkedOverlay();
            /* ★ break-my-verdict MAJOR-1, belt: give the VISIBLE page the last word on
             * the system bars. (Written against the legacy reload() branch above, whose
             * async chrome pass repainted the bars from whichever page it belonged to;
             * that branch is gone — Session N — the belt stays: cheap, idempotent, and
             * it encodes the ★ #410 rule directly: the
             * bars are read from the surface that is actually on screen, never from
             * whatever happened to be last in a list. */
            MainThread.BeginInvokeOnMainThread(() =>
            {
                try { SpixiContentPage.repaintSystemBarsFor(null); }
                catch (Exception ex) { Logging.warn("pushThemeToAllPages (bars): " + ex.Message); }
            });
            Logging.info("[THEME] push name=" + S16FixRules.themeWord(themeName) + " pages=" + pushed);   // ★ S16 (#1311 (a)): fixed word + an integer
        }

        // Reload the webview contents on all pages in the navigation stack
        // On iOS it will also pop the current page in the navigation stack
        //
        /* ★ N71 (#421): the THEME no longer comes here — see pushThemeToAllPages.
         *
         * ⚠ HONEST NOTE (#46 audit): that leaves this method with NO callers at all.
         * The first draft of this comment claimed it was "now the LANGUAGE path"; it is
         * not. SettingsPage's language pick hand-rolls its own sweep (reloadShell +
         * reloadDefaultDetail + getChatPages) and says at its own call site that
         * reloadAllPages is deliberately not used there. So the "one enumerator" goal
         * is only half delivered: the theme paths share it, the language path still
         * does not, and the includeModal=false branch is currently unexercised.
         * It is left in place rather than deleted or repointed, because pointing the
         * language sweep here would change which surfaces a language pick reloads —
         * a real behaviour change that wants its own batch and its own F5, not a
         * ride-along in a theming round. Logged for Damir; do not read this method as
         * live code. */
        public static void reloadAllPages()
        {
            // ★ N66 (#385): until that batch the OS-theme-flip caller could never
            // reach this method (App.xaml.cs pinned UserAppTheme, so MAUI never
            // raised RequestedThemeChanged again after boot). It is reachable at any
            // moment now, on any navigation stack — so it must not throw on a page it
            // did not expect, and it must not strand the LATER pages when one reload
            // fails.
            foreach (SpixiContentPage page in getLiveShellPages(false))
            {
                try { page.reload(); }
                catch (Exception ex) { Logging.warn("reloadAllPages: " + ex.Message); }
            }
            // #315 (#46 r1 MAJOR-3): a PARKED overlay (warm Account, iOS-46) is
            // deliberately in none of the collections above — a language change would
            // re-present it in yesterday's strings, forever (the #251 class, new
            // instance). Drop the warm instance; the next open rebuilds it correct.
            SpixiContentPage.disposeParkedOverlay();
            SpixiContentPage.dropSpareChat("reload");   // ★ Session P: same class as the parked overlay
        }

        /* ★ #1166 P-03 — THE CHATS LIST NO LONGER REBUILDS IN FULL ON A SMALL CHANGE.
         *
         * A delivery receipt, a reaction and both edges of "typing…" used to raise `shouldRefreshContacts`, so the next
         * 1 Hz tick re-ran loadChats + loadContacts for the WHOLE roster (2 + N + 1 + 3N pushes before #1166) — on top of
         * the lone `addChat` the same event already pushed for its own row through HomePage.updateChat. When HomePage is
         * the live root, that lone row push IS the whole change: getFriendMessageHelper recomputes the row from Core's
         * state (tick, typing excerpt, reaction heart, unread, excerpt), and the shell patches that one row in place
         * (chats-shell.js patchChatRows; a reorder or a filter change falls back to a full render). When HomePage is NOT
         * the live root (a pushed page is on top), nothing was pushed, so the flag stays the recovery — the next tick
         * with HomePage on top flushes once. */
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
                    home.updateChat(friend, true);   // ★ #1166 r1 (C-M1): marked as a typing edge
                    return;
                }
            }
            catch (Exception ex)
            {
                Logging.warn("refreshChatRowLive: " + ex.GetType().Name);
            }
            shouldRefreshContacts = true;
        }

        /** ★ #1175 (#46 F1-2): re-push ONE chats row that is NOT a typing edge (the zeroed unread on a chat open): a lone
         *  addChat when HomePage is the live root — that push IS the whole change (#1166 P-03), no full flush — else the
         *  flag. Unlike refreshChatRow it raises the flag only when nothing was pushed.
         *  ⚠ NEVER THROWS: any failure degrades to the flag; the log line carries the TYPE only. */
        public static void pushChatRowLive(Friend friend)
        {
            try
            {
                HomePage? home = liveHome();
                if (home != null)
                {
                    home.updateChat(friend, false);   // NOT a typing edge (#1166 r1 C-M1 marks only refreshChatRowLive's), spelled out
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

        /* ★ C16 re-read (Session AD): the REMOTE delete IS persisted — the app's
         * StreamProcessor.receiveData calls base.receiveData FIRST, and Core's
         * handleMsgDelete → Friend.deleteMessage tombstones the row and recomputes
         * metaData.lastMessage before this method ever runs (a miss there returns null
         * and this path is never reached). What this method does is the UI half: drop
         * the bubble in the open conversation and re-push the chats row from Core's
         * recomputed lastMessage. The LOCAL delete (SingleChatPage's deleteMessage
         * context action) did the same store mutation but only the bubble half — the
         * chats row kept the deleted text until the next full flush, which is the gap
         * the shells' `spixi.exdel` hint used to paper over. refreshChatRow is that
         * missing half, shared by both paths. */
        public static void deleteMessage(Friend friend, int channel, byte[] msgId)
        {
            // ★ P0 #1155 (#46 r3 m2): Core blanked the row in memory only — write it before the next replacing read.
            CoreMessageWriter.arrivals.markDirty(friend.walletAddress.ToString(), channel);
            Utils.getChatPage(friend)?.deleteMessage(msgId, channel);
            ChatMediaStore.deleteMessage(friend.walletAddress, msgId);   // ★ photo1a PO-3 / PO-6: the kept thumbnail and peaks leave with the message — also when no chat page is open (never throws)
            SLastMessage.afterDelete(friend, msgId);   // ★ S10 F3 (#1254): Core's recompute may have kept the deleted photo as the excerpt
            refreshChatRow(friend);
        }

        /// <summary>
        /// Re-push one chats-list row from Core's CURRENT metaData.lastMessage — a lone
        /// addChat upsert when HomePage is the live root (an overlay-hosted conversation
        /// keeps it there), plus the refresh flag as the belt (the next 1 Hz tick runs a
        /// full flush if the lone push found no HomePage).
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

        /* CH8: reaction excerpt for the chats list (mirrors updateReactions' HomePage dispatch).
         *
         * ★ handover sweep O-17: THE REACTION STRING IS PEER-SUPPLIED AND IS NOW BOUNDED HERE.
         *
         * `reaction` arrives from the wire (Network/StreamProcessor.cs, the msgReaction case)
         * with no length limit, and this method is the ONE funnel between that read and the
         * push into the chats document. A reaction key is short by construction — the longest
         * legitimate value is an emoji sequence — so a very long one is not a reaction, it is a
         * cost: every event would marshal the whole string across the bridge.
         *
         * This is a SIZE bound, not an injection guard. Transport is Base64 and the shell
         * renders an excerpt through `textContent`, so no escaping question arises here. The
         * clamp follows the convention `Utils/SPayments.displayName` established for peer text:
         * a named maximum, and a cut that never splits a surrogate pair, so a truncated emoji
         * degrades to a whole character instead of a broken one.
         *
         * A hostile value therefore becomes its first REACTION_MAX UTF-16 units. That key does
         * not match any glyph the chat list knows, so the row degrades to a plain excerpt. */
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
