/** A picture or a GIF in a chat. No server stands in between: to load a picture from the web tells that server the IP
 * address of the reader. So the tile waits for a tap, unless `autoload` is given, and shows the blurred `preview`
 * that came with the message.
 * createMediaBubble(opts) → row; setMediaSrc(row, src, sizeHint) when the picture comes later. States (data-state):
 * idle (tap to load) → loading → loaded, or failed (a tap tries again). A tap on a loaded one calls onOpen.
 * `ariaFor(state, el)` gives the words for a screen reader when the tile is a file. `sizeHint` { w, h } is the size
 * of a picture that is not loaded yet, so the tile does not change its form. With `onSrcError` a picture that cannot
 * be drawn is dropped and the caller told. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { safeImageSrc } from './avatar.js';
import { createBubbleRow, createClock, createRound, loadCta, paintRing } from './bubble-parts.js';
import { docLocale, timeOpts } from './timestamp.js';
import { p1Log } from './p1.js';   // temporary, goes out with the other [P1] log lines

const mediaCtl = new WeakMap(); // tile → { setSrc }: setMediaSrc must go through the states of the tile
/* The pictures that this page has shown already, by length and end, not the whole text. A tile that is built again
 * with one of them shows it at once, without a fade. Only for tiles that ask (instantIfShown). */
const shownSrcs = new Set();
const SHOWN_KEEP = 256;
const shownKey = (s) => { s = String(s || ''); return s.length + ':' + s.slice(-64); };
function noteShown(s) {
  const k = shownKey(s);
  shownSrcs.delete(k); shownSrcs.add(k);
  while (shownSrcs.size > SHOWN_KEEP) shownSrcs.delete(shownSrcs.values().next().value);
}

/* How a picture appears. A transition runs only from a style that the element had before. So: load, then decode,
 * then in the next frame the style of now (opacity 0) is read, and only then the tile becomes 'loaded' and fades in.
 * This holds also when the picture was there before the row, as on the spare chat page of Android.
 * One frame for all tiles: first read all, then write all. A picture counts as shown only when its fade has ended on
 * a tile that is still in the page. */
const rafOf = () => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f) => setTimeout(f, 16));
const revealQ = new Map();   // tile → what to do in the next frame
let revealArmed = false;
function queueReveal(el, run) {
  revealQ.set(el, run);
  if (revealArmed) return;
  revealArmed = true;
  rafOf()(() => {
    revealArmed = false;
    const due = Array.from(revealQ.entries());
    revealQ.clear();
    for (const [el] of due) {   // read: the style before the change
      const im = el.querySelector('.c-mbubble__img');
      if (im && el.isConnected) { try { void getComputedStyle(im).opacity; } catch (_) {} }
    }
    for (const [, run] of due) { try { run(); } catch (_) {} }   // write
  });
}

/* A picture that C# serves itself: https on Android and Windows, spixi-media: on iOS and Mac, with a token that C#
 * gave to this page. Only under the cap `mediaOrigin` (mediaUrlOk in chat.html). */
export const MEDIA_URL_RE = /^(?:https:\/\/spixi-media\.invalid\/m\/|spixi-media:\/\/m\/)[0-9a-f]{32}$/;
export function isMediaUrl(v) { return typeof v === 'string' && MEDIA_URL_RE.test(v); }   // the whole text must match

/* Pictures that are decoded already (cap `mediaKeep`). C# lets the browser keep nothing of them, so a tile that is
 * built again would ask anew and be empty for a moment. Instead it takes over the <img> itself. One address belongs
 * to one message, so an <img> has one tile; imgOwner says which one hears its events. */
