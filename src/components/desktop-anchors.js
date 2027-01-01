/** Where a menu stands. The overlay itself (the dark layer, the focus, Esc) stays what it is: here a sheet only gets
 * a mark and a place.
 * attachContextMenuAnchors({ host, rows }) → detach(), for a desktop: a right click on a row is remembered, and the
 * next menu that opens within CTX_FRESH_MS stands there, above the row if it fits, else below; its row is marked
 * ([data-dt-ctx-source]). A menu that opens another way stands in the middle.
 * anchorSheetAbove(sheet, trigger, { host, width }), for a desktop: a sheet that rises from a button.
 * anchorSheetToRow(sheet, row, { host, align, width }), for a phone: the menu stands at the row instead of at the
 * foot, above it if it fits, so it never covers what it acts on. Without a measure it stays at the foot. */
import { isOverlayOpen } from './overlay.js';   // a menu that closes is not moved

export function isDesktopPresentation() {
  return document.documentElement.hasAttribute('data-desktop');
}

const CTX_FRESH_MS = 600;   // only a menu right after the click
const CTX_MENU_W = 300;     // the width of a menu

/* A menu at its row has no dark layer: the menu and the marked row say enough. The layer stays in the page, without
 * a colour, because it catches the click outside. */
/* The menu of a mini app uses this on a phone too. The menus of a message and of a chat keep their dark layer there. */
export function clearScrimFor(sheet) {
  const prev = sheet.previousElementSibling;
  if (prev && prev.classList && prev.classList.contains('c-scrim')) prev.dataset.dtClear = '';
}

export function attachContextMenuAnchors({ host = document.body, rows = '.c-bubble-row, .c-chatlist-item' } = {}) {
  if (!isDesktopPresentation()) return () => {};
  let ctx = null;    // { x, y, row, at } of the last right click
  let open = null;   // { sheet, row } that is open

  const onCtx = (e) => {
    const row = e.target.closest(rows);
    if (row) ctx = { x: e.clientX, y: e.clientY, row, at: Date.now(), button: buttonAt(row, e.clientX, e.clientY) };
  };
  host.addEventListener('contextmenu', onCtx, true);

  const mo = new MutationObserver((muts) => {
    for (const m of muts) {
      for (const n of m.removedNodes) {
        if (open && n === open.sheet) {
          delete open.row.dataset.dtCtxSource;
          open = null;
        }
      }
      for (const n of m.addedNodes) {
        if (!n.classList || !n.classList.contains('c-sheet')
          || !n.querySelector || !n.querySelector('.c-msgmenu')) continue;
        if (!ctx || Date.now() - ctx.at > CTX_FRESH_MS) continue;   // not from a click: in the middle
        n.dataset.dtAnchor = 'menu';
        clearScrimFor(n);                                           // no dark layer
        const fr = host.getBoundingClientRect();
        const rr = ctx.row.getBoundingClientRect();
        n.style.width = CTX_MENU_W + 'px';
        n.style.left = Math.round(Math.max(8, Math.min(ctx.x - fr.left, (fr.width || 1e4) - CTX_MENU_W - 8))) + 'px';
        /* The height: above the row, else below it, so that the menu does not cover what it acts on. A message that is taller than the
         * window, or that leaves no room above and below, has its menu at the height of the pointer, beside it (beside the three dots
         * when they opened it). Another row with no room has its menu at the lower edge. Always inside the window.
         * The menu is measured after its width is set: the width decides how its lines wrap, and so its height. A menu that cannot be
         * measured (a page without layout) goes below the row. */
        const gap = 4, minTop = 8;
        const mh = n.offsetHeight || 0;
        const maxTop = (fr.height || 1e4) - 8 - mh;
        const above = (rr.height ? rr.top : ctx.y) - fr.top - gap - mh;
        const below = (rr.height ? rr.bottom : ctx.y) - fr.top + gap;
        const noRoom = mh > 0 && above < minTop && below > maxTop;
        const atPointer = mh > 0 && ctx.row.classList.contains('c-bubble-row') && (noRoom || rr.height > fr.height);
        const spot = ctx.button || (atPointer ? { left: ctx.x, right: ctx.x, top: ctx.y, bottom: ctx.y } : null);
        const wanted = atPointer ? Math.min(maxTop, spot.top - fr.top) : noRoom ? maxTop : mh && above >= minTop ? above : below;
        const ctxTop = Math.round(Math.max(minTop, wanted));
        n.style.top = ctxTop + 'px';
        if (spot) clearOf(n, spot, fr, ctxTop, mh);
        ctx.row.dataset.dtCtxSource = '';
        open = { sheet: n, row: ctx.row };
        ctx = null;
      }
    }
  });
  mo.observe(host, { childList: true });

  return () => {
    host.removeEventListener('contextmenu', onCtx, true);
    mo.disconnect();
    if (open) { delete open.row.dataset.dtCtxSource; open = null; }
  };
}

