/**
 * The threads of a 1:1 chat on the chat page: what the title says and the rows of the list under it (title-panel.js). C# says which
 * thread is on the page (setThreads) and gives the rows when the list asks (addThreads). A name and a line are text nodes only.
 *
 * createChatThreads({ getStrings, send, panel, getName, getAddress, onTitle, onSwitch, onNew, kindLabel }) → {
 *   on                       the chat has threads, so the title opens the list
 *   waiting                  unread messages in the other threads
 *   title                    the name of the thread on the page; '' = the main chat (the title stays the contact)
 *   shown                    the number of the thread on the page, as C# said it last; 0 = the main chat
 *   words                    where the user's new words go: that thread, or the main chat when the contact does not know threads (ThreadRules.wordsTo);
 *                            null = not known: another thread was tapped and C# has not opened it yet ("New thread" on a new thread stays there)
 *   setThreads(kind, n, name, waiting, own)   "0" no threads · "1" the list · "2" the list with "New thread"
 *   addThreads(json, from, more)              the rows [{ n, name, unread, own, ts, kind, text }], the main chat first
 *   open(e)                  the title was tapped: the list, with the rows asked for anew; again = it closes
 *   firstPage(face)          what a thread with no message shows: the picture of the contact and one question
 * }
 * onSwitch() runs when another thread comes on the page, onNew() when the user asked for a new one.
 * kindLabel(kind) = the page's word for a message without text.
 */
import { shortContactName } from './agent-chat.js';
import { icon } from './icons.js';
import { createButton } from './button.js';
import { formatChatTimestamp } from './timestamp.js';
import { markTitlePanelRow, titlePanelRow } from './title-panel.js';

const threadEl = (tag, cls, ...kids) => { const n = document.createElement(tag); n.className = cls; n.append(...kids); return n; };

export function createChatThreads({ getStrings, send, panel, getName, getAddress, onTitle, onSwitch, onNew, kindLabel }) {
  let kind = '0', shown = 0, name = '', waiting = 0, own = false, going = false;
  let list = null;        // the list in the open panel
  let loaded = 0, older = false;   // how many rows C# gave for it, and if it has more
  /* the name comes from the other side: made short and clean, so that it cannot end the isolate (FSI … PDI) around it */
  const theirs = () => '\u2068' + shortContactName(getName(), getAddress()) + '\u2069';
  /* a thread without a name: the user's own is still "New thread", one that the contact began says so */
  function label(n, nm, mine) {
    const strings = getStrings() || {};
    if (nm) return nm;
    return !n ? strings.threadMain || 'Main chat' : mine ? strings.threadNew || 'New thread' : (strings.threadOther || 'Thread from {name}').split('{name}').join(theirs());
  }

  function row(t) {
    const strings = getStrings() || {};
    const b = titlePanelRow({
      name: label(t.n, t.name, t.own), line: t.kind ? kindLabel(t.kind) : t.text, time: t.ts ? formatChatTimestamp(t.ts * 1000, strings) : '',
      count: t.unread, waits: t.unread + ' ' + (strings.unread || 'unread'),
      onPick() { if (t.n !== shown) { going = true; send('ixian:threads:open:' + t.n); } panel.close(); },
    });
    b.dataset.n = t.n;
    mark(b);
    return b;
  }
  const mark = (b) => markTitlePanelRow(b, Number(b.dataset.n) === shown);
  function moreRow() {
    const strings = getStrings() || {};
    const b = threadEl('button', 'c-titlepanel__row c-titlepanel__row--more', strings.threadsMore || 'Older threads');
    b.type = 'button';
    b.dataset.act = 'more';
    b.addEventListener('click', () => send('ixian:threads:list:' + loaded));
    return b;
  }
  function foot() {
    if (kind !== '2') { panel.foot(null); return; }
    const strings = getStrings() || {};
    const b = createButton({ label: strings.threadNew || 'New thread', type: 'tonal', width: 'full', icon: icon('message-plus', { size: 20 }), onClick() {
      going = !(own && shown && !name);
      send('ixian:threads:new');
      panel.close();
      onNew();
    } });
    b.dataset.act = 'new';
    panel.foot(b);
  }
  /* only the main chat: what threads are for, in place of a list with one row */
  function why() {
    const strings = getStrings() || {};
    const n = threadEl('div', 'c-titlepanel__why', threadEl('p', 'c-titlepanel__why-title', strings.threadsWhyTitle || 'Keep topics apart'),
      threadEl('p', 'c-titlepanel__why-text', strings.threadsWhyText || 'Give a trip, a project or an idea its own thread. Your main chat stays tidy.'));
    n.id = 'threads-why';
    list.closest('[role="dialog"]').setAttribute('aria-describedby', n.id);   // no row says it to a screen reader
    return n;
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
      if (!list) return;
      if (kind === '0') { panel.close(); return; }
      list.querySelectorAll('[data-n]').forEach(mark);
      foot();
      send('ixian:threads:list:0');   // the open list follows
    },
    /* A row takes the place of the one with its number. The first page goes to the top and keeps the older ones that the user asked for. */
    addThreads(json, from, more) {
      const at = Number(from);
      if (!list || (at && at !== loaded)) return;
      let rows;
      try { rows = JSON.parse(json); } catch (e) { return; }
      const focused = document.activeElement, had = list.contains(focused) ? focused.dataset.n || focused.dataset.act : undefined;
      if (!at && (more !== '1' || loaded <= rows.length)) { list.replaceChildren(); loaded = 0; }
      list.querySelectorAll('[data-act]').forEach((n) => n.remove());
      const alone = !at && more !== '1' && kind === '2' && rows.length === 1 && rows[0].n === shown;
      const nodes = alone ? [why()] : rows.map(row);
      nodes.forEach((n) => { const old = n.dataset.n && list.querySelector('[data-n="' + n.dataset.n + '"]'); if (old) old.remove(); });
      if (at) list.append(...nodes); else list.prepend(...nodes);
      if (at || !loaded) { loaded = at + rows.length; older = more === '1'; }
      if (older) list.append(moreRow());
      if (had !== undefined) ((at && had === 'more' && nodes[0]) || list.querySelector('[data-n="' + had + '"], [data-act="' + had + '"]') || list.querySelector('button') || list.closest('[role="dialog"]')).focus({ preventScroll: had !== 'more' });
      panel.rowsCame();
    },
    open(e) {
      if (panel.close()) return;
      const strings = getStrings() || {};
      loaded = 0; older = false;
      list = panel.open({ label: strings.threads || 'Threads', byKeys: !!e && e.detail === 0, onClosed: () => { list = null; } });
      foot();
      send('ixian:threads:list:0');
    },
    firstPage(face) {
      const strings = getStrings() || {};
      return threadEl('div', 'c-agent-first', face, threadEl('p', 'c-agent-first__title', strings.threadFirst || 'What’s next?'));
    },
  };
}
