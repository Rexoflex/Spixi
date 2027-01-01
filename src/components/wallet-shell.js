/** The wallet page: the list of payments with its chips and search, the sheet with the details of a payment, and the
 * sheet "Missing a payment?".
 * A payment: { txid, direction 'in' | 'out', status 'confirmed' | 'pending' | 'failed' | 'unknown', name, contact?,
 * address?, avatar?, timestamp, amount, fiat, fee? }. Amounts come as finished text from C#. state: { txs, filter:
 * 'all' | 'sent' | 'received', query }.
 * The host gives: onTx(tx) = the page of a payment opens (ixian:txdetails:<txid>); without it, or for a row with no
 * txid, the sheet opens here · onReceive() = the button of the empty list, which shows the own address ·
 * onExplorer(tx or null) = the explorer, after a question. */
import { getStrings } from './strings-runtime.js';
import { copyText } from './clipboard.js';
import { createTxItem } from './txlist-item.js';
import { trackRowHover, snapRowHover, carryRowHover, restoreRowFocus } from './chatlist-item.js';   // the hover and the focus stay on their row when the list is built again
import { createChip, setChipSelected } from './chip.js';
import { createButton } from './button.js';
import { createAvatar, realNick, truncateAddressMiddle } from './avatar.js';
import { createSearchField } from './search-field.js';
import { createScanRing, setScanRing } from './scan-progress.js';   // the ring of the sheet
import { setWalletHeroCompact } from './wallet-hero.js';
import { closeSheet } from './sheet.js';
import { openSoftSheet, createSheetStatus, sheetPart, cutAtDots } from './soft-sheet.js';   // the look of the two sheets
import { unfold, keepInPlace } from './unfold.js';
import { formatTxTimestamp, docLocale } from './timestamp.js';
import { icon } from './icons.js';
import { createEmptyState } from './empty-state.js';
import { illoWalletEmpty } from './illustrations.js';

/* ————————————————————————— the model (no DOM) ————————————————————————— */

/** "Sent" holds everything that goes out, also what is pending or failed: a user looks there for the payment that he
 * tried. The badge of the row says the state. */
export function txMatchesFilter(tx, filter) {
  if (!tx) return false;
  if (filter === 'sent') return tx.direction !== 'in';
  if (filter === 'received') return tx.direction === 'in';
  return true;
}

/** The search runs over what the page holds: name, address, txid. An empty text finds all. The row of a contact has
 * only the nickname; faceOf (the host looks into its contacts) gives the address. */
export function txMatchesQuery(tx, needle, faceOf = null) {
  const q = (needle || '').trim().toLocaleLowerCase();
  if (!q) return true;
  if (!tx) return false;
  if ((tx.name || '').toLocaleLowerCase().includes(q)) return true;
  if ((tx.address || (faceOf && (faceOf(tx) || {}).address) || '').toLocaleLowerCase().includes(q)) return true;
  return (tx.txid || '').toLocaleLowerCase().includes(q);
}

export function orderedTxs(state, faceOf = null) {
  return (state.txs || [])
    .filter(Boolean)
    .filter((t) => txMatchesFilter(t, state.filter || 'all'))
    .filter((t) => txMatchesQuery(t, state.query, faceOf));
}

/** No payment at all, and no filter or search that hides one: the search and the chips have nothing to work on and
 * would push the empty state down, so they are hidden. Also while the list loads, so that no row jumps. */
export function walletLedgerEmpty(state) {
  return !(state.txs || []).some(Boolean) && !(state.query || '').trim() && (state.filter || 'all') === 'all';
}

/* ————————————————————————————— tx list ————————————————————————————— */

/** Two kinds of empty. A chip or a search that finds nothing gets one line: "get your first IXI" would be wrong
 * there. No payment at all gets the drawing and the button.
 * "No activity yet" says something about the account, and C# gives no sign when its list is complete. With
 * `zeroReady: false` nothing shows (null); the host opens it when data came or the wait is over. */
function walletEmpty(state, strings, opts = {}) {
  const q = (state.query || '').trim();
  const f = state.filter || 'all';
  if (!q && f === 'all') {
    if (opts.zeroReady === false) return null;      // still loading: say nothing
    const es = createEmptyState({
      /* No glyph: with `emptyArt: null` the whole place of the drawing goes. An empty tile would look like a fault. */
      illustration: opts.emptyArt !== undefined ? opts.emptyArt : illoWalletEmpty,
      glyph: null,
      title: strings.walletEmptyAll || 'No activity yet',
      // One short line: with a second sentence some languages push the button under the bottom bar.
      body: strings.walletEmptyBody
        || 'Payments you send and receive show up here.',
      actionLabel: strings.walletEmptyCta || 'Show my address',
      actionIcon: 'qrcode',
      onAction: opts.onReceive,
      // The balance above takes much room: in the normal height the button would stand under the bottom bar.
      compact: true,
    });
    /* The chip "Missing a transaction?" is hidden on an empty list, so a small link opens the same sheet. The host
     * decides when (opts.missTxLink()) and sets `hidden` again at each message about the scan. */
    if (typeof opts.missTxLink === 'function') {
      const link = document.createElement('button');
      link.type = 'button';
      link.className = 'c-wallet-misstx-link';
      link.textContent = strings.missingTx || 'Missing a transaction?';
      link.hidden = !opts.missTxLink();
      link.addEventListener('click', () => openMissingTxSheet({
        host: opts.host, strings, onExplorer: opts.onExplorer,
        scan: typeof opts.scan === 'function' ? opts.scan() : opts.scan,
      }));
      const body = es.querySelector('.c-empty-state__body');
      if (body) body.after(link); else es.append(link);
    }
    return es;
  }
  const el = document.createElement('div');
  el.className = 'c-wallet-empty';
  el.setAttribute('role', 'note');
  el.textContent = q ? (strings.walletEmptySearch || 'No transactions match “{q}”').split('{q}').join(q)
    : f === 'sent' ? (strings.walletEmptySent || 'No sent payments yet')
    : (strings.walletEmptyReceived || 'No received payments yet');
  return el;
}

