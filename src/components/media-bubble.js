/**
 * c-mbubble — media tile bubble: GIFs (Giphy keyboard/link) + images
 * (Damir 2026-07-03; #66 gap). P2P REALITY CHECK baked into the design:
 * · There is NO server to proxy media — loading a remote GIF/CDN URL reveals
 *   the reader's IP to that host. Default is therefore TAP-TO-LOAD: the tile
 *   renders from the sender-embedded `preview` (blurred) until the user opts
 *   in. `autoload: true` = future user setting ("auto-load media").
 * · Images: BE's "compress into a short message" standard (BlurHash/ThumbHash
 *   family) decodes to a tiny blurred thumb — pass the decoded data-URI as
 *   `preview`; the full image arrives via the file-transfer path, then the
 *   shell calls setMediaSrc(row, localUrl). Decoder choice = BE eval (§9).
 *
 * createMediaBubble({ direction, kind: 'gif'|'image', src, preview,
 *   width, height, alt, autoload = false, timestamp, gutter, onOpen, strings,
 *   ariaFor, sizeHint, onSrcError })   — ariaFor(state, el) (A5 #1124, #1133): the tile's accessible name
 *   when the tile is a FILE (typed-bubbles.js createImageFileBubble); default = mediaAria.
 *   sizeHint {w,h} (#46 r1 B-6): the picture's size known BEFORE it loads (a JPEG header) — the tile is sized
 *   from it at once instead of jumping from the 4:3 placeholder on load. onSrcError (#46 r1 B-1): given → a
 *   src that fails to decode is DROPPED (the tile returns to idle with no src — no retry loop) and the callback told.
 * setMediaSrc(row, src, sizeHint) — late-arriving media (file transfer completed)
 *
 * States (data-state): idle (tap to load) → loading → loaded | failed (tap
 * retries). Tap on loaded → onOpen (shell viewer). Inline aspect-ratio from
 * sender dims = sanctioned runtime geometry (like #29 morphWidth).
 */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { safeImageSrc } from './avatar.js';
import { createRound, loadCta, paintRing } from './bubble-parts.js';
import { docLocale, timeOpts } from './timestamp.js';
import { p1Log } from './p1.js';   // ★ #1181 A-FADE probe — TEMPORARY, retire with the [P1] set

const mediaCtl = new WeakMap(); // tile el → { setSrc } (audit r3: setMediaSrc must reuse the closure state machine)
/* #46 r3 R3-m1: the pictures this DOCUMENT has already shown (a fingerprint, not the URI — no second copy of a 60 K
   preview): a tile RE-BUILT with one (a re-render) shows it at once, no fade from 0; the first show keeps its fade.
   Bounded (oldest out). Only tiles that ask (instantIfShown — the image-file tile's local data: preview). */
const shownSrcs = new Set();
const SHOWN_KEEP = 256;
const shownKey = (s) => { s = String(s || ''); return s.length + ':' + s.slice(-64); };
function noteShown(s) {
  const k = shownKey(s);
  shownSrcs.delete(k); shownSrcs.add(k);
  while (shownSrcs.size > SHOWN_KEEP) shownSrcs.delete(shownSrcs.values().next().value);
}

/* ★ #1151 A-FADE (Android walk: "the photo flips from the solid ground to the photo, no fade"): a CSS transition runs
   only from a style the element already HAD. Android's spare chat WebView makes no frame while C# holds the stage, so
   the preview's load event landed BEFORE the tile's first style (and a rAF-queued re-render then re-built the tile
   with the r3 "seen" mark, shown at once) → the first painted style was already opacity 1: no fade. The reveal is
   now deferred: load → img.decode() (no fade over an undecoded picture) → the next animation frame, where the
   loading style (opacity 0) is put on record first and the tile then flips to loaded — the transition runs from 0
   whether the preview came before or after the row. ONE frame batch for every tile (read all, then write all: one
   style recalc). A picture counts as SHOWN only at the END of its fade (or one frame after the flip when there is no
   fade), on a tile still in the document (noteShown, #46 r4 M1) — a tile re-built before its picture was really on
   screen fades in, never pops. Reduced motion: --duration-200 = 0 ms → instant. */