const mediaKeepers = new Map();   // address → its decoded <img>
export const MEDIA_KEEP_MAX = 64;
let mediaKeepOn = false;
/** Switches it on or off, and drops what was kept. */
export function setMediaKeep(on) { mediaKeepOn = !!on; mediaKeepers.clear(); }
export function mediaKeepSize() { return mediaKeepers.size; }
function keepMediaImg(src, im) {
  if (!mediaKeepOn || !isMediaUrl(src)) return;
  mediaKeepers.delete(src);
  mediaKeepers.set(src, im);
  while (mediaKeepers.size > MEDIA_KEEP_MAX) mediaKeepers.delete(mediaKeepers.keys().next().value);
}
function takeKeptImg(src) {
  if (!mediaKeepOn || !isMediaUrl(src)) return null;
  const im = mediaKeepers.get(src);
  /* only one that was really shown; any other fades in on its new tile */
  return im && im.complete && im.naturalWidth > 0 && im.getAttribute('src') === src && shownSrcs.has(shownKey(src)) ? im : null;
}
const imgOwner = new WeakMap();   // <img> → { load, error } of the tile that has it now
function bindTileImg(im, load, error) {
  const bound = imgOwner.has(im);
  imgOwner.set(im, { load, error });
  if (bound) return;
  im.addEventListener('load', (e) => imgOwner.get(im).load(e));
  im.addEventListener('error', (e) => imgOwner.get(im).error(e));
}

function mediaAria(state, kind, alt, site, strings) {
  const what = alt || (kind === 'gif' ? 'GIF' : (strings.image || 'Image'));
  if (state === 'idle') return [loadCta(strings), what, site].filter(Boolean).join(', ');
  if (state === 'loading') return (strings.loading || 'Loading') + ', ' + what;
  if (state === 'failed') return (strings.retry || 'Retry') + ', ' + what;
  return (strings.open || 'Open') + ', ' + what;
}

