/** The layer for everything that stands above a page: the dark layer (scrim), the stack, Esc and Back, the focus that
 * stays inside and goes back afterwards, and the page below that does not scroll. An overlay goes into a HOST,
 * document.body by default.
 * Options (setOverlayOpts): `lightDismiss` = a tap on the dark layer closes it; `escDismiss` = Esc and Back close
 * it; `blurDismiss` = on a desktop a click in another pane closes it, for small menus; `onDismiss` runs when it is
 * gone.
 * They are read at the moment they count, so an open sheet can be locked while money is on its way: with
 * `escDismiss: false` Back is taken and does nothing. */

import { p1Shown } from './p1.js';   // temporary, goes out with the other [P1] log lines

const stack = []; // { el, scrim, opts, opener }, the top one last
const overlayOpts = new WeakMap();    // el → its options
const pendingRemoval = new WeakMap(); // el → ends its removal, while it still slides out
let uid = 0;

/** An id for a label of an overlay. */
export function overlayId(prefix) { return prefix + '-' + (++uid); }

/** Adds to the options, never replaces them all: a lock that comes later must not lose onDismiss. Works on an open
 * overlay too. */
export function setOverlayOpts(el, opts) {
  overlayOpts.set(el, { ...(overlayOpts.get(el) || {}), ...opts });
}

/** The options of now. */
function liveOpts(entry) { return overlayOpts.get(entry.el) || entry.opts || {}; }

/* What was used last, a pointer or a key, decides where the focus goes when an overlay opens. After a pointer it
 * goes to the overlay itself, which shows no ring: Safari does not focus a button at a tap, and would draw a ring on
 * the first row. After a key it goes to the first control. A screen reader lands in the dialog both ways. Heard in
 * the capture phase, so that no handler can hide it. */
let lastInput = null;   // null = nothing yet
/* Which pointer: 'touch' | 'mouse' | 'pen' | ''. Android sends a mousedown after a tap; that one stays a touch. */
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
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;   // a key that does nothing alone
    /* Typing does not count: a soft keyboard sends keydown for each letter. In a field only Tab and Escape count,
     * because they leave it. */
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