/** The rect of the row's three dots when the point is on them (they open the menu with a contextmenu at their middle), else null. */
function buttonAt(row, x, y) {
  const b = row.querySelector(':scope > .c-bubble-row__more');
  const r = b && b.getBoundingClientRect();
  return r && r.width && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom ? r : null;
}
/* Moves the menu beside what opened it, so that a second click at the same place closes it and does not hit one of
 * its lines. To the side with room; in a narrow column above or below, where it scrolls. */
function clearOf(menu, spot, fr, top, height) {
  const b = { l: spot.left - fr.left, r: spot.right - fr.left, t: spot.top - fr.top, b: spot.bottom - fr.top };
  const left = parseFloat(menu.style.left) || 0, w = menu.offsetWidth || CTX_MENU_W, gap = 8;
  if (top > b.b || top + height < b.t || left > b.r || left + w < b.l) return;
  const sides = [b.l - gap - w, b.r + gap].filter((x) => x >= gap && x + w <= fr.width - gap);
  if (sides.length) {
    menu.style.left = Math.round(sides.reduce((a, x) => (Math.abs(x - left) < Math.abs(a - left) ? x : a))) + 'px';
    return;
  }
  const above = b.t - 2 * gap, below = fr.height - b.b - 2 * gap, room = Math.max(above, below);
  menu.style.maxHeight = Math.floor(room) + 'px';
  menu.style.top = Math.round(above >= below ? b.t - gap - Math.min(height, room) : b.b + gap) + 'px';
}

const M_MENU_W = 300;   // the same width as on a desktop
const M_GAP = 8;