const rafOf = () => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f) => setTimeout(f, 16));
const revealQ = new Map();   // tile el → the reveal to run in the next frame
let revealArmed = false;
function queueReveal(el, run) {
  revealQ.set(el, run);
  if (revealArmed) return;
  revealArmed = true;
  rafOf()(() => {
    revealArmed = false;
    const due = Array.from(revealQ.entries());
    revealQ.clear();
    for (const [el] of due) {   // read: each tile's loading style (opacity 0) is computed BEFORE any flips
      const im = el.querySelector('.c-mbubble__img');
      if (im && el.isConnected) { try { void getComputedStyle(im).opacity; } catch (_) {} }
    }
    for (const [, run] of due) { try { run(); } catch (_) {} }   // write
  });
}

/* The media-origin URL: C#'s own picture handler (Android / Windows https, iOS / Mac spixi-media:) + a 128-bit token C#
   granted to this document; nothing else. Admitted only under the `mediaOrigin` cap (chat.html mediaUrlOk). */
export const MEDIA_URL_RE = /^(?:https:\/\/spixi-media\.invalid\/m\/|spixi-media:\/\/m\/)[0-9a-f]{32}$/;
export function isMediaUrl(v) { return typeof v === 'string' && MEDIA_URL_RE.test(v); }   // anchored: at most 62 chars

/* The keeper (cap `mediaKeep`): C# serves the URL `no-store`, so a re-render's new <img> would ask the handler again and
   show an empty tile until it answers. A re-built tile ADOPTS the decoded <img> of its URL instead (moved, bitmap and
   all): no request, no blank frame. Bounded, oldest out. One URL names one message, so one element has one tile; its
   listeners answer the tile that holds it now (imgOwner). */
