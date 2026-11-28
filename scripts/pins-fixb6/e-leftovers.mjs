/* ==== The two pin rows owed by the "Protect your account" step: a held Enter and the iPhone reveal guard ====
 * LIMITS (#1735): jsdom has no layout and no real key repeat. Both rows run the BUILT intro.html (launch.html + the bundle's
 * launch-shell.js) in jsdom; a held key is modelled as the SAME key event with `repeat: true` (what a hardware keyboard sends
 * for every repeat after the first), the rects of row (2) are stubbed by hand and `scrollIntoView` is a recording stub.
 * Not shown: a real keyboard, a real viewport, that the focus move of launch.html (`nextField`) itself ignores repeats
 * (it does not: only the submit and the step change are held back here).
 * Rows:
 *   (1) a held Enter never runs the main button: on the nickname field a repeat Enter does not leave step 1 and a plain Enter
 *       does; with both passwords filled, the plain Enter on the password moves the focus to the confirm field and the repeat
 *       Enters that follow (the same hold) send nothing; a plain Enter on the confirm field then sends ixian:create: once.
 *   (2) the iPhone reveal guard `if (!resizeModel) revealFocused()` (launch.html, the Enter move): on the Android UA the
 *       Enter move scrolls nothing (0 scrollIntoView calls) on the very rects where the iPhone UA scrolls once (the premise).
 * Deliberate breaks (#802; one token each, in a full copy): ① launch-shell.js `!e.repeat && !imeBusy(e) && !cta.disabled` →
 *   `!imeBusy(e) && !cta.disabled` (confirm field) → (1) red; ② the same on the nickname field (`!next.disabled`) → (1) red;
 *   ③ launch.html `if (!resizeModel) revealFocused();` → `revealFocused();` → (2) red. The pin reads the BUILT files: the break
 *   is made in the built copy (Spixi/Resources/Raw/html/spixi.bundle.js, intro.html). */
import { on1Kit, PHONE_UA } from '../pins-on1/kit.mjs';
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
export default async function (h) {
  const { ok, sleep } = h;
  const { boot } = on1Kit(h);
  const PW = 'correct horse 1';

  const toCreate = async (ua) => {
    const s = await boot({ ua, query: 'view=create' });
    const v = s.d.querySelector('[data-launch-view="create"]');
    const nick = v.querySelector('.c-launch__step[data-step="1"] input');
    s.typeIn(nick, 'Alex');
    return { s, v, nick };
  };
  const enter = (W, el, repeat) => el.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, repeat }));
  const created = (s) => s.sent.filter((c) => /^ixian:create:/.test(c)).length;

  let t = null;
  try {
    /* ---- (1) a held Enter never runs the main button ---- */
    t = await toCreate(PHONE_UA);
    {
      const { s, v, nick } = t;
      const { W, d } = s;
      nick.focus();
      enter(W, nick, true); await sleep(50);
      const heldStayed = v.dataset.createStep === '1';
      enter(W, nick, false); await sleep(50);
      const [pw, rp] = [...v.querySelectorAll('.c-launch__step[data-step="2"] .c-lock__input')];
      const plainWent = v.dataset.createStep === '2';
      s.typeIn(pw, PW); s.typeIn(rp, PW);
      pw.focus();
      enter(W, pw, false);
      const movedToConfirm = d.activeElement === rp;
      for (let i = 0; i < 3; i++) enter(W, d.activeElement, true);
      await sleep(50);
      const heldSent = created(s);
      enter(W, rp, false); await sleep(50);
      const r1 = { heldStayed, plainWent, movedToConfirm, heldSent, plainSent: created(s) };
      ok(r1.heldStayed && r1.plainWent && r1.movedToConfirm && r1.heldSent === 0 && r1.plainSent === 1 && s.errs.length === 0,
        'FIXB6 e1: a held Enter (repeat) on the nickname field does not leave step 1 and on the confirm field sends nothing, after the plain Enter that moved the focus there; a plain Enter does both once — ' + JSON.stringify(r1));
    }
    t.s.close(); t = null;

    /* ---- (2) the iPhone reveal guard on the Android UA ---- */
    const run = async (ua) => {
      const x = await toCreate(ua);
      const { s, v, nick } = x;
      const { W, d } = s;
      let iw = 360, ih = 800;
      Object.defineProperty(W, 'innerWidth', { configurable: true, get: () => iw });
      Object.defineProperty(W, 'innerHeight', { configurable: true, get: () => ih });
      nick.focus(); enter(W, nick, false); await sleep(50);
      const pane = v.querySelector('.c-launch__step[data-step="2"]');
      const [pw, rp] = [...pane.querySelectorAll('.c-lock__input')];
      const body = pane.querySelector('.c-launch__body');
      const f2 = pane.querySelectorAll('.c-launch__field')[1];
      const calls = [];
      W.Element.prototype.scrollIntoView = function (o) { calls.push([this === f2, JSON.stringify(o)]); };
      body.getBoundingClientRect = () => ({ top: 64, bottom: 315, left: 0, right: 375, width: 375, height: 251 });
      f2.getBoundingClientRect = () => ({ top: 337, bottom: 395, left: 24, right: 351, width: 327, height: 58 });
      pw.focus(); await sleep(20);
      calls.length = 0;
      enter(W, pw, false); await sleep(50);
      const res = { moved: d.activeElement === rp, calls: calls.slice(), errs: s.errs.slice(0, 2) };
      s.close();
      return res;
    };
    const ios = await run(IPHONE_UA);
    const and = await run(PHONE_UA);
    ok(ios.moved && ios.calls.length === 1 && and.moved && and.calls.length === 0 && ios.errs.length === 0 && and.errs.length === 0,
      'FIXB6 e2: on the same stubbed rects the Enter move scrolls the confirm field into view once on the iPhone UA (premise) and 0 times on the Android UA (the resize model brings it in itself) — ' + JSON.stringify({ ios, and }));
  } catch (e) {
    ok(false, 'FIXB6 e-leftovers threw: ' + (e && e.stack || e));
  } finally { if (t) t.s.close(); }
}
