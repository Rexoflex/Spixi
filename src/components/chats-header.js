/**
 * c-chats-header — collapsing header for the Chats shell (step 2): search field
 * + filter chips as ONE unit, plus the scroll-collapse behavior (#67, Damir).
 * Search wires to setChatsQuery, chips to setChatsFilter (chats-shell.js).
 * Favorites is BE-gated (§8) → hidden unless opts.favorites.
 * Spec: docs/chats-shell-spec.md §3–4.
 *
 * Two exports:
 *   createChatsHeader(opts) → header element (search + chips)
 *   attachChatsCollapse(headerEl, scrollEl, opts) → detach()  [scroll behavior]
 */
import { getStrings } from './strings-runtime.js';
import { createSearchField } from './search-field.js';
import { createChip, setChipSelected } from './chip.js';

const CHATS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'favorites', label: 'Favorites' },   // BE-gated (§8) — hidden unless favorites:true
  { id: 'groups', label: 'Groups' },
  { id: 'requests', label: 'Requests' },
  { id: 'agents', label: 'Agents' },         // hidden until the user has an agent chat (setChatsHeaderCounts)
];

/** Set a chip's count (Damir 2026-07-09): a plain trailing NUMBER (not a badge pill).
 *  n<=0 removes it. NOT used for the 'requests' chip — see setChatsHeaderCounts (#837). */
function setChipCount(chip, n) {
  let count = chip.querySelector('.c-chip__count');
  if (n > 0) {
    if (!count) {
      count = document.createElement('span');
      count.className = 'c-chip__count';
      count.setAttribute('aria-hidden', 'true');   // the SR reads the chip via its label; the number is decorative
      chip.append(count);
    }
    count.textContent = String(n);
  } else if (count) {
    count.remove();
  }
}

/** Which sides of the sideways-scrolling chip row hide a chip (physical sides, so the CSS mask needs no direction).
 *  `max` is the scrollable distance, the row's own side padding included: a side fades only past its padding, where a chip is cut; a scroller in a right-to-left page counts scrollLeft from 0 down to -max. */
function chipRowFade(scrollLeft, clientWidth, scrollWidth, rtl = false, padL = 0, padR = 0) {
  const max = scrollWidth - clientWidth;
  if (!(max > 1)) return { l: false, r: false };               // every chip fits: no fade
  const hiddenLeft = rtl ? max + scrollLeft : scrollLeft;      // 1 px of slack for sub-pixel rest positions
  return { l: hiddenLeft > padL + 1, r: max - hiddenLeft > padR + 1 };
}

/** Paint the edge fade (chats-header.css) from the row's own scroll position; cheap, safe to call at any time. */
function syncChipFade(row) {
  const rtl = (row.closest('[dir]') || document.documentElement).getAttribute('dir') === 'rtl';
  const cs = getComputedStyle(row);
  const f = chipRowFade(row.scrollLeft, row.clientWidth, row.scrollWidth, rtl, parseFloat(cs.paddingLeft) || 0, parseFloat(cs.paddingRight) || 0);
  row.classList.toggle('is-fade-l', f.l);
  row.classList.toggle('is-fade-r', f.r);
}

/** Update the chip count badges + Requests-chip visibility after a data change
 *  counts = { unread, groups, requests, agents, agentsUnread }. The Agents chip shows only while
 *  there is an agent chat (`agents`); its number is the unread ones (`agentsUnread`). The Requests chip is
 *  HIDDEN unless there are pending requests; Groups shows a badge only when its
 *  unread count > 0; Unread shows its unread count.
 *
 *  ★★ #837 — THE REQUESTS CHIP SHOWS NO NUMBER, AND `requests` STILL HAS A JOB.
 *  Damir: "also remove the count in requests.. its just a filter, lets remove count to
 *  make it cleaner." Unread and Groups are quantities you want to see; Requests is a
 *  place you go. ⚠ THE TRAP IS THAT ONE NUMBER DID TWO JOBS on the line below: the same
 *  `requests` that rendered the trailing digit also decides whether the chip EXISTS —
 *  it is hidden unless something is pending (Damir, 2026-07-09). So the count call goes
 *  and the argument stays. Removing `requests` from the DATA path instead would pin the
 *  chip visible at zero, which is a worse filter row than the one he asked to clean up. */