const mediaKeepers = new Map();   // URL → its decoded <img>
export const MEDIA_KEEP_MAX = 64;
let mediaKeepOn = false;
/** on → keep; every call drops what was kept. */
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
  /* shown (its first fade ended): a picture not yet on screen fades in on its new tile */
  return im && im.complete && im.naturalWidth > 0 && im.getAttribute('src') === src && shownSrcs.has(shownKey(src)) ? im : null;
}
const imgOwner = new WeakMap();   // <img> → { load, error } of the tile that holds it now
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
  preview = null,          // sender-embedded thumb (data-URI) — P2P-safe
  width = 0,
  height = 0,
  alt = '',
  autoload = false,
  site = '',               // where a remote picture comes from (the host's site, never the whole address): shown while it waits
  note = '',               // a word under the round button while it waits (a file's size)
  timestamp = null,
  gutter = false,          // group chats: align with gutter-indented bubbles (C8)
  onOpen,
  onLoad,                  // fired after the full media loads + the tile is sized
                           // → the shell can scroll the log to the freshly-grown
                           //   tile if it was near the bottom (Damir F5 2026-07-08)
  strings = getStrings(),
  ariaFor = null,          // ★ A5 #1124 (#1133): (state, el) → label — an image FILE names its file state, not "Tap to load"
  sizeHint = null,         // #46 r1 B-6: { w, h } of a src not loaded yet (the shell read it from the JPEG header)
  onSrcError = null,       // #46 r1 B-1: a src that fails to decode is dropped (idle, no retry) and this is told
  instantIfShown = false,  // #46 r3 R3-m1: a src this document already showed appears at once on a re-built tile
  lite = false,            // ★ photo1b PO-4: the overlay icon / spinner are not built (see setState); false = the old path, byte-equal
} = {}) {
  const row = document.createElement('div');
  row.className = 'c-bubble-row';
  row.dataset.direction = direction;
  row.dataset.position = 'single';
  if (gutter && direction === 'received') {
    const g = document.createElement('span');
    g.className = 'c-bubble-row__gutter';
    row.append(g);
  }

  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'c-mbubble';
  el.dataset.kind = kind;

  /* iOS-17 (#283): size the tile to the MEDIA, not the rail. Two "extra space"
   * sources (Damir): a small GIF was upscaled to the full 320 bubble rail, and
   * height-capped media (CSS max-height min(320,45vh)) kept the full rail width
   * → object-fit:contain letterboxed the sides. Fix: alongside the aspect,
   * cap the tile's WIDTH at (a) the natural/sender width — never upscale past
   * 1:1 — and (b) the width the height cap allows at this aspect, so contain
   * fills the tile edge-to-edge. `min(100%, Npx)`: the % arm resolves against
   * the anchor's DEFINITE width (audit r4 — no cyclic %-vs-fit-content), the px
   * arm is the media cap. Floor at the 96px min-height's worth of width so a
   * tiny sticker still makes a tappable tile (CSS min-height parity). */
  const fitTile = (w, h) => {
    if (!(w > 0 && h > 0)) return;
    const ar = Math.max(w / h, 0.75);          // portrait clamp (Damir F5 2026-07-08)
    el.style.aspectRatio = String(ar);
    const maxH = Math.min(320, Math.round((window.innerHeight || 640) * 0.45));
    const wPx = Math.round(Math.min(Math.max(w, 96 * ar), maxH * ar));
    el.style.width = 'min(100%, ' + wPx + 'px)';
  };
  if (width > 0 && height > 0) fitTile(width, height); // sanctioned: runtime geometry from sender dims
  else if (sizeHint) fitTile(sizeHint.w, sizeHint.h);  // #46 r1 B-6: the picture's own size, known before it loads

  /* ★ Gate row O-13 (#46 loop B, MINOR-5) — the sender-embedded preview is the ONE sink in
   * this file that paints on RENDER. The tile's own `src` below waits for `load()`, which
   * the tap-to-load state machine and the shell's media-autoload preference both gate. The
   * preview waits for nothing. A remote value here would announce the reader's IP and the
   * moment they opened the message before they touched anything.
   * The docblock at the head of this file already states the rule — a `preview` is a
   * sender-embedded thumb data-URI, "P2P-safe". The rule is now enforced, not only stated
   * (#772). Only a `data:image/` URI is admitted; a refused value leaves the tile in its
   * idle state, which is what a message with no preview already shows. */
  const previewSrc = safeImageSrc(preview, { allowRemote: false });
  if (previewSrc) {
    const pv = document.createElement('img');
    pv.className = 'c-mbubble__preview';
    pv.src = previewSrc;
    pv.alt = '';
    pv.setAttribute('aria-hidden', 'true');
    el.append(pv);
  }

  // img lives in the DOM from creation (hidden until data-state=loaded) so its
  // load/error listeners are ALWAYS the ones in play — audit r3: setMediaSrc
  // used to fabricate a listener-less img → permanently dead tile
  const adopted = instantIfShown && autoload ? takeKeptImg(src) : null;   // the keeper: this picture, decoded already
  const img = adopted || document.createElement('img');
  img.className = 'c-mbubble__img';
  img.alt = ''; // the button carries the accessible name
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
    siteEl.setAttribute('aria-hidden', 'true');   // the button's name says it
    siteEl.textContent = loadCta(strings) + ' · ' + site;
    el.append(siteEl);
  }

  const setState = (s) => {
    el.dataset.state = s;
    if (siteEl) siteEl.hidden = s !== 'idle';
    el.setAttribute('aria-label', typeof ariaFor === 'function' ? ariaFor(s, el) : mediaAria(s, kind, alt, site, strings));
    overlay.textContent = '';
    /* ★ photo1b PO-4 (`photoTileLite`): a tile that passes `lite` is an image-FILE tile (createImageFileBubble), whose CSS hides
       the whole overlay unless it is an offer (media-bubble.css — "the face says what a tap does"). Its
       download / retry icon (an `icon()` innerHTML parse) and its spinner span were built for nothing: the overlay stays an
       EMPTY span and the three states keep their data-state and aria-label. Old path (lite false): built as before. */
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
      n.className = 'c-mbubble__note u-tabular';
      n.textContent = note;
      overlay.append(n);
    }
  };

  let currentSrc = src; // may be swapped by setMediaSrc (file-transfer path)
  let revealGen = 0;     // ★ #1151: a newer load (or a drop) cancels a pending reveal
  const pBorn = instantIfShown ? performance.now() : 0;   // ★ #1181 A-FADE probe — TEMPORARY
  const load = () => {
    if (!currentSrc) return;
    setState('loading');
    /* a URL is fetched near the viewport only, decoded off the main thread */
    if (isMediaUrl(currentSrc)) { img.setAttribute('loading', 'lazy'); img.setAttribute('decoding', 'async'); }
    else if (img.hasAttribute('loading')) { img.removeAttribute('loading'); img.removeAttribute('decoding'); }
    img.src = currentSrc;
  };
  const onImgLoad = () => {
    // No sender dimensions (remote GIF/image URL) → the tile starts at the CSS
    // default aspect (bubble-sized box). Once the real image loads, re-size the
    // tile to its NATURAL aspect so the whole frame shows uncropped (object-fit:
    // contain fills exactly, no crop; extreme portraits letterbox — the full
    // frame is one tap away in the viewer). CLAMP the portrait extreme (min 3:4):
    // an unbounded tall aspect-ratio can defeat the CSS max-height on device
    // WebViews (flex-item auto-min-size vs aspect-ratio) → the tile grew half
    // under the composer (Damir F5 2026-07-08).
    if (!(width > 0 && height > 0)) {
      fitTile(img.naturalWidth, img.naturalHeight);   // iOS-17 (#283): natural aspect + width cap in one place
    }
    keepMediaImg(currentSrc, img);
    // the tile just grew to full size — let the shell pull the log to the latest
    // so the whole GIF comes into view (only if it was already near the bottom).
    const landed = () => { if (onLoad) { try { onLoad(); } catch (_) {} } };
    /* #46 r3 R3-m1: the r3 "seen" re-show is loaded already (no fade by design) — it stays as it is */
    if (el.dataset.state === 'loaded') { landed(); return; }
    /* ★ #1151 A-FADE: decode, then flip in the next frame from a recorded opacity-0 style (queueReveal above) */
    const mine = ++revealGen;
    const shown = currentSrc;
    /* ★ #1181 A-FADE (WALK #1172, 3rd fail: "a white tile, then a sudden switch") — PROBE, not a fix (two fixes missed:
       #1151, #1152). Dev-only [P1] lines for a preview tile: load → decoded (dec) → the flip frame (wait), the page
       visibility at the flip, the age of the tile, then the fade's own end (or cancel / none) after the flip. Read with
       a 60 fps screen recording: did the fade run while the picture was on screen? TEMPORARY, retire with the [P1] set. */
    let pOn = false;
    try { pOn = instantIfShown && document.documentElement.hasAttribute('data-p1'); } catch (_) {}   // #46 r1 n1: release builds attach nothing
    const pT0 = pOn ? performance.now() : 0;
    let pT1 = 0;
    const decoded = typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve();
    decoded.then(() => { pT1 = pT0 ? performance.now() : 0; }).then(() => queueReveal(el, () => {
      if (mine !== revealGen || shown !== currentSrc || el.dataset.state !== 'loading') { if (pT0) p1Log('fade drop'); return; }   // superseded / dropped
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
      /* #46 r4 M1: "shown" at the fade's END (or the next frame with no fade) — recorded in this frame, a re-render
         queued after it re-built the tile as seen → a pop. A tile re-built away / re-sourced first records nothing. */
      if (instantIfShown && shown) {
        const rec = () => { if (el.isConnected && el.dataset.state === 'loaded' && shown === currentSrc) noteShown(shown); };
        const off = () => { img.removeEventListener('transitionend', end); img.removeEventListener('transitioncancel', cancel); };
        const end = (e) => { if (e.target === img && e.propertyName === 'opacity') { off(); rec(); } };
        const cancel = (e) => { if (e.target === img && e.propertyName === 'opacity') off(); };
        img.addEventListener('transitionend', end);
        img.addEventListener('transitioncancel', cancel);
        rafOf()(() => {   // the loaded style painted: no fade at all → shown now
          let dur = 0;
          try { dur = Math.max(0, ...String(getComputedStyle(img).transitionDuration || '').split(',').map((v) => parseFloat(v) * (/ms\s*$/.test(v) ? 0.001 : 1)).filter((v) => v > 0)); } catch (_) {}
          if (!(dur > 0)) { off(); rec(); }
        });
      }
    }));
  };
  const onImgError = () => {
    revealGen++;                     // ★ #1151: no pending reveal survives an error
    if (typeof onSrcError !== 'function') { setState('failed'); return; }
    currentSrc = '';                 // #46 r1 B-1: drop it — idle with no src, so a tap is the owner's (load() is a no-op)
    img.removeAttribute('src');
    setState('idle');
    try { onSrcError(); } catch (_) {}
  };
  bindTileImg(img, onImgLoad, onImgError);
  mediaCtl.set(el, { setSrc: (s, hint) => {
    if (!(width > 0 && height > 0) && hint) fitTile(hint.w, hint.h);   // #46 r1 B-6
    if (!shownSrcs.has(shownKey(s))) delete el.dataset.seen;            // #46 r3 R3-m1: a NEW picture keeps its first-show fade
    currentSrc = s; load();
  } });

  el.addEventListener('click', () => {
    const s = el.dataset.state;
    if (s === 'idle' || s === 'failed') load();
    else if (s === 'loaded' && onOpen) onOpen();
  });

  if (timestamp != null) {
    const d = new Date(timestamp);
    if (!isNaN(d)) {
      const time = document.createElement('time');
      time.className = 'c-mbubble__time u-tabular';
      time.setAttribute('datetime', d.toISOString());
      time.textContent = d.toLocaleTimeString(docLocale(), timeOpts());   // ★ Session I: the device's 12/24-hour setting
      el.append(time);
    }
  }

  setState('idle');
  if (adopted) {   // decoded: loaded now, no request, no fade
    el.dataset.seen = '';
    setState('loaded');
    keepMediaImg(src, img);
  } else if (autoload && src) {
    load();
    /* #46 r3 R3-m1: already shown here → decoded in this document's memory: loaded NOW, no fade (data-seen drops the
       transition). The img's own load event still lands (onLoad, sizing); a decode error still drops it (B-1). */
    if (instantIfShown && shownSrcs.has(shownKey(src))) { el.dataset.seen = ''; setState('loaded'); p1Log('fade seen'); }   // ★ #1181 probe: built as already shown (no fade by design)
  }

  // reactions overlap-anchor (audit r3): pills can't live INSIDE the tile —
  // overflow:hidden clips the -12px overhang — so the anchor wraps the tile
  const anchor = document.createElement('span');
  anchor.className = 'c-mbubble-anchor';
  anchor.append(el);
  row.append(anchor);
  return row;
}

