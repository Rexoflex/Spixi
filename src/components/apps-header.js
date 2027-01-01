/** The top of the mini apps: the search, the button for rows or cards, and the banner that opens the web page with
 * all apps. createAppsHeader({ layout, strings, discover, onQuery, onToggleLayout(next), onExplore }). The button
 * shows the layout that a tap brings. */
import { getStrings } from './strings-runtime.js';
import { createSearchField } from './search-field.js';
import { icon } from './icons.js';
import { illustrationFor } from './illustrations.js';

export function createAppsHeader({ layout = 'list', strings = getStrings(), discover = false, exploreImage = null, onQuery, onToggleLayout, onExplore } = {}) {
  const el = document.createElement('div');
  el.className = 'c-apps-header';

  /* the search and the button */
  const row = document.createElement('div');
  row.className = 'c-apps-header__row';
  row.append(createSearchField({
    placeholder: strings.searchApps || 'Find installed apps',
    onInput: (v) => { if (onQuery) onQuery(v); },
    strings,
  }));

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'c-apps-header__toggle u-hover';
  let current = layout === 'grid' ? 'grid' : 'list';
  const applyToggle = (lay) => {
    current = lay;
    toggle.dataset.layout = lay;
    const target = lay === 'list' ? 'grid' : 'list';        // what a tap brings
    toggle.textContent = '';
    toggle.append(icon(target === 'grid' ? 'layout-grid' : 'menu-2', { size: 22 }));
    toggle.setAttribute('aria-label', target === 'grid'
      ? (strings.viewAsGrid || 'View as grid')
      : (strings.viewAsList || 'View as list'));
  };
  applyToggle(current);
  toggle.addEventListener('click', () => {
    const next = current === 'grid' ? 'list' : 'grid';
    applyToggle(next);
    if (onToggleLayout) onToggleLayout(next);
  });
  row.append(toggle);
  el.append(row);

  /* The banner opens the web page in the browser. */
  const banner = document.createElement('button');
  banner.type = 'button';
  banner.className = 'c-apps-explore';
  const btext = document.createElement('span');
  btext.className = 'c-apps-explore__text';
  const bt1 = document.createElement('span');
  bt1.className = 'c-apps-explore__title';
  bt1.textContent = strings.exploreTitle || 'Not sure where to start?';
  const bt2 = document.createElement('span');
  bt2.className = 'c-apps-explore__cta';
  const ctaText = strings.exploreCta || 'Explore Spixi Mini Apps';
  bt2.append(document.createTextNode(ctaText), icon('arrow-right', { size: 18 }));
  btext.append(bt1, bt2);
  banner.append(btext);
  // The drawing stands BESIDE the text and not below it, so that it never covers it in a narrow window. It is
  // decoration: without it the banner works the same.
  const exploreArt = illustrationFor(exploreImage);
  if (exploreArt) {
    /* The drawing of illustrations.js, at the lower right. */
    const art = exploreArt({ className: 'c-apps-explore__illo' });
    art.setAttribute('preserveAspectRatio', 'xMaxYMax meet');
    banner.append(art);
  } else if (exploreImage) {
    const illo = document.createElement('img');
    illo.className = 'c-apps-explore__illo';
    illo.alt = '';
    illo.draggable = false;
    illo.decoding = 'async';                 // a large picture must not hold up the first drawing
    // and it is loaded only when this tab shows
    illo.loading = 'lazy';
    illo.addEventListener('error', () => illo.remove(), { once: true });
    illo.src = exploreImage;
    banner.append(illo);
  }
  banner.setAttribute('aria-label', bt1.textContent + ' ' + ctaText);
  banner.addEventListener('click', () => { if (onExplore) onExplore(); });
  el.append(banner);

  return el;
}

/** No app installed: the search and the button go, the banner stays. */
export function setAppsHeaderEmpty(el, empty) {
  if (!el) return el;
  if (empty) el.dataset.empty = '';
  else delete el.dataset.empty;
  return el;
}
