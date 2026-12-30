/**
 * The threads of a 1:1 chat on the chat page: what the title says and the rows of the panel under the top bar. C# says which thread is
 * on the page (setThreads) and gives the rows when the panel asks (addThreads). A name and a line are text nodes only.
 *
 * createChatThreads({ getStrings, send, openPanel, closePanel, onTitle, onSwitch }) → {
 *   on                       the chat has threads, so the title opens the list
 *   waiting                  unread messages in the other threads
 *   title                    the name of the thread on the page; '' = the main chat (the title stays the contact)
 *   shown                    the number of the thread on the page, as C# said it last; 0 = the main chat
 *   words                    where the user's new words go: that thread, or the main chat when the contact does not know threads (ThreadRules.wordsTo);
 *                            null = not known: another thread was tapped and C# has not opened it yet ("New thread" on a new thread stays there)
 *   setThreads(kind, n, name, waiting, own)   "0" no threads · "1" the list · "2" the list with "New thread"
 *   addThreads(json, from, more)              the rows [{ n, name, unread, own, ts, kind, text }], the main chat first
 *   open()                   the title was tapped: the panel, with the rows asked for anew
 *   panelClosed()            the shell took the panel away
 * }
 * openPanel(title) → the element that takes the list. onSwitch() runs when another thread comes on the page, before its messages.
 * kindLabel(kind) = the page's word for a message without text.
 */
import { icon } from './icons.js';
import { formatCount } from './chatlist-item.js';
import { formatChatTimestamp } from './timestamp.js';

const el = (tag, cls, ...kids) => { const n = document.createElement(tag); n.className = cls; n.append(...kids); return n; };

export function createChatThreads({ getStrings, send, openPanel, closePanel, onTitle, onSwitch, kindLabel }) {
  let kind = '0', shown = 0, name = '', waiting = 0, own = false, going = false;
  let list = null;        // the list in the open panel
  let loaded = 0, older = false;   // how many rows C# gave for it, and if it has more
  /* a thread without a name: the user's own is still "New thread", one that the contact began has its number */
  function label(n, nm, mine) {
    const strings = getStrings() || {};
    if (nm) return nm;
    return !n ? strings.threadMain || 'Main chat' : mine ? strings.threadNew || 'New thread' : (strings.threadOther || 'Thread {n}').split('{n}').join(String(n));
  }

  function item(cls, act, onClick, ...kids) {
    const b = el('button', 'c-agent-th' + cls, ...kids);
    b.type = 'button';
    if (act) b.dataset.act = act;
    b.addEventListener('click', onClick);
    return b;
  }
  function row(t) {
    const strings = getStrings() || {};
    const main = el('span', 'c-agent-th__main', el('span', 'c-agent-th__name', label(t.n, t.name, t.own)));
    const line = t.kind ? kindLabel(t.kind) : t.text;
    if (line) main.append(el('span', 'c-agent-th__line', line));
    const side = el('span', 'c-agent-th__side');
    if (t.ts) side.append(el('span', 'c-agent-th__time u-tabular', formatChatTimestamp(t.ts * 1000, strings)));
    if (t.unread) {
      const count = el('span', 'c-agent-th__count u-tabular', formatCount(t.unread));
      count.setAttribute('role', 'img');
      count.setAttribute('aria-label', t.unread + ' ' + (strings.unread || 'unread'));
      side.append(count);
    }
    const b = item('', '', () => { closePanel(); if (t.n !== shown) { going = true; send('ixian:threads:open:' + t.n); } }, main, side);
    b.dataset.n = t.n;
    mark(b);
    return b;
  }
  /* the row of the thread on the page */
  function mark(b) {
    const here = Number(b.dataset.n) === shown;
    b.toggleAttribute('data-selected', here);
    if (here) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  }

  return {
    get on() { return kind !== '0'; },
    get waiting() { return waiting; },
    get title() { return kind !== '0' && shown ? label(shown, name, own) : ''; },
    get shown() { return shown; },
    get words() { return going ? null : kind === '2' && shown > 0 ? shown : 0; },
    setThreads(k, n, nm, wait, mine) {
      const was = shown;
      kind = k === '1' || k === '2' ? k : '0';
      shown = kind === '0' ? 0 : Number(n) || 0;
      name = String(nm || ''); waiting = Number(wait) || 0; own = mine === '1';
      if (shown !== was) { going = false; onSwitch(); }
      onTitle();
      if (list) list.querySelectorAll('[data-n]').forEach(mark);
      if (kind === '0') { if (list) closePanel(); } else if (list) send('ixian:threads:list:0');   // the open list follows
    },
    /* A row takes the place of the one with its number. The first page goes to the top and keeps the older ones that the user asked for. */
    addThreads(json, from, more) {
      const at = Number(from);
      if (!list || (at && at !== loaded)) return;
      let rows;
      const strings = getStrings() || {};
      try { rows = JSON.parse(json); } catch (e) { return; }
      const focused = document.activeElement, had = list.contains(focused) ? focused.dataset.n || focused.dataset.act : undefined;
      if (!at && (more !== '1' || loaded <= rows.length)) { list.replaceChildren(); loaded = 0; }
      list.querySelectorAll('[data-act]').forEach((n) => n.remove());
      const nodes = rows.map(row);
      nodes.forEach((n) => { const old = list.querySelector('[data-n="' + n.dataset.n + '"]'); if (old) old.remove(); });
      if (at) list.append(...nodes); else list.prepend(...nodes);
      if (at || !loaded) { loaded = at + rows.length; older = more === '1'; }
      if (older) list.append(item(' c-agent-th--more', 'more', () => send('ixian:threads:list:' + loaded), strings.threadsMore || 'Older threads'));
      if (kind === '2') list.append(item(' c-agent-th--new', 'new', () => { closePanel(); going = !(own && shown && !name); send('ixian:threads:new'); }, icon('circle-plus', { size: 24 }), el('span', 'c-agent-th__name', strings.threadNew || 'New thread')));
      if (had !== undefined) ((at && had === 'more' && nodes[0]) || list.querySelector('[data-n="' + had + '"], [data-act="' + had + '"]') || list.firstElementChild).focus({ preventScroll: had !== 'more' });
    },
    open() {
      const strings = getStrings() || {};
      loaded = 0; older = false;
      list = openPanel(strings.threads || 'Threads');
      if (list) send('ixian:threads:list:0');
    },
    panelClosed() { list = null; },
  };
}