/** Late-arriving media (file-transfer path completed): swap in the local
 *  source and load it through the tile's OWN state machine (audit r3 —
 *  aria-label/spinner/retry all stay correct). #44 free fn. */
export function setMediaSrc(row, src, sizeHint = null) {
  const el = row.querySelector('.c-mbubble');
  if (!el || !src) return;
  const ctl = mediaCtl.get(el);
  if (ctl) ctl.setSrc(src, sizeHint);
}

/* ★★ #1170 (Damir, Windows: "in a GROUP a received GIF shows NO sender name and NO avatar"). Since the #82 tile
 * (2026-07-07) only TEXT rows carried the group head: the shell passed `sender` / `showAvatar` / `onSenderClick` to
 * createMessageBubble and nothing to the media / file tiles (an empty gutter only). The head nodes are NOT built here:
 * the shell builds them through createMessageBubble itself, with the SAME options a text row gets (the D-19b ladder,
 * the #99 tap, the W8 #348 blind gate, the N34 Owner chip) — one builder, so a tile's head cannot drift from a text
 * row's. This only PLACES them: the avatar in the row's gutter (made if the tile had none), the label above the tile
 * — inside the media anchor (its definite width keeps the audit-r4 rule), or in a `.c-tile-col` column around a file
 * card (a <button> card cannot hold the label's <button>). The row takes the run position (the in-run gap) and the
 * `data-gutter` inset a text row's gutter row takes (Session K) — same column as the text bubbles above it.
 * setTileHead(row, { position, label, avatar }) — label / avatar: nodes or null. Received rows only. */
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

