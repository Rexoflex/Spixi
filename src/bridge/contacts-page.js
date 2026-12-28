/**
 * contacts-page.js — the Contacts DIRECTORY / picker takeover, wired to the
 * frozen HomePage bridge (bridge-audit-A.md §5 HomePage + §3 ContactNewPage).
 *
 * Clean boundary (DECISIONS #167): the home shell owns the roster model (fed by
 * clearContacts/addContact/noContacts) and hands this module a bridge + a roster
 * accessor. This builds the full-viewport contacts takeover — createContactsPicker
 * — and translates its callbacks into EXISTING ixian: verbs. Nothing about
 * home.html's internals leaks in beyond { host, bridge, strings, getRoster,
 * onClose }, so a later standalone Contacts shell mounts the same call unchanged.
 *
 * Bridge mapping (HomePage):
 *   Add contact   → ixian:newcontact        (push ContactNewPage; audit :248/:529)
 *   Create group  → IN-SHELL (#265, Damir ⑤): the picker flips to multi-select
 *                   (confirm = the TOPBAR action) → createGroupSetup (name / photo /
 *                   blind) → `ixian:creategroup:<blind><name>:|addr|addr…` + the
 *                   photo pick via `ixian:groupavatar`. Both are NEW HomePage verbs
 *                   (#265, small C#) feeding the SAME HandlePickSucceeded core the
 *                   legacy picker used — so the redesign NEVER drops a shell over
 *                   wallet_recipient.html (the page shared with the MONEY recipient
 *                   picker, #232/#256). The legacy multi-picker is no longer used
 *                   for groups; `ixian:newchat` stays available but unwired here.
 *   Open chat     → ixian:chat:<address>     (start; audit :259)
 *   View contact  → ixian:details:<address>  (directory; audit :260 → ContactDetails)
 *   Launch app    → ixian:startappwith:<appId>:|<addr>   (purpose 'app')
 *
 * purpose 'start'  (FAB): Add contact + Create group actions; tap = open chat.
 * purpose 'directory' (topbar Contacts): Add contact only; tap = contact details.
 * purpose 'app' + appId (mini-app launch target): the picker opens straight into
 *   the SAME select grammar group creation uses, but SINGLE-select (exactly one
 *   target, groups allowed), and the topbar ✓ emits
 *   `ixian:startappwith:<appId>:|<addr>`.
 *
 *   Why a NEW verb and not the shipped `ixian:startAppMulti:<appId>`: that verb
 *   carries NO target — HomePage.onStartAppMulti (HomePage.xaml.cs:2775) answers it
 *   by pushing the LEGACY WalletRecipientPage(false, false) and picking the target
 *   natively, which is exactly the screen Damir is complaining about. Its handler is
 *   also matched with StartsWith("ixian:startAppMulti") but sliced at
 *   "ixian:startAppMulti:".Length, so appending a target to it would land the whole
 *   "<appId>:<address>" tail in appId. The payload grammar mirrors
 *   `ixian:creategroup:` (HomePage.xaml.cs:447) 1:1 minus the blind+name prefix, and
 *   feeds the SAME HandlePickAppMultiUserSucceeded core (HomePage.xaml.cs:2789):
 *   onJoinApp + StreamProcessor.sendAppRequest for the target. That core consumes
 *   addresses.First() only — ONE target — which is also all MiniAppPage supports
 *   today (its session id is sha3(appId) and it relays to a single peer), so the
 *   payload carries exactly one address: a byte-for-byte behaviour match with the
 *   legacy page, with the redesigned picker in front of it. The list grammar is
 *   kept so a future multi-user MiniAppPage needs no new verb.
 *
 * Takeover, not a page nav: the overlay is a fixed inset:0 panel (z below sheets)
 * mounted OVER the home shell and closed via its OWN back button — it NEVER emits
 * a navigation verb for back (the .chat-info-takeover pattern from chat.html).
 * Open chat AND create group close the takeover (C# opens the conversation over
 * home; leaving the setup panel mounted underneath let a user back out onto a
 * re-armed Create → duplicate group, Opus review of #265). Add contact AND view contact (directory) leave it open
 * UNDERNEATH the pushed C# page: back-from-ContactNewPage lands on the picker, and
 * back-from-ContactDetails lands on the DIRECTORY — not the chats list. Closing the
 * directory overlay before ixian:details would drop the user on tab1 on pop (the
 * bug this fixes). A successful add-request has C# chain pickSucceeded → the
 * conversation over the top.
 */