export function setChatsHeaderCounts(headerEl, { unread = 0, groups = 0, requests = 0, agents = 0, agentsUnread = 0 } = {}) {
  const q = (id) => headerEl.querySelector('.c-chip[data-filter="' + id + '"]');
  const u = q('unread'), g = q('groups'), r = q('requests'), a = q('agents');
  if (u) setChipCount(u, unread);
  if (g) setChipCount(g, groups);
  if (r) r.style.display = requests > 0 ? '' : 'none';   // #837: visibility only — no digit
  if (a) { a.style.display = agents > 0 ? '' : 'none'; setChipCount(a, agentsUnread); }
  const row = headerEl.querySelector('.c-chats-header__filters');
  if (row) syncChipFade(row);                              // a chip appeared / grew / left: the fade follows
}

/** Slide a chosen chip fully into view: the last chip starts cut at the edge of a phone. */
function revealChip(chip) {
  let still = false;
  try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* no matchMedia */ }
  chip.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: still ? 'auto' : 'smooth' });
}

/** Build the header: search field + exclusive filter-chip group. */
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
    .filter((f) => f.id !== 'favorites' || favorites)      // Favorites hidden until BE (§8)
    .map((f) => {
      const chip = createChip({
        label: strings['chatsFilter_' + f.id] || f.label,
        selected: f.id === activeFilter,
        onClick: () => {
          for (const c of chips) setChipSelected(c, c === chip);   // exclusive group
          if (f.id === 'agents') revealChip(chip);
          if (onFilter) onFilter(f.id);
        },
      });
      chip.dataset.filter = f.id;
      return chip;
    });
  chipsRow.append(...chips);
  el.append(chipsRow);

  // The edge fade (the hint that more chips lie past an edge) follows the scroll, the window and every size change
  // of the row or a chip (a locale's label, a count, the Requests chip); without ResizeObserver the other two still run.
  const fade = () => syncChipFade(chipsRow);
  chipsRow.addEventListener('scroll', fade, { passive: true });
  // Tab into a half-visible chip: the browser scrolls a focused element only when it is wholly out of view, so the chip
  // would stay under the fade. Keyboard focus only (:focus-visible): a tap must not move the chip under the finger.
  chipsRow.addEventListener('focusin', (e) => {
    let kbd = false;
    try { kbd = e.target.matches(':focus-visible'); } catch (_) { /* old engine: the browser's own focus scroll */ }
    if (kbd) e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  window.addEventListener('resize', fade);
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(fade);
    ro.observe(chipsRow);
    for (const c of chips) ro.observe(c);
  }

  // initial count badges + Requests visibility (Damir 2026-07-09). Requests starts
  // hidden (0) until the feed lands (CH2); Unread/Groups reflect current unread.
  setChatsHeaderCounts(el, counts || {});

  return el;
}

// reveal ONLY within this many px of the absolute top (Damir: "appear only at
// absolute top"); 1px covers sub-pixel scroll rest positions.
const CHATS_REVEAL_AT = 1;

/**
 * Scroll-collapse (#67, Damir): binary, TRIGGERED CSS transition (smooth, not
 * finger-tracking). The header collapses on downward scroll and reveals ONLY
 * when the list is back at the absolute top — scrolling up partway does NOT
 * reveal it. Animates `max-height` + `opacity` (transition lives in
 * chats-header.css, --duration-300 --easing-standard; reduced-motion zeros it).
 *
 * a11y: collapsed header leaves the tab order via `inert` + `aria-hidden`, plus
 * a fallback (`data-collapsed` → pointer-events:none + `tabindex="-1"` on the
 * focusables) because `inert` needs a modern WebView (Chromium ≥102, #4). All
 * toggle only on collapse⇄reveal transitions.
 */