/* The name of a day: "Today", "Yesterday", then the short date, with the year only when it is another one. The chat
 * list names weekdays here, a list of payments does not. */
export function txDayLabel(ts, strings, now = Date.now()) {
  const d = new Date(ts), n = new Date(now);
  if (isNaN(d)) return '';
  const sod = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((sod(n) - sod(d)) / 864e5);
  if (diff <= 0) return strings.today || 'Today';   // a time in the future (a wrong clock) is "Today"
  if (diff === 1) return strings.yesterday || 'Yesterday';
  return d.toLocaleDateString(docLocale(), d.getFullYear() === n.getFullYear()
    ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
}
/* The face of a row from the payment alone; the host can look into its contacts (opts.faceOf). An address that
 * belongs to nobody gets the sign of a wallet. */
function txFace(tx) {
  if (tx.avatar || tx.contact || tx.group || !tx.address) return { src: tx.avatar || null, name: tx.name, address: tx.address, group: !!tx.group };
  return { unknown: true };
}

export function renderWalletTxList(listEl, state, opts = {}) {
  const strings = opts.strings || getStrings();
  /* Each message of C# builds all rows again: the row under the mouse gets its hover back, a focused row its focus. */
  trackRowHover(listEl, '.c-txlist-item', (row) => row.dataset.txid || '');
  const hoverSnap = snapRowHover(listEl);
  listEl.textContent = '';
  const txs = orderedTxs(state, opts.faceOf);
  /* The list stands in days. The groups are made after the filter and the search, so a day with no row has no
   * header. A row without a time in numbers has no day: no header, and its whole time as text.
   * `data-day` is the day of this drawing; the host draws again when a new day begins. */
  /* C# sends the payments by state, not by date. Pending ones stand first, with date and time and no header. All
   * others are sorted, newest first, when every row has a time, and go into days; a failed one too, because "error"
   * covers several cases and the page cannot tell them apart. */
  const now = Date.now();
  listEl.dataset.day = new Date(now).toDateString();
  const lead = txs.filter((t) => t.status === 'pending');
  const settled = txs.filter((t) => t.status !== 'pending');
  if (settled.every((t) => typeof t.timestamp === 'number')) settled.sort((a, b) => b.timestamp - a.timestamp);
  let lastDay = '';
  for (const tx of lead.concat(settled)) {
    const grouped = !lead.includes(tx);
    const day = grouped && tx.timestamp != null ? txDayLabel(tx.timestamp, strings, now) : '';
    if (day && day !== lastDay) {
      const h = document.createElement('div');
      h.className = 'c-wallet-day';
      h.setAttribute('role', 'heading');
      h.setAttribute('aria-level', '3');
      h.textContent = day;
      listEl.append(h);
    }
    if (day) lastDay = day;   // a row without a time does not end the day
    const face = (typeof opts.faceOf === 'function' ? opts.faceOf(tx) : null) || txFace(tx);   // `label` = words in place of the name
    const row = createTxItem({
      ...tx, strings,
      name: face.label || tx.name,
      // the face of the other person, the unit, the time alone
      face,
      unit: 'IXI', timeOnly: grouped,
      // A tap goes to the host, or opens the sheet here. enrichTx adds what the message of C# does not carry (photo,
      // nickname, address). It runs at the tap: the contacts can come after the payments, and whether amounts are
      // hidden must be read then.
      onClick: () => {
        const t = (typeof opts.enrichTx === 'function') ? (opts.enrichTx(tx) || tx) : tx;
        return (opts.onTx && t.txid)
          ? opts.onTx(t)
          : openTxSheet({ tx: t, host: opts.host, strings, onExplorer: opts.onExplorer });
      },
    });
    for (const im of row.querySelectorAll('img')) im.decoding = 'async';   // a photo decodes outside the scrolling
    carryRowHover(listEl, row, hoverSnap);
    listEl.append(row);
  }
  if (!txs.length) {
    const emptyEl = walletEmpty(state, strings, opts);
    if (emptyEl) listEl.append(emptyEl);           // null: still loading
  }
  if (opts.toolsEl) opts.toolsEl.hidden = walletLedgerEmpty(state);   // every way to draw the list comes by here
  restoreRowFocus(listEl, hoverSnap);
  return listEl;
}

export function createWalletTxList(state, opts = {}) {
  const el = document.createElement('div');
  el.className = 'c-wallet-txlist';
  renderWalletTxList(el, state, opts);
  return el;
}

/** Changes the filter and draws the list. */
export function setWalletFilter(listEl, state, filter, opts) {
  state.filter = filter === 'sent' || filter === 'received' ? filter : 'all';
  return renderWalletTxList(listEl, state, opts);
}

/** Changes the search and draws the list. */
export function setWalletQuery(listEl, state, query, opts) {
  state.query = query;
  return renderWalletTxList(listEl, state, opts);
}

/** A short highlight on the row of a payment that was just sent. Reduced motion shows none. */
export function flashWalletTx(listEl, txid) {
  if (!listEl || txid == null) return null;
  const row = [...listEl.querySelectorAll('.c-txlist-item')].find((r) => r.dataset.txid === String(txid));
  if (!row) return null;
  row.dataset.flash = '';
  row.addEventListener('animationend', () => { delete row.dataset.flash; }, { once: true });
  setTimeout(() => { delete row.dataset.flash; }, 2400);   // without an animation there is no animationend
  return row;
}

/* —————————————————— the chips and "Missing a transaction?" —————————————————— */

const FILTERS = [
  { id: 'all', label: 'All', key: 'filterAll' },
  { id: 'sent', label: 'Sent', key: 'filterSent' },
  { id: 'received', label: 'Received', key: 'filterReceived' },
];

export function createWalletFilters(state, opts = {}) {
  const strings = opts.strings || getStrings();
  const row = document.createElement('div');
  row.className = 'c-wallet-filters';
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', strings.filterTx || 'Filter transactions');
  const chips = FILTERS.map((f) => createChip({
    label: strings[f.key] || f.label,
    selected: (state.filter || 'all') === f.id,
    onClick: (e) => {
      for (const c of row.querySelectorAll('.c-chip')) setChipSelected(c, c === e.currentTarget);
      if (opts.listEl) setWalletFilter(opts.listEl, state, f.id, opts);
      if (opts.onFilter) opts.onFilter(f.id);
    },
    strings,
  }));
  row.append(...chips);

  // Always there, at the end of the row: a payment that the chain has can still miss here. In a narrow row only the
  // glyph shows; the name stays in aria-label.
  const miss = document.createElement('button');
  miss.type = 'button';
  miss.className = 'c-wallet-misstx';
  miss.append(icon('info-circle', { size: 16 }));
  // On a phone it is a "?" alone, so that the chips come first (CSS). aria-label and title have the whole name.
  const mq = document.createElement('span');
  mq.className = 'c-wallet-misstx__q';
  mq.setAttribute('aria-hidden', 'true');
  mq.textContent = '?';
  miss.append(mq);
  const mlabel = document.createElement('span');
  mlabel.className = 'c-wallet-misstx__label';
  mlabel.textContent = strings.missingTx || 'Missing a transaction?';
  miss.append(mlabel);
  miss.setAttribute('aria-label', strings.missingTx || 'Missing a transaction?');
  miss.title = strings.missingTx || 'Missing a transaction?';   // the name for a mouse when only the glyph shows
  miss.addEventListener('click', () => openMissingTxSheet({
    host: opts.host, strings, onExplorer: opts.onExplorer,
    // a function, read at the tap: the scan goes on while the page is open
    scan: typeof opts.scan === 'function' ? opts.scan() : opts.scan,
  }));
  row.append(miss);
  // A media query cannot see the width of a column on the desktop, so the row is measured: when it is too long, the
  // label goes (data-compact). This never changes the width of the row, so the observer does not call itself again.
  // Without ResizeObserver the media query has to do.
  if (typeof ResizeObserver === 'function') {
    const fit = () => {
      delete row.dataset.compact;                      // measure without the two marks
      delete row.dataset.wrap;
      if (row.scrollWidth > row.clientWidth) row.dataset.compact = '';
      // In a very narrow column even the glyph does not fit beside the chips: it goes to a line of its own.
      if (row.scrollWidth > row.clientWidth) {
        row.dataset.wrap = '';
        // On that line the label fits again, so the row is measured once more without data-compact.
        delete row.dataset.compact;
        if (row.scrollWidth > row.clientWidth) row.dataset.compact = '';
      }
    };
    const ro = new ResizeObserver(fit);
    ro.observe(row);
    requestAnimationFrame(fit);                        // some engines call the observer late
  }
  return row;
}

/* ———————————— the search and the chips, and what scrolling does ———————————— */

/** The search above the chips, at the top of the scrolling list. */
export function createWalletTools(state, opts = {}) {
  const strings = opts.strings || getStrings();
  const el = document.createElement('div');
  el.className = 'c-wallet-tools';
  const search = createSearchField({
    placeholder: strings.searchTx || 'Search transactions',
    onInput: (v) => { if (opts.listEl) setWalletQuery(opts.listEl, state, v, opts); },
    strings,
  });
  el.append(search, createWalletFilters(state, opts));
  return el;
}

/** The balance card gets small when the user scrolls down and large again at the top.
 * The card stands BESIDE the scroller, not in it: when it gets small, the scroller gets higher and its last position
 * moves up by that much. A short list would then jump to the top, which would open the card again, and so on for
 * ever. Two things prevent it. A spacer at the end of the list fills what is missing, and no more, so a long list
 * gets none. And an event in which the sizes changed is never taken for a finger.
 * The card gets small after `collapseAfter` px downward in sum, not at a position: a short list could never reach a
 * position. The heights are measured, never written down. When a list ends up with nothing to scroll, no event would
 * ever open the card, so releaseIfMoot does it. Returns detach(). */
export function attachWalletScroll(scrollEl, { hero, tools, collapseAfter = 12, reveal = 24 } = {}) {
  /* The motion. The sizes change one time; what stands below the card is moved by transform so that nothing jumps.
   * Small: the new layout at once, and the rest slides up. Large: the small layout is held ([data-held]) while the
   * rest slides down, then the height lands. Reduced motion, a hidden card or no Web Animations: the end state at
   * once. */
  const tok = (n, f) => { try { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || f; } catch (e) { return f; } };
  /* One duration for the card, the rest and the guards here (--wallet-hero-ms in wallet-hero.css). Read each time,
   * so a change of reduced motion counts at once. */
  const heroMs = () => { const v = parseFloat(tok('--wallet-hero-ms', '380ms')); return v >= 0 ? v : 380; };
  const flipWindow = () => heroMs() + 100;   // a little longer than the motion: until then the measured numbers are not final
  let slot = hero || null;
  while (slot && slot.parentElement && slot.parentElement !== scrollEl.parentElement) slot = slot.parentElement;
  const band = () => {
    const out = [];
    if (!slot || slot.parentElement !== scrollEl.parentElement) return out;
    for (let n = slot.nextElementSibling; n; n = n.nextElementSibling) { out.push(n); if (n === scrollEl) break; }
    return out;
  };
  let bandRun = null;
  const bandYNow = () => {
    try { const m = /^matrix\(([^)]*)\)$/.exec(getComputedStyle(scrollEl).transform); return m ? (parseFloat(m[1].split(',')[5]) || 0) : 0; } catch (e) { return 0; }
  };
  const stopBand = () => {
    const r = bandRun;
    bandRun = null;
    if (!r) return;
    clearTimeout(r.timer);
    for (const a of r.anims) { try { a.cancel(); } catch (e) {} }
  };
  const endHold = () => { if (hero) delete hero.dataset.held; };
  const slide = (from, to, hold, onEnd) => {
    stopBand();
    const ms = heroMs();
    const els = band();
    const r = { anims: [], timer: 0 };
    if (ms > 0 && (hold || Math.abs(from - to) >= 0.5)) {
      for (const el of els) {
        if (typeof el.animate !== 'function') continue;
        try { r.anims.push(el.animate([{ transform: 'translateY(' + from + 'px)' }, { transform: 'translateY(' + to + 'px)' }], { duration: ms, easing: tok('--easing-standard', 'ease'), fill: hold ? 'forwards' : 'none' })); } catch (e) {}
      }
    }
    if (!r.anims.length) { if (onEnd) onEnd(); return; }
    bandRun = r;
    const fin = () => { if (bandRun !== r) return; if (onEnd) onEnd(); stopBand(); };   // the height lands together with the rest
    r.anims[0].onfinish = fin;
    r.timer = setTimeout(fin, ms + 120);
  };
  endHold();

  let lastTop = scrollEl.scrollTop || 0;
  let lastS = scrollEl.scrollHeight;
  let lastV = scrollEl.clientHeight;
  let up = 0;
  let down = 0;

  const toolsBusy = () => {
    if (!tools) return false;
    if (tools.contains(document.activeElement)) return true;
    const input = tools.querySelector('input');
    return !!(input && input.value.trim());
  };
  /* The search and the chips always stay on screen. With false here they hide while the user scrolls down. */
  const N43_ALWAYS_VISIBLE = true;
  const setTools = (hiddenFlag) => {
    if (!tools) return;
    if (N43_ALWAYS_VISIBLE) {
      // Takes away a mark from before, then nothing. This runs at every scroll event, so it leaves first when there is
      // no mark.
      if (hiddenFlag || !('hidden' in tools.dataset)) return;
      delete tools.dataset.hidden;
      tools.removeAttribute('aria-hidden');
      if ('inert' in tools) tools.inert = false;
      for (const f of tools.querySelectorAll('button, input')) f.removeAttribute('tabindex');
      return;
    }
    if (hiddenFlag) {
      if (toolsBusy()) return;
      tools.dataset.hidden = '';
      tools.setAttribute('aria-hidden', 'true');
      if ('inert' in tools) tools.inert = true;
      for (const f of tools.querySelectorAll('button, input')) f.tabIndex = -1;
    } else {
      delete tools.dataset.hidden;
      tools.removeAttribute('aria-hidden');
      if ('inert' in tools) tools.inert = false;
      for (const f of tools.querySelectorAll('button, input')) f.removeAttribute('tabindex');
    }
  };

  setTools(false);   // shown from the start

  /* The spacer. A page that attaches again finds the one that is there. */
  let reserveEl = null;
  for (const c of scrollEl.children) {
    if (c.classList && c.classList.contains('c-wallet-reserve')) { reserveEl = c; break; }
  }
  if (!reserveEl) {
    reserveEl = document.createElement('div');
    reserveEl.className = 'c-wallet-reserve';
    reserveEl.setAttribute('aria-hidden', 'true');
    scrollEl.append(reserveEl);
  }
  const reservePx = () => { const v = parseInt(reserveEl.style.height, 10); return v > 0 ? v : 0; };
  const applyReserve = (px) => { reserveEl.style.height = (px > 0 ? px : 0) + 'px'; };

  /* Both heights of the card, measured: the mark is set and taken away in one task with the transitions off
   * ([data-measuring]), so nothing is painted in between. The result is kept while a motion runs, because measuring
   * would stop it. `finally` puts the mark back also after a throw. Zeros while there is no layout. */
  let lastFlipAt = -1e9;
  let cachedMeasure = null;
  const measureHero = (force) => {
    if (!hero || !hero.isConnected) return { expanded: 0, compact: 0, delta: 0 };
    if (!force && cachedMeasure && (performance.now() - lastFlipAt) < flipWindow()) return cachedMeasure;
    const wasCompact = 'compact' in hero.dataset;
    const wasHeld = 'held' in hero.dataset;
    hero.dataset.measuring = '';
    let expanded = 0, compact = 0;
    try {
      delete hero.dataset.held;
      delete hero.dataset.compact;
      expanded = hero.offsetHeight;
      hero.dataset.compact = '';
      compact = hero.offsetHeight;
    } finally {
      if (wasCompact) hero.dataset.compact = ''; else delete hero.dataset.compact;
      if (wasHeld) hero.dataset.held = '';
      void hero.offsetHeight;             // the layout must settle before the transitions come back
      delete hero.dataset.measuring;
    }
    cachedMeasure = { expanded, compact, delta: Math.max(0, expanded - compact) };
    if (expanded > 0) {   // the large layer keeps this size while the card is small (wallet-hero.css)
      hero.style.setProperty('--wallet-hero-full', expanded + 'px');
      hero.style.setProperty('--wallet-hero-delta', cachedMeasure.delta + 'px');
    }
    return cachedMeasure;
  };

  /* Taken from the card: a page that attaches again can find it small. */
  let collapsed = !!(hero && ('compact' in hero.dataset));
  let heroExpandedRest = 0;
  let reserveTarget = 0;

  const trackedReserve = () => {
    if (!hero) return reserveTarget;
    return Math.min(reserveTarget, Math.max(0, heroExpandedRest - hero.offsetHeight));
  };

  const collapse = () => {
    if (collapsed) return;
    if (hero && 'held' in hero.dataset) return;   // it is just getting large; the sum goes on
    collapsed = true;
    /* Read both BEFORE the card is measured: measuring lays out the small card with no spacer under it, and the
     * browser would move the list to another position. */
    const maxPre = Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight);
    const top = Math.max(0, scrollEl.scrollTop);
    /* While it is measured, the spacer is large enough for any card. Nothing is painted in between, and the right
     * value follows below. */
    applyReserve((cachedMeasure && cachedMeasure.delta) || scrollEl.clientHeight || 300);
    const m = measureHero();
    if (m.expanded > 0) heroExpandedRest = m.expanded;
    /* only what would be missing */
    reserveTarget = Math.max(0, Math.min(m.delta, top - maxPre + m.delta));
    /* The spacer is there before the card changes, in the same task, so no painted frame has one without the other. */
    applyReserve(reserveTarget);
    lastFlipAt = performance.now();
    /* the next change needs a new gesture */
    down = 0; up = 0;
    if (hero) setWalletHeroCompact(hero, true);
    if (m.delta > 0) slide((bandRun ? bandYNow() : 0) + m.delta, 0, false);   // what stands below the card does not jump
  };
  const expand = () => {
    if (!collapsed) return;
    collapsed = false;
    const lift = hero && hero.isConnected ? measureHero().delta : 0;   // how far the rest has to slide
    lastFlipAt = performance.now();
    /* The sums start again: most ways to get here are no gesture, and a sum that stays would make the card small at
     * the next pixel. */
    down = 0; up = 0;
    if (hero) setWalletHeroCompact(hero, false);
    if (lift > 0) { hero.dataset.held = ''; slide(bandRun ? bandYNow() : 0, lift, true, endHold); } else stopBand();
    /* Without the spacer the position could jump, but this runs only at the top or when there is nothing to scroll. */
    applyReserve(0);
    reserveTarget = 0;
  };

  /* Nothing left to scroll: the card gets large, because no scroll event can come. `<= 1` for rounding. Not while a
   * motion runs; then it looks again later, because no other event may follow. */
  let valveRetry = 0;
  const releaseIfMoot = () => {
    if (!collapsed) return;
    if (scrollEl.scrollHeight - scrollEl.clientHeight > 1) return;
    const wait = flipWindow() - (performance.now() - lastFlipAt);
    if (wait > 0) {
      clearTimeout(valveRetry);
      valveRetry = setTimeout(releaseIfMoot, wait + 16);
      return;
    }
    expand();
  };

  /* While the card is small, its observer gives the spacer its value again. It reads the height and never measures
   * anew. */
  let heroRO = null;
  if (hero && typeof ResizeObserver === 'function') {
    heroRO = new ResizeObserver(() => {
      /* 0 = measured while hidden: a value from it would take the spacer away */
      if (!collapsed || heroExpandedRest <= 0) return;
      applyReserve(trackedReserve());
    });
    heroRO.observe(hero);
  }

  /* Attached to a small card. At the top it gets large: a list that fits has no gesture to do it, and the balance
   * and its buttons do not work while the card is small. In the middle of a list it stays small, and the spacer must
   * be there. */
  if (collapsed) {
    if ((scrollEl.scrollTop || 0) <= 1) {
      expand();
    } else {
      const m = measureHero();
      if (m.expanded > 0) {
        heroExpandedRest = m.expanded;
        /* A spacer that is still there has the right height; without one the card was measured while hidden, and the
         * whole difference is taken. */
        reserveTarget = reservePx() > 0 ? reservePx() : m.delta;
        applyReserve(trackedReserve());
      }
      /* Still hidden: leave the spacer. The observer of the list below finishes this as soon as there is a layout
       * (heroExpandedRest stays 0 until then). */
    }
  }

  const onScroll = () => {
    const top = scrollEl.scrollTop;
    const S = scrollEl.scrollHeight;
    const V = scrollEl.clientHeight;
    const stable = (S === lastS && V === lastV);
    const d = top - lastTop;
    lastTop = top; lastS = S; lastV = V;
    if (!stable) {
      /* The sizes changed in this event: the browser moved the list, not a finger. The sums stay, because a wallet
       * that scans draws its list again all the time. */
      releaseIfMoot();
      return;
    }
    if (d > 0) {                                         // down
      up = 0;
      /* iOS reports a negative position while the list springs back at the top: that is no finger */
      if (top > 0) down += d; else down = 0;
      if (down >= collapseAfter) {
        collapse();
        setTools(true);                                  // no effect while the tools always stay
      }
    } else if (d < 0) {                                  // up
      down = 0; up += -d;
      if (up >= reveal) setTools(false);
      if (top <= 1) {                                    // really at the top
        expand();
        setTools(false);
      }
    } else if (top <= 1) {
      /* At the top without a move: a page that set the position itself, or an event while it stands there. A small
       * card would be stuck here. */
      expand();
    }
  };
  scrollEl.addEventListener('scroll', onScroll, { passive: true });

  /* A filter or a search can make the list short while it stands at the top: no scroll event comes, and the card
   * would stay small. The observer sees it. Only the sizes are read again, the sums stay. */
  let ro = null;
  if (typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(() => {
      lastTop = scrollEl.scrollTop; lastS = scrollEl.scrollHeight; lastV = scrollEl.clientHeight;
      /* heroExpandedRest 0 says "measured while hidden". Do not test the spacer for 0: a long list has none. */
      if (collapsed && heroExpandedRest === 0 && (performance.now() - lastFlipAt) >= flipWindow()) {
        const m = measureHero();                       // finishes an attach to a hidden card
        if (m.expanded > 0) {
          heroExpandedRest = m.expanded;
          reserveTarget = m.delta;    // the position of then is not known, so the whole difference
          applyReserve(trackedReserve());
        }
      }
      releaseIfMoot();
    });
    ro.observe(scrollEl);
    for (const c of scrollEl.children) { if (c !== reserveEl) ro.observe(c); }
  }

  return () => {
    scrollEl.removeEventListener('scroll', onScroll);
    stopBand(); endHold();   // a page that is left ends a motion that runs
    clearTimeout(valveRetry); valveRetry = 0;
    if (ro) ro.disconnect();
    if (heroRO) heroRO.disconnect();
  };
}

