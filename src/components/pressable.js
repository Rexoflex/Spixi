/** Press feedback for every page: one set of listeners on the document and one block in base.css. A new component
 * joins with its class in PRESSABLE_ROW or PRESSABLE_CONTROL.
 * Why not `:active`: on iOS it needs a touch handler and does not stop when the user scrolls. Why not `click`: it
 * comes at the release. touchstart is bound beside pointerdown, because Android makes pointer events out of touch
 * events and can send them late.
 * A press that becomes a scroll shows nothing: a row waits PRESS_PAINT_DELAY_MS before it paints. A tap that counts
 * fills the row to the end and then fades, also when it was very short. A control paints and lets go at once. With
 * reduced motion the durations are 0 and the tint is flat.
 * Call attachPressFeedback() once for each page; order does not matter. Never on two roots, one inside the other:
 * both would get the same events. Returns detach(). */

/* Rows get a tint only: a list row that scales looks like a button. */
export const PRESSABLE_ROW = [
  '.c-chatlist-item',
  '.c-contacts__row',
  '.c-txlist-item',
  /* a row with plain information does nothing at a tap, so it does not react */
  '.c-settings__row:not(.c-settings__row--static)',
  '.c-app-item',
  '.c-apps-recents__item',
  '.c-wallet-receive__contact',
  /* a contact in Send and Receive */
  '.c-contact-row',
  /* the row of a file in Downloads */
  '.c-settings-dl__open',
].join(',');

/* Controls get a tint and a small scale. */
export const PRESSABLE_CONTROL = [
  '.c-button',
  '.c-chip',
  '.c-bottomnav__item',
  '.fab',
  /* the banner that opens the catalogue of mini apps: one action, so a control */
  '.c-apps-explore',
].join(',');

const PRESS_MOVE_CANCEL_PX = 10;      // a longer way of the finger makes the press a scroll
/* A row waits this long before it paints, else a flick over a list would leave lit rows behind: the tint would be
 * seen before the 10 px that stop it. A tap that ends earlier paints at the release. Keep it well under 100 ms: a
 * row that does not answer looks broken. */
const PRESS_PAINT_DELAY_MS = 70;
const PRESS_SAFETY_MS = 1200;         // when the release never reaches the page
const FILL_FALLBACK_MS = 300;         // = --duration-300, when the token is unreadable
const FADE_FALLBACK_MS = 200;         // = --duration-200, when the token is unreadable

/* Read at each use, so a change to reduced motion counts at once. jsdom does not know the tokens and gets the
 * fallback. */
function readMs(prop, fallback) {
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(prop).trim();
    const n = parseFloat(raw);
    if (!Number.isFinite(n)) return fallback;
    return /ms\s*$/.test(raw) ? n : (/s\s*$/.test(raw) ? n * 1000 : n);
  } catch (e) { return fallback; }
}

/* The "hold" state must be painted before the fade starts. Without requestAnimationFrame a timer does it. */
const raf = (typeof requestAnimationFrame === 'function')
  ? (fn) => requestAnimationFrame(fn)
  : (fn) => setTimeout(fn, 16);
const caf = (typeof cancelAnimationFrame === 'function')
  ? (id) => cancelAnimationFrame(id)
  : (id) => clearTimeout(id);

const pressAttached = new WeakSet();

/* A screen that opens INSIDE the page calls clearPressFeedback(): it covers the list and does not hide the document,
 * so no pagehide and no visibilitychange comes, and a lit row would shine through or come back with the list. The
 * screen that opens calls it, not each place that opens one. */
const pressInstances = new Set();

export function clearPressFeedback() {
  for (const inst of Array.from(pressInstances)) {
    try { inst(); } catch (e) { /* one broken instance must not stop the others */ }
  }
}

