/** The icon of a mini app, or its first letter on a colour that its name picks, always the same one. createAppIcon({
 * src, name, size = 48 }) → span. */
import { icon } from './icons.js';
import { hashHue } from './avatar.js';

/** The first letter, or null. */
function appInitial(name) {
  const s = String(name || '').trim();
  if (!/^\p{L}/u.test(s)) return null;
  return [...s][0].toLocaleUpperCase();   // a whole character, never half of one
}

/** The colour with the letter or the sign; also in place of a picture that does not load. */
function renderAppPlaceholder(el, { name, size }) {
  const hue = hashHue(name || 'app');
  el.dataset.placeholder = '';
  el.style.setProperty('--ai-h1', hue);
  el.style.setProperty('--ai-h2', (hue + 40) % 360);
  const letter = appInitial(name);
  if (letter) {
    const t = document.createElement('span');
    t.className = 'c-app-icon__initial';
    t.setAttribute('aria-hidden', 'true');
    t.textContent = letter;
    el.append(t);
  } else {
    el.append(icon('apps', { size: Math.round(size * 0.5) }));
  }
}

export function createAppIcon({ src = null, name = '', size = 48 } = {}) {
  const el = document.createElement('span');
  el.className = 'c-app-icon';
  el.dataset.size = String(size);
  if (size !== 48 && size !== 64) { el.style.width = size + 'px'; el.style.height = size + 'px'; }

  if (src) {
    const img = document.createElement('img');
    img.className = 'c-app-icon__img';
    img.alt = '';                          // the name stands beside it
    img.draggable = false;
    // C# sends the whole picture as a data: URI: decoded beside the main thread, and only when it is near the screen.
    img.decoding = 'async';
    img.loading = 'lazy';
    // A picture that does not load must not show a broken one. The handler comes before src, because it can fail at
    // once.
    img.addEventListener('error', () => { img.remove(); renderAppPlaceholder(el, { name, size }); }, { once: true });
    img.src = src;
    el.append(img);
  } else {
    renderAppPlaceholder(el, { name, size });
  }
  return el;
}
