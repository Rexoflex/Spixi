/** The reactions under a message: one pill for each emoji with its number, and one for a tip. They hang over the
 * lower corner of the bubble.
 * addReactions(row, { reactions: [{ emoji, count, own, senders }], tip, animate, maxVisible, host, onInspect,
 * onToggle(emoji), locked, strings }): each call replaces what was there, because C# always sends the whole list.
 * More than maxVisible kinds end in "+N", which opens the sheet openReactionsSheet.
 * Only an emoji of QUICK_REACTIONS can be sent (by its place in the list); any other pill only shows. */
import { getStrings } from './strings-runtime.js';
import { createBadge } from './badge.js';
import { createSheet, openSheet } from './sheet.js';
import { setOverlayOpts } from './overlay.js';
import { QUICK_REACTIONS } from './message-menu.js';   // only these can be sent

export function addReactions(row, {
  reactions = [],
  tip = '',
  placement = 'overlap',
  animate = false,
  maxVisible = 3,
  host,
  onInspect,
  onToggle,
  /* I have reacted: there is one for each person and it cannot be taken back, so no pill sends any more. */
  locked = false,
  strings = getStrings(),
} = {}) {
  // A picture tile cuts off what hangs over it: there the element around it holds the pills.
  const bubble = row.querySelector('.c-bubble, .c-tcard, .c-fbubble, .c-mbubble-anchor');
  if (!bubble) return;

  // each call brings the whole list
  const prev = bubble.querySelector('.c-reactions');
  if (prev) prev.remove();
  delete row.dataset.reactions;
  // the width that an earlier call gave to the bubble goes too
  clearOverlapFloor(bubble);

  if (reactions.length === 0 && !tip) return;

  const el = document.createElement('span');
  el.className = 'c-reactions';
  if (animate) el.classList.add('c-reactions--in'); // only for a reaction that has just come
  el.dataset.placement = placement;
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', strings.reactions || 'Reactions');

  // The first kinds as pills, the rest in "+N".
  const visible = reactions.length > maxVisible ? reactions.slice(0, maxVisible) : reactions;
  for (const r of visible) {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'c-reactions__pill';
    pill.setAttribute('aria-pressed', r.own ? 'true' : 'false');
    // the button has the words
    pill.setAttribute('aria-label',
      (strings.reaction || 'Reaction') + ' ' + r.emoji + (r.count > 1 ? ' ' + r.count : ''));
    const em = document.createElement('span');
    em.className = 'c-reactions__emoji';
    em.setAttribute('aria-hidden', 'true');
    em.textContent = r.emoji;
    pill.append(em);
    if (r.count > 1) {
      const n = document.createElement('span');
      n.className = 'c-reactions__count';
      n.setAttribute('aria-hidden', 'true');
      n.textContent = String(r.count);
      pill.append(n);
    }
    /* A pill can be tapped when it can send: an emoji of the six, and no reaction of mine yet. Else it is
     * aria-disabled and has no handler, my own one too. */
    const live = !locked && QUICK_REACTIONS.indexOf(r.emoji) !== -1;
    if (!live) pill.setAttribute('aria-disabled', 'true');
    if (onToggle && live) pill.addEventListener('click', () => onToggle(r.emoji));
    el.append(pill);
  }
  if (reactions.length > maxVisible) {
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'c-reactions__pill c-reactions__more';
    more.setAttribute('aria-label', strings.allReactions || 'Show all reactions');
    more.textContent = '+' + (reactions.length - maxVisible);
    more.addEventListener('click', onInspect
      ? () => onInspect()
      : () => openReactionsSheet({ host, reactions, tip, strings }));
    el.append(more);
  }

  if (tip) {
    /* A tip is IXI that has arrived: the colour of success, not of a warning. */
    const badge = createBadge({
      type: 'success', weight: 'tonal', label: tip, icon: 'heart-handshake',
    });
    badge.classList.add('c-reactions__tip');
    el.append(badge);
  }

  if (placement === 'overlap') row.dataset.reactions = 'overlap'; // the row keeps room for what hangs over
  bubble.append(el);
  if (placement === 'overlap') reserveOverlapWidth(bubble, el);
}

