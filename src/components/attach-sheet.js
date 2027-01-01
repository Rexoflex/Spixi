/** What the plus button of the message field opens: tiles for a photo, the camera, a file, a mini app, Pay and
 * Request. On a desktop a sheet (openAttachSheet), on a phone a tray under the message field (openAttachTray); the
 * same tiles in both. onAction(id) — 'photo' | 'camera' | 'file' | 'app' | 'pay' | 'request'.
 * attachTilesFor(flags) says which tiles there are. One rule for three places: what is drawn, whether the plus
 * button shows at all (hasAttachTiles), and whether a tap still counts, because the kind of the room can come from
 * C# while the sheet is open. So it must stay without side effects.
 * A flag that is missing takes its default, and for three of them that is YES. A page that does not know its room
 * yet must send a plain false for each. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createSheet, openSheet, closeSheet } from './sheet.js';
import { isFieldLarge } from './agent-field.js';
import { composerMotion, emitComposerShift, slideBand, stopBand, bandY, canSlide } from './composer.js';   // one motion with the message field

const ATTACH_ACTIONS = [
  /* The order: the most used first, the two with money last. */
  /* Photos opens the picker of the system; the camera shows only where C# has one. */
  { id: 'photo', glyph: 'photo', label: 'Photos', key: 'photos', flag: 'media' },
  { id: 'camera', glyph: 'camera', label: 'Camera', key: 'camera', flag: 'camera' },
  { id: 'file', glyph: 'file-isr', label: 'Send file', key: 'sendFile', flag: 'files' },
  { id: 'app', glyph: 'rocket', label: 'App invite', key: 'appInvite', flag: 'apps' },
  { id: 'pay', glyph: 'arrow-up-right', label: 'Send payment', key: 'sendPayment', flag: 'payments' },
  { id: 'request', glyph: 'arrow-down-left', label: 'Request payment', key: 'requestPayment', flag: 'payments' },
];

/* Which tiles are left. The defaults are the ones of openAttachSheet below. */
export function attachTilesFor(flags) {
  const f = flags || {};
  const enabled = {
    media: f.media === undefined ? false : !!f.media,
    apps: f.apps === undefined ? true : !!f.apps,
    payments: f.payments === undefined ? true : !!f.payments,
    files: f.files === undefined ? true : !!f.files,
    /* The camera needs its own flag and `media`; without either it is not there. */
    camera: f.camera === undefined ? false : (!!f.camera && (f.media === undefined ? false : !!f.media)),
  };
  return ATTACH_ACTIONS.filter((a) => !a.flag || enabled[a.flag]);
}

/* True when at least one tile is left: show the plus button. */
export function hasAttachTiles(flags) { return attachTilesFor(flags).length > 0; }

/* `files: false` where C# refuses a file: in a bot room and in a blind group. */
export function openAttachSheet({ host, media = false, camera = false, apps = true, payments = true, files = true, onAction, strings = getStrings() } = {}) {
  const tiles = attachTilesFor({ media, camera, apps, payments, files });
  /* No tile, no sheet: null. */
  if (!tiles.length) return null;

  const grid = buildAttachGrid(tiles, strings, (id) => {
    closeSheet(sheet);
    if (onAction) onAction(id);
  });

  /* No title: nothing names all tiles. The sheet still needs a name for a screen reader (attachTitle). */
  const sheet = createSheet({
    content: grid, host,
    strings: { ...strings, sheet: strings.attachTitle || 'Add to chat' },
    blurDismiss: true,   // a click in another pane of the desktop closes it
  });
  openSheet(sheet);
  return sheet;
}

/* The tiles, one builder for the sheet and the tray. */
function buildAttachGrid(tiles, strings, onPick) {
  const grid = document.createElement('div');
  grid.className = 'c-attach';
  for (const a of tiles) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'c-attach__tile';
    tile.dataset.action = a.id;
    const med = document.createElement('span');
    med.className = 'c-attach__medallion';
    med.setAttribute('aria-hidden', 'true');
    med.append(icon(a.glyph, { size: 22 }));
    const label = document.createElement('span');
    label.className = 'c-attach__label';
    /* written out here so that extract-strings finds the keys */
    label.textContent = a.id === 'photo' ? (strings.photos || 'Photos')
      : a.id === 'camera' ? (strings.camera || 'Camera')
      : (strings[a.key] || a.label);
    tile.append(med, label);
    tile.addEventListener('click', () => onPick(a.id));
    grid.append(tile);
  }
  return grid;
}

