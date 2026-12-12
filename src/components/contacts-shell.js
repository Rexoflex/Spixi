/**
 * contacts-shell — FAB contacts picker · add-contact · group setup
 * (docs/contacts-spec.md; Phase 1 #2). Bridge grammars: ContactNewPage
 * (bridge-audit-A.md §3) + WalletRecipientPage (§14).
 *
 * createContactsPicker({ contacts, purpose = 'start', onAddContact, onCreateGroup,
 *                        onOpenChat, onViewContact, onNext, onBack, strings })
 *   contacts: [{ name, address, avatar, online, type: 0|1|2, pending }]
 *   purpose 'start' (FAB): actions = Add contact + Create group; tap = onOpenChat.
 *   purpose 'directory' (topbar Contacts): action = Add contact only; tap =
 *   onViewContact (contact details) — group creation stays with the FAB (start
 *   affordance), the directory is for finding/inspecting people.
 *   purpose 'app' (mini-app launch target): opens DIRECTLY in the SAME select
 *   grammar group creation uses (topbar ✓ confirms → onNext(selected)), with the
 *   differences the launch target demands: it selects EXACTLY ONE target (rows are
 *   radios — C# opens one session against one friend/group, so a second pick would
 *   be silently dropped), GROUPS are selectable (a mini-app can be joined against a
 *   group friend — WalletRecipientPage(payment:false) listed groups too), and the
 *   topbar back leaves the picker outright (there is no browse state to fall back
 *   to). No action rows — the picker IS the task.
 *   Free fns (#44): setPickerMode(el, 'browse'|'multi') · getPickerSelection(el)
 *                   · setPickerSelection(el, addresses) · setPickerContacts(el, contacts)
 *
 * createAddContact({ onCheckAddress, onSendRequest, onScan, onOpened, onBack, strings })
 *   onCheckAddress(address, ctrl) — ctrl.done() = valid ✓ (checkAddress is
 *   SILENT on failure, bridge-audit-A.md:201 — no live "invalid" state).
 *   onSendRequest(address, ctrl)  — ctrl.done() → success morph → onOpened(address);
 *                                   ctrl.fail(msg) → inline error (never an alert).
 *   Free fn: setAddContactAddress(el, address)  (bridge setAddress / QR return)
 *
 * createGroupSetup({ members, onPickAvatar, onCreate, onMembersChange, onBack, strings })
 *   onCreate({ name, blind, addresses }, ctrl) — shell emits
 *   ixian:select:<blindFlag+name>:|addr|… ('1'/'0' + name, bridge-audit-A.md:530).
 *   Group name must be non-empty and must NOT contain ':|' (C# split hazard,
 *   bridge-audit-A.md:544) — gated here, inline error, never sent.
 *   Free fn: setGroupAvatar(el, src)
 *
 * All async callbacks ride a one-shot ctrl and are #141-m4 guarded (a sync
 * throw routes to the fail path — no wedged latches).
 */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { discGrad } from './disc.js';
import { createAvatar, truncateAddressMiddle } from './avatar.js';
import { createTopbar } from './topbar.js';
import { createButton, setLoading, setSuccess } from './button.js';
import { createSearchField } from './search-field.js';
import { createBadge } from './badge.js';
import { createChip, setChipSelected } from './chip.js';
import { overlayId } from './overlay.js';
import { createSheet } from './sheet.js';   // ★ #863: the add-contact chooser sheet
import { createEmptyState } from './empty-state.js';
import { illoAddContact } from './illustrations.js';   // ★ S11 B (#1262): the add-contact sheet art
import { trackRowHover, snapRowHover, carryRowHover, restoreRowFocus } from './chatlist-item.js';   // ★ #1171: hover + focus across a roster re-flush

function contactsCtrl(onDone, onFail) {          // one-shot (settingsCtrl grammar)
  let used = false;
  return {
    done: (payload) => { if (used) return; used = true; onDone(payload); },
    fail: (msg) => { if (used) return; used = true; onFail(msg); },
  };
}

function disc(hue, glyph) {
  const d = document.createElement('span');
  d.className = 'c-disc';
  d.dataset.hue = hue;
  d.dataset.grad = String(discGrad(glyph));
  d.append(icon(glyph, { size: 20 }));
  return d;
}

/* ————————————————————————— picker ————————————————————————— */

const pickerState = new WeakMap(); // el → { mode, selected, query, contacts, opts, els }

/* purpose 'app' = the multi-user mini-app launch target picker. Same multi-select
 * grammar as group creation, different rules (min 1 · groups allowed · back exits). */
function isAppPick(st) { return st.opts.purpose === 'app'; }

/* #276 (#211 canon sweep): a nick wins; a nameless row — or one whose "nick" is
 * really its address echoed back (C# addContact sends nickname = address for
 * contacts without one) — shows the address MIDDLE-TRUNCATED, never in full
 * (Damir F5: directory rows rendered full base58 titles). Same guard as
 * chatlist-item.js:134. Full address stays on the profile's address FIELD. */
function hasNick(c) { return !!c.name && c.name !== c.address; }
function displayName(c) {
  if (hasNick(c)) return c.name;
  return c.address ? truncateAddressMiddle(c.address, 9, 6) : (c.name || '');
}

// List-row identity subline (spec §7①: no usernames in Spixi — a named row shows
// the Ixian address beneath the nickname). Middle-truncate so it reads as an
// identity token, not a name, and both ends stay visible (CSS end-ellipsis would
// hide the tail). Full address lives in the profile. §9: to show the contact's
// ORIGINAL nick under a user-set custom name, the roster must send both names —
// today addContact() carries one resolved nickname only (bridge-audit-A.md:540).
function shortAddress(a) {
  const s = String(a || '');
  return s.length > 17 ? s.slice(0, 9) + '…' + s.slice(-6) : s;
}

function sortedContacts(contacts) {
  // named A–Z first, address-only (no name) after, by address (spec §3a)
  // #279: "named" = hasNick, NOT truthy c.name — an echo contact (name === address,
  // the C# echo class from #276) DISPLAYS as a truncated address, so sorting it
  // among the real names would scatter address-looking rows through the A–Z block.
  const named = contacts.filter((c) => hasNick(c));
  const bare = contacts.filter((c) => !hasNick(c));
  named.sort((a, b) => a.name.localeCompare(b.name));
  bare.sort((a, b) => (a.address || '').localeCompare(b.address || ''));
  return named.concat(bare);
}

function pickerRow(c, st) {
  const { strings } = st.opts;
  const multi = st.mode === 'multi';
  // F2: address-less contacts can't be keyed into the selection Set (falsy/dupe
  // address collapses distinct rows into one Set entry) — block them from
  // multi-select the same way pending/bot rows are blocked.
  // purpose 'app': the "can't be added to GROUPS" rule (type 2 = bot) does not
  // apply — an app invite is a stream request to one friend, not group membership.
  // A PENDING contact still can't receive one (no accepted handshake yet).
  const blocked = multi && (c.pending || (c.type === 2 && !isAppPick(st)) || !c.address);

  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'c-contacts__row';
  if (c.address) row.dataset.address = String(c.address);   // ★ #1166 V-4: the cap sync finds the row
  if (c.pending) row.dataset.pending = '';
  if (blocked) {
    row.disabled = true;
    row.dataset.blocked = '';
  }

  row.append(createAvatar({ src: c.avatar || null, name: c.name || '', address: c.address || '', size: 48, online: !!c.online, group: !!c.isGroup }));

  const col = document.createElement('span');
  col.className = 'c-contacts__col';
  const name = document.createElement('span');
  name.className = 'c-contacts__name';
  name.textContent = displayName(c);
  col.append(name);
  // C9 (a11y): a row DISABLED in multi-select must say WHY on its sub-line — bots
  // ("can't be added to groups") and pending contacts ("can't be added until they
  // accept") both. Browse mode is unchanged: the sub-line stays the identity line.
  const blockedReason = !blocked ? ''
    : (c.type === 2 ? (strings.noGroupCapability || 'Can’t be added to groups')
      : (c.pending ? (strings.noGroupPending || 'Can’t be added until they accept') : ''));
  const sub = document.createElement('span');
  sub.className = 'c-contacts__sub';
  sub.textContent = blockedReason
    // #276: name === address (C# echo) is NOT a nick — those rows title as the
    // truncated address, so the sub must not repeat it; they read "Address-only".
    || (hasNick(c) ? shortAddress(c.address) : (strings.addressOnly || 'Address-only contact'));
  col.append(sub);
  row.append(col);

  if (c.pending) {
    const badge = createBadge({ label: strings.requestSent || 'Request sent', type: 'warning', weight: 'tonal' });
    badge.classList.add('c-contacts__badge');
    row.append(badge);
    // F16: the badge's plain text would otherwise fold into the row's flattened
    // accessible name in visual order (ambiguous) — an explicit label states the
    // pending state distinctly without repeating it twice. C9: in multi-select the
    // row is also disabled, so the label carries the reason too (a disabled control
    // is otherwise announced with no explanation).
    const pendingSuffix = strings.contactPendingLabel || 'request sent';
    const pendingReason = blocked && blockedReason ? ', ' + blockedReason : '';
    row.setAttribute('aria-label', displayName(c) + ', ' + pendingSuffix + pendingReason);
  }

  // A BLOCKED row (pending contact / no address) is still a child of the picker's
  // list — and for purpose 'app' that list is a role="radiogroup". A bare element
  // inside a radiogroup is not accountable to the group, so present it as what it
  // is: an unavailable option (disabled radio, unchecked). Group/checkbox mode has
  // no such container, so its blocked rows stay plain buttons.
  if (multi && blocked && isAppPick(st)) {
    row.setAttribute('role', 'radio');
    row.setAttribute('aria-checked', 'false');
    row.setAttribute('aria-disabled', 'true');
  }

  if (multi && !blocked) {
    // F4: independent multi-select roster → role=checkbox/aria-checked is the
    // idiomatic mapping (not aria-pressed, which is for toggle buttons).
    // purpose 'app' selects exactly ONE target (see APP_MAX_TARGETS), so its rows
    // are RADIOs — mutually exclusive, and the row a tap deselects is the one that
    // was picked before it.
    const selected = st.selected.has(c.address);
    row.setAttribute('role', isAppPick(st) ? 'radio' : 'checkbox');
    row.setAttribute('aria-checked', String(selected));
    const check = document.createElement('span');
    check.className = 'c-contacts__check';
    check.setAttribute('aria-hidden', 'true');
    check.append(icon('check', { size: 16 }));
    row.append(check);
    row.addEventListener('click', () => {
      const on = !st.selected.has(c.address);
      if (isAppPick(st)) {
        // single-target: a new pick REPLACES the old one. Rows are patched in
        // place (not re-rendered) so the tapped row keeps keyboard focus.
        for (const other of st.els.list.querySelectorAll('[aria-checked="true"]')) {
          other.setAttribute('aria-checked', 'false');
        }
        st.selected.clear();
        if (on) st.selected.add(c.address);
        row.setAttribute('aria-checked', String(on));
        syncNext(st);
        return;
      }
      if (on && st.selected.size >= selectMax(st)) return;   // ★ #1166 V-4: the cap (the row is disabled too — belt)
      if (on) st.selected.add(c.address); else st.selected.delete(c.address);
      row.setAttribute('aria-checked', String(on));
      syncNext(st);
    });
  } else if (!multi) {
    row.addEventListener('click', () => {
      if (st.opts.purpose === 'directory') { if (st.opts.onViewContact) st.opts.onViewContact(c); }
      else if (st.opts.onOpenChat) st.opts.onOpenChat(c);
    });
  }
  return row;
}

