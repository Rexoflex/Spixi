/** Amounts of IXI: reading, exact arithmetic, and how they are shown.
 * Three forms. What a user types or a code brings in → sanitizeAmount. What is sent → canonicalAmount: plain digits
 * with a '.', never a separator. What is shown → formatIxiAmount and groupAmountDisplay, in the language of the app.
 * All arithmetic is in whole units of 1e-8 with BigInt: a Number is not exact above 2^53, and a balance can be that
 * large. A shown amount is cut, never rounded up. */

/** Digits and one decimal sign, 8 decimals at most. With a '.' each ',' is a separator and goes ('1,000.5' →
 * '1000.5'); without one the ',' is the decimal sign ('12,5' → '12.5'). */
export function sanitizeAmount(raw) {
  let s = String(raw || '');
  s = s.includes('.') ? s.replace(/,/g, '') : s.replace(/,/g, '.');
  s = s.replace(/[^0-9.]/g, '');
  const i = s.indexOf('.');
  if (i !== -1) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '');
  const [int, dec] = s.split('.');
  return dec != null ? int + '.' + dec.slice(0, 8) : s;
}

/** An amount in whole units of 1e-8, with its sign. */
export function toUnits(v) {
  const s = typeof v === 'number' ? v.toFixed(8) : String(v || '0');
  const neg = s.startsWith('-');
  const [i = '0', d = ''] = (neg ? s.slice(1) : s).split('.');
  const u = BigInt(i || '0') * 100000000n + BigInt((d + '00000000').slice(0, 8));
  return neg ? -u : u;
}

/** Units back to the shortest plain decimal. */
export function fromUnits(u) {
  const neg = u < 0n;
  const a = neg ? -u : u;
  const i = (a / 100000000n).toString();
  const d = (a % 100000000n).toString().padStart(8, '0').replace(/0+$/, '');
  return (neg ? '-' : '') + i + (d ? '.' + d : '');
}

/** The units of a number that C# sends: digits and one '.', else null. 'abc', '1e3', '-1' and '1,234' are null: it
 * never throws and never guesses. */
export function strictUnits(v) {
  const t = String(v == null ? '' : v).trim();
  return /^\d+(\.\d+)?$/.test(t) ? toUnits(t) : null;
}

/** The form that is sent: '12.' → '12', '.5' → '0.5', '007' → '7'. */
export function canonicalAmount(amount) {
  let s = String(amount || '');
  if (s.endsWith('.')) s = s.slice(0, -1);
  if (s.startsWith('.')) s = '0' + s;
  s = s.replace(/^0+(?=\d)/, '');
  return s;
}

/* Separators, for the screen ONLY; what is sent never has one. They follow the language of the app (docLocale(), as
 * the dates do), and always together with its decimal sign: "3.000" is three thousand in one language and three in
 * another. BigInt, so that no digit is lost. */
import { docLocale } from './timestamp.js';

const nfCache = new Map();   // language → its number format
function localeNumberFormat(locale) {
  const loc = locale || docLocale();
  let nf = nfCache.get(loc);
  if (!nf) {
    try { nf = new Intl.NumberFormat(loc); } catch (e) { nf = new Intl.NumberFormat('en-US'); }
    nfCache.set(loc, nf);
  }
  return nf;
}

/** The separator and the decimal sign of a language. */
export function localeSeps(locale) {
  const parts = (() => {
    try { return localeNumberFormat(locale).formatToParts(1234567.8); } catch (e) { return []; }
  })();
  const seps = { group: ',', decimal: '.' };
  for (const p of parts) {
    if (p.type === 'group') seps.group = p.value;
    if (p.type === 'decimal') seps.decimal = p.value;
  }
  return seps;
}

/** An amount with separators, every digit kept: the whole part gets them, the '.' becomes the sign of the language,
 * the decimals stay as they are. A text that is no amount stays too, and so does a number that starts with 0,
 * because the user is still typing it. */
export function groupAmountDisplay(value, locale) {
  const s = String(value == null ? '' : value).trim();
  const m = s.match(/^([+-]?)([\d,]*)(\.(\d*))?$/);
  if (!m || (m[2] === '' && m[3] == null)) return s;
  const seps = localeSeps(locale);
  const digits = m[2].replace(/,/g, '');
  let grouped = digits;
  if (digits.length > 3 && digits[0] !== '0') {
    try { grouped = localeNumberFormat(locale).format(BigInt(digits)); } catch (e) { /* without separators */ }
  }
  return m[1] + grouped + (m[3] != null ? seps.decimal + (m[4] || '') : '');
}

/** Back from the screen to a plain amount, for a text that is COMPLETE: pasted, scanned or set by code. Groups of
 * exactly three digits are separators; any other use of the sign is the decimal one: in English '1,500' is 1500 and
 * '12,5' is 12.5.
 * Never for a text in the middle of typing: "1,234" and one more digit, "1,2345", would be read as 1.2345. That is
 * amountEditToCanonical. */
