/* ==== renewkeys a-card — "Add again" on the "already in your contacts" card: BEHAVIOUR on the BUILT shells (jsdom) ====
 * C# answers checkAddress for a known contact with `onKnownAddress(kind, address, nick, checked, photo, offer)`; the card shows an
 * "Add again" row only when the 6th argument is exactly `addagain`. The button sends the existing `ixian:request:` + the address
 * C# gave, nothing else. Three hosts, all on the BUILT files of Spixi/Resources/Raw/html (the lead regenerates them before this runs):
 *   host 1 — contact_new.html (the standalone page; the bridge boots as the kit says: pushes by executeUiCommand with base64
 *            arguments, `ixian:` commands caught at the Location href setter; pins-s11/a-kit.mjs);
 *   host 2 — index.html (the home shell; the contacts takeover reached the way a user reaches it: the New chat button, the
 *            "Add contact" row, the chooser's "Enter or paste");
 *   dev    — dev.html (the Developer row `addagain`, the pins-idlefix/b-dev model).
 *   a1  host 1 offer      — the offer word `addagain` → the known row keeps "View contact" and a second row, in the same card right
 *                           after it, shows an "Add again" button and the line "Use this when messages with Alice do not arrive."
 *   a2  host 1 no offer   — no 6th argument (four and five arguments), and every other value (AddAgain, "addagain ", " addagain",
 *                           ADDAGAIN, addagain, 1, true, "") → no Add again row; each variant is pushed right after an offered answer
 *                           that shows the row (the control), so a row that stays is seen; kind self and an empty address never show it
 *   a3  host 1 line       — the nick reaches the line only as text: "$&x", "$1 $` $'" and "{name}" stay literal (function
 *                           replacement, gate row O-12), "<b>x</b>" makes no element; no nick → the short address (6 + the ellipsis + 6)
 *   a4  host 1 click      — ONE click → exactly one bridge message, exactly `ixian:request:` + the address C# gave (NOT the longer
 *                           text the user typed), the button in flight and the field disabled; a second click, a synthetic click and
 *                           Enter send nothing
 *   a5  host 1 Send guard — with the known row up, Send is disabled; a click on it and Enter in the field send nothing
 *   a6  host 1 answers    — onRequestResult("0","") → no error line, the Add again button usable, the field, Scan and View contact enabled (and a
 *                           click sends the request message again: the button's latch only, C#'s side is csh); onRequestResult("0", <group text>) → the error line shows that text; the CONTROL:
 *                           the same ("0","") after a SEND click of an unknown address shows the default error line
 *   a7  host 1 no timer   — with every setTimeout of 1 s or more run 20 times sooner (the kit's timeScale: 6 s = 300 ms): the CONTROL (a
 *                           Send of an unknown address) shows the shell's 6 s guard error; after an Add again click, 1.5 s later (the
 *                           guard would have fired 5 times) there is no error line and the button is still in flight
 *   a8  host 2 offer      — the same offer, no-offer rows (a1 / a2 / a3 shape) in the contacts takeover of the home shell
 *   a9  host 2 click      — the click sends exactly `ixian:request:` + the address; a second click nothing; ("0","") quiet and the
 *                           button usable; ("0", <group text>) shows the text; the control Send shows the default error; ("1","") closes
 *                           the add panel
 *   a10 dev shown         — setFlagsDevSafety with a nine-digit second argument shows the row `addagain` as the NINTH table row, right
 *                           after `netpause`, a switch button; its label is exactly LABEL (names flagAddAgain) = its aria-label
 *   a11 dev position      — the row's state is the 9th digit, and only it
 *   a12 dev tap           — a tap flips it at once and sends exactly ONE `ixian:devflash:addagain:<1|0>`; a second tap sends the other
 *       honesttick re-base (a10-a13): the card has ten rows (`openfail` the tenth, after addagain): the good argument has ten digits and
 *       `addagain` stays the 9th (its "only it" covers the nine others); the key names ninth / nineRows stay (the rule is unchanged).
 *       train7 re-base (a10-a13): eleven rows (`pushrow` of fixb7 the eleventh, after openfail): eleven digits, ten and twelve are the
 *       bad counts, `addagain` stays the 9th; the key names stay (the rule is unchanged).
 *   a13 dev bad second    — nine digits (one below the count), eleven, a value other than 0 | 1, an empty value, "" or none → no row of the table
 *   a14 no page error     — no page error in the three runs, none thrown by the harness
 * LIMITS: jsdom lays nothing out (the row is not measured or seen; "disabled" and "in flight" are read from the attributes the
 *   component sets); the strings are the English of the built shells; the click is `button.click()` plus a synthetic click event and an
 *   Enter keydown (a disabled control may swallow the first; the guards in the component are what the synthetic events reach); the
 *   6 s guard is checked with the kit's timeScale 20, not with 6 real seconds (a guard armed with a 120 s timer would also be missed,
 *   but then the CONTROL could not be told from it either: the control proves the scale works for the 6000 ms guard of the shell); the
 *   C# side (which answer C# sends when) is csh AddAgainRulesTests and the source pins of b-cs. The host 2 path is the real one of
 *   the existing pins (pins-s18/b-add-contact): the New chat button, the "Add contact" row, "Enter or paste"; a change of that path
 *   makes every host 2 key red together (the key `path`).
 *   The `latched ||` part of the again guard in the click handler is an untested belt: removing it is equivalent in both hosts (a sent
 *   Add again closes the panel on host 2 / pops the page on host 1, so no second click reaches the handler with the latch set).
 * Deliberate breaks (#802): scripts/pins-renewkeys/breaks-a.mjs. */
