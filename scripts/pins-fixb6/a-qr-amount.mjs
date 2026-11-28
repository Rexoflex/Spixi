/* ==== The amount of a scanned payment QR is taken whole or not at all (item 1, packet P127; switch Fixb6Flags.QrAmountStrict,
 * cap `qrAmountStrict` on the home `setCaps` push; cap absent = the loose seed) ====
 * BEHAVIOUR rows run the BUILT home shell (Spixi/Resources/Raw/html/index.html) in jsdom with the pushes HomePage sends
 * (pins-s11/h-kit): a `quickScanResult` push, the compose, the keypad's own value (`.c-amount-pad`._value()), the commands
 * the shell emits (`ixian:feeQuery:…`, `ixian:signSend:…`).
 *   a1 grammar    — foreignAmount gives back the SAME text for a plain amount and null for every other text.
 *   a2 caps       — its integer cap and decimal cap are the keypad's (padApply driven to its limits: 15 and 8).
 *   a3 fixed      — a taken amount is a fixed point of sanitizeAmount, canonicalAmount and the keypad's own set.
 *   b1 fills      — ON: `addr:send:12.5` fills 12.5 (unknown address: step 1, "Use this address", step 2), no note.
 *   b2 refuses    — ON: each refused text → the keypad is EMPTY (also after an amount was there) and ONE sentence shows.
 *   b3 contact    — ON: the same through setSendRecipient (a scanned contact goes to step 2 at once).
 *   b4 note       — the note goes at the first key and when the compose returns to step 1; a scan with no `send` tail
 *                   sets no note and leaves the amount.
 *   b5 path       — ON: the QR text = the keypad's value = the amount of `ixian:feeQuery` = the review sheet's amount =
 *                   the amount of `ixian:signSend` (12.5: the same STRING at each step; 12.50: the keypad and the quote
 *                   hold 12.50, the review sheet's exact-unit form sends 12.5 — the same number of 1e-8 units).
 *   b6 off        — cap absent: the loose seed's values (1e5 → 15, -5 → 5, "5 IXI" → 5, 9 decimals cut to 8, 007 → 7), no note.
 *   b7 key        — the sentence is the locale key qrAmountUnread of the built dictionary.
 *   b8 announced  — the note's text is empty while its section is hidden and is written when step 2 shows the section
 *                   (address path and contact path); a later plain scan leaves no sentence.
 * C# rows. c1–c3 EXECUTE the shipped text the way smoke GATE 30 does: the bodies of QrAmountRule.isStrictAmount /
 * strictScanPayload and of Utils.safeScanPayload / isPlainAmount are cut out by brace match, rewritten to JS token by
 * token, residue-checked and run as the chain safeScanPayload(strictScanPayload(payload, on)).
 *   c1 off chain  — on = false: the chain's result = safeScanPayload alone, for every payload of GATE 30 and more.
 *   c2 on chain   — on = true: a plain amount is forwarded character for character; a refused amount tail is forwarded
 *                   as `<addr>:send:0.`; a tail that is not `send:` is forwarded as before; and that refused payload,
 *                   pushed to the shell, gives no amount and the sentence.
 *   c3 one rule   — isStrictAmount (C#) and foreignAmount (JS) agree on a table and on 3,000 generated texts; the C#
 *                   caps are 15 and 8.
 *   c4 call sites — SOURCE TEXT (#1735), LIMITS: HomePage.xaml.cs is MAUI-bound and UNCOMPILED here, so this row holds
 *                   comment-stripped text, not bindings: a shadow type named QrAmountRule / Fixb6Flags, a `#define`, a
 *                   csproj `Compile Remove`, a second push built through a helper in another file or a call by reflection
 *                   is not seen (GATE 30's walk holds "every quickScanResult push wraps safeScanPayload"; the Windows
 *                   compile and the diff review hold the rest). It holds: each of the two push lines is `<var> =
 *                   QrAmountRule.strictScanPayload(<var>, Fixb6Flags.QrAmountStrict);` directly followed by the push of
 *                   `Utils.safeScanPayload(<var>)`; strictScanPayload has no other caller; the cap word is on the home
 *                   setCaps statement under the same switch; the switch has no other reader in Spixi/**.
 *   c5 old path   — the bodies of Utils.safeScanPayload and Utils.isPlainAmount and the function sanitizeAmount are the
 *                   base's (SHA-256 over comment-stripped, whitespace-collapsed text), and the loose seed statement is
 *                   still in both seed functions.
 * WHAT THIS CANNOT SEE: the real C# (the translation is mechanical, not a compile: csh QrAmountTests runs the real
 * QrAmountRule); the scanner page and the native confirm; a screen reader's reading of the note; the pixels.
 * DELIBERATE BREAKS (#802; one token each in a full copy; where a src file changed, build-demo-bundle and build-shells of
 * the copy ran first; the red rows as observed):
 *   money.js       foreignAmount `[1-9][0-9]{0,14})` → `{0,15})`                       → a1, a2, c3
 *   money.js       foreignAmount `[0-9]{1,8})?$` → `{1,9})?$`                          → a1, a2, b2, b3, c3
 *   money.js       foreignAmount `(?:0|[1-9]` → `(?:0+|[1-9]`                          → a1, c3
 *   wallet-send.js `pad._set(a === null ? '' : a)` → `… : '')`                         → b1, b2, b3, b5, c2
 *   wallet-send.js `pendingNote = a === null ? …` → `a !== null ? …`                   → b1, b2, b3, b4, b7, b8, c2
 *   wallet-send.js toStep1's `pendingNote = '';` removed                              → b8 (noTailDropsIt)
 *   wallet-send.js the FIRST `_seedForeign(parts.slice(2).join(':'))` → `(parts[2])`   → b2 (the "1:2" row)
 *   wallet-send.js `if (n === 2) showNote();` → `if (n === 1) showNote();`            → b2, b3, b4, b7, b8, c2
 *   wallet-send.js `if (!amtSec.hidden) showNote();` → `showNote();`                   → b8 (written while hidden; the observed run)
 *   wallet-send.js the SECOND `_seedForeign(parts.slice(2).join(':'))` → `(parts[2])`  → b3, b8 (the "1:2" and "5:1" rows)
 *   wallet-send.js the SECOND `if (el._strictSeed) {` → `if (!el._strictSeed) {`       → b3, b4, b6, b7, c2
 *   wallet-send.js `if (raw) seedNote.hidden = true;` → `if (!raw) …`                  → b4 (goesAtFirstKey)
 *   wallet-send.js toStep1 `seedNote.hidden = true;` → `false;`                        → b4, b6
 *   wallet-send.js `amount: canonAmount(), fee: fromUnits(feeAtOpen)` → `canonAmount() + '1', …` → b5
 *   home.html      `_strictSeed = bridge.cap('qrAmountStrict')` → `!bridge.cap(…)`     → b2, b3, b4, b6, b7, c2
 *   wallet-send.js `strings.qrAmountUnread ||` → `strings.qrAmountUnreadX ||`          → b7
 *   QrAmountRule.cs `if (!strict ||` → `if (strict ||`                                 → c1, c2
 *   QrAmountRule.cs `Refused = "0.";` → `"0";`                                         → c2
 *   QrAmountRule.cs `amount[i] > '9'` → `> 'z'`                                        → c2, c3
 *   HomePage.xaml.cs `strictScanPayload(result, Fixb6Flags.QrAmountStrict)` → `(result, true)` → c4
 *   HomePage.xaml.cs the cap's `Fixb6Flags.QrAmountStrict ?` → `MacfixaFlags.SwipeTouchLock ?` → c4
 *   Utils.cs       isPlainAmount `if (c == '.' && !point)` → `if (c == '.')`           → c5 (smoke GATE 30 reads it too)
 *   money.js       sanitizeAmount `dec.slice(0, 8)` → `dec.slice(0, 9)`                → c5
 *   wallet-send.js the FIRST loose seed statement without `parts[2] &&`                → c5 */
