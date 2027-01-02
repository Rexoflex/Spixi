/* The keypad and the large amount of Send and Receive. No text field, so no keyboard opens and there is no cursor to
 * lose. What is held is the plain amount with a '.'; the key for the decimal sign and the display both take the sign
 * of the language. On a computer the keys of the keyboard do the same while the owner says that the pad is live
 * (_keysOn), and a paste replaces the amount, or changes nothing when it is not clearly one. Never for a field, a
 * sheet or a dialog. Enter is the main action, unless a control has the focus.
 * The pad: _value() · _set(raw) · _press(key) · _keysOn(isLive, { primary }) · _keysOff(). */
import { getStrings } from './strings-runtime.js';
import { localeSeps, groupAmountDisplay, sanitizeAmount, ungroupAmountInput } from './money.js';

const PAD_INT_MAX = 15;                                        // more than all IXI that exist
const PAD_LONG_PRESS_MS = 550;
const PAD_PASTE_MAX = 64;                                      // a longer text is no amount

/** One key on the amount of now: '0' to '9', 'dec', 'back' or 'clear'. */
export function padApply(raw, key, { decimals = 8 } = {}) {
  const s = String(raw == null ? '' : raw);
  if (key === 'clear') return '';
  if (key === 'back') {
    const t = s.slice(0, -1);
    return t === '0' ? '' : t;                             // back to nothing, not to a bare 0
  }
  if (key === 'dec') {
    if (decimals <= 0 || s.includes('.')) return s;        // only one decimal sign
    return (s === '' ? '0' : s) + '.';
  }
  if (!/^[0-9]$/.test(key)) return s;
  const dot = s.indexOf('.');
  if (dot === -1) {
    if (s === '0') return key;                             // no zero in front: 0 and 5 make 5
    if (s.length >= PAD_INT_MAX) return s;
    return s + key;
  }
  if (s.length - dot - 1 >= decimals) return s;            // no more decimals than there are
  return s + key;
}

/** A pasted text as an amount, or null when it is not clearly one. All or nothing: taking out what does not fit would
 * be right for a field, but here it would make another amount in silence ("-5" → 5, "12 34" → 1234). Only digits,
 * one decimal sign and groups of three; then the limits of the pad. */