function renderPickerList(st) {
  const { list, empty, zero } = st.els;
  const { strings } = st.opts;
  // preserve scroll across a full rebuild — the directory roster re-flushes on
  // every C# shouldRefreshContacts tick; resetting scrollTop mid-scroll is jarring.
  const prevScroll = list.scrollTop;
  /* ★ #1171: the roster re-flush rebuilds every row — the row under the mouse (keyed by address) is born with
     data-hover, a focused row gets the focus back (chatlist-item.js carryRowHover). */
  trackRowHover(list, '.c-contacts__row', (row) => row.dataset.address || '');
  const hoverSnap = snapRowHover(list);
  list.textContent = '';
  const needle = st.query.trim().toLocaleLowerCase();
  // iOS-26: People / Groups chips. MULTI mode (group creation) is people-only —
  // a group cannot be a member of a group — so the kind filter is pinned there.
  // chips earn their space only when there IS something to separate.
  // AUDIT MINOR-2: they can disappear (last group left / roster re-flush) while
  // 'groups' is still selected, which left an empty list and no visible control to
  // escape it. Reset BEFORE `kind` is read below, so this render already reflects
  // the fallback (calling setKind here would re-enter and then be overwritten).
  // purpose 'app' is the exception: its multi-select DOES list groups (a multi-user
  // app can be joined against a group friend), so the chips stay live there.
  const pinPeople = st.mode === 'multi' && !isAppPick(st);
  if (st.els.kinds) {
    const hide = pinPeople || !st.contacts.some((c) => c && c.isGroup);
    st.els.kinds.hidden = hide;
    if (hide && !pinPeople && st.kind !== 'all') {
      st.kind = 'all';
      if (st.els.syncKindChips) st.els.syncKindChips();
    }
  }
  const kind = pinPeople ? 'people' : (st.kind || 'all');
  const kindOk = (c) => kind === 'all' || (kind === 'groups' ? !!c.isGroup : !c.isGroup);
  const matches = sortedContacts(st.contacts).filter((c) => kindOk(c) && (!needle
    || (c.name || '').toLocaleLowerCase().includes(needle)
    || (c.address || '').toLocaleLowerCase().includes(needle)));

  if (st.contacts.length === 0) {                 // noContacts (bridge-audit-A.md:537)
    // MULTI (group setup) hides the Add-contact affordances entirely, so the
    // zero state's CTA would contradict the chrome — plain note there. purpose
    // 'app' is the exception: it has no browse state to back out into, so an
    // empty roster with no CTA is a dead end — keep the illustration + CTA.
    const invite = st.mode !== 'multi' || isAppPick(st);
    if (zero) zero.hidden = !invite;              // TRUE zero state — illustration + CTA
    empty.hidden = invite;
    if (!invite) {
      empty.dataset.kind = 'search';
      empty.querySelector('.c-contacts__empty-text').textContent =
        strings.noContacts || 'No contacts yet';
    }
    list.hidden = true;
    return;
  }
  if (zero) zero.hidden = true;
  if (matches.length === 0) {
    empty.hidden = false;
    empty.dataset.kind = 'search';
    empty.querySelector('.c-contacts__empty-text').textContent = needle
      ? (strings.noMatches || 'No contacts match your search.')
      : (kind === 'groups'
        ? (strings.noGroups || 'No groups yet.')
        : (strings.noPeople || 'No contacts yet.'));
    list.hidden = true;
    return;
  }
  empty.hidden = true;
  list.hidden = false;
  for (const c of matches) { const row = pickerRow(c, st); carryRowHover(list, row, hoverSnap); list.append(row); }
  restoreRowFocus(list, hoverSnap);
  syncGroupCap(st);                               // ★ #1166 V-4: a rebuilt list starts in the cap state
  list.scrollTop = prevScroll;                    // restore after the rebuild
}

function pickerNext(st) {
  if (!st.opts.onNext) return;
  // F2 belt-and-braces: drop any falsy address that reached the Set anyway
  const sel = st.contacts.filter((c) => c.address && st.selected.has(c.address));
  if (sel.length < selectMin(st)) return;   // MAJOR-6: the action is disabled below the minimum
  if (!isAppPick(st) && sel.length > GROUP_MAX_MEMBERS) return;   // ★ #1166 V-4: never past the cap (C# guards it too)
  // belt-and-braces: the app pick is single-target (the rows are radios, and
  // setPickerSelection is the only other way into the Set).
  st.opts.onNext(isAppPick(st) ? sel.slice(0, APP_MAX_TARGETS) : sel);
}

/* #265 (Damir ⑤): the multi-select CONFIRM lives in the TOPBAR (top-trailing —
 * the Signal/iOS-Messages grammar for "select then confirm"); the old full-width
 * bottom "Next" button is retired. The topbar title carries the live count, so
 * the action stays a single compact affordance. */
// A group needs at least TWO members (C# rejects fewer — Opus review MAJOR-6).
const GROUP_MIN_MEMBERS = 2;
// An app launch picks EXACTLY ONE target: C# opens one session against one
// friend/group (MiniAppPage still derives the session id from the app id alone and
// relays to that single peer), so a second pick would be silently dropped.
const APP_MIN_TARGETS = 1;
const APP_MAX_TARGETS = 1;
/* ★ #1166 V-4 (#1141): at most TEN picked members besides the creator — Core throws on a createGroup with more
 * than 10 participants on every receiver (CreateGroupMessage.cs:58): nobody joins, nobody is told. C# belt:
 * ChatsListRules.cs GroupLimit.MaxPicked in HomePage.HandlePickSucceeded. */
const GROUP_MAX_MEMBERS = 10;
function selectMin(st) { return isAppPick(st) ? APP_MIN_TARGETS : GROUP_MIN_MEMBERS; }
function selectMax(st) { return isAppPick(st) ? APP_MAX_TARGETS : GROUP_MAX_MEMBERS; }

/* ★ #1166 V-4: at the cap every unpicked checkbox row is disabled IN PLACE (focus kept) and described by the rule
 * line, which says why (C9). Rows blocked for their own reason are not checkboxes and are left alone. */
function syncGroupCap(st) {
  if (!st.els.list) return;
  const atCap = st.mode === 'multi' && !isAppPick(st) && st.selected.size >= GROUP_MAX_MEMBERS;
  const hintId = st.els.minHint ? st.els.minHint.id : '';
  for (const row of st.els.list.querySelectorAll('.c-contacts__row[role="checkbox"]')) {
    const capped = atCap && row.getAttribute('aria-checked') !== 'true';
    row.disabled = capped;
    if (capped) {
      row.dataset.capped = '';
      if (hintId) row.setAttribute('aria-describedby', hintId);
    } else if (row.hasAttribute('data-capped')) {
      delete row.dataset.capped;
      row.removeAttribute('aria-describedby');
    }
  }
}
// The multi-select confirm's label: "Next" (→ group setup) vs "Start" (→ launch).
function confirmLabel(st) {
  const { strings } = st.opts;
  return isAppPick(st) ? (strings.startAppAction || 'Start') : (strings.next || 'Next');
}
// The multi-select idle title (no selection yet).
function multiTitle(st) {
  const { strings } = st.opts;
  return isAppPick(st)
    ? (strings.selectAppTargets || 'Choose who to invite')
    : (strings.selectMembers || 'Select members');
}

