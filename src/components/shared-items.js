/** The pictures, files and links of one chat, in the chat details. C# sends them in one piece, newest first
 * (setSharedItems); parseSharedItems reads them. A tap sends only the id and the number of an item back
 * (ixian:sharedOpen:<id>:<n>), and C# finds the target. `thumb` is a data: URI; a link shows its host first, and
 * nothing is loaded for it.
 * createSharedSection(…) → the part in the details: chips for the kinds, up to SHARED_INLINE_MAX of one kind, then
 * "Show all". createSharedList(…) → the page "Show all". openSharedItemMenu(…) → the menu of a long press. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { safeImageSrc } from './avatar.js';
import { createTopbar } from './topbar.js';
import { docLocale, formatFileSize } from './timestamp.js';
import { createChip, setChipSelected } from './chip.js';   // the chips for the kinds
import { createSheet, openSheet, closeSheet } from './sheet.js';   // the menu of a long press
import { p1Shown } from './p1.js';   // temporary, goes out with the other [P1] log lines
import { attachTouchPressGuard } from './message-menu.js';   // a press that became a scroll opens no menu
import { fillFileName } from './typed-bubbles.js';   // a file name that keeps its ending when it is cut
import { createKindTile } from './file-tile.js';   // the sign for the kind of a file

export const SHARED_KINDS = ['media', 'file', 'link'];
/* Few at first, so that the details open quickly; "Show all" has the rest. */
export const SHARED_INLINE_MAX = 9;
export const SHARED_LONG_PRESS_MS = 500;

/* The menu of an item: a finger or a pen that rests for SHARED_LONG_PRESS_MS, or the contextmenu event (right click,
 * Shift+F10, the long press of the system). Android and Windows send both for the same press, so the first one
 * counts. The click after it is swallowed. A held mouse button opens nothing.
 * That swallowing ends at the next pointerdown or key and never by a timer: the event of the system can come seconds
 * later. */
