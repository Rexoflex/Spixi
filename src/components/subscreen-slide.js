/* The slide of a view that a page opens inside itself, such as Send or Contacts. It has the same times and curves as
 * the slide of C# between pages (SpixiContentPage), or the two would look like different kinds of screens.
 * The stylesheet decides whether there is a motion: none on a desktop and with reduced motion. This file reads the
 * computed animation, and then only swaps the views.
 * In, the new view slides over the old one, which goes away afterwards; out, the view below is there already.
 * `animationend` can be missing (a hidden page, an element that was removed), so a timer ends each slide too. A page
 * that draws again during a slide calls settleSubscreenSlide(host) first. */

import { p1Shown } from './p1.js';   // temporary, goes out with the other [P1] log lines

const inflight = new WeakMap();   // host → { finish }

const ENTER_MS = 220;             // the same as SpixiContentPage.ScreenSlideInMs
const EXIT_MS = 160;              // the same as SpixiContentPage.ScreenSlideOutMs

/** Does the stylesheet give this element a slide? Asked of the computed style, so a desktop, reduced motion and a
 * missing stylesheet all say no. */
function grantsMotion(el) {
  try {
    const name = getComputedStyle(el).animationName;
    return !!name && name !== 'none';
  } catch (e) {
    return false;
  }
}

/** Ends the slide of `host` at once; without one nothing happens. */
export function settleSubscreenSlide(host) {
  const op = inflight.get(host);
  if (op) op.finish();
}

/** Runs one animation and calls `done` exactly one time: at its end, by the timer, or at once when there is no
 * motion. `positioned` = 'viewport' | 'host' | false (the element has a place of its own). */
function run(host, el, cls, positioned, ms, done) {
  settleSubscreenSlide(host);
  let settled = false;
  let timer = 0;
  /* On the way out the view lets taps through, and a tap in the first moments would reach what lies below. So a
   * clear layer takes the taps until the slide ends. Not on the way in: that view takes them itself. */
  let shield = null;
  if (cls === 'c-subslide--out' && el.ownerDocument && el.ownerDocument.body) {
    shield = el.ownerDocument.createElement('div');
    shield.className = 'c-subslide-shield';
    el.ownerDocument.body.append(shield);
  }
  const finish = () => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    if (shield) { try { shield.remove(); } catch (e) {} shield = null; }
    el.removeEventListener('animationend', onEnd);
    el.classList.remove('c-subslide', 'c-subslide--viewport', 'c-subslide--host', cls);
    if (host && host.classList) host.classList.remove('c-subslide-host');
    if (inflight.get(host) && inflight.get(host).finish === finish) inflight.delete(host);
    try { done(); } catch (e) { /* a throw of the caller must not stop the end */ }
  };
  const onEnd = (ev) => { if (ev.target === el) finish(); };
  el.classList.add('c-subslide');
  if (positioned === 'viewport') el.classList.add('c-subslide--viewport');
  else if (positioned === 'host') { el.classList.add('c-subslide--host'); if (host && host.classList) host.classList.add('c-subslide-host'); }
  el.classList.add(cls);
  if (!grantsMotion(el)) { finish(); return; }
  inflight.set(host, { finish });
  el.addEventListener('animationend', onEnd);
  timer = setTimeout(finish, ms * 2);   // in case the end is never told
}

/** In: `entering` slides over what is there, then swap() takes the old view away. Without a motion at once.
 * opts.positioned: 'viewport' (covers everything), 'host' (inside the host) or false; opts.append false = it is in
 * the page already. */
export function slideSubscreenIn(host, entering, swap, opts = {}) {
  const positioned = opts.positioned === undefined ? 'viewport' : opts.positioned;
  if (opts.append !== false && entering.parentNode !== host) host.append(entering);
  run(host, entering, 'c-subslide--in', positioned, ENTER_MS, () => { if (swap) swap(); });
  try { p1Shown('subscreen-open'); } catch (e) {}   // temporary, goes out with the other [P1] log lines
}

/** Out: `leaving` slides away over the view that the caller has put below it, then remove() runs. The caller changes
 * its state BEFORE this call; only the picture stays a moment longer. */
export function slideSubscreenOut(host, leaving, remove, opts = {}) {
  const positioned = opts.positioned === undefined ? 'viewport' : opts.positioned;
  if (leaving.classList.contains('c-subslide--out')) { settleSubscreenSlide(host); return; }
  const fin = remove || (() => leaving.remove());
  run(host, leaving, 'c-subslide--out', positioned, EXIT_MS, fin);
  try { p1Shown('subscreen-close'); } catch (e) {}   // temporary, goes out with the other [P1] log lines
}

/** Is there a slide on `host`? Only the tests ask. */
export function isSubscreenSliding(host) {
  return inflight.has(host);
}
