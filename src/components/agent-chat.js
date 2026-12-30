/**
 * The chat page of an agent chat. C# says what the chat is (setAgentChat); this file does the rest: the mark on <html>
 * that the look hangs on (agent.css), the one question, the line after "yes", the sub-line. The shell lends the log, the
 * name, the strings and the bridge. Both the name and the words reach the page as text nodes only.
 *
 * createAgentChat({ root, getLog, getName, getAddress, getStrings, getComposer, send, paint, onChange }) → {
 *   on                       the chat is shown as an agent chat
 *   setAgentChat(state, off, fmt, fld)  "1" agent chat · "ask" show the question · any other value neither; off "1" = known to
 *                            be offline; fmt "1" = the answers are formatted (agent-format.js); fld "1" = the message field has
 *                            the form of an agent chat (agent-field.js)
 *   textOf(rec)              the renderer for the text of this message, or null = the one of every chat
 *   grow(row, text)          a newer text in a row that stands in the log; false = the shell renders as in every chat
 *   subText(text, seen, online)  the sub-line: `text` as it is, or "Offline, {seen}"
 *   row(el)                  a message row that the shell built, marked while the chat is an agent chat; returns it
 *   keep()                   puts the question (or the line) back after a render
 *   rename()                 the contact's name changed
 *   beforeSelect(row)        select mode is about to start on this row: the reader keeps the place until it has ended
 * }
 * paint(fn) runs fn, then lets the shell place the node (keep) and hold the end of the log. onChange(look): look = every row
 * takes its other form. atEnd() = the reader follows the end; pin() puts the log to it. copyFailed() says that a copy did not work.
 */
import { truncateAddressMiddle } from './avatar.js';
import { setAgentField } from './agent-field.js';
import { growAgentText, renderAgentText } from './agent-format.js';
import { createButton } from './button.js';
import { capGraphemes } from './chatlist-item.js';
import { cleanName } from './typed-bubbles.js';

/* "{name}" → a <bdi>: a name of the other direction does not re-order the sentence, as long as the name is clean (shortContactName below):
   a <bdi> alone ends at a PDI inside the name. dir="auto" reads the words, not the name. */
function agentSay(el, tpl, name) {
  el.dir = 'auto';
  String(tpl).split('{name}').forEach((part, i) => {
    if (i) { const b = document.createElement('bdi'); b.textContent = name; el.append(b); }
    if (part) el.append(part);
  });
  return el;
}
/* A contact's name inside our own sentence. The contact chooses it, so it is cleaned, at most 60 characters as a reader counts them and
   240 code points (one character can carry marks without end), else the short address */
export function shortContactName(name, address) {
  const n = cleanName(name);
  if (!n) return truncateAddressMiddle(address || '');
  const c = [...(capGraphemes(n, 60) || n)];
  return c.length > 240 ? c.slice(0, 240).join('') + '…' : c.join('');
}
const agentEl = (tag, cls, ...kids) => { const n = document.createElement(tag); n.className = cls; n.append(...kids); return n; };

