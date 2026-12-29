/**
 * Shared overlay layer (docs/overlays-spec.md, DECISIONS #56): scrim, stack,
 * Esc/back dismissal, document-level focus containment, focus restore, host
 * scroll lock. Overlays mount into a HOST element (default document.body) so
 * the demo phone frames and real shells behave identically.
 *
 * Dismissal policy: Esc is the safe dismiss path (opts.escDismiss — sheet and
 * modal both default it true, per ARIA APG); opts.lightDismiss governs ONLY
 * scrim click (sheet true, modal false).
 *
 * Dismissal opts are read LIVE (tip-audit C1): setOverlayOpts on an OPEN overlay
 * takes effect immediately — Esc, scrim AND the shell back hook all consult the
 * current opts, so an in-flight money sheet (lightDismiss+escDismiss false) is
 * actually locked on every path. escDismiss:false also makes dismissTopOverlay
 * CONSUME the back press without closing (back must not dismiss what Esc can't).
 *
 * ★ S8 (#1235): opts.blurDismiss (default false) — on DESKTOP (data-desktop) a window `blur` (a click
 * in another pane = another WebView, or another app) closes every open overlay that carries it, via
 * dismissOverlay (onDismiss runs). Quick menus only; a modal / an unflagged sheet stays.
 */

import { p1Shown } from './p1.js';   // ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set

const stack = []; // { el, scrim, opts, opener }
const overlayOpts = new WeakMap();    // el → opts, set by createSheet/createModal
const pendingRemoval = new WeakMap(); // el → finish-removal fn while its exit transition runs
let uid = 0;

/** Unique DOM id for overlay labelling (aria-labelledby / aria-describedby). */
export function overlayId(prefix) { return prefix + '-' + (++uid); }

/** Attach/adjust overlay options. MERGES into existing opts (a later in-flight
 *  lock must not drop an earlier onDismiss — tip-audit C1/M1) and is read live
 *  by every dismissal path, so calling this on an open overlay works. */
export function setOverlayOpts(el, opts) {
  overlayOpts.set(el, { ...(overlayOpts.get(el) || {}), ...opts });
}

/** Current dismissal policy for a stack entry — LIVE WeakMap first (tip-audit C1). */
function liveOpts(entry) { return overlayOpts.get(entry.el) || entry.opts || {}; }

/* ★★ #993 (F1, office walk #991): the LAST INPUT MODALITY decides where an opening overlay puts focus.
 * Safari/WKWebView (iPhone, Mac) does not focus a button on tap/click, so the programmatic move into
 * the sheet was the first focus of the gesture and WebKit painted it as :focus-visible — every sheet
 * and popup opened with a ring on its first row. A POINTER open now focuses the overlay ROOT (tabindex
 * -1, no ring — overlay.css), so a screen reader still lands in the dialog and Tab still enters it
 * (onDocKeydown pulls focus from the root to the first control). A KEYBOARD open keeps the old move
 * ([data-autofocus] → first control), which is the a11y contract for Tab/Enter users (Windows). Before
 * any input at all (an overlay a C# push opens at boot) the old move stands. Capture phase, so a
 * handler that stops propagation cannot hide the modality. */
let lastInput = null;   // 'pointer' | 'keyboard' | null (no input yet)
/* ★ S11 C (#1262): WHICH pointer — 'touch' | 'mouse' | 'pen' | '' — so an overlay knows it was opened by a finger (a
 * long-press menu). A touch's own compatibility mousedown (Android fires one after a tap) must not relabel the touch. */
