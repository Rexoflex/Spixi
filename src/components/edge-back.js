/** The back swipe from the left edge. iOS gives the app no Back of its own, so the page reads the gesture.
 * attachEdgeBack({ onBack, target }) → detach(); onBack runs one time, when the finger has gone far enough; what
 * "back" means is up to the page.
 * One finger that starts within EDGE_PX of the edge and goes more to the side than up or down. Not while a text is
 * selected: that drag moves the handle of the selection. Not on a desktop. lock.html and call.html must not attach
 * it: a swipe must not leave them. On Android with gestures the system takes the edge. */
const EDGE_PX = 24;
const TRAVEL_PX = 70;
const DRIFT_PX = 50;
const MAX_MS = 700;

export function attachEdgeBack({ onBack, target = document } = {}) {
  if (typeof onBack !== 'function') return () => {};
  if (typeof document === 'undefined' || document.documentElement.hasAttribute('data-desktop')) return () => {};
  let x0 = 0, y0 = 0, t0 = 0, tracking = false, fired = false;
  const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
  const onStart = (e) => {
    if (e.touches.length !== 1) { tracking = false; return; }
    const t = e.touches[0];
    tracking = t.clientX <= EDGE_PX;
    fired = false;
    x0 = t.clientX; y0 = t.clientY; t0 = now();
  };
  const onMove = (e) => {
    if (!tracking || fired || e.touches.length !== 1) return;
    if (now() - t0 > MAX_MS) { tracking = false; return; }
    const t = e.touches[0];
    const dx = t.clientX - x0;
    const dy = Math.abs(t.clientY - y0);
    if (dy > DRIFT_PX && dy > dx) { tracking = false; return; }   // up or down: a scroll
    if (dy < DRIFT_PX && dx > Math.max(TRAVEL_PX, dy * 2)) {
      const sel = document.getSelection && document.getSelection();
      if (sel && !sel.isCollapsed) { tracking = false; return; }   // the handle of a selection
      fired = true; tracking = false;
      try { onBack(); } catch (_) { /* a throw must not stop the next one */ }
    }
  };
  const onEnd = () => { tracking = false; };
  target.addEventListener('touchstart', onStart, { passive: true });
  target.addEventListener('touchmove', onMove, { passive: true });
  target.addEventListener('touchend', onEnd, { passive: true });
  target.addEventListener('touchcancel', onEnd, { passive: true });
  return () => {
    target.removeEventListener('touchstart', onStart);
    target.removeEventListener('touchmove', onMove);
    target.removeEventListener('touchend', onEnd);
    target.removeEventListener('touchcancel', onEnd);
  };
}