export function anchorSheetToRow(sheet, row, { host = document.body, align = null, width = M_MENU_W, gap = M_GAP, address = '' } = {}) {
  if (isDesktopPresentation() || !sheet || !row) return sheet;
  const fr = host.getBoundingClientRect();
  /* The row can have been built again during the long press; an element that is gone measures 0. So the row of NOW
   * is looked for, by its address. Not the old place: the list may stand in another order, and the menu would stand
   * at another chat. Without a row the menu stays at the foot. */
  let target = row;
  if (!row.isConnected && address) {
    try {
      const live = document.querySelector('.c-chatlist-item[data-address="' + CSS.escape(String(address)) + '"]');
      if (live) target = live;
    } catch (e) { /* no CSS.escape or an odd address: at the foot */ }
  }
  const rr0 = target.getBoundingClientRect();
  if (!fr.width || !rr0.height) return sheet;   // no measure: at the foot
  /* without a transition, else it would slide up from the foot */
  sheet.style.transition = 'none';
  sheet.dataset.mAnchor = '';
  /* the dark layer moves like the menu (overlay.css) */
  const scrimEl = sheet.previousElementSibling;
  if (scrimEl && scrimEl.classList && scrimEl.classList.contains('c-scrim')) scrimEl.dataset.mAnchorScrim = '';
  /* The place is worked out anew at each change of the window while the menu is open. On Android a long press can
   * close the keyboard: the window grows, all rows move, and the menu must go along. */
  const w = Math.min(width, fr.width - 2 * M_GAP);
  sheet.style.width = w + 'px';

  const place = () => {
    const host2 = host.getBoundingClientRect();
    const rr = target.getBoundingClientRect();
    if (!host2.width || !rr.height) return;
  // In line with the BUBBLE, if given, else with the row; always inside the window.
    const ar = (align && align.getBoundingClientRect) ? align.getBoundingClientRect() : rr;
    sheet.style.left = Math.round(Math.max(M_GAP, Math.min(ar.left - host2.left, host2.width - w - M_GAP))) + 'px';
  /* The free area without the system bars. --safe-top is an unregistered property: its computed value is the text of
   * the formula and no number. So a hidden element takes it as its padding, and that is read back. */
  const resolvePx = (expr) => {
    try {
      const probe = document.createElement('div');
      probe.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;padding-top:' + expr;
      // in the root element, where no observer of the page sees it
      document.documentElement.append(probe);
      const v = parseFloat(getComputedStyle(probe).paddingTop) || 0;
      probe.remove();
      return v;
    } catch (e) { return 0; }
  };
    const safeTop = Math.max(0, resolvePx('var(--safe-top, 0px)') - Math.max(0, host2.top));
    const winH = (window.innerHeight || host2.height);
    const safeBottom = Math.max(0, resolvePx('var(--safe-bottom, 0px)') - Math.max(0, winH - host2.bottom));
    const minTop = safeTop + M_GAP;
    let maxBottom = host2.height - M_GAP - safeBottom;
    /* The keyboard can be up. Android makes the window smaller, iOS does not and covers its lower part: the visual
     * viewport is right on both. */
    let vvCapped = false;
    try {
      const vv = window.visualViewport;
      if (vv && vv.height > 0) {
        const vvBottom = vv.offsetTop + vv.height - host2.top - M_GAP;
        if (vvBottom < maxBottom) { maxBottom = vvBottom; vvCapped = true; }
      }
    } catch (e) { /* none: the window counts */ }
    /* A menu that is higher than the room above the keyboard gets that height and scrolls; else its last lines could
     * not be reached. */
    if (vvCapped) sheet.style.maxHeight = Math.max(120, maxBottom - minTop) + 'px';
    else sheet.style.removeProperty('max-height');
  // Measured after the width and the largest height are set, because both change how high it is. offsetHeight does not
  // see the transform.
    const h = sheet.offsetHeight || 0;
    const above = rr.top - host2.top - gap - h;
    let top;
    if (above >= minTop) {
      top = above;                                 // above the row, if it fits
    } else {
      top = rr.bottom - host2.top + gap;           // below
      if (top + h > maxBottom) {
        top = Math.max(minTop, maxBottom - h);     // no room: inside the free area
      }
    }
    sheet.style.top = Math.round(top) + 'px';
    /* it grows from the message: the origin is the middle of the bubble, at the edge that faces it */
    const sheetLeft = parseFloat(sheet.style.left) || 0;
    const originX = Math.max(16, Math.min(w - 16, (ar.left - host2.left) + ar.width / 2 - sheetLeft));
    const menuAbove = top + h <= rr.top - host2.top;
    sheet.style.transformOrigin = Math.round(originX) + 'px ' + (menuAbove ? '100%' : '0%');
  };

  place();
  void sheet.offsetHeight;                 // the start state must be there first
  sheet.style.removeProperty('transition'); // then the transition comes back
  /* The listeners must go with the sheet. An observer on its parent sees it leave. The test in the handler stays as
   * well: it catches a sheet that goes together with a parent, which the observer does not see. Without the observer
   * every menu would leave two listeners and its elements behind. */
  let detached = false;
  let goneObs = null;
  const presented = isOverlayOpen(sheet);   // each caller opens first and then calls this
  const detach = () => {
    if (detached) return;
    detached = true;
    try { window.removeEventListener('resize', reflow); } catch (e) {}
    try { if (window.visualViewport) window.visualViewport.removeEventListener('resize', reflow); } catch (e) {}
    try { if (window.visualViewport) window.visualViewport.removeEventListener('scroll', reflow); } catch (e) {}
    try { if (goneObs) goneObs.disconnect(); } catch (e) {}
    goneObs = null;
  };
  const reflow = () => {
    if (!sheet.isConnected) {
      detach();
      return;
    }
    if (presented && !isOverlayOpen(sheet)) return;   // a menu that closes does not move when the keyboard comes back
    place();
  };
  try { window.addEventListener('resize', reflow); } catch (e) {}
  try { if (window.visualViewport) window.visualViewport.addEventListener('resize', reflow); } catch (e) {}
  try { if (window.visualViewport) window.visualViewport.addEventListener('scroll', reflow); } catch (e) {}   // iOS moves the page without changing its size
  try {
    goneObs = new MutationObserver(() => { if (!sheet.isConnected) detach(); });
    goneObs.observe(sheet.parentNode, { childList: true });
  } catch (e) { goneObs = null; }   // no observer or no parent: the test in the handler does it
  /* The observer watches the parent of now: a caller that moves an open sheet to another parent must come here
   * again. None does today. */
  /* When the list is built again under an open menu, the menu keeps its place: it still acts on the right message. */
  return sheet;
}

export function anchorSheetAbove(sheet, trigger, { host = document.body, width = 380 } = {}) {
  if (!isDesktopPresentation() || !sheet || !trigger) return sheet;
  sheet.dataset.dtAnchor = 'up';
  clearScrimFor(sheet);                                             // no dark layer
  const fr = host.getBoundingClientRect();
  const r = trigger.getBoundingClientRect();
  sheet.style.left = Math.max(8, r.left - fr.left) + 'px';
  sheet.style.top = 'auto';
  sheet.style.bottom = Math.max(8, (fr.bottom || 0) - r.top + 8) + 'px';
  sheet.style.width = width + 'px';
  return sheet;
}
