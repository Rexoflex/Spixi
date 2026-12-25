/* ==== revfix2 b-shell — the keys stay in the lock page (BEHAVIOUR on the BUILT lock.html, jsdom) ====
 *   s1 desktop: the password field has the focus at boot with no click; again when the window gets the focus with nothing focused; when a form that
 *      was held behind the spinner shows (the Mac after Touch ID); and when a wrong password gives the field back.
 *   s2 Tab and Shift+Tab go round the lock's own controls, 12 steps each way, never outside `.c-lock`; every Tab is held (default prevented);
 *      a hidden control is skipped (the app lock has no hatch and no Cancel); while the form is in flight (controls disabled) a Tab stays too.
 *   s3 desktop: Enter sends nothing while it is down (nor on repeats) and ONE verb when it is released, from the field, Unlock and Cancel; a release
 *      sends nothing when the focus moved in between, or when the key went down elsewhere. A send = one navigation that jsdom refuses (counted; the
 *      verb itself is not read: the bridge pins hold it).
 *   s4 phone: no focus by itself; Enter sends on the key press, as before.
 *   s5 an open sheet keeps its own trap: a Tab there never goes to the lock's field (no break: the sheet's own focus rule in overlay.js holds it too).
 * LIMITS (#1735): jsdom moves no focus on Tab by itself, so "never leaves" = our handler holds the key and picks a control; the real browser order is
 *   measured by hand in Chromium (b-shell-render.mjs). The WebView host (who gives this page the focus) is C# and the walk.
 * Deliberate breaks (#802): scripts/pins-revfix2/breaks.mjs. */
import { pathToFileURL } from 'node:url';