/* ═══ The tray: the tiles in the place of the keyboard, under the message field ═══ It is no overlay: no dark layer,
 * it holds no focus, and the message field stays in use. So the page must close it on Back, Esc and the back swipe
 * itself (isAttachTrayOpen). Opening it takes the focus from the field, so the keyboard goes; a tap into the field
 * closes the tray.
 * openAttachTray({ composerEl, …flags, onAction, strings }) → tray | null when there is no tile;
 * revealAttachTray(tray) opens one that was made with `hold`; closeAttachTray(tray); isAttachTrayOpen(composerEl). */
const TRAY_EXIT_MS = 300;   // longer than the slide; with reduced motion the slide is 0
const trayState = new WeakMap();   // tray → { composerEl, closing, … }

/* `instant`: the keyboard is up and goes. The tray takes its place at full height, without a motion of its own. */
/* `hold`: the tray is made closed, and the page opens it with revealAttachTray() in the frame in which the keyboard
 * is really gone. Android takes the keyboard away 100 to 300 ms after the field lost the focus; until then the
 * message field would stand above both. */
export function openAttachTray({ composerEl, media = false, camera = false, apps = true, payments = true, files = true, onAction, strings = getStrings(), instant = false, hold = false } = {}) {
  if (!composerEl || !composerEl.parentNode) return null;
  const tiles = attachTilesFor({ media, camera, apps, payments, files });
  if (!tiles.length) return null;
  const slot = composerEl.parentElement;
  const vis = slot.offsetHeight - bandY(composerEl);   // where the bar stands on screen now, in the middle of a slide too
  let inset = composerEl.hasAttribute('data-tray-open') ? null : composerEl.offsetHeight;   // the height of the bar before it gives up the space at the foot
  const existing = composerEl.nextElementSibling;
  if (existing && existing.classList.contains('c-attach-tray')) {
    /* A tray that is closing does not count as open: it goes now, and a new one is built, so that one tap is enough. */
    const st = trayState.get(existing);
    if (!st || !st.closing) return existing;   // open already
    if (inset == null) inset = -(st.inset || 0);   // the closing tray holds that space: take its number
    abortTrayClose(existing);
  }

  const tray = document.createElement('div');
  tray.className = 'c-attach-tray';
  tray.setAttribute('role', 'group');
  tray.setAttribute('aria-label', strings.attachTitle || 'Add to chat');
  tray.append(buildAttachGrid(tiles, strings, (id) => {
    closeAttachTray(tray);
    if (onAction) onAction(id);
  }));
  trayState.set(tray, { composerEl, closing: false });

  const btn = composerEl.querySelector('.c-composer__attach');
  if (btn) btn.setAttribute('aria-expanded', 'true');
  const input = composerEl.querySelector('.c-composer__input');
  if (input && document.activeElement === input) input.blur();   // the tray takes the place of the keyboard

  composerEl.after(tray);
  publishTrayContentHeight(tray);
  watchTrayContent(tray);
  if (hold) {
    tray.dataset.instant = '';   // no slide when it is revealed
    return tray;                 // closed until revealAttachTray(tray)
  }
  /* Both marks in the same frame: with a gap the bar would first drop by the space at the foot. */
  markComposerTrayOpen(composerEl);
  tray.dataset.open = '';
  trayState.get(tray).inset = inset < 0 ? -inset : Math.max(0, (inset || 0) - composerEl.offsetHeight);
  if (instant) {
    tray.dataset.instant = '';
    emitComposerShift(composerEl, 'set');
    return tray;
  }
  /* The full height from the first frame, and the motion as a transform only: a height that grows would lay out the
   * whole chat in each frame. */
  const { ms, easing } = composerMotion('open');
  const from = Math.max(0, slot.offsetHeight - vis);
  const T = tray.offsetHeight;
  const ran = ms > 0 && canSlide(tray) && T > 0;
  if (ran) {
    slideBand(trayBand(slot, tray), from, 0, ms, easing);
    slideBand([tray], T, 0, ms, easing);
  }
  emitComposerShift(composerEl, 'open', { ms: ran ? ms : 0, easing, dy: from });
  return tray;
}
function trayBand(slot, tray) {
  const out = [];
  if (slot) for (const c of slot.children) { if (c === tray) break; out.push(c); }
  return out;
}

/* Who keeps the space for the system bar at the foot. Without a tray the message field does (--safe-bottom), with
 * one the tray, which is the lowest then. The field gives it up ONLY in the frame in which the tray has its height,
 * and takes it back at the end of the close; in any other order the field would jump. */
function markComposerTrayOpen(composerEl) {
  if (composerEl) composerEl.setAttribute('data-tray-open', '');
}

/* The tray is never lower than its tiles: the larger of the keyboard's place and this number (--tray-content-h),
 * measured here and again when the tiles change their size. On a low keyboard the change is then a small jump, but
 * no tile is cut off. */
