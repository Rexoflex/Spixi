/* ==== artbuild2 (ruling 2606) — THE FOUR WELCOME SCREENS: one layer, one measure, the swipe ====
 * On the BUILT intro.html (jsdom; the layout is stubbed, jsdom has none):
 *   (1) the layer is in the page ONCE, as the first child of the welcome, decorative; the slides hold text only; no logo there;
 *       every url(#…) of the layer resolves inside the layer and no id of the page is there twice.
 *   (2) the layer and the three new pictures are static drawings: a closed list of tags, no href / src / event attribute, no
 *       address and no url() but a fragment; the scene rules of the built sheet load nothing.
 *   (3) the slide index drives --p (0 … 3) and data-slide (dots, arrow keys).
 *   Where the land stands (landPlace, artbatch3): during a drag the script moves the .wl-m layers themselves and leaves --p alone, so the
 *       place is read from their inline transforms (each divided by its own --f; ALL layers must give one place), and a drag without them is
 *       no place (NaN = red); at rest it is --p, and an inline transform that is still on a layer is no place either.
 *   (4) the finger: the land follows 1 : 1, and it NEVER passes its two ends (the text gives a little); under 40 px and a
 *       pointercancel go back; a second pointer, a right button and a foreign cancel do not take part; a move with no button ends the drag; on a wide stage the text stops at the next slide; one swipe = one slide, also after the view was left and shown again.
 *   (5) ONE measure: launchWelcomeFit writes --wl-room / --k / --ty / --w, and nothing writes --launch-art-room or data-art-off.
 *   (6) reduced motion: no animation and no transition in the layer, the finger moves nothing, a swipe still changes the slide.
 *   (7) leaving the view in the middle of a drag ends the drag; the entrance and the blink do not play again on the way back.
 * Limits: jsdom draws nothing, so the look, the frames and the real touch are the walk's; (2) reads the parsed DOM and the rules whose
 *   selector names a `.wl` / `.wf` class.
 * Deliberate breaks (each red for its own reason): ① `Math.max(0, Math.min(defs.length - 1, raw))` → `raw` → (4) ends (the layers go past the two ends); ② the old
 *   measure back beside the new one (`car.style.setProperty('--launch-art-room', …)` in fitWelcome) → (5) one; ③ an
 *   `<a href="https://…">` in welcomeLayer → (2); ④ `v.prepend(scenes)` twice (a clone) → (1); ⑤ moveScenes(st.slide) out of go() → (3), and with it every row that reads the place after a release;
 *   ⑥ `if (reduced) return` out of pointermove → (6) fingerStill (the layers get a transform); ⑦ `st.leaveWelcome()` out of show() → (7);
 *   ⑧ an event attribute in the layer → (2); ⑨ `.wl *` out of the reduced-motion rule → (6);
 *   ⑩ the text not held at one column (`Math.max(-side, Math.min(side, dx))` → `dx`) → (4) wide; ⑪ the `e.buttons === 0` line out → (4) lostRelease; ⑫ `|| e.button` out → (4) rightButton;
 *   ⑬ the lostpointercapture listener out → (4) lostCapture; ⑭ `if (endDrag()) go(st.slide)` out of pointerdown and `drag ||` back → (4) newPress;
 *   ⑮ the 128 px of the low window out → (5) low; ⑯ the `buttons` line behind `reduced` → (6) lostRelease. All sixteen were run and were red.
 *   artbatch3 (the new reading of the place): ① ⑤ ⑥ ⑦ ⑩ ⑪ ⑫ ⑬ ⑭ ⑯ were run again and were red, see pins-artbatch3/breaks-welcome.mjs. */