let lastPointerType = '';
let lastTouchAt = -1e9;
if (typeof document !== 'undefined') {
  const onPointer = (e) => {
    lastInput = 'pointer';
    if (!e) return;
    if (e.type === 'mousedown') {
      if (Date.now() - lastTouchAt > 1000) lastPointerType = 'mouse';
      return;
    }
    lastPointerType = e.type === 'touchstart' ? 'touch' : String(e.pointerType || 'mouse');
    if (lastPointerType === 'touch') lastTouchAt = Date.now();
  };
  document.addEventListener('pointerdown', onPointer, true);
  document.addEventListener('touchstart', onPointer, { capture: true, passive: true });
  document.addEventListener('mousedown', onPointer, true);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;   // a bare modifier is not a keyboard gesture
    /* #993 review (MINOR): TYPING is not navigation. A soft keyboard (iOS/Android) fires keydown
       for every character (IME: isComposing / keyCode 229), so a user who typed in the composer
       stayed in 'keyboard' until the next touch and the next pushed overlay rang the first row
       again. Chrome's own :focus-visible rule: a key inside an editable field only counts when it
       leaves the field (Tab) or dismisses (Escape). */
    if (e.isComposing || e.keyCode === 229) return;
    const t = e.target;
    const editable = !!t && (t.isContentEditable || (t.tagName === 'TEXTAREA') || (t.tagName === 'INPUT' && !/^(button|checkbox|radio|submit|reset|range|color|file|image)$/i.test(t.type || '')));
    if (editable && e.key !== 'Tab' && e.key !== 'Escape') return;
    lastInput = 'keyboard';
  }, true);
}