export function createMediaBubble({
  direction = 'received',
  kind = 'image',
  src = '',
  preview = null,          // a data: image that came with the message
  width = 0,
  height = 0,
  alt = '',
  autoload = false,
  site = '',               // the site of a remote picture, never its whole address: shown while it waits
  note = '',               // a word under the round button, such as the size of a file
  timestamp = null,
  gutter = false,          // a group: leave the column for the photo free
  onOpen,
  onLoad,                  // the picture is there and the tile has its size:
                           // the page can scroll to the end again
  strings = getStrings(),
  ariaFor = null,          // (state, el) → the words for a screen reader
  sizeHint = null,         // { w, h } of a picture that is not loaded yet
  onSrcError = null,       // a picture that cannot be drawn is dropped, and this is called
  instantIfShown = false,  // a picture that this page has shown before appears at once
  lite = false,            // builds no glyph and no ring over the picture
} = {}) {
  const row = createBubbleRow(direction, gutter);

  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'c-mbubble';
  el.dataset.kind = kind;

  /* The tile gets the size of the PICTURE: never wider than it is, and not wider than its height allows (the limit
   * in the stylesheet), else there would be empty stripes at its sides. Not smaller than 96 px, so that it can be
   * tapped. min(100%, …): the percent needs a parent with a width of its own. */
  const fitTile = (w, h) => {
    if (!(w > 0 && h > 0)) return;
    const ar = Math.max(w / h, 0.75);          // a very tall picture is not shown taller than 3 : 4
    el.style.aspectRatio = String(ar);
    const maxH = Math.min(320, Math.round((window.innerHeight || 640) * 0.45));
    const wPx = Math.round(Math.min(Math.max(w, 96 * ar), maxH * ar));
    el.style.width = 'min(100%, ' + wPx + 'px)';
  };
  if (width > 0 && height > 0) fitTile(width, height); // the size that came with the message
  else if (sizeHint) fitTile(sizeHint.w, sizeHint.h);  // the size from the header of the file

  /* The preview is the one picture here that shows without a tap. So only a data:image/ is taken: a remote one would
   * tell its server the IP address as soon as the message is read. */
  const previewSrc = safeImageSrc(preview, { allowRemote: false });
  if (previewSrc) {
    const pv = document.createElement('img');
    pv.className = 'c-mbubble__preview';
    pv.src = previewSrc;
    pv.alt = '';
    pv.setAttribute('aria-hidden', 'true');
    el.append(pv);
  }

  // The <img> is there from the start, hidden until it is loaded, so that its listeners are always the right ones.
  const adopted = instantIfShown && autoload ? takeKeptImg(src) : null;   // this picture is decoded already
  const img = adopted || document.createElement('img');
  img.className = 'c-mbubble__img';
  img.alt = ''; // the button has the words
  el.append(img);

  const overlay = document.createElement('span');
  overlay.className = 'c-mbubble__overlay';
  overlay.setAttribute('aria-hidden', 'true');
  el.append(overlay);

  if (kind === 'gif') {
    const badge = document.createElement('span');
    badge.className = 'c-mbubble__badge';
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = 'GIF';
    el.append(badge);
  }

  let siteEl = null;
  if (site) {
    siteEl = document.createElement('span');
    siteEl.className = 'c-mbubble__site';
    siteEl.setAttribute('aria-hidden', 'true');   // the name of the button says it too
    siteEl.textContent = loadCta(strings) + ' · ' + site;
    el.append(siteEl);
  }

  const setState = (s) => {
    el.dataset.state = s;
    if (siteEl) siteEl.hidden = s !== 'idle';
    el.setAttribute('aria-label', typeof ariaFor === 'function' ? ariaFor(s, el) : mediaAria(s, kind, alt, site, strings));
    overlay.textContent = '';
    /* With `lite` the stylesheet hides what stands over the picture, so it is not built. The state and the words for
     * a screen reader stay. */
    if (lite) return;
    if (s === 'loaded') return;
    const round = createRound({ tone: 'scrim', glyph: s === 'loading' ? '' : s === 'failed' ? 'rotate-clockwise-2' : kind === 'gif' ? 'player-play' : 'download' });
    if (s === 'loading') {
      const sp = document.createElement('span');
      sp.className = 'c-mbubble__spinner';
      round.append(sp);
    }
    overlay.append(round);
    if (s === 'idle' && note) {
      const n = document.createElement('span');
      n.className = 'c-mbubble__note';
      n.textContent = note;
      overlay.append(n);
    }
  };

  let currentSrc = src; // setMediaSrc can change it
  let revealGen = 0;     // a newer picture ends a reveal that still waits
  const pBorn = instantIfShown ? performance.now() : 0;   // for the log lines below; temporary
  const load = () => {
    if (!currentSrc) return;
    setState('loading');
    /* loads when it comes near the screen, and decodes beside the main thread */
    if (isMediaUrl(currentSrc)) { img.setAttribute('loading', 'lazy'); img.setAttribute('decoding', 'async'); }
    else if (img.hasAttribute('loading')) { img.removeAttribute('loading'); img.removeAttribute('decoding'); }
    img.src = currentSrc;
  };
  const onImgLoad = () => {
    // Without a size from the message the tile takes the one of the picture, now that it is known, so nothing is cut
    // off. A very tall one is held at 3 : 4: some WebViews forget the largest height of the stylesheet for a free form,
    // and the tile would reach under the message field.
    if (!(width > 0 && height > 0)) {
      fitTile(img.naturalWidth, img.naturalHeight);
    }
    keepMediaImg(currentSrc, img);
    // The tile has grown: the page can scroll to the end.
    const landed = () => { if (onLoad) { try { onLoad(); } catch (_) {} } };
    /* shown at once, without a fade: nothing more to do */
    if (el.dataset.state === 'loaded') { landed(); return; }
    /* decode, then the change in the next frame */
    const mine = ++revealGen;
    const shown = currentSrc;
    /* Log lines about the fade, only in a build with [P1]; they go out with the others. */
    let pOn = false;
    try { pOn = instantIfShown && document.documentElement.hasAttribute('data-p1'); } catch (_) {}   // in a release build nothing is measured
    const pT0 = pOn ? performance.now() : 0;
    let pT1 = 0;
    const decoded = typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve();
    decoded.then(() => { pT1 = pT0 ? performance.now() : 0; }).then(() => queueReveal(el, () => {
      if (mine !== revealGen || shown !== currentSrc || el.dataset.state !== 'loading') { if (pT0) p1Log('fade drop'); return; }   // there is a newer picture, or none
      setState('loaded');
      if (pT0) {
        const pT2 = performance.now();
        let vis = 1;
        try { vis = document.visibilityState === 'hidden' ? 0 : 1; } catch (_) {}
        p1Log('fade flip dec=' + Math.round(pT1 - pT0) + ' wait=' + Math.round(pT2 - pT1) + ' age=' + Math.round(pT2 - pBorn) + ' vis=' + vis);
        const pEnd = (how) => (e) => { if (e.target !== img || e.propertyName !== 'opacity') return; img.removeEventListener('transitionend', pE); img.removeEventListener('transitioncancel', pC); p1Log('fade ' + how + ' ms=' + Math.round(performance.now() - pT2)); };
        const pE = pEnd('end');
        const pC = pEnd('cancel');
        img.addEventListener('transitionend', pE);
        img.addEventListener('transitioncancel', pC);
      }
      landed();
      /* Counts as shown at the END of the fade, or in the next frame when there is none. A tile that was built again
       * in between counts for nothing. */
      if (instantIfShown && shown) {
        const rec = () => { if (el.isConnected && el.dataset.state === 'loaded' && shown === currentSrc) noteShown(shown); };
        const off = () => { img.removeEventListener('transitionend', end); img.removeEventListener('transitioncancel', cancel); };
        const end = (e) => { if (e.target === img && e.propertyName === 'opacity') { off(); rec(); } };
        const cancel = (e) => { if (e.target === img && e.propertyName === 'opacity') off(); };
        img.addEventListener('transitionend', end);
        img.addEventListener('transitioncancel', cancel);
        rafOf()(() => {   // the new style is painted: is there a fade at all?
          let dur = 0;
          try { dur = Math.max(0, ...String(getComputedStyle(img).transitionDuration || '').split(',').map((v) => parseFloat(v) * (/ms\s*$/.test(v) ? 0.001 : 1)).filter((v) => v > 0)); } catch (_) {}
          if (!(dur > 0)) { off(); rec(); }
        });
      }
    }));
  };
  const onImgError = () => {
    revealGen++;                     // a reveal that waits is off
    if (typeof onSrcError !== 'function') { setState('failed'); return; }
    currentSrc = '';                 // without a picture a tap is for the caller
    img.removeAttribute('src');
    setState('idle');
    try { onSrcError(); } catch (_) {}
  };
  bindTileImg(img, onImgLoad, onImgError);
  mediaCtl.set(el, { setSrc: (s, hint) => {
    if (!(width > 0 && height > 0) && hint) fitTile(hint.w, hint.h);
    if (!shownSrcs.has(shownKey(s))) delete el.dataset.seen;            // a new picture fades in
    currentSrc = s; load();
  } });

  el.addEventListener('click', () => {
    const s = el.dataset.state;
    if (s === 'idle' || s === 'failed') load();
    else if (s === 'loaded' && onOpen) onOpen();
  });

  const time = createClock(timestamp, 'c-mbubble__time');
  if (time) el.append(time);

  setState('idle');
  if (adopted) {   // decoded: there at once, no request, no fade
    el.dataset.seen = '';
    setState('loaded');
    keepMediaImg(src, img);
  } else if (autoload && src) {
    load();
    /* Shown on this page before, so it is decoded: there at once (data-seen takes the transition away). Its own load
     * event still comes, and an error still drops it. */
    if (instantIfShown && shownSrcs.has(shownKey(src))) { el.dataset.seen = ''; setState('loaded'); p1Log('fade seen'); }
  }

  // The reactions hang over the edge of the tile, which would cut them off: so they belong to this element around it.
  const anchor = document.createElement('span');
  anchor.className = 'c-mbubble-anchor';
  anchor.append(el);
  row.append(anchor);
  return row;
}

