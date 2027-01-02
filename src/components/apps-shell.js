/** The list of the installed mini apps, as rows or as cards: the model ({ apps, query, layout }) and how it is drawn.
 * The search works on the model. Options: onLaunch(app), onOpen(app) (details), onUninstall(app), onAddApp,
 * emptyIllustration, appRun (a tap opens the details and a button starts the app; no menu), zeroReady.
 * A row is used again as long as nothing that shows has changed: each letter of a search draws the list, and C#
 * sends the whole list after a change; a new <img> would decode its large picture again. The rows outlive the empty
 * moment between clearApps and the first addApp. */
import { getStrings } from './strings-runtime.js';
import { createAppItem } from './apps-item.js';
import { openAppMenu } from './apps-menu.js';
import { createEmptyState } from './empty-state.js';

/* ——— the model (no DOM) ——— */

/** Searches in the name and the maker; an empty search finds all. */
export function appMatchesQuery(app, needle) {
  const q = (needle || '').trim().toLocaleLowerCase();
  if (!q) return true;
  if ((app.name || '').toLocaleLowerCase().includes(q)) return true;
  return (app.creator || '').toLocaleLowerCase().includes(q);
}

/** The apps that show, in the order of C#. */
export function orderedApps(state) {
  return (state.apps || [])
    .filter(Boolean)                                   // C# can leave a hole
    .filter((a) => appMatchesQuery(a, state.query));
}

/** The apps that were used last, newest first. An app that is gone drops out. */
export function recordRecent(state, app) {
  if (!app || app.id == null) return state;
  const arr = (state.recents || []).filter((x) => x !== app.id);
  arr.unshift(app.id);
  state.recents = arr.slice(0, 12);
  return state;
}
export function orderedRecents(state, limit = 8) {
  const byId = new Map((state.apps || []).filter(Boolean).map((a) => [a.id, a]));
  return (state.recents || [])
    .map((id) => byId.get(id))
    .filter(Boolean)
    .slice(0, limit);
}

/* ——— drawing ——— */

function appsEmptyCopy(state, strings) {
  const q = (state.query || '').trim();
  if (q) return (strings.appsEmptySearch || 'No apps match “{q}”').split('{q}').join(q);
  return strings.appsEmptyAll || 'No mini apps yet';
}

/* The rows that can be used again, for each list, by the id of the app. They stay through an empty drawing on
 * purpose; ROW_CACHE_MAX limits them. */
const listCaches = new WeakMap();
const ROW_CACHE_MAX = 64;

function cacheFor(listEl) {
  let c = listCaches.get(listEl);
  if (!c) { c = { rows: new Map(), live: new Map(), empty: null, emptyKind: null }; listCaches.set(listEl, c); }
  return c;
}
function rowKey(app, i) {
  return (app && app.id != null && app.id !== '') ? 'id:' + app.id : 'ix:' + i;
}
/** Compared field by field: to join them would copy the whole picture each time. */
function rowFresh(hit, a, layout, hasInfo, hasMenu, hasRun) {
  return !!hit
    && hit.hasRun === hasRun
    && hit.layout === layout
    && hit.name === (a.name || '')
    && hit.creator === (a.creator || '')
    && hit.icon === (a.icon || null)
    && hit.hasInfo === hasInfo
    && hit.hasMenu === hasMenu;
}

/** What shows without a row: with no app at all the drawing and the button, for a search that finds nothing one line.
 * Null while C# still sends the list. */
function appsEmptyNode(cache, state, opts, strings) {
  const q = (state.query || '').trim();
  // The kind says what the element holds, so that one made without a drawing or a button is not used again when they
  // are there.
  const kind = q ? 'search' : 'all:' + (opts.emptyIllustration ? 'i' : '-') + (opts.onAddApp ? 'a' : '-');
  // "No mini apps" says something about the account, and while the list still comes nobody knows. With `zeroReady:
  // false` nothing shows; the page opens it when the list is there. A search that finds nothing always shows its line.
  if (kind !== 'search' && opts.zeroReady === false) return null;
  if (cache.empty && cache.emptyKind === kind) {
    if (kind === 'search') cache.empty.textContent = appsEmptyCopy(state, strings);
    return cache.empty;
  }
  let el;
  if (kind === 'search') {
    el = document.createElement('div');
    el.className = 'c-apps-empty';
    el.setAttribute('role', 'note');
    el.textContent = appsEmptyCopy(state, strings);
  } else {
    el = createEmptyState({
      illustration: opts.emptyIllustration || null,
      glyph: 'apps',
      title: strings.appsEmptyTitle || 'Mini apps, right inside Spixi',
      body: strings.appsEmptyBody
        || 'Games, tools and AI that run directly in your chats.',
      actionLabel: opts.onAddApp ? (strings.addApp || 'Add app') : '',
      actionIcon: 'circle-plus',
      onAction: opts.onAddApp || null,
    });
    el.classList.add('c-apps-empty-state');
  }
  cache.empty = el;
  cache.emptyKind = kind;
  return el;
}