import { createHash } from 'node:crypto';
import { hKit } from '../pins-s11/h-kit.mjs';

export const SENTENCE = 'This QR code’s amount could not be read. Enter the amount yourself.';
export const PLAIN = ['0', '5', '10', '12.5', '12.50', '0.5', '0.0', '100.0', '0.00000001', '0.0000001', '1.12345678',
  '999999999999999', '999999999999999.99999999', '123456789012345'];
export const NOT_PLAIN = ['', ' ', '.', '0.', '5.', '.5', '007', '00', '00.5', '01', '1e5', '1E5', '5e', '-5', '+5', '- 5', '5 IXI', '5IXI', ' 5', '5 ',
  '\t5', '5\n', '5\r\n', '1,5', '1,000.5', '1 000', '1_000', '1\'000', '0x10', '5.5.5', '1..5', '5:1', '1:2', 'NaN', 'Infinity',
  '１２', '１', '٣', '5٣', '1 5', '1 5', '1​', '‎5', '½', '1.5\u0000',
  '1234567890123456', '0000000000000001', '9'.repeat(30), '1.123456789', '0.000000000', '0.123456789012'];
/* SHA-256 at the base e3d69266 (comment-stripped, whitespace collapsed) */
export const BASE_SAFE_SCAN = 'fae20ca8f37f59acff9aba656ad69c8546ad8b2e84399d6cd06cb1447b340675';
export const BASE_PLAIN = '2eda503468624e4890b5d985b13863e02886d824930af6146ea125f4a7f66d5d';
export const BASE_SANITIZE = '152c7ad96b39f1a139e0dad4a8d5d738f6b461c0c65de1e6508f5c06483ae2aa';

