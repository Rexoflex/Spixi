/** Contacts: the picker, Add contact, the setup of a group, the profile of a pending contact, the sheet with the two
 * ways to add.
 * `purpose` of the picker: 'start' (the round button: a tap opens the chat, and a group can be made) · 'directory'
 * (Contacts: a tap opens the details) · 'app' (who gets the invite of a mini app: opens in select mode, exactly ONE
 * target, a contact or a group, and Back leaves the picker).
 * For C#: a group goes out as ixian:select:<1|0 for blind><name>:|address|address…, so a name with ':|' is refused
 * here. ixian:checkAddress answers only when the address is good or known: there is no "invalid" answer to show.
 * Each async callback gets a one-shot ctrl, and a throw of the host counts as its fail. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { discGrad } from './disc.js';
import { createAvatar, realNick, truncateAddressMiddle } from './avatar.js';
import { createTopbar } from './topbar.js';
import { createButton, setLoading, setSuccess } from './button.js';
import { createSearchField } from './search-field.js';
import { createBadge } from './badge.js';
import { createChip, setChipSelected } from './chip.js';
import { overlayId } from './overlay.js';
import { createSheet } from './sheet.js';
import { createEmptyState } from './empty-state.js';
import { illoAddContact } from './illustrations.js';
import { trackRowHover, snapRowHover, carryRowHover, restoreRowFocus } from './chatlist-item.js';   // the hover and the focus stay on their row when the list is built again
import { onceCtrl } from './once-ctrl.js';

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

/* The picker for the target of a mini app: select mode like a group, with other rules. */
function isAppPick(st) { return st.opts.purpose === 'app'; }

/* A name wins (realNick); a row without one shows its address cut in the middle. */
function hasNick(c) { return !!realNick(c.name, c.address); }
function displayName(c) {
  if (hasNick(c)) return c.name;
  return c.address ? truncateAddressMiddle(c.address, 9, 6) : (c.name || '');
}

function sortedContacts(contacts) {
  // Names first, A to Z; then the contacts without a name, by address. C# can send the address as the name: that counts
  // as no name, like in the title of the row.
  const named = contacts.filter((c) => hasNick(c));
  const bare = contacts.filter((c) => !hasNick(c));
  named.sort((a, b) => a.name.localeCompare(b.name));
  bare.sort((a, b) => (a.address || '').localeCompare(b.address || ''));
  return named.concat(bare);
}

