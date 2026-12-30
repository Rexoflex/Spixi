/**
 * live-region.js — one hidden, polite live region that says a line and forgets it. For a surface that draws itself again
 * as a whole (the message log): the surface is `aria-live="off"`, and only what is new goes through here.
 * Each line is a node of its own, so the same words two times are said two times; lines that come together are all said.
 * The nodes leave after SAID_MS: a reader that walks the page does not meet them.
 *
 * _say(who, text)                  a line, "who: text"
 * _sayGrowing(key, who, textOf)    an answer that is written while it is read: it is said when it was quiet for QUIET_MS. `textOf()` gives
 *                                  the text of the moment, null when the row is gone (then nothing is said)
 * _grew(key)                       the row has another text: what was added is said alone, a text that took the place of the old one as a
 *                                  whole. A change that comes later than GROW_MS after the last one is an edit and says nothing
 * _clear()                         another chat: nothing of the old one is said or stays
 */
import { stripFormat } from './msg-format.js';

const SAID_MS = 5000;
const QUIET_MS = 1200;
const GROW_MS = 60 * 1000;

export function createLiveRegion() {
  const el = document.createElement('div');
  el.className = 'c-live-region';
  el.setAttribute('aria-live', 'polite');
  const open = new Map();                        // the answers that may still grow: key → { who, textOf, said, at, timer, lost }
  const line = (who, text) => {
    const words = stripFormat(String(text)).trim();
    if (!words) return;
    const n = document.createElement('div');
    n.textContent = who ? who + ': ' + words : words;
    el.append(n);
    setTimeout(() => n.remove(), SAID_MS);
  };
  const plain = (t) => t.replace(/^(?:#{1,6} |```.*)/gm, '').replace(/\*\*|``+/g, '');   // the marks of an agent's text (agent-format.js)
  const sayNow = (key) => {
    const a = open.get(key);
    if (!a) return;
    a.timer = 0;
    const text = a.textOf();
    if (text == null) {                          // the row is gone, or the log is drawn again at this moment: one more look
      if (a.lost) open.delete(key); else { a.lost = true; a.timer = setTimeout(sayNow, QUIET_MS, key); }
      return;
    }
    a.lost = false;
    if (a.said && text.startsWith(a.said)) line('', plain(text.slice(a.said.length)));
    else line(a.who, plain(text));
    a.said = text;
  };
  const wait = (key) => { const a = open.get(key); clearTimeout(a.timer); a.at = Date.now(); a.timer = setTimeout(sayNow, QUIET_MS, key); };
  el._say = line;
  el._sayGrowing = (key, who, textOf) => {
    for (const [k, a] of open) if (!a.timer && Date.now() - a.at > GROW_MS) open.delete(k);   // one that still waits (the page was stopped) is said first
    open.set(key, { who, textOf, said: '', at: 0, timer: 0 });
    wait(key);
  };
  /* an answer that still waits grows on, however long the page was stopped */
  el._grew = (key) => { const a = open.get(key); if (a && (a.timer || Date.now() - a.at <= GROW_MS) && a.textOf() !== a.said) wait(key); };
  el._clear = () => { for (const a of open.values()) clearTimeout(a.timer); open.clear(); el.replaceChildren(); };
  return el;
}
