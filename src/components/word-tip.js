/** A line that explains a new word at the place where it first shows, until the user closes it: 'wordrequest' under
 * the first request of a contact, 'wordphonebook' in the empty chats list. The home page decides where and when; C#
 * stores that it was closed (ixian:hint:done:<id>, S11HintRules.WordIds).
 * createWordTip({ id, strings, onClose(id, { hadFocus }) }) → el or null; wordTipCopy(id, strings);
 * wordTipsDone(json) → the ids that are done, from what C# sends (setHints), because parseHintsState drops them. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';

export const WORD_TIP_IDS = ['wordrequest', 'wordphonebook'];
let wtSeq = 0;

/** The texts, each written out, so that extract-strings finds them. */
export function wordTipCopy(id, strings = getStrings()) {
  switch (id) {
    case 'wordrequest': return strings.wordTipRequest || 'A contact request means someone wants to chat with you. You choose: accept or decline.';
    case 'wordphonebook': return strings.wordTipPhonebook || 'Spixi has no phone book. Add people with their Spixi address or QR code.';
    default: return '';
  }
}

export function createWordTip({ id, strings = getStrings(), onClose } = {}) {
  const text = wordTipCopy(id, strings);
  if (!text) return null;
  const el = document.createElement('div');
  el.className = 'c-word-tip';
  el.dataset.tip = id;
  el.setAttribute('role', 'note');

  const glyph = document.createElement('span');
  glyph.className = 'c-word-tip__glyph';
  glyph.setAttribute('aria-hidden', 'true');
  glyph.append(icon('info-circle', { size: 20 }));

  const p = document.createElement('p');
  p.className = 'c-word-tip__text';
  p.textContent = text;
  wtSeq += 1;
  p.id = 'c-word-tip-t' + wtSeq;

  const x = document.createElement('button');
  x.type = 'button';
  x.className = 'c-word-tip__close';
  x.setAttribute('aria-label', strings.close || 'Close');
  x.setAttribute('aria-describedby', p.id);   // a screen reader hears what "Close" closes
  x.append(icon('x', { size: 20 }));
  let closed = false;
  x.addEventListener('click', () => {
    if (closed) return;                          // one time
    closed = true;
    /* The page moves the focus when it was in here. */
    let hadFocus = false;
    try { hadFocus = el.contains(document.activeElement); } catch (e) {}
    try { if (onClose) onClose(id, { hadFocus }); } catch (e) { /* a throw of the page changes nothing */ }
  });

  el.append(glyph, p, x);
  return el;
}

/** The ids that are done, from the JSON of setHints. */
export function wordTipsDone(json) {
  const out = new Set();
  let o = json;
  try {
    if (typeof json === 'string') {
      if (json.length > 4096) return out;
      o = JSON.parse(json);
    }
  } catch (e) { return out; }
  if (!o || typeof o !== 'object' || Array.isArray(o) || !Array.isArray(o.done)) return out;
  for (const d of o.done) if (WORD_TIP_IDS.indexOf(d) >= 0) out.add(d);
  return out;
}