/** Draws the list. data-layout says rows or cards. Nothing changes in the page when nothing has changed in the list. */
export function renderAppsList(listEl, state, opts = {}) {
  const strings = opts.strings || getStrings();
  const layout = state.layout === 'grid' ? 'grid' : 'list';
  listEl.dataset.layout = layout;

  const cache = cacheFor(listEl);
  const apps = orderedApps(state);
  /* With `appRun` a tap opens the details and a button starts the app; no menu and no info button then. */
  const hasRun = !!(opts.appRun && opts.onOpen && opts.onLaunch);
  const hasInfo = !hasRun && !!(opts.appMenu === false && opts.onOpen);
  const hasMenu = !hasRun && opts.appMenu !== false;

  // Two apps with the same id must still give two rows: one element cannot stand at two places. So the second gets a
  // key by its place.
  const seenKeys = new Set();
  const keys = apps.map((a, i) => {
    const k = rowKey(a, i);
    if (!seenKeys.has(k)) { seenKeys.add(k); return k; }
    return k + '#' + i;
  });

  // First the list of what is there now: the handlers of a row that is used again look their app up in it, and never
  // hold an old one.
  cache.live.clear();
  apps.forEach((a, i) => cache.live.set(keys[i], a));

  const nodes = apps.map((a, i) => {
    const key = keys[i];
    const hit = cache.rows.get(key);
    if (rowFresh(hit, a, layout, hasInfo, hasMenu, hasRun)) return hit.el;
    const cur = () => cache.live.get(key) || a;          // the app of now
    const el = createAppItem({
      ...a, layout, strings,
      onOpen: hasRun ? () => opts.onOpen(cur()) : (opts.onLaunch ? () => opts.onLaunch(cur()) : undefined),
      onRun: hasRun ? () => opts.onLaunch(cur()) : undefined,
      // The info button, only without a menu.
      onInfo: hasInfo ? () => opts.onOpen(cur()) : undefined,
      onMenu: !hasMenu ? undefined : (_app, btn) => openAppMenu({
        app: cur(), host: opts.host, strings,
        row: btn && btn.closest ? btn.closest('.c-app-item') : null, anchor: btn || null,   // on a phone the menu stands at its row
        allowInvite: !!opts.onLaunchMulti,   // no line that does nothing
        onAction: (action) => applyAppAction(listEl, state, cur(), action, opts),
      }),
    });
    cache.rows.set(key, { el, layout, name: a.name || '', creator: a.creator || '', icon: a.icon || null, hasInfo, hasMenu, hasRun });
    return el;
  });
  const emptyEl = apps.length ? null : appsEmptyNode(cache, state, opts, strings);
  if (emptyEl) nodes.push(emptyEl);
  // data-empty = no app at all; the stylesheet puts it into the middle. Not for a search, and not while the list still
  // comes.
  if (emptyEl && String(cache.emptyKind || '').startsWith('all')) listEl.dataset.empty = '';
  else delete listEl.dataset.empty;

  /* Moves only what really changed its place. */
  let cursor = listEl.firstChild;
  for (const n of nodes) {
    if (cursor === n) { cursor = cursor.nextSibling; continue; }
    listEl.insertBefore(n, cursor);
  }
  while (cursor) { const next = cursor.nextSibling; listEl.removeChild(cursor); cursor = next; }

  /* On a desktop with two columns the row whose details are open has aria-current. Set at each drawing and not kept
   * with the row. On the part that takes the focus and the colour, not on the element around it, which base.css
   * would colour as well. */
  const selId = state.selectedId == null ? '' : String(state.selectedId);
  for (const n of nodes) {
    if (!n || !n.dataset || n.dataset.appId == null) continue;
    const open = n.querySelector('.c-app-item__open');
    if (!open) continue;
    if (selId && n.dataset.appId === selId) open.setAttribute('aria-current', 'true');
    else open.removeAttribute('aria-current');
  }

  // the oldest rows go first, never one on screen
  if (cache.rows.size > ROW_CACHE_MAX) {
    const keep = new Set(keys);
    for (const k of [...cache.rows.keys()]) {
      if (cache.rows.size <= ROW_CACHE_MAX) break;
      if (!keep.has(k)) cache.rows.delete(k);
    }
  }
  return listEl;
}

/** An action from the menu. 'uninstall' takes the app out of the list and tells the page, which sends the command to
 * C#. */
export function applyAppAction(listEl, state, app, action, opts = {}) {
  switch (action) {
    case 'open': if (opts.onLaunch) opts.onLaunch(app); return;
    case 'details': if (opts.onOpen) opts.onOpen(app); return;
    case 'invite': if (opts.onLaunchMulti) opts.onLaunchMulti(app); return;
    // by the id: a row that is used again can hold an older object
    case 'uninstall':
      state.apps = (state.apps || []).filter((a) => {
        if (a === app) return false;
        return !(a && app && app.id != null && app.id !== '' && a.id === app.id);
      });
      break;
    default: return;
  }
  if (opts.onUninstall) opts.onUninstall(app);              // the page sends it to C#
  renderAppsList(listEl, state, opts);
  if (opts.onModelChange) opts.onModelChange(state);
}

/** Builds the list and draws it. */
export function createAppsList(state, opts = {}) {
  const el = document.createElement('div');
  el.className = 'c-apps-list';
  renderAppsList(el, state, opts);
  return el;
}

/* change the state, draw, return the list */

export function setAppsLayout(listEl, state, layout, opts) {
  /* Only these two words; the page stores what stands in `state.layout` afterwards. */
  state.layout = layout === 'grid' ? 'grid' : 'list';
  return renderAppsList(listEl, state, opts);
}

export function setAppsQuery(listEl, state, query, opts) {
  state.query = query;
  return renderAppsList(listEl, state, opts);
}
