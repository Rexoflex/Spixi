/** The small bar with Bold, Italic, Strike and Code of the message field, and the button "Aa" that opens it. A button
 * puts the marks around the selection, or takes them away when they are there. On a desktop also Ctrl+B, Ctrl+I and
 * Ctrl+Shift+X (Cmd on a Mac).
 * It opens with a selection and closes without one; opened with the button it stays until the button or Esc. On a
 * phone it stands UNDER the field, because the menu of the system floats above a selection. A press on it never
 * takes the focus from the field, so the keyboard stays.
 * mountFormatBar(composerEl, { field, input, strings }); applyFormat(input, 'bold' | 'italic' | 'strike' | 'code'). */
import { icon } from './icons.js';
import { formatSpans } from './msg-format.js';

const FMT_MARK = { bold: '*', italic: '_', strike: '~', code: '`' };
const FMT_KINDS = ['bold', 'italic', 'strike', 'code'];
const FMT_TAG = { bold: 'b', italic: 'i', strike: 's', code: 'code' };
const TAP_GUARD_MS = 350;
let fmtSeq = 0;

function fmtIsMacLike() {
  try { return /Mac|iPhone|iPad/.test(navigator.platform || '') || /Macintosh/.test(navigator.userAgent || ''); } catch (_) { return false; }
}

/* Replaces [s, e) and sets the selection. execCommand keeps the undo of the field; where it does nothing, the text
 * is set directly. */
function fmtReplaceRange(input, s, e, text, selS, selE) {
  const expected = input.value.slice(0, s) + text + input.value.slice(e);
  try { input.focus({ preventScroll: true }); } catch (_) { input.focus(); }
  input.setSelectionRange(s, e);
  let ok = false;
  try { ok = typeof document.execCommand === 'function' && document.execCommand('insertText', false, text); } catch (_) { ok = false; }
  if (!ok || input.value !== expected) {
    input.value = expected;
    input.dispatchEvent(new Event('input', { bubbles: true }));   // the field grows and the button follows; C# is not told that the user types
  }
  try { input.setSelectionRange(selS, selE); } catch (_) {}
}

/* a mark must touch the text: no blanks at the ends */
function fmtRange(input) {
  const v = input.value;
  let s = input.selectionStart == null ? v.length : input.selectionStart;
  let e = input.selectionEnd == null ? s : input.selectionEnd;
  while (s < e && /\s/.test(v[s])) s++;
  while (e > s && /\s/.test(v[e - 1])) e--;
  return { v, s, e };
}

/* Are there marks around the selection? 'out' = just outside it, 'in' = at its own ends. Only marks that
 * msg-format.js takes as one pair, never a star that is a plain character. */
function fmtWrapped(spans, s, e, kind) {
  const isNode = (a, b) => spans.some((sp) => sp[0] === FMT_TAG[kind] && sp[1] === a && sp[2] === b);
  return s === e ? '' : s > 0 && isNode(s - 1, e + 1) ? 'out' : isNode(s, e) ? 'in' : '';
}

/** Puts the marks on, or takes them off. */
export function applyFormat(input, kind) {
  const M = FMT_MARK[kind];
  if (!M || !input) return false;
  const { v, s, e } = fmtRange(input);
  if (s === e) {                                               // nothing selected: two marks with the cursor between them
    fmtReplaceRange(input, s, s, M + M, s + 1, s + 1);
    return true;
  }
  const sel = v.slice(s, e);
  const wrapped = fmtWrapped(formatSpans(v), s, e, kind);
  if (wrapped === 'out') {                         // they stand outside: take them off
    fmtReplaceRange(input, s - 1, e + 1, sel, s - 1, e - 1);
    return true;
  }
  if (wrapped === 'in') {                                       // they stand inside: take them off
    fmtReplaceRange(input, s, e, sel.slice(1, -1), s, e - 2);
    return true;
  }
  if (kind === 'code' && (sel.includes('\n') || sel.includes('`'))) {   // several lines or a backtick: a block
    if (sel.includes('```')) return false;                     // a fence inside cannot be put into a block
    const lead = s === 0 || v[s - 1] === '\n' ? '' : '\n';
    const tail = e === v.length || v[e] === '\n' ? '' : '\n';
    const text = lead + '```\n' + sel + '\n```' + tail;
    const at = s + lead.length + 4;
    fmtReplaceRange(input, s, e, text, at, at + sel.length);
    return true;
  }
  if (sel.includes('\n')) {                                    // a mark ends with its line: each line gets its own
    const text = sel.split('\n').map((line) => {
      const m = /^(\s*)(.*?)(\s*)$/.exec(line);
      return m && m[2] ? m[1] + M + m[2] + M + m[3] : line;
    }).join('\n');
    fmtReplaceRange(input, s, e, text, s, s + text.length);
    return true;
  }
  fmtReplaceRange(input, s, e, M + sel + M, s + 1, e + 1);
  return true;
}