function pickerRow(c, st) {
  const { strings } = st.opts;
  const multi = st.mode === 'multi';
  // Who cannot be picked: a contact without an address (the selection is keyed by it), one who has not accepted yet,
  // and a bot for a group (type 2). A bot can get the invite of a mini app.
  const blocked = multi && (c.pending || (c.type === 2 && !isAppPick(st)) || !c.address);

  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'c-contacts__row';
  if (c.address) row.dataset.address = String(c.address);   // syncGroupCap finds the row by it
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
  // A row that cannot be picked says why on its second line.
  const blockedReason = !blocked ? ''
    : (c.type === 2 ? (strings.noGroupCapability || 'Can’t be added to groups')
      : (c.pending ? (strings.noGroupPending || 'Can’t be added until they accept') : ''));
  const sub = document.createElement('span');
  sub.className = 'c-contacts__sub';
  // under a name: the address, cut in the middle, both ends in sight
  sub.textContent = blockedReason
    // a name that is the address is no name: the title shows the address already
    || (hasNick(c) ? truncateAddressMiddle(c.address, 9, 6) : (strings.addressOnly || 'Address-only contact'));
  col.append(sub);
  row.append(col);

  if (c.pending) {
    const badge = createBadge({ label: strings.requestSent || 'Request sent', type: 'warning', weight: 'tonal' });
    badge.classList.add('c-contacts__badge');
    row.append(badge);
    // Without a label of its own the row would read its badge as a part of the name. In select mode the row is off, so
    // the label says the reason too.
    const pendingSuffix = strings.contactPendingLabel || 'request sent';
    const pendingReason = blocked && blockedReason ? ', ' + blockedReason : '';
    row.setAttribute('aria-label', displayName(c) + ', ' + pendingSuffix + pendingReason);
  }

  // With purpose 'app' the list is a radio group, so a row that cannot be picked is a radio that is off. Elsewhere it
  // stays a plain button.
  if (multi && blocked && isAppPick(st)) {
    row.setAttribute('role', 'radio');
    row.setAttribute('aria-checked', 'false');
    row.setAttribute('aria-disabled', 'true');
  }

  if (multi && !blocked) {
    // Select mode: checkboxes for a group, radios for a mini app, which takes one target.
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
        // a new pick replaces the old one; the rows change in place, so the tapped one keeps the focus
        for (const other of st.els.list.querySelectorAll('[aria-checked="true"]')) {
          other.setAttribute('aria-checked', 'false');
        }
        st.selected.clear();
        if (on) st.selected.add(c.address);
        row.setAttribute('aria-checked', String(on));
        syncNext(st);
        return;
      }
      if (on && st.selected.size >= selectMax(st)) return;   // the row is off as well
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
  // The list is built again at each new list from C#: the scroll position must stay.
  const prevScroll = list.scrollTop;
  /* The row under the mouse gets its hover back, and a focused row its focus (carryRowHover in chatlist-item.js). */
  trackRowHover(list, '.c-contacts__row', (row) => row.dataset.address || '');
  const hoverSnap = snapRowHover(list);
  list.textContent = '';
  const needle = st.query.trim().toLocaleLowerCase();
  // The chips People and Groups. For a group only people can be picked, so the filter stands on people and the chips
  // are hidden. They are hidden too when there is no group; then the filter goes back to "all" before it is read, else
  // an empty list would stand there with no chip to change it. A mini app can take a group, so the chips stay.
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
    || realNick(c.name, c.address).toLocaleLowerCase().includes(needle)   // the name that the row shows
    || (c.address || '').toLocaleLowerCase().includes(needle)));

  if (st.contacts.length === 0) {                 // no contact at all
    // In select mode for a group the way to add a contact is hidden, so a plain line stands here. The picker for a mini
    // app has nowhere to go back to, so it keeps the drawing and the button.
    const invite = st.mode !== 'multi' || isAppPick(st);
    if (zero) zero.hidden = !invite;              // drawing and button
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
  syncGroupCap(st);                               // a new list takes the limit over
  list.scrollTop = prevScroll;
}

function pickerNext(st) {
  if (!st.opts.onNext) return;
  // no empty address, whatever came into the selection
  const sel = st.contacts.filter((c) => c.address && st.selected.has(c.address));
  if (sel.length < selectMin(st)) return;   // the button is off below the minimum
  if (!isAppPick(st) && sel.length > GROUP_MAX_MEMBERS) return;   // C# checks the limit too
  // One target for a mini app, whatever setPickerSelection put in.
  st.opts.onNext(isAppPick(st) ? sel.slice(0, APP_MAX_TARGETS) : sel);
}

/* In select mode the confirm button stands in the top bar, with the count in the title. */
// C# refuses a group with fewer.
const GROUP_MIN_MEMBERS = 2;
// A mini app opens one session with one friend or group (MiniAppPage). A second pick would be lost.
const APP_MIN_TARGETS = 1;
const APP_MAX_TARGETS = 1;
/* At most 10 besides the creator. Core refuses a createGroup message with more on every receiver
 * (CreateGroupMessage.cs): nobody would join and nobody would be told. The same number is GroupLimit.MaxPicked in
 * C#. */
const GROUP_MAX_MEMBERS = 10;
function selectMin(st) { return isAppPick(st) ? APP_MIN_TARGETS : GROUP_MIN_MEMBERS; }
function selectMax(st) { return isAppPick(st) ? APP_MAX_TARGETS : GROUP_MAX_MEMBERS; }

