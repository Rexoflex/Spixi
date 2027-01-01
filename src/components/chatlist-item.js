/** The row of a chat in the list and its parts: the tick of a sent message (createStatusIcon), the numbers and signs
 * at its end (createIndicators), the line with the last message (createExcerpt) and the row (createChatItem). Here
 * too: how the hover and the focus stay on a row that is replaced (further down).
 * Names and texts come from other people: they go in with textContent only. */
import { getStrings } from './strings-runtime.js';
import { icon, ICONS } from './icons.js';
import { createAvatar, realNick, truncateAddressMiddle } from './avatar.js';
import { formatChatTimestamp } from './timestamp.js';

/** 99+ above 99; the navigation uses it too. */
export function formatCount(n) {
  return n > 99 ? '99+' : String(n);
}

/* ——— the tick: on its way, sent, delivered, read, failed ——— */
const STATUS = {
  sending: { glyph: 'clock-hour-10', tone: 'neutral' },
  sent: { glyph: 'check', tone: 'neutral' },
  delivered: { glyph: 'checks', tone: 'delivered' },
  read: { glyph: 'checks', tone: 'read' },
  /* the one sign of a failure in the app */
  failed: { glyph: 'alert-square-rounded', tone: 'failed' },
};
export function createStatusIcon(status) {
  const s = STATUS[status];
  if (!s) return null;
  const el = icon(s.glyph, { size: 16 });
  el.classList.add('c-status-icon');
  el.dataset.tone = s.tone;
  return el;
}

/* ——— the number of unread messages, the bell of a muted chat, the @ of a mention, the heart of a reaction ——— */
export function createIndicator({ count = 0, mention = false, muted = false, reaction = false, strings = getStrings() } = {}) {
  const el = document.createElement('span');
  el.className = 'c-indicator';
  /* Somebody reacted to MY message since the chat was open. Never a number, and it does not count as unread. */
  if (reaction) {
    el.dataset.variant = 'reaction';
    el.append(icon('heart-filled', { size: 12 }));
    el.setAttribute('aria-label', strings.newReaction || 'New reaction');
    el.setAttribute('role', 'img');
    return el;
  }
  if (mention) {
    el.dataset.variant = 'mention';
    el.append(icon('at', { size: 14 }));
    el.setAttribute('aria-label', strings.mention || 'mention');
  } else if (count > 0) {
    el.dataset.variant = muted ? 'count-muted' : 'count';
    el.textContent = formatCount(count);
    el.setAttribute('aria-label', count + ' ' + (strings.unread || 'unread'));
  } else if (muted) {
    el.dataset.variant = 'muted';
    el.append(icon('bell-off', { size: 12 }));
    el.setAttribute('aria-label', strings.muted || 'muted');
  } else return null;
  return el;
}

/** All that a row shows at its end. A muted chat has its number and the bell; a mention stands beside the number. []
 * = nothing. */
/* The heart stands to the left of the number. */
export function createIndicators({ count = 0, mention = false, muted = false, reaction = false, strings = getStrings() } = {}) {
  const out = [];
  if (mention) out.push(createIndicator({ mention: true, strings }));
  if (reaction) out.push(createIndicator({ reaction: true, strings }));
  if (count > 0) out.push(createIndicator({ count, muted, strings }));
  if (muted) out.push(createIndicator({ muted: true, strings }));
  return out;
}