function attachSharedLongPress(el, item, onMenu) {
  if (!onMenu) return;
  let timer = 0; let x = 0; let y = 0; let fired = false;
  const press = attachTouchPressGuard(el);   // a press that became a scroll opens no menu
  const cancel = () => { clearTimeout(timer); timer = 0; };
  const fire = () => { fired = true; onMenu(item, el); };
  el.addEventListener('keydown', () => { fired = false; });   // a key is never swallowed
  el.addEventListener('pointerdown', (e) => {
    fired = false;   // first: a right click starts anew too
    if (e.button !== 0) return;
    cancel();
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;   // a mouse opens it with the right button
    x = e.clientX; y = e.clientY;
    timer = setTimeout(() => {
      timer = 0;
      if (!el.isConnected || press.voids()) return;   // the item was drawn again, or the press became a scroll
      if (!fired) fire();
    }, SHARED_LONG_PRESS_MS);
  });
  el.addEventListener('pointermove', (e) => { if (timer && Math.hypot(e.clientX - x, e.clientY - y) > 10) cancel(); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(t, cancel);
  el.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    cancel();
    if (press.voids()) return;   // the press moved or scrolled
    if (fired) return;   // the timer has opened it already
    fire();
  });
  el.addEventListener('click', (e) => { if (fired) { fired = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}

/** What C# sends ([id, n, kind, label, size, ts, local, thumb, received] for each) → items; a broken one is left out. */
export function parseSharedItems(json) {
  let rows = null;
  try { rows = JSON.parse(String(json)); } catch (e) { rows = null; }
  if (!Array.isArray(rows)) return [];
  const out = [];
  for (const r of rows.slice(0, 200)) {
    if (!Array.isArray(r) || r.length < 8) continue;
    const [id, n, kind, label, size, ts, local, thumb, received] = r;
    if (typeof id !== 'string' || !/^[0-9a-fA-F]{1,128}$/.test(id) || !SHARED_KINDS.includes(kind)) continue;
    out.push({
      id, n: Number(n) || 0, kind, label: String(label || ''), size: Number(size) || 0, ts: Number(ts) || 0,
      local: local === 1 || local === true,
      thumb: typeof thumb === 'string' && /^data:image\/(png|jpeg|gif|webp);base64,/.test(thumb) ? thumb : null,
      received: received === 1 || received === true,   // an older app does not send it: false
    });
  }
  return out;
}

/** The host of a link, '' when it cannot be read. Never a name before an "@" in it: that can look like a host. */
export function sharedLinkHost(label) {
  try {
    const u = new URL(/^https?:\/\//i.test(label) ? label : 'https://' + label);
    return u.hostname || '';
  } catch (e) { return ''; }
}

function sharedShortDate(ts) {
  const d = new Date(Number(ts) * 1000);
  if (isNaN(d)) return '';
  const now = new Date();
  return d.toLocaleDateString(docLocale(), d.getFullYear() === now.getFullYear()
    ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
}

function sharedKindTitle(kind, strings) {
  if (kind === 'media') return strings.sharedKindMedia || 'Media';
  if (kind === 'file') return strings.sharedFiles || 'Files';
  return strings.sharedLinks || 'Links';
}

function sharedMediaTile(item, strings, onOpen, onMenu) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'c-shared__tile';
  const src = safeImageSrc(item.thumb, { allowRemote: false });
  if (src) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.decoding = 'async';
    b.append(img);
  } else {
    b.append(icon('photo', { size: 24 }));
    b.dataset.glyph = '';
  }
  /* A picture on this device opens; one that is not leads to its place in the chat. */
  b.setAttribute('aria-label', (item.local ? (strings.sharedOpen || 'Open') : (strings.sharedShowInChat || 'Show in chat')) + ': ' + item.label);
  b.addEventListener('click', () => onOpen && onOpen(item));
  attachSharedLongPress(b, item, onMenu);
  return b;
}

/* A file: the sign of its kind, its name with the ending, and below it the size, the date and "Not on this device". */
function sharedFileRow(item, strings, onOpen, onMenu) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'c-shared__row c-shared__row--file';
  b.append(createKindTile(item.label));
  const txt = document.createElement('span');
  txt.className = 'c-shared__row-text';
  const t = document.createElement('span');
  t.className = 'c-shared__row-title c-file-name';
  fillFileName(t, item.label);           // from another person: textContent only
  const sub = document.createElement('span');
  sub.className = 'c-shared__row-sub c-file-meta';
  sub.textContent = [formatFileSize(item.size), sharedShortDate(item.ts), item.local ? '' : (strings.sharedNotOnDevice || 'Not on this device')]
    .filter(Boolean).join(' · ');
  txt.append(t, sub);
  b.append(txt);
  b.setAttribute('aria-label', item.label + (sub.textContent ? ', ' + sub.textContent : ''));
  b.addEventListener('click', () => onOpen && onOpen(item));
  attachSharedLongPress(b, item, onMenu);
  return b;
}

function sharedLinkRow(item, strings, onOpen, onMenu) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'c-shared__row';
  b.append(icon('link', { size: 22 }));
  const txt = document.createElement('span');
  txt.className = 'c-shared__row-text';
  const t = document.createElement('span');
  t.className = 'c-shared__row-title';
  t.textContent = sharedLinkHost(item.label) || item.label;
  const sub = document.createElement('span');
  sub.className = 'c-shared__row-sub';
  sub.textContent = item.label;
  txt.append(t, sub);
  b.append(txt);
  b.setAttribute('aria-label', (strings.sharedLinkLabel || 'Link') + ': ' + item.label);
  b.addEventListener('click', () => onOpen && onOpen(item));
  attachSharedLongPress(b, item, onMenu);
  return b;
}

function sharedItemsBody(kind, list, strings, onOpen, onMenu) {
  const box = document.createElement('div');
  box.className = kind === 'media' ? 'c-shared__grid' : 'c-shared__rows';
  for (const it of list) {
    box.append(kind === 'media' ? sharedMediaTile(it, strings, onOpen, onMenu) : kind === 'file' ? sharedFileRow(it, strings, onOpen, onMenu) : sharedLinkRow(it, strings, onOpen, onMenu));
  }
  return box;
}

export function sharedByKind(items) {
  const by = { media: [], file: [], link: [] };
  for (const it of items || []) if (by[it.kind]) by[it.kind].push(it);
  return by;
}

/** The part in the details, null when nothing was shared. Only the kinds that have something get a chip. */
export function createSharedSection({ items = [], strings = getStrings(), onOpen, onAll, onMenu, tab = '', onTab } = {}) {
  const by = sharedByKind(items);
  const kinds = SHARED_KINDS.filter((k) => by[k].length);
  if (!kinds.length) return null;
  let current = kinds.includes(tab) ? tab : kinds[0];
  const sec = document.createElement('div');
  sec.className = 'c-shared';
  const chips = document.createElement('div');
  chips.className = 'c-shared__chips';
  chips.setAttribute('role', 'tablist');
  chips.setAttribute('aria-label', strings.sharedTitle || 'Shared');
  const panel = document.createElement('div');
  panel.className = 'c-shared__panel';
  panel.id = 'c-shared-sec-' + Math.random().toString(36).slice(2, 8);
  panel.setAttribute('role', 'tabpanel');
  const chipFor = {};
  const show = (kind, userPick = false) => {
    current = kind;
    sec.dataset.kind = kind;
    for (const k of kinds) {
      setChipSelected(chipFor[k], k === kind);
      chipFor[k].removeAttribute('aria-pressed');   // a tab is selected, not pressed
      chipFor[k].setAttribute('aria-selected', k === kind ? 'true' : 'false');
      chipFor[k].tabIndex = k === kind ? 0 : -1;
    }
    if (onTab && userPick) onTab(kind);   // what the USER chose, so that the page can keep it
    const list = by[kind];
    const parts = [];
    const bodyEl = sharedItemsBody(kind, list.slice(0, SHARED_INLINE_MAX), strings, onOpen, onMenu);
    if (kind === 'media') parts.push(bodyEl);
    else {
      const card = document.createElement('div');
      card.className = 'c-chat-info__card';
      card.append(bodyEl);
      parts.push(card);
    }
    if (onAll && list.length > SHARED_INLINE_MAX) {
      const all = document.createElement('button');
      all.type = 'button';
      all.className = 'c-shared__all';
      all.textContent = (strings.sharedShowAll || 'Show all {n}').split('{n}').join(String(list.length));
      all.addEventListener('click', () => onAll(kind));
      parts.push(all);
    }
    panel.replaceChildren(...parts);
    panel.setAttribute('aria-label', sharedKindTitle(kind, strings));
    if (userPick) { try { p1Shown('chatinfo-tab'); } catch (e) {} }   // temporary, goes out with the other [P1] log lines
  };
  for (const k of kinds) {
    const c = createChip({ label: sharedKindTitle(k, strings) + ' ' + by[k].length, size: 'large', strings, onClick: () => show(k, true) });
    c.classList.add('c-shared__chip');
    c.dataset.kind = k;
    c.setAttribute('role', 'tab');
    c.setAttribute('aria-controls', panel.id);
    c.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const i = kinds.indexOf(current) + (e.key === 'ArrowRight' ? 1 : -1);
      const next = kinds[(i + kinds.length) % kinds.length];
      show(next, true);
      chipFor[next].focus();
    });
    chipFor[k] = c;
    chips.append(c);
  }
  sec.append(chips, panel);
  show(current);
  return sec;
}