function syncNext(st) {
  const n = st.selected.size;
  const { strings } = st.opts;
  const min = selectMin(st);
  if (st.els.nextAction) {
    st.els.nextAction.disabled = n < min;
    st.els.nextAction.setAttribute('aria-label',
      confirmLabel(st) + (n ? ' (' + n + ')' : ''));
  }
  const title = st.els.topbar && st.els.topbar.querySelector('.c-topbar__title');
  if (title) {
    title.textContent = n
      ? ((strings.selectedCount || '{n} selected').split('{n}').join(String(n)))
      : multiTitle(st);
  }
  // review MINOR-2: a mute disabled ✓ never told the user WHY (and a disabled button
  // isn't focusable, so SR users got nothing). State the rule in the sub-line.
  // Damir F5 2026-07-29: hiding this at the 2nd selection collapsed its line box and
  // JUMPED the whole contact list upward mid-tap — the worst possible moment to move
  // the row under someone's finger. The line now STAYS and just changes what it says:
  // the rule while it's unmet, the live count once it is. Same element, same height,
  // no reflow. (role="status" makes the swap an SR announcement too.)
  /* ★ #1166 V-4: group mode counts against the cap — "n / 10" once the minimum is met, and AT the cap the line
     becomes the limit line (the rows it disables point at it). Same element, one line, no reflow. */
  if (st.els.minHint) {
    st.els.minHint.hidden = false;
    const group = !isAppPick(st);
    st.els.minHint.dataset.cap = group && n >= GROUP_MAX_MEMBERS ? 'full' : '';
    if (group && n < GROUP_MAX_MEMBERS && n >= min) {
      /* ★ S20 G (#1379): the "n / 10" counter is an LTR ISOLATE — in an RTL document the bare "3 / 10" run was reordered
         to read "10 / 3". The line itself keeps the document direction (its alignment), only the count is isolated. */
      st.els.minHint.replaceChildren(groupCounterNode(strings, n));
    } else st.els.minHint.textContent = (group && n >= GROUP_MAX_MEMBERS)
      ? (strings.groupLimitNote || 'A group can have up to 10 members besides you.')
      : n >= min
      ? (strings.groupSelectedCount || '{n} selected').replace('{n}', String(n))
      : (isAppPick(st)
        ? (strings.appNeedsOne || 'Select at least one contact or group to invite.')
        : (strings.groupNeedsTwo || 'Select at least 2 people to create a group.'));
  }
  syncGroupCap(st);
}

/* ★ S20 G (#1379): "n / 10" as an LTR isolate (dir="ltr" → unicode-bidi: isolate), so the count reads n-then-cap in an
   RTL document too; the members head and the picker line share it. */
function groupCounterNode(strings, n) {
  const c = document.createElement('span');
  c.dir = 'ltr';
  c.textContent = (strings.groupCounter || '{n} / {max}').split('{n}').join(String(n)).split('{max}').join(String(GROUP_MAX_MEMBERS));
  return c;
}

/* A7 (#348, Damir F5): the single-select title depends on WHY the picker is open.
   Both entries used to read "Contacts", so the FAB — which already announces
   itself as "New chat" (home.html:666) — opened a screen with a different name.
   'start'     → "New chat"  (the FAB: pick someone to talk to)
   'directory' → "Contacts"  (the topbar entry: browse the roster)
   'app'       → multi-select, so it never reaches this branch.
   The key already exists and is already used on this flow (en-us.js:376). */
function pickerTitle(st) {
  const { strings, purpose } = st.opts;
  if (purpose === 'start') return strings.newChat || 'New chat';
  return strings.contacts || 'Contacts';
}

function renderPickerChrome(st) {
  const { strings } = st.opts;
  const multi = st.mode === 'multi';
  const topbar = createTopbar({
    variant: 'view',
    title: multi ? multiTitle(st) : pickerTitle(st),
    onBack: () => {
      // purpose 'app' has NO browse state to fall back to (it opens straight into
      // multi-select), so back there means "abandon the launch" → onBack.
      if (st.mode === 'multi' && !isAppPick(st)) setPickerMode(st.els.root, 'browse'); // back out of select, not out of the picker
      else if (st.opts.onBack) st.opts.onBack();
    },
    backLabel: strings.back || 'Back',
    /* ★ S19 F12 (#1371): the confirm is the TONAL LABELLED PILL (topbar.js `text` action, the "Add app" precedent) —
       "Next" (group) / "Start" (app invite) with the check glyph; syncNext keeps disabled + the count in the aria-label. */
    actions: multi
      ? [{ icon: 'check', text: confirmLabel(st), label: confirmLabel(st), onClick: () => pickerNext(st) }]
      : [],
  });
  st.els.topbar.replaceWith(topbar);
  st.els.topbar = topbar;
  // the topbar renders actions as icon-buttons in a trailing wrap
  st.els.nextAction = multi ? topbar.querySelector('.c-topbar__actions button') : null;
  st.els.actions.hidden = multi;
  if (st.els.minHint) st.els.minHint.hidden = !multi;   // the ≥2 rule only applies in multi
  if (multi) syncNext(st);
}

export function createContactsPicker({
  contacts = [], purpose = 'start', onAddContact, onCreateGroup, onOpenChat,
  onViewContact, onNext, onBack, strings = getStrings(),
} = {}) {
  const el = document.createElement('section');
  el.className = 'c-contacts';
  el.dataset.purpose = purpose;

  const st = {
    mode: 'browse', selected: new Set(), query: '', kind: 'all',   // iOS-26: People/Groups chip

    contacts: contacts.slice(),
    opts: { purpose, onAddContact, onCreateGroup, onOpenChat, onViewContact, onNext, onBack, strings },
    els: { root: el },
  };
  pickerState.set(el, st);

  // A7: the FIRST paint must already carry the purpose-correct title — this
  // topbar is what the user sees before any re-render (pickerTitle, above).
  st.els.topbar = createTopbar({ variant: 'view', title: pickerTitle(st), onBack });
  el.append(st.els.topbar);

  const body = document.createElement('div');
  body.className = 'c-contacts__body u-scroll';

  // top actions (browse mode only)
  const actions = document.createElement('div');
  actions.className = 'c-contacts__group';
  const actionRow = (hue, glyph, label, cb) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-contacts__action';
    b.append(disc(hue, glyph));
    const t = document.createElement('span');
    t.className = 'c-contacts__action-label';
    t.textContent = label;
    b.append(t);
    if (cb) b.addEventListener('click', cb);
    return b;
  };
  // #146/spec §3a icon gap resolved — 'user-plus' exported
  actions.append(actionRow('accent', 'user-plus', strings.addContact || 'Add contact', onAddContact));
  if (purpose === 'start') {                            // directory: no Create group (start affordance = FAB)
    actions.append(actionRow('primary', 'users', strings.createGroup || 'Create group', () => {
      setPickerMode(el, 'multi');
      if (onCreateGroup) onCreateGroup();
    }));
  }
  st.els.actions = actions;
  body.append(actions);

  // multi-select rule line (review MINOR-2): says WHY the confirm is inert at <2.
  const minHint = document.createElement('p');
  minHint.className = 'c-contacts__minhint';
  minHint.id = overlayId('contacts-minhint');   // ★ #1166 V-4: the capped rows' aria-describedby (unique per picker, the F17 rule)
  minHint.setAttribute('role', 'status');
  minHint.hidden = true;
  st.els.minHint = minHint;
  body.append(minHint);

  const search = createSearchField({
    placeholder: strings.searchContacts || 'Search contacts',
    onInput: (q) => { st.query = q; renderPickerList(st); },
    strings,
  });
  body.append(search);

  /* iOS-26 — People / Groups filter. Groups are back in the directory (a wiped
     chat history must not make a group unreachable) and in the 'start' picker, so
     the two kinds need separating. Same exclusive-chip grammar as the chats-list
     header (#218). Hidden while the roster holds no groups at all — a lone
     "People" chip is noise — and hidden in MULTI mode, where the list is pinned
     to people (renderPickerList). */
  const kinds = document.createElement('div');
  kinds.className = 'c-contacts__kinds';
  kinds.setAttribute('role', 'group');
  kinds.setAttribute('aria-label', strings.filter || 'Filter');
  const kindChips = [];
  const syncKindChips = () => {
    for (const { el: chipEl, value } of kindChips) {
      setChipSelected(chipEl, value === st.kind);
      chipEl.setAttribute('aria-pressed', value === st.kind ? 'true' : 'false');
    }
  };
  const setKind = (k) => {
    if (st.kind === k) return;
    st.kind = k;
    syncKindChips();
    renderPickerList(st);
  };
  for (const [value, label] of [
    ['all', strings.all || 'All'],
    ['people', strings.people || 'People'],
    ['groups', strings.groups || 'Groups'],
  ]) {
    // W3 (#336): default size — the small variant read as a different control
    // beside the chats-header chips (same-looking filter row, two sizes).
    const chipEl = createChip({ label, selected: value === 'all', strings });
    chipEl.setAttribute('aria-pressed', value === 'all' ? 'true' : 'false');
    chipEl.addEventListener('click', () => setKind(value));
    kindChips.push({ el: chipEl, value });
    kinds.append(chipEl);
  }
  st.els.kinds = kinds;
  st.els.setKind = setKind;
  st.els.syncKindChips = syncKindChips;
  body.append(kinds);

  const list = document.createElement('div');
  list.className = 'c-contacts__list';
  // purpose 'app' picks ONE target — its rows are radios, so the list is the group.
  // A radiogroup needs an ACCESSIBLE NAME (without one it announces as an unnamed
  // group and the user has no idea what the choice is FOR). Reuse the select-mode
  // title this picker already shows and already translates — no new copy, and the
  // spoken name matches the visible one. Roving tabindex / arrow-key navigation is
  // deliberately NOT added here: that is the deferred #205 item shared with every
  // other swatch/radio grammar in this codebase, and fixing it on one surface only
  // would make the keyboard model inconsistent.
  if (purpose === 'app') {
    list.setAttribute('role', 'radiogroup');
    list.setAttribute('aria-label', strings.selectAppTargets || 'Choose who to invite');
  }
  st.els.list = list;
  body.append(list);

  // NO-RESULTS note: a search or a People/Groups chip matched nothing. Plain
  // line, no art, no CTA — the roster is fine, the needle just missed.
  const empty = document.createElement('div');
  empty.className = 'c-contacts__empty';
  empty.hidden = true;
  const emptyText = document.createElement('p');
  emptyText.className = 'c-contacts__empty-text';
  empty.append(emptyText);
  st.els.empty = empty;
  body.append(empty);

  // TRUE zero state: the roster itself is empty (C# noContacts / an empty
  // loadContacts flush). Illustration + copy + the SAME "Add contact" action
  // the row above offers — no new verb, just a reachable one in the blank area.
  const zero = createEmptyState({
    illustration: 'contactsEmpty',   // ★ S11 A2 (#1263, R2-m5): the inline art's NAME — the SVG is deleted
    glyph: 'users',                                 // art blocked/missing → token glyph tile
    title: strings.noContacts || 'No contacts yet',
    body: strings.contactsEmptyBody
      || 'Add someone by their Spixi address or QR code. Then you can chat and send IXI.',
    actionLabel: strings.addContact || 'Add contact',
    actionIcon: 'user-plus',
    onAction: onAddContact,
    compact: true,                                  // the takeover already shows an actions row above
  });
  zero.classList.add('c-contacts__zero');
  zero.hidden = true;
  st.els.zero = zero;
  body.append(zero);

  el.append(body);

  // #265: the bottom "Next" bar is retired — the confirm is the TOPBAR action
  // (renderPickerChrome). No footer element remains.

  renderPickerList(st);
  // purpose 'app': the picker IS the multi-select — open in it, no browse detour.
  // Routed through setPickerMode so the chrome (topbar title + ✓ confirm, hidden
  // action rows, live min-hint) is built by exactly the same path group creation
  // uses; nothing about this mode is a second implementation.
  if (purpose === 'app') setPickerMode(el, 'multi');
  return el;
}

