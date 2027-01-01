/**
 * bubble-parts: the row, the time, the tick, the round button and its ring. One of each, for the file, the photo, the GIF, the voice
 * message, the call and the mini app (the face with the small circle is markFace, avatar.js: the transaction list has it too).
 *
 * createBubbleRow(direction, gutter) → the row of one message; gutter = a received row of a group keeps the place of the face free, so that the columns align
 * createClock(timestamp, cls) → the time of a message as <time>, or null for no date or a broken one
 * createTick(status, strings) → the delivery state of my message (createStatusIcon) at 14 px, with its name for a screen reader; null for an unknown state
 * createRound({ glyph, tone, label, onClick })
 *   onClick → a <button> with a name (and a 44 px target); without it a <span>: the bubble around it is the button
 *   tone    → 'fill' (an action) · 'tonal' (runs, or a second action) · 'error' · 'paper' (on the strong sent bubble) · 'scrim' (on a picture)
 * createCodeCopy(textOf, onFail) → [button, status]: "Copy" on the head of a code block, in every chat. It copies the code alone.
 * paintRing(host, mode, pct) → '' no ring · 'pct' the share that is done · 'turn' it runs, no share known · 'still' a full ring that stands (the send is overdue: nothing claims progress)
 */
import { icon } from './icons.js';
import { getStrings } from './strings-runtime.js';
import { copyText } from './clipboard.js';
import { createStatusIcon } from './chatlist-item.js';
import { docLocale, timeOpts } from './timestamp.js';

export function createBubbleRow(direction, gutter = false) {
  const row = document.createElement('div');
  row.className = 'c-bubble-row';
  row.dataset.direction = direction;
  row.dataset.position = 'single';
  if (gutter && direction === 'received') {
    const g = document.createElement('span');
    g.className = 'c-bubble-row__gutter';
    row.append(g);
  }
  return row;
}

export function createClock(timestamp, cls = '') {
  const d = new Date(timestamp);
  if (timestamp == null || isNaN(d)) return null;
  const t = document.createElement('time');
  if (cls) t.className = cls;
  t.setAttribute('datetime', d.toISOString());
  t.textContent = d.toLocaleTimeString(docLocale(), timeOpts());   // the 12/24-hour setting of the device
  return t;
}

export function createTick(status, strings) {
  const t = createStatusIcon(status);
  if (!t) return null;
  t.setAttribute('width', 14);
  t.setAttribute('height', 14);
  t.removeAttribute('aria-hidden');
  t.setAttribute('role', 'img');
  t.setAttribute('aria-label', strings['status-' + status] || status);
  return t;
}

export function createCodeCopy(textOf, onFail = null) {
  const strings = getStrings() || {}, copy = document.createElement('button'), word = document.createElement('span'), said = document.createElement('span');
  let timer = 0;
  const show = (done) => {
    copy.replaceChildren(icon(done ? 'check' : 'copy', { size: 20 }), word);
    word.textContent = done ? strings.copied || 'Copied' : strings.copy || 'Copy';
    said.textContent = done ? word.textContent : '';
  };
  copy.type = 'button';
  copy.className = 'c-code-copy';
  copy.setAttribute('aria-live', 'off');   // "Copied" is said once, by the status
  said.className = 'c-code-copy__said';
  said.setAttribute('role', 'status');
  copy.addEventListener('click', () => copyText(textOf()).then((ok) => {
    clearTimeout(timer);
    show(ok);
    if (ok) timer = setTimeout(() => show(false), 2000);
    else if (textOf() && onFail) onFail();
  }));
  show(false);
  return [copy, said];
}

export function createRound({ glyph = '', tone = 'fill', label = '', onClick = null } = {}) {
  const el = document.createElement(onClick ? 'button' : 'span');
  el.className = 'c-round';
  el.dataset.tone = tone;
  if (onClick) {
    el.type = 'button';
    if (label) { el.setAttribute('aria-label', label); el.title = label; }
    el.addEventListener('click', onClick);
  }
  if (glyph) el.append(icon(glyph, { size: 20 }));
  return el;
}

/** The call to action of everything that waits for a tap (a file, a voice message, a GIF): a mouse clicks, a finger taps (#1147 (3)). */
export function loadCta(strings) {
  return document.documentElement.hasAttribute('data-desktop') ? (strings.clickToLoad || 'Click to load') : (strings.tapToLoad || 'Tap to load');
}

/* SVG circles, no conic-gradient and no mask (the WebView baseline); pathLength 100 makes the dash a plain percentage */
const SVG_NS = 'http://www.w3.org/2000/svg';
export function paintRing(host, mode, pct = 0) {
  let ring = host.querySelector(':scope > .c-ring');
  if (!mode) { if (ring) ring.remove(); return; }
  if (!ring) {
    ring = document.createElementNS(SVG_NS, 'svg');
    ring.setAttribute('class', 'c-ring');
    ring.setAttribute('viewBox', '0 0 40 40');
    ring.setAttribute('aria-hidden', 'true');
    ring.setAttribute('focusable', 'false');
    for (const cls of ['c-ring__track', 'c-ring__arc']) {
      const c = document.createElementNS(SVG_NS, 'circle');
      for (const [k, v] of [['class', cls], ['cx', 20], ['cy', 20], ['r', 17], ['pathLength', 100]]) c.setAttribute(k, v);
      ring.append(c);
    }
    host.append(ring);
  }
  ring.dataset.mode = mode;
  const p = mode === 'pct' ? Math.max(0, Math.min(100, Math.round(Number(pct) || 0))) : mode === 'turn' ? 25 : 100;
  ring.lastChild.setAttribute('stroke-dasharray', p + ' 100');
}
