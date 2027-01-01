/** The apps that were used last, in a row above the list; hidden when there are none. A tap starts the app.
 * createAppsRecents(state, opts) → section; renderAppsRecents(el, state, opts) draws it again. */
import { getStrings } from './strings-runtime.js';
import { createAppIcon } from './apps-icon.js';
import { orderedRecents } from './apps-shell.js';

export function renderAppsRecents(el, state, opts = {}) {
  const strings = opts.strings || getStrings();
  el.textContent = '';
  const recents = orderedRecents(state, 8);
  if (!recents.length) { el.hidden = true; return el; }   // none yet
  el.hidden = false;

  const title = document.createElement('h2');
  title.className = 'c-apps-recents__title';
  title.textContent = strings.recentlyUsed || 'Recently used';
  el.append(title);

  const strip = document.createElement('div');
  strip.className = 'c-apps-recents__strip';
  for (const app of recents) {
    // plain buttons: another role would hide that they can be pressed
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'c-apps-recents__item';
    tile.setAttribute('aria-label', app.name || strings.app || 'App');
    tile.append(createAppIcon({ src: app.icon, name: app.name, size: 56 }));
    const nm = document.createElement('span');
    nm.className = 'c-apps-recents__name';
    nm.textContent = app.name || '';
    tile.append(nm);
    if (opts.onLaunch) tile.addEventListener('click', () => opts.onLaunch(app));
    strip.append(tile);
  }
  el.append(strip);
  return el;
}

export function createAppsRecents(state, opts = {}) {
  const el = document.createElement('section');
  el.className = 'c-apps-recents';
  renderAppsRecents(el, state, opts);
  return el;
}
