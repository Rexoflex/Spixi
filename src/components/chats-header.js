/** The top of the chats list: the search and the chips that filter. createChatsHeader(opts) → the element;
 * attachChatsCollapse(headerEl, scrollEl, opts) → detach(). */
import { getStrings } from './strings-runtime.js';
import { createSearchField } from './search-field.js';
import { createChip, setChipSelected } from './chip.js';

const CHATS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'favorites', label: 'Favorites' },   // only with favorites: true
  { id: 'groups', label: 'Groups' },
  { id: 'requests', label: 'Requests' },
  { id: 'agents', label: 'Agents' },         // hidden until there is a chat with an agent
];

/** The number on a chip; 0 takes it away. */
function setChipCount(chip, n) {
  let count = chip.querySelector('.c-chip__count');
  if (n > 0) {
    if (!count) {
      count = document.createElement('span');
      count.className = 'c-chip__count';
      count.setAttribute('aria-hidden', 'true');   // the chip has the words
      chip.append(count);
    }
    count.textContent = String(n);
  } else if (count) {
    count.remove();
  }
}

/** On which sides of the row of chips something is hidden. Left and right as on screen, for the mask in the
 * stylesheet. `max` is how far it scrolls; in a right-to-left page scrollLeft goes from 0 down to -max. */
function chipRowFade(scrollLeft, clientWidth, scrollWidth, rtl = false, padL = 0, padR = 0) {
  const max = scrollWidth - clientWidth;
  if (!(max > 1)) return { l: false, r: false };               // all chips fit
  const hiddenLeft = rtl ? max + scrollLeft : scrollLeft;      // 1 px of room for half pixels
  return { l: hiddenLeft > padL + 1, r: max - hiddenLeft > padR + 1 };
}

/** Sets the fade at the edges from the place of the scroll. */
function syncChipFade(row) {
  const rtl = (row.closest('[dir]') || document.documentElement).getAttribute('dir') === 'rtl';
  const cs = getComputedStyle(row);
  const f = chipRowFade(row.scrollLeft, row.clientWidth, row.scrollWidth, rtl, parseFloat(cs.paddingLeft) || 0, parseFloat(cs.paddingRight) || 0);
  row.classList.toggle('is-fade-l', f.l);
  row.classList.toggle('is-fade-r', f.r);
}

/** The numbers of the chips, and which chips there are: { unread, groups, requests, agents, agentsUnread }. Requests
 * shows only while there are some, and has no number: it is a place to go to. Agents shows while there is a chat
 * with one; its number is the unread ones. */
export function setChatsHeaderCounts(headerEl, { unread = 0, groups = 0, requests = 0, agents = 0, agentsUnread = 0 } = {}) {
  const q = (id) => headerEl.querySelector('.c-chip[data-filter="' + id + '"]');
  const u = q('unread'), g = q('groups'), r = q('requests'), a = q('agents');
  if (u) setChipCount(u, unread);
  if (g) setChipCount(g, groups);
  if (r) r.style.display = requests > 0 ? '' : 'none';   // only whether it shows
  if (a) { a.style.display = agents > 0 ? '' : 'none'; setChipCount(a, agentsUnread); }
  const row = headerEl.querySelector('.c-chats-header__filters');
  if (row) syncChipFade(row);                              // a chip has come, gone or grown
}

/** Scrolls a chosen chip fully into view. */
function revealChip(chip) {
  let still = false;
  try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* no matchMedia */ }
  chip.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: still ? 'auto' : 'smooth' });
}

