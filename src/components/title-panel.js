/** The list that opens from the title of a chat: threads (chat-threads.js) and channels (chat-channels.js). On a
 * phone the bar grows down over the messages, on a computer a card stands under the name.
 * createTitlePanel({ getBar, getStrings, onChange }) → { isOpen, keysOnTitle, open({ label, note, byKeys, onClosed
 * }) → the element for the rows, rowsCame(wait), foot(node | null), close(), dress(bar, { words, count, dot, waits
 * }) }. getBar() is asked each time, because the bar can be built anew.
 * titlePanelRow({ sign, name, line, time, count, dot, waits, onPick }) → a row. Names and lines come from other
 * people: text nodes only. */
import { icon } from './icons.js';
import { formatCount } from './chatlist-item.js';

const panelEl = (tag, cls, ...kids) => { const n = document.createElement(tag); n.className = cls; n.append(...kids); return n; };
/* a text in its own direction */
const panelText = (tag, cls, text) => { const n = panelEl(tag, cls, text); n.dir = 'auto'; return n; };
const PANEL_SHOW_MS = 250;     // no rows until then: it says that it loads
const PANEL_GONE_MS = 320;     // longer than the way back in title-panel.css
const PANEL_ROWS_IN = 8;       // so many rows move in; the others are out of sight

/* What waits: a number or a dot; `said` is its name for a screen reader. */
function waitsSign(count, said) {
  const n = panelEl('span', count ? 'c-titlepanel__count' : 'c-titlepanel__point', count ? formatCount(count) : '');
  n.setAttribute('role', 'img');
  n.setAttribute('aria-label', said);
  return n;
}

export function titlePanelRow({ sign = '', name, line = '', time = '', count = 0, dot = false, waits = '', onPick }) {
  const row = panelEl('button', 'c-titlepanel__row' + (sign ? ' c-titlepanel__row--one' : ''));
  row.type = 'button';
  if (sign) { const s = panelEl('span', 'c-titlepanel__sign', sign); s.setAttribute('aria-hidden', 'true'); row.append(s); }
  const main = panelEl('span', 'c-titlepanel__main', panelText('span', 'c-titlepanel__name', name));
  if (line) main.append(panelText('span', 'c-titlepanel__line', line));
  const side = panelEl('span', 'c-titlepanel__side');
  if (time) side.append(panelEl('span', 'c-titlepanel__time', time));
  if (count || dot) { row.dataset.waits = ''; side.append(waitsSign(count, waits)); }
  row.append(main, side);
  row.addEventListener('click', onPick);
  return row;
}
export function markTitlePanelRow(row, here) {
  const tick = row.querySelector('.c-titlepanel__here');
  if (here) row.setAttribute('aria-current', 'true'); else row.removeAttribute('aria-current');
  if (here && !tick) row.querySelector('.c-titlepanel__side').append(panelEl('span', 'c-titlepanel__here', icon('check', { size: 20 })));
  if (!here && tick) tick.remove();
}

