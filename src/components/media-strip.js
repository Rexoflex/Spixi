/** The photos that wait above the message field until they are sent, each with an x, a "+" and "3 of 10". C# has made
 * them small and without hidden data (mediaPicked); the page has tested each one. The text in the message field is
 * their caption.
 * openMediaStrip({ host, items: [{ k, thumb, pending }], strings, onRemove(k), onAdd, onEmpty }) → { el,
 * setItems(items), keys(), count(), pending(), close() }. The x on the last photo calls onEmpty and not onRemove:
 * the page ends the whole batch. `pending` = C# still works on it. setItems keeps the tile of a key that stays. This
 * file sends nothing to C#. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';

export const MEDIA_CAPTION_MAX = 4096;   // the longest caption that C# takes
export const MEDIA_STRIP_MAX = 10;       // PhotoRules.MaxBatch in C#: the keys are the digits 0 to 9

const fill = (tpl, n) => String(tpl).split('{n}').join(String(n));

export function openMediaStrip({ host, items = [], strings = getStrings(), onRemove, onAdd, onEmpty } = {}) {
  if (!host) return null;
  const el = document.createElement('div');
  el.className = 'c-mstrip';
  el.setAttribute('role', 'group');
  const row = document.createElement('div');
  row.className = 'c-mstrip__row';
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'c-mstrip__add';
  add.setAttribute('aria-label', strings.addPhotos || 'Add photos');
  add.addEventListener('click', () => { if (onAdd) { try { onAdd(); } catch (_) {} } });
  const count = document.createElement('span');
  count.className = 'c-mstrip__count';
  count.setAttribute('aria-hidden', 'true');   // the name of the group says it
  el.append(row);

  let closed = false;
  let list = [];

  const relabel = () => {
    const n = list.length;
    const busy = list.some((o) => o.pending);
    if (busy) el.setAttribute('aria-busy', 'true'); else el.removeAttribute('aria-busy');
    /* the page ignores "+" while a photo is being made; it keeps the focus */
    if (busy) add.setAttribute('aria-disabled', 'true'); else add.removeAttribute('aria-disabled');
    el.setAttribute('aria-label', n === 1 ? (strings.photoCountOne || '1 photo') : fill(strings.photoCountMany || '{n} photos', n));
    count.textContent = fill(strings.photoStripCount || '{n} of 10', n);
    el.dataset.count = String(n);
    add.hidden = n >= MEDIA_STRIP_MAX;
    let i = 0;
    for (const t of row.querySelectorAll('.c-mstrip__tile')) {
      i += 1;
      const x = t.querySelector('.c-mstrip__remove');
      if (x) x.setAttribute('aria-label', fill(strings.removePhotoN || 'Remove photo {n}', i));
    }
  };

  /* The small picture, the sign for a photo without one, or a quiet place while it is made. */
  const picFor = (it) => {
    let pic;
    if (it.pending) {
      pic = document.createElement('span');
      pic.className = 'c-mstrip__img c-mstrip__pending';
      pic.setAttribute('aria-hidden', 'true');
    } else if (it.thumb) {
      pic = document.createElement('img');
      pic.className = 'c-mstrip__img';
      pic.alt = '';
      pic.draggable = false;
      pic.src = String(it.thumb);
    } else {
      pic = document.createElement('span');   // no small picture from C#: the photo itself goes all the same
      pic.className = 'c-mstrip__img c-mstrip__glyph';
      pic.setAttribute('aria-hidden', 'true');
      pic.append(icon('photo', { size: 24 }));
    }
    return pic;
  };
  const tileFor = (it) => {
    const key = String(it.k);
    const tile = document.createElement('div');
    tile.className = 'c-mstrip__tile';
    tile.dataset.k = key;
    if (it.pending) tile.dataset.pending = '';
    const pic = picFor(it);
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'c-mstrip__remove';
    x.append(icon('x', { size: 14 }));
    x.addEventListener('click', () => {
      if (closed) return;
      const at = list.findIndex((o) => o.k === key);
      if (at === -1) return;
      if (list.length === 1) { if (onEmpty) { try { onEmpty(); } catch (_) {} } return; }   // the last one: the whole batch ends
      list.splice(at, 1);
      tiles.delete(key);
      const next = tile.nextElementSibling && tile.nextElementSibling.classList.contains('c-mstrip__tile')
        ? tile.nextElementSibling : tile.previousElementSibling;
      tile.remove();
      relabel();
      const f = next && next.querySelector('.c-mstrip__remove');
      if (f) f.focus({ preventScroll: true });   // the focus stays in the strip
      if (onRemove) { try { onRemove(key); } catch (_) {} }
    });
    tile.append(pic, x);
    tiles.set(key, { tile, pic, thumb: it.thumb, pending: !!it.pending });
    return tile;
  };
  /* The same key keeps its element; only its picture changes. */
  const tiles = new Map();   // key → { tile, pic, thumb, pending }
  const tileOf = (it) => {
    const had = tiles.get(it.k);
    if (!had) return tileFor(it);
    if (had.thumb !== it.thumb || had.pending !== !!it.pending) {
      const pic = picFor(it);
      had.pic.replaceWith(pic);
      had.pic = pic;
      had.thumb = it.thumb;
      had.pending = !!it.pending;
      if (it.pending) had.tile.dataset.pending = ''; else delete had.tile.dataset.pending;
    }
    return had.tile;
  };

  /* Keeps the focus: on the x of the same photo, else on "+". */
  const focusedKey = () => {
    const a = document.activeElement;
    if (!a || !el.contains(a)) return null;
    if (a === add) return '+';
    const t = a.closest && a.closest('.c-mstrip__tile');
    return t ? t.dataset.k : null;
  };
  const restoreFocus = (k) => {
    if (k == null) return;
    const t = k === '+' ? null : row.querySelector('.c-mstrip__tile[data-k="' + k + '"] .c-mstrip__remove');
    const f = t || (!add.hidden ? add : row.querySelector('.c-mstrip__tile:last-of-type .c-mstrip__remove'));
    if (f) f.focus({ preventScroll: true });
  };
  const setItems = (next) => {
    if (closed) return;
    const fk = focusedKey();
    const grew = Array.isArray(next) && next.length > list.length;
    list = (Array.isArray(next) ? next : []).filter((it) => it && it.k != null).slice(0, MEDIA_STRIP_MAX)
      .map((it) => ({ k: String(it.k), thumb: it.pending ? '' : (it.thumb ? String(it.thumb) : ''), pending: !!it.pending }));
    const keep = new Set(list.map((o) => o.k));
    for (const k of [...tiles.keys()]) if (!keep.has(k)) tiles.delete(k);
    const nodes = list.map(tileOf);
    /* only another ORDER moves tiles, so the focus stays */
    const now = [...row.children];
    const same = now.length === nodes.length + 2 && nodes.every((n, i) => now[i] === n) && now[nodes.length] === add && now[nodes.length + 1] === count;
    if (!same) row.replaceChildren(...nodes, add, count);
    relabel();
    restoreFocus(fk);
    if (grew) {   // new photos come into view; a right-to-left page scrolls below 0
      try { row.scrollLeft = getComputedStyle(row).direction === 'rtl' ? -row.scrollWidth : row.scrollWidth; } catch (_) {}
    }
  };

  setItems(items);
  host.prepend(el);
  return {
    el,
    setItems,
    keys: () => list.map((o) => o.k),
    count: () => list.length,
    pending: () => list.filter((o) => o.pending).length,   // how many are still being made; the page does not send meanwhile
    close: () => { if (closed) return; closed = true; el.remove(); },
  };
}
