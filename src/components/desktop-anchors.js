/**
 * Desktop overlay anchoring (Batch C, #256 M6) — the desktop demo's PROVEN
 * recipe (desktop.html:1127-1162 context menus · :1244-1258 attach popover)
 * promoted to a shared component so the production shells get the same
 * grammar without forking the demo layer.
 *
 * PRESENTATION-ONLY: the #56 overlay stack / host / dismissal grammar and the
 * #205 a11y wiring (focus trap, focus restore, Esc, scrim) are untouched — we
 * only TAG ([data-dt-anchor]) and inline-POSITION a sheet the moment it mounts;
 * overlay.css's :root[data-desktop] block carries the visual variants. The
 * money sheet's locks are JS-side (lightDismiss/escDismiss) and unaffected.
 *
 * Everything NO-OPS when :root[data-desktop] is absent — mobile untouched.
 *
 * attachContextMenuAnchors({ host, rows }) → detach()
 *   Right-click (contextmenu) on an element matching `rows` records the
 *   pointer; the NEXT `.c-sheet` mounting into `host` that contains a
 *   `.c-msgmenu` (message menu AND chats-row menu both use it) within 600ms is
 *   tagged [data-dt-anchor="menu"], positioned at the pointer horizontally and
 *   ABOVE the source row when it fits (#589 — else below, else clamped; the
 *   same rule the mobile path has carried since #557 4.1, so a menu never
 *   covers what it acts on), and the source row highlights ([data-dt-ctx-source]) until
 *   the sheet leaves the DOM. A menu opened any OTHER way (long-press,
 *   keyboard) has no recent contextmenu → presents as the centered dialog,
 *   deliberately (the demo's 600ms rule).
 *
 * anchorSheetAbove(sheet, trigger, { host, width }) → sheet
 *   Tags an already-open sheet as [data-dt-anchor="up"] — a popover rising
 *   from a trigger (the composer ⊕ attach grid), left-aligned with it.
 *
 * anchorSheetToRow(sheet, row, { host, align, width }) → sheet
 *   ★ Batch E (a) (#557, Damir 2026-08-22) — the MOBILE half of this module.
 *   The message menu and the chats-row menu present as an ANCHORED DROPDOWN
 *   near the pressed row instead of a bottom sheet. Placement prefers ABOVE
 *   the row, so the menu can never cover the message it acts on — the 4.1
 *   fix, structural. No room above → below; neither → clamped. The overlay
 *   machinery (scrim · focus trap · Esc · stack) is untouched: this only
 *   TAGS ([data-m-anchor]) and inline-positions the open sheet, exactly the
 *   desktop recipe's contract. No-ops ON desktop (the #268 grammar owns it)
 *   and when a rect cannot be measured (jsdom, detached hosts) — those keep
 *   the bottom sheet.
 */
import { isOverlayOpen } from './overlay.js';   // ★ #1071: a CLOSING menu is not re-placed

export function isDesktopPresentation() {
  return document.documentElement.hasAttribute('data-desktop');
}

const CTX_FRESH_MS = 600;   // demo rule: only a just-right-clicked menu anchors
const CTX_MENU_W = 300;     // demo dropdown width (desktop.html:1150)

/* Damir 2026-07-12 (#268): desktop CONTEXTUAL menus (right-click dropdown ·
 * composer ⊕ popover) carry NO backdrop wash — the anchored menu + the source
 * highlight are the affordance; a full-viewport dim reads modal. The scrim
 * ELEMENT stays (outside-click dismissal, the #56 stack/a11y grammar, Esc —
 * all untouched): overlay.js mounts it as the sheet's previous sibling, we
 * only TAG it and overlay.css makes it transparent. Centered dialogs/modals
 * keep their wash. */
/* ★ Session K (#757 ①, Damir on the rendered apps dropdown: "shouldn't dim at all, just the
   menu next to the app"): exported, and the overlay.css rule is presentation-INDEPENDENT
   now — a caller that anchors a menu to its source on mobile can clear the wash the same
   way. Only the apps ⋯ menu asks today; the message + chats-row menus keep their mobile
   scrim + row lift (#506②, his earlier ruling). */
