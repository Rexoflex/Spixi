/**
 * c-soft-sheet — the look of the address sheet and of the payment sheets: a soft field of colour at the top that fades out, a
 * round close button, one scroll region, and the buttons at the bottom, which stay in view. It is a createSheet: focus, Esc,
 * Back, the scrim, the insets of the phone and the dialog of a computer are those of every sheet. The look hangs on the class
 * `c-sheet--soft`; a sheet without it has none of these rules.
 *
 * openSoftSheet({ label, content, actions, look, host, strings, onDismiss }) → the open sheet
 *   label   — the name of the dialog for a screen reader; the visible headline is part of `content`
 *   content — the node of the scroll region
 *   actions — the buttons at the bottom (none: no bar)
 *   look    — 'tall' (nearly the whole height of a phone, a high field) · 'field' (as high as its content, a low field) ·
 *             'plain' (no field)
 */
import { getStrings } from './strings-runtime.js';
import { createSheet, openSheet, closeSheet } from './sheet.js';
import { icon } from './icons.js';

export function openSoftSheet({ label = '', content, actions = [], look = 'field', host, strings = getStrings(), onDismiss } = {}) {
  const scroll = sheetPart('div', 'c-soft-sheet__scroll u-scroll');
  scroll.tabIndex = 0;                       // the arrow keys scroll it
  scroll.setAttribute('role', 'group');
  scroll.setAttribute('aria-label', label);
  scroll.append(content);
  const parts = document.createDocumentFragment();
  parts.append(scroll);
  if (actions.length) {
    const bar = sheetPart('div', 'c-soft-sheet__actions');
    bar.append(...actions);
    parts.append(bar);
  }

  const sheet = createSheet({ content: parts, host, strings, onDismiss });
  sheet.classList.add('c-sheet--soft');
  sheet.dataset.look = look;
  sheet.setAttribute('aria-label', label);

  /* The close button is first in the document, so it is the first stop of the Tab key, where the eye finds it too. */
  const close = sheetPart('button', 'c-soft-sheet__close');
  close.type = 'button';
  close.setAttribute('aria-label', strings.close || 'Close');
  close.append(icon('x', { size: 20 }));
  close.addEventListener('click', () => closeSheet(sheet));
  sheet.prepend(close);
  if (look !== 'plain') {
    const field = sheetPart('div', 'c-soft-sheet__field');
    field.setAttribute('aria-hidden', 'true');
    sheet.prepend(field);
  }
  openSheet(sheet);
  return sheet;
}

/** One element with its class and its text. */
export function sheetPart(tag, cls, text = '') {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
}

/** The nodes of a text that is cut in the middle ("abc…xyz"): a narrow place breaks the line at the dots, not inside an end. */
export function cutAtDots(text) {
  const at = text.indexOf('…') + 1;
  return at ? [text.slice(0, at), document.createElement('wbr'), text.slice(at)] : [text];
}

/** The line that a screen reader hears when something was copied: a changed label of the focused button is not announced. */
export function createSheetStatus() {
  const live = sheetPart('p', 'c-soft-sheet__status');
  live.setAttribute('role', 'status');
  return live;
}
