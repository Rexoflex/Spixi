/** One photo, or the photos of an album, in full screen: a bar at the top, the photo, its caption, the small pictures
 * of the album, and the actions. It is an overlay (overlay.js). `items` and `index` make an album; each new page
 * calls onPage(item), and the page asks C# for that picture.
 * `headOf(item)` → { name, line, face }, `captionOf(item)` → text; `actions` and `menu` = [{ id, glyph, word,
 * run(item, el, button), shown(item), mark(item) }]. What an action does is up to the page.
 * With a `token` C# still makes the picture: a ring shows until el.setSrc(uri) or el.setFailed(), VIEWER_WAIT_MS at
 * most. Without one `src` is the picture. Also: el.items(), el.refresh(), el.removeItem(id), el.pop(button,
 * content), el.close().
 * Gestures: two fingers zoom (1 to 4 times), a double tap zooms and back, sideways turns the page, down closes, a
 * tap beside the photo closes. A neighbour shows only what this view has already: nothing is asked for it. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { openOverlay, dismissOverlay, setOverlayOpts, isOverlayOpen, topOverlayEl } from './overlay.js';
import { isMediaUrl } from './media-bubble.js';

/** The only form of a data URI that is taken from C#. */
export const VIEWER_URI_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+\/]+=*$/;
export const VIEWER_WAIT_MS = 20000;
const openViewers = new Set();   // closed ones are cleared out

/** The open view that waits for this token, or null. */
export function findOpenViewer(token) {
  const t = String(token == null ? '' : token);
  if (!t) return null;
  let hit = null;
  for (const v of [...openViewers]) {
    if (!isOverlayOpen(v)) { openViewers.delete(v); continue; }   // closed
    if (v._viewerToken === t) hit = v;   // the newest one counts
  }
  return hit;
}

export function eachOpenViewer(fn) { for (const v of [...openViewers]) if (isOverlayOpen(v)) fn(v); }