/* At the limit every row that is not picked goes off in place, and the line above the list says why
 * (aria-describedby). Rows that are off for a reason of their own stay as they are. */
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
// "Next" goes on to the group, "Start" opens the mini app.
function confirmLabel(st) {
  const { strings } = st.opts;
  return isAppPick(st) ? (strings.startAppAction || 'Start') : (strings.next || 'Next');
}
// the title before anything is picked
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
  // The line above the list says the rule while too few are picked, and then the count. It never goes away in select
  // mode: that would move the rows under the finger. role="status" reads each change.
  /* For a group it counts "n / 10", and at 10 it says the limit. */
  if (st.els.minHint) {
    st.els.minHint.hidden = false;
    const group = !isAppPick(st);
    st.els.minHint.dataset.cap = group && n >= GROUP_MAX_MEMBERS ? 'full' : '';
    if (group && n < GROUP_MAX_MEMBERS && n >= min) {
      /* The count is isolated as left-to-right: in a right-to-left page "3 / 10" would read "10 / 3". */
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

/* "n / 10" as a left-to-right isolate (dir="ltr"); the picker and the group setup share it. */
function groupCounterNode(strings, n) {
  const c = document.createElement('span');
  c.dir = 'ltr';
  c.textContent = (strings.groupCounter || '{n} / {max}').split('{n}').join(String(n)).split('{max}').join(String(GROUP_MAX_MEMBERS));
  return c;
}

/* The title without a selection: "New chat" from the round button, "Contacts" from the top bar. */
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
      // The picker for a mini app has no list to go back to: Back leaves it.
      if (st.mode === 'multi' && !isAppPick(st)) setPickerMode(st.els.root, 'browse'); // back to the list
      else if (st.opts.onBack) st.opts.onBack();
    },
    backLabel: strings.back || 'Back',
    /* a button with a word and a check; syncNext keeps its state and puts the count into its label */
    actions: multi
      ? [{ icon: 'check', text: confirmLabel(st), label: confirmLabel(st), onClick: () => pickerNext(st) }]
      : [],
  });
  st.els.topbar.replaceWith(topbar);
  st.els.topbar = topbar;
  // the top bar makes buttons of the actions
  st.els.nextAction = multi ? topbar.querySelector('.c-topbar__actions button') : null;
  st.els.actions.hidden = multi;
  if (st.els.minHint) st.els.minHint.hidden = !multi;   // only in select mode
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
    mode: 'browse', selected: new Set(), query: '', kind: 'all',   // kind: the chip People or Groups

    contacts: contacts.slice(),
    opts: { purpose, onAddContact, onCreateGroup, onOpenChat, onViewContact, onNext, onBack, strings },
    els: { root: el },
  };
  pickerState.set(el, st);

  // The first title must be right already: it is on screen before anything is drawn again.
  st.els.topbar = createTopbar({ variant: 'view', title: pickerTitle(st), onBack });
  el.append(st.els.topbar);

  const body = document.createElement('div');
  body.className = 'c-contacts__body u-scroll';

  // the two rows on top, not in select mode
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
  actions.append(actionRow('accent', 'user-plus', strings.addContact || 'Add contact', onAddContact));
  if (purpose === 'start') {                            // a group is made from the round button only
    actions.append(actionRow('primary', 'users', strings.createGroup || 'Create group', () => {
      setPickerMode(el, 'multi');
      if (onCreateGroup) onCreateGroup();
    }));
  }
  st.els.actions = actions;
  body.append(actions);

  // The line that says why the confirm button is off.
  const minHint = document.createElement('p');
  minHint.className = 'c-contacts__minhint';
  minHint.id = overlayId('contacts-minhint');   // the rows at the limit point at it; its own id for each picker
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

  /* The chips People and Groups. Hidden while there is no group, and when a group is made (renderPickerList). */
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
    // the same size as the chips on the Chats screen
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
  // With purpose 'app' the rows are radios and the list is their group. It needs a name for a screen reader: the title
  // of the picker. The arrow keys do not move in it yet.
  if (purpose === 'app') {
    list.setAttribute('role', 'radiogroup');
    list.setAttribute('aria-label', strings.selectAppTargets || 'Choose who to invite');
  }
  st.els.list = list;
  body.append(list);

  // Nothing matches the search or the chip: one line, no drawing, no button.
  const empty = document.createElement('div');
  empty.className = 'c-contacts__empty';
  empty.hidden = true;
  const emptyText = document.createElement('p');
  emptyText.className = 'c-contacts__empty-text';
  empty.append(emptyText);
  st.els.empty = empty;
  body.append(empty);

  // No contact at all: a drawing, the words and the same action as the row above.
  const zero = createEmptyState({
    illustration: 'contactsEmpty',   // a name in illustrations.js
    glyph: 'users',                                 // in place of the drawing when it is missing
    title: strings.noContacts || 'No contacts yet',
    body: strings.contactsEmptyBody
      || 'Add someone by their Spixi address or QR code. Then you can chat and send IXI.',
    actionLabel: strings.addContact || 'Add contact',
    actionIcon: 'user-plus',
    onAction: onAddContact,
    compact: true,                                  // the rows above take room already
  });
  zero.classList.add('c-contacts__zero');
  zero.hidden = true;
  st.els.zero = zero;
  body.append(zero);

  el.append(body);

  renderPickerList(st);
  // The picker for a mini app opens in select mode, through setPickerMode, so its top bar and its lines are the same
  // code.
  if (purpose === 'app') setPickerMode(el, 'multi');
  return el;
}