function fmtShortcutKind(e, mac) {
  const mod = mac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
  if (!mod || e.altKey) return null;
  const k = String(e.key || '').toLowerCase();
  if (!e.shiftKey && k === 'b') return 'bold';
  if (!e.shiftKey && k === 'i') return 'italic';
  if (e.shiftKey && k === 'x') return 'strike';
  return null;
}

export function mountFormatBar(el, { field, input, strings = {} } = {}) {
  if (!el || !field || !input) return null;
  const id = 'c-fmtbar-' + (++fmtSeq);
  /* While the keyboard builds a word (IME), nothing is changed: the end of that word would undo or double it. */
  let composing = false;
  let bySelection = false, muted = false, held = false, editing = false, shownAt = -TAP_GUARD_MS;   // see sync()
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; sync(); });
  input.addEventListener('blur', () => { composing = false; });
  const mac = fmtIsMacLike();
  const desktop = () => typeof document !== 'undefined' && document.documentElement.hasAttribute('data-desktop');
  const labels = {
    bold: strings.formatBold || 'Bold',
    italic: strings.formatItalic || 'Italic',
    strike: strings.formatStrike || 'Strikethrough',
    code: strings.formatCode || 'Code',
  };
  const keys = { bold: 'B', italic: 'I', strike: 'Shift+X' };

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'c-fmtbar-toggle';
  toggle.setAttribute('aria-label', strings.formatText || 'Text formatting');
  toggle.setAttribute('aria-pressed', 'false');
  toggle.setAttribute('aria-controls', id);
  const aa = document.createElement('span');
  aa.className = 'c-fmtbar-toggle__glyph';
  aa.setAttribute('aria-hidden', 'true');
  aa.textContent = 'Aa';
  toggle.append(aa);
  field.append(toggle);

  const bar = document.createElement('div');
  bar.className = 'c-fmtbar';
  bar.id = id;
  bar.hidden = true;
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', strings.formatText || 'Text formatting');
  for (const kind of FMT_KINDS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-fmtbar__btn';
    b.dataset.fmt = kind;
    b.setAttribute('aria-label', labels[kind]);
    if (kind === 'code') b.append(icon('code', { size: 20 }));
    else {
      const g = document.createElement('span');
      g.className = 'c-fmtbar__glyph';
      g.setAttribute('aria-hidden', 'true');
      g.textContent = kind === 'bold' ? 'B' : kind === 'italic' ? 'I' : 'S';
      b.append(g);
    }
    if (keys[kind] && desktop()) {
      const combo = (mac ? '⌘' : 'Ctrl+') + keys[kind];
      b.title = labels[kind] + ' (' + combo + ')';
      b.setAttribute('aria-keyshortcuts', (mac ? 'Meta+' : 'Control+') + keys[kind]);
    }
    b.addEventListener('mousedown', (e) => e.preventDefault());   // the field keeps the focus and the selection
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      if (composing || performance.now() - shownAt < TAP_GUARD_MS) return;   // not while a word is built
      apply(kind);
    });
    bar.append(b);
  }
  // the order for the Tab key: the field, the bar, the send button
  el.insertBefore(bar, field.nextSibling);

  const isOpen = () => !bar.hidden;
  const open = () => {
    bar.hidden = false;
    toggle.setAttribute('aria-pressed', 'true');
    el.setAttribute('data-fmt-open', '');
  };
  const close = ({ refocus = false } = {}) => {
    if (!isOpen()) return;
    bar.hidden = true;
    bySelection = false;
    toggle.setAttribute('aria-pressed', 'false');
    el.removeAttribute('data-fmt-open');
    if (refocus) { try { input.focus({ preventScroll: true }); } catch (_) { input.focus(); } }
  };
  const flip = () => { if (isOpen()) { muted = selected(); close(); } else { open(); paint(); } };

  /* When it shows: bySelection = a selection opened it, so it closes without one; muted = the user closed it, and it
   * stays closed for this selection; held = a finger that began in the field is still down, and the text must not
   * move under it; shownAt = the third tap of three must not hit a bar that has just come. */
  const selected = () => input.selectionStart !== input.selectionEnd;
  const paint = () => {
    const { v, s, e } = fmtRange(input);
    const spans = isOpen() && s !== e ? formatSpans(v) : [];
    for (const b of bar.children) b.setAttribute('aria-pressed', String(!!fmtWrapped(spans, s, e, b.dataset.fmt)));
  };
  function sync() {
    if (!el.isConnected) { hear(false); return; }
    if (editing) return;
    if (!selected()) muted = false;
    if (composing || held) return;
    if (document.activeElement !== input) { hear(false); return; }
    if (!selected()) { if (bySelection) close(); }
    else if (!isOpen() && !muted) { open(); bySelection = true; shownAt = performance.now(); }
    if (isOpen()) paint();
  }
  /* An edit empties the selection for a moment: the bar must not close and open. */
  function apply(kind) {
    editing = true;
    try { return applyFormat(input, kind); } finally { editing = false; sync(); }
  }
  /* The browsers differ: `selectionchange` comes to the document or to the field; `select` and `keyup` help out.
   * Heard only while the field has the focus. */
  const onDoc = (e) => { if (e.type !== 'selectionchange') held = false; sync(); };
  function hear(on) {
    for (const type of ['selectionchange', 'pointerup', 'pointercancel']) {
      document[on ? 'addEventListener' : 'removeEventListener'](type, onDoc, true);
    }
  }
  input.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && (e.button || (mac && e.ctrlKey))) return;   // on a Mac the menu can swallow the release
    held = true;
    hear(true);
  });
  input.addEventListener('focus', () => { hear(true); sync(); });
  input.addEventListener('blur', () => { if (!held) hear(false); });
  for (const type of ['select', 'keyup', 'input']) input.addEventListener(type, sync);

  toggle.addEventListener('mousedown', (e) => e.preventDefault());
  toggle.addEventListener('click', flip);

  // Esc closes the bar, before it ends a reply or an edit
  const onEsc = (e) => {
    if (e.key !== 'Escape' || !isOpen() || e.isComposing) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    muted = selected();
    close({ refocus: true });
  };
  input.addEventListener('keydown', onEsc, true);
  bar.addEventListener('keydown', onEsc);
  toggle.addEventListener('keydown', onEsc);

  // the keys of a desktop, in the field only
  input.addEventListener('keydown', (e) => {
    if (!desktop() || composing || e.isComposing || e.keyCode === 229) return;
    const kind = fmtShortcutKind(e, mac);
    if (!kind) return;
    e.preventDefault();
    apply(kind);
  });

  /* The bar goes when the focus MOVES to another control. When it goes nowhere (a tap on the chat, another window),
   * a bar that the button opened stays; one from a selection goes and comes back with the focus. */
  el.addEventListener('focusout', (e) => {
    const to = e.relatedTarget;
    if (to ? !el.contains(to) : bySelection) close();
  });

  return { open, close, toggle: flip, apply, bar, button: toggle };
}