function publishTrayContentHeight(tray) {
  try {
    const grid = tray.querySelector('.c-attach');
    if (!grid) return;
    const content = Math.ceil(grid.getBoundingClientRect().height || grid.scrollHeight || 0);
    if (!(content > 0)) return;
    const border = parseFloat(getComputedStyle(tray).borderTopWidth) || 0;
    tray.style.setProperty('--tray-content-h', Math.ceil(content + border) + 'px');
  } catch (_) { /* no layout or no tray in the page: the number of the stylesheet counts */ }
}
/* A turn of the phone or another width changes the rows of tiles: measure again. closeAttachTray ends it. */
function watchTrayContent(tray) {
  const st = trayState.get(tray);
  const grid = tray.querySelector('.c-attach');
  if (!st || !grid) return;
  const republish = () => publishTrayContentHeight(tray);
  try {
    if (typeof ResizeObserver === 'function') { st.ro = new ResizeObserver(republish); st.ro.observe(grid); }
  } catch (_) { st.ro = null; }
  st.onResize = republish;
  window.addEventListener('resize', republish);
}
function unwatchTrayContent(tray) {
  const st = trayState.get(tray);
  if (!st) return;
  try { if (st.ro) st.ro.disconnect(); } catch (_) {}
  if (st.onResize) window.removeEventListener('resize', st.onResize);
  st.ro = null; st.onResize = null;
}

/* Opens a tray that was made with `hold`, in one frame. One that was closed meanwhile stays closed. */
export function revealAttachTray(tray) {
  const st = tray && trayState.get(tray);
  if (!st || st.closing || !tray.isConnected) return false;
  const h0 = st.composerEl.offsetHeight;
  markComposerTrayOpen(st.composerEl);   // the space at the foot goes over in this frame
  tray.dataset.open = '';
  st.inset = Math.max(0, h0 - st.composerEl.offsetHeight);   // what the bar gave up; the close needs it
  emitComposerShift(st.composerEl, 'set');   // the chat makes room in the same frame
  return true;
}

/* `instant` takes the tray away without a slide, for the moment when the keyboard has come up in its place. */
/* Else the layout stays as it is while the bar and the tray slide down as a transform; the tray, its mark and the
 * room in the chat go in the frame in which the slide ends. */
export function closeAttachTray(tray, { instant = false } = {}) {
  const st = tray && trayState.get(tray);
  if (!st || st.closing) return false;
  st.closing = true;
  unwatchTrayContent(tray);
  const composerEl = st.composerEl;
  const btn = composerEl.querySelector('.c-composer__attach');
  if (btn) btn.setAttribute('aria-expanded', 'false');
  const slot = composerEl.parentElement;
  const band = trayBand(slot, tray);
  let done = false;
  const end = () => {
    if (done) return;
    done = true;
    clearTimeout(st.timer);
    if (trayState.get(tray) !== st) return;   // opened again meanwhile: the bar belongs to the new tray
    stopBand(band);
    stopBand([tray]);
    tray.remove();
    trayState.delete(tray);
    st.composerEl.removeAttribute('data-tray-open');
    emitComposerShift(composerEl, 'end');
  };
  st.end = end;
  const { ms, easing } = composerMotion('close');
  const opened = tray.dataset.open !== undefined && tray.isConnected && !!slot;
  if (instant || !opened || !(ms > 0) || !canSlide(tray)) { end(); return true; }
  const T = tray.offsetHeight;
  const dy = isFieldLarge(composerEl) ? 0 : Math.max(0, T - (st.inset || 0));   // how far the bar goes down: the tray, less the space that the bar takes back; nothing for a large field, which takes all of it
  if (!(dy > 0)) { end(); return true; }
  emitComposerShift(composerEl, 'close', { dy, ms, easing });
  slideBand(band, bandY(composerEl), dy, ms, easing, true);   // from where it is on screen now
  const [a] = slideBand([tray], bandY(tray), T, ms, easing, true);
  if (a) a.onfinish = end;
  st.timer = setTimeout(end, Math.max(TRAY_EXIT_MS, ms + 120));   // a clock that stands still must end it too
  return true;
}
/* Opened again during the close: the old tray goes now, without its end. */
function abortTrayClose(tray) {
  const st = trayState.get(tray);
  if (st) clearTimeout(st.timer);
  stopBand(trayBand(tray.parentElement, tray));
  stopBand([tray]);
  tray.remove();
  trayState.delete(tray);
}

export function isAttachTrayOpen(composerEl) {
  const n = composerEl && composerEl.nextElementSibling;
  return !!(n && n.classList.contains('c-attach-tray') && trayState.has(n) && !trayState.get(n).closing);
}
