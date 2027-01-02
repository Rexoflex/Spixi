/** A row that is pulled aside: Mute on one side, Pin on the other, each only with its capability.
 * wrapChatRowSwipe(rowEl, { chat, capabilities, strings, onAction, rtl }) → the row in a wrapper, or the row itself
 * when there is nothing to do. closeChatRowSwipe() closes an open one; call it before the list is drawn again.
 * A long pull does it at once, a shorter one leaves the button open; one row is open at a time. Only for a finger:
 * the menu does the same for the keys and a screen reader, so the buttons here are hidden from them. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';

const SWIPE_OPEN_PX = 76;         // how far an open button stands out, the min-width of the stylesheet
const SWIPE_COMMIT_RATIO = 0.4;   // beyond this part of the row it is done at once
const SWIPE_DIRLOCK_PX = 8;       // so far until it is clear whether the finger goes sideways

let currentClose = null;          // closes the open row
function closeCurrent() { if (currentClose) { const c = currentClose; currentClose = null; c(); } }

/** Closes the open row; call it before the list is drawn again. */
export function closeChatRowSwipe() { closeCurrent(); }

export function wrapChatRowSwipe(rowEl, { chat = {}, capabilities = {}, strings = getStrings(), onAction, rtl } = {}) {
  const dir = rtl != null ? rtl
    : (typeof document !== 'undefined' && document.documentElement.getAttribute('dir') === 'rtl');
  // Left and right as on screen; a right-to-left page swaps them.
  /* Mute at the start, Pin at the end. */
  const leftAction = dir ? 'pin' : 'mute';
  const rightAction = dir ? 'mute' : 'pin';
  const enabled = (a) => (a === 'pin' ? !!capabilities.pin : !!capabilities.mute);
  const leftEnabled = enabled(leftAction);
  const rightEnabled = enabled(rightAction);
  if (!leftEnabled && !rightEnabled) return rowEl;   // nothing to do
  /* Not on a desktop: dragging with a mouse is no swipe, and there is the right click. */
  if (typeof document !== 'undefined' && document.documentElement.hasAttribute('data-desktop')) return rowEl;

  const wrap = document.createElement('div');
  wrap.className = 'c-swipe';

  const actionBtn = (action, side) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-swipe__action c-swipe__action--' + side;
    b.dataset.action = action;
    b.tabIndex = -1;                          // for a finger only, the menu is the way for the others
    b.setAttribute('aria-hidden', 'true');
    const label = action === 'pin'
      ? (chat.pinned ? (strings.unpin || 'Unpin') : (strings.pin || 'Pin'))
      : (chat.muted ? (strings.unmute || 'Unmute') : (strings.mute || 'Mute'));
    const glyph = action === 'pin'
      ? (chat.pinned ? 'pinned-off' : 'pin')
      : (chat.muted ? 'bell' : 'bell-off');
    b.append(icon(glyph, { size: 22 }));
    const t = document.createElement('span');
    t.className = 'c-swipe__label';
    t.textContent = label;
    b.append(t);
    b.setAttribute('aria-label', label);
    b.addEventListener('click', () => fire(action));
    return b;
  };
  if (leftEnabled) wrap.append(actionBtn(leftAction, 'left'));
  if (rightEnabled) wrap.append(actionBtn(rightAction, 'right'));

  const content = document.createElement('div');
  content.className = 'c-swipe__content';
  content.append(rowEl);
  wrap.append(content);

  let offset = 0;                 // how far it is pulled, in px
  let startX = 0, startY = 0, startOffset = 0;
  let dragging = false, decided = false, horiz = false, swiped = false;

  const setX = (x, animate) => {
    content.style.transition = animate ? '' : 'none';   // '' = with the transition of the stylesheet
    content.style.transform = x ? 'translateX(' + x + 'px)' : '';
    offset = x;
  };
  const close = () => { setX(0, true); delete wrap.dataset.open; if (currentClose === close) currentClose = null; };
  const openTo = (x) => { closeCurrent(); setX(x, true); wrap.dataset.open = ''; currentClose = close; };
  /* First back to rest, then the action, because it draws the list again and would cut the motion off. A timer does
   * it when the end is never told (reduced motion, a hidden row). */
  const fire = (action) => {
    delete wrap.dataset.open;
    if (currentClose === close) currentClose = null;
    let done = false;
    const go = (e) => {
      /* Only the transform of the content counts: the events of other parts of the row come up here too, and
       * earlier. */
      if (e && (e.target !== content || e.propertyName !== 'transform')) return;
      if (done) return;
      done = true;
      content.removeEventListener('transitionend', go);
      if (onAction) onAction(action);
    };
    if (!offset) { go(); return; }                 // at rest already
    content.addEventListener('transitionend', go);
    setTimeout(go, 280);                           // longer than the motion
    setX(0, true);
  };

  /* swipeTouchLock: a pull sideways also stops its touchmoves, so that the browser makes no scroll of it. Such a
   * scroll moves nothing, but the next tap would only stop it and do nothing else. */
  const lockCap = () => { const c = capabilities.swipeTouchLock; return !!(typeof c === 'function' ? c() : c); };
  let lockArmed = false;
  const armTouchLock = () => {
    if (lockArmed || !lockCap()) return;
    lockArmed = true;
    content.addEventListener('touchmove', (e) => {
      if (dragging && horiz && e.cancelable && lockCap()) e.preventDefault();
    }, { passive: false });
  };
  armTouchLock();

  content.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    armTouchLock();
    swiped = false;                                         // each press starts anew
    if (currentClose && currentClose !== close) closeCurrent();   // another row closes the open one
    startX = e.clientX; startY = e.clientY; startOffset = offset;
    dragging = true; decided = false; horiz = false;
  });
  content.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (!decided) {
      // with the lock by the distance: Chromium starts to scroll at 8 dp
      if (Math.abs(dx) < SWIPE_DIRLOCK_PX && Math.abs(dy) < SWIPE_DIRLOCK_PX && !(lockCap() && Math.hypot(dx, dy) >= SWIPE_DIRLOCK_PX)) return;
      decided = true;
      horiz = Math.abs(dx) > Math.abs(dy);
      if (horiz) {
        swiped = true;
        // Ends a long press that waits on the ROW. The event does not bubble, or it would end this pull too.
        try { rowEl.dispatchEvent(new Event('pointercancel', { bubbles: false })); } catch (_) {}
        if (content.setPointerCapture) { try { content.setPointerCapture(e.pointerId); } catch (_) {} }
      }
    }
    if (!horiz) return;            // up or down: the list scrolls
    e.preventDefault();
    let x = startOffset + dx;
    if (x > 0 && !leftEnabled) x = 0;      // nothing on that side
    if (x < 0 && !rightEnabled) x = 0;
    const w = wrap.offsetWidth || 320;
    x = Math.max(-w, Math.min(w, x));
    setX(x, false);
  });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    if (!horiz) return;            // nothing was pulled
    const w = wrap.offsetWidth || 320;
    const commit = w * SWIPE_COMMIT_RATIO;
    if (offset >= commit && leftEnabled) return fire(leftAction);
    if (offset <= -commit && rightEnabled) return fire(rightAction);
    if (offset >= SWIPE_OPEN_PX && leftEnabled) return openTo(SWIPE_OPEN_PX);
    if (offset <= -SWIPE_OPEN_PX && rightEnabled) return openTo(-SWIPE_OPEN_PX);
    close();
  };
  content.addEventListener('pointerup', end);
  content.addEventListener('pointercancel', end);

  // The click after a pull opens no chat, and a tap on an open row closes it.
  content.addEventListener('click', (e) => {
    if (swiped) { e.preventDefault(); e.stopPropagation(); swiped = false; return; }
    if (wrap.dataset.open !== undefined) { e.preventDefault(); e.stopPropagation(); close(); }
  }, true);

  return wrap;
}