// Esc closes the top overlay when it may; Tab stays inside it.
function onDocKeydown(e) {
  if (stack.length === 0) return;
  const top = stack[stack.length - 1];
  if (e.key === 'Escape') {
    if (liveOpts(top).escDismiss) dismissOverlay(top.el);   // the options of now: a lock holds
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
  if (!f.includes(active)) { // the focus is outside, or on the overlay itself: bring it in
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

/* `keepEditableFocus`: the overlay leaves the focus in a text field that has it, so that the keyboard stays open. No
 * focus moves, none is brought back, and a press in the overlay takes none (the click still comes). Tab still goes
 * into the overlay, and Esc closes it. Only the menu of a message asks for it. */
export function isEditableEl(n) {   // message-menu.js asks it at a press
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

// A focus outside the top overlay and its dark layer comes back in.
function onDocFocusin(e) {
  if (stack.length === 0) return;
  const top = stack[stack.length - 1];
  if (top.el.contains(e.target) || top.scrim.contains(e.target)) return;
  if (top.keepEditable && e.target === top.opener) return;   // the field keeps its keyboard
  // after a pointer to the overlay itself, without a ring
  (lastInput === 'pointer' ? top.el : (focusables(top.el)[0] || top.el)).focus({ preventScroll: true });
}

/* One listener for `blurDismiss`, set when the first such overlay opens. Only on a desktop, asked at the event. */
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

/** Opens `el` above a dark layer in `host`. The sheets and the dialogs use this. */
export function openOverlay(el, opts) {
  if (stack.some((s) => s.el === el)) return; // open already

  // Opened again while it still slides out: end that first, so that it starts clean.
  const finishPending = pendingRemoval.get(el);
  if (finishPending) finishPending();

  opts = opts || overlayOpts.get(el) || {};
  overlayOpts.set(el, opts);                    // the one place where the options are read
  if (opts.blurDismiss) hookWindowBlur();
  const host = opts.host || document.body;
  const opener = document.activeElement;

  /* From a menu into another overlay: the menu that still closes stands above the new dark layer, so it goes at
   * once. The new dark layer starts at full strength if the old one was seen, so that the page does not flash. */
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
  if (handoff) { scrim.style.transition = 'none'; scrim.dataset.open = ''; }   // full strength from the first frame
  // Always there; the options are asked at the click.
  scrim.addEventListener('click', () => {
    if ((overlayOpts.get(el) || opts).lightDismiss) dismissOverlay(el);
  });

  host.append(scrim, el);
  host.dataset.overlayOpen = '';
  if (handoff) { void scrim.offsetHeight; scrim.style.removeProperty('transition'); }   // from here on it fades as usual

  if (stack.length === 0) {
    document.addEventListener('keydown', onDocKeydown);
    document.addEventListener('focusin', onDocFocusin);
  }
  const keepEditable = !!opts.keepEditableFocus && isEditableEl(opener) && opener.isConnected;
  const touchOpen = lastInput === 'pointer' && lastPointerType === 'touch';   // opened by a finger
  stack.push({ el, scrim, opts, opener, keepEditable, touchOpen });
  if (keepEditable) {
    el.dataset.keepEditable = '';                                  // composer.js reads it: Esc and Enter belong to the menu
    el.addEventListener('mousedown', keepFocusDown);
    scrim.addEventListener('mousedown', keepFocusDown);
  }

  // Two frames, so that the first style is painted. One that was closed meanwhile must not open again: it would take
  // taps.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!stack.some((s) => s.el === el)) return;
    scrim.dataset.open = '';
    el.dataset.open = '';
  }));
  try { p1Shown(p1Kind(el) + '-open'); } catch (e) {}   // temporary, goes out with the other [P1] log lines

  el.dataset.overlayRoot = '';                                    // no ring for the focus of the overlay itself (overlay.css)
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');   // by script only, never by Tab
  if (keepEditable) return;                                       // the focus and the keyboard stay in the field
  const target = lastInput === 'pointer'
    ? el                                                          // after a pointer: no ring on the first row
    : (el.querySelector('[data-autofocus]') || focusables(el)[0] || el);
  target.focus({ preventScroll: true });
}

/** Is it open? It leaves the stack at the moment it is closed, while the element stays about 400 ms for its slide. So
 * ask here and not the DOM. */
export function isOverlayOpen(el) {
  return !!el && stack.some((s) => s.el === el);
}

/** The top one that is open, from the stack for the same reason. clipboard.js puts its copy field in it, where the
 * focus may stay. */
export function topOverlayEl() { return stack.length ? stack[stack.length - 1].el : null; }

/** Closes one, the top one by default; true when one was closed. `{ instant: true }` leaves the slide out and takes
 * it away at once, with everything else as usual: for a sheet whose next step opens the keyboard, because one that
 * still slides at the foot would jump up with it. */
export function dismissOverlay(el, { instant = false } = {}) {
  const i = el ? stack.findIndex((s) => s.el === el) : stack.length - 1;
  if (i === -1 || stack.length === 0) return false;
  const [entry] = stack.splice(i, 1);
  if (entry.keepEditable) {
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

  /* After a quick reaction that was opened by a finger the focus never goes to a text field: Android would open the
   * keyboard. So a field that kept its focus loses it, and the way back skips a field. Only for the reaction
   * (`closedByReaction`): Copy, Select, Tip and Delete keep the keyboard, Reply and Edit focus the field themselves.
   * After a mouse or a key the focus goes back as usual. */
  const lo = liveOpts(entry);
  const touchRule = !!entry.touchOpen && !!lo.touchNoEditable && !!lo.closedByReaction;
  if (touchRule && entry.keepEditable && isEditableEl(document.activeElement)) {
    try { document.activeElement.blur(); } catch (e) {}
  }

  // The focus goes back only when it is still in the overlay or nowhere. When the control is gone, the next overlay
  // takes it.
  const active = document.activeElement;
  if (entry.el.contains(active) || active === document.body) {
    const opener = entry.opener;
    if (touchRule && isEditableEl(opener)) {
      if (entry.el.contains(active) && active && typeof active.blur === 'function') {
        try { active.blur(); } catch (e) {}   // it leaves the menu and goes to no field
      }
    } else if (opener && opener.isConnected && !opener.disabled && typeof opener.focus === 'function') {
      opener.focus({ preventScroll: true });
    } else {
      const top = stack[stack.length - 1];
      const f = top ? focusables(top.el) : [];
      if (f[0]) f[0].focus({ preventScroll: true });
    }
  }

  // gone after the slide; a timer in case its end is not told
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
    const host = entry.opts.host || document.body; // the page scrolls again when no other overlay stands in this host
    if (!stack.some((s) => (s.opts.host || document.body) === host)) {
      delete host.dataset.overlayOpen;
    }
    const cb = liveOpts(entry).onDismiss || entry.opts.onDismiss;   // the options of now
    if (cb) cb();
  };
  if (instant) {                                                  // no slide
    entry.el.style.transition = 'none';
    entry.scrim.style.transition = 'none';
    try { p1Shown(p1Kind(entry.el) + '-close'); } catch (e) {}   // temporary, goes out with the other [P1] log lines
    remove();
    return true;
  }
  entry.el.addEventListener('transitionend', onEnd);
  fallback = setTimeout(remove, 400); // longer than --duration-200; with reduced motion the slide is 0
  pendingRemoval.set(entry.el, remove);
  try { p1Shown(p1Kind(entry.el) + '-close'); } catch (e) {}   // temporary, goes out with the other [P1] log lines
  return true;
}

/* ——— Panels that cover a page ——— A panel over a page that is no overlay, such as Contacts or Send on the home
 * page. coverPage(el) is called when it is in its host and ends by itself when it leaves. Meanwhile every other
 * child of the host is `inert`, so rows that are drawn again under it are covered too; overlays above it and the
 * rail of a desktop are not.
 * `inert` comes after the slide, because it styles the whole page again; until then, and in a browser without it,
 * the focus listener brings the focus back. The focus goes into the panel, and at the end back to the control that
 * had it, but after a touch never into a text field. Panels can lie over panels and end in any order. */
const COVER_MS = 300;           // longer than the slide (subscreen-slide.js)
const covers = [];              // { el, host, opener }, the newest last
const coveredNodes = new Set(); // inert because of a panel; one that was inert before is never in here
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
  if (stack.length) return;                                       // an open overlay decides
  for (const n of underCovers()) if (n.contains(e.target)) { focusInto(covers[covers.length - 1].el); return; }
}
function endCovers() {
  const gone = covers.filter((c) => !c.el.isConnected);
  if (!gone.length) return;
  for (const c of gone) { covers.splice(covers.indexOf(c), 1); c.watch.disconnect(); }
  if (!covers.length) document.removeEventListener('focusin', onCoverFocusin);
  syncCovers();
  const { opener } = gone[0];                                     // of the outer one, when a step left together with its panel
  if (stack.length || !opener || !opener.isConnected || document.activeElement !== document.body) return;
  if (lastPointerType === 'touch' && lastInput === 'pointer' && isEditableEl(opener)) return;
  opener.focus({ preventScroll: true });
}
export function coverPage(el) {
  const active = document.activeElement, leaving = covers.find((c) => c.el.contains(active) && !c.el.contains(el));   // a panel that still slides out
  const cover = { el, host: el.parentNode, opener: leaving ? leaving.opener : active, watch: new MutationObserver(endCovers) };
  const title = el.querySelector('.c-topbar__title');             // its title names it for a screen reader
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

/* Temporary, goes out with the other [P1] log lines: which kind of overlay. */
function p1Kind(el) {
  return el.classList.contains('c-sheet') ? 'sheet' : el.classList.contains('c-modal') ? 'modal' : 'overlay';
}

/** For Back: closes the top overlay. True = the press is used up, also by one that is locked and stays (escDismiss:
 * false). */
export function dismissTopOverlay() {
  if (stack.length === 0) return false;
  const top = stack[stack.length - 1];
  if (liveOpts(top).escDismiss === false) return true;
  return dismissOverlay(top.el);
}