export function ungroupAmountInput(display, locale) {
  const seps = localeSeps(locale);
  // \s takes the narrow blanks of French too, ' is the separator of Switzerland
  let s = String(display == null ? '' : display).replace(/[\s']/g, '');
  const dotLocale = seps.decimal === '.';
  /* A text in the OTHER form ('1,234.56' in German) is read in that form, but only when it makes no sense in the
   * form of the language. A text that fits the own form never changes its meaning: '1,500' is 1.5 in German. */
  const localOk = dotLocale ? /^[+-]?(\d{1,3}(,\d{3})+|\d*)(\.\d*)?$/.test(s)
                            : /^[+-]?(\d{1,3}(\.\d{3})+|\d*)(,\d*)?$/.test(s);
  const foreignOk = dotLocale ? /^[+-]?\d{1,3}(\.\d{3})+(,\d*)?$/.test(s)
                              : /^[+-]?\d{1,3}(,\d{3})+(\.\d*)?$/.test(s);
  if (!localOk && foreignOk) {
    return dotLocale ? s.replace(/\./g, '').replace(/,/g, '.')
                     : s.replace(/,/g, '');
  }
  if (dotLocale) {
    if (/^[+-]?\d{1,3}(,\d{3})+(\.\d*)?$/.test(s)) s = s.replace(/,/g, '');
  } else {
    if (/^[+-]?\d{1,3}(\.\d{3})+(,\d*)?$/.test(s)) s = s.replace(/\./g, '');
    s = s.replace(/,/g, '.');
  }
  return s;
}

/** Back from the screen after ONE key. The separators in the field are ours, so they all go out, without guessing.
 * Only a '.' or ',' that the user has just typed means the decimal sign, in every language: `data` is that key, and
 * it stands before the cursor. A deletion has none. */
export function amountEditToCanonical(display, caret, data, locale) {
  const seps = localeSeps(locale);
  let s = String(display == null ? '' : display);
  const c = caret | 0;
  const MARK = '\u0000';   // a sign that none of the two steps below takes out
  if ((data === ',' || data === '.') && c > 0 && s[c - 1] === data) {
    s = s.slice(0, c - 1) + MARK + s.slice(c);
  }
  s = s.split(seps.group).join('').replace(/[\s']/g, '');
  if (seps.decimal !== '.') s = s.split(seps.decimal).join('.');
  s = s.split(MARK).join('.');
  return s;
}

/** The field as it was BEFORE an edit: its text and what was marked. amountInputToCanonical needs it to know whose
 * separators are in the field: after "mark all and paste" they are not ours. `beforeinput` tells it; the other
 * events are for a browser that does not send it.
 * Returns a reader that gives the picture one time: an event made by code must not take the one of another edit. */
export function attachAmountPreEdit(input) {
  const pre = { value: '', start: 0, end: 0, fresh: false };
  const snap = () => {
    try {
      pre.value = String(input.value == null ? '' : input.value);
      pre.start = input.selectionStart;
      pre.end = input.selectionEnd;
      pre.fresh = true;
    } catch (e) { pre.fresh = false; }   // gone, or no marking in this kind of field
  };
  for (const t of ['beforeinput', 'keydown', 'paste', 'cut', 'drop']) {
    try { input.addEventListener(t, snap); } catch (e) { /* no listener */ }
  }
  return () => {
    if (!pre.fresh) return null;
    pre.fresh = false;
    return { value: pre.value, start: pre.start, end: pre.end };
  };
}

/** True when the edit replaced the WHOLE text: only then can a text of another form be in the field. An empty field
 * counts too. */
function replacedWholeValue(pre) {
  if (!pre) return false;
  const v = String(pre.value == null ? '' : pre.value);
  if (!v) return true;
  const s = pre.start, e = pre.end;
  if (s == null || e == null) return false;
  return Math.min(s, e) === 0 && Math.max(s, e) === v.length;
}

/** Which way back. An edit that replaced everything brings a complete text (ungroupAmountInput); any other edit
 * changed a text with OUR separators (amountEditToCanonical), also when it was a paste in the middle. So the kind of
 * the edit (`inputType`) does not decide, and neither does "the field was not empty".
 * `pre` comes from attachAmountPreEdit; `hadAmount` decides for an event made by code, which has none. */
export function amountInputToCanonical(display, caret, ev, locale, hadAmount, pre) {
  if (hadAmount && !replacedWholeValue(pre)) {
    const data = ev && ev.inputType === 'insertText' ? ev.data : null;
    return amountEditToCanonical(display, caret, data, locale);
  }
  return ungroupAmountInput(display, locale);
}

/** Where the cursor goes after the amount was written anew: behind the same number of DIGITS, because separators come
 * and go.
 * And behind a decimal sign that was just typed: when the keypad sends ',' and the language shows '.', a cursor in
 * front of it would put the next digit on the wrong side, and 1.4 would become 14. */
export function amountCaretAfterFormat(oldDisplay, oldCaret, newDisplay) {
  const o = String(oldDisplay || ''), n = String(newDisplay || '');
  const isSep = (ch) => ch === '.' || ch === ',';
  let sepRun = 0;
  for (let i = (oldCaret | 0) - 1; i >= 0 && i < o.length && isSep(o[i]); i--) sepRun++;
  /* past as many signs as stood before the cursor */
  const pastSeps = (p) => {
    let k = 0;
    while (k < sepRun && p < n.length && isSep(n[p])) { p++; k++; }
    return p;
  };
  let digitsBefore = 0;
  for (let i = 0; i < Math.min(oldCaret | 0, o.length); i++) if (/\d/.test(o[i])) digitsBefore++;
  if (!digitsBefore) {
    // With no digit before it, the cursor must not go to the start: after a '.' typed first, the digits would come in
    // backwards. It goes in front of the first digit, and never further than it was.
    if ((oldCaret | 0) === 0) return 0;
    let lead = 0;
    while (lead < n.length && !/\d/.test(n[lead])) lead++;
    return lead;
  }
  let seen = 0;
  for (let i = 0; i < n.length; i++) {
    if (/\d/.test(n[i])) { seen++; if (seen === digitsBefore) return pastSeps(i + 1); }
  }
  return n.length;
}

/** IXI for the screen: two decimals at most, cut and not rounded, in the form of the language. But never "0" for an
 * amount that is more: below 0.01 all its decimals show. A ',' in the text of C# is a separator. */
export function formatIxiAmount(value) {
  const m = String(value).trim().match(/^([+-]?)([\d,]+)(?:\.(\d+))?$/);
  if (!m) return String(value);
  const sign = m[1], int = m[2], rawFrac = m[3] || '';
  let frac = rawFrac.slice(0, 2).replace(/0+$/, '');
  // Below 0.01 the two decimals would say nothing: show them all.
  if (!frac && int.replace(/,/g, '') === '0') {
    const full = rawFrac.replace(/0+$/, '');
    if (full) frac = full;
  }
  // zero is "0.00"
  if (!frac && /^0+$/.test(int.replace(/,/g, ''))) frac = '00';
  return groupAmountDisplay(sign + int.replace(/,/g, '') + (frac ? '.' + frac : ''));
}

/** A fiat value for the screen, from the plain number of C#: under one cent '<0.01', else exactly two decimals,
 * rounded on the text and not on a float, because 0.005 must give 0.01. '' for anything that is no number: no line
 * is better than a wrong one. C# has cut a value above 1 to two decimals already.
 * The caller adds the sign and the "$". */
export function formatFiatAmount(value) {
  const m = String(value == null ? '' : value).trim().match(/^([\d,]+)(?:\.(\d+))?$/);
  if (!m) return '';
  const intDigits = m[1].replace(/,/g, '').replace(/^0+(?=\d)/, '') || '0';
  const frac = m[2] || '';
  const isZero = /^0+$/.test(intDigits) && /^0*$/.test(frac);
  if (isZero) return groupAmountDisplay('0.00');
  if (intDigits === '0' && /^00/.test(frac.padEnd(2, '0')) && !/^00[5-9]/.test(frac)) return '<0.01';
  // in cents, one more when the third decimal is 5 or above
  let cents = BigInt(intDigits) * 100n + BigInt((frac + '00').slice(0, 2));
  if (frac.length > 2 && frac[2] >= '5') cents += 1n;
  const whole = cents / 100n, rest = cents % 100n;
  return groupAmountDisplay(whole.toString() + '.' + rest.toString().padStart(2, '0'));
}

/** The whole fiat text with sign and "$"; "<$0.01" has no sign. '' = no line. */
export function fiatLine(value, sign = '', amount) {
  const n = formatFiatAmount(value);
  /* An unknown price comes as 0 from C#. So 0 for an amount that is not 0 means "no price", and there is no line. */
  if (amount != null && zeroAmount(value) && !zeroAmount(amount)
      && /\d/.test(String(amount))) return '';
  if (!n) return '';
  if (n === '<0.01') return '<$' + groupAmountDisplay('0.01');   // with the decimal sign of the language
  return (sign || '') + '$' + n;
}

/** True for an amount of exactly zero ("0", "0.0", "+0"). An empty text or no number is not zero. */
export function zeroAmount(value) {
  const m = String(value == null ? '' : value).trim().match(/^([+-]?)([\d,]+)(?:\.(\d+))?$/);
  if (!m) return false;
  return /^0*$/.test(m[2].replace(/,/g, '')) && /^0*$/.test(m[3] || '');
}

/** An amount that comes from OUTSIDE the keypad (a scanned QR): the WHOLE text is a plain amount, or null.
 *  Plain = ASCII digits only: 1 to 15 integer digits (the keypad's cap, amount-pad.js PAD_INT_MAX) with no leading
 *  zero except the single "0", then optionally '.' and 1 to 8 digits. No sign, exponent, unit, space or ','.
 *  The result is the input text itself: nothing is cut, stripped or rewritten, so the number cannot differ. */
export function foreignAmount(raw) {
  return typeof raw === 'string' && /^(?:0|[1-9][0-9]{0,14})(?:\.[0-9]{1,8})?$/.test(raw) ? raw : null;
}