export function createAgentChat({ root, getLog, getName, getAddress, getStrings, getComposer, send, paint, onChange, atEnd, pin, copyFailed }) {
  let on = false, offline = false, format = false;
  let node = null;        // the question or the line: one of them at most
  let asking = false;     // node is the question
  let saidYes = false;    // "yes" is sent; the line comes with C#'s "1"
  let after = '';         // the message that the line stands under; '' = the log was empty, so it stands over the first one
  let focused = null;     // the control in node that had the focus: a render takes the node out and puts it back

  const rowsOf = () => [...getLog().children].filter((n) => n.dataset.msgid !== undefined);
  /* a received text row; a card, a tile, a voice message and a lone emoji keep their own look */
  const mark = (row) => {
    const b = on && row.dataset.direction === 'received' && row.querySelector(':scope > .c-bubble');
    row.toggleAttribute('data-agent-text', !!b && b.dataset.voice === undefined && b.dataset.emojiOnly === undefined);
  };

  /* Select mode puts a check circle into the row, and a bubble that fills the row has no room for it: the text wraps anew and the
     log gets longer. So what the reader sees is noted before the change and put back after it, at the start and at the end. */
  let place = null;       // { end: at the end of the log, seen: [[id, y, part] …] the rows in view, the best one to hold first }
  function notePlace(pressed) {
    const log = getLog(), box = log.getBoundingClientRect();
    const seen = rowsOf().map((r) => [r.dataset.msgid, r.getBoundingClientRect()]).filter(([, r]) => r.bottom > box.top && r.top < box.bottom);
    const rank = ([id, r]) => (r.top < box.top ? 2 : id === pressed ? 0 : 1);   // a row cut at the top is the last choice
    seen.sort((x, y) => rank(x) - rank(y));
    /* the third value of a row: how much of a cut row lies above the view */
    place = { pressed, end: log.scrollHeight - log.scrollTop - log.clientHeight < 2, seen: seen.map(([id, r]) => { const y = Math.max(r.top, box.top); return [id, y, (y - r.top) / r.height]; }) };
  }
  function putBack() {
    const log = getLog(), now = new Map(rowsOf().map((r) => [r.dataset.msgid, r]));
    if (place.end) { log.scrollTop = log.scrollHeight; return; }
    const at = place.seen.find(([id]) => now.has(id));
    if (!at) return;
    const r = now.get(at[0]).getBoundingClientRect();
    log.scrollTop += r.top + at[2] * r.height - at[1];
  }
  function beforeSelect(row) {
    if (!on || place) return;
    const log = getLog(), note = () => notePlace(place.pressed);
    /* each way out starts with one of these, or comes from C# after the last scroll */
    const ways = [[log, 'scroll'], [window, 'resize'], [window, 'click'], [window, 'keydown']];
    notePlace(row ? row.dataset.msgid : '');
    const watch = new MutationObserver(() => {
      putBack();
      if (log.dataset.selecting !== undefined) { note(); return; }
      watch.disconnect();
      for (const [t, e] of ways) t.removeEventListener(e, note, true);
      place = null;
    });
    watch.observe(log, { attributes: true, attributeFilter: ['data-selecting'] });
    for (const [t, e] of ways) t.addEventListener(e, note, true);
  }

  function mount(el, isQuestion) {
    if (node) node.remove();
    node = el; asking = isQuestion; focused = null;
    if (!el) return;
    el.dataset.enter = '';
    el.addEventListener('focusin', (e) => { focused = e.target; });
    el.addEventListener('focusout', () => setTimeout(() => { if (el.isConnected && !el.contains(document.activeElement)) focused = null; }));
  }
  const askName = () => shortContactName(getName(), getAddress());
  function question() {
    const strings = getStrings() || {}, name = askName();
    const answer = (yes) => {
      if (!asking) return;
      const had = node.contains(document.activeElement);
      saidYes = yes;
      paint(() => mount(null, false));
      if (had) getLog().focus({ preventScroll: true });   // the focus was in the card: the reader stays in the log
      send(yes ? 'ixian:agentchat:on' : 'ixian:agentchat:off');
    };
    const title = agentSay(agentEl('h2', 'c-agent-ask__title'), strings.agentAskTitle || '{name} says it is an agent', name);
    title.id = 'agent-ask-title';
    const card = agentEl('div', 'c-agent-ask', agentEl('div', 'c-agent-ask__card', title,
      agentSay(agentEl('p', 'c-agent-ask__body'), strings.agentAskBody || 'An agent chat has its own look and can have threads for separate topics. You see when {name} is working and can stop it. {name} gets no extra permissions.', name),
      agentEl('div', 'c-agent-ask__acts',
        createButton({ label: strings.agentAskNo || 'Keep as normal chat', type: 'text', size: 44, onClick: () => answer(false) }),
        createButton({ label: strings.agentShow || 'Show as agent chat', type: 'tonal', size: 44, onClick: () => answer(true) }))));
    card.setAttribute('role', 'group');
    card.setAttribute('aria-labelledby', title.id);
    return card;
  }
  function line() {
    const strings = getStrings() || {};
    const now = strings.agentNow || 'Agent chat is on.', gap = /[\u3002\uFF0E]$/.test(now) ? '' : ' ';   // a full-width stop brings its own space
    const b = agentEl('button', 'c-agent-asked__pill', agentEl('span', '', now + gap, agentEl('span', 'c-agent-asked__go', strings.agentNowLink || 'Change in chat info')));
    b.type = 'button';
    b.addEventListener('click', () => send('ixian:details'));
    return agentEl('div', 'c-agent-asked', b);
  }

  return {
    get on() { return on; },
    setAgentChat(state, off, fmt, fld) {
      const was = on, wasOffline = offline, wasFormat = format;
      on = state === '1';
      format = on && fmt === '1';
      offline = on && off === '1';
      const ask = state === 'ask';
      if (on !== was || ask !== asking || (node && !on && !ask)) paint(() => {
        root.toggleAttribute('data-agent-chat', on);
        const log = getLog();   // the space that the log keeps free for its scroll bar, the same on both edges: agent.css takes it off the space beside an answer
        root.style.setProperty('--log-gutter', (log.offsetWidth - log.clientWidth) / 2 + 'px');
        if (on !== was) rowsOf().forEach(mark);
        if (ask) { if (!asking) mount(question(), true); }
        else if (on && saidYes) {
          const last = rowsOf().pop();
          after = last ? last.dataset.msgid : '';
          mount(line(), false);
        } else if (asking || !on) mount(null, false);
      });
      saidYes = false;
      setAgentField(getComposer(), on && fld === '1', getStrings() || {});
      const look = on !== was || format !== wasFormat;
      if (look || offline !== wasOffline) onChange(look);
    },
    textOf(rec) {
      return format && rec.direction !== 'sent' ? (text, o) => renderAgentText(text, { ...o, onCopyFail: copyFailed }) : null;
    },
    /* The reader who is at the end stays there; every other reader keeps the place, also one who is only a little way up. A text
       with no letter can be a lone emoji, which has another form. */
    grow(row, text) {
      const md = format && row.dataset.agentText !== undefined && /[^\P{L}\u2139]/u.test(text) && row.querySelector(':scope > .c-bubble > .c-bubble__text > .c-agent-md');
      if (!md) return false;
      const end = atEnd(), at = document.activeElement, inRow = row.contains(at);
      if (!growAgentText(md, text)) return false;
      if (inRow && !at.isConnected) row.focus({ preventScroll: true });   // the focused link went with its old paragraph
      if (end) pin();
      return true;
    },
    subText(text, seen, online) {
      if (!offline || online) return text;
      const strings = getStrings() || {};
      return seen ? (strings.agentOfflineSeen || 'Offline, {seen}').split('{seen}').join(seen) : (strings.agentOffline || 'Offline');
    },
    row(el) { if (on) mark(el); return el; },
    keep() {
      const log = getLog();
      if (!node || node.parentNode === log) return;
      const at = asking ? null : rowsOf().find((r) => !after || r.dataset.msgid === after);
      if (at) { if (after) at.after(node); else at.before(node); }
      else if (asking || !after) log.append(node);
      else { mount(null, false); return; }   // its message is gone, so the line goes
      if (node.dataset.placed !== undefined) delete node.dataset.enter;   // it comes in once, not at every render
      node.dataset.placed = '';
      if (focused && document.hasFocus() && document.activeElement === document.body) focused.focus({ preventScroll: true });
    },
    beforeSelect,
    rename() {
      if (!asking) return;
      const name = askName();
      for (const b of node.querySelectorAll('bdi')) if (b.textContent !== name) b.textContent = name;
    },
  };
}