/* ═══ THE ALBUM: one bubble for the photos of ONE pick (C#'s group tag, addFile arg 18), and under them, inside the same bubble, the caption (the
 * sender's text message whose id the tag names). Received: framed in the incoming ground; sent: the outgoing ground.
 * The CELLS are the shell's own photo-file rows (createImageFileBubble: every state of one photo, its tap and its own menu); this lays them out as a
 * MOSAIC of up to MOSAIC_MAX photos in rows of 1 to 4 (mosaicRows). The pattern is FIXED (mosaicGeometry): the size of a photo that is not here is not
 * known. Past MOSAIC_MAX a passive "+N" label lies over the last cell.
 * createPhotoGridBubble({ direction, count, more, total, caption, gutter, strings }) → row
 *   count = the places that are drawn (1 to 10) · more = photos past them · total = every photo · caption = the text or null
 * The shell puts its cells in (addPhotoGridCell, or addPhotoGridPlace for a photo that has not come yet) AFTER its group head, so the head lands on
 * the album's column (it carries `c-mbubble-anchor`, the class that setTileHead looks for, FIRST in document order).
 * setAlbumLoad(row, load) = the one button of an album that waits, or its ring while it comes in. */
export const MOSAIC_MAX = 10;
const MOSAIC_ROWS = { 1: [1], 2: [2], 3: [1, 2], 4: [2, 2], 5: [2, 3], 6: [3, 3], 7: [3, 4], 8: [2, 3, 3], 9: [3, 3, 3], 10: [3, 3, 4] };
/** ★ S11 G (#1263 a): the row lengths of a mosaic of n photos (1–10; outside → clamped). */
export function mosaicRows(n) {
  const k = Math.max(1, Math.min(MOSAIC_MAX, Math.floor(Number(n) || 1)));
  return MOSAIC_ROWS[k].slice();
}
/* the height of one row of k tiles as a fraction of the mosaic's width (the render's tiles: one = 4:3, two = 1 : 0.82,
   three and four = square) */