/** Switch picker mode; 'browse' clears the selection. */
export function setPickerMode(el, mode) {
  const st = pickerState.get(el);
  if (!st || st.mode === mode) return;
  st.mode = mode;
  if (mode === 'browse') st.selected.clear();
  renderPickerChrome(st);
  renderPickerList(st);
}

/** Selected contact objects (multi mode). */
export function getPickerSelection(el) {
  const st = pickerState.get(el);
  if (!st) return [];
  // F2 belt-and-braces: same falsy-address guard as onNext
  return st.contacts.filter((c) => c.address && st.selected.has(c.address));
}

/** Restore a selection (back from group setup — spec §3c keeps it intact). */
export function setPickerSelection(el, addresses) {
  const st = pickerState.get(el);
  if (!st) return;
  st.selected = new Set(addresses);
  if (st.mode === 'multi') { syncNext(st); renderPickerList(st); }
}

/** Replace the roster (bridge clearContacts/addContact re-send). */
export function setPickerContacts(el, contacts) {
  const st = pickerState.get(el);
  if (!st) return;
  st.contacts = contacts.slice();
  for (const a of Array.from(st.selected)) {      // drop selections no longer in roster
    if (!st.contacts.some((c) => c.address === a)) st.selected.delete(a);
  }
  renderPickerList(st);
  if (st.mode === 'multi') syncNext(st);
}

/* ————————————————————————— add-contact ————————————————————————— */

const addState = new WeakMap(); // el → { input, validate }

const ADDR_MIN = 20;  // QR raw-accept window (bridge-audit-A.md:200)
const ADDR_MAX = 128;
// Base58 alphabet (Bitcoin/Ixian — no 0 O I l). Local pre-submit sanity so obviously
// invalid input (spaces, punctuation, wrong length) shows the INLINE error and NEVER
// reaches ixian:request — which would otherwise trigger a C# native invalid-address
// alert + leave Send wedged (bridge-audit-A.md:198). ExtendedAddress does the
// authoritative check server-side; the C# self/duplicate rejection still round-trips
// (recovered by the 6s grace in contact_new.html).
// Length + no-whitespace only — deliberately NOT a base58/charset gate. Ixian's
// current address encoding (and any newer payment-gateway address types) is not
// verified here, so a strict alphabet could REJECT valid addresses. C#'s
// ExtendedAddress is the authoritative validator; this local gate only blocks
// OBVIOUS garbage (empty / too short / too long / contains whitespace) so a clear
// typo shows an inline error instead of the native alert. (Damir 2026-07-08.)
function looksLikeAddress(a) {
  return a.length >= ADDR_MIN && a.length <= ADDR_MAX && !/\s/.test(a);
}