/** The menu of one item: Open, Show in chat, Copy link (links only). "Show in Downloads" and "Delete from this
 * device" only for what was RECEIVED and is on this device: a sent file is the user's own, and C# refuses it too.
 * onAction('open' | 'show' | 'downloads' | 'copy' | 'delete', item). */
export function openSharedItemMenu({ item, host, strings = getStrings(), onAction } = {}) {
  if (!item) return null;
  const content = document.createElement('div');
  content.className = 'c-msgmenu';
  const list = document.createElement('div');
  list.className = 'c-msgmenu__list';
  let sheet = null;
  const add = (glyph, label, action, destructive = false) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-msgmenu__item';
    b.dataset.action = action;
    if (destructive) b.dataset.destructive = '';   // the colour of something that destroys
    b.append(icon(glyph, { size: 20 }), document.createTextNode(label));
    b.addEventListener('click', () => { closeSheet(sheet); if (onAction) onAction(action, item); });
    list.append(b);
  };
  /* "Open" only where it is not the same as "Show in chat": for a link and for what is on this device. */
  if (item.kind === 'link' || ((item.kind === 'file' || item.kind === 'media') && item.local)) {
    add(item.kind === 'link' ? 'external-link' : item.kind === 'media' ? 'photo' : 'file-isr',
      item.kind === 'link' ? (strings.openLink || 'Open') : (strings.sharedOpen || 'Open'), 'open');
  }
  add('message', strings.sharedShowInChat || 'Show in chat', 'show');
  const receivedLocal = (item.kind === 'media' || item.kind === 'file') && item.local && item.received;
  if (receivedLocal) add('download', strings.sharedShowInDownloads || 'Show in Downloads', 'downloads');
  if (item.kind === 'link') add('copy', strings.copyLink || 'Copy link', 'copy');
  if (receivedLocal) add('trash', strings.sharedDeleteLocal || 'Delete from this device', 'delete', true);
  content.append(list);
  const title = item.kind === 'link' ? (sharedLinkHost(item.label) || item.label) : item.label;
  sheet = createSheet({ title, content, host, strings, blurDismiss: true });   // a click in another pane of the desktop closes it
  openSheet(sheet);
  return sheet;
}