export function openMediaViewer({
  host,
  src = '',
  alt = '',
  kind = 'image',
  id = '',
  token = '',
  items = null,
  index = 0,
  onPage = null,
  onUrlFailed = null,
  onClose = null,
  headOf = null,
  captionOf = null,
  actions = [],
  menu = [],
  strings = getStrings(),
} = {}) {
  const pages = Array.isArray(items) && items.length > 1 ? items.slice() : [{ id: id || String(token || ''), src, token: String(token || ''), alt }];
  let at = Math.max(0, Math.min(pages.length - 1, Number(index) || 0));
  const paged = pages.length > 1;
  const item = () => pages[at];
  src = item().src || '';
  token = String(item().token || '');
  const el = document.createElement('section');
  el.className = 'c-mviewer';
  el.dataset.theme = 'dark';   // a photo stands on dark in both themes
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.tabIndex = -1;
  const node = (tag, cls, ...kids) => { const n = document.createElement(tag); n.className = cls; n.append(...kids); return n; };
  const button = (cls, label, ...kids) => { const b = node('button', cls, ...kids); b.type = 'button'; if (label) { b.setAttribute('aria-label', label); b.title = label; } return b; };

  /* the top: back, face, name and a line, menu */
  const close = button('c-mviewer__btn c-mviewer__close', strings.back || 'Back', icon('arrow-left', { size: 24 }));
  close.addEventListener('click', () => el.close());
  const face = node('span', 'c-mviewer__face'), name = node('span', 'c-mviewer__name'), line = node('span', 'c-mviewer__line'), count = node('span', 'c-mviewer__count');
  face.setAttribute('aria-hidden', 'true');
  name.dir = 'auto';
  count.setAttribute('aria-live', 'polite');
  const dots = button('c-mviewer__btn c-mviewer__dots', strings.moreOptions || 'More options', icon('dots', { size: 24 }));
  dots.setAttribute('aria-haspopup', 'menu');
  dots.addEventListener('click', () => {
    const list = node('div', 'c-mviewer__menu');
    list.setAttribute('role', 'menu');
    for (const m of menu.filter((x) => x.shown(item()))) {
      const b = button('c-mviewer__item', '', icon(m.glyph, { size: 20 }), m.word(strings));
      b.setAttribute('role', 'menuitem');
      b.addEventListener('click', () => { el.pop(null); m.run(item(), el, dots); });
      list.append(b);
    }
    el.pop(dots, list);
  });
  el.append(node('div', 'c-mviewer__bar', close, face, node('span', 'c-mviewer__who', name, node('span', 'c-mviewer__sub', line, count)), dots));

  const stage = document.createElement('div');
  stage.className = 'c-mviewer__stage';
  const img = document.createElement('img');
  img.className = 'c-mviewer__img';
  if (src || !token) img.src = src;   // with no small picture there is no src: '' would load the page itself
  if (token) img.dataset.pending = '';   // the small picture is cut square: it stays hidden until the real one can be drawn
  img.alt = ''; // the dialog has the words
  img.draggable = false; // else the browser would drag the picture itself
  /* In an album the photo stands on a track between its two neighbours, and the finger moves the track. The photo on
   * screen is always .c-mviewer__img; the neighbours are .c-mviewer__peer. */
  let track = null;
  const peers = [];
  if (paged) {
    track = document.createElement('div');
    track.className = 'c-mviewer__track';
    for (const side of [-1, 0, 1]) {
      const slide = document.createElement('div');
      slide.className = 'c-mviewer__slide';
      if (side === 0) slide.append(img);
      else {
        const p = document.createElement('img');
        p.className = 'c-mviewer__peer';
        p.alt = '';
        p.draggable = false;
        p.hidden = true;
        slide.setAttribute('aria-hidden', 'true');
        slide.append(p);
        peers.push({ side, slide, img: p });
      }
      track.append(slide);
    }
    stage.append(track);
  } else stage.append(img);
  el.append(stage);

  /* The ring while it waits; it ends with setSrc, setFailed or after the time. */
  let waitT = 0;
  /* Shows the picture with a fade; one frame later, so that the hidden state was painted. */
  const reveal = () => {
    if (img.dataset.pending === undefined) return;
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f) => setTimeout(f, 16);
    raf(() => { delete img.dataset.pending; });
  };
  let fullSrc = '';
  let thumbSrc = src || '';
  /* What a neighbour can show: the large picture that this view got for it, kept for the pages beside the one on
   * screen only, else its small one. Nothing is loaded for it. */
  const fullOf = new Map();
  /* The picture has the right form but cannot be drawn: back to the small one. */
  img.addEventListener('error', () => {
    if (!fullSrc || img.getAttribute('src') !== fullSrc) return;
    if (fullOf.get(item()) === fullSrc) fullOf.delete(item());   // a neighbour must not show it either
    const wasUrl = isMediaUrl(fullSrc);
    fullSrc = '';
    if (thumbSrc) img.src = thumbSrc; else img.removeAttribute('src');
    el.setFailed();
    if (wasUrl && typeof onUrlFailed === 'function') { try { onUrlFailed(); } catch (_) {} }
  });
  img.addEventListener('load', () => {
    if (!fullSrc || img.getAttribute('src') !== fullSrc) return;   // the small picture has loaded, not this one
    const d = typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve();
    d.then(reveal);
  });
  const endBusy = () => {
    if (waitT) { clearTimeout(waitT); waitT = 0; }
    el.removeAttribute('aria-busy');
    delete el.dataset.loading;
    const sp = stage.querySelector('.c-mviewer__loading');
    if (sp) sp.remove();
  };
  el.setSrc = (uri) => {
    const u = String(uri == null ? '' : uri);
    if (!VIEWER_URI_RE.test(u) && !isMediaUrl(u)) { el.setFailed(); return false; }   // the page has asked its cap already
    fullSrc = u;   // shows when it is loaded and decoded
    /* For a neighbour later, a data: picture only: C# keeps one address for each WebView, and the next picture ends
     * it. */
    if (track && !isMediaUrl(u)) { fullOf.set(item(), u); keepNear(); }
    img.src = u;
    delete el.dataset.failed;
    endBusy();
    return true;
  };
  el.setFailed = () => {
    endBusy();
    el.dataset.failed = '';
    if (!fullSrc) reveal();   // no large one: the small one is better than nothing
  };
  const startBusy = (t) => {
    el._viewerToken = t;
    el.setAttribute('aria-busy', 'true');
    el.dataset.loading = '';
    if (!stage.querySelector('.c-mviewer__loading')) {
      const ld = document.createElement('div');
      ld.className = 'c-mviewer__loading';
      ld.setAttribute('aria-hidden', 'true');
      const sp = document.createElement('span');
      sp.className = 'c-mviewer__spinner';
      ld.append(sp);
      stage.append(ld);
    }
    if (waitT) clearTimeout(waitT);
    waitT = setTimeout(() => { waitT = 0; if (el.dataset.loading !== undefined) { endBusy(); if (!fullSrc) reveal(); } }, VIEWER_WAIT_MS);
  };
  if (token) startBusy(token);
  stage.addEventListener('dragstart', (e) => e.preventDefault());

  /* The zoom: the scale s (1 to 4) and the move x, y in px, written as one transform. A new page and the close start
   * at 1. */
  const ZOOM_MAX = 4;
  const ZOOM_TAP = 2.5;   // a double tap goes to this and back
  const PAGE_GAP = 16;    // px between two photos, the same as --spacing-16
  const z = { s: 1, x: 0, y: 0 };
  const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f) => setTimeout(f, 16);
  const reducedMotion = () => { try { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  const rtl = () => document.documentElement.dir === 'rtl';
  const zoomed = () => z.s > 1.001;
  /* Below 1 too: the picture gives a little under two fingers. */
  const paintZoom = () => {
    img.style.transform = Math.abs(z.s - 1) > 0.001 || z.x || z.y ? 'translate3d(' + z.x.toFixed(1) + 'px, ' + z.y.toFixed(1) + 'px, 0) scale(' + z.s.toFixed(3) + ')' : '';
    if (zoomed()) stage.dataset.zoomed = ''; else delete stage.dataset.zoomed;
  };
  /* Without a transition: the new picture must not play the way back of the old one. */
  const resetZoom = () => {
    if (!zoomed() && !z.x && !z.y && !img.style.transform) return;
    z.s = 1; z.x = 0; z.y = 0;
    img.style.transition = 'none';
    paintZoom();
    try { getComputedStyle(img).transform; } catch (_) {}   // writes the jump before the transition comes back
    img.style.transition = '';
    img.style.willChange = '';
  };
  /* The place and size of the picture without its transform, and of the stage: read one time for each gesture. */
  const geo = () => {
    const ir = img.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    return { cx: ir.left + ir.width / 2 - z.x, cy: ir.top + ir.height / 2 - z.y, w: ir.width / z.s, h: ir.height / z.s,
      l: sr.left, t: sr.top, r: sr.right, b: sr.bottom };
  };
  /* How far the picture can move at a scale: until its edge meets the edge of the stage; a narrower one stays in the
   * middle. `give` = how much of the way beyond that still shows. */
  const bound = (v, s, c, size, lo, hi, give) => {
    const span = size * s;
    if (span <= hi - lo) return give ? v * give : 0;
    const min = hi - c - span / 2;
    const max = lo - c + span / 2;
    const k = Math.max(min, Math.min(max, v));
    return give ? k + (v - k) * give : k;
  };
  const rubberScale = (s) => (s > ZOOM_MAX ? ZOOM_MAX * Math.pow(s / ZOOM_MAX, 0.35) : s < 1 ? Math.pow(s, 0.35) : s);
  /* Zooms so that the point under the fingers stays where it is. */
  const zoomAt = (g, s1, px, py, give) => {
    const k = s1 / z.s;
    const x = (px - g.cx) - k * (px - g.cx - z.x);
    const y = (py - g.cy) - k * (py - g.cy - z.y);
    z.s = s1;
    z.x = bound(x, s1, g.cx, g.w, g.l, g.r, give);
    z.y = bound(y, s1, g.cy, g.h, g.t, g.b, give);
  };
  /* Back into the limits after a gesture; the transition in the stylesheet moves it. */
  const settleZoom = (g, px, py) => {
    const s1 = Math.max(1, Math.min(ZOOM_MAX, z.s));
    if (s1 <= 1.001) { z.s = 1; z.x = 0; z.y = 0; } else zoomAt(g, s1, px, py, 0);
    img.style.transition = '';
    paintZoom();
    img.style.willChange = '';   // only during a gesture
  };

  /* the neighbours and the large pictures that are kept */
  const keepNear = () => { for (const it of [...fullOf.keys()]) if (Math.abs(pages.indexOf(it) - at) > 1 || !pages.includes(it)) fullOf.delete(it); };
  const peerSrc = (i) => (i < 0 || i >= pages.length ? '' : fullOf.get(pages[i]) || pages[i].src || '');
  const refreshPeers = () => {
    for (const p of peers) {
      /* the next photo is on the left in a right-to-left page */
      const pos = rtl() ? -p.side : p.side;
      p.slide.style.transform = 'translate3d(calc(' + (pos < 0 ? '-100% - ' : '100% + ') + PAGE_GAP + 'px), 0, 0)';
      const u = peerSrc(at + p.side);
      if ((p.img.getAttribute('src') || '') !== u) { if (u) p.img.src = u; else p.img.removeAttribute('src'); }
      p.img.hidden = !u;
    }
  };

  /* below the photo: the caption, the small pictures, the actions */
  const caption = node('p', 'c-mviewer__caption'), strip = node('div', 'c-mviewer__strip u-scroll'), bar = node('div', 'c-mviewer__acts');
  caption.dir = 'auto';
  strip.setAttribute('role', 'group');
  strip.setAttribute('aria-label', strings.photos || 'Photos');
  const ofText = (i) => (strings.countOf || '{i} of {n}').split('{i}').join(String(i + 1)).split('{n}').join(String(pages.length));
  const acts = actions.map((a) => {
    const sign = node('span', 'c-mviewer__sign'), b = button('c-mviewer__act', '', sign, node('span', 'c-mviewer__word', a.word(strings)));
    sign.setAttribute('aria-hidden', 'true');
    b.dataset.act = a.id;
    b.addEventListener('click', () => a.run(item(), el, b));
    bar.append(b);
    return { a, b, sign };
  });
  el.append(node('div', 'c-mviewer__foot', caption, strip, bar));

  const centre = () => {   // brings the small picture of this photo into the middle of the row
    const b = strip.children[at];
    if (caption.scrollHeight > caption.clientHeight) caption.tabIndex = 0; else caption.removeAttribute('tabindex');   // a long caption scrolls, so the keys must reach it
    if (b && strip.scrollWidth > strip.clientWidth) strip.scrollLeft += b.getBoundingClientRect().left + b.offsetWidth / 2 - strip.getBoundingClientRect().left - strip.clientWidth / 2;
  };
  /* what belongs to the photo on screen */
  el.refresh = () => {
    const it = item(), h = (headOf && headOf(it)) || { name: it.alt || (kind === 'gif' ? 'GIF' : strings.image || 'Image') }, many = pages.length > 1;
    face.replaceChildren(...(h.face ? [h.face] : []));
    face.hidden = !h.face;
    name.textContent = h.name || '';
    line.textContent = h.line || '';
    count.textContent = many ? (h.line ? ' · ' : '') + ofText(at) : '';
    el.setAttribute('aria-label', [strings.image || 'Image', h.name, h.line, many ? ofText(at) : ''].filter(Boolean).join(', '));
    caption.textContent = (captionOf && captionOf(it)) || '';
    caption.hidden = !caption.textContent;
    for (const { a, b, sign } of acts) {
      const mark = (a.mark && a.mark(it)) || '';
      b.hidden = !a.shown(it);
      sign.replaceChildren(mark || icon(a.glyph, { size: 24 }));
      if (mark) b.setAttribute('aria-label', a.word(strings) + ', ' + mark); else b.removeAttribute('aria-label');
    }
    bar.hidden = acts.every(({ b }) => b.hidden);
    dots.hidden = !menu.some((m) => m.shown(it));
    strip.hidden = !many;
    const small = [...strip.children];
    if (small.length !== pages.length) {
      strip.replaceChildren(...pages.map((x) => {
        const pic = document.createElement('img'), b = button('c-mviewer__small', '', pic);
        pic.alt = '';
        pic.draggable = false;
        if (x.src) pic.src = x.src;
        b.addEventListener('click', () => turnPage(pages.indexOf(x)));
        return b;
      }));
    }
    [...strip.children].forEach((b, i) => {
      b.setAttribute('aria-label', ofText(i));
      if (i === at) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    centre();
  };
  const showPage = (i, quiet) => {
    if (i < 0 || i >= pages.length) return false;
    at = i;
    const it = item();
    resetZoom();   // a new page always starts at 1 : 1
    /* A picture that this view has already is there at once, without a ring. onPage runs all the same. */
    const cached = fullOf.get(it) || '';
    fullSrc = cached;
    thumbSrc = it.src || '';
    if (cached) { delete img.dataset.pending; img.src = cached; }
    else {
      img.dataset.pending = '';
      if (thumbSrc) img.src = thumbSrc; else img.removeAttribute('src');
    }
    delete el.dataset.failed;
    if (cached) { el._viewerToken = String(it.token); endBusy(); } else startBusy(String(it.token));
    keepNear();
    refreshPeers();
    el.refresh();
    if (!quiet && typeof onPage === 'function') onPage(it);
    return true;
  };
  if (paged) {
    el.addEventListener('keydown', (e) => {
      if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || topOverlayEl() !== el) return;   // a panel or a question over the photo has the keys
      e.preventDefault();
      turnPage(at + ((e.key === 'ArrowRight') !== rtl() ? 1 : -1));
    });
  }
  el.items = () => pages.slice();
  el.removeItem = (gone) => {
    const i = pages.findIndex((x) => String(x.id) === String(gone));
    if (i < 0) return;
    if (pages.length === 1) { el.close(); return; }
    if (i === at) clear();
    const shown = item();
    pages.splice(i, 1);
    if (i === at) { endSettle(); moveTrack(0); showPage(Math.min(at, pages.length - 1)); } else { at = pages.indexOf(shown); keepNear(); refreshPeers(); el.refresh(); }
    if (!el.contains(document.activeElement) && topOverlayEl() === el) el.focus({ preventScroll: true });   // the button that had the focus can be gone
  };

  /* A small panel at a button of this view; null closes it. */
  let panel = null;
  el.pop = (at0, content) => {
    if (panel) { const p = panel; panel = null; dismissOverlay(p); }
    if (!at0) return;
    const p = node('div', 'c-mviewer__pop', content), vr = el.getBoundingClientRect(), br = at0.getBoundingClientRect(), under = br.top < vr.top + vr.height / 2;
    p.dataset.under = under ? '1' : '0';
    panel = p;
    openOverlay(p, { host: el, lightDismiss: true, escDismiss: true, blurDismiss: true, onDismiss: () => { if (panel === p) panel = null; at0.setAttribute('aria-expanded', 'false'); } });
    const veil = p.previousElementSibling;
    if (veil && veil.classList.contains('c-scrim')) veil.dataset.dtClear = '';
    at0.setAttribute('aria-expanded', 'true');
    const w = p.offsetWidth, mid = br.left + br.width / 2 - vr.left;
    p.style.left = Math.round(Math.max(8, Math.min(vr.width - w - 8, mid - w / 2))) + 'px';
    p.style[under ? 'top' : 'bottom'] = Math.round(under ? br.bottom - vr.top : vr.bottom - br.top) + 4 + 'px';
  };
  /* what stands over this photo goes first: it was about this photo */
  const clear = () => { for (let top = topOverlayEl(); top && top !== el && el.contains(top); top = topOverlayEl()) dismissOverlay(top, { instant: true }); };
  el.close = () => { clear(); dismissOverlay(el); };

  /* The end of a page turn: the new page counts at once, and the track slides to its place. With reduced motion it
   * is there at once. A new press ends the slide. */
  let settleT = 0;
  const moveTrack = (px) => { if (track) track.style.transform = px ? 'translate3d(' + px.toFixed(1) + 'px, 0, 0)' : ''; };
  const endSettle = () => {
    if (settleT) { clearTimeout(settleT); settleT = 0; }
    if (track) { delete track.dataset.settle; track.style.willChange = ''; }
  };
  const settleTrack = (fromPx) => {
    if (!track) return;
    endSettle();
    if (!fromPx || reducedMotion()) { moveTrack(0); return; }
    moveTrack(fromPx);
    try { getComputedStyle(track).transform; } catch (_) {}   // writes the start before the transition is on
    track.style.willChange = 'transform';
    track.dataset.settle = '';
    moveTrack(0);
    settleT = setTimeout(endSettle, 600);   // a hidden page never tells the end of a transition
  };
  if (track) track.addEventListener('transitionend', (e) => { if (e.target === track) endSettle(); });
  const pageW = () => { const w = stage.getBoundingClientRect().width; return w > 0 ? w : (window.innerWidth || 0); };
  /* Turns to page i from a place of the track: 0 for the buttons and the keys, else where the finger let go. */
  const turnPage = (i, off = 0) => {
    const from = at;
    if (i === at || !showPage(i)) { settleTrack(off); return false; }
    settleTrack(off + (i - from) * (rtl() ? -1 : 1) * (pageW() + PAGE_GAP));   // the same picture stays under the finger
    return true;
  };

  // A swipe up or down closes: the picture goes with the finger and the view fades; below this way it springs back.
  const DISMISS_PX = 80;
  const TAP_PX = 10;   // less than this is a tap
  /* The second press of a double click that opened the view must not close it: a tap closes only after the fade, and
   * never as the second of two. */
  const TAP_CLOSE_AFTER_MS = 350;
  const openedAt = performance.now();
  const tapCloseReady = () => performance.now() - openedAt >= TAP_CLOSE_AFTER_MS;
  /* One finger at scale 1: a tap, a page turn sideways, or the swipe that closes. One finger on a zoomed picture
   * moves it. Two fingers zoom. The first TAP_PX decide. A move only notes its numbers; one frame writes them. */
  const FLICK_PX_MS = 0.3;   // a release that is faster turns the page
  const PAGE_FRAC = 0.35;    // or a way longer than this part of the width
  const EDGE_GIVE = 0.3;     // how much shows beyond the first and last photo
  const DOUBLE_TAP_MS = 350;
  const DOUBLE_TAP_PX = 30;
  let startY = 0;
  let startX = 0;
  let dragX = 0;
  let dragY = 0;
  let downOnImg = false;
  let lastDownAt = openedAt;   // the first press of a double click opened this view, so the next one can be its second
  let secondOfPair = false;   // a pointer event does not tell that it is the second click
  const pts = new Map();   // the pointers that are down → { x, y }
  let mode = '';           // '' | 'press' (not moved yet) | 'x' page | 'y' close | 'pan' | 'pinch' | 'rest' (one finger left after two, at scale 1)
  let g0 = null;           // geo() at the start
  let z0 = null;           // the zoom at the start
  let pinch0 = null;       // { d, mx, my } at the start of two fingers
  let samples = [];        // [time, x] of a page turn, for its speed
  let lastTap = null;      // the last tap, for a double tap
  let frameQ = false;
  const edgeOff = (dx) => {
    const t = at + (((dx < 0) !== rtl()) ? 1 : -1);
    return t < 0 || t >= pages.length ? dx * EDGE_GIVE : dx;
  };
  const midOf = () => { const [a, b] = [...pts.values()]; return { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
  const paintDrag = () => {
    frameQ = false;
    if (mode === 'x') moveTrack(edgeOff(dragX));
    else if (mode === 'y') {
      if (Math.abs(dragY) >= TAP_PX) el.style.transition = 'none';  // only a real move ends the fade of the opening
      img.style.transform = 'translate3d(0, ' + dragY + 'px, 0)';
      el.style.opacity = String(Math.max(0.4, 1 - Math.abs(dragY) / 320));
    } else if (mode === 'pan') {
      z.x = bound(z0.x + dragX, z.s, g0.cx, g0.w, g0.l, g0.r, EDGE_GIVE);
      z.y = bound(z0.y + dragY, z.s, g0.cy, g0.h, g0.t, g0.b, EDGE_GIVE);
      paintZoom();
    } else if (mode === 'pinch' && pts.size === 2) {
      const m = midOf();
      const s1 = rubberScale(z0.s * m.d / pinch0.d);
      const k = s1 / z0.s;
      z.s = s1;
      z.x = bound((m.mx - g0.cx) - k * (pinch0.mx - g0.cx - z0.x), s1, g0.cx, g0.w, g0.l, g0.r, EDGE_GIVE);
      z.y = bound((m.my - g0.cy) - k * (pinch0.my - g0.cy - z0.y), s1, g0.cy, g0.h, g0.t, g0.b, EDGE_GIVE);
      paintZoom();
    }
  };
  const queue = () => { if (!frameQ) { frameQ = true; raf(paintDrag); } };
  /* A second finger ends a page turn or a close that is under way. */
  const startPinch = () => {
    if (mode === 'x') settleTrack(edgeOff(dragX));
    if (mode === 'y') { el.style.transition = ''; el.style.opacity = ''; }
    mode = 'pinch';
    lastTap = null;
    img.style.transition = 'none';
    img.style.willChange = 'transform';
    paintZoom();
    g0 = geo();
    z0 = { s: z.s, x: z.x, y: z.y };
    pinch0 = midOf();
  };
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (e.isPrimary) pts.clear();   // a new touch: nothing old counts
    if (pts.size >= 2) return;      // a third finger does not count
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    if (pts.size === 2) { startPinch(); return; }
    startY = e.clientY;
    startX = e.clientX;
    dragX = 0;
    dragY = 0;
    downOnImg = e.target === img;   // where the press began; the later events all come to the stage
    const now = performance.now();
    secondOfPair = now - lastDownAt < 500;
    lastDownAt = now;
    img.style.transition = 'none'; // the picture must follow the finger at once
    endSettle();
    moveTrack(0);
    mode = 'press';
    samples = [[now, e.clientX]];
  });
  stage.addEventListener('pointermove', (e) => {
    const p = mode ? pts.get(e.pointerId) : null;
    if (!p) return;
    p.x = e.clientX;
    p.y = e.clientY;
    if (mode === 'pinch') { queue(); return; }
    if (mode === 'rest') return;
    dragY = e.clientY - startY;
    dragX = e.clientX - startX;
    if (mode === 'press') {
      if (Math.hypot(dragX, dragY) < TAP_PX) return;
      lastTap = null;
      if (zoomed()) { mode = 'pan'; g0 = geo(); z0 = { s: z.s, x: z.x, y: z.y }; img.style.willChange = 'transform'; }
      else if (track && Math.abs(dragX) > Math.abs(dragY)) { mode = 'x'; track.style.willChange = 'transform'; }   // a page turn
      else { mode = 'y'; img.style.willChange = 'transform'; }
    }
    if (mode === 'x') { samples.push([performance.now(), e.clientX]); if (samples.length > 16) samples.shift(); }
    queue();
  });
  const endDrag = (e) => {
    if (!mode || !pts.has(e.pointerId)) return;
    if (frameQ) paintDrag();   // the last move counts before the release decides
    const up = e.type === 'pointerup';
    if (mode === 'pinch' || mode === 'rest') {
      if (mode === 'pinch') { const m = midOf(); settleZoom(g0, m.mx, m.my); }   // back into the limits, around the fingers
      pts.delete(e.pointerId);
      lastTap = null;
      if (pts.size === 1 && zoomed()) {   // the finger that is left moves the picture from where it is
        const [p] = [...pts.values()];
        mode = 'pan'; startX = p.x; startY = p.y; dragX = 0; dragY = 0;
        img.style.transition = 'none';
        g0 = geo(); z0 = { s: z.s, x: z.x, y: z.y };
      } else mode = pts.size ? 'rest' : '';
      return;
    }
    pts.delete(e.pointerId);
    const m = mode;
    mode = '';
    if (m === 'pan') { settleZoom(g0, e.clientX, e.clientY); return; }   // back into the limits
    img.style.willChange = '';
    if (m === 'x') {
      /* A quick release or a long way turns the page; else, and past the first or last photo, the track springs
       * back. */
      const now = performance.now();
      samples.push([now, e.clientX]);
      const win = samples.filter((s) => now - s[0] <= 100);
      const v = win.length >= 2 ? (win[win.length - 1][1] - win[0][1]) / Math.max(1, win[win.length - 1][0] - win[0][0]) : 0;
      const t = at + (((dragX < 0) !== rtl()) ? 1 : -1);
      const go = up && t >= 0 && t < pages.length
        && (Math.abs(dragX) > PAGE_FRAC * pageW() || (Math.abs(v) >= FLICK_PX_MS && Math.sign(v) === Math.sign(dragX)));
      img.style.transition = '';
      if (go) turnPage(t, edgeOff(dragX)); else settleTrack(edgeOff(dragX));
      return;
    }
    if (m === 'press') {
      img.style.transition = '';
      /* A double tap on the picture zooms in at that point, or back. */
      if (up && downOnImg) {
        const now = performance.now();
        if (lastTap && now - lastTap.t < DOUBLE_TAP_MS && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < DOUBLE_TAP_PX) {
          lastTap = null;
          if (zoomed()) { z.s = 1; z.x = 0; z.y = 0; } else zoomAt(geo(), ZOOM_TAP, e.clientX, e.clientY, 0);
          paintZoom();
          return;
        }
        lastTap = { t: now, x: e.clientX, y: e.clientY };
      } else lastTap = null;
      /* A tap beside the picture closes. */
      if (up && !downOnImg && !secondOfPair && tapCloseReady()) el.close();
      return;
    }
    if (m === 'y') {
      const past = Math.abs(dragY) > DISMISS_PX && Math.abs(dragY) >= Math.abs(dragX);
      img.style.transition = ''; // it springs back
      el.style.transition = '';  // the view fades out from where the finger left it
      if (past) {
        dismissOverlay(el);
        el.style.opacity = '';   // after data-open is gone, so that it fades from there
      } else {
        img.style.transform = '';
        el.style.opacity = '';
      }
    }
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  /* On a computer: ctrl and the wheel zoom at the pointer, which is also how a touchpad sends two fingers; a plain
   * wheel moves a zoomed picture, and does nothing at scale 1. */
  let wheelG = null;
  let wheelAt = 0;
  let wheelQ = false;
  let wheelT = 0;
  stage.addEventListener('wheel', (e) => {
    if (!e.ctrlKey && !zoomed()) return;
    e.preventDefault();
    if (mode) return;   // a pointer has the picture
    const now = performance.now();
    if (!wheelG || now - wheelAt > 200) wheelG = geo();
    wheelAt = now;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    img.style.transition = 'none';
    if (e.ctrlKey) {
      const s1 = Math.max(1, Math.min(ZOOM_MAX, z.s * Math.exp(-e.deltaY * unit * 0.01)));
      if (s1 <= 1.001) { z.s = 1; z.x = 0; z.y = 0; } else zoomAt(wheelG, s1, e.clientX, e.clientY, 0);
    } else {
      z.x = bound(z.x - e.deltaX * unit, z.s, wheelG.cx, wheelG.w, wheelG.l, wheelG.r, 0);
      z.y = bound(z.y - e.deltaY * unit, z.s, wheelG.cy, wheelG.h, wheelG.t, wheelG.b, 0);
    }
    if (!wheelQ) { wheelQ = true; raf(() => { wheelQ = false; paintZoom(); }); }
    if (wheelT) clearTimeout(wheelT);
    wheelT = setTimeout(() => { wheelT = 0; if (!mode) img.style.transition = ''; }, 200);
  }, { passive: false });
  /* The touchpad of a Mac sends gesture events instead. iOS sends them beside the touch itself, so they count only
   * when no pointer is down. */
  let gest = null;
  stage.addEventListener('gesturestart', (e) => {
    e.preventDefault();
    if (mode || pts.size) return;
    img.style.transition = 'none';
    gest = { s: z.s, g: geo() };
  });
  stage.addEventListener('gesturechange', (e) => {
    e.preventDefault();
    if (!gest || mode || pts.size) return;
    const s1 = Math.max(1, Math.min(ZOOM_MAX, gest.s * (Number(e.scale) || 1)));
    if (s1 <= 1.001) { z.s = 1; z.x = 0; z.y = 0; } else zoomAt(gest.g, s1, e.clientX, e.clientY, 0);
    if (!wheelQ) { wheelQ = true; raf(() => { wheelQ = false; paintZoom(); }); }
  });
  stage.addEventListener('gestureend', (e) => {
    e.preventDefault();
    if (!gest) return;
    gest = null;
    img.style.transition = '';
  });
  /* Every way out ends the clock and takes the view off the list, so that nothing finds a closed one. A zoomed
   * picture fades where it is. */
  const onClosed = () => {
    if (waitT) { clearTimeout(waitT); waitT = 0; }
    openViewers.delete(el);
    if (onClose) onClose(item());
  };
  /* The dark layer closes nothing: the view covers it, and a tap beside the photo is heard above. */
  setOverlayOpts(el, { host, lightDismiss: false, escDismiss: true, onDismiss: onClosed });
  if (paged) showPage(at, true); else el.refresh();
  openViewers.add(el);
  openOverlay(el);
  centre();
  /* its dark layer goes at the speed of the view (overlay.css) */
  const sc = el.previousElementSibling;
  if (sc && sc.classList && sc.classList.contains('c-scrim')) sc.dataset.mviewer = '';
  return el;
}