/** The picture came later (a file is there): it goes through the states of the tile, so the words, the ring and a new
 * try stay right. */
export function setMediaSrc(row, src, sizeHint = null) {
  const el = row.querySelector('.c-mbubble');
  if (!el || !src) return;
  const ctl = mediaCtl.get(el);
  if (ctl) ctl.setSrc(src, sizeHint);
}

/* Puts the name and the photo of a sender on a picture or a file in a group. The page builds both with
 * createMessageBubble, like for a text, so that they cannot differ; here they only get their place: the photo in the
 * column, the name above the tile, for a file in a column around its card, because a button cannot hold a button.
 * setTileHead(row, { position, label, avatar }); received rows only. */
export function setTileHead(row, { position = 'single', label = null, avatar = null } = {}) {
  if (!row || row.dataset.direction !== 'received') return row;
  row.dataset.position = position;
  let gutter = Array.from(row.children).find((c) => c.classList.contains('c-bubble-row__gutter')) || null;
  if (!gutter) {
    gutter = document.createElement('span');
    gutter.className = 'c-bubble-row__gutter';
    row.prepend(gutter);
  }
  row.dataset.gutter = '';
  if (avatar) gutter.replaceChildren(avatar);
  if (label) {
    let col = row.querySelector('.c-mbubble-anchor');
    if (!col) {
      const card = Array.from(row.children).find((c) => c !== gutter);
      if (!card) return row;
      col = document.createElement('div');
      col.className = 'c-tile-col';
      card.before(col);
      col.append(card);
    }
    label.classList.add('c-bubble__sender--tile');
    col.prepend(label);
  }
  return row;
}