/** Changes the mode; 'browse' clears the selection. */
export function setPickerMode(el, mode) {
  const st = pickerState.get(el);
  if (!st || st.mode === mode) return;
  st.mode = mode;
  if (mode === 'browse') st.selected.clear();
  renderPickerChrome(st);
  renderPickerList(st);
}

/** Puts a selection back, when the user comes back from the group setup. */
export function setPickerSelection(el, addresses) {
  const st = pickerState.get(el);
  if (!st) return;
  st.selected = new Set(addresses);
  if (st.mode === 'multi') { syncNext(st); renderPickerList(st); }
}

/** A new list: C# sent its contacts again. */
export function setPickerContacts(el, contacts) {
  const st = pickerState.get(el);
  if (!st) return;
  st.contacts = contacts.slice();
  for (const a of Array.from(st.selected)) {      // a pick that is no longer in the list goes
    if (!st.contacts.some((c) => c.address === a)) st.selected.delete(a);
  }
  renderPickerList(st);
  if (st.mode === 'multi') syncNext(st);
}

/* ————————————————————————— add-contact ————————————————————————— */

const addState = new WeakMap();

const ADDR_MIN = 20;  // the shortest and the longest text that is looked at
const ADDR_MAX = 128;
// Only what is clearly wrong: too short, too long, or with a space. Such a text gets an error line here; C# would
// answer with a native alert. No test of the alphabet: C# (ExtendedAddress) decides what an address is, and a strict
// test here could refuse a good one.
function looksLikeAddress(a) {
  return a.length >= ADDR_MIN && a.length <= ADDR_MAX && !/\s/.test(a);
}