/* ——— the line with the last message: a sign for its kind, then the text ——— */
const EXCERPT_GLYPHS = {
  file: 'file-isr', gif: 'gif', call: 'phone',
  photo: 'photo',
  /* A call that nobody answered has the phone with the x, one that was turned down the crossed phone. The card of a
   * call in the chat must use the same two (createCallBubble). 'call-missed' covers both directions: a missed call
   * and one without an answer. */
  'call-missed': 'phone-x',
  'call-declined': 'phone-off',
  payment: 'wallet', 'app-invite': 'apps', draft: 'pencil', reaction: 'heart-plus',
  request: 'user-plus',   // a request of ours
  reply: 'arrow-back-up',   // the last message is a reply; a hidden word says it to a screen reader
  'request-done': 'user-plus',   // a request that is settled: the same sign, but another type, so that the chip Requests does not count it
};
/* The name of the sender in the line of two rows: 24 characters at most, never half a character. null = it fits. */
const SENDER_FLOW_MAX = 24;
export function capGraphemes(text, max) {
  let parts;
  try {
    parts = (typeof Intl === 'object' && typeof Intl.Segmenter === 'function')
      ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map((x) => x.segment)
      : Array.from(text);
  } catch (e) { parts = Array.from(text); }
  if (parts.length <= max) return null;
  return parts.slice(0, max).join('').replace(/\s+$/, '') + '…';
}
export function createExcerpt({ type = 'text', text = '', sender = null, dots = false, strings = getStrings() } = {}) {
  text = text == null ? '' : String(text);         // no text from C#: one broken value must not stop the whole list
  /* An agent at work: "Working: …", or the word alone. */
  if (type === 'working') {
    const word = strings.agentWorking || 'Working';
    if (text) sender = word; else text = word;
  }
  const el = document.createElement('span');
  el.className = 'c-excerpt';
  el.dataset.type = type;
  // A sign that is not in icons.js is left out without an empty place.
  /* The name comes first: "George: 📎 File". It has an element of its own, so that only the name is cut when there
   * is no room. */
  if (sender) {
    const s = document.createElement('span');
    s.className = 'c-excerpt__sender';
    const n = document.createElement('span');
    n.className = 'c-excerpt__sender-name';
    n.textContent = String(sender);
    /* The line of two rows shows the short name (data-short, in the stylesheet); the text keeps the whole one, for a
     * screen reader. */
    const short = capGraphemes(String(sender), SENDER_FLOW_MAX);
    if (short !== null) { s.dataset.short = short; s.title = String(sender); }
    s.append(n, document.createTextNode(':'));
    /* A real blank after "Name:", for the line of two rows; in the line of one row it takes no room. */
    el.append(s, document.createTextNode(' '));
  }
  const glyph = EXCERPT_GLYPHS[type];
  if (glyph && ICONS[glyph]) el.append(icon(glyph, { size: 16 }));
  /* Somebody types: the three moving dots in front, so the dots at the end of the text go. The words say it to a
   * screen reader. */
  const typingDots = type === 'typing' && dots;
  if (typingDots) {
    const d = document.createElement('span');
    d.className = 'c-excerpt__typing';
    d.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i++) {
      const dot = document.createElement('span');
      dot.className = 'c-typing__dot';
      d.append(dot);
    }
    el.append(d);
    text = text.replace(/\s*(…|\.\.\.)\s*$/, '');
  }
  const t = document.createElement('span');
  t.className = 'c-excerpt__text';
  /* The arrow is not read out, so a hidden word says that it is a reply. */
  if (type === 'reply') {
    const sr = document.createElement('span');
    sr.className = 'c-excerpt__sr';
    sr.textContent = (strings.repliedPrefix || 'Reply:') + ' ';
    t.append(sr);
  }
  if (type === 'draft') {
    const prefix = document.createElement('span');
    prefix.className = 'c-excerpt__draft';
    prefix.textContent = strings.draft || 'Draft: ';
    t.append(prefix);
    t.append(document.createTextNode(text));
  } else if (type === 'mention' && text.includes('@')) {
    // the first @name gets a colour
    const i = text.indexOf('@');
    const end = text.indexOf(' ', i);
    const stop = end === -1 ? text.length : end;
    t.append(document.createTextNode(text.slice(0, i)));
    const m = document.createElement('span');
    m.className = 'c-excerpt__mention';
    m.textContent = text.slice(i, stop);
    t.append(m, document.createTextNode(text.slice(stop)));
  } else {
    t.append(document.createTextNode(text));   // added and not replaced: the hidden word stays
  }
  el.append(t);
  return el;
}