/* ═══ An album: one bubble for the photos that were sent together, and under them their caption. ═══ The cells are
 * the photo rows of the page (createImageFileBubble), each with its own state, tap and menu; here they get their
 * places, up to MOSAIC_MAX in rows of one to four. The pattern is fixed, because the size of a photo that is not
 * here yet is not known. More photos: "+N" on the last cell.
 * createPhotoGridBubble({ direction, count, more, total, caption, gutter, strings }): count = the places drawn, more
 * = photos beyond them, total = all. The page adds the cells AFTER the name of the sender, which looks for the first
 * `c-mbubble-anchor`. */
export const MOSAIC_MAX = 10;
const MOSAIC_ROWS = { 1: [1], 2: [2], 3: [1, 2], 4: [2, 2], 5: [2, 3], 6: [3, 3], 7: [3, 4], 8: [2, 3, 3], 9: [3, 3, 3], 10: [3, 3, 4] };
/** How many photos stand in each row, for 1 to 10. */
export function mosaicRows(n) {
  const k = Math.max(1, Math.min(MOSAIC_MAX, Math.floor(Number(n) || 1)));
  return MOSAIC_ROWS[k].slice();
}
/* the height of a row with that many photos, as a part of the width */
const ROW_H = { 1: 0.75, 2: 0.41, 3: 1 / 3, 4: 0.25 };
/** The rows, the form of the whole (width / height) and the grid-template-rows. */
export function mosaicGeometry(n) {
  const rows = mosaicRows(n);
  const hs = rows.map((k) => ROW_H[k]);
  const sum = hs.reduce((a, b) => a + b, 0);
  /* The parts are thousandths of the height: a grid gives rows whose `fr` sum is below 1 only that part of its
   * height, and the rest would be empty. */
  return { rows, ratio: Math.round((1 / sum) * 1000) / 1000, template: hs.map((v) => Math.max(1, Math.round((v / sum) * 1000)) + 'fr').join(' ') };
}
export function createPhotoGridBubble({ direction = 'received', count = 1, more = 0, total = 0, caption = null, gutter = false, strings = getStrings() } = {}) {
  const row = createBubbleRow(direction, gutter);
  row.classList.add('c-mgrid-row');
  const col = document.createElement('div');
  col.className = 'c-mbubble-anchor c-mgrid-col';
  const box = document.createElement('div');
  box.className = 'c-mgrid-box';
  const grid = document.createElement('div');
  grid.className = 'c-mgrid';
  const n = Math.max(1, Math.min(MOSAIC_MAX, Number(count) || 1));
  grid.dataset.n = String(n);
  grid.dataset.more = String(Math.max(0, Number(more) || 0));
  const geo = mosaicGeometry(n);
  grid.style.setProperty('--mosaic-ratio', String(geo.ratio));   // from the table above; the stylesheet reads both
  grid.style.setProperty('--mosaic-rows', geo.template);
  grid.setAttribute('role', 'group');
  const all = Math.max(n, Number(total) || 0);
  grid.setAttribute('aria-label', all === 1 ? (strings.photoCountOne || '1 photo')
    : (strings.photoCountMany || '{n} photos').split('{n}').join(String(all)));
  box.append(grid);
  if (caption != null && String(caption) !== '') {
    const cap = document.createElement('div');
    cap.className = 'c-mgrid__caption';
    cap.dir = 'auto';
    cap.textContent = String(caption);
    box.dataset.caption = '';
    box.append(cap);
  }
  col.append(box);
  row.append(col);
  return row;
}