export function createAddContact({
  onCheckAddress, onSendRequest, onScan, onOpened, onBack, onViewContact,
  /* OPTIONAL onAddAgain(address, ctrl): "Add again" on the known row — shown only when C#'s answer carries the offer word
     (ruling 2389). The host sends the existing `ixian:request:` + the address C# gave; ctrl.done() = sent, ctrl.fail(msg) =
     the row is usable again, with msg as the error line ("" = no line: the user said no in the native confirmation). */
  onAddAgain,
  /* ★ #1360: OPTIONAL avatarFor(address) → an <img> src or null — the host's roster lookup for the
     known row's 32 px avatar (contacts-page.js passes one over the roster it holds; contact_new.html
     holds no roster and passes the photo C# gives with its onKnownAddress answer, else the row draws the
     deterministic placeholder from the nick + address). */
  avatarFor,
  strings = getStrings(),
} = {}) {
  const el = document.createElement('section');
  el.className = 'c-contacts-add';
  el.append(createTopbar({ variant: 'view', title: strings.addContact || 'Add contact', onBack }));

  const body = document.createElement('div');
  body.className = 'c-contacts-add__body u-scroll';

  /* ★ #1360 (Damir 2026-10-12, direction A "Polish in place"): ONE settings card — a real <label>,
     the field box (input · ✓ · separator · scan, the box draws the border) and the one state line —
     then the lead as a caption UNDER the card, then Send. Label + placeholder = "Address" (Damir
     16:27); the sentences name the "Spixi address" once each (caption, ✓ line, error). */
  const group = document.createElement('div');
  group.className = 'c-contacts__group c-contacts-add__group';

  const inputId = overlayId('c-contacts-add-input');
  const label = document.createElement('label');
  label.className = 'c-contacts-add__label';
  label.htmlFor = inputId;
  label.textContent = strings.address || 'Address';

  const field = document.createElement('div');
  field.className = 'c-contacts-add__field';
  const input = document.createElement('input');
  input.type = 'text';
  input.id = inputId;
  input.className = 'c-contacts-add__input';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.placeholder = strings.address || 'Address';   // the <label> names it — no aria-label (one name, said once)
  // the ✓ disc INSIDE the field (C# confirmed) — decorative: the role=status line under the field says it
  const okDisc = document.createElement('span');
  okDisc.className = 'c-contacts-add__ok';
  okDisc.setAttribute('aria-hidden', 'true');
  okDisc.hidden = true;
  okDisc.append(icon('check', { size: 16 }));
  const sep = document.createElement('span');
  sep.className = 'c-contacts-add__sep';
  sep.setAttribute('aria-hidden', 'true');
  const scanBtn = document.createElement('button');
  scanBtn.type = 'button';
  scanBtn.className = 'c-contacts-add__scan';
  scanBtn.setAttribute('aria-label', strings.scan || 'Scan');
  scanBtn.append(icon('scan', { size: 20 }));
  if (onScan) scanBtn.addEventListener('click', onScan);  // → ixian:quickscan; result via setAddContactAddress
  field.append(input, okDisc, sep, scanBtn);
  group.append(label, field);

  // live ✓ — checkAddress only ever CONFIRMS (silent on failure): role=status, never an error
  const valid = document.createElement('p');
  valid.className = 'c-contacts-add__valid';
  valid.setAttribute('role', 'status');
  valid.hidden = true;
  const validGlyph = icon('check', { size: 16 });
  validGlyph.classList.add('c-contacts-add__valid-glyph');
  const validText = document.createElement('span');
  validText.textContent = strings.validAddress || 'Looks like a valid Spixi address';
  valid.append(validGlyph, validText);
  group.append(valid);

  const err = document.createElement('p');
  err.className = 'c-contacts-add__error';
  err.setAttribute('role', 'alert');
  err.hidden = true;
  group.append(err);
  // ★ #1360: the error line leads with the alert glyph (decorative, aria-hidden — the text is the message)
  const errGlyph = icon('alert-square-rounded', { size: 16 });   // ★ S20H F-C (#1454): one warning glyph app-wide
  errGlyph.classList.add('c-contacts-add__error-glyph');

  /* #435(b): the "you already know this address" affordance. NOT an error and NOT a
     tick — an address already in your contacts is not a failure, it is a different
     outcome, and legacy answered it with a line plus a way to get there. role=status
     (not alert) for the same reason.
     ★ #1360: ONE row inside the card — who (a 32 px avatar), the sentence, and "View contact"
     (a compact text button in the action ink). 'self' keeps the sentence only. */
  const known = document.createElement('div');
  known.className = 'c-contacts-add__known';
  known.setAttribute('role', 'status');
  known.hidden = true;
  const knownText = document.createElement('p');
  knownText.className = 'c-contacts-add__known-text';
  known.append(knownText);
  const knownBtn = createButton({
    label: strings.viewContact || 'View contact', type: 'text', size: 32,
  });
  knownBtn.classList.add('c-contacts-add__known-btn');
  knownBtn.hidden = true;
  known.append(knownBtn);
  group.append(known);
  let knownAvatar = null;
  /* The "Add again" row under the known row (the same neutral row style): the line says when to use it, the button sends the
     existing request for the known address; C# asks a native confirmation before anything is removed or sent. */
  const again = document.createElement('div');
  again.className = 'c-contacts-add__known c-contacts-add__again';
  again.setAttribute('role', 'status');
  again.hidden = true;
  const againText = document.createElement('p');
  againText.className = 'c-contacts-add__known-text';
  const againBtn = createButton({ label: strings.addAgain || 'Add again', type: 'text', size: 32 });
  againBtn.classList.add('c-contacts-add__known-btn');
  again.append(againText, againBtn);
  group.append(again);

  body.append(group);

  const note = document.createElement('p');
  note.className = 'c-contacts-add__note';
  note.append(icon('info-circle', { size: 18 }));
  const noteText = document.createElement('span');
  noteText.textContent = strings.addContactNote || 'Enter their Spixi address to send a contact request.';
  note.append(noteText);
  body.append(note);

  // Primary CTA directly beneath the address field + helper/error line (was pinned to
  // the screen bottom in a .c-contacts__footer — too far from the input). It now lives
  // in the scroll body right under the group card (body gap = spacing-16).
  const sendBtn = createButton({ label: strings.sendRequest || 'Send request', size: 56, width: 'full' });
  sendBtn.classList.add('c-contacts-add__submit');
  body.append(sendBtn);
  el.append(body);

  let inFlight = false;
  let checkTimer = 0;
  let latched = false;   // F5: true once a send has succeeded and sendBtn is latched disabled

  let knownAddress = '';   // set while the field holds an address we already know
  let lastChecked = '';    // the value the in-flight checkAddress was issued for

  /* #435(a) — THE ONE-LINE BUG, and it was not cosmetic. setError only ever touched
     the error line, and `valid.hidden = true` ran only at the TOP of validate() —
     i.e. on the next KEYSTROKE. So the screen showed a green "this address is valid"
     and a red "it could be invalid or already in your contacts" AT THE SAME TIME,
     at exactly the moment the user needs to trust what it says. An error now clears
     the tick, and the known-contact panel with it. */
  /* ★ #1360: the ✓ is said twice — the green disc INSIDE the field + data-valid on the box, and the
     role=status line under it. ONE setter, so every place that retires the line retires the disc too. */
  const setValid = (on) => {
    valid.hidden = !on;
    okDisc.hidden = !on;
    field.toggleAttribute('data-valid', !!on);
  };
  /* ★ #46 R2-MINOR-3: { field: false } = the line ONLY. A REQUEST failure (ctrl.fail — C# answers "self", "already a
     contact" and the 6 s hedge through it) is not a verdict on the typed address (#435(b)); only the local
     looksLikeAddress failure marks the field (data-invalid + aria-invalid). */
  const setError = (msg, { field: markField = true } = {}) => {
    err.textContent = msg;
    err.hidden = !msg;
    if (msg) { valid.hidden = true; setKnown(null); }
    // ★ #1360: the field says it too — data-invalid (the 2 px error border) + aria-invalid, and the glyph leads the line
    if (msg) { setValid(false); err.prepend(errGlyph); }
    const bad = !!msg && markField;
    field.toggleAttribute('data-invalid', bad);
    if (bad) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  };

  /* #435(b): render (or clear) the known-address answer. kind 'contact' = already in
     contacts → line + View contact; 'self' = your own address → line only, there is
     nothing to view. Anything else clears. Also clears the ✓, for the same reason
     setError does: two statements about one address must never be on screen at once. */
  function setKnown(info) {
    again.hidden = true;
    if (!info || (info.kind !== 'contact' && info.kind !== 'self')) {
      knownAddress = '';
      known.hidden = true;
      knownBtn.hidden = true;
      sendBtn.disabled = false;        // audit MINOR-6: the CTA comes back with the panel
      return;
    }
    setValid(false);
    setError('');            // ★ #1360: also drops data-invalid / aria-invalid with the line
    if (knownAvatar) { knownAvatar.remove(); knownAvatar = null; }
    if (info.kind === 'self') {
      knownAddress = '';
      knownText.textContent = strings.ownAddressNote || 'This is your own address.';
      knownBtn.hidden = true;
    } else {
      knownAddress = info.address || '';
      const who = (info.nick || '').trim();
      /* ★ #1360: who, as a 32 px avatar — the host's photo when it has one (#141-m4: a throwing or
         non-string lookup falls to the placeholder), else the deterministic nick + address placeholder.
         Decorative: the sentence beside it names them. */
      let src = null;
      if (typeof avatarFor === 'function' && knownAddress) {
        try { const v = avatarFor(knownAddress); src = (typeof v === 'string' && v) ? v : null; } catch { src = null; }
      }
      knownAvatar = createAvatar({ src, name: who, address: knownAddress, size: 32 });
      knownAvatar.classList.add('c-contacts-add__known-avatar');
      knownAvatar.setAttribute('aria-hidden', 'true');
      known.prepend(knownAvatar);
      /* ★ Gate row O-12. `who` is the PEER's nickname, and it was the REPLACEMENT
         argument of String.prototype.replace. In that position "$&" and its family are
         substitution syntax, so a nickname that holds one splices other parts of the
         sentence into the sentence. A FUNCTION replacement returns its value literally,
         so the nickname can only ever be the nickname. The product goes to textContent,
         so the damage was a mangled line, never a script. */
      knownText.textContent = who
        ? ((strings.alreadyContactNamed || '{name} is already in your contacts.').replace('{name}', () => who))
        : (strings.alreadyContact || 'This address is already in your contacts.');
      knownBtn.hidden = !knownAddress || !onViewContact;
      if (info.offer === 'addagain' && knownAddress && typeof onAddAgain === 'function') {
        // Gate row O-12: a FUNCTION replacement, so a "$&" in the nickname stays the nickname
        const whom = who && who !== knownAddress ? who : truncateAddressMiddle(knownAddress);
        againText.textContent = (strings.addAgainLine || 'Use this when messages with {name} do not arrive.').replace('{name}', () => whom);
        again.hidden = false;
      }
    }
    known.hidden = false;
    /* ★ Audit MINOR-6: DISABLE the CTA rather than let it be tapped and do nothing.
       The submit guard below stays as a belt, but a button that silently ignores a tap
       is the dead-end class this batch is removing elsewhere — the panel explains why,
       and the button now agrees with it. */
    sendBtn.disabled = true;
  }
  knownBtn.addEventListener('click', () => {
    if (knownAddress && onViewContact) onViewContact(knownAddress);
  });
  /* "Add again": the same in-flight latch as Send; the address is the one C# gave for the known contact. Only this button may
     send a request for a known address (the Send guard below still refuses it). */
  againBtn.addEventListener('click', () => {
    if (inFlight || latched || again.hidden || !knownAddress || typeof onAddAgain !== 'function') return;
    clearTimeout(checkTimer);
    const a = knownAddress;
    inFlight = true;
    setLoading(againBtn, true);
    input.disabled = true;
    scanBtn.disabled = true;
    knownBtn.disabled = true;
    const restore = () => {
      inFlight = false;
      setLoading(againBtn, false);
      input.disabled = false;
      scanBtn.disabled = false;
      knownBtn.disabled = false;
    };
    const ctrl = contactsCtrl(
      () => {
        restore();
        latched = true;
        setSuccess(againBtn, { label: strings.requestSent || 'Request sent' });
      },
      (msg) => {
        restore();
        if (!msg) { againBtn.focus(); return; }
        /* A refusal with a reason (a group participant, a remove that did not finish): the line shows it, the row goes, and the
           known answer STAYS — so the Send guard below still refuses this address until the next keystroke asks C# again. */
        again.hidden = true;
        err.textContent = String(msg);
        err.prepend(errGlyph);
        err.hidden = false;
        input.focus();   // the row and its button are gone: the field holds the focus, as after a failed Send
      },
    );
    try { onAddAgain(a, ctrl); } catch { ctrl.fail(''); }
  });

  // F5: a new, non-empty address after a latched success makes the screen usable
  // again (rather than being permanently stuck on "Request sent"). setSuccess()
  // owns the disabled/label lifecycle (morph → +1400ms restore to enabled, since
  // it's called with the button NOT pre-disabled) — unlatch() must not fight it
  // by manually toggling disabled/label; the flag alone gates submit().
  const unlatch = () => {
    latched = false;
  };

  const validate = () => {
    setValid(false);
    setKnown(null);          // #435(b): a new keystroke retires the previous answer
    setError('');
    clearTimeout(checkTimer);
    if (!onCheckAddress) return;
    const v = input.value.trim();
    if (v.length < ADDR_MIN || v.length > ADDR_MAX) return;
    checkTimer = setTimeout(() => {
      lastChecked = v;   // #435(b): staleness key for the async onKnownAddress answer
      const ctrl = contactsCtrl(
        // stale-reply guard + F1: never reveal ✓ while a request is in flight
        // (a slow checkAddress reply must not flash valid on a disabled/latched field)
        // ★ #46 R2-NOTE2/3: nor after a success latch, nor over a shown error line
        () => { if (!inFlight && !latched && err.hidden && input.value.trim() === v) setValid(true); },
        () => {},                                       // silent — matches the bridge contract
      );
      try { onCheckAddress(v, ctrl); } catch { ctrl.fail(); } // #141-m4 (silent path)
    }, 250);
  };
  input.addEventListener('input', validate);

  const submit = () => {
    if (inFlight || latched) return;
    clearTimeout(checkTimer);   // F1: kill any pending debounce so a stale ✓ can't land mid/after submit
    const a = input.value.trim();
    if (!looksLikeAddress(a)) {                          // fix #4: block obviously-invalid input locally
      // ★ #1360: this screen's own sentence (badAddress stays for Wallet › Send)
      setError(strings.addContactBadAddress || 'That doesn’t look like a Spixi address.');
      input.focus();
      return;
    }
    /* #435(b): a duplicate never reaches ixian:request. C# would reject it with a
       NATIVE alert and no push back, which is the known wedge that leaves Send
       latched in "loading" for 6 s (see contact_new.html). Same reasoning as
       looksLikeAddress blocking obvious garbage locally. */
    if (knownAddress || !known.hidden) {
      input.focus();
      return;
    }
    setError('');
    inFlight = true;
    setLoading(sendBtn, true);
    input.disabled = true;
    scanBtn.disabled = true;
    const restore = () => {
      inFlight = false;
      setLoading(sendBtn, false);
      input.disabled = false;
      scanBtn.disabled = false;
    };
    const ctrl = contactsCtrl(
      () => {
        restore();
        latched = true;                                 // latched: one request per screen visit
        // Do NOT pre-disable sendBtn: setSuccess() captures originalDisabled here,
        // so leaving it false lets setSuccess's own +1400ms restore re-enable the
        // button instead of fighting unlatch() with a stale re-disable timer.
        setSuccess(sendBtn, { label: strings.requestSent || 'Request sent' });
        setTimeout(() => { if (onOpened) onOpened(a); }, 900); // let the morph land, then open the convo
      },
      (msg) => {
        restore();
        setError(msg || strings.requestFailed || 'Couldn’t send the request. Check the address and try again.', { field: false });
        input.focus();
      },
    );
    try {
      if (onSendRequest) onSendRequest(a, ctrl); else ctrl.done();
    } catch { ctrl.fail(); }                            // #141-m4
  };
  sendBtn.addEventListener('click', submit);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });

  addState.set(el, {
    input, validate,
    isInFlight: () => inFlight,
    isLatched: () => latched,
    unlatch,
    // #435(b): the async known-address answer, with the same staleness rule the ✓ uses
    applyKnown: (info) => {
      if (inFlight) return false;                            // a send is round-tripping
      if (!info) { setKnown(null); return true; }
      /* ★ Audit MINOR-5: correlate against the address the ANSWER IS FOR, not against
         the latest check. Paste a known address, then paste a new one before the reply
         lands: the debounce had already moved `lastChecked` on, so the old answer passed
         the guard and latched "already in your contacts" onto a brand-new address — and
         the CTA then refused to send it. C# echoes the string it was asked about. */
      const forAddr = (info.checked || '').trim();
      if (forAddr) { if (input.value.trim() !== forAddr) return false; }
      else if (lastChecked && input.value.trim() !== lastChecked) return false;   // old exe: best effort
      setKnown(info);
      return true;
    },
  });
  return el;
}

