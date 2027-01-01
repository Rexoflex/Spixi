/** The navigation of the home page: a bar at the foot, on a desktop a rail at the side.
 * createBottomNav({ items: [{ id, label, icon, avatar, badge }], active, ariaLabel, variant: 'rail', logo, onChange
 * }). ariaLabel comes from the dictionary when it is left out; `logo` is for the rail only. setNavActive(nav, id)
 * and setNavBadge(nav, id, count) change it later. */
import { getStrings } from './strings-runtime.js';
import { icon, ICONS } from './icons.js';
import { formatCount } from './chatlist-item.js';
import { attachPhoneLandscape } from './landscape-runtime.js';
import { p1Shown } from './p1.js';   // temporary, goes out with the other [P1] log lines

export function createBottomNav({ items = [], active, strings = getStrings(), ariaLabel = strings.mainNav || 'Main', variant, logo, onChange } = {}) {
  const el = document.createElement('nav');
  el.className = 'c-bottomnav' + (variant === 'rail' ? ' c-bottomnav--rail' : '');
  if (variant === 'rail' && logo) {
    const lg = document.createElement('span');
    lg.className = 'c-bottomnav__logo';
    lg.setAttribute('aria-hidden', 'true');       // decoration
    lg.append(icon('logo', { size: 28 }));
    el.append(lg);
  }
  el.setAttribute('aria-label', ariaLabel);

  for (const item of items) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'c-bottomnav__item';
    btn.dataset.id = item.id;

    const iconwrap = document.createElement('span');
    iconwrap.className = 'c-bottomnav__iconwrap';
    if (item.avatar) {
      const img = document.createElement('img');
      img.className = 'c-bottomnav__avatar';
      img.src = item.avatar;
      img.alt = '';
      iconwrap.append(img);
    } else {
      // the outline; the filled one fades in when it is chosen
      const outline = icon(item.icon);
      outline.classList.add('c-bottomnav__icon');
      iconwrap.append(outline);
      if (ICONS[item.icon + '-filled']) {
        iconwrap.dataset.dual = ''; // only with a filled one
        const filled = icon(item.icon + '-filled');
        filled.classList.add('c-bottomnav__icon--filled');
        filled.setAttribute('aria-hidden', 'true');
        iconwrap.append(filled);
      }
    }

    const badge = document.createElement('span');
    badge.className = 'c-bottomnav__badge';
    badge.hidden = true;
    iconwrap.append(badge);

    const label = document.createElement('span');
    label.className = 'c-bottomnav__label';
    label.textContent = item.label;

    btn.append(iconwrap, label);
    btn.addEventListener('click', (e) => {
      // After a tap the focus stays on the item, and Android paints it like a second choice: so it goes. Only after a
      // pointer: a click from the keyboard has detail 0 and keeps its focus. Before the line below, so that a tap on
      // the chosen item clears it as well.
      if (e.detail) btn.blur();
      // the DOM holds the state: setNavActive can be called from outside
      if (btn.hasAttribute('aria-current')) return; // chosen already
      setNavActive(el, item.id);
      if (onChange) onChange(item.id);
      try { p1Shown(/^[a-z]{1,12}$/.test(item.id) ? 'tab-' + item.id : 'tab'); } catch (e) {}   // temporary, goes out with the other [P1] log lines
    });
    el.append(btn);
    if (item.badge) setNavBadge(el, item.id, item.badge);
  }

  if (active) setNavActive(el, active);
  return el;
}

/** Makes one item the chosen one. */
export function setNavActive(nav, id) {
  for (const btn of nav.querySelectorAll('.c-bottomnav__item')) {
    // 'page' is for a navigation, 'true' for a row of a list
    if (btn.dataset.id === id) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  }
}

/** The number on an item; 0 hides it. strings.unread names it for a screen reader. */
export function setNavBadge(nav, id, count, strings = getStrings()) {
  const btn = nav.querySelector('.c-bottomnav__item[data-id="' + id + '"]');
  const badge = btn && btn.querySelector('.c-bottomnav__badge');
  if (!badge) return;
  if (count > 0) {
    badge.textContent = formatCount(count);
    badge.setAttribute('aria-label', count + ' ' + (strings.unread || 'unread'));
    badge.hidden = false;
  } else {
    badge.hidden = true;
    badge.removeAttribute('aria-label');
  }
}

/* On an Android phone in landscape the bar becomes a rail at the side, because the height is scarce there. Not on
 * iOS, where the bar stays at the foot, and not on a desktop, which has its rail already. It follows data-landscape
 * (landscape-runtime.js), which comes from the device and not from the size of the page. The root gets
 * data-landscape-rail for the layout of the page. Returns a function that stops it. */
export function attachLandscapeRail(nav, { root = typeof document !== 'undefined' ? document.documentElement : null, w = typeof window !== 'undefined' ? window : null } = {}) {
  if (!nav || !root || !w) return () => {};
  if (root.hasAttribute('data-desktop')) return () => {};             // a desktop has its rail
  if (root.getAttribute('data-platform') !== 'android') return () => {};   // on iOS the bar stays at the foot
  const apply = (on) => {
    if (on) root.setAttribute('data-landscape-rail', ''); else root.removeAttribute('data-landscape-rail');
    nav.classList.toggle('c-bottomnav--rail', !!on);
  };
  const detachFlag = attachPhoneLandscape({ root, w, onChange: apply });
  apply(root.hasAttribute('data-landscape'));
  return () => {
    detachFlag();
    root.removeAttribute('data-landscape-rail');
    nav.classList.remove('c-bottomnav--rail');
  };
}