export function padPaste(text, { decimals = 8, locale } = {}) {
  const t = String(text == null ? '' : text).trim();
  if (!t || t.length > PAD_PASTE_MAX) return null;
  // a letter, a sign, a line break or two numbers: no
  if (/[^0-9.,]/.test(t) && !/^\d{1,3}(?:[' \u00a0\u2007\u2009\u202f]\d{3})+(?:[.,]\d*)?$/.test(t)) return null;
  /* Where blanks are the separators (French, Russian), '.' and ',' can only be the decimal sign, and only one of
   * them. */
  const g = localeSeps(locale).group;
  const wsGroup = g !== '.' && g !== ',';
  /* A group that starts with 0 is no group: "0,500" in English is refused, never read as 500. */
  const lz = t.match(/^0\d*([.,' \u00a0\u2007\u2009\u202f])\d{3}(?!\d)/);
  /* But when it is the decimal sign of the language and the only one, it is a plain decimal: "0.500" in English. */
  const ownDecimal = lz && !wsGroup && lz[1] === localeSeps(locale).decimal && new RegExp('^0\\d*\\' + lz[1] + '\\d+$').test(t);
  if (lz && !(wsGroup && /[.,]/.test(lz[1])) && !ownDecimal) return null;
  let u;
  if (wsGroup) {
    u = t.replace(/[' \u00a0\u2007\u2009\u202f]/g, '');      // a second sign is refused further down
  } else {
    u = ungroupAmountInput(t, locale);
  }
  const m = u.match(/^\d*(?:[.,](\d*))?$/);
  if (!m || !/\d/.test(u)) return null;                      // still not clear
  if (m[1] != null && m[1].length > Math.max(0, decimals)) return null;   // tested BEFORE anything is cut
  const s = sanitizeAmount(u);
  const dot = s.indexOf('.');
  let int = dot === -1 ? s : s.slice(0, dot);
  const frac = dot === -1 ? null : s.slice(dot + 1);
  if (frac !== null && frac.length > Math.max(0, decimals)) return null;   // nothing that the pad itself would refuse
  int = int.replace(/^0+(?=\d)/, '');
  if (frac !== null && int === '') int = '0';
  if (int.length > PAD_INT_MAX) return null;
  return frac === null || decimals <= 0 ? int : int + '.' + frac;
}

/** The large amount. An <output>, so a screen reader hears a change, and no field, so no keyboard opens. */
export function createAmountDisplay({ className = '', strings = getStrings(), unit = 'IXI' } = {}) {
  const out = document.createElement('output');
  out.className = 'c-amount' + (className ? ' ' + className : '');
  out.setAttribute('aria-live', 'polite');
  out.setAttribute('aria-atomic', 'true');
  out.tabIndex = -1;                                       // the focus of this step, without a keyboard
  const row = document.createElement('span');
  row.className = 'c-amount__row';
  const u = document.createElement('span');
  u.className = 'c-amount__unit';
  u.textContent = unit;
  out.append(row, u);
  setAmountDisplay(out, '');
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => fitAmount(out)).observe(out);   // the first layout, or a turn of the phone
  return out;
}

/* The size goes by the room and not by the number of digits: the largest of three steps (wallet-send.css) that shows
 * them all. Without a layout the observer calls again. */
function fitAmount(display) {
  const row = display.querySelector('.c-amount__row'), room = display.clientWidth;
  row.style.fontSize = '';
  for (const size of ['l', 'm', 's']) {
    display.dataset.size = size;
    if (row.offsetWidth <= room) return;
  }
  if (room) row.style.fontSize = Math.floor(parseFloat(getComputedStyle(row).fontSize) * (room / row.offsetWidth) * 0.98) + 'px';
}

/** Shows an amount; `error` colours it (more than the balance) and shakes it one time. */
export function setAmountDisplay(display, raw, { error = false } = {}) {
  if (!display) return display;
  const row = display.querySelector('.c-amount__row');
  if (!row) return display;
  const s = String(raw == null ? '' : raw);
  row.textContent = '';
  const caret = document.createElement('span');
  caret.className = 'c-amount__caret';
  caret.setAttribute('aria-hidden', 'true');
  if (!s) {
    const zero = document.createElement('span');
    zero.className = 'c-amount__zero';
    zero.textContent = groupAmountDisplay('0.00');         // with the decimal sign of the language
    row.append(caret, zero);
    display.dataset.empty = '';
  } else {
    const num = document.createElement('span');
    num.className = 'c-amount__num';
    num.textContent = groupAmountDisplay(s);
    row.append(num, caret);
    delete display.dataset.empty;
  }
  fitAmount(display);
  const was = display.dataset.error !== undefined;
  if (error) {
    display.dataset.error = '';
    if (!was) {                                            // one time, when the error begins
      display.removeAttribute('data-shake');
      void display.offsetWidth;
      display.dataset.shake = '';
    }
  } else {
    delete display.dataset.error;
    delete display.dataset.shake;
  }
  return display;
}

/* tabler "backspace" (stroke 1.8, currentColor) — the icon set has no backspace glyph */
function padBackspaceGlyph() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '28');
  svg.setAttribute('height', '28');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', 'M20 6a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5-6 5-6zM12 10l4 4m0-4l-4 4');
  svg.append(p);
  return svg;
}

/** The keys: 1 to 9, the decimal sign, 0 and delete. */
export function createAmountPad({ display = null, strings = getStrings(), decimals = 8, onChange } = {}) {
  const pad = document.createElement('div');
  pad.className = 'c-amount-pad';
  pad.setAttribute('role', 'group');
  pad.setAttribute('aria-label', strings.padLabel || 'Number pad');
  let raw = '';
  let error = false;
  const set = (next, { silent = false } = {}) => {
    raw = next;
    if (display) setAmountDisplay(display, raw, { error });
    if (!silent && onChange) onChange(raw);
  };
  const press = (key) => {
    const next = padApply(raw, key, { decimals });
    if (next !== raw) set(next);
  };

  const mark = localeSeps().decimal;
  const groupMark = localeSeps().group;   // only the real separator of the language does nothing
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'dec', '0', 'back'];
  for (const k of keys) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-amount-pad__key';
    b.dataset.key = k;
    if (k === 'dec') {
      b.textContent = mark;                                // the same source as the display
      b.setAttribute('aria-label', strings.padDecimal || 'Decimal mark');
      if (decimals <= 0) b.disabled = true;
    } else if (k === 'back') {
      b.append(padBackspaceGlyph());
      b.setAttribute('aria-label', strings.padDelete || 'Delete digit');
    } else {
      b.textContent = k;
    }
    b.addEventListener('contextmenu', (e) => e.preventDefault());   // no menu of Android at a long press
    // A press does not take the focus: else the next Enter would press the key again. The click still comes.
    b.addEventListener('mousedown', (e) => e.preventDefault());
    if (k === 'back') {
      let timer = 0;
      let cleared = false;
      const stop = () => { if (timer) { clearTimeout(timer); timer = 0; } };
      b.addEventListener('pointerdown', () => {
        cleared = false;
        stop();
        timer = setTimeout(() => { timer = 0; cleared = true; press('clear'); }, PAD_LONG_PRESS_MS);
      });
      b.addEventListener('pointerup', stop);
      b.addEventListener('pointercancel', stop);
      b.addEventListener('pointerleave', stop);
      b.addEventListener('click', () => {
        if (cleared) { cleared = false; return; }          // the long press has cleared it already
        press('back');
      });
    } else {
      b.addEventListener('click', () => press(k));
    }
    pad.append(b);
  }

  /* The keys of a keyboard, while the step is on screen. */
  let keyFn = null;
  let pasteFn = null;
  let sweep = 0;
  const off = () => {
    if (keyFn) document.removeEventListener('keydown', keyFn);
    if (pasteFn) document.removeEventListener('paste', pasteFn);
    keyFn = null;
    pasteFn = null;
    if (sweep) { clearInterval(sweep); sweep = 0; }
  };
  pad._keysOn = (isLive = () => true, { primary = null } = {}) => {
    off();
    keyFn = (e) => {
      if (!pad.isConnected) { off(); return; }
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (!isLive()) return;
      const t = e.target;
      if (t && typeof t.closest === 'function'
        && t.closest('input, textarea, select, [contenteditable], [role="dialog"], [role="alertdialog"], .c-sheet, .c-modal')) return;
      if (e.key === 'Enter') {
        // A control keeps its own Enter; from anywhere else it is the main action, when that is on.
        if (e.repeat || !t || typeof t.closest !== 'function'
          || t.closest('button, a[href], [role="button"], [role="link"], summary')) return;
        const p = typeof primary === 'function' ? primary() : null;
        if (!p || p.disabled || p.hidden || p.getAttribute('aria-disabled') === 'true') return;
        e.preventDefault();
        p.click();
        return;
      }
      let key = null;
      if (/^[0-9]$/.test(e.key)) key = e.key;
      else if (e.key === 'Decimal' || e.code === 'NumpadDecimal' || e.key === mark) key = 'dec';
      else if (e.key === groupMark) return;      // the separator of the language does nothing
      /* Any other '.' or ',' means the decimal sign: to drop it would make 25 out of "2.5". */
      else if (e.key === '.' || e.key === ',') key = 'dec';
      else if (e.key === 'Backspace') key = 'back';
      else if (e.key === 'Delete') key = 'clear';
      if (!key) return;
      e.preventDefault();
      press(key);
    };
    document.addEventListener('keydown', keyFn);
    /* A paste replaces the amount, like a key would change it. A field, a sheet or a dialog keeps its own. */
    pasteFn = (e) => {
      if (!pad.isConnected) { off(); return; }
      if (e.defaultPrevented || !isLive()) return;            // another listener has taken it
      const t = e.target;
      if (t && typeof t.closest === 'function'
        && t.closest('input, textarea, select, [contenteditable], [role="dialog"], [role="alertdialog"], .c-sheet, .c-modal')) return;
      let text = '';
      try { text = e.clipboardData ? e.clipboardData.getData('text/plain') : ''; } catch (err) { return; }
      const next = padPaste(text, { decimals });
      if (next === null) return;                           // no amount: nothing changes
      e.preventDefault();
      if (next !== raw) set(next);
    };
    document.addEventListener('paste', pasteFn);
    sweep = setInterval(() => { if (!pad.isConnected) off(); }, 2000);   // a pad that is gone must not listen on
  };
  pad._keysOff = off;
  pad._value = () => raw;
  pad._press = press;
  /** Sets the amount by code, for Max or a scanned code, within the limits of the pad. */
  pad._set = (v, opts) => {
    let s = sanitizeAmount(v == null ? '' : String(v));
    const dot = s.indexOf('.');
    let int = dot === -1 ? s : s.slice(0, dot);
    const frac = dot === -1 ? null : s.slice(dot + 1, dot + 1 + Math.max(0, decimals));
    int = int.replace(/^0+(?=\d)/, '');                    // '00.5' → '0.5', '007' → '7'
    if (frac !== null && int === '') int = '0';
    if (int.length > PAD_INT_MAX) s = '';                   // too long: nothing, and never a shorter amount
    else s = frac === null ? int : (decimals > 0 ? int + '.' + frac : int);
    set(s, opts);
  };
  pad._error = (on) => {
    on = !!on;
    if (on === error) return;
    error = on;
    if (display) setAmountDisplay(display, raw, { error });
  };
  return pad;
}