function focusables(el) {
  return [...el.querySelectorAll(
    'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  )].filter((n) => !n.disabled && !n.hidden);
}

// Document-level keydown while stack non-empty: Esc = safe dismiss of the top
// entry (when it allows it), Tab = trap within the top entry.
function onDocKeydown(e) {
  if (stack.length === 0) return;
  const top = stack[stack.length - 1];
  if (e.key === 'Escape') {
    if (liveOpts(top).escDismiss) dismissOverlay(top.el);   // live — in-flight locks hold (tip-audit C1)
    return;
  }
  if (e.key !== 'Tab') return;
  const f = focusables(top.el);
  if (f.length === 0) {
    e.preventDefault();
    top.el.focus({ preventScroll: true });
    return;
  }
  const first = f[0];
  const last = f[f.length - 1];
  const active = document.activeElement;
  if (!f.includes(active)) { // focus escaped (or sits on the overlay root) — pull it back in
    e.preventDefault();
    (e.shiftKey ? last : first).focus({ preventScroll: true });
  } else if (e.shiftKey && active === first) {
    e.preventDefault();
    last.focus({ preventScroll: true });
  } else if (!e.shiftKey && active === last) {
    e.preventDefault();
    first.focus({ preventScroll: true });
  }
}

/* ★ #1065 (R.10 → Damir 2026-09-29: "long-press a message while the keyboard is open closes it and
 * reopens it — it should not affect the keyboard"). An overlay opened with `keepEditableFocus` while a
 * TEXT FIELD holds focus leaves focus IN the field: no focus move on open, no containment bounce away
 * from that field, and a pointer inside the overlay or on its scrim never takes focus (mousedown
 * default prevented — the click still fires). The keyboard stays up; a keyboard user still reaches the
 * overlay with Tab (onDocKeydown) and closes it with Esc. Only the message menu asks for it. */
export function isEditableEl(n) {   // ★ #1071: message-menu.js reads it at the press (X.8)
  if (!n || n.nodeType !== 1) return false;
  if (n.isContentEditable) return true;
  const tag = n.tagName;
  if (tag === 'TEXTAREA') return !n.disabled && !n.readOnly;
  if (tag === 'INPUT') {
    const t = (n.getAttribute('type') || 'text').toLowerCase();
    return !n.disabled && !n.readOnly && !/^(button|submit|reset|checkbox|radio|range|color|file|image|hidden)$/.test(t);
  }
  return false;
}
const keepFocusDown = (e) => { if (e.button === 0 || e.button === undefined) e.preventDefault(); };

// Document-level focus containment: anything focused outside the top overlay
// (and not its scrim) bounces back to the overlay's first focusable.
function onDocFocusin(e) {
  if (stack.length === 0) return;
  const top = stack[stack.length - 1];
  if (top.el.contains(e.target) || top.scrim.contains(e.target)) return;
  if (top.keepEditable && e.target === top.opener) return;   // ★ #1065: the field keeps its keyboard
  // #993 (F1): a bounce after a pointer gesture lands on the root, like the open — no ring on a row
  (lastInput === 'pointer' ? top.el : (focusables(top.el)[0] || top.el)).focus({ preventScroll: true });
}

/* ★ S8 (#1235): ONE window `blur` listener, installed at the first open of a blurDismiss overlay on a
 * desktop document (data-desktop is a UA stamp set before first paint and constant, #228). The
 * attribute is read again at the event so a document without it never closes anything. Not
 * `visibilitychange` (contract §2.6). Live opts (setOverlayOpts) decide, like every other path. */
let blurHooked = false;
function onWindowBlur() {
  if (!document.documentElement.hasAttribute('data-desktop')) return;
  for (const entry of stack.slice().reverse()) {
    if (liveOpts(entry).blurDismiss) dismissOverlay(entry.el);
  }
}
function hookWindowBlur() {
  if (blurHooked || typeof window === 'undefined' || !document.documentElement.hasAttribute('data-desktop')) return;
  blurHooked = true;
  window.addEventListener('blur', onWindowBlur);
}

/** Open `el` as an overlay above a scrim inside `host`. Internal — sheets/modals wrap this. */
export function openOverlay(el, opts) {
  if (stack.some((s) => s.el === el)) return; // already open — no-op

  // Element reuse: re-opened while its exit transition still runs — finish the
  // pending removal now (old scrim + listeners + host bookkeeping, no second
  // dismiss side effects) so a clean re-open proceeds.
  const finishPending = pendingRemoval.get(el);
  if (finishPending) finishPending();

  opts = opts || overlayOpts.get(el) || {};
  overlayOpts.set(el, opts);                    // WeakMap = the single live source for policy reads
  if (opts.blurDismiss) hookWindowBlur();       // ★ S8 (#1235)
  const host = opts.host || document.body;
  const opener = document.activeElement;

  /* ★ #1071 r1/r2: menu → overlay HAND-OFF — a closing anchored menu (z-44, above the new scrim) is
     removed at once (onDismiss too: no lifted row over the new scrim); the new scrim starts at full
     strength where the old one was visible, so the dim never pulses or flashes. */
  let handoff = false;
  for (const n of [...host.children]) {
    if (!n.matches || !n.matches('.c-sheet[data-m-anchor]') || n.hasAttribute('data-open') || !pendingRemoval.has(n)) continue;
    const sc = n.previousElementSibling;
    if (sc && sc.classList.contains('c-scrim') && !sc.hasAttribute('data-dt-clear')) handoff = true;
    pendingRemoval.get(n)();
  }

  const scrim = document.createElement('div');
  scrim.className = 'c-scrim';
  scrim.setAttribute('aria-hidden', 'true');
  if (handoff) { scrim.style.transition = 'none'; scrim.dataset.open = ''; }   // ★ #1071: full strength from frame one
  // bound ALWAYS, policy checked at CLICK time — open-time binding froze the
  // policy and made in-flight setOverlayOpts a silent no-op (tip-audit C1)
  scrim.addEventListener('click', () => {
    if ((overlayOpts.get(el) || opts).lightDismiss) dismissOverlay(el);
  });

  host.append(scrim, el);
  host.dataset.overlayOpen = '';
  if (handoff) { void scrim.offsetHeight; scrim.style.removeProperty('transition'); }   // commit, then its own close fades normally

  if (stack.length === 0) {
    document.addEventListener('keydown', onDocKeydown);
    document.addEventListener('focusin', onDocFocusin);
  }
  const keepEditable = !!opts.keepEditableFocus && isEditableEl(opener) && opener.isConnected;
  const touchOpen = lastInput === 'pointer' && lastPointerType === 'touch';   // ★ S11 C (#1262): opened by a finger
  stack.push({ el, scrim, opts, opener, keepEditable, touchOpen });
  if (keepEditable) {
    el.dataset.keepEditable = '';                                  // composer.js reads it (Esc/Enter belong to the menu)
    el.addEventListener('mousedown', keepFocusDown);
    scrim.addEventListener('mousedown', keepFocusDown);
  }

  // enter transitions: two rAFs so initial styles paint first.
  // ★ Batch W loop r3 (R3-1): an overlay dismissed INSIDE those two frames must not
  // re-acquire data-open from this deferred setter — a dying sheet that lights up
  // again hit-tests (the #46 MAJOR-3 class) and reads as "open" to any slot logic.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!stack.some((s) => s.el === el)) return;
    scrim.dataset.open = '';
    el.dataset.open = '';
  }));
  try { p1Shown(p1Kind(el) + '-open'); } catch (e) {}   // ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set

  el.dataset.overlayRoot = '';                                    // #993: the root's own focus paints no ring (overlay.css)
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');   // focusable by script, never by Tab
  if (keepEditable) return;                                       // ★ #1065: focus (and the keyboard) stay in the field
  const target = lastInput === 'pointer'
    ? el                                                          // #993 (F1): a tap/click open — no ring on the first row
    : (el.querySelector('[data-autofocus]') || focusables(el)[0] || el);
  target.focus({ preventScroll: true });
}

