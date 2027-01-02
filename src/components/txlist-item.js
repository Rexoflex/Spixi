/** A row of the transactions. createTxItem({ txid, direction: 'in' | 'out', status, name, timestamp, timeText,
 * amount, fiat, face, unit, timeOnly, onClick, strings }). Amount and fiat come as finished texts from C#;
 * `timeText` is a finished time and wins over `timestamp` (ms).
 * In the wallet: `face` = { src, name, address, group, unknown } shows the other person with a small arrow, `unit`
 * stands after the amount, and `timeOnly` leaves the day to the head of the list. Without `face` an arrow in a
 * circle stands there. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createBadge } from './badge.js';
import { createAvatar, markFace } from './avatar.js';
import { formatTxTimestamp, docLocale, timeOpts } from './timestamp.js';

const BADGES = {
  pending: { type: 'warning', glyph: 'clock-hour-10', label: 'Pending', key: 'txPending' },
  failed: { type: 'error', glyph: 'alert-square-rounded', label: 'Failed', key: 'txFailed' },
  // C# does not know the state yet; the same sign as in the details (wallet-shell.js).
  unknown: { type: 'info', glyph: 'hourglass-empty', label: 'Unknown', key: 'txUnknown' },
};

/* In a narrow column the state and the date do not fit into one line. Then the state shows only its sign
 * (data-compact); the word stays for a screen reader and as a title. One observer for all rows. The full width is
 * kept, so that it changes back without a flicker. */
let txMetaRO = null;
function txMetaFit(meta) {
  const label = meta.querySelector('.c-badge__label');
  const time = meta.querySelector('.c-txlist-item__time');
  if (!label) return;
  const avail = meta.clientWidth;
  if (!avail) return;                                      // not on screen
  if (meta.dataset.compact !== undefined) {
    if (avail >= (Number(meta.dataset.fullWidth) || Infinity)) {
      delete meta.dataset.compact;
      const bd = label.closest('.c-badge');
      if (bd) bd.removeAttribute('title');   // the word is there again: it must not be read twice
    }
    return;
  }
  const clipped = label.scrollWidth > label.clientWidth + 1 || (time && time.scrollWidth > time.clientWidth + 1);
  if (!clipped) return;
  const badge = label.closest('.c-badge');
  const gap = parseFloat(getComputedStyle(meta).columnGap) || 0;
  const need = badge.offsetWidth + (label.scrollWidth - label.clientWidth) + (time ? gap + time.scrollWidth : 0);
  meta.dataset.fullWidth = String(Math.ceil(need));
  meta.dataset.compact = '';
  badge.title = label.textContent;   // the word, for the mouse
}
/* The list is built again and again, so rows that are gone must leave the observer: at each round and with each new
 * row. */
/* Only a row that WAS in the page counts as gone: a new one is made before it goes in. */
/* A row that never went in is taken off after this time. */
const TX_META_GRACE_MS = 5000;
const txMetaWatched = new Map();   // row → the time when it was watched
const txMetaSeen = new WeakSet();
const txNow = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
function sweepTxMeta() {
  const now = txNow();
  for (const [m, at] of txMetaWatched) {
    if (!m.isConnected && (txMetaSeen.has(m) || now - at > TX_META_GRACE_MS)) { txMetaRO.unobserve(m); txMetaWatched.delete(m); }
  }
}
function watchTxMeta(meta) {
  if (!txMetaRO && typeof ResizeObserver !== 'function') return;
  if (!txMetaRO) txMetaRO = new ResizeObserver((entries) => {
    for (const e of entries) { if (e.target.isConnected) txMetaSeen.add(e.target); txMetaFit(e.target); }
    sweepTxMeta();
  });
  sweepTxMeta();
  txMetaWatched.set(meta, txNow());
  txMetaRO.observe(meta);
}

const realMinus = (s) => String(s == null ? '' : s).replace(/^-/, '\u2212');
/* the time alone; the day stands in the head of the group (txDayLabel in wallet-shell.js) */
function txTimeOnly(ts) {
  const d = new Date(ts);
  return isNaN(d) ? '' : d.toLocaleTimeString(docLocale(), timeOpts({ hour: 'numeric' }));
}

export function createTxItem({
  txid = '', direction = 'out', status = 'confirmed',
  name = '', timestamp, timeText, amount = '', fiat = '', onClick, strings = getStrings(),
  face = null, unit = '', timeOnly = false,
} = {}) {
  // waiting and failed look their own way, whatever the direction
  const type = status !== 'confirmed' ? status : (direction === 'in' ? 'received' : 'sent');

  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'c-txlist-item';
  el.dataset.type = type;
  if (txid) el.dataset.txid = txid;

  // The arrow has a label: the direction is told by nothing else.
  const dirIcon = (size) => icon(direction === 'in' ? 'arrow-down-left' : 'arrow-up-right', {
    size, label: direction === 'in' ? (strings.received || 'Received') : (strings.sent || 'Sent'),
  });
  if (face) {
    // who it is, with the direction as a small sign
    el.dataset.direction = direction;
    let who;
    if (face.unknown) {
      who = document.createElement('span');
      who.className = 'c-txlist-item__wallet';
      who.append(icon('wallet', { size: 24 }));
    } else {
      who = createAvatar({ src: face.src || null, name: face.name || '', address: face.address || '', size: 44, group: !!face.group });
    }
    const lead = markFace(who, dirIcon(12), direction === 'in' ? 'in' : '');   // the colour follows the direction, while it waits too
    lead.classList.add('c-txlist-item__face');
    el.append(lead);
  } else {
    const circle = document.createElement('span');
    circle.className = 'c-txlist-item__direction';
    circle.append(dirIcon(24));
    el.append(circle);
  }

  const content = document.createElement('span');
  content.className = 'c-txlist-item__content';
  const nameEl = document.createElement('span');
  nameEl.className = 'c-txlist-item__name';
  nameEl.textContent = name;
  content.append(nameEl);

  const row2 = document.createElement('span');
  row2.className = 'c-txlist-item__meta';
  const b = BADGES[status];
  if (b) {
    const word = strings[b.key] || b.label;
    const badge = createBadge({ label: word, type: b.type, weight: 'tonal', icon: b.glyph });
    row2.append(badge);
  }
  const timeStr = (timeText != null && timeText !== '')
    ? timeText
    : (timestamp != null ? (timeOnly ? txTimeOnly(timestamp) : formatTxTimestamp(timestamp)) : null);
  if (timeStr) {
    const time = document.createElement('span');
    time.className = 'c-txlist-item__time';
    time.textContent = timeStr;
    row2.append(time);
  }
  content.append(row2);
  el.append(content);
  if (b) watchTxMeta(row2);

  const right = document.createElement('span');
  right.className = 'c-txlist-item__amounts';
  const amountEl = document.createElement('span');
  amountEl.className = 'c-txlist-item__amount';
  // a real minus sign, and the unit after the amount
  amountEl.textContent = unit ? realMinus(amount) : amount;
  if (unit && amount) {
    const u = document.createElement('span');
    u.className = 'c-txlist-item__unit';
    u.textContent = ' ' + unit;
    amountEl.append(u);
  }
  const fiatEl = document.createElement('span');
  fiatEl.className = 'c-txlist-item__fiat';
  fiatEl.textContent = unit ? realMinus(fiat) : fiat;
  right.append(amountEl, fiatEl);
  el.append(right);

  if (onClick) el.addEventListener('click', onClick);
  return el;
}
