/** One installed app, as a row or a card. Its buttons stand beside each other, because a button cannot hold a button:
 * the large one (onOpen), and, each only with its function, info (onInfo), the menu (onMenu) and Run (onRun). With
 * onRun the large one opens the details and says so.
 * createAppItem({ id, name, creator, icon, layout, strings, onOpen, onInfo, onMenu, onRun }) → div. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createAppIcon } from './apps-icon.js';

export function createAppItem({ id, name = '', creator = '', icon: iconSrc = null, layout = 'list', strings = getStrings(), onOpen, onInfo, onMenu, onRun } = {}) {
  const el = document.createElement('div');
  el.className = 'c-app-item';
  el.dataset.layout = layout === 'grid' ? 'grid' : 'list';
  if (id != null) el.dataset.appId = String(id);

  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'c-app-item__open';
  const label = name || (strings.app || 'App');
  // its name says what it does
  open.setAttribute('aria-label', onRun ? (strings.appOpenDetails || 'Open details for {name}').split('{name}').join(label) : label);
  open.append(createAppIcon({ src: iconSrc, name, size: layout === 'grid' ? 64 : 48 }));

  const text = document.createElement('span');
  text.className = 'c-app-item__text';
  const nm = document.createElement('span');
  nm.className = 'c-app-item__name';
  nm.textContent = name;                                 // from the maker of the app: textContent only
  text.append(nm);
  if (creator) {
    const cr = document.createElement('span');
    cr.className = 'c-app-item__creator';
    cr.textContent = creator;
    text.append(cr);
  }
  open.append(text);
  if (onOpen) open.addEventListener('click', () => onOpen({ id, name, creator }));
  el.append(open);

  // info, in place of a menu
  if (onInfo) {
    const infoBtn = document.createElement('button');
    infoBtn.type = 'button';
    infoBtn.className = 'c-app-item__info';
    infoBtn.setAttribute('aria-label', (strings.appDetails || 'App details') + (name ? ', ' + name : ''));
    infoBtn.append(icon('info-circle', { size: 24 }));
    infoBtn.addEventListener('click', (e) => { e.stopPropagation(); onInfo({ id, name, creator }, infoBtn); });
    el.append(infoBtn);
  }

  // the menu
  if (onMenu) {
    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.className = 'c-app-item__menu';
    menuBtn.setAttribute('aria-label', (strings.moreOptions || 'More options') + (name ? ', ' + name : ''));
    menuBtn.append(icon('dots', { size: 24 }));
    menuBtn.addEventListener('click', (e) => { e.stopPropagation(); onMenu({ id, name, creator }, menuBtn); });
    el.append(menuBtn);
  }

  // Run
  if (onRun) {
    const runBtn = document.createElement('button');
    runBtn.type = 'button';
    runBtn.className = 'c-app-item__run';
    runBtn.setAttribute('aria-label', (strings.appRun || 'Run {name}').split('{name}').join(label));
    runBtn.append(icon('player-play', { size: 18 }));
    runBtn.addEventListener('click', (e) => { e.stopPropagation(); onRun({ id, name, creator }, runBtn); });
    el.append(runBtn);
  }

  return el;
}