export function createAddContact({
  onCheckAddress, onSendRequest, onScan, onOpened, onBack, onViewContact,
  /* Optional: "Add again" for a known contact, shown only when C# offers it. The host sends ixian:request: with the
   * address that C# gave. done() = sent; fail(text) = the row is free again, with the text as an error; an empty
   * text means that the user said no. */
  onAddAgain,
  /* Optional: the photo for the row of a known contact, as an <img> source or null. Without it the row draws the
   * placeholder from the name and the address. */
  avatarFor,
  strings = getStrings(),
} = {}) {
  const el = document.createElement('section');
  el.className = 'c-contacts-add';
  el.append(createTopbar({ variant: 'view', title: strings.addContact || 'Add contact', onBack }));

  const body = document.createElement('div');
  body.className = 'c-contacts-add__body u-scroll';

  /* One card: the label, the field (input, check, scan) and one line for the state; the help text stands under the
   * card, then Send. */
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
  input.placeholder = strings.address || 'Address';   // the <label> names it, so no aria-label
  // C# knows the address as good. Decoration: the line under the field says it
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
  if (onScan) scanBtn.addEventListener('click', onScan);  // → ixian:quickscan; the result comes through setAddContactAddress
  field.append(input, okDisc, sep, scanBtn);
  group.append(label, field);

  // C# only ever confirms an address, so this line is never an error.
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
  const errGlyph = icon('alert-square-rounded', { size: 16 });   // decoration at the start of the error line
  errGlyph.classList.add('c-contacts-add__error-glyph');

  /* The address belongs to a contact already, or to the user. That is an answer and not an error, so role=status:
   * the photo, one sentence and "View contact"; for the own address the sentence alone. */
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
  /* "Add again" under it: a line that says when to use it, and a button that sends the request again. C# asks in a
   * native confirm before it removes or sends anything. */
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

  // Send stands right under the field and its text, not at the foot of the screen.
  const sendBtn = createButton({ label: strings.sendRequest || 'Send request', size: 56, width: 'full' });
  sendBtn.classList.add('c-contacts-add__submit');
  body.append(sendBtn);
  el.append(body);

  let inFlight = false;
  let checkTimer = 0;
  let latched = false;   // true after a request went out: Send does nothing until there is a new address

  let knownAddress = '';   // the known address, while it stands in the field
  let lastChecked = '';    // the text that C# was asked about last

  /* An error takes the check and the known contact away: two statements about one address must not stand together. */
  /* The check shows at two places, in the field and in the line under it: always set through here. */
  const setValid = (on) => {
    valid.hidden = !on;
    okDisc.hidden = !on;
    field.toggleAttribute('data-valid', !!on);
  };
  /* { field: false } = the line only. A request that failed says nothing about the address; only the test here marks
   * the field as wrong. */
  const setError = (msg, { field: markField = true } = {}) => {
    err.textContent = msg;
    err.hidden = !msg;
    if (msg) { valid.hidden = true; setKnown(null); }
    // the border, aria-invalid and the glyph
    if (msg) { setValid(false); err.prepend(errGlyph); }
    const bad = !!msg && markField;
    field.toggleAttribute('data-invalid', bad);
    if (bad) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  };

  /* Shows or clears the answer for a known address: 'contact' = the line and "View contact", 'self' = the line
   * alone, anything else clears it. The check goes too. */
  function setKnown(info) {
    again.hidden = true;
    if (!info || (info.kind !== 'contact' && info.kind !== 'self')) {
      knownAddress = '';
      known.hidden = true;
      knownBtn.hidden = true;
      sendBtn.disabled = false;        // Send comes back with it
      return;
    }
    setValid(false);
    setError('');            // also takes the mark off the field
    if (knownAvatar) { knownAvatar.remove(); knownAvatar = null; }
    if (info.kind === 'self') {
      knownAddress = '';
      knownText.textContent = strings.ownAddressNote || 'This is your own address.';
      knownBtn.hidden = true;
    } else {
      knownAddress = info.address || '';
      const who = realNick(info.nick, knownAddress).trim();
      /* The photo of the host, when it has one; a throw or another type gives the placeholder. Decoration: the
       * sentence names the person. */
      let src = null;
      if (typeof avatarFor === 'function' && knownAddress) {
        try { const v = avatarFor(knownAddress); src = (typeof v === 'string' && v) ? v : null; } catch { src = null; }
      }
      knownAvatar = createAvatar({ src, name: who, address: knownAddress, size: 32 });
      knownAvatar.classList.add('c-contacts-add__known-avatar');
      knownAvatar.setAttribute('aria-hidden', 'true');
      known.prepend(knownAvatar);
      /* The name comes from the other person. As the second argument of replace() it must be a function: in a plain
       * text "$&" and the like would put other parts of the sentence in. */
      knownText.textContent = who
        ? ((strings.alreadyContactNamed || '{name} is already in your contacts.').replace('{name}', () => who))
        : (strings.alreadyContact || 'This address is already in your contacts.');
      knownBtn.hidden = !knownAddress || !onViewContact;
      if (info.offer === 'addagain' && knownAddress && typeof onAddAgain === 'function') {
        // a function here too, as above
        const whom = who || truncateAddressMiddle(knownAddress);
        againText.textContent = (strings.addAgainLine || 'Use this when messages with {name} do not arrive.').replace('{name}', () => whom);
        again.hidden = false;
      }
    }
    known.hidden = false;
    /* Send goes off: a button that can be tapped and does nothing says less than one that is off. submit() refuses
     * as well. */
    sendBtn.disabled = true;
  }
  knownBtn.addEventListener('click', () => {
    if (knownAddress && onViewContact) onViewContact(knownAddress);
  });
  /* "Add again" sends for the address that C# gave. Only this button may send a request for a known address. */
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
    const ctrl = onceCtrl(
      () => {
        restore();
        latched = true;
        setSuccess(againBtn, { label: strings.requestSent || 'Request sent' });
      },
      (msg) => {
        restore();
        if (!msg) { againBtn.focus(); return; }
        /* A refusal with a reason: the line shows it and the row goes, but the known contact stays, so Send still
         * refuses this address until the next key. */
        again.hidden = true;
        err.textContent = String(msg);
        err.prepend(errGlyph);
        err.hidden = false;
        input.focus();   // the button is gone, so the field takes the focus
      },
    );
    try { onAddAgain(a, ctrl); } catch { ctrl.fail(''); }
  });

  // A new address after a request that went out makes the screen usable again. setSuccess() owns the button: only this
  // flag may change here.
  const unlatch = () => {
    latched = false;
  };

  const validate = () => {
    setValid(false);
    setKnown(null);          // a new key ends the answer before it
    setError('');
    clearTimeout(checkTimer);
    if (!onCheckAddress) return;
    const v = input.value.trim();
    if (v.length < ADDR_MIN || v.length > ADDR_MAX) return;
    checkTimer = setTimeout(() => {
      lastChecked = v;   // an answer for another text is dropped
      const ctrl = onceCtrl(
        // No check for an old text, while a request is out, after one went out, or over an error.
        () => { if (!inFlight && !latched && err.hidden && input.value.trim() === v) setValid(true); },
        () => {},                                       // C# does not say "invalid"
      );
      try { onCheckAddress(v, ctrl); } catch { ctrl.fail(); }
    }, 250);
  };
  input.addEventListener('input', validate);

  const submit = () => {
    if (inFlight || latched) return;
    clearTimeout(checkTimer);   // a check that still waits must not land after the send
    const a = input.value.trim();
    if (!looksLikeAddress(a)) {                          // stop clearly wrong text here
      setError(strings.addContactBadAddress || 'That doesn’t look like a Spixi address.');
      input.focus();
      return;
    }
    /* A known contact is not sent: C# answers that with a native alert only, and Send would wait here until the time
     * limit of the host. */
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
    const ctrl = onceCtrl(
      () => {
        restore();
        latched = true;                                 // one request for each visit
        // The button must be on here: setSuccess() remembers its state and brings that back.
        setSuccess(sendBtn, { label: strings.requestSent || 'Request sent' });
        setTimeout(() => { if (onOpened) onOpened(a); }, 900); // the change of the button is seen first
      },
      (msg) => {
        restore();
        setError(msg || strings.requestFailed || 'Couldn’t send the request. Check the address and try again.', { field: false });
        input.focus();
      },
    );
    try {
      if (onSendRequest) onSendRequest(a, ctrl); else ctrl.done();
    } catch { ctrl.fail(); }
  };
  sendBtn.addEventListener('click', submit);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });

  addState.set(el, {
    input, validate,
    isInFlight: () => inFlight,
    isLatched: () => latched,
    unlatch,
    // the answer for a known address comes later: the same test as for the check
    applyKnown: (info) => {
      if (inFlight) return false;                            // a request is on its way
      if (!info) { setKnown(null); return true; }
      /* C# sends back the text that it was asked about: the answer counts only when that text still stands in the
       * field. */
      const forAddr = (info.checked || '').trim();
      if (forAddr) { if (input.value.trim() !== forAddr) return false; }
      else if (lastChecked && input.value.trim() !== lastChecked) return false;   // an answer without that text: compare with the last question
      setKnown(info);
      return true;
    },
  });
  return el;
}