import { aKit } from '../pins-s11/a-kit.mjs';

const ANN = '4JsLSmAF4yp3j1T5gcrAkiFF2fYJSe4XM7rJBngtPmPUw';   // R: the routing address C# gives (45 characters)
const TYPED = 'x' + ANN;                                        // what the user typed: not the same text as R
const NEW = '3Tb8NcWq1mWc7NhY5vLbE3dPjx9TsGuA6rKeHnB2wQ7Vy';    // an address that is not a contact
const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const GROUP = 'Alice is in a group. Leave the group before you add this contact again.';
const SHORT = ANN.slice(0, 6) + '…' + ANN.slice(-6);
const LINE = (who) => 'Use this when messages with ' + who + ' do not arrive.';
const REQ = (a) => 'ixian:request:' + a;
const VARIANTS = {   // [the arguments after `checked`]: what is NOT the offer word
  'four arguments': null, 'five arguments': [''], 'AddAgain': ['', 'AddAgain'], 'trailing space': ['', 'addagain '], 'leading space': ['', ' addagain'],
  'ADDAGAIN': ['', 'ADDAGAIN'], 'addagain,x': ['', 'addagain,x'], 'one': ['', '1'], 'true': ['', 'true'], 'empty word': ['', ''], 'photo and no word': [PHOTO],
};
const NICKS = [['dollarAmp', '$&x'], ['dollarMix', "$1 $` $'"], ['brace', '{name}'], ['html', '<b>x</b>']];

/* the dev shell */
const DEV_NAME = 'addagain';
const DEV_LABEL = 'Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)';
const DEV_OTHERS = ['mediaautoword', 'mediasettings', 'mediaresend', 'memcollect', 'cachetrim', 'invskipblock', 'unobservedlimit', 'netpause', 'openfail', 'pushrow', 'agentlook', 'agentformat', 'agentfield', 'everythread', 'agentthreads', 'phonefont', 'seennow', 'agentwork', 'albumgeo', 'avatarheal'];   // honesttick re-base: the tenth row `openfail` is one of the others; train7 re-base: the eleventh `pushrow` of fixb7 too (the key names ninth / nineRows stay)
const BOOT_MS = 60000, STEP_MS = 10000;