/* ————————————————————————— shared parts ————————————————————————— */

/** A button that closes its sheet works one time: a second tap while the sheet slides out does nothing. */
function latched(sheetRef, fn) {
  return (e) => {
    const b = e.currentTarget;
    if (b.dataset.acted !== undefined) return;
    b.dataset.acted = '';
    b.disabled = true;
    closeSheet(sheetRef());
    fn();
  };
}

const STATUS_META = {
  confirmed: { label: 'Confirmed', key: 'txConfirmed', glyph: 'checks' },
  pending: { label: 'Pending', key: 'txPending', glyph: 'clock-hour-10' },
  failed: { label: 'Failed', key: 'txFailed', glyph: 'alert-square-rounded' },
  unknown: { label: 'Unknown', key: 'txUnknown', glyph: 'hourglass-empty' },
};

/* ————————————————————————— the details of a payment ————————————————————————— */

function txRow(label, value) {
  const r = sheetPart('div', 'c-txsheet__row'), v = sheetPart('span', 'c-txsheet__rowvalue');
  v.append(value);
  r.append(sheetPart('span', 'c-txsheet__rowlabel', label), v);
  return r;
}

/* A row whose tap copies the whole value. It shows the value cut in the middle, on two lines in a narrow row; its title
   holds all of it. It says "Copied" only when the copy worked; when it failed the whole value comes under the row, to select. */
