/**
 * The threads of a 1:1 chat on the chat page: what the title says and the rows of the panel under the top bar. C# says which thread is
 * on the page (setThreads) and gives the rows when the panel asks (addThreads). A name and a line are text nodes only.
 *
 * createChatThreads({ getStrings, send, openPanel, closePanel, onTitle, onSwitch }) → {
 *   on                       the chat has threads, so the title opens the list
 *   waiting                  unread messages in the other threads
 *   title                    the name of the thread on the page; '' = the main chat (the title stays the contact)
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
  let kind = '0', shown = 0, name = '', waiting = 0, own = false;
  let list = null;        // the list in the open panel
  /* a thread without a name: the user's own is still "New thread", one that the contact began has its number */
  function label(n, nm, mine) {
    const strings = getStrings() || {};
    if (nm) return nm;
    return !n ? strings.threadMain || 'Main chat' : mine ? strings.threadNew || 'New thread' : (strings.threadOther || 'Thread {n}').split('{n}').join(String(n));
  }

  function item(cls, onClick, ...kids) {
    const b = el('button', 'c-agent-th' + cls, ...kids);
    b.type = 'button';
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
    const b = item('', () => { closePanel(); if (t.n !== shown) send('ixian:threads:open:' + t.n); }, main, side);
    b.dataset.n = t.n;
    if (t.n === shown) { b.dataset.selected = ''; b.setAttribute('aria-current', 'true'); }
    return b;
  }

  return {
    get on() { return kind !== '0'; },
    get waiting() { return waiting; },
    get title() { return kind !== '0' && shown ? label(shown, name, own) : ''; },
    setThreads(k, n, nm, wait, mine) {
      const was = shown;
      kind = k === '1' || k === '2' ? k : '0';
      shown = kind === '0' ? 0 : Number(n) || 0;
      name = String(nm || ''); waiting = Number(wait) || 0; own = mine === '1';
      if (shown !== was) onSwitch();
      if (kind === '0') closePanel(); else if (list) send('ixian:threads:list:0');   // the open list follows
      onTitle();
    },
    addThreads(json, from, more) {
      if (!list) return;
      let rows;
      const strings = getStrings() || {};
      try { rows = JSON.parse(json); } catch (e) { return; }
      const at = document.activeElement, had = list.contains(at) ? at.dataset.n : undefined;
      if (Number(from)) list.querySelectorAll('.c-agent-th--more, .c-agent-th--new').forEach((n) => n.remove());
      else list.replaceChildren();
      list.append(...rows.map(row));
      if (more === '1') list.append(item(' c-agent-th--more', () => send('ixian:threads:list:' + (Number(from) + rows.length)), strings.threadsMore || 'Older threads'));
      if (kind === '2') list.append(item(' c-agent-th--new', () => { closePanel(); send('ixian:threads:new'); }, icon('circle-plus', { size: 24 }), el('span', 'c-agent-th__name', strings.threadNew || 'New thread')));
      if (had !== undefined) (list.querySelector('[data-n="' + had + '"]') || list.firstElementChild).focus({ preventScroll: true });
    },
    open() {
      const strings = getStrings() || {};
      list = openPanel(strings.threads || 'Threads');
      if (list) send('ixian:threads:list:0');
    },
    panelClosed() { list = null; },
  };
}