// ⚠ build-demo-bundle strips imports with a SINGLE-LINE regex (/^import .*$/gm)
// and has no alias support — so every import here must be ONE line with plain
// names (a multi-line import leaves its tail behind; an `x as y` alias survives
// into the bundle → "Unexpected identifier 'as'"). Both fail the syntax gate.
import { createContactsPicker, setPickerContacts, createGroupSetup, setGroupAvatar, setPickerMode, createAddContact, setAddContactAddress, setAddContactKnown, createAddContactSheet } from '../components/contacts-shell.js';
import { openSheet, closeSheet } from '../components/sheet.js';   // ★ #863: the add-contact chooser
import { isOverlayOpen, coverPage } from '../components/overlay.js';   // ★ #863: re-entrancy reads the stack, not a handle · the page under a panel takes no focus and no key
import { slideSubscreenIn, slideSubscreenOut } from '../components/subscreen-slide.js';
import { clearPressFeedback } from '../components/pressable.js';   // ★ #589: a press must not outlive the screen that owned it

// local handle so the returned controller can expose its own `setGroupAvatar`
// method without shadowing the component fn it delegates to.
const paintGroupAvatar = setGroupAvatar;

export function mountContacts({
  host = document.body, bridge, strings, purpose = 'start', appId = '', getRoster, onClose, onExitSettled,
  /* #836: a GETTER, not a value. The window can be resized (or the divider dragged)
     while this takeover is open, so the pane state is read at the moment Add contact is
     tapped rather than snapshotted at mount. Absent → the #827 in-shell takeover, which
     is the behaviour every host had before this option existed. */
  paneAvailable,
  /* ★ #1080 F1 (#1077 option a, Damir's pick): the Account → Contacts hand-off mounts the
     takeover with NO entry slide. The L14 handshake sends `ixian:coverpainted` two frames
     after this mount and HomePage then pops the Account page; with the 300 ms slide the
     cover was still mostly off-screen at that moment, so the release uncovered the chats
     list under it for ~0.2 s (Damir's video, frame by frame). On that path the Account page
     IS the visual cover — the swap is one frame, Account → Contacts. Every other opener
     (FAB, topbar Contacts, app picker) keeps the slide. */
  enterInstant = false,
  /* ★★ B7 (office walk #1084, Mac: "back from Contacts flashes the previous screen"). A Back that
     hands off to a NATIVE page (the Account hop: onClose sends `ixian:settings`) must not slide this
     takeover off before that page is on glass — on desktop Account is never parked (#315 is narrow-
     only), so it boots cold and the tab under the takeover (Wallet) showed for the whole gap.
     `holdBackExit(release)`: this takeover STAYS until the host calls release() (the host's C#
     "Account shown" signal, with its own backstop); release() then removes it at once, because the
     native page already covers it. Absent → the Session H slide, as before. */
  holdBackExit = null,
  /* ★ #1093 (Damir, Android recording: FAB → pick a contact showed the chats list for ~2 frames before
     the conversation). Opening a chat from the 'start' picker removed this takeover AT ONCE while the
     conversation was still loading natively, so the list under it was on glass in between.
     `holdChatExit(release)`: the same hold as holdBackExit, for the chat open — the takeover STAYS until
     the host's C# "chat shown" signal (onChatShown, with its own backstop). Absent → removed at once. */
  holdChatExit = null,
} = {}) {
  /* ★ #589 (Damir F5 2026-08-26): "a mini app that opens the contacts picker leaves
     a pressed-row rectangle over the new screen." A takeover COVERS the list, it does
     not hide the document — so neither `pagehide` nor `visibilitychange` fires, the
     pressed row stays connected, and its fill/fade timers keep running underneath
     this screen. Clearing here, in the screen being opened, covers every host that
     opens the picker — including a host written later. See pressable.js. */
  clearPressFeedback();

  const overlay = document.createElement('div');
  overlay.className = 'contacts-takeover';

  let closed = false;
  /* ★ C4 (#547): onClose carries the REASON — 'back' when the user pressed the
     takeover's own Back (the return-to-Account hop keys on it), anything else when
     the shell closed it programmatically (a tab tap, an app launch, a chat open). */
  /* ★ #863: the add-contact chooser sheet sits on the SHARED stack (host), above this
     takeover — so a programmatic close of the takeover must take it down too, or a tab
     tap under an open chooser leaves a sheet over nothing. Declared here, above close(). */
  let addSheet = null;
  const closeAddSheet = (opts) => { if (addSheet) { const s = addSheet; addSheet = null; closeSheet(s, opts); } };

  const close = (reason) => {
    if (closed) return;
    closed = true;
    closeAddSheet();
    /* ★ Session H (walk row 31): the user's OWN Back — arrow, hardware back, the edge
       swipe, all of which arrive here as 'back' — slides the takeover off the list it
       covered (the native pop grammar, #707). A programmatic close ('auto': a tab tap,
       an app launch, a chat open) removes it at once, because the thing replacing it
       brings its own transition and a second one underneath would only fight it.
       The shell's state changes (onClose: handle nulled, C# told) run NOW, not after
       the slide — only the pixels linger, and the `closed` latch is the second-exit guard. */
    const settled = () => { if (onExitSettled) { try { onExitSettled(); } catch (e) {} } };
    const hold = reason === 'back' ? holdBackExit : (reason === 'chat' ? holdChatExit : null);   // ★ #1093
    if (typeof hold === 'function') {
      let released = false;
      const release = () => { if (released) return; released = true; overlay.remove(); settled(); };
      /* #46 r1 + r2 M1: a held cover takes no taps and no focus — but the COVER itself must stay hit-testable: an
         inert node is hit-tested as if it had pointer-events:none, so an inert cover passed clicks to the hidden page
         under it. Its CHILDREN go inert (out of the tab order and the a11y tree); the cover's own box absorbs the
         click, and it takes the focus itself (r3 n1) so the focus does not stay on a control of the hidden shell
         (Shift+Tab can still leave it — the hold lasts ≤ 900 ms for Account, ≤ 1500 ms for a chat open (#1093), and the native page covers the WebView). */
      for (const c of overlay.children) c.inert = true;
      overlay.tabIndex = -1;
      try { overlay.focus({ preventScroll: true }); } catch (e) {}
      try { hold(release); } catch (e) { release(); }
    } else if (reason === 'back') slideSubscreenOut(host, overlay, () => { overlay.remove(); settled(); }, { positioned: false });
    else overlay.remove();
    if (onClose) onClose(reason === 'back' ? 'back' : 'auto');
  };

  /* #265 ⑤ — step 2: group setup (name / photo / blind) over the picker. The
   * avatar pick round-trips through C# (ixian:groupavatar → native picker →
   * loadGroupAvatar push, resolved by the shell's pending ctrl). Create emits
   * ixian:creategroup:… — C# builds the group and opens the conversation, which
   * tears this takeover down anyway; we close on the C# ack path via done(). */
  let groupCtrl = null;         // pending avatar-pick ctrl (one at a time)
  let groupPanel = null;
  const openGroupSetup = (members) => {
    // Opus MAJOR-6: a group needs ≥2 members — C# rejects a 1-member payload and
    // only LOGS, so Create would silently do nothing forever. Guard at the gate.
    if (!members || members.length < 2) return;
    bridge.send('ixian:groupreset');          // MAJOR-3: drop any abandoned temp photo
    groupPanel = createGroupSetup({
      members,
      strings,
      onBack: () => {                         // back to the multi-select, selection intact
        groupPanel.remove();
        groupPanel = null;
        if (groupCtrl) { groupCtrl.fail(); groupCtrl = null; }   // release a pending pick
        picker.hidden = false;
      },
      onPickAvatar: (ctrl) => { groupCtrl = ctrl; bridge.send('ixian:groupavatar'); },
      onCreate: ({ name, blind, addresses }, ctrl) => {
        if (addresses.length < 2) { ctrl.fail(strings.groupNeedsTwo || 'Select at least 2 people to create a group.'); return; }
        // grammar mirrors the legacy ixian:select payload 1:1 (HomePage parses it)
        bridge.send('ixian:creategroup:' + (blind ? '1' : '0') + encodeURIComponent(name) + ':|' + addresses.join('|'));
        ctrl.done();
        // Opus MAJOR-5: close the takeover — C# opens the new conversation over the
        // home shell; leaving the setup panel mounted underneath let a user back out
        // of the chat onto a re-armed Create button (duplicate group).
        close();
      },
    });
    picker.hidden = true;                     // keep it mounted: back restores the selection
    overlay.append(groupPanel);
    coverPage(groupPanel);
  };

  /* purpose 'app' — confirm the multi-user launch targets. Close FIRST, then send:
   * C# pushes the MiniAppPage over the home shell (onJoinApp), and leaving this
   * takeover mounted underneath would let a user back out of the app onto a
   * re-armed ✓ → a duplicate session (the same MAJOR-5 hazard as group create). */
  const startAppWith = (selected) => {
    // ONE target — the picker is single-select on this path and C# opens a single
    // session against a single friend/group; slice() is the belt-and-braces.
    const addresses = (selected || []).map((c) => c && c.address).filter(Boolean).slice(0, 1);
    // no appId = a mis-wired mount; no target = C# would only log and drop it.
    if (!appId || addresses.length < 1) return;
    close();
    bridge.send('ixian:startappwith:' + appId + ':|' + addresses.join('|'));
  };

  /* ★★ Session T — ADD CONTACT IN THIS WEBVIEW (Damir, twice: "it still stutters").
   * `ixian:newcontact` pushed ContactNewPage, which boots its own WebView — the cold
   * Chromium boot #803 measured at 130–230 ms on the main thread. This takeover is
   * already open, so the add screen mounts over the picker exactly the way group setup
   * does above: hide the picker (keep it MOUNTED so back restores it untouched), append
   * the panel, and drop it on the way out.
   * ⚠ The page is NOT deleted and its verbs are unchanged — `processQRResult` still
   * constructs it, and so does the mini-app pick path. Only this entry point moved.
   * ★ The verbs are the SAME ones contact_new.html sends, answered by HomePage against
   * ContactNewPage's own core, so the two screens cannot disagree. */
  let addPanel = null;
  let addValidCtrl = null;     // the in-flight live-validation ctrl (checkAddress)
  let addValidFor = '';        // ★ CO4: the address that ctrl asked about
  let addSendCtrl = null;      // the in-flight send ctrl (request)

  const closeAddContact = () => {
    if (addSendCtrl) { try { addSendCtrl.fail(); } catch (e) {} addSendCtrl = null; }
    addValidCtrl = null;
    if (addPanel) { addPanel.remove(); addPanel = null; }
    picker.hidden = false;
  };

  /* ★★ #863 — THE CHOOSER COMES FIRST (Figma 11751:1401; Damir: "add the Add contact
   * sheet rather than screen, since UX is not good in screen"). Add contact no longer
   * lands on the whole form: a c-sheet asks WHICH way in, and the form above mounts on
   * the answer. Scan mounts the form AND opens the scanner, so the address the scanner
   * hands back (addScanResult → setAddContactAddress) has a field to land in and the
   * user reviews it before Send — the same round trip the form's own scan button already
   * made, minus the tap that reached it. Enter mounts the form with the field focused.
   * ⚠ The desktop fork above is untouched: with a detail pane on screen the form lands
   * in the other column, and a chooser over THIS column would answer the wrong question.
   * ⚠ The sheet is on the shared overlay stack, so the iOS back signal and Esc close it
   * first (dismissTopOverlay, #706) — nothing here has to know. */
  const mountAddContact = () => {
    if (addPanel) return addPanel;
    addPanel = createAddContact({
      strings,
      onBack: closeAddContact,
      // live validity — HomePage answers with onValidAddress / onKnownAddress.
      onCheckAddress: (addr, ctrl) => { addValidCtrl = ctrl; addValidFor = addr; bridge.send('ixian:checkAddress:' + addr); },
      /* ★ NO 6-SECOND GUESS. The standalone page has to arm one, because a rejection
       * there is a native alert with no push back and the button would latch in loading
       * for ever. HomePage answers this host with `onRequestResult`, so the ctrl is
       * resolved by the actual verdict. */
      onSendRequest: (addr, ctrl) => { addSendCtrl = ctrl; bridge.send('ixian:request:' + addr); },
      // "Add again" (only when C# offered it): the SAME verb and the same answer as Send; "" = a quiet un-latch.
      onAddAgain: (addr, ctrl) => { addSendCtrl = ctrl; bridge.send('ixian:request:' + addr); },
      onScan: () => bridge.send('ixian:contactscan'),
      /* "View contact" (#435(b)): close this panel and the takeover, then let HomePage
       * open the contact's own page — the shell has no business rendering it. */
      onViewContact: (addr) => { if (addr) { closeAddContact(); close(); bridge.send('ixian:details:' + addr); } },
      /* ★ #1360: the known row's avatar — the photo the roster this takeover already holds carries for that
       * address (read at answer time, so a re-flushed roster is the one asked), else null → the placeholder. */
      avatarFor: (addr) => {
        const roster = getRoster ? getRoster() : [];
        const hit = (roster || []).find((c) => c && c.address === addr);
        return hit && hit.avatar ? hit.avatar : null;
      },
    });
    picker.hidden = true;
    overlay.append(addPanel);
    coverPage(addPanel);
    return addPanel;
  };

  const openAddContact = () => {
    /* ★★ #836 / AND-41 — THE FORK (see home.html openAppsAdd for the full reasoning).
       A detail pane on screen means the C# page push is the right answer: it is the #256
       M7 routing that opens ContactNewPage BESIDE this picker, which is what Damir lost
       when #827 removed the push. The picker deliberately stays open and nothing closes —
       that is exactly the pre-#827 behaviour (`onAddContact: () => bridge.send(...)`),
       because the form lands in a different column, not over this one. */
    if (paneAvailable && paneAvailable()) { bridge.send('ixian:newcontact'); return; }
    if (addPanel) return;
    /* re-entrancy is read off the overlay STACK, not off the handle: onDismiss only fires
       after the exit transition, so a handle-only guard would make Add contact dead for
       the 200–400 ms a dismissed sheet is still sliding out (harness (e) caught it) */
    if (addSheet && isOverlayOpen(addSheet)) return;
    const sheet = createAddContactSheet({
      strings, host,
      onScan: () => { closeAddSheet(); mountAddContact(); bridge.send('ixian:contactscan'); },
      onEnter: () => {
        /* ★ S19 F2 (#1371, Android): the sheet goes INSTANTLY (no exit slide) — it is bottom:0, and the keyboard the
           focus below raises shrinks the viewport mid-slide, so a sliding sheet jumped up. Scan keeps today's close. */
        closeAddSheet({ instant: true });
        const panel = mountAddContact();
        // inside the tap that chose it, so the soft keyboard is allowed to come up with the field
        const input = panel.querySelector('.c-contacts-add__input');
        if (input) { try { input.focus({ preventScroll: true }); } catch (e) {} }
      },
      onDismiss: () => { if (addSheet === sheet) addSheet = null; },   // an older chooser's removal must not clear the newer handle
    });
    addSheet = sheet;
    openSheet(sheet);
  };

  const picker = createContactsPicker({
    contacts: getRoster ? getRoster() : [],
    purpose,
    strings,
    onBack: () => close('back'),           // close the takeover — never an ixian: nav verb (C4: the user's own Back)
    // Add contact → ContactNewPage. Leave the takeover OPEN underneath (see docblock).
    onAddContact: openAddContact,     // ★ Session T: in-shell, no page push (was ixian:newcontact)
    // Create group → IN-SHELL multi-select (the picker flips itself; the topbar
    // action confirms) → onNext → the group setup panel above (#265).
    onCreateGroup: () => {},
    onNext: (selected) => {
      if (purpose === 'app') { startAppWith(selected); return; }
      openGroupSetup(selected);
    },
    // start: tap opens the 1:1 conversation.
    onOpenChat: (c) => { if (c && c.address) { close('chat'); bridge.send('ixian:chat:' + c.address); } },   // ★ #1093: held until the chat is shown (holdChatExit)
    // directory: tap opens contact details (accepted → chat-info; pending → minimal).
    // Do NOT close first — leave the directory overlay mounted UNDER the pushed
    // ContactDetails page so back (C# pop → home) returns to the DIRECTORY, not the
    // chats list. (home.js openContacts closes any prior overlay before a new open,
    // so returning + tapping another contact can't double-stack the takeover.)
    onViewContact: (c) => { if (c && c.address) bridge.send('ixian:details:' + c.address); },
  });
  overlay.append(picker);
  host.append(overlay);
  if (!enterInstant) slideSubscreenIn(host, overlay, null, { positioned: false, append: false });   // ★ Session H: slides in over the list (instant on desktop / reduced motion — the stylesheet decides)
  coverPage(overlay);

  return {
    el: overlay,
    close,
    /** Refresh the roster while the takeover is open (bridge clearContacts/addContact re-flush). */
    setContacts(contacts) { setPickerContacts(picker, contacts); },
    /** C# loadGroupAvatar push (#265): resolve the pending avatar-pick ctrl. */
    setGroupAvatar(src) {
      if (groupPanel && src) paintGroupAvatar(groupPanel, src);
      if (groupCtrl) { groupCtrl.done(src); groupCtrl = null; }
    },
    /** Reset to browse mode (defensive; used if a flow is abandoned). */
    resetMode() { setPickerMode(picker, 'browse'); },

    /* ★ Session T — the add-contact screen's four C# answers, forwarded by the host
     * shell. Each is a no-op when the panel is not open, so a late push after the user
     * backed out cannot throw or resurrect anything. */
    /* ★ CO4 (Session AD): C# echoes the address it validated. Resolve ONLY the ctrl
       that asked about it — a slow answer for A must not show ✓ on B. An old exe
       sends no argument; that form resolves the current ctrl as before. */
    addValidAddress(checked) {
      if (!addValidCtrl) return;
      if (checked != null && String(checked) !== '' && String(checked) !== addValidFor) return;
      try { addValidCtrl.done(); } catch (e) {}
      addValidCtrl = null;
    },
    addKnownAddress(kind, address, nick, checked, offer) {
      if (!addPanel) return;
      // 'contact' and 'self' are NOT failures — they never resolve the ✓ ctrl (#435(b));
      // the panel itself is the answer. Drop the ctrl so a later stale reply can't.
      addValidCtrl = null;
      setAddContactKnown(addPanel, kind, address, nick, checked, offer);
    },
    /** → true when the request went out for the user who still waits here (the host then shows the Chats list). */
    addRequestResult(ok, message) {
      if (!addSendCtrl) return false;
      const ctrl = addSendCtrl;
      addSendCtrl = null;
      if (String(ok) === '1') {
        try { ctrl.done(); } catch (e) {}
        closeAddContact();
        return true;
      }
      try { ctrl.fail(message || ''); } catch (e) {}
      return false;
    },
    addScanResult(address) {
      if (!addPanel || !address) return;
      setAddContactAddress(addPanel, address);
    },
  };
}