/** Bridge setAddress / QR return — fills the field and re-runs live validation. */
export function setAddContactAddress(el, address) {
  const st = addState.get(el);
  if (!st) return;
  if (st.isInFlight()) return;   // F5: a request is already round-tripping — no-op
  const next = address == null ? '' : String(address);
  // F5: a genuinely new, non-empty address after a latched success re-opens the screen
  if (st.isLatched() && next && next !== st.input.value) st.unlatch();
  st.input.value = next;
  st.validate();
}

/** #435(b): the C# answer to checkAddress — 'contact' (already known), 'self', or
 *  null/'' to clear. Applied only while the field still holds the checked value. */
export function setAddContactKnown(el, kind, address, nick, checked, offer) {
  const st = addState.get(el);
  if (!st || !st.applyKnown) return false;
  if (!kind) { return !!st.applyKnown(null); }
  return !!st.applyKnown({
    kind: String(kind),
    address: address == null ? '' : String(address),
    nick: nick == null ? '' : String(nick),
    checked: checked == null ? '' : String(checked),   // the address this answer is FOR (audit MINOR-5)
    offer: offer == null ? '' : String(offer),           // "addagain" = C# offers "Add again" for this contact
  });
}

/* ————————————————————————— group setup ————————————————————————— */

const groupState = new WeakMap(); // el → { avatarBtn, face, badge, photoLabel, strings }