/** ★ Batch W loop r3: is this overlay PRESENTED — on the stack, i.e. opened and not
 *  yet dismissed? The stack entry is removed SYNCHRONOUSLY at dismissal (below), while
 *  the node lingers ~400 ms for the exit transition and data-open lands two frames
 *  after open — so neither the DOM nor the attribute is a timing-safe "open" oracle.
 *  Slot logic (one review sheet per compose) asks this instead. */
export function isOverlayOpen(el) {
  return !!el && stack.some((s) => s.el === el);
}

/** ★ #993 round 3: the TOP presented overlay (the stack, not the DOM — a closing sheet lingers ~400 ms
 *  in the DOM with data-overlay-root still on it). clipboard.js hosts its copy buffer here so focus
 *  containment cannot pull focus out of it, whatever held focus at the tap (iOS can leave it on <body>). */
export function topOverlayEl() { return stack.length ? stack[stack.length - 1].el : null; }

/** Dismiss a specific overlay (default: top of stack). Returns true if one closed.
 *  ★ S19 F2 (#1371, Android "Enter or paste" flicker): `{ instant: true }` skips the exit slide — the
 *  transition is switched off and the node + scrim are removed SYNCHRONOUSLY, with every piece of the normal
 *  close's bookkeeping (stack, listeners, focus restore, the host's data-overlay-open, onDismiss). For a sheet
 *  whose next step raises the soft keyboard in the same tap: a bottom:0 sheet still sliding out jumps up when
 *  the keyboard shrinks the viewport. */