/** The search and the chips; one chip is on at a time. */
export function createChatsHeader({ activeFilter = 'all', strings = getStrings(), favorites = false, counts = null, onFilter, onQuery } = {}) {
  const el = document.createElement('div');
  el.className = 'c-chats-header';

  const searchWrap = document.createElement('div');
  searchWrap.className = 'c-chats-header__search';
  searchWrap.append(createSearchField({
    placeholder: strings.searchChats || 'Search chats',
    onInput: (q) => { if (onQuery) onQuery(q); },
  }));
  el.append(searchWrap);

  const chipsRow = document.createElement('div');
  chipsRow.className = 'c-chats-header__filters';
  chipsRow.setAttribute('role', 'group');
  chipsRow.setAttribute('aria-label', strings.filterChats || 'Filter chats');

  const chips = CHATS_FILTERS
    .filter((f) => f.id !== 'favorites' || favorites)
    .map((f) => {
      const chip = createChip({
        label: strings['chatsFilter_' + f.id] || f.label,
        selected: f.id === activeFilter,
        onClick: () => {
          for (const c of chips) setChipSelected(c, c === chip);   // one at a time
          if (f.id === 'agents') revealChip(chip);
          if (onFilter) onFilter(f.id);
        },
      });
      chip.dataset.filter = f.id;
      return chip;
    });
  chipsRow.append(...chips);
  el.append(chipsRow);

  // The fade follows the scroll, the window and each change in the size of the row or a chip.
  const fade = () => syncChipFade(chipsRow);
  chipsRow.addEventListener('scroll', fade, { passive: true });
  // With the Tab key a chip that is half hidden comes into view; the browser does that only for one that is hidden
  // fully. Not for a tap: the chip must not move under the finger.
  chipsRow.addEventListener('focusin', (e) => {
    let kbd = false;
    try { kbd = e.target.matches(':focus-visible'); } catch (_) { /* an old engine does it its own way */ }
    if (kbd) e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  window.addEventListener('resize', fade);
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(fade);
    ro.observe(chipsRow);
    for (const c of chips) ro.observe(c);
  }

  // Requests stays hidden until C# has sent the list.
  setChatsHeaderCounts(el, counts || {});

  return el;
}

// at the very top, with room for half pixels
const CHATS_REVEAL_AT = 1;

/** The header would go away when the list scrolls down and come back at its top. It is off now: N43_ALWAYS_VISIBLE. */
export function attachChatsCollapse(headerEl, scrollEl, { reducedMotion } = {}) {
  /* The search always stays on screen, so nothing is attached and the rest of this function does not run. */
  const N43_ALWAYS_VISIBLE = true;
  if (N43_ALWAYS_VISIBLE) {
    return function detachChatsCollapse() { /* nothing was attached */ };
  }
  const rm = reducedMotion != null ? reducedMotion
    : (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

  let naturalH = headerEl.offsetHeight || 0;   // its full height, taken anew before each change
  let collapsed = false;
  let lastTop = scrollEl.scrollTop;

  const setFocusable = (on) => {
    for (const f of headerEl.querySelectorAll('input, button')) {
      if (on) f.removeAttribute('tabindex'); else f.setAttribute('tabindex', '-1');
    }
  };

  const onEnd = (e) => {
    // Open again: the height is free, so that the next time it is measured anew.
    if (e.target === headerEl && e.propertyName === 'max-height' && !collapsed) {
      headerEl.style.maxHeight = '';
    }
  };
  headerEl.addEventListener('transitionend', onEnd);

  const setCollapsed = (want) => {
    if (want === collapsed) return;
    if (want) {
      const h = headerEl.offsetHeight || naturalH;
      if (!h) return;                                   // never without a measure
      naturalH = h;
      collapsed = true;
      headerEl.style.maxHeight = naturalH + 'px';
      void headerEl.offsetHeight;                       // a layout in between, so that it moves from the full height
      headerEl.style.maxHeight = '0px';
      headerEl.style.opacity = '0';
      headerEl.setAttribute('inert', '');
      headerEl.setAttribute('aria-hidden', 'true');
      headerEl.dataset.collapsed = '';
      setFocusable(false);
    } else {
      collapsed = false;
      headerEl.style.maxHeight = naturalH + 'px';
      headerEl.style.opacity = '';
      if (rm) headerEl.style.maxHeight = '';            // without a motion at once
      headerEl.removeAttribute('inert');
      headerEl.removeAttribute('aria-hidden');
      delete headerEl.dataset.collapsed;
      setFocusable(true);
    }
  };

  // iOS lets a list go beyond its ends and back. Those events are no wish to scroll, and only a real way down counts.
  const COLLAPSE_DELTA_PX = 4;
  const onScroll = () => {
    const max = Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight);
    const raw = scrollEl.scrollTop;
    if (raw < 0 || raw > max) {                        // beyond an end
      lastTop = Math.min(max, Math.max(0, raw));       // so that the way back counts as nothing
      if (raw < 0) setCollapsed(false);                // beyond the top is still the top
      return;
    }
    const top = raw;
    const delta = top - lastTop;
    lastTop = top;
    /* Never while the user searches: the field would lose its focus and the filter would be out of sight. */
    const searching = headerEl.contains(document.activeElement)
      || (() => { const i = headerEl.querySelector('input'); return !!(i && i.value); })();
    if (top <= CHATS_REVEAL_AT) setCollapsed(false);
    else if (delta > COLLAPSE_DELTA_PX && !searching) setCollapsed(true);
  };

  const onResize = () => {                    // measured anew while it is open
    if (!collapsed) { headerEl.style.maxHeight = ''; naturalH = headerEl.offsetHeight || naturalH; }
  };

  scrollEl.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);

  return function detachChatsCollapse() {
    scrollEl.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    headerEl.removeEventListener('transitionend', onEnd);
    headerEl.style.maxHeight = '';
    headerEl.style.opacity = '';
    headerEl.removeAttribute('inert');
    headerEl.removeAttribute('aria-hidden');
    delete headerEl.dataset.collapsed;
    setFocusable(true);
  };
}