export default async function (h) {
  const { ok, sleep, root, join, readFileSync, JSDOM, VirtualConsole } = h;
  const K = aKit(h);
  const T = '★ renewkeys ';
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const row = (id, text, keys) => ok(F(keys).length === 0, T + id + ' ' + text + ' — failing: ' + JSON.stringify(F(keys)));
  const until = async (cond, ms = 4000) => {
    const t0 = Date.now();
    for (;;) {
      let v = false;
      try { v = !!cond(); } catch (e) { v = false; }
      if (v) return true;
      if (Date.now() - t0 > ms) return false;
      await sleep(20);
    }
  };

  /* the card of a host: the elements of createAddContact, found by their class names */
  const cardOf = (scope) => {
    const q = (sel) => scope.querySelector(sel);
    const known = q('.c-contacts-add__known:not(.c-contacts-add__again)'), again = q('.c-contacts-add__again');
    return {
      group: q('.c-contacts-add__group'), input: q('.c-contacts-add__input'), scan: q('.c-contacts-add__scan'), send: q('.c-contacts-add__submit'),
      err: q('.c-contacts-add__error'), known, again,
      viewBtn: known && known.querySelector('.c-contacts-add__known-btn'),
      againText: again && again.querySelector('.c-contacts-add__known-text'), againBtn: again && again.querySelector('.c-contacts-add__known-btn'),
    };
  };
  const snap = (c) => ({
    knownShown: !!c.known && !c.known.hidden,
    view: !!c.viewBtn && !c.viewBtn.hidden && c.viewBtn.textContent.trim() === 'View contact',
    againShown: !!c.again && !c.again.hidden,
    role: c.again ? c.again.getAttribute('role') : null,
    label: c.againBtn ? c.againBtn.textContent.trim() : null,
    line: c.againText ? c.againText.textContent : null,
    inCard: !!c.group && !!c.again && c.group.contains(c.again) && c.again.previousElementSibling === c.known,
    sendDisabled: !!c.send && c.send.disabled,
  });
  const usable = (c) => !!c.againBtn && !c.againBtn.disabled && c.againBtn.dataset.loading === undefined && !c.againBtn.hasAttribute('aria-busy')
    && !c.input.disabled && !c.scan.disabled && !c.viewBtn.disabled;
  const inflight = (c) => !!c.againBtn && c.againBtn.dataset.loading !== undefined && c.againBtn.disabled && c.input.disabled
    && !!c.scan && c.scan.disabled && !!c.viewBtn && c.viewBtn.disabled;   // in flight: the field, Scan, View contact and the button are all disabled
  const requests = (s, n0) => s.sent.slice(n0);

  /* what both hosts share: the answers C# gives and the clicks of the user; `type` fills the field and waits for the check */
  async function common(s, c, type) {
    const r = {};
    const W = s.W;
    const offered = (nick = 'Alice') => s.push('onKnownAddress', 'contact', ANN, nick, TYPED, '', 'addagain');
    await type(TYPED);

    /* a2: every answer that is not the offer word shows no row — each right after an offered answer that shows it */
    r.variants = {};
    const probe = async (name, push) => {
      offered();
      await sleep(40);
      const control = !c.again.hidden;
      push();
      await sleep(40);
      r.variants[name] = { control, hidden: c.again.hidden, known: !c.known.hidden };
    };
    for (const [name, rest] of Object.entries(VARIANTS)) {
      await probe(name, () => (rest === null ? s.push('onKnownAddress', 'contact', ANN, 'Alice', TYPED) : s.push('onKnownAddress', 'contact', ANN, 'Alice', TYPED, ...rest)));
    }
    await probe('self and the word', () => s.push('onKnownAddress', 'self', '', '', TYPED, '', 'addagain'));
    await probe('no address and the word', () => s.push('onKnownAddress', 'contact', '', 'Alice', TYPED, '', 'addagain'));

    /* a3: the nick is text only */
    r.lines = {};
    for (const [k, nick] of NICKS) {
      offered(nick);
      await sleep(40);
      r.lines[k] = { text: c.againText.textContent, want: LINE(nick), kids: c.againText.children.length };
    }
    offered('');
    await sleep(40);
    r.lines.none = { text: c.againText.textContent, want: LINE(SHORT), kids: c.againText.children.length };
    offered(ANN);   // the stored name IS the address: the line shows the short address, never the long one
    await sleep(40);
    r.lines.same = { text: c.againText.textContent, want: LINE(SHORT), kids: c.againText.children.length };

    /* a1: the offered card */
    offered('Alice');
    await sleep(60);
    r.snap = snap(c);

    /* a5: the Send guard of a known address */
    const g0 = s.sent.length;
    c.send.click();
    c.send.dispatchEvent(new W.MouseEvent('click', { bubbles: true }));
    c.input.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await sleep(100);
    r.guard = { disabled: c.send.disabled, sent: requests(s, g0) };

    /* a4: one click — and until it, the card has sent no request of its own (an offer never sends; only the click does) */
    r.reqBefore = s.sent.filter((x) => /^ixian:request:/.test(x)).length;
    const k0 = s.sent.length;
    c.againBtn.click();
    await until(() => s.sent.length > k0, 3000);
    await sleep(100);
    r.click = { msgs: requests(s, k0), inflight: inflight(c) };
    const k1 = s.sent.length;
    c.againBtn.click();
    c.againBtn.dispatchEvent(new W.MouseEvent('click', { bubbles: true }));
    c.input.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await sleep(100);
    r.second = { sent: requests(s, k1), inflight: inflight(c) };

    /* a6: the quiet answer */
    s.push('onRequestResult', '0', '');
    await sleep(100);
    r.quiet = { errHidden: c.err.hidden, errText: c.err.textContent, usable: usable(c), againShown: !c.again.hidden, knownShown: !c.known.hidden, focusBack: W.document.activeElement === c.againBtn };
    const k2 = s.sent.length;
    c.againBtn.click();
    await until(() => s.sent.length > k2, 3000);
    await sleep(80);
    r.again2 = requests(s, k2);
    s.push('onRequestResult', '0', GROUP);
    await sleep(100);
    r.group = { errShown: !c.err.hidden, errText: c.err.textContent, usable: usable(c), againHidden: c.again.hidden, knownShown: !c.known.hidden, sendDisabled: c.send.disabled,
      glyphFirst: !!c.err.firstElementChild && c.err.firstElementChild.classList.contains('c-contacts-add__error-glyph'), focusInput: W.document.activeElement === c.input };
    /* the refusal keeps the known answer: the Send guard still refuses the address (Send, a synthetic click and Enter send nothing) */
    const k4 = s.sent.length;
    c.send.click();
    c.send.dispatchEvent(new W.MouseEvent('click', { bubbles: true }));
    c.input.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await sleep(100);
    r.group.sent = requests(s, k4);
    /* the hidden Add again button, clicked by a program, sends nothing (the row is hidden: the handler returns) */
    const k5 = s.sent.length;
    c.againBtn.click();
    await sleep(100);
    r.group.hiddenClick = requests(s, k5);

    /* the control: the same quiet answer after a SEND click of an unknown address shows the default error line */
    await type(NEW);
    const k3 = s.sent.length;
    c.send.click();
    await until(() => s.sent.includes(REQ(NEW)), 3000);
    s.push('onRequestResult', '0', '');
    await sleep(100);
    r.control = { sent: requests(s, k3), errShown: !c.err.hidden, errText: c.err.textContent };

    /* back to the known card for the tail of the host */
    await type(TYPED);
    offered('Alice');
    await sleep(60);
    return r;
  }

  const typeIn = (s, c) => async (v) => {
    const n0 = s.sent.length;
    c.input.value = v;
    c.input.dispatchEvent(new s.W.Event('input', { bubbles: true }));
    await until(() => s.sent.slice(n0).includes('ixian:checkAddress:' + v), 3000);
  };

  /* ───────────── host 1: contact_new.html ───────────── */
  const r1 = {};
  const errs = [];
  let s1 = null;
  try {
    s1 = await K.boot('contact_new.html', { wait: 1200 });
    const c = cardOf(s1.d);
    r1.found = !!c.input && !!c.known && !!c.again && !!c.againBtn && !!c.againText && !!c.send && !!c.err;
    Object.assign(r1, await common(s1, c, typeIn(s1, c)));
    r1.noErr = K.noErr(s1.errs) || JSON.stringify(s1.errs);
  } catch (e) { r1.threw = String(e && e.message); }
  finally { if (s1 && s1.close) s1.close(); }

  /* ───────────── host 1 again, the 6 s guard on a fast clock ───────────── */
  const r1b = {};
  let s1b = null;
  try {
    s1b = await K.boot('contact_new.html', { wait: 1200, timeScale: 20 });
    const c = cardOf(s1b.d);
    const type = typeIn(s1b, c);
    await type(NEW);
    c.send.click();
    r1b.controlFired = await until(() => !c.err.hidden && c.err.textContent.length > 0, 3000);
    await type(TYPED);
    s1b.push('onKnownAddress', 'contact', ANN, 'Alice', TYPED, '', 'addagain');
    await sleep(60);
    const n0 = s1b.sent.length;
    c.againBtn.click();
    await until(() => s1b.sent.length > n0, 3000);
    await sleep(1500);
    r1b.after = { msgs: requests(s1b, n0), errHidden: c.err.hidden, inflight: inflight(c) };
    r1b.noErr = K.noErr(s1b.errs) || JSON.stringify(s1b.errs);
  } catch (e) { r1b.threw = String(e && e.message); }
  finally { if (s1b && s1b.close) s1b.close(); }

  /* ───────────── host 2: the contacts takeover of the home shell ───────────── */
  const r2 = {};
  let s2 = null;
  try {
    s2 = await K.boot('index.html', { wait: 1200 });
    const { d } = s2;
    s2.push('addContact', ANN, 'Ann', PHOTO, 'false', '0', 'contact', '');
    await sleep(200);
    const fab = d.getElementById('fab');
    if (fab) fab.click();
    let action = null;
    await until(() => (action = [...d.querySelectorAll('.c-contacts .c-contacts__action')].find((x) => /Add contact/.test(x.textContent || ''))), 4000);
    if (action) action.click();
    let enter = null;
    await until(() => (enter = d.querySelector('.c-sheet--add-contact .c-contacts-addsheet__item[data-kind="enter"]')), 4000);
    if (enter) enter.click();
    let panel = null;
    await until(() => (panel = d.querySelector('.contacts-takeover .c-contacts-add')), 4000);
    r2.path = !!fab && !!action && !!enter && !!panel;
    const c = cardOf(panel);
    r2.found = !!c.input && !!c.known && !!c.again && !!c.againBtn && !!c.againText && !!c.send && !!c.err;
    Object.assign(r2, await common(s2, c, typeIn(s2, c)));
    /* the last click: a sent request closes the add panel */
    const n0 = s2.sent.length;
    c.againBtn.click();
    await until(() => s2.sent.length > n0, 3000);
    const reqs = requests(s2, n0);
    s2.push('onRequestResult', '1', '');
    r2.closed = await until(() => !d.querySelector('.contacts-takeover .c-contacts-add'), 3000);
    await sleep(100);
    r2.tail = { reqs, afterClose: requests(s2, n0 + reqs.length).filter((v) => !/^ixian:(?:tab:tab1|homeoverlay:0|coverpainted)$/.test(v)) };   // pages1: a sent request ends on the Chats list, that tells C# its tab
    r2.noErr = K.noErr(s2.errs) || JSON.stringify(s2.errs);
  } catch (e) { r2.threw = String(e && e.message); }
  finally { if (s2 && s2.close) s2.close(); }

  /* ───────────── the dev shell ───────────── */
  const e1 = {}, e2 = {}, e3 = {}, e4 = {};
  const devErrs = [], devSent = [];
  let dom = null;
  try {
    const html = join(root, 'Spixi/Resources/Raw/html/dev.html');
    const vc = new VirtualConsole();
    vc.on('jsdomError', (e) => { const m = String(e.message); if (!/navigation|Not implemented|Could not parse CSS/i.test(m)) devErrs.push(m); });
    dom = new JSDOM(readFileSync(html, 'utf8'), {
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + html, virtualConsole: vc,
      beforeParse(w) {
        w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
        try { w.HTMLCanvasElement.prototype.getContext = () => null; } catch (e) { /* none */ }
        w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
        w.Element.prototype.scrollIntoView = function () {};
        const sym = Object.getOwnPropertySymbols(w.location).find((x) => x.description === 'impl');
        const impl = sym ? w.location[sym] : null;
        if (impl) Object.defineProperty(impl, 'href', { configurable: true, get() { return 'file://' + html; }, set(v) { const x = String(v); if (/^ixian:/.test(x)) devSent.push(x); } });
      },
    });
    const W = dom.window, d = W.document;
    const ready = await until(() => typeof W.executeUiCommand === 'function' && typeof W.setFlagsDevSafety === 'function'
      && d.querySelector('#dev-root .c-settings__body') && devSent.includes('ixian:onload'), BOOT_MS);
    const b64 = (x) => Buffer.from(String(x), 'utf8').toString('base64');
    const push = (fn, ...a) => W.executeUiCommand(W[fn], ...a.map((x) => (x == null ? null : b64(x))));
    const btn = (n) => d.querySelector('.c-dev-flags [data-flag="' + n + '"]');
    const state = (n) => { const b = btn(n); return b ? b.getAttribute('aria-checked') : 'absent'; };
    const SAFE = '1,0,1,1,0,1';
    const NINE = '1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1';   // twenty-one digits (the last: albumgeo, avatarheal); honesttick re-base: ten digits, addagain is still the 9th; train7 re-base: eleven digits (the name kept)
    if (!ready) {
      for (const o of [e1, e2, e3, e4]) o.boot = 'the dev shell did not boot within ' + BOOT_MS + ' ms';
    } else {
      push('setCaps', 'sendlog'); push('setFlashDev', '1,1,1'); push('setFlagsDev', '1,1,1,1');
      push('setFlagsDevS20', '1'); push('setFlagsDevS20G', '1'); push('setFlagsDevV1', '1,1');
      await until(() => btn('v1hints'), STEP_MS);

      /* a13: each bad second argument after a good one shows no table row */
      const bad = {};
      for (const w of ['1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1', '1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1', '1,1,1,1,1,1,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1', '1,1,1,1,1,1,1,1,x,1,1,1,1,1,1,1,1,1,1,1,1', '1,1,1,1,1,1,1,,1,1,1,1,1,1,1,1,1,1,1,1,1', '', null]) {   // train7 re-base: ten and twelve values, a bad value among eleven
        push('setFlagsDevSafety', SAFE, NINE);
        const shown = await until(() => btn(DEV_NAME), STEP_MS);
        push('setFlagsDevSafety', SAFE, w);
        const gone = await until(() => btn(DEV_NAME) === null && DEV_OTHERS.every((n) => btn(n) === null) && btn('winappmarker'), STEP_MS);
        bad[JSON.stringify(w)] = shown && gone;
      }
      e4.noRow = Object.values(bad).every(Boolean) || JSON.stringify(bad);

      /* a10 / a11 */
      push('setFlagsDevSafety', SAFE, '1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1');
      e1.row = await until(() => btn(DEV_NAME), STEP_MS);
      const all = [...d.querySelectorAll('.c-dev-flags [data-flag]')].map((b) => b.dataset.flag);
      /* honesttick re-base: addagain is the ninth of ten (openfail is the last), still right after netpause */
      /* train7 re-base: addagain is the ninth of eleven (openfail, then pushrow of fixb7 follow), still right after netpause */
      e1.ninth = all.slice(-15).join() === ['unobservedlimit', 'netpause', DEV_NAME, 'openfail', 'pushrow', 'agentlook', 'agentformat', 'agentfield', 'everythread', 'agentthreads', 'phonefont', 'seennow', 'agentwork', 'albumgeo', 'avatarheal'].join();
      e1.nineRows = DEV_OTHERS.concat([DEV_NAME]).every((n) => all.includes(n)) && all.filter((n) => DEV_OTHERS.concat([DEV_NAME]).includes(n)).length === 21;
      const b = btn(DEV_NAME);
      const rowEl = b && b.closest('[data-row="switch"]');
      const l = rowEl && rowEl.querySelector('.c-settings__row-label');
      e1.label = !!l && l.textContent === DEV_LABEL;
      e1.aria = !!b && b.getAttribute('aria-label') === DEV_LABEL;
      e1.switch = !!b && b.getAttribute('role') === 'switch' && b.type === 'button';
      e2.ninthOff = state(DEV_NAME) === 'false' && DEV_OTHERS.every((n) => state(n) === 'true');
      push('setFlagsDevSafety', SAFE, '0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0');
      await until(() => state(DEV_NAME) === 'true', STEP_MS);
      e2.ninthOn = state(DEV_NAME) === 'true' && DEV_OTHERS.every((n) => state(n) === 'false');

      /* a12: from false, tap twice */
      push('setFlagsDevSafety', SAFE, '1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1');
      await until(() => state(DEV_NAME) === 'false', STEP_MS);
      const taps = [];
      for (const want of ['1', '0']) {
        const x = btn(DEV_NAME);
        if (!x) { taps.push('missing'); break; }
        const n0 = devSent.length;
        x.click();
        const flipped = x.getAttribute('aria-checked') === String(want === '1');
        const came = await until(() => devSent.length > n0, STEP_MS);
        await sleep(30);
        const got = devSent.slice(n0);
        if (!came) taps.push(want + ':no send within ' + STEP_MS + ' ms');
        else if (!(flipped && got.length === 1 && got[0] === 'ixian:devflash:' + DEV_NAME + ':' + want)) taps.push(want + ':' + JSON.stringify({ flipped, got }));
      }
      e3.sendsItsVerb = taps.length === 0 || taps.join(' ');
    }
  } catch (e) {
    for (const o of [e1, e2, e3, e4]) if (!Object.keys(o).length) o.threw = String(e && e.message);
  } finally {
    try { if (dom) dom.window.close(); } catch (e) { /* none */ }
  }

  /* ───────────── the rows ───────────── */
  const s = r1.snap || {};
  const bad = Object.entries(r1.variants || {});
  /* the English fallbacks of the shared component (`strings.addAgain || '...'`): the built shell loads its strings, so a run never reaches them; they are read as text and must be the English strings */
  const shellSrc = readFileSync(join(root, 'src/components/contacts-shell.js'), 'utf8');
  const en = JSON.parse(readFileSync(join(root, 'src/strings/en-us.json'), 'utf8'));
  const fb = (key) => { const at = shellSrc.indexOf('strings.' + key + " || '"); if (at < 0 || shellSrc.indexOf('strings.' + key + " || '", at + 1) >= 0) return null; const from = at + ('strings.' + key + " || '").length; return shellSrc.slice(from, shellSrc.indexOf("'", from)); };
  row('a1', 'host 1 (contact_new.html): onKnownAddress with the 6th argument `addagain` → the known row keeps "View contact" and the next row, in the same card, shows an "Add again" button and the line for Alice; Send stays disabled; the component\'s English fallbacks are the English strings', {
    ran: !r1.threw && r1.found === true, known: s.knownShown === true, view: s.view === true, again: s.againShown === true, label: s.label === 'Add again',
    line: s.line === LINE('Alice'), inCard: s.inCard === true, sendDisabled: s.sendDisabled === true, status: s.role === 'status',
    fallbackLabel: fb('addAgain') === 'Add again' && fb('addAgain') === en.addAgain,
    fallbackLine: fb('addAgainLine') === 'Use this when messages with {name} do not arrive.' && fb('addAgainLine') === en.addAgainLine,
  });
  row('a2', 'host 1: no 6th argument (four and five arguments) and every other word (AddAgain, "addagain ", " addagain", ADDAGAIN, addagain,x, 1, true, empty), a self answer and an empty address → no Add again row, each straight after an offered answer that showed it', {
    ran: !r1.threw && bad.length === Object.keys(VARIANTS).length + 2,
    control: bad.length > 0 && bad.every(([, v]) => v.control === true),
    hidden: bad.length > 0 && bad.every(([, v]) => v.hidden === true),
    knownKept: bad.filter(([k]) => !/^(?:self|no address)/.test(k)).every(([, v]) => v.known === true),
  });
  const ln = r1.lines || {};
  row('a3', 'host 1: the nick reaches the line as text only ($&x, a $-mix and {name} literal; <b>x</b> makes no element); no nick, or the address as the nick → the short address', {
    ran: !r1.threw && Object.keys(ln).length === NICKS.length + 2,
    ...Object.fromEntries(Object.entries(ln).map(([k, v]) => [k, v.text === v.want && v.kids === 0])),
  });
  const ck = r1.click || {};
  row('a4', 'host 1: ONE click on "Add again" → exactly one message, `ixian:request:` + the address C# gave (not the typed text), the button in flight, the field disabled; a second click, a synthetic click and Enter send nothing; before the first click the card sent no ixian:request: at all (offers, variants, the Send guard)', {
    ran: !r1.threw && !!r1.click,
    oneMessage: Array.isArray(ck.msgs) && ck.msgs.length === 1,
    exactVerb: Array.isArray(ck.msgs) && ck.msgs[0] === REQ(ANN),
    notTyped: Array.isArray(ck.msgs) && !ck.msgs.includes(REQ(TYPED)) && TYPED !== ANN,
    inflight: ck.inflight === true,
    secondClick: !!r1.second && r1.second.sent.length === 0 && r1.second.inflight === true,
    noAutoSend: r1.reqBefore === 0,
  });
  row('a5', 'host 1: with the known row up the Send button is disabled; a click on it and Enter in the field send nothing', {
    ran: !r1.threw && !!r1.guard, disabled: !!r1.guard && r1.guard.disabled === true, nothingSent: !!r1.guard && r1.guard.sent.length === 0,
  });
  const q = r1.quiet || {}, g = r1.group || {}, cc = r1.control || {};
  row('a6', 'host 1: onRequestResult("0","") → no error line, the Add again button usable again and focused, the field, Scan and View contact enabled again, a click on the button sends the request message again (the button latch only; whether C# would run it again is the csh tests); ("0", <group text>) shows the text, hides the Add again row, KEEPS the known row and the disabled Send, and Send / Enter send nothing; the control (a Send of an unknown address, the same answer) shows the default error line', {
    ran: !r1.threw && !!r1.quiet,
    noErrorLine: q.errHidden === true && q.errText === '',
    focusBack: q.focusBack === true,
    usableAgain: q.usable === true && q.againShown === true && q.knownShown === true,
    clickAgain: Array.isArray(r1.again2) && r1.again2.length === 1 && r1.again2[0] === REQ(ANN),
    groupText: g.errShown === true && g.errText === GROUP,
    groupUsable: g.usable === true,
    groupAgainHidden: g.againHidden === true, groupKnownKept: g.knownShown === true, groupSendDisabled: g.sendDisabled === true,
    groupNothingSent: Array.isArray(g.sent) && g.sent.length === 0,
    groupHiddenClick: Array.isArray(g.hiddenClick) && g.hiddenClick.length === 0,
    groupGlyphFirst: g.glyphFirst === true,
    groupFocusInput: g.focusInput === true,
    controlSent: Array.isArray(cc.sent) && cc.sent[0] === REQ(NEW),
    controlShowsError: cc.errShown === true && typeof cc.errText === 'string' && cc.errText.length > 0 && cc.errText !== GROUP,
  });
  row('a7', 'host 1: no 6 s timer after an Add again click (every setTimeout of 1 s or more 20 times sooner): the control Send shows the shell\'s guard error; 1.5 s after the Add again click there is no error line and the button is still in flight', {
    ran: !r1b.threw && !!r1b.after, controlFired: r1b.controlFired === true,
    oneRequest: !!r1b.after && r1b.after.msgs.length === 1 && r1b.after.msgs[0] === REQ(ANN),
    noErrorLine: !!r1b.after && r1b.after.errHidden === true, stillInFlight: !!r1b.after && r1b.after.inflight === true,
  });
  const s2s = r2.snap || {}, bad2 = Object.entries(r2.variants || {}), ln2 = r2.lines || {};
  row('a8', 'host 2 (the home shell, the contacts takeover): the same offer (View contact and Add again in one card), the same no-offer rows, the same line rules', {
    path: r2.path === true, ran: !r2.threw && r2.found === true,
    known: s2s.knownShown === true, view: s2s.view === true, again: s2s.againShown === true, label: s2s.label === 'Add again', line: s2s.line === LINE('Alice'),
    inCard: s2s.inCard === true, sendDisabled: s2s.sendDisabled === true, status: s2s.role === 'status',
    variantsRan: bad2.length === Object.keys(VARIANTS).length + 2, variantControl: bad2.length > 0 && bad2.every(([, v]) => v.control === true),
    variantsHidden: bad2.length > 0 && bad2.every(([, v]) => v.hidden === true),
    lines: Object.keys(ln2).length === NICKS.length + 2 && Object.values(ln2).every((v) => v.text === v.want && v.kids === 0),
  });
  const ck2 = r2.click || {}, q2 = r2.quiet || {}, g2 = r2.group || {}, c2 = r2.control || {}, t2 = r2.tail || {};
  row('a9', 'host 2: the click sends exactly `ixian:request:` + the address (a second click nothing; Send disabled and Enter send nothing); ("0","") is quiet and the button usable; ("0", <group text>) shows the text, hides the row and keeps the known row with Send refusing; before the first click no request was sent; the control Send shows the default error; ("1","") closes the add panel', {
    path: r2.path === true, ran: !r2.threw && !!r2.click,
    oneMessage: Array.isArray(ck2.msgs) && ck2.msgs.length === 1 && ck2.msgs[0] === REQ(ANN), inflight: ck2.inflight === true,
    secondClick: !!r2.second && r2.second.sent.length === 0, guard: !!r2.guard && r2.guard.disabled === true && r2.guard.sent.length === 0,
    quiet: q2.errHidden === true && q2.errText === '' && q2.usable === true && q2.focusBack === true, clickAgain: Array.isArray(r2.again2) && r2.again2.length === 1 && r2.again2[0] === REQ(ANN),
    groupText: g2.errShown === true && g2.errText === GROUP, controlError: c2.errShown === true && typeof c2.errText === 'string' && c2.errText.length > 0 && c2.errText !== GROUP,
    noAutoSend: r2.reqBefore === 0,
    groupGlyphFirst: g2.glyphFirst === true, groupFocusInput: g2.focusInput === true,
    groupKept: g2.againHidden === true && g2.knownShown === true && g2.sendDisabled === true && Array.isArray(g2.sent) && g2.sent.length === 0
      && Array.isArray(g2.hiddenClick) && g2.hiddenClick.length === 0,
    lastClick: Array.isArray(t2.reqs) && t2.reqs.length === 1 && t2.reqs[0] === REQ(ANN),
    panelClosed: r2.closed === true, nothingMore: Array.isArray(t2.afterClose) && t2.afterClose.length === 0,
  });
  row('a10', 'the BUILT dev shell: a ten-digit second argument of setFlagsDevSafety shows the row `addagain` as the ninth table row (after netpause, before openfail), a switch button whose label and aria-label are the fixed label naming flagAddAgain', {
    row: e1.row === true, ninth: e1.ninth === true, nineRows: e1.nineRows === true, label: e1.label === true, aria: e1.aria === true, switch: e1.switch === true,
  });
  row('a11', 'the BUILT dev shell: the row\'s state is the 9th value of the second argument, and only it', { ninthOff: e2.ninthOff === true, ninthOn: e2.ninthOn === true });
  row('a12', 'the BUILT dev shell: a tap flips the row at once and sends exactly ONE ixian:devflash:addagain:<1|0>; the second tap the other', { sendsItsVerb: e3.sendsItsVerb === true });
  row('a13', 'the BUILT dev shell: a second argument with nine or eleven values, a value other than 0 | 1, an empty value, "" or none shows no row of the table', { noRow: e4.noRow === true });
  row('a14', 'no page error in the three built-shell runs (contact_new.html twice, index.html) and the dev shell; none thrown by the harness', {
    host1: !r1.threw && r1.noErr === true, timer: !r1b.threw && r1b.noErr === true, host2: !r2.threw && r2.noErr === true,
    dev: devErrs.length === 0 && !e1.threw && !e2.threw && !e3.threw && !e4.threw,
  });
}