export function dismissOverlay(el, { instant = false } = {}) {
  const i = el ? stack.findIndex((s) => s.el === el) : stack.length - 1;
  if (i === -1 || stack.length === 0) return false;
  const [entry] = stack.splice(i, 1);
  if (entry.keepEditable) {                                       // ★ #1065
    delete entry.el.dataset.keepEditable;
    entry.el.removeEventListener('mousedown', keepFocusDown);
    entry.scrim.removeEventListener('mousedown', keepFocusDown);
  }
  if (stack.length === 0) {
    document.removeEventListener('keydown', onDocKeydown);
    document.removeEventListener('focusin', onDocFocusin);
  }

  delete entry.scrim.dataset.open;
  delete entry.el.dataset.open;

  /* ★ S11 C (#1262, Android: "the keyboard comes up after a quick reaction"): an overlay that asks for it
   * (opts.touchNoEditable — the long-press message menu) and was opened by TOUCH never hands focus back to a TEXT
   * field when a quick REACTION closes it: Chromium on Android raises the keyboard for a focused field on the next
   * tap (the reaction tap itself) and on a programmatic focus. Two halves: (1) a field the menu KEPT focused (#1065)
   * is blurred; (2) the restore below skips an editable opener.
   * ★ S11 C2 (#1263, #46 r1 R2-m1): ONLY the reaction (opts.closedByReaction, set by message-menu.js act('react')) —
   * Copy / Select / Tip / Delete keep today's #1065 focus (typing → long-press → Copy → paste keeps the keyboard),
   * Reply / Edit focus the composer themselves; a scrim / Esc / back close leaves the field as it is (#1065). A
   * keyboard or mouse open keeps today's restore (a11y). */
  const lo = liveOpts(entry);
  const touchRule = !!entry.touchOpen && !!lo.touchNoEditable && !!lo.closedByReaction;
  if (touchRule && entry.keepEditable && isEditableEl(document.activeElement)) {
    try { document.activeElement.blur(); } catch (e) {}
  }

  // focus restore — only if focus is ours to move (inside the closing overlay,
  // or already dropped to body); opener gone/unfocusable → new top overlay.
  const active = document.activeElement;
  if (entry.el.contains(active) || active === document.body) {
    const opener = entry.opener;
    if (touchRule && isEditableEl(opener)) {
      if (entry.el.contains(active) && active && typeof active.blur === 'function') {
        try { active.blur(); } catch (e) {}   // (2): focus leaves the closing menu, and lands in no field
      }
    } else if (opener && opener.isConnected && !opener.disabled && typeof opener.focus === 'function') {
      opener.focus({ preventScroll: true });
    } else {
      const top = stack[stack.length - 1];
      const f = top ? focusables(top.el) : [];
      if (f[0]) f[0].focus({ preventScroll: true });
    }
  }

  // remove after the exit transition (transitionend + timeout fallback, like #29 morph)
  let removed = false;
  let fallback;
  const onEnd = (e) => { if (e.target === entry.el) remove(); };
  const remove = () => {
    if (removed) return;
    removed = true;
    clearTimeout(fallback);
    entry.el.removeEventListener('transitionend', onEnd);
    pendingRemoval.delete(entry.el);
    entry.scrim.remove();
    entry.el.remove();
    const host = entry.opts.host || document.body; // scroll lock: recheck at removal time
    if (!stack.some((s) => (s.opts.host || document.body) === host)) {
      delete host.dataset.overlayOpen;
    }
    const cb = liveOpts(entry).onDismiss || entry.opts.onDismiss;   // merge-safe (tip-audit M1)
    if (cb) cb();
  };
  if (instant) {                                                  // ★ S19 F2 (#1371): no exit slide, gone now
    entry.el.style.transition = 'none';
    entry.scrim.style.transition = 'none';
    try { p1Shown(p1Kind(entry.el) + '-close'); } catch (e) {}   // ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set
    remove();
    return true;
  }
  entry.el.addEventListener('transitionend', onEnd);
  fallback = setTimeout(remove, 400); // > --duration-200; covers reduced-motion 0ms
  pendingRemoval.set(entry.el, remove);
  try { p1Shown(p1Kind(entry.el) + '-close'); } catch (e) {}   // ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set
  return true;
}

/* ——— PAGE COVERS —————————————————————————————————————————————————————————————————
 * A panel that covers a page and is no overlay of the stack (New chat, Contacts, Send, Receive and Add app of the home
 * page; the steps inside New chat). `coverPage(el)` is called when the panel is in its host; the cover ends by itself when
 * the panel leaves the host (after the slide out). While the cover stands:
 *   · every other child of the host is `inert`: no focus, no key, not in the accessibility tree. The rule is on the
 *     CONTAINERS, so rows that a push draws again under the panel are covered too. Not covered: the overlays above
 *     (sheet, dialog, menu, toast) and the rail of the desktop, which stands beside the panel. `inert` styles the whole
 *     page again, so it comes when the panel has slid in; until then, and in an engine without `inert` (before Chromium
 *     102 / Safari 15.4, #4), the focus listener below brings the focus back.
 *   · the focus is in the panel: on its first control after a key, else (a tap, a click, a push) on its scroller, no ring,
 *     so that the arrow keys and Page Down move the panel; a panel that has placed the focus by itself keeps it.
 * At the end the focus goes back to the control that had it, only when it is still in the panel or nowhere. After a
 * touch it never goes to a text field: that would raise the keyboard.
 * Covers can lie over covers: what is inert is computed from all of them, so they can end in any order. */
