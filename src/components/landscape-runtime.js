/** Is the phone held sideways? `data-landscape` on the root says so. Asked of the DEVICE (screen.orientation) and not
 * of the page: a column, a keyboard or a divided screen can make a page wide or low while the phone stands upright.
 * Not for a tablet and not for a desktop. The stylesheets and the rail (bottomnav.js) use it. */
export const PHONE_SHORT_SIDE_MAX = 600;   // from here on it is a tablet; the same number as in HomePage.isPhoneDisplay
export const LANDSCAPE_FLAG = 'data-landscape';

export function isPhoneLandscape(w = typeof window !== 'undefined' ? window : null) {
  if (!w || !w.screen) return false;
  const sw = Number(w.screen.width) || 0, sh = Number(w.screen.height) || 0;
  if (!sw || !sh) return false;
  if (Math.min(sw, sh) >= PHONE_SHORT_SIDE_MAX) return false;   // a tablet
  const o = w.screen.orientation && typeof w.screen.orientation.type === 'string' ? w.screen.orientation.type : '';
  if (o) return o.indexOf('landscape') === 0;
  // WebKit before 16.4 has no screen.orientation and gives the size of the upright screen; window.orientation is all it
  // has.
  if (typeof w.orientation === 'number') return Math.abs(w.orientation) === 90;
  return sw > sh;   // nothing else: the form of the screen
}

/* The home page asks for it at two places. The number of them is counted, so that one that leaves does not take it
 * from the other. */
const flagRefs = new WeakMap();

export function attachPhoneLandscape({ root = typeof document !== 'undefined' ? document.documentElement : null, w = typeof window !== 'undefined' ? window : null, onChange } = {}) {
  if (!root || !w) return () => {};
  if (root.hasAttribute('data-desktop')) return () => {};
  flagRefs.set(root, (flagRefs.get(root) || 0) + 1);
  let last = null, detached = false;
  const apply = () => {
    const on = isPhoneLandscape(w);
    if (on) root.setAttribute(LANDSCAPE_FLAG, ''); else root.removeAttribute(LANDSCAPE_FLAG);
    if (on !== last) { last = on; if (typeof onChange === 'function') { try { onChange(on); } catch (e) { } } }
  };
  apply();
  const so = w.screen && w.screen.orientation;
  const hasSo = !!(so && typeof so.addEventListener === 'function');
  if (hasSo) so.addEventListener('change', apply);
  w.addEventListener('resize', apply);   // for a WebView without screen.orientation
  return () => {
    if (detached) return;
    detached = true;
    if (hasSo) so.removeEventListener('change', apply);
    w.removeEventListener('resize', apply);
    const left = (flagRefs.get(root) || 1) - 1;
    flagRefs.set(root, left);
    if (left <= 0) root.removeAttribute(LANDSCAPE_FLAG);   // the last one takes it away
  };
}