export function createGroupSetup({
  members = [], onPickAvatar, onCreate, onMembersChange, onBack, strings = getStrings(),
} = {}) {
  const el = document.createElement('section');
  el.className = 'c-contacts-group';
  el.append(createTopbar({ variant: 'view', title: strings.newGroup || 'New group', onBack }));

  const body = document.createElement('div');
  body.className = 'c-contacts-group__body u-scroll';

  const list = members.slice();

  /* ★★ #1361 (S18, Damir's pick A + the group identity card on top): the hero is the #1358 IDENTITY CARD for the
     group — the --identity-band picture at the top, the 88 px photo cut into it (the card-ground ring + the lift), a
     small action disc on the photo (camera → pencil once a photo is set) and, under it, the action-ink label that is
     ITSELF a tap target doing the same pick (the photo alone was an unlabelled circle). Then the name field. */
  const hero = document.createElement('div');
  hero.className = 'c-contacts__group c-contacts-group__hero';
  const band = document.createElement('span');
  band.className = 'c-contacts-group__band';
  band.setAttribute('aria-hidden', 'true');
  const avatarBtn = document.createElement('button');
  avatarBtn.type = 'button';
  avatarBtn.className = 'c-contacts-group__avatar';
  avatarBtn.setAttribute('aria-label', strings.setGroupPhoto || 'Set group photo');
  const face = icon('users', { size: 32 });
  const badge = document.createElement('span');
  badge.className = 'c-contacts-group__badge';
  badge.dataset.glyph = 'camera';
  badge.append(icon('camera', { size: 16 }));   // decorative (aria-hidden by the factory) — the button carries the name
  avatarBtn.append(face, badge);
  const photoLabel = document.createElement('button');
  photoLabel.type = 'button';
  photoLabel.className = 'c-contacts-group__photo-label';
  photoLabel.textContent = strings.setGroupPhoto || 'Set group photo';
  /* ★ S20 G (#1379): ONE tab stop — the label is the same pick as the photo button (which carries the same name), so it is
     a pointer target only: out of the tab order and hidden from the accessibility tree (a keyboard user met "Set group
     photo" twice in a row). */
  photoLabel.tabIndex = -1;
  photoLabel.setAttribute('aria-hidden', 'true');
  photoLabel.addEventListener('mousedown', (e) => e.preventDefault());   // a mouse press must not focus the hidden label either (#46 S20 r1)
  let avatarBusy = false;
  const pickPhoto = () => {
    if (!onPickAvatar || avatarBusy) return;
    avatarBusy = true;
    const ctrl = contactsCtrl(
      (src) => { avatarBusy = false; if (src) setGroupAvatar(el, src); },
      () => { avatarBusy = false; },
    );
    try { onPickAvatar(ctrl); } catch { ctrl.fail(); }  // #141-m4
  };
  avatarBtn.addEventListener('click', pickPhoto);
  photoLabel.addEventListener('click', pickPhoto);   // ★ #1361: the label is the same pick (one latch: avatarBusy)

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'c-contacts-group__name';
  nameInput.autocomplete = 'off';
  nameInput.placeholder = strings.groupName || 'Group name';
  nameInput.setAttribute('aria-label', strings.groupName || 'Group name');
  /* ★ N2 (#977, office walk 2026-09-24): Return is the keyboard's "Done" here — it DISMISSES,
     it never creates the group (the walk: "the keyboard cannot be dismissed, and Return submits").
     Creating a group is a deliberate act with its own button under the member list; a Return
     typed to close the keyboard must not fire it. */
  nameInput.enterKeyHint = 'done';

  const nameErr = document.createElement('p');
  nameErr.className = 'c-contacts-add__error';
  nameErr.setAttribute('role', 'alert');
  nameErr.hidden = true;

  hero.append(band, avatarBtn, photoLabel, nameInput, nameErr);
  body.append(hero);

  // —— members ——
  /* ★ #1361: a header ROW — "Members" at the start, "n / 10" at the end (the picker's counter) — then the chips (each
     with the member's face), then the RULE line inside the card: below 2 it says why Create waits, at 10 it states the
     cap, otherwise it is gone (the card just ends). role=status, so the swap is announced. */
  const membersCard = document.createElement('div');
  membersCard.className = 'c-contacts__group c-contacts-group__members';
  const membersHead = document.createElement('p');
  membersHead.className = 'c-contacts-group__members-head';
  const membersTitle = document.createElement('span');
  membersTitle.className = 'c-contacts-group__members-title';
  membersTitle.id = overlayId('contacts-group-members');
  membersTitle.textContent = strings.membersTitle || 'Members';
  const membersCount = document.createElement('span');
  membersCount.className = 'c-contacts-group__members-count';
  membersHead.append(membersTitle, membersCount);
  const chips = document.createElement('div');
  chips.className = 'c-contacts-group__chips';
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-labelledby', membersTitle.id);
  const rule = document.createElement('p');
  rule.className = 'c-contacts-group__rule';
  rule.id = overlayId('contacts-group-rule');
  rule.setAttribute('role', 'status');
  const ruleText = document.createElement('span');
  rule.append(icon('info-circle', { size: 18 }), ruleText);
  membersCard.append(membersHead, chips, rule);
  body.append(membersCard);

  // —— blind toggle ——
  const blindCard = document.createElement('div');
  blindCard.className = 'c-contacts__group';
  const blindRow = document.createElement('div');
  blindRow.className = 'c-contacts-group__blind';
  const blindDisc = disc('info', 'users');
  blindDisc.dataset.hub = '8';   // ★ #1361: the blind disc wears the hub violet (disc() is shared — the mark scopes it)
  blindRow.append(blindDisc);
  const blindCol = document.createElement('span');
  blindCol.className = 'c-contacts__col';
  const blindLabel = document.createElement('span');
  blindLabel.className = 'c-contacts__name';
  blindLabel.id = overlayId('contacts-blind-label');   // F17: unique id — two group-setup panels must not collide
  blindLabel.textContent = strings.blindGroup || 'Blind group';
  const blindSub = document.createElement('span');
  blindSub.className = 'c-contacts__sub c-contacts-group__blind-sub';
  blindSub.textContent = strings.blindGroupSub
    || 'Members can’t see each other’s identity. Only you, the creator, can.';
  blindCol.append(blindLabel, blindSub);
  const blindSwitch = document.createElement('button');
  blindSwitch.type = 'button';
  blindSwitch.className = 'c-contacts-group__switch';
  blindSwitch.setAttribute('role', 'switch');
  blindSwitch.setAttribute('aria-checked', 'false');
  blindSwitch.setAttribute('aria-labelledby', blindLabel.id);
  const knob = document.createElement('span');
  knob.className = 'c-contacts-group__switch-knob';
  blindSwitch.append(knob);
  blindSwitch.addEventListener('click', () => {
    const on = blindSwitch.getAttribute('aria-checked') !== 'true';
    blindSwitch.setAttribute('aria-checked', String(on));
  });
  blindRow.append(blindCol, blindSwitch);
  blindCard.append(blindRow);
  body.append(blindCard);

  el.append(body);

  const footer = document.createElement('div');
  footer.className = 'c-contacts__footer';
  const createBtn = createButton({ label: strings.createGroupCta || 'Create group', size: 56, width: 'full' });
  footer.append(createBtn);
  el.append(footer);

  const setNameError = (msg) => { nameErr.textContent = msg; nameErr.hidden = !msg; };

  let inFlight = false;   // declared before the first renderMembers() — it reads it
  const renderMembers = () => {
    membersCount.replaceChildren(groupCounterNode(strings, list.length));   // ★ S20 G (#1379): the LTR isolate
    chips.textContent = '';
    list.forEach((m, idx) => {
      // F6: splice by the closed-over index rather than list.indexOf(m) — object
      // identity is fragile if a member object is ever duplicated in the array.
      const chip = createChip({
        label: displayName(m), size: 'large', dismissible: true, strings,
        onClick: () => {
          list.splice(idx, 1);
          renderMembers();
          if (onMembersChange) onMembersChange(list.map((x) => x.address));
        },
      });
      /* ★ #1361: the member's face leads the chip (the picker row's avatar, at 24). The WHOLE chip stays the dismiss
         target (chip.js #50) and its accessible name is unchanged — the aria-label wins over the content. */
      const face = createAvatar({ src: m.avatar || null, name: m.name || '', address: m.address || '', size: 24 });
      face.setAttribute('aria-hidden', 'true');
      chip.prepend(face);
      chip.dataset.avatar = '';
      chips.append(chip);
    });
    /* ★★ #1361 THE BUG FIX: Create waits below 2 (C# rejects a 1-member group — the old `=== 0` let one member
       through to a host error under the NAME field), and the rule line in the card says why. */
    const few = list.length < GROUP_MIN_MEMBERS;
    const full = list.length >= GROUP_MAX_MEMBERS;
    ruleText.textContent = few
      ? (strings.groupNeedsTwo || 'Select at least 2 people to create a group.')
      : full ? (strings.groupLimitNote || 'A group can have up to 10 members besides you.') : '';
    rule.hidden = !few && !full;
    rule.dataset.rule = few ? 'min' : full ? 'cap' : '';
    // ★ #46 R3-NOTE2: never re-ENABLE Create mid-request (setLoading owns it; settle() re-asserts the rule)
    if (!inFlight) createBtn.disabled = few;
    if (few) createBtn.setAttribute('aria-describedby', rule.id);
    else createBtn.removeAttribute('aria-describedby');
  };
  renderMembers();

  const submit = () => {
    if (inFlight || createBtn.disabled || list.length < GROUP_MIN_MEMBERS) return;   // ★ #1361: the member rule is the card's, never a name error
    const name = nameInput.value.trim();
    if (!name) { setNameError(strings.groupNameEmpty || 'Give the group a name.'); nameInput.focus(); return; }
    if (name.includes(':|')) {                          // C# split token (bridge-audit-A.md:544)
      setNameError(strings.groupNameBad || 'A group name can’t contain “:|”.');
      nameInput.focus();
      return;
    }
    setNameError('');
    inFlight = true;
    setLoading(createBtn, true);
    // ★ #1361: setLoading(false) restores the button it disabled — a chip removed mid-flight must not leave Create live below 2
    const settle = () => { inFlight = false; setLoading(createBtn, false); createBtn.disabled = list.length < GROUP_MIN_MEMBERS; };
    const ctrl = contactsCtrl(
      () => { settle(); },
      (msg) => {
        settle();
        setNameError(msg || strings.groupCreateFailed || 'Couldn’t create the group. Try again.');
      },
    );
    const blind = blindSwitch.getAttribute('aria-checked') === 'true';
    try {
      if (onCreate) onCreate({ name, blind, addresses: list.map((m) => m.address) }, ctrl);
      else ctrl.done();
    } catch { ctrl.fail(); }                            // #141-m4
  };
  createBtn.addEventListener('click', submit);
  nameInput.addEventListener('input', () => setNameError(''));
  /* ★ N2 (#977): Return = blur only (never submit). IME-guarded: a Return that COMMITS a
     composition (isComposing / keyCode 229) belongs to the IME and is left alone. */
  nameInput.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    nameInput.blur();
  });
  /* ★ N2 (#977): the second dismiss path — a tap anywhere in the panel OUTSIDE the name field
     closes the keyboard (iOS WKWebView does not blur a focused input on a tap on plain content).
     pointerdown, not click, so the keyboard starts leaving on touch; a tap on another control
     still reaches that control (no preventDefault). */
  /* ★ #983 (Opus review r1, MAJOR-2): NEVER on a control. Blurring at pointerdown starts the
     keyboard leaving while the finger is still down; on Android the root re-lays out and the
     footer drops before pointerup, so the tap on Create (or a chip, or the blind switch) landed
     on another element and was lost. A control takes the focus itself at click time — the old
     behaviour — so only a tap on plain content dismisses here. */
  el.addEventListener('pointerdown', (e) => {
    if (document.activeElement !== nameInput || e.target === nameInput) return;
    if (e.target && e.target.closest && e.target.closest('button, a, input, textarea, select, [role="switch"], [role="button"], .c-chip')) return;
    nameInput.blur();
  });

  groupState.set(el, { avatarBtn, face, badge, photoLabel, strings });
  return el;
}