const ROW_H = { 1: 0.75, 2: 0.41, 3: 1 / 3, 4: 0.25 };
/** ★ S11 G (#1263 a): the mosaic's geometry — the row lengths, the box's aspect ratio (width / height) and the
 *  grid-template-rows (fr per row, proportional to each row's height). Sanctioned runtime geometry (like fitTile). */
export function mosaicGeometry(n) {
  const rows = mosaicRows(n);
  const hs = rows.map((k) => ROW_H[k]);
  const sum = hs.reduce((a, b) => a + b, 0);
  /* ★ S12 (Damir 20:06, a 2-photo album filled only the top 41 % of its box): CSS grid gives flex rows whose factors
     sum to LESS THAN 1 only that fraction of the free space (css-grid-1 §12.7.1), so '0.41fr' (2 photos), '0.333fr 0.25fr'
     (7) … left the rest of the box empty. The factors are now each row's SHARE of the height in thousandths (they sum to
     ~1000, never < 1); the box's aspect ratio is unchanged. */
  return { rows, ratio: Math.round((1 / sum) * 1000) / 1000, template: hs.map((v) => Math.max(1, Math.round((v / sum) * 1000)) + 'fr').join(' ') };
}
export function createPhotoGridBubble({ direction = 'received', count = 1, more = 0, total = 0, caption = null, gutter = false, strings = getStrings() } = {}) {
  const row = document.createElement('div');
  row.className = 'c-bubble-row c-mgrid-row';
  row.dataset.direction = direction;
  row.dataset.position = 'single';
  if (gutter && direction === 'received') {
    const g = document.createElement('span');
    g.className = 'c-bubble-row__gutter';
    row.append(g);
  }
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
  grid.style.setProperty('--mosaic-ratio', String(geo.ratio));   // sanctioned runtime geometry (the row table above; css reads both)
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

/** The next cell of the mosaic takes its row length (data-row → its column span). */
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

/** Put one photo-file row (createImageFileBubble) into the mosaic as a cell: its own gutter, its Cancel and its fixed size go (the mosaic sizes the
 *  cell). `isLast` with photos past the mosaic lays the passive "+N" label over it: never a button, the cell's menu and tap stay live. → the cell */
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

/** The place of a photo that C# named and that has not come yet: calm ground, nothing to tap. The last place of the mosaic says the time. */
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

/** The middle of an album, made or changed in place:
 *  { count, size, onLoad } → the one button: "4 photos · 9.2 MB" (size '' = not known); a tap asks for all that wait
 *  { done, total, pct, paused } → the ring that counts the photos: "1 of 4"
 *  null → nothing: all is here, or the photos speak for themselves. */
export function setAlbumLoad(groupRow, load, strings = getStrings()) {
  const grid = groupRow && groupRow.querySelector('.c-mgrid');
  if (!grid) return;
  let el = grid.querySelector(':scope > .c-mgrid__load');
  const state = !load ? '' : load.onLoad ? 'wait' : 'run';
  if (grid.dataset.load !== state) {
    const had = !!el && el.contains(document.activeElement), first = had && grid.querySelector('.c-mgrid__cell .c-mbubble');
    if (el) el.remove();
    el = null;
    if (first) first.focus({ preventScroll: true });   // the button is gone: the keys go on from the first photo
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
      el.addEventListener('click', () => { if (el.disabled) return; el.disabled = true; load.onLoad(); });   // one tap: the ring, or the button again when nothing came of it
      /* the button lies over the photos: a right click or a long press on it opens the menu of the first one */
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
    grid.prepend(el);   // first: the last CELL stays the last child, it carries the time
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

/* ═══ ★★ S11 G (#1258 + #1263 c = A) — THE PREVIEW IN AN OFFER. The sender (C#) fills the FileTransfer offer's `preview`
 * with a small JPEG (≤ 8 KB, ~96 px, no metadata); the receiver's C# re-encodes it through the bounded decoder and pushes
 * it (setOfferPreview) only while "Load pictures and GIFs" is on; the shell checks the same switch again. On a photo-file
 * tile that is NOT on this device yet (offer · downloading · failed) it paints under the face: today's 12 px blur
 * (.c-mbubble__preview, the one reviewed preview sink — Gate row O-13). With no preview the tile keeps its calm ground
 * (data-pv, set by createImageFileBubble); the round button and the size are the tile's own overlay either way.
 * Downloading / failed keep their face on a scrim over it. The picture, once on this device, covers it
 * (setImageFileThumb). Only a `data:image/` URI is admitted (safeImageSrc, no remote); anything else removes it.
 * setTilePreview(row, uri) → true when the tile now shows a preview. */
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