export function attachChatsCollapse(headerEl, scrollEl, { reducedMotion } = {}) {
  /* ★ N43 (#443, Damir): THE SEARCH BAR IS ALWAYS VISIBLE. His answer to "show the
   * search only when the content overflows" was the opposite — never hide it — and a
   * bar that vanishes on a downward scroll and returns at the top is the same defect
   * from the other side. It also explains the "flicker" he reported on Apps: the
   * flicker WAS the bar disappearing and reappearing.
   * Kept as a live attachment rather than deleted at the call sites so the behaviour
   * is one flag from returning (the R3 reversal-hook pattern) and so the a11y
   * teardown contract, the demo and the smoke pins all stay honest. */
  const N43_ALWAYS_VISIBLE = true;
  if (N43_ALWAYS_VISIBLE) {
    return function detachChatsCollapse() { /* nothing was attached */ };
  }
  const rm = reducedMotion != null ? reducedMotion
    : (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

  let naturalH = headerEl.offsetHeight || 0;   // full height (re-captured at each collapse)
  let collapsed = false;
  let lastTop = scrollEl.scrollTop;

  const setFocusable = (on) => {
    for (const f of headerEl.querySelectorAll('input, button')) {
      if (on) f.removeAttribute('tabindex'); else f.setAttribute('tabindex', '-1');
    }
  };

  const onEnd = (e) => {
    // once fully expanded, release max-height to natural so a later collapse
    // re-measures fresh (handles font-load / orientation while collapsed)
    if (e.target === headerEl && e.propertyName === 'max-height' && !collapsed) {
      headerEl.style.maxHeight = '';
    }
  };
  headerEl.addEventListener('transitionend', onEnd);

  const setCollapsed = (want) => {
    if (want === collapsed) return;
    if (want) {
      const h = headerEl.offsetHeight || naturalH;      // capture current height
      if (!h) return;                                   // never collapse an UNMEASURED header (stay expanded)
      naturalH = h;
      collapsed = true;
      headerEl.style.maxHeight = naturalH + 'px';
      void headerEl.offsetHeight;                       // reflow so 0 transitions FROM naturalH
      headerEl.style.maxHeight = '0px';
      headerEl.style.opacity = '0';
      headerEl.setAttribute('inert', '');
      headerEl.setAttribute('aria-hidden', 'true');
      headerEl.dataset.collapsed = '';
      setFocusable(false);
    } else {
      collapsed = false;
      headerEl.style.maxHeight = naturalH + 'px';       // 0 → naturalH (transition)
      headerEl.style.opacity = '';                      // release to CSS default (1); animates 0→1
      if (rm) headerEl.style.maxHeight = '';            // instant → release immediately
      headerEl.removeAttribute('inert');
      headerEl.removeAttribute('aria-hidden');
      delete headerEl.dataset.collapsed;
      setFocusable(true);
    }
  };

  // iOS rubber-band guard (Damir F5 2026-07-29: "scrolling to top or bottom has a
  // weird animation and looks like it bugs out"). WebKit lets scrollTop run NEGATIVE
  // past the top and past max at the bottom during a bounce, then springs back — which
  // fed this a rapid alternating delta and drove collapse/expand against each other,
  // mid-transition, every time you hit either end. Two fixes: ignore events while
  // overscrolled (a bounce is not a scroll intent), and require a real downward delta
  // so settle-jitter can't trip a collapse.
  const COLLAPSE_DELTA_PX = 4;
  const onScroll = () => {
    const max = Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight);
    const raw = scrollEl.scrollTop;
    if (raw < 0 || raw > max) {                        // rubber-band overscroll — not a gesture
      lastTop = Math.min(max, Math.max(0, raw));       // resync so the spring-back reads delta 0
      if (raw < 0) setCollapsed(false);                // bouncing at the top still means "at the top"
      return;
    }
    const top = raw;
    const delta = top - lastTop;
    lastTop = top;
    /* #328 (audit MINOR, the wallet-shell toolsBusy precedent): NEVER collapse
     * while the user is SEARCHING — a mid-query collapse `inert`s the focused
     * input (Chromium blurs it) and hides the only way to see/clear the active
     * filter until the list is scrolled back to absolute top. Desktop is the
     * only production consumer since #327 (mobile mounts the header in-list). */
    const searching = headerEl.contains(document.activeElement)
      || (() => { const i = headerEl.querySelector('input'); return !!(i && i.value); })();
    if (top <= CHATS_REVEAL_AT) setCollapsed(false);   // reveal ONLY at the absolute top
    else if (delta > COLLAPSE_DELTA_PX && !searching) setCollapsed(true);   // collapse on real downward scroll
  };

  const onResize = () => {                    // re-measure while expanded (can't while collapsed)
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