export default async function (h) {
  const { ok, root, JSDOM, VirtualConsole, readFileSync, join, sleep } = h;
  const T = '★ revfix2 ';
  const file = process.env.REVFIX2_LOCK || join(root, 'Spixi/Resources/Raw/html/lock.html');
  const row = (id, text, keys) => { const bad = Object.entries(keys).filter(([, v]) => v !== true).map(([k]) => k); return ok(bad.length === 0, T + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const UA = { desktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/129.0', phone: 'Mozilla/5.0 (Linux; Android 14) Chrome/129.0 Mobile' };
  const html = (pending) => readFileSync(file, 'utf8').replaceAll('*SL{LockAuthPending}', pending).replaceAll('*SL{language-code}', 'en-us').replaceAll('*SL{SpixiThemeName}', 'dark').replace(/\*SL\{[^}]*\}/g, '0');
  async function open(kind, pending = '0') {
    let sent = 0;
    const vc = new VirtualConsole();
    // the bridge sends by a navigation to ixian:…, which jsdom does not do: it reports the address it did not go to
    vc.on('jsdomError', (e) => { if (/navigation/i.test(e.message)) sent++; });
    const dom = new JSDOM(html(pending), { url: pathToFileURL(file).href, runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, userAgent: UA[kind], virtualConsole: vc,
      beforeParse(w) {
        Object.defineProperty(w.navigator, 'userAgent', { value: UA[kind], configurable: true });
        w.matchMedia = w.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
      } });
    const w = dom.window;
    for (let i = 0; i < 100 && !w.document.querySelector('.c-lock'); i++) await sleep(20);
    const d = w.document, el = d.querySelector('.c-lock');
    if (!el) return null;
    /* the send seam: the wrong-password path is a native alert, so what the page shows of a send is its latch (the field is disabled) */
    const inflight = () => el.querySelector('input').disabled;
    const key = (target, type, k, extra = {}) => { const e = new w.KeyboardEvent(type, { key: k, bubbles: true, cancelable: true, ...extra }); target.dispatchEvent(e); return e; };
    return { w, d, el, input: el.querySelector('input'), unlock: [...el.querySelectorAll('button')].find((b) => /unlock/i.test(b.textContent) && !b.classList.contains('c-lock__hatch')), inflight, key, sent: async () => { await sleep(200); return sent; }, close: () => w.close() };
  }

  const p = await open('desktop');
  if (!p) { row('s1', 'the built lock page did not start', { boot: false }); return; }
  const s1 = { atBoot: p.d.activeElement === p.input };
  p.input.blur();
  s1.blurred = p.d.activeElement === p.d.body;
  p.w.dispatchEvent(new p.w.Event('focus'));
  s1.onWindowFocus = p.d.activeElement === p.input;
  const t = await open('desktop', '1');
  s1.held = t.d.activeElement === t.d.body;
  t.w.setAuthPending('False'); await sleep(20);
  s1.whenShown = t.d.activeElement === t.input;
  t.input.value = 'wrong'; t.input.blur(); t.unlock.click();   // a browser takes the focus from a disabled field; jsdom does not
  for (let i = 0; i < 120 && t.inflight(); i++) await sleep(20);
  s1.secondTry = !t.inflight() && t.d.activeElement === t.input;
  t.close();
  row('s1', 'desktop: the lock\'s field has the caret with no click', s1);

  const walk = (q, shift) => {
    const seen = new Set(); let held = true, inside = true;
    for (let i = 0; i < 12; i++) {
      const e = q.key(q.d.activeElement, 'keydown', 'Tab', { shiftKey: shift });
      held = held && e.defaultPrevented; inside = inside && q.el.contains(q.d.activeElement) && !q.d.activeElement.closest('[hidden]'); seen.add(q.d.activeElement);
    }
    return { held, inside, n: seen.size };
  };
  const f = walk(p, false), b = walk(p, true);
  p.w.setAppLock('True');
  const hatch = p.el.querySelector('.c-lock__hatch');
  const g = walk(p, false);
  p.input.value = 'a password'; p.unlock.click();
  p.d.activeElement.blur?.();
  const busy = p.key(p.d.body, 'keydown', 'Tab');
  row('s2', 'Tab never leaves the lock\'s own controls, forward, backward, without the hidden ones and while it is busy', {
    forward: f.held && f.inside && f.n === 4, backward: b.held && b.inside && b.n === 4,
    appLock: hatch.hidden && g.held && g.inside && g.n === 3,
    busy: p.inflight() && busy.defaultPrevented && !p.d.activeElement.disabled,
  });
  p.close();

  const s3 = {};
  for (const from of ['input', 'unlock']) {
    const q = await open('desktop');
    q.input.value = 'a password'; q[from].focus();
    const n = await q.sent(), e = q.key(q[from], 'keydown', 'Enter'); q.key(q[from], 'keydown', 'Enter', { repeat: true });
    s3[from + 'Down'] = e.defaultPrevented && !q.inflight() && (await q.sent()) === n;
    q.key(q[from], 'keyup', 'Enter');
    s3[from + 'Up'] = q.inflight() && (await q.sent()) === n + 1;
    q.close();
  }
  const q2 = await open('desktop');
  q2.w.setJustConfirm('True');
  const cancel = [...q2.el.querySelectorAll('.c-lock__tail button')].pop(), n2 = await q2.sent();
  cancel.focus(); const ce = q2.key(cancel, 'keydown', 'Enter');
  s3.cancelDown = !cancel.hidden && ce.defaultPrevented && (await q2.sent()) === n2;
  q2.key(cancel, 'keyup', 'Enter');
  s3.cancelUp = (await q2.sent()) === n2 + 1 && !q2.inflight();
  q2.input.value = 'a password'; q2.input.focus(); q2.key(q2.input, 'keydown', 'Enter'); q2.unlock.focus(); q2.key(q2.unlock, 'keyup', 'Enter');
  s3.movedAway = !q2.inflight() && (await q2.sent()) === n2 + 1;
  q2.close();
  const q3 = await open('desktop');
  q3.input.value = 'a password'; q3.key(q3.input, 'keyup', 'Enter');
  s3.strayUp = !q3.inflight();   // the Enter that closed a native alert
  q3.close();
  row('s3', 'desktop: Enter unlocks when it is released, never while it is down', s3);

  const m = await open('phone');
  const s4 = { noFocus: m.d.activeElement === m.d.body };
  m.input.value = 'a password'; m.key(m.input, 'keydown', 'Enter');
  s4.enter = m.inflight();
  m.close();
  row('s4', 'phone: no keyboard by itself, Enter as before', s4);

  const o = await open('desktop');
  o.el.querySelector('.c-lock__hatch').click();
  await sleep(50);
  const sheet = o.d.querySelector('.c-lock__way');
  for (let i = 0; i < 3; i++) o.key(o.d.activeElement, 'keydown', 'Tab');
  o.w.dispatchEvent(new o.w.Event('focus'));
  row('s5', 'an open sheet keeps the keys', { open: !!sheet, inSheet: !!sheet && sheet.contains(o.d.activeElement) });
  o.close();
}