export function attachPressFeedback({
  root = document, rows = PRESSABLE_ROW, controls = PRESSABLE_CONTROL,
} = {}) {
  const host = root === document ? document : root;
  if (pressAttached.has(host)) return () => {};
  pressAttached.add(host);

  const selector = rows + ',' + controls;
  let el = null, startX = 0, startY = 0, safety = 0;
  /* `pendingKind` is set when the press starts; `paintTimer` holds the paint of a row back */
  let paintTimer = 0;
  let pendingKind = '';
  let armAt = 0;                        // when this press started
  /* When the paint began: the release knows from it how much of the fill is still to come. performance.now(),
   * because the clock of the device can jump. */
  let pressStart = 0;
  /* Whether this press is a touch, decided when it starts: at the release the order of the events differs between
   * engines. */
  let gestureViaTouch = false;
  /* The time of the last touch event of any kind. A late pointerdown that Android makes out of a touch is known by
   * it, see onDown. */
  let lastTouchTs = -1e9;
  const stampTouch = (e) => {
    if (e && (e.touches || e.changedTouches)) lastTouchTs = performance.now();
  };
  /* From the moment a press becomes a scroll until the gesture ends, nothing may start it again: the second event
   * stream can come late and would light the rows under a flick. The timer is only for an end that never comes. */
  let cancelled = false, cancelExpiry = 0;
  /* Only while a finger is down may a scroll set `cancelled`. The list also scrolls after the release and when the
   * page scrolls by itself: no end event would follow, and the next tap would get no feedback. */
  let pointerDown = false;

  /* a TouchEvent has its place in touches[0], a PointerEvent in itself */
  const pos = (e) => (e.touches && e.touches[0]) || e;

  const clear = () => {
    clearTimeout(safety); safety = 0;
    clearTimeout(paintTimer); paintTimer = 0;   // a press that has not painted never will
    if (!el) return;
    delete el.dataset.pressed;
    delete el.dataset.pressarm;   // the layer is given back
    el = null;
  };

  /* Paints the press: a row after the delay or at a quick release, a control at once. pressStart is set here,
   * because the fill is counted from the moment it is seen, and once more in the next frame, when the transition
   * really starts.
   * What can have changed in the delay is tested again: select mode, a row that is gone, a control that is off. */
  const paintPress = () => {
    clearTimeout(paintTimer); paintTimer = 0;
    if (!el || ('pressed' in el.dataset)) return;
    if (!el.isConnected || el.closest('[data-selecting]')
      || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    el.dataset.pressed = pendingKind;
    pressStart = performance.now();
    const elAtPaint = el;
    raf(() => {
      if (el === elAtPaint && ('pressed' in elAtPaint.dataset)) pressStart = performance.now();
    });
  };

  /* A row after the release. It leaves `el`, so a scroll that goes on cannot stop it: first the fill runs to its end
   * (data-pressed stays), then the colour fades in place (data-pressfade "hold" → "out", base.css). Each timer has
   * an end, and each way out takes both marks away. One entry for a row, the newest wins. */
  /* When the list is built again in this time, the row is a new element and the rest of the fade is cut. The marks
   * are not moved to it: the timers hold the old element. */
  const afterlives = new Map();
  const killAfterlife = (elm) => {
    const a = afterlives.get(elm);
    if (!a) return;
    clearTimeout(a.t1); clearTimeout(a.t2); clearTimeout(a.t3);
    if (a.raf1 != null) caf(a.raf1);
    if (a.raf2 != null) caf(a.raf2);
    delete elm.dataset.pressed;
    delete elm.dataset.pressfade;
    delete elm.dataset.pressarm;
    afterlives.delete(elm);
  };
  const killAllAfterlives = () => {
    for (const elm of Array.from(afterlives.keys())) killAfterlife(elm);
  };
  const handoff = (elm, pressedAt, viaTouch) => {
    killAfterlife(elm);
    const fillMs = readMs('--duration-300', FILL_FALLBACK_MS);
    const fadeMs = readMs('--duration-200', FADE_FALLBACK_MS);
    const a = {
      at: performance.now(),
      viaTouch: viaTouch === true,
    };
    afterlives.set(elm, a);
    const beginFade = () => {
      if (afterlives.get(elm) !== a) return;
      delete elm.dataset.pressed;
      /* reduced motion: no fade, the tint just goes */
      if (fadeMs <= 0) { killAfterlife(elm); return; }
      /* "hold" is the same colour, flat, with no transition. Two frames, so that it is painted before the fade
       * starts. */
      elm.dataset.pressfade = 'hold';
      a.raf1 = raf(() => {
        a.raf2 = raf(() => {
          if (afterlives.get(elm) !== a) return;
          elm.dataset.pressfade = 'out';
          a.t2 = setTimeout(() => killAfterlife(elm), fadeMs + 100);
        });
      });
    };
    const remaining = fillMs - (performance.now() - pressedAt);
    if (remaining > 16) a.t1 = setTimeout(beginFade, remaining);
    else beginFade();
    /* If no frame comes (a page that is covered), this ends it all the same. */
    a.t3 = setTimeout(() => killAfterlife(elm), Math.max(remaining, 0) + fadeMs + 1500);
  };

  /* The press became a scroll or a drag: the tint goes, and nothing starts it again in this gesture. Without a
   * finger down it only clears. */
  const cancelGesture = () => {
    if (pointerDown) {
      cancelled = true;
      clearTimeout(cancelExpiry);
      // only for an end that never comes
      cancelExpiry = setTimeout(() => { cancelled = false; }, PRESS_SAFETY_MS);
    }
    clear();
  };

  /* The finger went up. A row goes on by itself until it has faded; a control lets go at once. */
  const endGesture = (e) => {
    /* for the test of a late pointerdown in the next press */
    stampTouch(e);
    pointerDown = false;
    cancelled = false;
    clearTimeout(cancelExpiry); cancelExpiry = 0;
    /* A tap quicker than the delay counts: paint now. A press that became a scroll has no `el` here. */
    if (el && !('pressed' in el.dataset) && pendingKind === 'row') paintPress();
    if (el && el.dataset.pressed === 'row') {
      const elm = el;
      el = null;
      clearTimeout(safety); safety = 0;
      clearTimeout(paintTimer); paintTimer = 0;
      handoff(elm, pressStart, gestureViaTouch || !!(e && (e.touches || e.changedTouches)));
      return;
    }
    clear();
  };

  /* The system took the gesture (on Android this is the scroll): clear at once. As a release it would fill a row at
   * every flick. */
  const abortGesture = (e) => {
    stampTouch(e);   // touchcancel has changedTouches
    pointerDown = false;
    cancelled = false;
    clearTimeout(cancelExpiry); cancelExpiry = 0;
    clear();
  };

  const onDown = (e) => {
    // The main button only: a right click or a second finger paints nothing.
    if (e.button != null && e.button !== 0) return;
    /* A touchstart with one finger always begins a gesture, so it ends `cancelled`, also when the gesture before had
     * no end event. The late event that `cancelled` is for is a PointerEvent and has no `touches`. */
    stampTouch(e);
    if (e.touches && e.touches.length === 1) {
      cancelled = false;
      clearTimeout(cancelExpiry); cancelExpiry = 0;
    }
    // Before the test below: a late event of a gesture that is cancelled still means a finger is down, and its end then
    // clears `cancelled`.
    pointerDown = true;
    // cancelled until the gesture ends
    if (cancelled) return;
    // two fingers are no tap
    if (e.touches && e.touches.length > 1) { cancelGesture(); return; }
    // `=== false`: an engine can leave isPrimary out.
    if (e.isPrimary === false) return;
    const t = e.target && e.target.closest ? e.target.closest(selector) : null;
    /* The late pointerdown that Android makes out of a tap can come after the release. It would stop the fade and
     * start a press with no finger down. Only a pointer event, only on a row that a touch lit a moment ago, and
     * never a real mouse or pen. It stands before clear(), so that it cannot stop a press on another row. */
    const gh = t && afterlives.get(t);
    if (gh && !e.touches && e.pointerType !== 'mouse' && e.pointerType !== 'pen'
      && gh.viaTouch && (performance.now() - gh.at) < 800) return;
    /* The second event stream of the same press: the timer and the first position stay, else the paint would come
     * later than the delay says. Pointer events only: a touchstart on the same row can be a real new tap and goes
     * through. When the pointer came first, the touch is noted here. */
    if (t && t === el && !e.touches && (performance.now() - armAt) < 300) {
      gestureViaTouch = gestureViaTouch || (performance.now() - lastTouchTs) < 300;
      return;
    }
    clear();
    if (!t) return;
    // A control that is off does not react; aria-disabled is for those that keep the focus.
    if (t.disabled || t.getAttribute('aria-disabled') === 'true') return;
    /* In select mode a tap only selects, so the row shows the selection and no press. */
    if (t.closest('[data-selecting]')) return;
    /* the buttons inside an app tile have a look of their own */
    if (t.matches('.c-app-item') && e.target.closest('.c-app-item__run, .c-app-item__menu, .c-app-item__info')) return;
    // A new press ends the fade of its own row. It paints at once only while the fill of the press before still runs;
    // in the fade it waits like any other, else a scroll that starts on a row just tapped would light it.
    const hadLiveFill = afterlives.has(t) && ('pressed' in t.dataset);
    killAfterlife(t);
    el = t;
    armAt = performance.now();
    pendingKind = t.matches(controls) ? 'control' : 'row';
    /* The layer of the fill is made ready at contact, for this one row only: a layer for each row would cost much
     * memory, and without one the first frames of the fill are dropped on Android. It goes at each clear and at the
     * end of the fade. */
    if (pendingKind === 'row') t.dataset.pressarm = '';
    /* a touchstart that comes second sets it right */
    gestureViaTouch = !!e.touches || (performance.now() - lastTouchTs) < 300;
    const p0 = pos(e);
    startX = p0.clientX; startY = p0.clientY;
    safety = setTimeout(clear, PRESS_SAFETY_MS);
    /* a control paints at contact, a row after the delay, except while its own fill still runs */
    if (pendingKind === 'control' || hadLiveFill) paintPress();
    else { clearTimeout(paintTimer); paintTimer = setTimeout(paintPress, PRESS_PAINT_DELAY_MS); }
  };

  const onMove = (e) => {
    stampTouch(e);   // a long hold stays a touch
    if (!el) return;
    const p = pos(e);
    // a longer way than the limit is a scroll
    if (Math.abs(p.clientX - startX) > PRESS_MOVE_CANCEL_PX
      || Math.abs(p.clientY - startY) > PRESS_MOVE_CANCEL_PX) cancelGesture();
  };

  // Passive: nothing here calls preventDefault, and scrolling stays smooth.
  const opts = { passive: true };
  host.addEventListener('touchstart', onDown, opts);   // comes at contact on Android
  host.addEventListener('touchmove', onMove, opts);
  host.addEventListener('touchend', endGesture, opts);
  host.addEventListener('touchcancel', abortGesture, opts);   // taken away, not lifted
  host.addEventListener('pointerdown', onDown, opts);
  host.addEventListener('pointermove', onMove, opts);
  host.addEventListener('pointerup', endGesture, opts);
  host.addEventListener('pointercancel', abortGesture, opts); // taken away, not lifted
  host.addEventListener('dragstart', cancelGesture, opts);
  // A scroll can start without a move over the limit (a list that goes on, a scroller inside, the keyboard). Capture
  // sees every scroller.
  host.addEventListener('scroll', cancelGesture, { passive: true, capture: true });
  // A page that goes out of sight must not come back with a lit row.
  /* `cancelled` is set here, also when no finger is down. The case that matters follows a finished tap: Android then
   * sends its late pointerdown, and with all marks cleared that event would start a new press on the page that just
   * opened. A real new tap starts with a touchstart, which ends `cancelled`. */
  const onHide = () => {
    pointerDown = false;
    cancelled = true;
    clearTimeout(cancelExpiry);
    cancelExpiry = setTimeout(() => { cancelled = false; }, PRESS_SAFETY_MS);
    clear();
    killAllAfterlives();
  };
  window.addEventListener('pagehide', onHide);
  document.addEventListener('visibilitychange', onHide);
  // the same for a screen that opens inside the page (clearPressFeedback)
  pressInstances.add(onHide);

  return function detach() {
    abortGesture();
    killAllAfterlives();
    pressInstances.delete(onHide);
    pressAttached.delete(host);
    host.removeEventListener('touchstart', onDown, opts);
    host.removeEventListener('touchmove', onMove, opts);
    host.removeEventListener('touchend', endGesture, opts);
    host.removeEventListener('touchcancel', abortGesture, opts);
    host.removeEventListener('pointerdown', onDown, opts);
    host.removeEventListener('pointermove', onMove, opts);
    host.removeEventListener('pointerup', endGesture, opts);
    host.removeEventListener('pointercancel', abortGesture, opts);
    host.removeEventListener('dragstart', cancelGesture, opts);
    host.removeEventListener('scroll', cancelGesture, { capture: true });
    window.removeEventListener('pagehide', onHide);
    document.removeEventListener('visibilitychange', onHide);
  };
}