/** ← setAddress and the result of a scan: fills the field and checks it. */
export function setAddContactAddress(el, address) {
  const st = addState.get(el);
  if (!st) return;
  if (st.isInFlight()) return;   // a request is on its way
  const next = address == null ? '' : String(address);
  // a new address opens the screen again after a request
  if (st.isLatched() && next && next !== st.input.value) st.unlatch();
  st.input.value = next;
  st.validate();
}

/** ← onKnownAddress: 'contact' or 'self', or empty to clear. Counts only while the field holds the text that was
 * asked about. */
export function setAddContactKnown(el, kind, address, nick, checked, offer) {
  const st = addState.get(el);
  if (!st || !st.applyKnown) return false;
  if (!kind) { return !!st.applyKnown(null); }
  return !!st.applyKnown({
    kind: String(kind),
    address: address == null ? '' : String(address),
    nick: nick == null ? '' : String(nick),
    checked: checked == null ? '' : String(checked),   // the text that this answer is for
    offer: offer == null ? '' : String(offer),           // "addagain" = C# offers it for this contact
  });
}

/* ————————————————————————— group setup ————————————————————————— */

const groupState = new WeakMap();

export function createGroupSetup({
  members = [], onPickAvatar, onCreate, onMembersChange, onBack, strings = getStrings(),
} = {}) {
  const el = document.createElement('section');
  el.className = 'c-contacts-group';
  el.append(createTopbar({ variant: 'view', title: strings.newGroup || 'New group', onBack }));

  const body = document.createElement('div');
  body.className = 'c-contacts-group__body u-scroll';

  const list = members.slice();

  /* The card of the group: a band, the photo cut into it with a small mark (a camera, then a pencil), the words
   * under it that open the same picker, and the name field. */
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
  badge.append(icon('camera', { size: 16 }));
  avatarBtn.append(face, badge);
  const photoLabel = document.createElement('button');
  photoLabel.type = 'button';
  photoLabel.className = 'c-contacts-group__photo-label';
  photoLabel.textContent = strings.setGroupPhoto || 'Set group photo';
  /* One stop for the Tab key: the words do the same as the photo button, which has the same name. So they are for
   * the pointer only and hidden for a screen reader. */
  photoLabel.tabIndex = -1;
  photoLabel.setAttribute('aria-hidden', 'true');
  photoLabel.addEventListener('mousedown', (e) => e.preventDefault());   // a mouse press must not give them the focus either
  let avatarBusy = false;
  const pickPhoto = () => {
    if (!onPickAvatar || avatarBusy) return;
    avatarBusy = true;
    const ctrl = onceCtrl(
      (src) => { avatarBusy = false; if (src) setGroupAvatar(el, src); },
      () => { avatarBusy = false; },
    );
    try { onPickAvatar(ctrl); } catch { ctrl.fail(); }
  };
  avatarBtn.addEventListener('click', pickPhoto);
  photoLabel.addEventListener('click', pickPhoto);

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'c-contacts-group__name';
  nameInput.autocomplete = 'off';
  nameInput.placeholder = strings.groupName || 'Group name';
  nameInput.setAttribute('aria-label', strings.groupName || 'Group name');
  /* Return closes the keyboard here and never makes the group: that has its own button below. */
  nameInput.enterKeyHint = 'done';

  const nameErr = document.createElement('p');
  nameErr.className = 'c-contacts-add__error';
  nameErr.setAttribute('role', 'alert');
  nameErr.hidden = true;

  hero.append(band, avatarBtn, photoLabel, nameInput, nameErr);
  body.append(hero);

  // —— members ——
  /* "Members" and "n / 10", the chips, and a line: below 2 it says why Create waits, at 10 it says the limit, else
   * it is not there. role=status reads the change. */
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
  blindDisc.dataset.hub = '8';   // the violet of the settings; disc() is shared, so the mark is set here
  blindRow.append(blindDisc);
  const blindCol = document.createElement('span');
  blindCol.className = 'c-contacts__col';
  const blindLabel = document.createElement('span');
  blindLabel.className = 'c-contacts__name';
  blindLabel.id = overlayId('contacts-blind-label');   // two panels on one page must not share an id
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

  let inFlight = false;   // renderMembers() reads it
  const renderMembers = () => {
    membersCount.replaceChildren(groupCounterNode(strings, list.length));
    chips.textContent = '';
    list.forEach((m, idx) => {
      // by the index: the same member object can stand in the list two times
      const chip = createChip({
        label: displayName(m), size: 'large', dismissible: true, strings,
        onClick: () => {
          list.splice(idx, 1);
          renderMembers();
          if (onMembersChange) onMembersChange(list.map((x) => x.address));
        },
      });
      /* The photo leads the chip. The whole chip removes the member, and its aria-label stays the name. */
      const face = createAvatar({ src: m.avatar || null, name: m.name || '', address: m.address || '', size: 24 });
      face.setAttribute('aria-hidden', 'true');
      chip.prepend(face);
      chip.dataset.avatar = '';
      chips.append(chip);
    });
    /* Create waits below two, because C# refuses such a group; the line says why. */
    const few = list.length < GROUP_MIN_MEMBERS;
    const full = list.length >= GROUP_MAX_MEMBERS;
    ruleText.textContent = few
      ? (strings.groupNeedsTwo || 'Select at least 2 people to create a group.')
      : full ? (strings.groupLimitNote || 'A group can have up to 10 members besides you.') : '';
    rule.hidden = !few && !full;
    rule.dataset.rule = few ? 'min' : full ? 'cap' : '';
    // not while a request is out: settle() sets the button then
    if (!inFlight) createBtn.disabled = few;
    if (few) createBtn.setAttribute('aria-describedby', rule.id);
    else createBtn.removeAttribute('aria-describedby');
  };
  renderMembers();

  const submit = () => {
    if (inFlight || createBtn.disabled || list.length < GROUP_MIN_MEMBERS) return;   // too few members is said in the card, not under the name
    const name = nameInput.value.trim();
    if (!name) { setNameError(strings.groupNameEmpty || 'Give the group a name.'); nameInput.focus(); return; }
    if (name.includes(':|')) {                          // C# splits at ':|'
      setNameError(strings.groupNameBad || 'A group name can’t contain “:|”.');
      nameInput.focus();
      return;
    }
    setNameError('');
    inFlight = true;
    setLoading(createBtn, true);
    // setLoading(false) turns the button on again: the rule for the members must hold then too
    const settle = () => { inFlight = false; setLoading(createBtn, false); createBtn.disabled = list.length < GROUP_MIN_MEMBERS; };
    const ctrl = onceCtrl(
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
    } catch { ctrl.fail(); }
  };
  createBtn.addEventListener('click', submit);
  nameInput.addEventListener('input', () => setNameError(''));
  /* Return leaves the field. A Return that ends a composition belongs to the IME. */
  nameInput.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    nameInput.blur();
  });
  /* A tap on plain content closes the keyboard too: WKWebView does not do it by itself. pointerdown, so that it
   * starts at the touch. */
  /* Never on a control: the layout would move while the finger is down, and the tap would land on another element. A
   * control takes the focus by itself. */
  el.addEventListener('pointerdown', (e) => {
    if (document.activeElement !== nameInput || e.target === nameInput) return;
    if (e.target && e.target.closest && e.target.closest('button, a, input, textarea, select, [role="switch"], [role="button"], .c-chip')) return;
    nameInput.blur();
  });

  groupState.set(el, { avatarBtn, face, badge, photoLabel, strings });
  return el;
}

