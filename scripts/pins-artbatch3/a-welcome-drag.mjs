/* ==== artbatch3 — THE FINGER DRAG OF THE WELCOME writes on a few layers and on nothing else ====
 * Why: --p is inherited, so one write of it on the root of the layer gives some 650 elements a new style. A drag therefore sets a
 * transform on the .wl-m layers; at rest --p and the sheet place them. What the finger does (1 : 1, the ends, the cancels) is
 * pins-artbuild2/a-welcome. On the BUILT intro.html (jsdom; the layout is stubbed, jsdom has none):
 *   (a) from the press to the last move the page writes NO custom property (setProperty is watched), --p stays the slide's index, and
 *       the only elements whose attributes change are the .wl-m layers and the text track (style) and the view (data-drag, once);
 *       on a layer only `transform` changes.
 *   (b) each layer moves at its own speed: for p = 0, 0.5, 1.5, 3 and a stage of 390 and 1280 px the drag's transform = -p × --f × --w =
 *       what the sheet's own rule gives at rest for the same p.
 *   (c) after a release, a short release, a cancel, a lost release, a lost capture, a second press, a dot, an arrow key and leaving the view: no
 *       inline transform is left, the layers have the style they had before, --p is the slide's index.
 *   (d) reduced motion: a drag changes nothing in the document; a swipe still changes the slide and leaves no inline transform.
 *   (e) the built sheet has will-change: transform on each .wl-m and on the track, and no other element of the welcome has one.
 *   (f) a drag adds no listener, interval, observer or animation frame, a move adds no timer, and the timers do not pile up; leaving the
 *       view with an open drag adds the same as leaving it without one.
 * Limits: jsdom draws nothing, so what a frame costs and whether it is smooth is the phone's to prove; (a) sees attributes and
 *   setProperty, not a write into a style sheet; (e) reads the rules that match now, in any @media, not those of another state; (f) counts
 *   the calls that go through the window after the page has booted.
 * Deliberate breaks: breaks-welcome.mjs beside this file (one or more per row, each red in that row alone). */