import { on1Kit } from '../pins-on1/kit.mjs';
/* the place of the land in slides (0 … 3); NaN = the layers and the state of the drag do not agree (see the head) */
export const landPlace = (wv, wl) => {
  const layers = [...wl.querySelectorAll('.wl-m')], inline = layers.map((e) => e.style.transform);
  if (!wv.hasAttribute('data-drag')) return inline.some(Boolean) ? NaN : Number(wl.style.getPropertyValue('--p') || NaN);
  const at = inline.map((t, i) => -Number((/^translate3d\(calc\(var\(--w\) \* (-?[\d.]+(?:e-?\d+)?)\), 0(?:px)?, 0(?:px)?\)$/.exec(t) || [])[1]) / Number(layers[i].style.getPropertyValue('--f') || 1));
  if (at.length < 2 || !at.every((x) => Math.abs(x - at[0]) < 1e-9)) return NaN;
  return Math.round(at[0] * 1e6) / 1e6 + 0;
};
export default async function (h) {
  const { ok, sleep, root, readFileSync, join, stripCssComments } = h;
  const { boot, cascade } = on1Kit(h);
  let s = null, r = null;
  const all = (o) => Object.values(o).every(Boolean);
  const ptr = (W, el, type, x, id = 1, extra = {}) => el.dispatchEvent(Object.assign(new W.Event(type, { bubbles: true }), { clientX: x, pointerId: id }, extra));
  const stub = (x) => {
    const wv = x.d.querySelector('.c-launch__welcome'), car = x.d.querySelector('.c-launch__carousel'), wl = x.d.querySelector('.wl');
    const rect = (el, l, t, w, hh) => { el.getBoundingClientRect = () => ({ left: l, top: t, width: w, height: hh, right: l + w, bottom: t + hh, x: l, y: t }); };
    const num = (el, k, v) => Object.defineProperty(el, k, { configurable: true, get: () => v });
    num(wl.firstElementChild, 'clientWidth', 390);
    num(car, 'clientWidth', 342); num(car, 'clientHeight', 480); num(wv, 'clientWidth', 390); num(wv, 'clientHeight', 844);
    rect(wv, 0, 0, 390, 844); rect(car, 24, 120, 342, 480);
    rect(x.d.querySelector('.c-launch__top'), 24, 16, 342, 90); rect(x.d.querySelector('.c-launch__pill'), 24, 24, 130, 44);
    x.d.querySelectorAll('.c-launch__slide-title').forEach((e) => rect(e, 0, 0, 300, 24));
    x.d.querySelectorAll('.c-launch__slide-copy').forEach((e) => rect(e, 0, 0, 300, 60));
    return { wv, car, wl };
  };
  try {
    s = await boot({ ua: 'phone' });
    const { d, W } = s;
    const { wv, car, wl } = stub(s);
    const track = d.querySelector('.c-launch__track'), dots = [...d.querySelectorAll('.c-launch__dot')];
    const p = () => landPlace(wv, wl);

    /* (1) */
    const ids = [...d.querySelectorAll('[id]')].map((e) => e.id);
    const own = new Set([...wl.querySelectorAll('[id]')].map((e) => e.id));
    const refs = [...wl.outerHTML.matchAll(/url\((?:&quot;|")?#([^)"&]+)/g)].map((m) => m[1]);
    const r1 = {
      once: d.querySelectorAll('.wl').length === 1 && wv.firstElementChild === wl, deco: wl.getAttribute('aria-hidden') === 'true' && !wl.querySelector('a, button, input, [tabindex]'),
      scenes: wl.querySelectorAll('.wl-who').length === 3 && wl.querySelectorAll('.wl-land').length === 3 && wl.querySelectorAll('.wl-props > svg').length === 4,
      textOnly: [...d.querySelectorAll('.c-launch__slide')].length === 4 && !d.querySelector('.c-launch__carousel svg, .c-launch__carousel img'), noLogo: !d.querySelector('.c-launch__welcome .c-launch__logo'),
      refs: refs.length > 40 && refs.every((x) => own.has(x)), idsOnce: new Set(ids).size === ids.length,
    };
    ok(all(r1), '★ artbuild2 (1): the welcome layer is in the page once, first in the welcome and decorative; the four slides hold text only; its ids are unique and its references resolve inside it — ' + JSON.stringify(r1));

    /* (2) */
    const TAGS = new Set(['div', 'svg', 'b', 'g', 'defs', 'path', 'rect', 'circle', 'ellipse', 'text', 'stop', 'clipPath', 'linearGradient', 'radialGradient']);
    const bad = [];
    const S = W.Spixi;
    for (const el of [wl, S.illoWelcomeLayer(), S.illoSendIxi(), S.illoPriv(), S.illoBackupSheet()]) {
      for (const n of [el, ...el.querySelectorAll('*')]) {
        if (!TAGS.has(n.localName)) bad.push('<' + n.localName + '>');
        for (const a of n.getAttributeNames()) {
          const v = n.getAttribute(a);
          if (/href|src|^on|^xml/i.test(a) || /url\(\s*["']?(?!#)|https?:|\/\/|data:|javascript:|@import/i.test(v)) bad.push(n.localName + '[' + a + ']');
        }
      }
    }
    const css = stripCssComments(readFileSync(join(root, 'Spixi/Resources/Raw/html/intro.html'), 'utf8'));
    const rules = [...css.matchAll(/([^{}]*\.w[lf][-\s.:[,{][^{}]*)\{([^{}]*)\}/g)].map((m) => m[2]);
    ok(bad.length === 0 && rules.length > 40 && !rules.some((x) => /url\(|@import|image-set/i.test(x)),
      '★ artbuild2 (2): the layer and the new pictures load nothing and run nothing — a closed list of tags, no href / src / event attribute, no address, only url(#fragment); the scene rules have no url() — ' + JSON.stringify({ bad: bad.slice(0, 6), rules: rules.length }));

    /* (3) */
    const seen = [];
    for (const i of [1, 2, 3, 0]) { dots[i].click(); seen.push([i, p(), wl.dataset.slide]); }
    dots[0].dispatchEvent(new W.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    const key = p();
    ok(seen.every(([i, q, a]) => q === i && a === String(i)) && key === 1, '★ artbuild2 (3): the slide index drives --p (0 … 3) and data-slide, from the dots and the arrow keys — ' + JSON.stringify({ seen, key }));

    /* (4) */
    const dragTo = (from, to, id = 1) => { ptr(W, car, 'pointerdown', from, id); ptr(W, car, 'pointermove', (from + to) / 2, id); ptr(W, car, 'pointermove', to, id); };
    const r4 = {};
    dots[1].click(); dragTo(300, 105);
    r4.follows = p() === 1.5 && wv.hasAttribute('data-drag') && /calc\(-100% (?:\+ )?-\s?195px\)/.test(track.style.transform);
    ptr(W, car, 'pointermove', 0, 2); ptr(W, car, 'pointerup', 0, 2);
    r4.second = p() === 1.5 && wv.hasAttribute('data-drag');
    ptr(W, car, 'pointerup', 105);
    r4.next = p() === 2 && !wv.hasAttribute('data-drag') && track.style.transform === 'translateX(-200%)' && track.style.transition === '';
    dragTo(200, 170); r4.shortMoves = p() > 2 && p() < 2.1; ptr(W, car, 'pointerup', 170); r4.shortBack = p() === 2 && track.style.transform === 'translateX(-200%)';
    dragTo(300, 100); ptr(W, car, 'pointercancel', 100); r4.cancelBack = p() === 2 && !wv.hasAttribute('data-drag');
    ptr(W, car, 'pointerdown', 300, 1, { button: 2 }); ptr(W, car, 'pointermove', 100); r4.rightButton = p() === 2; ptr(W, car, 'pointerup', 100); r4.rightButton = r4.rightButton && p() === 2;
    ptr(W, car, 'pointerdown', 300, 1, { isPrimary: false }); ptr(W, car, 'pointermove', 100); r4.secondFinger = p() === 2; ptr(W, car, 'pointerup', 100);
    dragTo(300, 200); ptr(W, car, 'pointercancel', 200, 2); r4.foreignCancel = p() > 2 && wv.hasAttribute('data-drag');
    ptr(W, car, 'pointermove', 150, 1, { buttons: 0 }); r4.lostRelease = p() === 2 && !wv.hasAttribute('data-drag');   // a move with no button = the release was lost
    ptr(W, car, 'pointermove', 50); r4.lostRelease = r4.lostRelease && p() === 2;
    const freed = []; car.releasePointerCapture = (id) => freed.push(id);
    dragTo(300, 200); ptr(W, car, 'lostpointercapture', 200, 2); const kept = p() > 2; ptr(W, car, 'lostpointercapture', 200); r4.lostCapture = kept && p() === 2 && !wv.hasAttribute('data-drag') && freed.join() === '1';
    ptr(W, car, 'pointerdown', 300, 5); ptr(W, car, 'pointerdown', 100, 6); ptr(W, car, 'pointerup', 105, 6); r4.newPress = p() === 2;   // the first press never came up
    dragTo(300, 200, 7); ptr(W, car, 'pointerup', 200, 7); r4.newPress = r4.newPress && p() === 3;
    dots[0].click(); dragTo(100, 380); const first = p(), give = track.style.transform; ptr(W, car, 'pointerup', 380);
    const firstEnd = p();
    dots[3].click(); dragTo(380, 20); const last = p(); ptr(W, car, 'pointerup', 20);
    r4.ends = first === 0 && firstEnd === 0 && last === 3 && p() === 3;
    r4.gives = /calc\(0% \+ 50\.4/.test(give);
    /* artbatch2 (the MINOR of the last artbuild2 reader): the two ends — a drag past the next slide stops at it, and only what is past the FIRST slide gives; a new press on an open drag goes back at once */
    dots[1].click(); dragTo(100, 600); r4.backStops = p() === 0 && /calc\(-100% \+ 342px\)/.test(track.style.transform); ptr(W, car, 'pointercancel', 600);
    dots[0].click(); dragTo(100, 600); r4.firstGives = p() === 0 && Math.abs(Number((/calc\(0% \+ ([\d.]+)px\)/.exec(track.style.transform) || [])[1]) - 61.56) < 0.01; ptr(W, car, 'pointercancel', 600);
    dots[2].click(); dragTo(300, 200, 8); const wasOpen = p() > 2 && wv.hasAttribute('data-drag'); ptr(W, car, 'pointerdown', 200, 9);
    r4.pressEnds = wasOpen && p() === 2 && !wv.hasAttribute('data-drag') && track.style.transition === '' && track.style.transform === 'translateX(-200%)'; ptr(W, car, 'pointercancel', 200, 9);
    /* a wide window: the stage is 1280 px, the text column 342 px */
    Object.defineProperty(wl.firstElementChild, 'clientWidth', { configurable: true, get: () => 1280 });
    dots[2].click(); dragTo(900, 180);
    r4.wide = /calc\(-200% (?:\+ )?-\s?342px\)/.test(track.style.transform) && p() === 2.5625;
    ptr(W, car, 'pointerup', 180); r4.wideNext = p() === 3;
    Object.defineProperty(wl.firstElementChild, 'clientWidth', { configurable: true, get: () => 390 });
    ok(all(r4), '★ artbuild2 (4): the land follows the finger 1 : 1 and never passes the first or the last slide; a short drag and a cancel go back, a second pointer takes no part — ' + JSON.stringify({ r4, first, last, give }));

    /* (5) */
    let writes = 0;
    S.launchWelcomeFit(s.shell);
    const vars = ['--k', '--ty', '--w'].map((n) => wl.style.getPropertyValue(n));
    const mo = new W.MutationObserver((m) => { writes += m.length; });
    mo.observe(wv, { subtree: true, attributes: true, attributeFilter: ['data-compact', 'data-tight', 'data-bare', 'data-land', 'data-wide'] });
    mo.observe(wl, { attributes: true }); mo.observe(car, { attributes: true });
    S.launchWelcomeFit(s.shell); S.launchWelcomeFit(s.shell);
    await sleep(10); mo.disconnect();
    const r5 = {
      measured: car.style.getPropertyValue('--wl-room') === '382px' && vars.join() === '1.000px,502.0px,390px',   // 480 − (24 + 60 + 8) − 6; 120 + 382
      one: ![...d.querySelectorAll('.c-launch, .c-launch *')].some((e) => (e.style && e.style.getPropertyValue('--launch-art-room')) || e.hasAttribute('data-art-off')),
      still: writes === 0,
    };
    /* under 480 px high: the two peeks beside the text, under its last line on a narrow window; under 524 px wide the land only */
    const low = (w) => { const box = (el, l, t, bw, bh) => { el.getBoundingClientRect = () => ({ left: l, top: t, width: bw, height: bh, right: l + bw, bottom: t + bh, x: l, y: t }); };
      box(wv, 0, 0, w, 360); box(car, 24, 60, 342, 120); Object.defineProperty(wv, 'clientHeight', { configurable: true, get: () => 360 }); Object.defineProperty(wv, 'clientWidth', { configurable: true, get: () => w }); Object.defineProperty(car, 'clientHeight', { configurable: true, get: () => 120 });
      S.launchWelcomeFit(s.shell); return [wl.hasAttribute('data-land'), wl.hasAttribute('data-bare'), wl.style.getPropertyValue('--ty')].join(); };
    const lows = [low(1000), low(640), low(384)];
    r5.low = lows.join(' ') === 'true,false,262.8px true,false,294.0px true,true,294.0px';   // 0.73 × 360 · 60 + 14 + 92 + 128
    stub(s); S.launchWelcomeFit(s.shell); r5.back = !wl.hasAttribute('data-land') && wl.style.getPropertyValue('--ty') === '502.0px';
    ok(all(r5), '★ artbuild2 (5): ONE measure for the welcome — the fit sets the text line and the scale of the scenes, nothing sets --launch-art-room or data-art-off, an unchanged fit writes nothing — ' + JSON.stringify({ r5, vars, lows, room: car.style.getPropertyValue('--wl-room'), writes }));

    /* (7) */
    const bd = wl.querySelector('.wl-me .wl-bd'), lid = wl.querySelector('.wl-me .wf-lid');
    const anim = (x, e, o) => cascade(x.W, e, 'animation', o) || '';
    const r7 = { plays: /wlIn/.test(anim(s, bd)) && /wlBlink/.test(anim(s, lid)) };
    dots[1].click(); dragTo(300, 200);
    s.push('setLaunchView', 'create'); await sleep(30);
    r7.dragEnded = !wv.hasAttribute('data-drag') && track.style.transition === '' && p() === 1;
    s.push('setLaunchView', 'welcome'); await sleep(450);
    r7.held = wl.hasAttribute('data-held') && anim(s, bd) === 'none' && anim(s, lid) === 'none';
    dragTo(300, 200); ptr(W, car, 'pointerup', 200);
    r7.oneSlide = p() === 2;
    ok(all(r7), '★ artbuild2 (7): the view left in the middle of a drag ends the drag; back on the welcome nothing plays again and one swipe is one slide — ' + JSON.stringify(r7));

    /* (6) */
    r = await boot({ ua: 'phone', reduce: true });
    const q = stub(r);
    const pr = () => landPlace(q.wv, q.wl);
    ptr(r.W, q.car, 'pointerdown', 300); ptr(r.W, q.car, 'pointermove', 150);
    const r6 = { fingerStill: pr() === 0 && !q.wv.hasAttribute('data-drag') };
    ptr(r.W, q.car, 'pointerup', 150);
    r6.swipes = pr() === 1;
    ptr(r.W, q.car, 'pointerdown', 300); ptr(r.W, q.car, 'pointermove', 150, 1, { buttons: 0 }); ptr(r.W, q.car, 'pointerup', 150); r6.lostRelease = pr() === 1;
    r6.still = [...q.wl.querySelectorAll('.wl-m, .wl-who, .wl-bd, .wf-lid, .wf-open')].every((e) => ['animation', 'transition'].every((k) => /^none/.test(cascade(r.W, e, k, { reduce: true }) || '')))
      && /transform/.test(cascade(r.W, q.wl.querySelector('.wl-m'), 'transition') || '');
    ok(all(r6), '★ artbuild2 (6): reduced motion — still screens: no animation and no transition in the layer, the finger moves nothing, a swipe changes the slide — ' + JSON.stringify(r6));
    ok(s.errs.length === 0 && r.errs.length === 0, '★ artbuild2: no page error — ' + JSON.stringify([...s.errs, ...r.errs].slice(0, 3)));
  } catch (e) {
    ok(false, '★ artbuild2 a-welcome threw: ' + (e && e.stack || e));
  } finally { if (s) s.close(); if (r) r.close(); }
}