/* ————————————————————————— pending contact profile ————————————————————————— */

/** The profile of a contact who has not accepted yet: no money, no call, no chat.
 * Its one action is Cancel request, and only when the host passes onCancelRequest. contact_details.html passes none,
 * so there is no button. */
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
  // without a name the title is the short address; the whole one stands below
  nameEl.textContent = displayName({ name, address });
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

  if (typeof onCancelRequest !== 'function') return el;   // no action: no footer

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
    const ctrl = onceCtrl(
      () => { inFlight = false; setLoading(cancelBtn, false); },  // the host closes the page
      (msg) => {
        inFlight = false;
        setLoading(cancelBtn, false);
        err.textContent = msg || strings.cancelFailed || 'Couldn’t cancel the request. Try again.';
        err.hidden = false;
      },
    );
    try {
      onCancelRequest(ctrl);
    } catch { ctrl.fail(); }
  });

  return el;
}

/** The photo of the group: it replaces the glyph, the mark becomes a pencil, and the button says "Change group
 * photo". */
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

/* The sheet that asks how to add a contact. Scan: the form opens with the scanner over it, so the result lands in a
 * field and the user sees it before he sends. Enter or paste: the form opens with the focus in the field.
 * The host goes on from here (openAddContact in contacts-page.js). */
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
  /* The drawing is inline, so the colours of the theme reach it. */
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
  // the glyph: the frame of the scanner with a small QR code in it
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
  // the title of this sheet is one step larger
  const title = sheet.querySelector('.c-sheet__title');
  if (title) title.classList.replace('t-heading-xs', 't-heading-sm');
  return sheet;
}