/* The pills hang inside the bubble, so they are never wider than it. Under a very short message they would break
 * into two lines and cover the time: so the bubble gets a smallest width, the one that the pills need.
 * That width is measured at max-content: their width on screen is already the one of the bubble. 0 means that it
 * cannot be measured, and nothing changes. One observer for each bubble, kept on it, because every call comes here
 * again. */

const OVERLAP_FLOOR_AIR = 16;   // the corner and the same room on the other side

function measureOverlapFloor(bubble, el) {
  const prev = el.style.width;
  let natural = 0;
  try {
    el.style.width = 'max-content';
    natural = el.offsetWidth || 0;
  } catch (e) {
    natural = 0;
  }
  el.style.width = prev;
  if (!natural) return 0;
  let need = natural + OVERLAP_FLOOR_AIR;
  /* The limit is the width of the ROW: the computed max-width of the bubble is the text of a formula and no number. */
  const cap = (bubble.parentElement && bubble.parentElement.clientWidth) || 0;
  if (cap > 0 && need > cap) need = cap;        // never wider than the row
  return need;
}

function applyOverlapFloor(bubble, el) {
  if (!el.isConnected || !bubble.isConnected) return;
  const need = measureOverlapFloor(bubble, el);
  if (!need) return;                                   // cannot be measured: leave the bubble
  /* Only for a bubble that is too narrow without it: a card can have a smallest width of its own, and this one would
   * take its place. */
  bubble.style.minWidth = '';
  if (bubble.offsetWidth < need) bubble.style.minWidth = need + 'px';
}

function reserveOverlapWidth(bubble, el) {
  if (typeof window === 'undefined' || !window.requestAnimationFrame) return;
  window.requestAnimationFrame(() => applyOverlapFloor(bubble, el));
  if (typeof ResizeObserver === 'undefined') return;
  try {
    /* The next call replaces the observer. */
    const ro = new ResizeObserver(() => applyOverlapFloor(bubble, el));
    bubble.__reactionFloorObserver = ro;
    ro.observe(bubble);
  } catch (e) { /* no observer: measured one time only */ }
}

/** Takes the width and the observer of an earlier call away. */
function clearOverlapFloor(bubble) {
  const ro = bubble.__reactionFloorObserver;
  if (ro) {
    try { ro.disconnect(); } catch (e) {}
    bubble.__reactionFloorObserver = null;
  }
  try { bubble.style.minWidth = ''; } catch (e) {}
}

/** The sheet with all reactions and who gave them. */
export function openReactionsSheet({ host, reactions = [], tip = '', strings = getStrings() } = {}) {
  const content = document.createElement('div');
  content.className = 'c-reactmenu';
  content.setAttribute('role', 'list'); // a list for a screen reader
  for (const r of reactions) {
    const rowEl = document.createElement('div');
    rowEl.className = 'c-reactmenu__row';
    rowEl.setAttribute('role', 'listitem');
    const em = document.createElement('span');
    em.className = 'c-reactmenu__emoji';
    em.setAttribute('aria-hidden', 'true');
    em.textContent = r.emoji;
    const col = document.createElement('span');
    col.className = 'c-reactmenu__info';
    const count = document.createElement('span');
    count.className = 'c-reactmenu__count';
    count.textContent = (r.count || 1) + ' × ' + r.emoji;
    const who = document.createElement('span');
    who.className = 'c-reactmenu__senders';
    who.textContent = (r.senders && r.senders.length)
      ? r.senders.join(', ') + (r.own ? ' · ' + (strings.you || 'You') : '')
      : (r.own ? (strings.you || 'You') : '');
    col.append(count, who);
    rowEl.append(em, col);
    content.append(rowEl);
  }
  if (tip) {
    const rowEl = document.createElement('div');
    rowEl.className = 'c-reactmenu__row';
    rowEl.setAttribute('role', 'listitem');
    // the same look as the pill
    rowEl.append(createBadge({ type: 'success', weight: 'tonal', label: tip, icon: 'heart-handshake' }));
    content.append(rowEl);
  }
  const sheet = createSheet({ title: strings.reactions || 'Reactions', content, host, strings });
  setOverlayOpts(sheet, { blurDismiss: true });   // a click in another pane of the desktop closes it
  openSheet(sheet);
  return sheet;
}
