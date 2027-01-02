/** Says a line to a screen reader and forgets it, for a part that is drawn anew as a whole, such as the log of a
 * chat: that part is not read out, only what is new goes through here. Each line is a node of its own, so the same
 * words are said twice.
 * _say(who, text); _sayGrowing(key, who, textOf) for an answer that is still being written: said when it was quiet
 * for QUIET_MS; _grew(key): only what was added is said, and a change later than GROW_MS is an edit and says
 * nothing; _clear() for another chat. */
import { stripFormat } from './msg-format.js';

const SAID_MS = 5000;
const QUIET_MS = 1200;
const GROW_MS = 60 * 1000;

export function createLiveRegion() {
  const el = document.createElement('div');
  el.className = 'c-live-region';
  el.setAttribute('aria-live', 'polite');
  const open = new Map();                        // the answers that can still grow: key → { who, textOf, said, at, timer, lost }
  const line = (who, text) => {
    const words = stripFormat(String(text)).trim();
    if (!words) return;
    const n = document.createElement('div');
    n.textContent = who ? who + ': ' + words : words;
    el.append(n);
    setTimeout(() => n.remove(), SAID_MS);
  };
  const plain = (t) => t.replace(/^(?:#{1,6} |```.*)/gm, '').replace(/\*\*|``+/g, '');   // without the marks of agent-format.js
  const sayNow = (key) => {
    const a = open.get(key);
    if (!a) return;
    a.timer = 0;
    const text = a.textOf();
    if (text == null) {                          // the row is gone, or is just drawn anew: one more look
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
    for (const [k, a] of open) if (!a.timer && Date.now() - a.at > GROW_MS) open.delete(k);   // one that still waits is said first
    open.set(key, { who, textOf, said: '', at: 0, timer: 0 });
    wait(key);
  };
  /* one that still waits goes on, however long the page stood still */
  el._grew = (key) => { const a = open.get(key); if (a && (a.timer || Date.now() - a.at <= GROW_MS) && a.textOf() !== a.said) wait(key); };
  el._clear = () => { for (const a of open.values()) clearTimeout(a.timer); open.clear(); el.replaceChildren(); };
  return el;
}