/* ——— the row ——— */
export function createChatItem({
  name, address = '', avatar = null, online = false,
  timestamp, status = null, pinned = false,
  unread = 0, mention = false, muted = false,
  reaction = false,   // the heart
  excerpt = { type: 'text', text: '' },
  // 'group' | '1to1': a group has the glyph of a group.
  type = '',
  agent = false, agentOffline = false,   // the mark of an agent in place of the dot, and the word "Offline" while it is away
  selected = false, onClick, strings = getStrings(),
} = {}) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'c-chatlist-item';
  /* The address on the row: the list is built again at any time, and whoever held a row finds the new one by it. */
  if (address) el.dataset.address = String(address);
  if (unread > 0 || mention) el.dataset.unread = '';
  if (muted) el.dataset.muted = '';   // the time of a muted chat stays grey
  // for the colour of a pinned row
  if (pinned) el.dataset.pinned = '';
  // 'true' for a chosen row; 'page' is for the navigation
  if (selected) el.setAttribute('aria-current', 'true');

  // A name, else the address with its middle left out.
  const nick = realNick(name, address);
  const displayName = nick || (address ? truncateAddressMiddle(address) : (name || ''));

  el.append(createAvatar({ src: avatar, name: nick, address, size: 48, online, group: type === 'group', agent }));

  const content = document.createElement('span');
  content.className = 'c-chatlist-item__content';
  const nameEl = document.createElement('span');
  nameEl.className = 'c-chatlist-item__name';
  nameEl.textContent = displayName;
  const line = createExcerpt({ ...excerpt, strings });
  const typing = !!excerpt && (excerpt.type === 'typing' || excerpt.type === 'working');   // who types is not offline
  if (agent && agentOffline && !online && !typing) {
    const off = document.createElement('span');
    off.className = 'c-agent-offline';
    off.textContent = strings.agentOffline || 'Offline';
    line.classList.add('c-agent-line');
    line.prepend(off, document.createTextNode(' '));   // a blank between the two words, also for a screen reader
  }
  content.append(nameEl, line);
  el.append(content);

  const right = document.createElement('span');
  right.className = 'c-chatlist-item__right';
  const row1 = document.createElement('span');
  row1.className = 'c-chatlist-item__meta';
  const statusEl = createStatusIcon(status);
  if (statusEl) row1.append(statusEl);
  if (pinned) row1.append(icon('pin', { size: 16 }));
  if (timestamp) {                                   // 0 or no number: no time
    const time = document.createElement('span');
    time.className = 'c-chatlist-item__time';
    time.textContent = formatChatTimestamp(timestamp, strings);
    time.dataset.ts = timestamp;
    row1.append(time);
  }
  right.append(row1);
  const inds = createIndicators({ count: unread, mention, muted, reaction, strings });
  if (inds.length) {
    const row2 = document.createElement('span');
    row2.className = 'c-chatlist-item__indicators';
    row2.append(...inds);
    right.append(row2);
  }
  el.append(right);

  if (onClick) el.addEventListener('click', onClick);
  return el;
}

/** Writes all times of the rows anew, with the `strings` of the rows. */
export function refreshTimestamps(rootEl, strings = getStrings()) {
  for (const t of rootEl.querySelectorAll('.c-chatlist-item__time[data-ts], .c-contact-request__time[data-ts]')) {
    t.textContent = formatChatTimestamp(Number(t.dataset.ts), strings);
  }
}

/* The hover of a row that is replaced. A new element has no :hover until the mouse moves, so the row would flash at
 * each change. The list remembers which row the mouse is on (trackRowHover), and a new row with the same key starts
 * with `data-hover`, which the stylesheet paints like :hover. The mark goes when the mouse is somewhere else. The
 * focus goes over to the new row as well. For the chats, the contacts and the transactions. */
const rowHoverLists = new WeakMap();   // list → { sel, keyOf, key }

function rowHoverClear(listEl, keep) {
  for (const r of listEl.querySelectorAll('[data-hover]')) if (r !== keep) r.removeAttribute('data-hover');
}