export function createTitlePanel({ getBar, getStrings, onChange }) {
  const root = document.documentElement;
  let keys = false;    // the last click came from a key
  let now = null;      // the open list: { over, box, scroll, list, byKeys, onClosed, shown, placed, height, timer }

  const title = () => getBar().querySelector('.c-topbar__identity-wrap');
  const stops = () => [...now.box.querySelectorAll('button')];
  const focus = (n) => n.focus({ preventScroll: true });
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sayOpen = () => { const t = title(); if (t && t.hasAttribute('aria-expanded')) t.setAttribute('aria-expanded', String(!!now)); };
  /* The fade at the foot says that there is more; it never covers the last row. */
  const more = () => { const s = now.scroll; now.box.toggleAttribute('data-more', s.scrollHeight - s.scrollTop - s.clientHeight > 4); };
  const onSize = () => { if (now) more(); };

  function show() {
    clearTimeout(now.timer);
    const { box, scroll, list, height } = now, here = list.querySelector('[aria-current]'), first = !now.shown;
    /* first read the layout, then change it */
    now.height = box.offsetHeight;
    if (here && !now.placed) {
      const r = here.getBoundingClientRect(), s = scroll.getBoundingClientRect();
      if (r.bottom > s.bottom - 24) scroll.scrollTop += r.top - s.top - (s.height - r.height) / 2;
      now.placed = true;
    }
    more();
    if (first) {
      now.shown = true;
      [...list.children].slice(0, PANEL_ROWS_IN).concat(box.querySelector('.c-titlepanel__foot') || []).forEach((n, i) => { n.dataset.in = ''; n.style.setProperty('--in', i); });
      box.dataset.shown = '';
    } else if (now.height > height && box.animate && !calm()) {
      const cut = (px) => 'inset(-40px -40px ' + px + 'px -40px)';
      box.animate([{ clipPath: cut(now.height - height) }, { clipPath: cut(-40) }], { duration: 200, easing: 'ease-out' });
    }
    if (now.byKeys && document.activeElement === box && !list.querySelector('.c-titlepanel__wait')) focus(here || stops()[0] || box);
  }

  function onKey(e) {
    if (!now) return;
    if (e.key === 'Escape') { close(); return; }
    const all = stops(), at = all.indexOf(document.activeElement), last = all.length - 1;
    let to;
    if (e.key === 'Tab') to = e.shiftKey ? (at <= 0 ? last : at - 1) : at === last ? 0 : at + 1;
    else if (e.key === 'ArrowDown') to = at < 0 ? Math.max(0, all.findIndex((n) => n.hasAttribute('aria-current'))) : Math.min(last, at + 1);
    else if (e.key === 'ArrowUp') to = Math.max(0, at - 1);
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = last;
    else return;
    e.preventDefault();
    if (all[to]) all[to].focus(); else focus(now.box);
  }
  /* a focus outside comes back in */
  function onFocus(e) { if (now && !now.over.contains(e.target)) focus(stops()[0] || now.box); }

  function open({ label, note = '', byKeys = false, onClosed = () => {} }) {
    close();
    const strings = getStrings() || {};
    const dim = panelEl('div', 'c-titlepanel__dim'), list = panelEl('div', 'c-titlepanel__list', panelEl('p', 'c-titlepanel__wait', strings.loading || 'Loading'));
    const scroll = panelEl('div', 'c-titlepanel__scroll u-scroll', ...(note ? [panelText('p', 'c-titlepanel__note', note)] : []), list);
    const box = panelEl('div', 'c-titlepanel__box', scroll), over = panelEl('div', 'c-titlepanel', dim, box);
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', label);
    box.tabIndex = -1;
    dim.addEventListener('click', close);
    scroll.addEventListener('scroll', onSize, { passive: true });
    document.body.append(over);
    now = { over, box, scroll, list, byKeys, onClosed, shown: false, placed: false, height: 0, timer: setTimeout(show, PANEL_SHOW_MS) };
    root.dataset.titlePanel = 'open';
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocus);
    window.addEventListener('resize', onSize);
    keys = byKeys;
    box.addEventListener('click', (e) => { keys = e.detail === 0; }, true);
    const mine = now;
    requestAnimationFrame(() => { if (now === mine) over.dataset.open = ''; });   // the start must be painted first
    sayOpen();
    focus(box);
    onChange();
    return list;
  }

  function close() {
    if (!now) return false;
    const { over, timer, onClosed } = now, at = document.activeElement, back = over.contains(at) || at === document.body;
    clearTimeout(timer);
    now = null;
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('focusin', onFocus);
    window.removeEventListener('resize', onSize);
    root.dataset.titlePanel = 'closing';       // the message field stays dark until it is gone
    delete over.dataset.open;
    setTimeout(() => { over.remove(); if (!now && !document.querySelector('.c-titlepanel')) delete root.dataset.titlePanel; }, PANEL_GONE_MS);
    sayOpen();
    if (back && title()) focus(title());
    over.setAttribute('aria-hidden', 'true');
    onClosed();
    onChange();
    return true;
  }

  /* a click in another pane of a desktop takes the focus from this window */
  window.addEventListener('blur', () => { if (root.hasAttribute('data-desktop')) close(); });

  return {
    get isOpen() { return !!now; },
    get keysOnTitle() { return keys && document.activeElement === title(); },
    open, close,
    rowsCame(wait = 0) {
      if (!now) return;
      clearTimeout(now.timer);
      if (now.shown) { show(); return; }   // before the next frame: the box still has its old height
      const mine = now;                    // in a frame of its own, so that it is not one long task
      now.timer = setTimeout(() => requestAnimationFrame(() => { if (now === mine) show(); }), wait);
    },
    foot(node) {
      if (!now) return;
      const was = now.box.querySelector('.c-titlepanel__foot');
      if (!node && was) was.remove();
      if (node && !was) now.box.append(panelEl('div', 'c-titlepanel__foot', node));
    },
    dress(bar, { words, count = 0, dot = false, waits = '' }) {
      const name = bar.querySelector('.c-topbar__name'), arrow = icon('chevron-down', { size: 18 }), wrap = bar.querySelector('.c-topbar__identity-wrap');
      arrow.classList.add('c-titlepanel-arrow');
      bar.classList.add('c-titlepanel-bar');
      name.replaceChildren(panelText('span', 'c-titlepanel-title', words), ...(count || dot ? [waitsSign(count, waits)] : []), arrow);
      wrap.setAttribute('aria-haspopup', 'dialog');
      wrap.setAttribute('aria-expanded', String(!!now));
    },
  };
}