/* ————————————————————————— pending contact profile ————————————————————————— */

/**
 * createPendingContact — contact details for a NON-friend (our request sent,
 * not yet accepted). Damir pick: MINIMAL + cancel — no money/call/chat rows
 * until accepted (accepted contacts open the full createChatInfo
 * context:'contact' profile instead).
 *
 * At most ONE action: Cancel request → onCancelRequest(ctrl), rendered ONLY when the
 * caller passes onCancelRequest (a dead control is worse than a missing one).
 * ★ Session AF (#947): production (contact_details.html) passes none — Damir ruled the
 * action off the profile (AE.13); the demo still passes one. Bridge, where used:
 * ixian:undorequest REMOVES the friend (FriendList.removeFriend, bridge-audit-A.md:86).
 */
export function createPendingContact({
  name = '', address = '', avatar = null, onCancelRequest, onBack, strings = getStrings(),
} = {}) {
  const el = document.createElement('section');
  el.className = 'c-contacts-pending';
  el.append(createTopbar({ variant: 'view', title: strings.contact || 'Contact', onBack }));

  const body = document.createElement('div');
  body.className = 'c-contacts-pending__body u-scroll';

  const hero = document.createElement('div');
  hero.className = 'c-contacts__group c-contacts-pending__hero';
  hero.append(createAvatar({ src: avatar, name, address, size: 80 }));
  const nameEl = document.createElement('p');
  nameEl.className = 'c-contacts-pending__name';
  // #276: nameless (or address-echo) profile titles as the TRUNCATED address;
  // the full address moves to the addr line below — the profile's sanctioned
  // full-address FIELD (#211 canon), now shown for nameless contacts too.
  const heroNick = !!name && name !== address;
  nameEl.textContent = heroNick ? name : (address ? truncateAddressMiddle(address, 9, 6) : (name || ''));
  hero.append(nameEl);
  if (address) {
    const addrEl = document.createElement('p');
    addrEl.className = 'c-contacts-pending__addr';
    addrEl.textContent = address;
    hero.append(addrEl);
  }
  hero.append(createBadge({ label: strings.requestSent || 'Request sent', type: 'warning', weight: 'tonal' }));
  const note = document.createElement('p');
  note.className = 'c-contacts-pending__note';
  note.textContent = strings.pendingNote || 'Waiting for them to accept your contact request.';
  hero.append(note);

  const err = document.createElement('p');
  err.className = 'c-contacts-add__error';
  err.setAttribute('role', 'alert');
  err.hidden = true;
  hero.append(err);

  body.append(hero);
  el.append(body);

  if (typeof onCancelRequest !== 'function') return el;   // #947: no action → no footer, no button

  const footer = document.createElement('div');
  footer.className = 'c-contacts__footer';
  const cancelBtn = createButton({
    label: strings.cancelRequest || 'Cancel request',
    type: 'outline', intent: 'destructive', size: 56, width: 'full',
  });
  footer.append(cancelBtn);
  el.append(footer);

  let inFlight = false;
  cancelBtn.addEventListener('click', () => {
    if (inFlight) return;
    inFlight = true;
    err.hidden = true;
    setLoading(cancelBtn, true);
    const ctrl = contactsCtrl(
      () => { inFlight = false; setLoading(cancelBtn, false); },  // caller closes/updates roster
      (msg) => {
        inFlight = false;
        setLoading(cancelBtn, false);
        err.textContent = msg || strings.cancelFailed || 'Couldn’t cancel the request. Try again.';
        err.hidden = false;
      },
    );
    try {
      onCancelRequest(ctrl);
    } catch { ctrl.fail(); }                            // #141-m4
  });

  return el;
}

/** Group-avatar preview (bridge loadAvatar / demo mock). ★ #1361: the photo replaces the glyph (the badge stays and
 *  turns to a pencil), and the photo button + the label say "Change group photo". */
export function setGroupAvatar(el, src) {
  const st = groupState.get(el);
  if (!st) return;
  const img = document.createElement('img');
  img.className = 'c-contacts-group__avatar-img';
  img.src = src;
  img.alt = '';
  st.face.replaceWith(img);
  st.face = img;
  st.badge.textContent = '';
  st.badge.append(icon('pencil', { size: 16 }));
  st.badge.dataset.glyph = 'pencil';
  const change = st.strings.changeGroupPhoto || 'Change group photo';
  st.avatarBtn.setAttribute('aria-label', change);
  st.photoLabel.textContent = change;
}

/* ★★ #863 — THE ADD-CONTACT CHOOSER SHEET (Figma "add contact" 11751:1401; Damir,
 * 2026-09-16: "add the Add contact sheet rather than screen, since UX is not good in
 * screen"). Tapping Add contact used to land the user on the whole form at once — an
 * address field, a scan button hidden inside it, and a Send button — before he had
 * said which of the two ways in he wanted. The sheet asks that one question first,
 * on the surface he is already looking at, and the form (createAddContact above,
 * unchanged) follows the answer:
 *   · Scan QR code   → the form mounts and the native scanner opens over it, so the
 *                      scanned address lands in a field that exists (addScanResult →
 *                      setAddContactAddress) and the user reviews it before sending;
 *   · Enter or paste → the form mounts with the address field focused.
 * The host (contacts-page.js openAddContact) does the routing; this is the surface.
 * Copy is the design's, re-cased and de-typo'd ("the contacts Spixi ID" → "their Spixi
 * address"). The art is the same class of asset as the empty states — a PNG under
 * images/ that fails soft to a token glyph tile, never a hole (empty-state.js). */
export function createAddContactSheet({
  onScan, onEnter, onDismiss, host,
  strings = getStrings(),
} = {}) {
  const content = document.createElement('div');
  content.className = 'c-contacts-addsheet';

  /* —— hero: art + lead —— */
  const hero = document.createElement('div');
  hero.className = 'c-contacts-addsheet__hero';
  const art = document.createElement('div');
  art.className = 'c-contacts-addsheet__art';
  art.setAttribute('aria-hidden', 'true');
  /* ★ S11 B (#1262) — SUPERSEDES Session X (walk V 1.8: the PNG carried a baked background
     and read wrong in dark). The approved add-contact art (round 1) is INLINE now: the theme
     tokens reach it, so it is right in both themes, and there is no file to miss — the
     add-contact.png and its png → glyph-tile ladder are gone (delete audit). */
  art.append(illoAddContact({ className: 'c-contacts-addsheet__art-img' }));
  hero.append(art);
  const lead = document.createElement('p');
  lead.className = 'c-contacts-addsheet__lead';
  lead.textContent = strings.addContactSheetLead
    || 'You can add a new contact by scanning their QR code, or by entering or pasting their Spixi address.';
  hero.append(lead);
  content.append(hero);

  /* —— the two ways in —— */
  const options = document.createElement('div');
  options.className = 'c-contacts-addsheet__options';
  const item = (kind, glyphs, label, hint, cb) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-contacts-addsheet__item';
    b.dataset.kind = kind;
    const med = document.createElement('span');
    med.className = 'c-contacts-addsheet__medallion';
    med.setAttribute('aria-hidden', 'true');
    for (const g of glyphs) {
      const svg = icon(g.name, { size: g.size });
      svg.classList.add('c-contacts-addsheet__glyph');
      if (g.inset) svg.classList.add('c-contacts-addsheet__glyph--inset');
      med.append(svg);
    }
    b.append(med);
    const text = document.createElement('span');
    text.className = 'c-contacts-addsheet__text';
    const l = document.createElement('span');
    l.className = 'c-contacts-addsheet__label t-label-md';
    l.textContent = label;
    const h = document.createElement('span');
    h.className = 'c-contacts-addsheet__hint t-body-sm';
    h.textContent = hint;
    text.append(l, h);
    b.append(text);
    if (cb) b.addEventListener('click', cb);
    return b;
  };
  // the design's scan medallion is the scan frame with a small qrcode inside it
  options.append(item('scan',
    [{ name: 'scan', size: 28 }, { name: 'qrcode', size: 11, inset: true }],
    strings.addContactScanLabel || 'Scan QR code',
    strings.addContactScanHint || 'Their QR code needs to be visible on another device, so you can scan it with this one.',
    onScan));
  options.append(item('enter',
    [{ name: 'pencil', size: 28 }],
    strings.addContactEnterLabel || 'Enter or paste a Spixi address',
    strings.addContactEnterHint || 'Type or paste their Spixi address (for example 42Spox…M3rci98).',
    onEnter));
  content.append(options);

  const sheet = createSheet({ title: strings.addContact || 'Add contact', content, host, onDismiss, strings });
  sheet.classList.add('c-sheet--add-contact');
  // the design sets this title one step up from the sheet default, centred (heading/sm)
  const title = sheet.querySelector('.c-sheet__title');
  if (title) title.classList.replace('t-heading-xs', 't-heading-sm');
  return sheet;
}