const COVER_MS = 300;           // longer than the slide in (subscreen-slide.js)
const covers = [];              // { el, host, opener }, the newest last
const coveredNodes = new Set(); // the nodes that are inert because of a cover (never a node that was inert before)
const ABOVE_COVERS = '[data-overlay-root], .c-scrim, .c-toast, .c-subslide-shield';
const besideCover = (n) => document.documentElement.hasAttribute('data-desktop') && !!n.querySelector('.c-bottomnav--rail');
function underCovers() {
  const now = new Set();
  covers.forEach((c, i) => {
    const over = covers.slice(i).map((x) => x.el);
    for (const n of c.host.children) {
      if (over.includes(n) || n.matches(ABOVE_COVERS) || besideCover(n) || (n.hasAttribute('inert') && !coveredNodes.has(n))) continue;
      now.add(n);
    }
  });
  return now;
}
function syncCovers() {
  const now = underCovers();
  for (const n of coveredNodes) if (!now.has(n)) { n.removeAttribute('inert'); coveredNodes.delete(n); }
  for (const n of now) if (!coveredNodes.has(n)) { n.setAttribute('inert', ''); coveredNodes.add(n); }
}
function focusInto(el) {
  const to = (lastInput === 'keyboard' && focusables(el)[0]) || el.querySelector('.u-scroll') || el;
  if (!to.hasAttribute('tabindex') && (to === el || to.matches('.u-scroll'))) { to.setAttribute('tabindex', '-1'); to.dataset.cover = ''; }
  to.focus({ preventScroll: true });
}
function onCoverFocusin(e) {
  if (stack.length) return;                                       // an overlay is open: its own containment decides
  for (const n of underCovers()) if (n.contains(e.target)) { focusInto(covers[covers.length - 1].el); return; }
}
function endCovers() {
  const gone = covers.filter((c) => !c.el.isConnected);
  if (!gone.length) return;
  for (const c of gone) { covers.splice(covers.indexOf(c), 1); c.watch.disconnect(); }
  if (!covers.length) document.removeEventListener('focusin', onCoverFocusin);
  syncCovers();
  const { opener } = gone[0];                                     // of the outer one, when a step left with its panel
  if (stack.length || !opener || !opener.isConnected || document.activeElement !== document.body) return;
  if (lastPointerType === 'touch' && lastInput === 'pointer' && isEditableEl(opener)) return;
  opener.focus({ preventScroll: true });
}
export function coverPage(el) {
  const active = document.activeElement, leaving = covers.find((c) => c.el.contains(active) && !c.el.contains(el));   // a panel that still slides out
  const cover = { el, host: el.parentNode, opener: leaving ? leaving.opener : active, watch: new MutationObserver(endCovers) };
  const title = el.querySelector('.c-topbar__title');             // its name for a screen reader: the title on its bar
  if (title && !el.hasAttribute('role')) {
    if (!title.id) title.id = overlayId('cover');
    el.setAttribute('role', 'region');
    el.setAttribute('aria-labelledby', title.id);
  }
  if (!covers.length) document.addEventListener('focusin', onCoverFocusin);
  covers.push(cover);
  cover.watch.observe(cover.host, { childList: true });
  if (!stack.length && !el.contains(active)) focusInto(el);
  setTimeout(syncCovers, COVER_MS);
}

/* ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set: one hook for every sheet / modal / other overlay
 * (openSheet/openModal and the direct openOverlay callers all land here). */
function p1Kind(el) {
  return el.classList.contains('c-sheet') ? 'sheet' : el.classList.contains('c-modal') ? 'modal' : 'overlay';
}

/** Shell onBack hook: dismiss the top overlay if any. True = consumed.
 *  escDismiss:false = LOCKED (money in flight): the press is consumed but the
 *  overlay stays — back must not dismiss what Esc can't (tip-audit C1). */
export function dismissTopOverlay() {
  if (stack.length === 0) return false;
  const top = stack[stack.length - 1];
  if (liveOpts(top).escDismiss === false) return true;
  return dismissOverlay(top.el);
}