function txCopyRow(label, value, [head, tail], status, strings) {
  const r = sheetPart('button', 'c-txsheet__row c-txsheet__row--copy');
  r.type = 'button';
  r.title = value;
  const idle = (strings.copy || 'Copy') + ', ' + label;
  r.setAttribute('aria-label', idle);
  const v = sheetPart('span', 'c-txsheet__rowvalue'), g = sheetPart('span', 'c-txsheet__copyicon'), end = sheetPart('span', 'c-txsheet__rowend');
  end.append(v, g);
  const show = (nodes, glyph) => { v.replaceChildren(...nodes); g.replaceChildren(icon(glyph, { size: 18 })); };
  const rest = () => {
    show(cutAtDots(truncateAddressMiddle(value, head, tail)), 'copy');
    delete r.dataset.copied;
    r.style.minHeight = '';
    r.setAttribute('aria-label', idle);
    status.textContent = '';
  };
  rest();
  r.append(sheetPart('span', 'c-txsheet__rowlabel', label), end);
  let timer = null, whole = null;
  r.addEventListener('click', () => copyText(value).then((copied) => {
    clearTimeout(timer);
    if (!copied) {
      rest();
      if (!whole) { whole = sheetPart('div', 'c-txsheet__whole'); r.after(whole); }
      whole.replaceChildren(sheetPart('span', 'c-txsheet__fail', strings.sharedCopyFailed || 'Couldn’t copy'), sheetPart('span', 'c-txsheet__full', value));
      status.textContent = strings.sharedCopyFailed || 'Couldn’t copy';
      if (whole.scrollIntoView) whole.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (whole) { whole.remove(); whole = null; }
    const done = strings.txCopied || 'Copied';
    r.style.minHeight = r.offsetHeight + 'px';   // the short word must not make a row of two lines lower
    show([done], 'check');
    r.dataset.copied = '';
    r.setAttribute('aria-label', done);
    status.textContent = done;
    timer = setTimeout(rest, 1400);
  }));
  return r;
}

/* A row that is an action: "View on ixiscope", "See details". */
function txActRow(label, glyph) {
  const r = sheetPart('button', 'c-txsheet__row c-txsheet__row--act');
  r.type = 'button';
  r.append(sheetPart('span', '', label), icon(glyph, { size: 18 }));
  return r;
}

let txSheetSeq = 0;   // a new id for each block of details

/**
 * openTxSheet({ tx, host, strings, onExplorer, disclose }) → the open sheet
 *   disclose — false: the details stand open, without "See details" (the page of a payment, which takes the .c-txsheet out
 *              of the sheet and shows it as its own card)
 * A row stands only for a field that is there. With hidden amounts the caller gives a mask in place of the amount and no
 * address; then the sheet shows no unit, no fee and nobody's name.
 */
export function openTxSheet({ tx = {}, host, strings = getStrings(), onExplorer, disclose = true } = {}) {
  const status = STATUS_META[tx.status] ? tx.status : 'unknown';
  const meta = STATUS_META[status];
  const incoming = tx.direction === 'in';
  const type = status !== 'confirmed' ? status : (incoming ? 'received' : 'sent');
  const nick = realNick(tx.name, tx.address);
  const isContact = !!tx.contact || (!!nick && !!tx.address);
  const amount = String(tx.amount || ''), known = /\d/.test(amount);   // a mask holds no digit
  const minus = (text) => String(text).replace(/^-/, '\u2212');         // the minus sign of the list

  const content = sheetPart('div', 'c-txsheet');
  const live = createSheetStatus();

  /* the head: who, and how much */
  const head = sheetPart('div', 'c-txsheet__head');
  const arrow = () => icon(incoming ? 'arrow-down-left' : 'arrow-up-right', { size: isContact ? 16 : 28 });
  if (isContact) {
    const photo = createAvatar({ name: tx.name, address: tx.address, src: tx.avatar || null, size: 64 });
    photo.classList.add('c-soft-sheet__photo');
    const face = sheetPart('div', 'c-txsheet__face'), way = sheetPart('span', 'c-txsheet__way');
    way.append(arrow());
    face.append(photo, way);
    face.setAttribute('aria-hidden', 'true');
    head.append(face, sheetPart('p', 'c-soft-sheet__sub', incoming ? (strings.receivedFromLabel || 'Received from') : (strings.sentToLabel || 'Sent to')));
  } else {
    const dir = sheetPart('span', 'c-txsheet__dir');
    dir.dataset.type = type;
    dir.append(arrow());
    head.append(dir);
  }
  head.append(sheetPart('h2', 'c-soft-sheet__name', isContact
    ? (nick || truncateAddressMiddle(tx.address))
    : (incoming ? (strings.received || 'Received') : (strings.sent || 'Sent'))));
  const amt = sheetPart('p', 'c-txsheet__amount');
  amt.dataset.type = type;
  if (amount.length > 11) amt.dataset.long = '';   // smaller, so that a number stands on one line
  amt.append(sheetPart('span', 'c-txsheet__amountvalue', minus(amount)));
  if (known) amt.append(' ', sheetPart('span', 'c-txsheet__unit', 'IXI'));
  head.append(amt);
  if (tx.fiat) head.append(sheetPart('p', 'c-txsheet__fiat', minus(tx.fiat)));
  content.append(head);

  /* the card: the state and the date, and the details behind "See details" */
  const card = sheetPart('div', 'c-txsheet__card');
  const state = document.createDocumentFragment();
  state.append(icon(meta.glyph, { size: 18 }), sheetPart('span', '', strings[meta.key] || meta.label));
  const stateRow = txRow(strings.status || 'Status', state);
  stateRow.dataset.status = status;
  card.append(stateRow);
  const when = tx.timeText || (tx.timestamp != null ? formatTxTimestamp(tx.timestamp) : '');
  if (when) card.append(txRow(strings.date || 'Date', when));

  const details = sheetPart('div', 'c-txsheet__details');
  if (known && tx.fee) details.append(txRow(strings.fee || 'Fee', String(tx.fee)));
  if (tx.address) details.append(txCopyRow(strings.address || 'Address', String(tx.address), [8, 6], live, strings));
  if (tx.txid) details.append(txCopyRow(strings.txId || 'Transaction ID', String(tx.txid), [6, 8], live, strings));
  if (onExplorer) {
    const out = txActRow(strings.viewOnIxiScope || 'View on ixiscope', 'external-link');
    out.addEventListener('click', latched(() => sheet, () => onExplorer(tx)));
    details.append(out);
  }
  if (details.childElementCount) card.append(details);

  /* The details open above the row that opens them, and a bottom sheet grows upward, so the row stays under the finger and
     a second tap closes what the first one opened. The price: Tab goes from that row out of the card, and the details are
     reached with Shift and Tab. */
  if (details.childElementCount && disclose) {
    details.hidden = true;
    details.id = 'c-txsheet-details-' + (++txSheetSeq);
    const toggle = txActRow(strings.seeDetails || 'See details', 'chevron-down');
    toggle.classList.add('c-txsheet__disclose');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', details.id);
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      keepInPlace(toggle, () => unfold(details, open));
      toggle.setAttribute('aria-expanded', String(open));
      toggle.firstChild.textContent = open ? (strings.hideDetails || 'Hide details') : (strings.seeDetails || 'See details');
    });
    card.append(toggle);
  }
  content.append(card, live);

  const sheet = openSoftSheet({ label: strings.txDetails || 'Transaction details', content, host, strings });
  return sheet;
}