/** Starts it for a list; `sel` = the row, `keyOf(row)` = its key. It can be called more than once. */
export function trackRowHover(listEl, sel, keyOf) {
  const had = rowHoverLists.get(listEl);
  if (had) { had.sel = sel; had.keyOf = keyOf; return had; }
  const st = { sel, keyOf, key: null };
  rowHoverLists.set(listEl, st);
  const rowOf = (t) => {
    const r = t && t.closest ? t.closest(st.sel) : null;
    return r && listEl.contains(r) ? r : null;
  };
  const onOver = (e) => {
    if (e.pointerType === 'touch') return;             // a tap is no hover
    const r = rowOf(e.target);
    st.key = r ? (st.keyOf(r) || null) : null;
    rowHoverClear(listEl, r);                          // the mouse is on another row: an old mark goes
  };
  listEl.addEventListener('pointerover', onOver);
  listEl.addEventListener('pointermove', onOver);
  listEl.addEventListener('pointerout', (e) => {
    if (e.pointerType === 'touch') return;
    const to = e.relatedTarget;
    if (to && listEl.contains(to)) return;             // from row to row: the next event tells
    st.key = null;
    rowHoverClear(listEl, null);
  });
  listEl.addEventListener('pointerleave', () => { st.key = null; rowHoverClear(listEl, null); });
  return st;
}

/** Forgets the hover: for an action that moves the row away from the mouse. */
export function clearRowHover(listEl) {
  const st = rowHoverLists.get(listEl);
  if (st) st.key = null;
  rowHoverClear(listEl, null);
}

/** Before rows are replaced: which ones have the hover and the focus. */
export function snapRowHover(listEl, oldRows) {
  const st = rowHoverLists.get(listEl);
  if (!st) return null;
  let hover = st.key;
  let focus = null;
  const ae = typeof document !== 'undefined' ? document.activeElement : null;
  for (const r of oldRows || listEl.querySelectorAll(st.sel)) {
    const row = r.matches && r.matches(st.sel) ? r : (r.querySelector ? r.querySelector(st.sel) : null);
    if (!row) continue;
    const k = st.keyOf(row);
    if (!k) continue;
    let on = false;
    try { on = row.matches(':hover'); } catch (e) { /* no :hover in this engine */ }
    if (!hover && (on || row.hasAttribute('data-hover'))) hover = k;
    /* a row with buttons around it has the focus when a part of it has it */
    if (ae && (ae === row || (row.tabIndex < 0 && row.contains(ae)))) focus = k;
  }
  return { hover, focus };
}

/** For a new row, BEFORE it goes into the page, so that its first picture has the hover. */
export function carryRowHover(listEl, node, snap) {
  const st = rowHoverLists.get(listEl);
  if (!st || !snap || !snap.hover || !node) return;
  const row = node.matches && node.matches(st.sel) ? node : (node.querySelector ? node.querySelector(st.sel) : null);
  if (!row || st.keyOf(row) !== snap.hover) return;
  row.setAttribute('data-hover', '');
  row.addEventListener('pointerleave', () => row.removeAttribute('data-hover'), { once: true });
}

/** After the replacement: the focus goes to the new row. */
export function restoreRowFocus(listEl, snap) {
  const st = rowHoverLists.get(listEl);
  if (!st || !snap || !snap.focus) return;
  /* A page without the focus never takes it: on a desktop the user types in the chat pane. */
  try { if (typeof document.hasFocus === 'function' && !document.hasFocus()) return; } catch (e) { return; }
  const ae = document.activeElement;
  if (ae && ae !== document.body && ae.isConnected) return;   // the focus went somewhere else
  for (const row of listEl.querySelectorAll(st.sel)) {
    if (st.keyOf(row) === snap.focus) {
      /* the row's own button, not one of the actions */
      const target = row.tabIndex >= 0 ? row : (row.querySelector('button:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])') || row);
      try { target.focus({ preventScroll: true }); } catch (e) { /* not in the page */ }
      return;
    }
  }
}