/** The next cell gets its row. */
function placeInMosaic(grid, cell) {
  cell.classList.add('c-mgrid__cell');
  const rows = mosaicRows(Number(grid.dataset.n) || 1);
  let i = grid.querySelectorAll(':scope > .c-mgrid__cell').length;
  let k = rows[rows.length - 1];
  for (const len of rows) { if (i < len) { k = len; break; } i -= len; }
  cell.dataset.row = String(k);
  grid.append(cell);
  return cell;
}

/** Puts a photo row into the album: its own column, its Cancel and its fixed size go. On the last place "+N" lies
 * over it when there are more; it is no button, so the photo below still takes the tap. Returns the cell. */
export function addPhotoGridCell(groupRow, cellRow, { isLast = false } = {}) {
  const grid = groupRow && groupRow.querySelector('.c-mgrid');
  if (!grid || !cellRow) return null;
  for (const c of Array.from(cellRow.children)) {
    if (c.classList.contains('c-bubble-row__gutter') || c.classList.contains('c-fbubble__cancel')) c.remove();
  }
  const tile = cellRow.querySelector('.c-mbubble');
  if (tile) { tile.style.removeProperty('width'); tile.style.removeProperty('aspect-ratio'); }
  const more = Number(grid.dataset.more) || 0;
  if (isLast && more > 0 && tile) {
    const m = document.createElement('span');
    m.className = 'c-mgrid__more';
    m.setAttribute('aria-hidden', 'true');
    m.textContent = '+' + more;
    tile.append(m);
  }
  return placeInMosaic(grid, cellRow);
}

/** The place of a photo that C# named and that is not here yet: nothing to tap. The last place has the time. */
export function addPhotoGridPlace(groupRow, { timestamp = null } = {}) {
  const grid = groupRow && groupRow.querySelector('.c-mgrid');
  if (!grid) return null;
  const el = document.createElement('div');
  el.className = 'c-mgrid__place';
  el.setAttribute('aria-hidden', 'true');
  if (timestamp != null) {
    const t = document.createElement('span');
    t.className = 'c-mbubble__time';
    t.textContent = new Date(timestamp).toLocaleTimeString(docLocale(), timeOpts());
    el.append(t);
  }
  return placeInMosaic(grid, el);
}

