/**
 * bubble-parts: the round button of a bubble and its ring. One of each, for the file, the photo, the GIF, the voice
 * message, the call and the mini app (the face with the small circle is markFace, avatar.js: the transaction list has it too).
 *
 * createRound({ glyph, tone, label, onClick })
 *   onClick → a <button> with a name (and a 44 px target); without it a <span>: the bubble around it is the button
 *   tone    → 'fill' (an action) · 'tonal' (runs, or a second action) · 'error' · 'paper' (on the strong sent bubble) · 'scrim' (on a picture)
 * paintRing(host, mode, pct) → '' no ring · 'pct' the share that is done · 'turn' it runs, no share known · 'still' a full ring that stands (the send is overdue: nothing claims progress)
 */
import { icon } from './icons.js';

export function createRound({ glyph = '', tone = 'fill', label = '', onClick = null } = {}) {
  const el = document.createElement(onClick ? 'button' : 'span');
  el.className = 'c-round';
  el.dataset.tone = tone;
  if (onClick) {
    el.type = 'button';
    if (label) { el.setAttribute('aria-label', label); el.title = label; }
    el.addEventListener('click', onClick);
  }
  if (glyph) el.append(icon(glyph, { size: 20 }));
  return el;
}

/** The call to action of everything that waits for a tap (a file, a voice message, a GIF): a mouse clicks, a finger taps (#1147 (3)). */
export function loadCta(strings) {
  return document.documentElement.hasAttribute('data-desktop') ? (strings.clickToLoad || 'Click to load') : (strings.tapToLoad || 'Tap to load');
}

/* SVG circles, no conic-gradient and no mask (the WebView baseline); pathLength 100 makes the dash a plain percentage */
const SVG_NS = 'http://www.w3.org/2000/svg';
export function paintRing(host, mode, pct = 0) {
  let ring = host.querySelector(':scope > .c-ring');
  if (!mode) { if (ring) ring.remove(); return; }
  if (!ring) {
    ring = document.createElementNS(SVG_NS, 'svg');
    ring.setAttribute('class', 'c-ring');
    ring.setAttribute('viewBox', '0 0 40 40');
    ring.setAttribute('aria-hidden', 'true');
    ring.setAttribute('focusable', 'false');
    for (const cls of ['c-ring__track', 'c-ring__arc']) {
      const c = document.createElementNS(SVG_NS, 'circle');
      for (const [k, v] of [['class', cls], ['cx', 20], ['cy', 20], ['r', 17], ['pathLength', 100]]) c.setAttribute(k, v);
      ring.append(c);
    }
    host.append(ring);
  }
  ring.dataset.mode = mode;
  const p = mode === 'pct' ? Math.max(0, Math.min(100, Math.round(Number(pct) || 0))) : mode === 'turn' ? 25 : 100;
  ring.lastChild.setAttribute('stroke-dasharray', p + ' 100');
}