export function clearScrimFor(sheet) {
  const prev = sheet.previousElementSibling;
  if (prev && prev.classList && prev.classList.contains('c-scrim')) prev.dataset.dtClear = '';
}

export function attachContextMenuAnchors({ host = document.body, rows = '.c-bubble-row, .c-chatlist-item' } = {}) {
  if (!isDesktopPresentation()) return () => {};
  let ctx = null;    // { x, y, row, at } — recorded at contextmenu time (capture)
  let open = null;   // { sheet, row } — the open dropdown + its highlighted source row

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
        if (!ctx || Date.now() - ctx.at > CTX_FRESH_MS) continue;   // not pointer-opened → centered dialog
        n.dataset.dtAnchor = 'menu';
        clearScrimFor(n);                                           // #268: no backdrop wash on anchored menus
        const fr = host.getBoundingClientRect();
        const rr = ctx.row.getBoundingClientRect();
        n.style.width = CTX_MENU_W + 'px';
        n.style.left = Math.round(Math.max(8, Math.min(ctx.x - fr.left, (fr.width || 1e4) - CTX_MENU_W - 8))) + 'px';
        /* ★★ #589 (Damir F5 2026-08-26): "the desktop right-click menu often covers
         * the selected row". It did — this always dropped from the row's BOTTOM edge
         * and never flipped, so on any row in the lower half of the window the menu
         * opened over the rows below and, once clamped, over the source row itself.
         * The clamp was the tell: `fr.height - 420` is a GUESSED menu height, and a
         * menu taller or shorter than 420 was placed wrong in opposite directions.
         *
         * The MOBILE path (anchorSheetToRow, below) has preferred ABOVE since #557
         * 4.1 precisely so a menu can never cover what it acts on. Same rule here,
         * measured rather than guessed. The horizontal anchor is unchanged — the
         * pointer, which is the desktop convention.
         *
         * ⚠ Measure AFTER the width lands: the width is what decides how the labels
         * wrap, and the wrap is what decides the height. Measuring first would size
         * the flip against a box this function is about to change. */
        const CTX_GAP = 4;
        const mh = n.offsetHeight || 0;
        const rowTop = rr.height ? rr.top : ctx.y;
        const rowBottom = rr.height ? rr.bottom : ctx.y;
        const minTop = 8;
        const maxBottom = (fr.height || 1e4) - 8;
        const aboveTop = rowTop - fr.top - CTX_GAP - mh;
        let ctxTop;
        if (mh && aboveTop >= minTop) {
          ctxTop = aboveTop;                                  // preferred: ABOVE the source row
        } else {
          ctxTop = rowBottom - fr.top + CTX_GAP;              // below
          /* ⚠ An unmeasurable menu takes the below-placement with NO upper clamp — which
             is NOT what the old line did (it clamped unconditionally at a guessed
             `fr.height - 420`). It is unreachable in a browser: at this point the sheet
             is appended, sized, and only `opacity: 0`, never `display: none`, so
             offsetHeight is a real box. jsdom reports 0 for everything, and there every
             branch collapses to `minTop` anyway. Stated so it is not read as a promise. */
          if (mh && ctxTop + mh > maxBottom) ctxTop = Math.max(minTop, maxBottom - mh);
        }
        ctxTop = Math.round(Math.max(minTop, ctxTop));
        n.style.top = ctxTop + 'px';
        if (ctx.button) clearOfButton(n, ctx.button, fr, ctxTop, mh);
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
/* Beside a message that is taller than the free room the menu is clamped into the window, and there it could stand on the button that
   opened it: a second click would run a line of the menu. It goes to the side of the button with room for it; in a pane too narrow for
   that, above or below the button, where it scrolls. */
function clearOfButton(menu, button, fr, top, height) {
  const b = { l: button.left - fr.left, r: button.right - fr.left, t: button.top - fr.top, b: button.bottom - fr.top };
  const left = parseFloat(menu.style.left) || 0, w = menu.offsetWidth || CTX_MENU_W, gap = 8;
  if (top >= b.b || top + height <= b.t || left >= b.r || left + w <= b.l) return;
  const sides = [b.l - gap - w, b.r + gap].filter((x) => x >= gap && x + w <= fr.width - gap);
  if (sides.length) {
    menu.style.left = Math.round(sides.reduce((a, x) => (Math.abs(x - left) < Math.abs(a - left) ? x : a))) + 'px';
    return;
  }
  const above = b.t - 2 * gap, below = fr.height - b.b - 2 * gap, room = Math.max(above, below);
  menu.style.maxHeight = Math.floor(room) + 'px';
  menu.style.top = Math.round(above >= below ? b.t - gap - Math.min(height, room) : b.b + gap) + 'px';
}

const M_MENU_W = 300;   // the desktop dropdown width (CTX_MENU_W) — one menu metric, two presentations
const M_GAP = 8;

export function anchorSheetToRow(sheet, row, { host = document.body, align = null, width = M_MENU_W, gap = M_GAP, address = '' } = {}) {
  if (isDesktopPresentation() || !sheet || !row) return sheet;
  const fr = host.getBoundingClientRect();
  /* ★★ #587 (Damir): "I restored and the FIRST long press opened the bottom sheet, every
   * next one opens the dropdown."
   *
   * His log explains it with no FE line in it at all: right after a restore the chats list
   * flushes repeatedly — `[RESTOREDIAG] loadChats run 4/5/6` at 11:46:34, :36, :38, one
   * every two seconds while the block scan advances. `renderChatsList` REBUILDS every row
   * on each flush, so the element captured at pointerdown is DETACHED by the time the
   * 500 ms long-press timer fires. A detached element measures all zeros and the fail-soft
   * below correctly keeps the bottom sheet.
   *
   * ⚠ The fix is to find the LIVE row, not to reuse the old row's rectangle. A rect
   * captured at press time is a VIEWPORT rect, and the same flush that detached the row
   * also RE-SORTS the list — so the stale rect can anchor the menu over a different
   * conversation while the menu acts on this one. The bottom sheet made no positional
   * claim; a wrong one is worse than none. If no replacement is found we keep the sheet. */
  let target = row;
  if (!row.isConnected && address) {
    try {
      const live = document.querySelector('.c-chatlist-item[data-address="' + CSS.escape(String(address)) + '"]');
      if (live) target = live;
    } catch (e) { /* no CSS.escape, or a malformed address — keep the fail-soft */ }
  }
  const rr0 = target.getBoundingClientRect();
  if (!fr.width || !rr0.height) return sheet;   // unmeasurable → keep the bottom sheet (fail-soft)
  /* ★ #1067: tag + place with transitions OFF (else it slides up from the bottom-sheet state) */
  sheet.style.transition = 'none';
  sheet.dataset.mAnchor = '';
  /* ★ #1071: the scrim follows the menu's curves (open standard, close mirrored) — overlay.css */
  const scrimEl = sheet.previousElementSibling;
  if (scrimEl && scrimEl.classList && scrimEl.classList.contains('c-scrim')) scrimEl.dataset.mAnchorScrim = '';
  /* ═══ ★★★ RE-ANCHOR ON A VIEWPORT CHANGE (Damir on device, Android) ═══════════
   * *"composer is open and I long press — the composer closes, the messages get moved
   * down, but the dropdown is somewhere top where the messages used to be."*
   *
   * The placement below measured the row ONCE and wrote fixed coordinates. Long-pressing
   * blurs the composer, the soft keyboard goes, and on Android the layout viewport GROWS —
   * every row moves, and the menu stays where the row used to be.
   *
   * ⚠ The residual note at the end of this function said a keyboard-covered placement
   * "resolves on the next open" and called it accepted. That was written from iOS, where
   * the viewport does NOT shrink for the keyboard (#303) so the geometry never moves.
   * On Android it does, which makes the same sentence false — a platform-specific fact
   * generalised into a platform-independent excuse.
   *
   * The whole placement is a function now, re-run whenever the viewport changes while the
   * menu is on screen. It detaches when the sheet goes away — see the B4 block below for how,
   * and for why "it detaches itself the first time it fires on a removed sheet" (what this
   * comment used to say) was a promise the code did not keep. */
  const w = Math.min(width, fr.width - 2 * M_GAP);
  sheet.style.width = w + 'px';

  const place = () => {
    const host2 = host.getBoundingClientRect();
    const rr = target.getBoundingClientRect();
    if (!host2.width || !rr.height) return;
  // horizontal: align with the pressed BUBBLE when given (sent bubbles sit right,
  // received left — the menu follows), else the row edge; clamped into the host
    const ar = (align && align.getBoundingClientRect) ? align.getBoundingClientRect() : rr;
    sheet.style.left = Math.round(Math.max(M_GAP, Math.min(ar.left - host2.left, host2.width - w - M_GAP))) + 'px';
  /* ★ loop E-1 (r3, verdict R-1): the SAFE region bounds every placement — and it
     must be MEASURED, not read. --safe-top (base.css:31) is an UNREGISTERED custom
     property holding max(env(…), var(…)): getComputedStyle returns that token
     stream verbatim, so parseFloat on it is NaN and the r2 read was a silent 0.
     The repo's own prior art is home.html's probeMeasure — resolve the expression
     through a real layout box (padding-top) and read the computed px back. When
     the host is a framed sub-region (the demo phones) its own edges already clear
     the viewport insets — the max(0, inset − outside-the-host) terms handle both. */
  const resolvePx = (expr) => {
    try {
      const probe = document.createElement('div');
      probe.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;padding-top:' + expr;
      // r3 NIT N-g: documentElement, not the host — home.html observes childList
      // on body (the anchor nudger); the root keeps the probe out of every observer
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
    /* ★ #1065 (R.10): the message menu now opens WITH the keyboard up. Android shrinks the layout
       viewport (the host shrinks with it); iOS does NOT (#303) — the keyboard covers the bottom of the
       host instead. The VISUAL viewport is the truth on both: never place the menu below its bottom
       edge. Its resize already re-runs place() (listener below). */
    let vvCapped = false;
    try {
      const vv = window.visualViewport;
      if (vv && vv.height > 0) {
        const vvBottom = vv.offsetTop + vv.height - host2.top - M_GAP;
        if (vvBottom < maxBottom) { maxBottom = vvBottom; vvCapped = true; }
      }
    } catch (e) { /* no visualViewport — the host bound stands */ }
    /* #46 r1 (B MINOR-1): a menu taller than the space above the keyboard would clamp to minTop and
       run on UNDER it, its last rows unreachable (its box fits its content, so it never scrolls).
       Cap its height to the visible band — it scrolls inside instead. Only while the keyboard (the
       visual viewport) is the bound; otherwise the stylesheet cap stands. */
    if (vvCapped) sheet.style.maxHeight = Math.max(120, maxBottom - minTop) + 'px';
    else sheet.style.removeProperty('max-height');
  // vertical: measure AFTER the width + the [data-m-anchor] max-height land
  // (wrap + the cap change height). offsetHeight reads the layout box — the
  // enter transform never distorts it.
    const h = sheet.offsetHeight || 0;
    const above = rr.top - host2.top - gap - h;
    let top;
    if (above >= minTop) {
      top = above;                                 // preferred: ABOVE the row (the 4.1 fix)
    } else {
      top = rr.bottom - host2.top + gap;           // below
      if (top + h > maxBottom) {
        top = Math.max(minTop, maxBottom - h);     // tall row / short host: clamp inside the safe region
      }
    }
    sheet.style.top = Math.round(top) + 'px';
    /* ★ #1067: grow from the pressed message — origin x = anchor centre, y = the edge facing it */
    const sheetLeft = parseFloat(sheet.style.left) || 0;
    const originX = Math.max(16, Math.min(w - 16, (ar.left - host2.left) + ar.width / 2 - sheetLeft));
    const menuAbove = top + h <= rr.top - host2.top;
    sheet.style.transformOrigin = Math.round(originX) + 'px ' + (menuAbove ? '100%' : '0%');
  };

  place();
  void sheet.offsetHeight;                 // ★ #1067: commit the anchored start state (scale 0.92, opacity 0) …
  sheet.style.removeProperty('transition'); // … then give the transition back for data-open
  /* ★★ B4 (#46 loop, NIT — but it leaks on the hottest path in the Apps tab): THE LISTENERS
   * MUST DETACH WHEN THE SHEET GOES, NOT ON THE NEXT RESIZE. The isConnected test lives INSIDE
   * the handler, so it can only run when a resize runs — and an open→close with no resize in
   * between (the overwhelmingly common case: open a menu, pick or dismiss) left both listeners
   * bound for the life of the page, each retaining the removed sheet subtree, the target row
   * and the host through `place`. Three callers do this (message-menu.js, chats-row-menu.js,
   * and apps-menu.js, which is tapped repeatedly), so it is fixed HERE, once.
   * The observer watches the sheet's own parent for the childList mutation that removes it —
   * that is what overlay.js's dismiss does after the exit transition — and detaches then,
   * deterministically. The in-handler isConnected check STAYS as the belt: it is what covers
   * the case the observer cannot see, an ANCESTOR removed wholesale (the sheet's parent link is
   * untouched, so no mutation fires on it). Neither is redundant; both are cheap.
   * REVERSAL: delete the observer and every anchored menu opened in a session leaves two live
   * resize listeners and one retained DOM subtree behind, until some resize happens to sweep
   * them. Delete the isConnected check instead and a removed-with-its-ancestor sheet re-places
   * itself forever on every resize. */
  let detached = false;
  let goneObs = null;
  const presented = isOverlayOpen(sheet);   // ★ #1071: every caller opens first, then anchors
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
    if (presented && !isOverlayOpen(sheet)) return;   // ★ #1071: CLOSING — a returning keyboard must not move a fading menu
    place();
  };
  try { window.addEventListener('resize', reflow); } catch (e) {}
  try { if (window.visualViewport) window.visualViewport.addEventListener('resize', reflow); } catch (e) {}
  try { if (window.visualViewport) window.visualViewport.addEventListener('scroll', reflow); } catch (e) {}   // #46 r1 (B NIT-3): iOS pans without resizing
  try {
    goneObs = new MutationObserver(() => { if (!sheet.isConnected) detach(); });
    goneObs.observe(sheet.parentNode, { childList: true });
  } catch (e) { goneObs = null; }   // no MutationObserver / no parent → the isConnected belt alone, as before
  /* ⚠ Stated residual (#46 r2 pin pass): the observer watches the parent CAPTURED AT ANCHOR
     TIME. If a caller ever RE-PARENTS the sheet and removes it from its new home, the observed
     node sees a mutation while `sheet.isConnected` is still true (no detach), and the later
     removal from the new parent fires nothing — the listeners leak exactly as they did before
     this fix. No caller re-parents an anchored sheet today (message-menu, chats-row-menu and
     apps-menu all mount and remove in place), so this is recorded rather than coded around:
     re-observing on every mutation would cost more than the leak it closes. The `isConnected`
     belt in `reflow` still drains it on the first subsequent resize, as it always did.
     REVERSAL: if a caller starts re-parenting, move the observe() into a small re-arm. */
  /* ⚠ Stated residual (loop E-6): the anchored menu keeps its measured position across a
     LIST RE-RENDER — the action model is captured, only the affordance can go stale, and
     the overlay dismisses on every route out. Accepted.
     ✅ The keyboard half of that note is FIXED above rather than accepted: it was only
     ever true on iOS, where the layout viewport does not move for the keyboard. */
  return sheet;
}

export function anchorSheetAbove(sheet, trigger, { host = document.body, width = 380 } = {}) {
  if (!isDesktopPresentation() || !sheet || !trigger) return sheet;
  sheet.dataset.dtAnchor = 'up';
  clearScrimFor(sheet);                                             // #268: no backdrop wash on the ⊕ popover
  const fr = host.getBoundingClientRect();
  const r = trigger.getBoundingClientRect();
  sheet.style.left = Math.max(8, r.left - fr.left) + 'px';
  sheet.style.top = 'auto';
  sheet.style.bottom = Math.max(8, (fr.bottom || 0) - r.top + 8) + 'px';
  sheet.style.width = width + 'px';
  return sheet;
}
