/** The list of all mini apps, with chips for their kinds. Without a list it says "coming soon" and has a button to
 * the web page. Nothing is loaded here: the page brings the list with setDiscoverFeed(el, feed, opts). The app does
 * not use it now.
 * createAppsDiscover({ strings, categories, ready, onCategory, onBrowseWeb, onOpen }). */
import { getStrings } from './strings-runtime.js';
import { createChip, setChipSelected } from './chip.js';
import { createButton } from './button.js';
import { createBadge } from './badge.js';
import { createAppIcon } from './apps-icon.js';
import { icon } from './icons.js';

const APP_CATEGORIES = ['All', 'AI', 'Games', 'IoT', 'Tools', 'Dev Tools'];

/* A sign that no label holds, to compare two lists. Written as fromCharCode: a real NUL byte in a source file stops
 * build-demo-bundle. */
const LIST_SEP = String.fromCharCode(0);

function chipRow(categories, strings, onPick) {
  const cats = document.createElement('div');
  cats.className = 'c-apps-discover__cats';
  cats.setAttribute('role', 'group');
  cats.setAttribute('aria-label', strings.categories || 'Categories');
  categories.filter(Boolean).forEach((cat, i) => {
    cats.append(createChip({
      label: cat, selected: i === 0,
      onClick: (e) => {
        for (const c of cats.children) setChipSelected(c, c === e.currentTarget);
        onPick(cat);
      },
      strings,
    }));
  });
  return cats;
}

/** The card of one app. */
function discoverCard(app, strings, onOpen) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'c-apps-discover__card';
  card.append(createAppIcon({ src: app.icon, name: app.name, size: 48 }));
  const text = document.createElement('span');
  text.className = 'c-apps-discover__cardtext';
  const nm = document.createElement('span');
  nm.className = 'c-apps-discover__cardname';
  nm.textContent = app.name || '';
  text.append(nm);
  if (app.publisher) {
    const pub = document.createElement('span');
    pub.className = 'c-apps-discover__cardpub';
    pub.textContent = app.publisher;
    text.append(pub);
  }
  card.append(text);
  if (app.installed) card.append(createBadge({ label: strings.installed || 'Installed', type: 'accent', icon: 'check' }));
  if (onOpen) card.addEventListener('click', () => onOpen(app));
  return card;
}

/** The apps of one kind. */
function renderLive(el, feed, category, { strings = getStrings(), onOpen } = {}) {
  const host = el.querySelector('.c-apps-discover__live');
  if (!host) return;
  host.textContent = '';
  const all = feed.apps || [];
  const inCat = (a) => category === 'All' || !category || a.category === category;

  const featured = all.filter((a) => a.featured && inCat(a));
  if (featured.length) {
    const ftitle = document.createElement('h3');
    ftitle.className = 'c-apps-discover__sectiontitle';
    ftitle.textContent = strings.featured || 'Featured';
    const strip = document.createElement('div');
    strip.className = 'c-apps-discover__featured';
    for (const app of featured) {
      // plain buttons: another role would hide that they can be pressed
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'c-apps-discover__ftile';
      tile.append(createAppIcon({ src: app.icon, name: app.name, size: 56 }));
      const nm = document.createElement('span');
      nm.className = 'c-apps-discover__fname';
      nm.textContent = app.name || '';
      tile.append(nm);
      if (app.installed) tile.dataset.installed = '';
      if (onOpen) tile.addEventListener('click', () => onOpen(app));
      strip.append(tile);
    }
    host.append(ftitle, strip);
  }

  const rest = all.filter(inCat);
  if (rest.length) {
    const grid = document.createElement('div');
    grid.className = 'c-apps-discover__grid';
    for (const app of rest) grid.append(discoverCard(app, strings, onOpen));
    host.append(grid);
  } else {
    const empty = document.createElement('p');
    empty.className = 'c-apps-discover__empty';
    empty.setAttribute('role', 'note');
    empty.textContent = (strings.discoverEmptyCat || 'No {cat} apps yet. Check back soon.')
      .split('{cat}').join(category || '');
    host.append(empty);
  }
}

export function createAppsDiscover({ strings = getStrings(), categories = APP_CATEGORIES, ready = false, onCategory, onBrowseWeb, onOpen } = {}) {
  const el = document.createElement('div');
  el.className = 'c-apps-discover';
  if (!ready) el.dataset.parked = '';

  el.append(chipRow(categories, strings, (cat) => {
    if (el.dataset.parked === undefined) renderLive(el, el._feed || { apps: [] }, cat, { strings, onOpen: el._onOpen });
    el._category = cat;
    if (onCategory) onCategory(cat);
  }));
  el._category = categories[0] || 'All';

  if (ready) {
    const live = document.createElement('div');
    live.className = 'c-apps-discover__live';
    el.append(live);
  } else {
    const soon = document.createElement('div');
    soon.className = 'c-apps-discover__soon';
    soon.setAttribute('role', 'note');
    soon.append(icon('rocket', { size: 32 }));
    const t = document.createElement('p');
    t.textContent = strings.discoverSoon
      || 'The Spixi Mini App directory is coming soon. You’ll browse and install featured apps right here.';
    soon.append(t);
    if (onBrowseWeb) {                                   // the web page is there already
      soon.append(createButton({
        label: strings.browseWeb || 'Browse on the web', type: 'outline', size: 44,
        icon: icon('arrow-right', { size: 18 }), iconPosition: 'trailing',
        onClick: onBrowseWeb,
      }));
    }
    el.append(soon);
  }
  return el;
}

/** The list has come, or a newer one (`feed` from parseAppsFeed). The chosen kind stays when it is still there. */
export function setDiscoverFeed(el, feed, { strings = getStrings(), onCategory, onOpen } = {}) {
  if (!el || !feed) return el;
  el._feed = feed;
  el._onOpen = onOpen;
  delete el.dataset.parked;

  const soon = el.querySelector('.c-apps-discover__soon');
  if (soon) soon.remove();
  if (!el.querySelector('.c-apps-discover__live')) {
    const live = document.createElement('div');
    live.className = 'c-apps-discover__live';
    el.append(live);
  }
  if (feed.categories && feed.categories.length) {
    const current = el.querySelector('.c-apps-discover__cats');
    const shown = current ? [...current.querySelectorAll('.c-chip')].map((c) => c.textContent) : [];
    if (shown.join(LIST_SEP) !== feed.categories.join(LIST_SEP)) {
      const fresh = chipRow(feed.categories, strings, (cat) => {
        renderLive(el, el._feed, cat, { strings, onOpen });
        el._category = cat;
        if (onCategory) onCategory(cat);
      });
      if (current) current.replaceWith(fresh); else el.prepend(fresh);
      el._category = feed.categories[0];
    }
  }
  if (!feed.categories || !feed.categories.includes(el._category)) el._category = 'All';
  renderLive(el, feed, el._category, { strings, onOpen });
  return el;
}