/* ————————————————————————— "Missing a payment?" ————————————————————————— */

/**
 * openMissingTxSheet({ host, strings, onExplorer, scan }): from which day on Spixi has checked, and the way to the older
 * payments. It does not say that each payment is in the list.
 *   scan — { state: 'unknown' | 'scanning' | 'done', percent, since }. `since`: the time, in seconds, of the block at which
 *          the check begins; 0 or none = no day in the text. No scan yet: no card, because nothing was checked.
 */
export function openMissingTxSheet({ host, strings = getStrings(), onExplorer, scan = null } = {}) {
  const title = strings.missingPayTitle || 'Missing a payment?';
  const content = sheetPart('div', 'c-misstx');
  content.append(sheetPart('h2', 'c-misstx__title', title));

  const st = !scan ? null : (scan.state === 'scanning' || scan.state === 'unknown') ? scan.state : 'done';
  if (st) {
    const card = sheetPart('div', 'c-misstx__card');
    card.dataset.state = st;
    let headText, subText;
    if (st === 'done') {
      const since = Number(scan.since) > 0 ? new Date(Number(scan.since) * 1000).toLocaleDateString(docLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) : '';
      const line = sheetPart('div', 'c-misstx__line'), now = sheetPart('span', 'c-misstx__now');
      line.setAttribute('aria-hidden', 'true');
      now.append(icon('check', { size: 14 }));
      line.append(sheetPart('span', 'c-misstx__before'), sheetPart('span', 'c-misstx__start'), sheetPart('span', 'c-misstx__checked'), now);
      const marks = sheetPart('div', 'c-misstx__marks');
      marks.setAttribute('aria-hidden', 'true');
      marks.append(sheetPart('span', '', strings.missingPayOlder || 'Older'), sheetPart('span', '', since), sheetPart('span', '', strings.missingPayNow || 'Now'));
      card.append(line, marks);
      headText = since ? (strings.missingPayCheckedFrom || 'Checked from {date} until now').split('{date}').join(since)
        : (strings.missingPayChecked || 'Checked until now');
      subText = strings.missingPayNew || 'A new payment can take a few minutes to show.';
    } else {
      const ring = createScanRing({ size: 28, stroke: 3 });
      const pct = Math.max(0, Math.min(100, Math.round(Number(scan.percent) || 0)));
      setScanRing(ring, st === 'unknown' ? { indeterminate: true } : { percent: pct });
      card.append(ring);
      headText = st === 'unknown' ? (strings.chainScanStarting || 'Starting the check') : (strings.missingTxCheckingHead || 'Checking the blockchain');
      subText = st === 'unknown' ? (strings.missingTxStartingSub || 'This usually takes a few moments.')
        : (strings.missingTxScanSub || '{0}% of new blocks checked').split('{0}').join(String(pct));
    }
    const text = sheetPart('div', 'c-misstx__text');
    text.append(sheetPart('p', 'c-misstx__head', headText), sheetPart('p', 'c-misstx__sub', subText));
    card.append(text);
    content.append(card);
  }
  content.append(sheetPart('p', 'c-misstx__body', strings.missingPayBody || 'Older payments are not in the list, but they count in your balance. ixiscope shows all of them.'));

  const actions = onExplorer ? [createButton({
    label: strings.missingPayAll || 'See all on ixiscope', type: 'tonal', size: 56, width: 'full',
    icon: icon('external-link', { size: 20 }), iconPosition: 'trailing',
    onClick: latched(() => sheet, () => onExplorer(null)),
  })] : [];
  const sheet = openSoftSheet({ label: title, content, actions, look: 'plain', host, strings });
  return sheet;
}