/** The middle of an album, in place:
 * { count, size, onLoad } → one button, "4 photos · 9.2 MB" (without a known size only the number); it asks for all
 * that wait
 * { done, total, pct, paused } → a ring that counts, "1 of 4"
 * null → nothing */
export function setAlbumLoad(groupRow, load, strings = getStrings()) {
  const grid = groupRow && groupRow.querySelector('.c-mgrid');
  if (!grid) return;
  let el = grid.querySelector(':scope > .c-mgrid__load');
  const state = !load ? '' : load.onLoad ? 'wait' : 'run';
  if (grid.dataset.load !== state) {
    const had = !!el && el.contains(document.activeElement), first = had && grid.querySelector('.c-mgrid__cell .c-mbubble');
    if (el) el.remove();
    el = null;
    if (first) first.focus({ preventScroll: true });   // the button is gone: the focus goes to the first photo
  }
  if (!state) { delete grid.dataset.load; return; }
  grid.dataset.load = state;
  if (!el) {
    el = document.createElement(state === 'wait' ? 'button' : 'div');
    el.className = 'c-mgrid__load';
    const sign = document.createElement('span');
    sign.className = 'c-mgrid__load-sign';
    if (state === 'wait') {
      sign.append(icon('download', { size: 20 }));
      el.type = 'button';
      el.addEventListener('click', () => { if (el.disabled) return; el.disabled = true; load.onLoad(); });   // one tap; then the ring, or the button again when nothing came
      /* the button lies over the photos: a right click or a long press opens the menu of the first one */
      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const cell = grid.querySelector('.c-mgrid__cell .c-mbubble');
        if (cell) cell.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY }));
      });
    } else {
      el.setAttribute('role', 'progressbar');
      el.setAttribute('aria-valuemin', '0');
    }
    el.append(sign, document.createElement('span'));
    grid.prepend(el);   // in front: the last CELL must stay the last child, it has the time
  }
  let text;
  if (state === 'wait') {
    text = [load.count === 1 ? strings.photoCountOne || '1 photo' : (strings.photoCountMany || '{n} photos').split('{n}').join(String(load.count)), load.size].filter(Boolean).join(' · ');
    el.setAttribute('aria-label', loadCta(strings) + ', ' + text);
  } else {
    text = (strings.countOf || '{i} of {n}').split('{i}').join(String(load.done)).split('{n}').join(String(load.total));
    paintRing(el.firstChild, 'pct', load.pct);
    const word = load.paused ? strings.filePaused || 'Paused' : '';
    el.setAttribute('aria-label', word || strings.loading || 'Loading');
    el.setAttribute('aria-valuemax', String(load.total));
    el.setAttribute('aria-valuenow', String(load.done));
    el.setAttribute('aria-valuetext', text);
    text = [word, text].filter(Boolean).join(' · ');
  }
  if (el.lastChild.textContent !== text) el.lastChild.textContent = text;
}

/* The preview in an offer: the sender puts a small JPEG into it, C# builds it anew and sends it here
 * (setOfferPreview), only with "Load pictures and GIFs" on, and the page asks that switch again. It shows blurred on
 * a photo that is not on this device yet; the photo itself covers it later. Only a data:image/; anything else takes
 * it away.
 * setTilePreview(row, uri) → true when the tile shows one. */
export function setTilePreview(row, uri) {
  const tile = row && row.querySelector('.c-mbubble[data-file]');
  if (!tile) return false;
  const src = safeImageSrc(uri, { allowRemote: false });
  let pv = tile.querySelector(':scope > .c-mbubble__preview');
  if (!src) { if (pv) pv.remove(); return false; }
  if (!pv) {
    pv = document.createElement('img');
    pv.className = 'c-mbubble__preview';
    pv.alt = '';
    pv.setAttribute('aria-hidden', 'true');
    tile.prepend(pv);
  }
  if (pv.getAttribute('src') !== src) pv.src = src;
  return true;
}