/** "Show all": a bar with Back, a tab for each kind, the whole list. */
export function createSharedList({ items = [], tab = 'media', strings = getStrings(), onOpen, onBack, onMenu } = {}) {
  const by = sharedByKind(items);
  const kinds = SHARED_KINDS.filter((k) => by[k].length);
  let current = kinds.includes(tab) ? tab : (kinds[0] || 'media');
  const el = document.createElement('section');
  el.className = 'c-shared-list';
  el.append(createTopbar({ variant: 'view', title: kinds.length === 1 ? sharedKindTitle(kinds[0], strings) : (strings.sharedTitle || 'Shared'), onBack, strings }));
  const tabs = document.createElement('div');
  tabs.className = 'c-shared-list__tabs';
  tabs.setAttribute('role', 'tablist');
  const panel = document.createElement('div');
  panel.className = 'c-shared-list__panel';
  panel.id = 'c-shared-panel-' + Math.random().toString(36).slice(2, 8);   // the tabs name it
  if (kinds.length > 1) panel.setAttribute('role', 'tabpanel');
  const buttons = {};
  const show = (kind, user = false) => {   // `user` = a choice of the user and not the first drawing
    current = kind;
    for (const k of kinds) {
      buttons[k].setAttribute('aria-selected', k === kind ? 'true' : 'false');
      buttons[k].tabIndex = k === kind ? 0 : -1;
    }
    panel.replaceChildren(sharedItemsBody(kind, by[kind], strings, onOpen, onMenu));
    if (kinds.length > 1) panel.setAttribute('aria-label', sharedKindTitle(kind, strings));   // a name only for a tabpanel
    el.dataset.tab = kind;
    if (user) { try { p1Shown('shared-tab'); } catch (e) {} }   // temporary, goes out with the other [P1] log lines
  };
  for (const k of kinds) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-shared-list__tab';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', panel.id);
    b.textContent = sharedKindTitle(k, strings) + ' ' + by[k].length;
    b.addEventListener('click', () => show(k, true));
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const i = kinds.indexOf(current) + (e.key === 'ArrowRight' ? 1 : -1);
      const next = kinds[(i + kinds.length) % kinds.length];
      show(next, true);
      buttons[next].focus();
    });
    buttons[k] = b;
    tabs.append(b);
  }
  if (kinds.length > 1) el.append(tabs);
  el.append(panel);
  show(current);
  return el;
}