const norm = (t) => t.replace(/\s+/g, ' ').trim();
const sha = (t) => createHash('sha256').update(t, 'utf8').digest('hex');
const csCode = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
const csBody = (src, sig) => {
  const i = src.indexOf(sig);
  if (i < 0) return '';
  const j = src.indexOf('{', i + sig.length);
  if (j < 0) return '';
  let d = 0, k = j;
  for (; k < src.length; k++) { if (src[k] === '{') d += 1; else if (src[k] === '}') { d -= 1; if (d === 0) break; } }
  return src.slice(j + 1, k);
};
const toJs = (t) => csCode(t)
  .replace(/string\.IsNullOrEmpty\(([\w.]+)\)/g, '!$1')
  .replace(/\.Equals\("([^"]*)", StringComparison\.Ordinal\)/g, " === '$1'")
  .replace(/\.StartsWith\("([^"]*)", StringComparison\.Ordinal\)/g, ".startsWith('$1')")
  .replace(/\.Substring\(/g, '.__sub(')
  .replace(/\.IndexOf\(/g, '.indexOf(')
  .replace(/\.Length\b/g, '.length')
  .replace(/\bforeach \(char (\w+) in (\w+)\)/g, 'for (const $1 of $2)')
  .replace(/\bbool /g, 'let ').replace(/\bint /g, 'let ').replace(/\bstring /g, 'let ')
  .replace(/(\b[\w\])"']+)\.__sub\(/g, '__sub($1, ');
const CS_RESIDUE = /StringComparison|\.Substring\(|\.IndexOf\(|\.Equals\(|\.StartsWith\(|string\.IsNullOrEmpty|\bbool\b|\bint\b|\bstring\b|foreach|\.Length\b|__sub\(\)/;
const F = (o) => Object.keys(o).filter((k) => !o[k]);

export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, existsSync, join } = h;
  const K = hKit(h);
  const { sleep, ADA } = K;
  const NEW = 'XNEWq7mW2pLk9sRt4vBn8cYh3jFz6dGe1u';
  const rd = (f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8').replace(/^﻿/, '') : '');
  let s = null;
  const boot = async (strict) => {
    s = await K.boot();
    K.wallet(s);
    if (strict) s.push('setCaps', 'qrAmountStrict');
    await sleep(60);
    return s;
  };
  const view = () => s.d.querySelector('.wallet-takeover .c-wallet-send');
  const click = (t) => { const b = [...s.d.querySelectorAll('button')].reverse().find((x) => x.textContent.trim() === t && !x.disabled); if (b) b.click(); return !!b; };
  /* a scan as HomePage pushes it; an address that is no contact stops on step 1 → "Use this address" */
  const scan = async (payload) => {
    s.push('quickScanResult', payload);
    await sleep(40);
    const v = view();
    if (v && v.dataset.step === '1') { click('Use this address'); await sleep(40); }
    return view();
  };
  const padOf = (v) => v.querySelector('.c-amount-pad')._value();
  const noteOf = (v) => v.querySelector('.c-wallet-send__seednote');
  const shownAlerts = (v) => [...v.querySelectorAll('.c-wallet-send__section--amount [role="alert"]')]
    .filter((e) => !e.closest('[hidden]') && e.textContent.trim()).map((e) => e.textContent);
  const refusedState = (v) => !!v && v.dataset.step === '2' && padOf(v) === ''
    && v.querySelector('.c-wallet-send__amount').dataset.empty !== undefined
    && shownAlerts(v).length === 1 && shownAlerts(v)[0] === SENTENCE;
  const reviewBtn = (v) => v.querySelector('.c-wallet-send__actions > .c-button');
  const sentOf = (re) => s.sent.filter((x) => re.test(x));

  try {
    /* ───────── a · the function, on the built page ───────── */
    await boot(true);
    const S = s.W.Spixi;
    const fa = S.foreignAmount;
    const a1 = {};
    for (const t of PLAIN) a1['takes ' + t] = fa(t) === t;
    for (const t of NOT_PLAIN) a1['refuses ' + JSON.stringify(t)] = fa(t) === null;
    a1.notAString = fa(12.5) === null && fa(null) === null && fa(undefined) === null && fa(['5']) === null && fa({ toString: () => '5' }) === null;
    ok(F(a1).length === 0, 'FIXB6 a1 grammar: foreignAmount gives back the same text for a plain amount (ASCII digits, 1–15 integer digits with no leading zero but the single 0, optionally a dot and 1–8 digits) and null for every other text or value (1e5, -5, "5 IXI", empty, 30 digits, 9 decimals, "1,5", " 5", "5 ", +5, 0x10, full-width digits, 5.5.5, 007, .5, 5.) — failing: ' + JSON.stringify(F(a1)));

    let padInt = '';
    for (let i = 0; i < 20; i++) padInt = S.padApply(padInt, '9');
    let padDec = S.padApply('1', 'dec');
    for (let i = 0; i < 12; i++) padDec = S.padApply(padDec, '1');
    const a2 = {
      padIntCap15: padInt === '9'.repeat(15), takesPadMax: fa(padInt) === padInt, refusesOneMore: fa(padInt + '9') === null,
      padDecCap8: padDec === '1.' + '1'.repeat(8), takesPadDecMax: fa(padDec) === padDec, refusesOneMoreDec: fa(padDec + '1') === null,
    };
    ok(F(a2).length === 0, 'FIXB6 a2 caps: the outside amount\'s integer cap and decimal cap are the keypad\'s own (padApply stops at 15 integer digits and 8 decimals; foreignAmount takes exactly those and refuses one digit more) — failing: ' + JSON.stringify(F(a2)));

    const a3 = {};
    {
      const v0 = await scan(ADA + ':send:1');
      for (const t of PLAIN) {
        v0.querySelector('.c-amount-pad')._set(t);
        a3[t] = S.sanitizeAmount(t) === t && S.canonicalAmount(t) === t && padOf(v0) === t;
      }
    }
    ok(F(a3).length === 0, 'FIXB6 a3 fixed point: a taken amount is unchanged by sanitizeAmount, by canonicalAmount and by the keypad\'s own set, so the text the keypad holds is the QR\'s text — failing: ' + JSON.stringify(F(a3)));
    s.close(); s = null;

    /* ───────── b · the compose, switch ON ───────── */
    await boot(true);
    let v = await scan(NEW + ':send:12.5');
    const b1 = {
      step2: !!v && v.dataset.step === '2', pad: !!v && padOf(v) === '12.5', shown: !!v && K.shown(v, '.c-wallet-send__amount') === '12.5',
      noNote: !!v && noteOf(v).hidden && shownAlerts(v).length === 0,
      recipient: !!v && /XNEWq7mW2/.test(v.querySelector('.c-wallet-send__pickedname').textContent),
    };
    ok(F(b1).length === 0, 'FIXB6 b1 fills: with the cap, a scan of `<addr>:send:12.5` opens the compose, the address goes through "Use this address", and the keypad holds exactly 12.5 with no note — failing: ' + JSON.stringify(F(b1)));

    const b2 = {};
    const REFUSED_TAILS = ['1e5', '-5', '5 IXI', '', '9'.repeat(30), '1.123456789', '1,5', ' 5', '5 ', '+5', '0x10', '１２', '5.5.5', '1:2', '007', '.5', '5.', '0.'];
    for (const t of REFUSED_TAILS) {
      v = await scan(NEW + ':send:7');                       // an amount is there first: a refusal must leave none
      const had = padOf(v) === '7';
      v = await scan(NEW + ':send:' + t);
      b2[JSON.stringify(t)] = had && refusedState(v);
    }
    v = await scan(NEW + ':send');
    b2.sendWithNoAmount = refusedState(v);
    ok(F(b2).length === 0, 'FIXB6 b2 refuses: with the cap, a scanned amount that is not a plain amount (1e5, -5, "5 IXI", empty, 30 digits, 9 decimals, "1,5", " 5", "5 ", +5, 0x10, full-width, 5.5.5, "1:2", 007, .5, 5., the fixed refused text "0.") leaves the keypad EMPTY — also when an amount was there — and shows exactly ONE sentence in the amount step: "' + SENTENCE + '" — failing: ' + JSON.stringify(F(b2)));

    v = await scan(ADA + ':send:12.5');
    const b3 = { step2AtOnce: v.dataset.step === '2', contact: v.querySelector('.c-wallet-send__pickedname').textContent === 'Ada', pad: padOf(v) === '12.5', noNote: noteOf(v).hidden };
    for (const t of ['1e5', '-5', '5 IXI', '', '1.123456789', '１２', '0.', '1:2', '5:1']) {
      v = await scan(ADA + ':send:' + t);
      b3['refuses ' + JSON.stringify(t)] = v.querySelector('.c-wallet-send__pickedname').textContent === 'Ada' && refusedState(v);
    }
    ok(F(b3).length === 0, 'FIXB6 b3 contact: the same through setSendRecipient — a scanned CONTACT goes to the amount step at once, `:send:12.5` fills exactly 12.5, and a refused amount leaves the keypad empty with the one sentence — failing: ' + JSON.stringify(F(b3)));

    const b4 = {};
    v = await scan(ADA + ':send:1e5');
    b4.shown = refusedState(v);
    K.key(v, '4');
    b4.goesAtFirstKey = noteOf(v).hidden && padOf(v) === '4';
    v = await scan(ADA + ':send:1e5');
    v.querySelector('.c-wallet-send__picked').click();        // the To chip: back to step 1
    v.querySelector('.c-wallet-send__contacts .c-contact-row').click();
    await sleep(30);
    b4.goesAtStep1 = v.dataset.step === '2' && noteOf(v).hidden && padOf(v) === '';
    K.type(v, '3');
    v = await scan(ADA + ':ixi');
    b4.noTailKeepsAmount = padOf(v) === '3' && noteOf(v).hidden;
    v = await scan(ADA);
    b4.bareKeepsAmount = padOf(v) === '3' && noteOf(v).hidden;
    ok(F(b4).length === 0, 'FIXB6 b4 note: the sentence goes at the first key and when the compose returns to step 1; a scan with no `send` tail (`<addr>`, `<addr>:ixi`) sets no note and leaves the amount as it was — failing: ' + JSON.stringify(F(b4)));

    /* b8: the note's text is written only while the note and its section are on screen (a hidden section's text is not
       announced by a screen reader) — every non-empty write is seen at the moment it happens through the setter. */
    const writes = [];
    const tcDesc = Object.getOwnPropertyDescriptor(s.W.Node.prototype, 'textContent');
    Object.defineProperty(s.W.Node.prototype, 'textContent', {
      configurable: true, get: tcDesc.get,
      set(t) { if (this.classList && this.classList.contains('c-wallet-send__seednote') && t) writes.push(!this.closest('[hidden]')); tcDesc.set.call(this, t); },
    });
    const b8 = {};
    s.push('quickScanResult', NEW + ':send:1e5');
    await sleep(40);
    v = view();
    b8.addrStep1 = v.dataset.step === '1' && noteOf(v).textContent === '' && writes.length === 0;
    click('Use this address'); await sleep(40);
    b8.addrStep2 = v.dataset.step === '2' && noteOf(v).textContent === SENTENCE && !noteOf(v).hidden && shownAlerts(v).length === 1 && writes.length === 1 && writes[0] === true;
    writes.length = 0;
    v = await scan(ADA + ':send:5:1');
    b8.contactStep2 = v.dataset.step === '2' && noteOf(v).textContent === SENTENCE && shownAlerts(v).length === 1 && writes.length === 1 && writes[0] === true;
    writes.length = 0;
    s.push('quickScanResult', NEW + ':send:1e5');           // the sentence is pending on step 1 when a plain scan replaces it
    await sleep(40);
    v = await scan(NEW + ':send:3');
    b8.plainSeedDropsIt = padOf(v) === '3' && noteOf(v).textContent === '' && shownAlerts(v).length === 0;
    s.push('quickScanResult', NEW + ':send:1e5');           // pending again on step 1, then a scan with NO send tail
    await sleep(40);
    s.push('quickScanResult', NEW);
    await sleep(40);
    click('Use this address'); await sleep(40);
    v = view();
    b8.noTailDropsIt = v.dataset.step === '2' && noteOf(v).textContent === '' && shownAlerts(v).length === 0;
    Object.defineProperty(s.W.Node.prototype, 'textContent', { configurable: true, get: tcDesc.get, set: tcDesc.set });
    ok(F(b8).length === 0, 'FIXB6 b8 announced: with the cap, a refused amount seeded while the amount section is hidden leaves the note\'s text EMPTY (step 1 shows no sentence) and the sentence is written only when step 2 shows the section — through the address path (Use this address) and the contact path (setSendRecipient) — every write seen while the note and its section are visible, and a later plain seed leaves no sentence — failing: ' + JSON.stringify(F(b8)) + ' ' + JSON.stringify(writes));
    s.close(); s = null;

    /* ───────── b5 · the same string from the QR to the send command ───────── */
    const pathOf = async (qr, quoteEcho) => {
      await boot(true);
      const r = {};
      const vv = await scan(ADA + ':send:' + qr);
      r.pad = padOf(vv);
      await sleep(460);
      r.feeQuery = (sentOf(/^ixian:feeQuery:/).pop() || '').slice(('ixian:feeQuery:' + ADA + ':').length);
      s.push('setSendQuote', ADA, quoteEcho, '0.001', '100', '', '');
      await sleep(30);
      r.armed = !reviewBtn(vv).disabled;
      reviewBtn(vv).click();
      await sleep(90);
      const sheet = [...s.d.querySelectorAll('.c-sendreview')].pop();
      r.sheetAmount = sheet ? sheet.querySelector('.c-sendreview__rowvalue').textContent : '';
      if (sheet) [...sheet.querySelectorAll('.c-sendreview__actions .c-button')].pop().click();
      await sleep(40);
      const signs = sentOf(/^ixian:signSend:/);
      r.signs = signs.length;
      r.sign = (signs[0] || '').slice(('ixian:signSend:' + ADA + ':').length);
      r.signWhole = signs[0] || '';
      r.units = s.W.Spixi.toUnits(r.sign || '0') === s.W.Spixi.toUnits(qr);
      s.close(); s = null;
      return r;
    };
    const p1 = await pathOf('12.5', '12.5');
    const p2 = await pathOf('12.50', '12.50');
    const p3 = await pathOf('0.00000001', '0.00000001');
    const b5 = {
      'pad = QR': p1.pad === '12.5', 'feeQuery = QR': p1.feeQuery === '12.5', armed: p1.armed, 'sheet = QR': p1.sheetAmount === '12.5 IXI',
      'one signSend': p1.signs === 1, 'signSend = QR': p1.sign === '12.5' && p1.signWhole === 'ixian:signSend:' + ADA + ':12.5',
      '12.50 pad': p2.pad === '12.50', '12.50 feeQuery': p2.feeQuery === '12.50', '12.50 sends 12.5, the same units': p2.signs === 1 && p2.sign === '12.5' && p2.units,
      'smallest unit': p3.pad === '0.00000001' && p3.feeQuery === '0.00000001' && p3.sign === '0.00000001' && p3.signs === 1,
    };
    ok(F(b5).length === 0, 'FIXB6 b5 path: the QR amount, the keypad\'s value, the amount of ixian:feeQuery, the review sheet\'s amount and the amount of the ONE ixian:signSend are the same string (12.5; 0.00000001); for 12.50 the keypad and the quote hold 12.50 and the review sheet\'s exact-unit form sends 12.5, the same number of 1e-8 units — failing: ' + JSON.stringify(F(b5)) + ' ' + JSON.stringify({ p1, p2 }));

    /* ───────── b6 · cap absent = the loose seed ───────── */
    await boot(false);
    const b6 = {};
    const LOOSE = [['12.5', '12.5'], ['1e5', '15'], ['-5', '5'], ['5 IXI', '5'], ['1.123456789', '1.12345678'], ['007', '7'], ['1,5', '1.5'], ['1:2', '1'], ['0.', '0.']];
    for (const [t, want] of LOOSE) {
      v = await scan(ADA + ':send:' + t);
      b6[JSON.stringify(t) + ' → ' + want] = padOf(v) === want && noteOf(v).hidden && shownAlerts(v).length === 0;
    }
    v = await scan(ADA + ':send:3');
    v = await scan(ADA + ':send:');
    b6.emptyTailKeeps = padOf(v) === '3' && noteOf(v).hidden;
    b6.capIsAbsent = !view()._strictSeed;
    ok(F(b6).length === 0, 'FIXB6 b6 off: without the cap the seed is the loose one, value for value (12.5 → 12.5, 1e5 → 15, -5 → 5, "5 IXI" → 5, 1.123456789 → 1.12345678, 007 → 7, "1,5" → 1.5, "1:2" → 1; an empty tail changes nothing) and no note ever shows — failing: ' + JSON.stringify(F(b6)));

    /* ───────── b7 · the sentence is a locale key ───────── */
    const en = JSON.parse(rd('src/strings/en-us.json') || '{}');
    s.close(); s = null;
    await boot(true);
    const b7 = { builtDict: (s.W.SL || {}).qrAmountUnread === SENTENCE, enUs: en.qrAmountUnread === SENTENCE };
    s.W.SL.qrAmountUnread = 'LOCALE TEXT';                    // the dictionary of another language
    v = await scan(ADA + ':send:1e5');
    b7.readsTheKey = !!v && noteOf(v).textContent === 'LOCALE TEXT';
    ok(F(b7).length === 0, 'FIXB6 b7 key: the sentence is the locale key qrAmountUnread (en-us.json and the built dictionary hold the English text; a compose shows whatever the dictionary holds under that key) — failing: ' + JSON.stringify(F(b7)));
    s.close(); s = null;

    /* ───────── c · the C# text, executed ───────── */
    const ruleCs = rd('Spixi/Utils/QrAmountRule.cs'), utilsCs = rd('Spixi/Utils/Utils.cs');
    const MAXI = Number((csCode(ruleCs).match(/const int MaxIntDigits = (\d+);/) || [])[1]);
    const MAXD = Number((csCode(ruleCs).match(/const int MaxDecimals = (\d+);/) || [])[1]);
    const REFUSED = (csCode(ruleCs).match(/const string Refused = "([^"]*)";/) || [])[1];
    const SCANMAX = Number((csCode(utilsCs).match(/SCAN_AMOUNT_MAX = (\d+);/) || [])[1]);
    const jsStrict = toJs(csBody(ruleCs, 'public static bool isStrictAmount(string amount)'));
    const jsStep = toJs(csBody(ruleCs, 'public static string strictScanPayload(string payload, bool strict)'));
    const jsAmt = toJs(csBody(utilsCs, 'private static bool isPlainAmount(string amount)'));
    const jsPay = toJs(csBody(utilsCs, 'public static string safeScanPayload(string payload)'));
    let strictCs = null, chain = null, safeScan = null;
    const translated = [jsStrict, jsStep, jsAmt, jsPay].every((t) => t.length > 100 && !CS_RESIDUE.test(t))
      && Number.isFinite(MAXI) && Number.isFinite(MAXD) && typeof REFUSED === 'string' && Number.isFinite(SCANMAX);
    if (translated) {
      try {
        const __sub = (x, a, b) => (b === undefined ? String(x).slice(a) : String(x).slice(a, a + b));
        const strictFn = new Function('amount', 'MaxIntDigits', 'MaxDecimals', jsStrict);
        strictCs = (a) => strictFn(a, MAXI, MAXD);
        const stepFn = new Function('payload', 'strict', 'isStrictAmount', 'Refused', '__sub', jsStep);
        const plainFn = new Function('amount', 'SCAN_AMOUNT_MAX', jsAmt);
        const payFn = new Function('payload', 'isPlainAmount', '__sub', jsPay);
        safeScan = (p) => payFn(p, (a) => plainFn(a, SCANMAX), __sub);
        chain = (p, on) => safeScan(stepFn(p, on, strictCs, REFUSED, __sub));
      } catch (e) { chain = null; }
    }
    const A = 'MEET4Zq9xKfbeaJyPRRnBBWDCDwsN1rMkHfmS4pWn4B6sg';
    const R = A + ':send:0.';
    const PAYLOADS = [A, A + ':ixi', A + ':send:12.50', A + ':send:0.0000001', A + ':send:007', A + ':send:+1', A + ':send:-1', A + ':send:1e3',
      A + ':send:1,5', A + ':send:1.2.3', A + ':send:', A + ':send:' + '9'.repeat(33), A + ':ixi:evil', A + ':javascript:alert(1)', A + ':send:1:extra',
      A + ':garbage', '', null, A + ':send', A + ':SEND:5', A + ':send:5', A + ':send:5 IXI', A + ':send:１２', A + ':send:1.123456789', A + ':send:' + '9'.repeat(30)];
    let c1 = { executed: false }, c2 = { executed: false }, c3 = { executed: false };
    if (chain) {
      try {
        c1 = { executed: true };
        for (const p of PAYLOADS) c1['off ' + JSON.stringify(p)] = chain(p, false) === safeScan(p);
        c1.offStillLoose = chain(A + ':send:007', false) === A + ':send:007' && chain(A + ':send:1.123456789', false) === A + ':send:1.123456789' && chain(A + ':send:1e3', false) === A;
        const WANT = [[A, A], [A + ':ixi', A + ':ixi'], [A + ':send:12.50', A + ':send:12.50'], [A + ':send:0.0000001', A + ':send:0.0000001'], [A + ':send:5', A + ':send:5'],
          [A + ':send:' + '9'.repeat(15) + '.99999999', A + ':send:' + '9'.repeat(15) + '.99999999'],
          [A + ':send:007', R], [A + ':send:+1', R], [A + ':send:-1', R], [A + ':send:1e3', R], [A + ':send:1,5', R], [A + ':send:1.2.3', R], [A + ':send:', R],
          [A + ':send:' + '9'.repeat(33), R], [A + ':send:1:extra', R], [A + ':send:5 IXI', R], [A + ':send:１２', R], [A + ':send:1.123456789', R],
          [A + ':send:' + '9'.repeat(30), R], [A + ':send:.5', R], [A + ':send:5.', R], [A + ':send:0.', R],
          [A + ':ixi:evil', A], [A + ':javascript:alert(1)', A], [A + ':garbage', A], [A + ':send', A], [A + ':SEND:5', A], ['', ''], [null, '']];
        c2 = { executed: true, refusedText: REFUSED === '0.' };
        for (const [p, want] of WANT) c2['on ' + JSON.stringify(p)] = chain(p, true) === want;
        /* the refused payload, as C# forwards it, in the shell */
        await boot(true);
        for (const t of ['1e3', '007', '1.123456789']) {
          const fwd = chain(ADA + ':send:' + t, true);
          const vv = await scan(fwd);
          c2['shell ' + t] = fwd === ADA + ':send:0.' && refusedState(vv);
        }
        const okFwd = chain(ADA + ':send:12.5', true);
        c2.shellTakes = okFwd === ADA + ':send:12.5' && padOf(await scan(okFwd)) === '12.5';
        const fa2 = s.W.Spixi.foreignAmount;
        c3 = { executed: true, caps: MAXI === 15 && MAXD === 8 };
        for (const t of PLAIN.concat(NOT_PLAIN)) c3[JSON.stringify(t)] = strictCs(t) === (fa2(t) !== null) && strictCs(t) === PLAIN.includes(t);
        const BITS = ['0', '1', '5', '9', '.', '.', ',', '-', '+', 'e', ' ', ':', '１', 'x', '00', '12', '\n'];
        let seed = 20261128, disagree = [], taken = 0;
        const next = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed; };
        for (let n = 0; n < 3000; n++) {
          let t = '';
          const len = next() >>> 29;
          for (let k = 0; k < len; k++) t += BITS[(next() >>> 16) % BITS.length];
          const cs = strictCs(t), js = fa2(t) !== null;
          if (cs) taken++;
          if (cs !== js) disagree.push(t);
        }
        c3.generatedAgree = disagree.length === 0;
        c3.generatedHasBoth = taken > 100 && taken < 2900;
        c3.null = strictCs(null) === false && strictCs('') === false;
        s.close(); s = null;
      } catch (e) {
        c2.threw = false; c2.why = String(e && e.message).slice(0, 160);
      }
    }
    ok(translated && F(c1).length === 0, 'FIXB6 c1 off chain: with the switch OFF the C# step gives the payload to Utils.safeScanPayload unchanged — the chain\'s result equals safeScanPayload alone for every payload of GATE 30 and more (007 and 9 decimals still forwarded as they are, 1e3 still dropped) [the four bodies cut from the source and executed: ' + translated + '] — failing: ' + JSON.stringify(F(c1)));
    ok(translated && F(c2).length === 0, 'FIXB6 c2 on chain: with the switch ON a plain amount is forwarded character for character, a refused amount tail is forwarded as `<addr>:send:0.` (the fixed refused text: Utils.safeScanPayload forwards it, the rule refuses it, its value is zero), a tail that is not `send:` is forwarded as before, and the shell shows no amount and the sentence for that payload — failing: ' + JSON.stringify(F(c2)) + (c2.why ? ' ' + c2.why : ''));
    ok(translated && F(c3).length === 0, 'FIXB6 c3 one rule: QrAmountRule.isStrictAmount (C#, executed from its text) and foreignAmount (JS) give the same answer for the table and for 3,000 generated texts, and the C# caps are 15 integer digits and 8 decimals — failing: ' + JSON.stringify(F(c3)).slice(0, 400));

    /* ───────── c4 · the call sites (source text) ───────── */
    const hp = stripCode(rd('Spixi/Pages/Home/HomePage.xaml.cs'));
    const csFiles = [];
    const walk = (dir) => { for (const e of readdirSync(join(root, dir), { withFileTypes: true })) { const p = dir + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'obj' && e.name !== 'bin' && e.name !== 'Raw') walk(p); } else if (e.name.endsWith('.cs')) csFiles.push(p); } };
    walk('Spixi');
    const count = (re, skip) => csFiles.reduce((n, f) => n + (f === skip ? 0 : (stripCode(rd(f)).match(re) || []).length), 0);
    const hpLines = rd('Spixi/Pages/Home/HomePage.xaml.cs').split('\n').length - 1;
    const c4 = {
      site1: /payload = QrAmountRule\.strictScanPayload\(payload, Fixb6Flags\.QrAmountStrict\); Utils\.sendUiCommand\(this, "quickScanResult", Utils\.safeScanPayload\(payload\)\);/.test(hp),
      site2: /result = QrAmountRule\.strictScanPayload\(result, Fixb6Flags\.QrAmountStrict\); Utils\.sendUiCommand\(this, "quickScanResult", Utils\.safeScanPayload\(result\)\);/.test(hp),
      twoPushes: (hp.match(/"quickScanResult"/g) || []).length === 2,
      twoCallers: count(/\bstrictScanPayload\(/g, 'Spixi/Utils/QrAmountRule.cs') === 2 && (hp.match(/\bstrictScanPayload\(/g) || []).length === 2,
      cap: /Utils\.sendUiCommand\(this, "setCaps", "composeSend,[^;\n]*\+ \(Fixb6Flags\.QrAmountStrict \? ",qrAmountStrict" : ""\)\);/.test(hp),
      switchReadThreeTimes: count(/\bFixb6Flags\.QrAmountStrict\b/g, 'Spixi/Utils/Fixb6Flags.cs') === 3 && (hp.match(/\bFixb6Flags\.QrAmountStrict\b/g) || []).length === 3,
      ruleReadsNoSwitch: !/Fixb6Flags|Preferences|Logging/.test(stripCode(ruleCs)),
      notLonger: hpLines > 0 && hpLines <= 7323,
    };
    ok(F(c4).length === 0, 'FIXB6 c4 call sites (source text; HomePage is uncompiled here): each of the two quickScanResult pushes is `<var> = QrAmountRule.strictScanPayload(<var>, Fixb6Flags.QrAmountStrict);` directly followed by the push of Utils.safeScanPayload(<var>); strictScanPayload has no other caller; the cap word qrAmountStrict rides the home setCaps statement under the same switch; the switch has these three readers and no other; the rule file reads no switch; HomePage.xaml.cs has ' + hpLines + ' lines (at most 7323) — failing: ' + JSON.stringify(F(c4)));

    /* ───────── c5 · the old path is the base's ───────── */
    const money = rd('src/components/money.js'), ws = rd('src/components/wallet-send.js');
    const sanAt = money.indexOf('export function sanitizeAmount(raw) {');
    const sanBody = sanAt < 0 ? '' : money.slice(sanAt, money.indexOf('\n}\n', sanAt) + 3);
    const got = {
      safeScan: sha(norm(csCode(csBody(utilsCs, 'public static string safeScanPayload(string payload)')))),
      plain: sha(norm(csCode(csBody(utilsCs, 'private static bool isPlainAmount(string amount)')))),
      sanitize: sha(norm(sanBody)),
    };
    const c5 = {
      safeScanPayload: got.safeScan === BASE_SAFE_SCAN, isPlainAmount: got.plain === BASE_PLAIN, sanitizeAmount: got.sanitize === BASE_SANITIZE,
      looseSeedTwice: ws.split("else if (parts[1] === 'send' && parts[2] && typeof el._setAmount === 'function') el._setAmount(parts[2]);").length - 1 === 2,
      looseSetter: ws.includes('el._setAmount = (v) => pad._set(v);'),
    };
    ok(F(c5).length === 0, 'FIXB6 c5 old path: the bodies of Utils.safeScanPayload and Utils.isPlainAmount and the function sanitizeAmount are the base\'s (SHA-256), and the loose seed statement stands in both seed functions behind `else` — failing: ' + JSON.stringify(F(c5)) + ' got ' + JSON.stringify(got));
  } catch (e) {
    ok(false, 'FIXB6 a-qr-amount: the pin threw — ' + String(e && e.stack).slice(0, 500));
  } finally {
    if (s) s.close();
  }
}