import { on1Kit } from '../pins-on1/kit.mjs';
export default async function (h) {
  const { ok, sleep } = h;
  const { boot, cascade } = on1Kit(h);
  const all = (o) => Object.values(o).every(Boolean);
  const pages = [];
  const open = async (o) => {
    const x = await boot({ ua: 'phone', ...o }); pages.push(x);
    const { d, W } = x;
    const wv = d.querySelector('.c-launch__welcome'), car = d.querySelector('.c-launch__carousel'), wl = d.querySelector('.wl'), track = d.querySelector('.c-launch__track');
    const width = (el, v) => Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => v });
    const stage = (w) => { width(wl.firstElementChild, w); wl.style.setProperty('--w', w + 'px'); };
    stage(390); width(car, 342);
    const ptr = (type, px, id = 1, extra = {}) => car.dispatchEvent(Object.assign(new W.Event(type, { bubbles: true }), { clientX: px, pointerId: id }, extra));
    const layers = [...wl.querySelectorAll('.wl-m')];
    return { ...x, wv, car, wl, track, layers, stage, ptr, dots: [...d.querySelectorAll('.c-launch__dot')], p: () => wl.style.getPropertyValue('--p'),
      inline: () => layers.filter((e) => e.style.transform).length,
      drag: (from, to, id = 1) => { ptr('pointerdown', from, id); ptr('pointermove', (from + to) / 2, id); ptr('pointermove', to, id); } };
  };
  try {
    const s = await open();
    const { d, W, wv, wl, track, layers, ptr, dots, p, drag, inline } = s;

    /* (a) */
    dots[1].click();
    const strip = (t) => String(t || '').split(';').map((x) => x.replace(/\s+/g, '')).filter((x) => x && !/^transform:/.test(x)).join(';');   // a style attribute without its transform
    const CSD = W.CSSStyleDeclaration.prototype, set = CSD.setProperty, vars = [], log = [], ps = new Set();
    CSD.setProperty = function (n, ...a) { if (/^--/.test(n)) vars.push(n); return set.call(this, n, ...a); };
    const mo = new W.MutationObserver(() => {});
    mo.observe(d.documentElement, { subtree: true, attributes: true, attributeOldValue: true, childList: true, characterData: true });
    const take = () => { for (const m of mo.takeRecords()) log.push({ el: m.target, type: m.type, name: m.attributeName, old: m.oldValue, now: m.type === 'attributes' ? m.target.getAttribute(m.attributeName) : '' }); };
    ptr('pointerdown', 300); take(); ps.add(p());
    for (let x = 290; x >= 60; x -= 10) { ptr('pointermove', x); take(); ps.add(p()); }
    const during = inline();
    mo.disconnect(); CSD.setProperty = set;
    const onLayer = log.filter((m) => layers.includes(m.el)), others = log.filter((m) => !layers.includes(m.el) && !(m.el === track && m.name === 'style'));
    const ra = {
      pSteady: [...ps].join() === '1', noVar: vars.length === 0,
      onlyLayers: others.length === 1 && others[0].el === wv && others[0].name === 'data-drag',
      onlyTransform: onLayer.length >= layers.length * 20 && onLayer.every((m) => m.name === 'style' && strip(m.old) === strip(m.now)),
      moved: layers.length > 3 && during === layers.length,
    };
    ptr('pointercancel', 60);
    ok(all(ra), '★ artbatch3 (a): a finger drag writes no custom property and leaves --p alone; only the moving layers (transform) and the text track change — '
      + JSON.stringify({ ra, p: [...ps], vars: [...new Set(vars)], others: others.slice(0, 4).map((m) => (m.el.getAttribute && m.el.getAttribute('class') || m.el.nodeName) + ' ' + (m.name || m.type)) }));

    /* (b) */
    const px = (t, w) => {   // translate3d(<calc>, 0, 0) → px
      const m = /^translate3d\((.*), 0(?:px)?, 0(?:px)?\)$/.exec(String(t).trim());
      const x = m ? m[1].replace(/var\(--w\)/g, w).replace(/calc|px/g, '') : '';
      return /^[-\d.e*+() ]+$/.test(x) ? Function('return (' + x + ')')() : NaN;
    };
    const speeds = layers.map((e) => Number(e.style.getPropertyValue('--f') || 1)), off = [];
    let compared = 0;
    for (const w of [390, 1280]) {
      s.stage(w);
      for (const [slide, at] of [[0, 0], [0, 0.5], [1, 1.5], [3, 3]]) {
        dots[slide].click();
        const to = at === slide ? (slide ? -200 : 200) : (slide - at) * w;   // p = 0 and p = 3: a drag out over the end
        drag(0, to);
        const finger = layers.map((e) => px(e.style.transform, w));
        ptr('pointercancel', to);
        wl.style.setProperty('--p', String(at));
        const sheet = layers.map((e) => px(cascade(W, e, 'transform'), w));
        wl.style.setProperty('--p', String(slide));
        layers.forEach((e, i) => { compared++; const want = -at * speeds[i] * w; if (!(Math.abs(finger[i] - want) < 1e-6 && Math.abs(sheet[i] - want) < 1e-6)) off.push([w, at, i, want, finger[i], sheet[i]].join(' ')); });
      }
    }
    s.stage(390);
    const rb = { same: off.length === 0, compared: compared === layers.length * 8, ownSpeeds: new Set(speeds).size >= 3 };
    ok(all(rb), '★ artbatch3 (b): under the finger each layer stands where the sheet puts it at rest for the same place, each at its own speed (-p × --f × --w; 0, 0.5, 1.5, 3; 390 and 1280 px) — ' + JSON.stringify({ rb, speeds, off: off.slice(0, 4) }));

    /* (c) */
    dots[0].click();
    const plain = layers.map((e) => strip(e.getAttribute('style')));
    const rest = (n) => inline() === 0 && p() === String(n) && layers.every((e, i) => strip(e.getAttribute('style')) === plain[i]);
    const shut = (n) => rest(n) && !wv.hasAttribute('data-drag') && track.style.transform === 'translateX(' + (n ? '-' + n * 100 : 0) + '%)';
    const from = (slide, to = 200) => { dots[slide].click(); drag(300, to); return inline() === layers.length; };   // true = the layers are under the finger
    const rc = {};
    rc.release = from(1) && (ptr('pointerup', 200), shut(2));
    rc.shortRelease = from(1, 280) && (ptr('pointerup', 280), shut(1));
    rc.overTheEnd = from(3) && (ptr('pointerup', 200), shut(3));
    rc.cancel = from(1) && (ptr('pointercancel', 200), shut(1));
    rc.lostRelease = from(1) && (ptr('pointermove', 190, 1, { buttons: 0 }), shut(1));
    rc.lostCapture = from(1) && (ptr('lostpointercapture', 200), shut(1));
    rc.secondPress = from(1) && (ptr('pointerdown', 200, 9), shut(1)); ptr('pointercancel', 200, 9);
    rc.dotAfter = from(1) && (ptr('pointerup', 200), dots[0].click(), shut(0));
    rc.keyAfter = from(1) && (ptr('pointerup', 200), dots[2].dispatchEvent(new W.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })), shut(3));
    rc.dotDuring = from(1) && (dots[3].click(), rest(3)); ptr('pointercancel', 200); rc.dotDuring = rc.dotDuring && shut(3);
    rc.left = from(1); s.push('setLaunchView', 'create'); await sleep(30); rc.left = rc.left && shut(1);
    s.push('setLaunchView', 'welcome'); await sleep(450); rc.back = shut(1);
    ok(all(rc), '★ artbatch3 (c): when a drag is over — released, cancelled, lost, pressed again, the view left, a dot or an arrow key — no layer keeps an inline transform and --p is the slide — ' + JSON.stringify(rc));

    /* (e) */
    const found = new Map();
    const visit = (rules) => { for (const r of rules) {
      if (r.cssRules && r.type !== 1) visit(r.cssRules);
      const v = r.type === 1 && r.style.getPropertyValue('will-change').trim();
      if (!v) continue;
      const sel = r.selectorText.replace(/::(?:before|after|placeholder|-[\w-]+)/g, '');
      let hits = []; try { hits = [wv, ...wv.querySelectorAll('*')].filter((e) => e.matches(sel)); } catch (e) { hits = [sel]; }
      for (const e of hits) found.set(e, [...(found.get(e) || []), v]);
    } };
    for (const sh of d.styleSheets) visit(sh.cssRules);
    const moving = [...layers, track], extra = [...found.keys()].filter((e) => !moving.includes(e));
    const re = {
      moving: moving.every((e) => cascade(W, e, 'will-change') === 'transform'),
      nothingElse: extra.length === 0 && [...found.values()].every((v) => v.every((x) => x === 'transform')),
      noInline: ![wv, ...wv.querySelectorAll('*')].some((e) => /will-change/.test(e.getAttribute('style') || '')),
    };
    ok(all(re), '★ artbatch3 (e): the sheet keeps the moving layers and the text track ready (will-change: transform) and no other element of the welcome — '
      + JSON.stringify({ re, layers: layers.length, extra: extra.slice(0, 4).map((e) => (e.getAttribute ? e.getAttribute('class') : e)) }));

    /* (f) a page of its own: every call through the window is counted */
    const f = await open();
    const n = { listener: 0, interval: 0, raf: 0, observer: 0, timeout: 0 }, live = new Set(), F = f.W;
    const count = (o, k, key) => { const was = o && o[k]; if (typeof was === 'function') o[k] = function (...a) { n[key]++; return was.apply(this, a); }; return typeof was === 'function'; };
    const setT = F.setTimeout, clearT = F.clearTimeout;
    F.setTimeout = (fn, ms, ...a) => { n.timeout++; const id = setT.call(F, (...z) => { live.delete(id); fn(...z); }, ms, ...a); live.add(id); return id; };
    F.clearTimeout = (id) => { live.delete(id); clearT.call(F, id); };
    const wrapped = [count(F.EventTarget.prototype, 'addEventListener', 'listener'), count(F, 'setInterval', 'interval'), count(F, 'requestAnimationFrame', 'raf'),
      count(F.MutationObserver.prototype, 'observe', 'observer'), count(F.ResizeObserver.prototype, 'observe', 'observer')].every(Boolean);
    if (F.IntersectionObserver) count(F.IntersectionObserver.prototype, 'observe', 'observer');
    const since = (a) => Object.fromEntries(Object.keys(n).map((k) => [k, n[k] - a[k]])), none = (x) => !x.listener && !x.interval && !x.raf && !x.observer;
    const swipe = (a, b) => { f.ptr('pointerdown', a); f.ptr('pointermove', (a + b) / 2); const t = n.timeout; for (let i = 1; i <= 10; i++) f.ptr('pointermove', (a + b) / 2 + (b - a) * i / 20); const m = n.timeout - t; f.ptr('pointerup', b); return m; };
    const cycle = async (dragOpen) => { if (dragOpen) f.drag(300, 200); const a = { ...n }; f.push('setLaunchView', 'create'); await sleep(450); f.push('setLaunchView', 'welcome'); await sleep(450); return since(a); };
    let a = { ...n };
    const m1 = swipe(300, 200), live1 = live.size, m2 = swipe(200, 300), live2 = live.size;
    await sleep(120);
    const two = since(a);
    await cycle(false); const calm = await cycle(false), open1 = await cycle(true);
    a = { ...n }; const m3 = swipe(300, 200), live3 = live.size; swipe(200, 300); await sleep(120);
    const after = since(a);
    const rf = {
      wrapped, twoDrags: none(two), afterReturn: none(after), moveNoTimer: m1 + m2 + m3 === 0, timersKept: live2 <= live1 && live3 <= live1,
      leaving: ['listener', 'interval', 'raf', 'observer'].every((k) => open1[k] === calm[k]),
    };
    ok(all(rf), '★ artbatch3 (f): a drag adds no listener, interval, observer or animation frame and its timers do not pile up, also after the view was left and shown again — ' + JSON.stringify({ rf, two, after, calm, open: open1, live: [live1, live2, live3] }));

    /* (d) */
    const r = await open({ reduce: true });
    const seen = [], mr = new r.W.MutationObserver(() => {});
    mr.observe(r.d.documentElement, { subtree: true, attributes: true, childList: true, characterData: true });
    r.ptr('pointerdown', 300); for (let x = 290; x >= 150; x -= 20) r.ptr('pointermove', x);
    for (const m of mr.takeRecords()) seen.push((m.target.getAttribute && m.target.getAttribute('class') || m.target.nodeName) + ' ' + (m.attributeName || m.type));
    mr.disconnect();
    const rd = { nothing: seen.length === 0, noTransform: r.inline() === 0 && r.p() === '0' };
    r.ptr('pointerup', 150); rd.swipes = r.p() === '1' && r.inline() === 0;
    ok(all(rd), '★ artbatch3 (d): reduced motion — a drag writes nothing on the layers and nothing else, the release still changes the slide — ' + JSON.stringify({ rd, seen: [...new Set(seen)].slice(0, 5) }));
    ok(pages.every((x) => x.errs.length === 0), '★ artbatch3 a-welcome-drag: no page error — ' + JSON.stringify(pages.flatMap((x) => x.errs).slice(0, 3)));
  } catch (e) {
    ok(false, '★ artbatch3 a-welcome-drag threw: ' + (e && e.stack || e));
  } finally { for (const x of pages) x.close(); }
}
