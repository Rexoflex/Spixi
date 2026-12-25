/* ==== fixb7 b-chips — the Chats filter chips: an edge fade that shows only where a chip is cut (DECISIONS #2085 option A, #2396 (2)) ====
 * The chip row of the Chats header (`.c-chats-header__filters`) scrolls sideways; the fade is the hint that more chips lie past an edge.
 * Rule: a LEFT fade (class `is-fade-l`) only when chips are hidden on the left (the row is scrolled away from its start), a RIGHT
 * fade (`is-fade-r`) only when chips are hidden on the right, none when every chip fits, both in the middle; it follows the scroll,
 * the window size, a size change of the row or a chip (a locale's label, a count) and the Requests chip appearing or leaving. No new
 * string, no new box (an arrow, a "More" chip), no height change, the row keeps its sideways scroll and every chip stays a focusable button.
 * EXECUTED on the BUILT home shell (Spixi/Resources/Raw/html/index.html, jsdom; C# pushes by executeUiCommand). jsdom has no layout, so
 * the row's scrollWidth / clientWidth / scrollLeft are set by Object.defineProperty and `scroll` / `resize` are fired by hand; a
 * ResizeObserver that records what is observed replaces the engine's (the engine's cannot fire here).
 *   f1  fit     — every chip fits (scrollWidth = clientWidth, or 1 px over): neither class
 *   f2  start   — more chips on the right, scrollLeft 0: ONLY `is-fade-r`
 *   f3  middle  — scrolled to the middle: both classes
 *   f4  end     — scrolled to the far end: ONLY `is-fade-l`; a rest position within 1 px of an end shows no fade on that side
 *   f8  padding — the row's 16 px side padding counts in scrollWidth: a side fades only past its padding (no fade inside the band)
 *   f5  rtl     — the page is right-to-left (scrollLeft counts from 0 down to -max): at the start the hidden chips are on the physical
 *                 left (`is-fade-l` only), at the far end on the right (`is-fade-r` only)
 *   f6  events  — a `scroll` event, a window `resize` event and the ResizeObserver callback each re-read the row (the three are fired
 *                 alone); the observer watches the row and EVERY chip
 *   f7  requests — the Requests chip appearing (a pushed request) turns the right fade on, its leaving turns it off (the counts path)
 *   r1  reach   — the row scrolls sideways (overflow-x auto/scroll) and no chip shrinks; the chips are buttons in the order All,
 *                 Unread, Favorites, Groups, Requests; each visible chip takes focus; none has tabindex -1; the hidden Requests chip is display none
 *   r3  keyboard — a chip that takes KEYBOARD focus (:focus-visible) is scrolled in by the row (scrollIntoView, nearest) because the browser
 *                 leaves a half-visible focused element where it is; a pointer focus and an engine without :focus-visible scroll nothing
 *   r2  focus   — the row keeps room for the fade when a focused chip is scrolled into view (scroll-padding-inline = the fade width)
 *   n1  no box  — the row's children are the chips and nothing else (no arrow, no "More" chip, no overlay element); no pseudo-element
 *                 of the row; every declaration of a rule for the fade classes is a mask or a fade-width property (no height, padding,
 *                 margin, border, position, display, content); the row's computed box properties are equal with and without the classes
 *   n2  no string — the chip row reads no string key beyond searchChats, filterChats and the chatsFilter_<id> labels (the component source)
 *   p1  paint   — the CSS paints the fade: the class `is-fade-l` sets a fade width at the start edge, `is-fade-r` at the end edge, both
 *                 through `mask-image` AND `-webkit-mask-image` (a gradient)
 * WHAT THIS CANNOT PROVE: jsdom has no layout and paints nothing. That a real row of a real locale overflows, that the mask shows a
 * fade, that the fade sits on the right side, that the browser scrolls a focused chip into view and clears the fade with scroll-padding
 * — are shown by the renders and the Chromium measurements in docs/renders/fixb7-chips/ (by hand, not in the smoke). r2 and p1 read
 * the shipped CSS text; they hold the declaration, not the picture. n2 reads source text (a stated limit). */
export default async function (h) {
  const { ok, sleep, root, join, readFileSync, JSDOM, VirtualConsole } = h;
  const T = '★ fixb7 ';
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const row = (id, text, keys) => ok(F(keys).length === 0, T + id + ' ' + text + ' — failing: ' + JSON.stringify(F(keys)));
  const FILE = join(root, 'Spixi/Resources/Raw/html/index.html');
  const b64 = (x) => Buffer.from(String(x), 'utf8').toString('base64');

  /* the built home shell with a recording ResizeObserver; `dir` puts dir="rtl" on <html> before the page scripts run */
  const boot = async ({ rtl = false } = {}) => {
    const observed = [];
    const ros = [];
    const vc = new VirtualConsole();
    vc.on('jsdomError', () => {});
    const dom = new JSDOM(readFileSync(FILE, 'utf8'), {
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + FILE, virtualConsole: vc,
      beforeParse(w) {
        w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
        try { w.HTMLCanvasElement.prototype.getContext = () => null; } catch (e) { /* none */ }
        w.ResizeObserver = class { constructor(cb) { this.cb = cb; this.t = []; ros.push(this); } observe(el) { this.t.push(el); observed.push(el); } unobserve() {} disconnect() {} };
        w.Element.prototype.scrollIntoView = function () {};
        if (rtl) w.document.addEventListener('readystatechange', () => { w.document.documentElement.setAttribute('dir', 'rtl'); });
      },
    });
    const W = dom.window;
    for (let i = 0; i < 300 && !(typeof W.executeUiCommand === 'function' && W.document.querySelector('.c-chats-header__filters')); i++) await sleep(50);
    await sleep(300);
    const push = (fn, ...a) => W.executeUiCommand(W[fn], ...a.map((x) => (x == null ? null : b64(x))));
    /* the callbacks of the observers that watch this row (the page has others; they are left alone) */
    const roFire = (el) => ros.filter((r) => r.t.includes(el)).forEach((r) => r.cb([]));
    return { dom, W, d: W.document, push, observed, roFire };
  };
  /* the row's layout numbers, set by hand: dims.sw may be a function (it reads the chips' state) */
  const dimsOf = (el) => {
    const dims = { sw: 400, cw: 400, left: 0 };
    const val = (v) => (typeof v === 'function' ? v() : v);
    Object.defineProperty(el, 'scrollWidth', { configurable: true, get: () => val(dims.sw) });
    Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => val(dims.cw) });
    Object.defineProperty(el, 'scrollLeft', { configurable: true, get: () => dims.left, set: (v) => { dims.left = v; } });
    return dims;
  };
  const state = (el) => el.classList.contains('is-fade-l') + '/' + el.classList.contains('is-fade-r');   // 'l/r' as 1 / 0
  const fire = (W, el, type) => el.dispatchEvent(new W.Event(type));

  let s;
  try {
    s = await boot();
    const { W, d } = s;
    const cs = (el) => W.getComputedStyle(el);
    const rowEl = d.querySelector('.c-chats-header__filters');
    if (!rowEl) { ok(false, T + 'f0 the Chats header chip row exists in the built home shell'); return; }
    const dims = dimsOf(rowEl);
    /* every trigger is fired, so a row of f1-f5 does not depend on one listener; f6 fires each trigger alone */
    const settle = () => { fire(W, rowEl, 'scroll'); fire(W, W, 'resize'); s.roFire(rowEl); };
    const at = (sw, cw, left) => { dims.sw = sw; dims.cw = cw; dims.left = left; settle(); return state(rowEl); };

    /* ---- the decision, one state per place ---- */
    const f1 = {};
    f1.equal = at(400, 400, 0) === 'false/false';
    f1.slack = at(401, 400, 0) === 'false/false';
    f1.narrow = at(300, 400, 0) === 'false/false';
    row('f1', 'fit — neither fade when every chip fits (equal, 1 px over, narrower)', f1);

    const f2 = {};
    f2.start = at(560, 400, 0) === 'false/true';
    f2.nearStart = at(560, 400, 1) === 'false/true';
    row('f2', 'start — a chip cut on the right, scrollLeft 0 → only the right fade', f2);

    const f3 = {};
    f3.middle = at(560, 400, 80) === 'true/true';
    f3.justOff = at(560, 400, 2) === 'true/true';
    row('f3', 'middle — scrolled away from both ends → both fades', f3);

    const f4 = {};
    f4.end = at(560, 400, 160) === 'true/false';
    f4.nearEnd = at(560, 400, 159.5) === 'true/false';
    f4.backToStart = at(560, 400, 0) === 'false/true';
    row('f4', 'end — scrolled to the far end → only the left fade; within 1 px of an end shows nothing on that side', f4);

    /* the row's own side padding (16 px) counts in scrollWidth: a side fades only past its padding, where a chip is really cut */
    const f8 = {};
    rowEl.style.paddingLeft = '16px'; rowEl.style.paddingRight = '16px';
    f8.bandNone = at(410, 400, 0) === 'false/false';
    f8.startInPad = at(560, 400, 16) === 'false/true';
    f8.endInPad = at(560, 400, 144) === 'true/false';
    f8.pastLeft = at(560, 400, 18) === 'true/true';
    f8.pastRight = at(560, 400, 142) === 'true/true';
    f8.bandEdge = at(417, 400, 0) === 'false/false' && at(419, 400, 0) === 'false/true';
    rowEl.style.paddingLeft = ''; rowEl.style.paddingRight = '';
    row('f8', 'padding — a fully visible chip in the row padding is not dimmed: no fade inside the 16 px band, a fade just past it', f8);

    /* ---- the fade follows each event alone ---- */
    const f6 = {};
    at(400, 400, 0);
    dims.sw = 560; fire(W, rowEl, 'scroll');
    f6.scroll = state(rowEl) === 'false/true';
    at(400, 400, 0);
    dims.sw = 560; fire(W, W, 'resize');
    f6.resize = state(rowEl) === 'false/true';
    at(400, 400, 0);
    dims.sw = 560; s.roFire(rowEl);
    f6.observer = state(rowEl) === 'false/true';
    const targets = new Set(s.observed);
    const chipEls = [...rowEl.querySelectorAll('.c-chip')];
    f6.observesRow = targets.has(rowEl);
    f6.observesEveryChip = chipEls.length >= 4 && chipEls.every((c) => targets.has(c));
    row('f6', 'events — scroll, window resize and the ResizeObserver callback each re-read the row; the observer watches the row and every chip', f6);

    /* ---- the Requests chip appearing / leaving ---- */
    const f7 = {};
    const reqChip = rowEl.querySelector('.c-chip[data-filter="requests"]');
    f7.chipExists = !!reqChip && reqChip.style.display === 'none';
    const reqShown = () => !!reqChip && reqChip.style.display !== 'none';
    dims.sw = () => 400 + (reqShown() ? 90 : 0); dims.cw = 400; dims.left = 0;
    settle();
    f7.fitsWithout = state(rowEl) === 'false/false';
    const TS = String(Math.floor(Date.now() / 1000));
    s.push('clearChats'); s.push('clearRequests'); s.push('addRequest', 'RQ1', 'Rita', 'img/spixiavatar.png', TS); s.push('clearChatsDone');
    for (let i = 0; i < 60 && !reqShown(); i++) await sleep(50);
    f7.chipAppeared = reqShown();
    f7.fadeOn = state(rowEl) === 'false/true';
    s.push('clearChats'); s.push('clearRequests'); s.push('clearChatsDone');
    for (let i = 0; i < 60 && reqShown(); i++) await sleep(50);
    f7.chipLeft = !reqShown();
    f7.fadeOff = state(rowEl) === 'false/false';
    row('f7', 'requests — the Requests chip appearing turns the right fade on, its leaving turns it off, with no scroll or resize event', f7);

    /* ---- reach: the scroll and the keyboard ---- */
    const r1 = {};
    const ov = cs(rowEl).overflowX;
    r1.scrolls = ov === 'auto' || ov === 'scroll';
    r1.noShrink = chipEls.every((c) => cs(c).flexShrink === '0');
    r1.order = JSON.stringify(chipEls.map((c) => c.dataset.filter)) === JSON.stringify(['all', 'unread', 'favorites', 'groups', 'requests', 'agents']);
    r1.buttons = chipEls.every((c) => c.tagName === 'BUTTON' && c.type === 'button');
    r1.noTabindexMinus = chipEls.every((c) => c.getAttribute('tabindex') !== '-1');
    r1.hiddenRequests = !!reqChip && reqChip.style.display === 'none';
    const focused = [];
    for (const c of chipEls.filter((x) => x.style.display !== 'none')) { c.focus(); focused.push(d.activeElement === c); }
    r1.eachFocusable = focused.length === 4 && focused.every(Boolean);
    r1.rowNotInert = !rowEl.closest('[inert], [aria-hidden="true"]');
    row('r1', 'reach — the row scrolls sideways, no chip shrinks, the chips are buttons in order and each visible one takes focus', r1);

    /* the browser scrolls a focused element only when it is wholly out of view: a chip that is half under the fade is scrolled in by the
       row itself, for KEYBOARD focus only (:focus-visible; a tap must not move the chip under the finger) */
    const r3 = {};
    const calls = [];
    W.Element.prototype.scrollIntoView = function (o) { calls.push([this, o]); };
    let fv = true, fvThrows = false;
    const matches0 = W.Element.prototype.matches;
    W.Element.prototype.matches = function (sel) { if (sel === ':focus-visible') { if (fvThrows) throw new W.SyntaxError('unsupported'); return fv; } return matches0.call(this, sel); };
    const visibleChips = chipEls.filter((x) => x.style.display !== 'none');
    const focusAll = () => { calls.length = 0; for (const c of visibleChips) { c.focus(); d.activeElement.blur(); } return calls.slice(); };
    fv = true; fvThrows = false;
    const kb = focusAll();
    r3.oneCallPerChip = kb.length === visibleChips.length && kb.every(([el], i) => el === visibleChips[i]);
    r3.nearestBothAxes = kb.length > 0 && kb.every(([, o]) => o && o.inline === 'nearest' && o.block === 'nearest');
    fv = false;
    r3.notOnPointerFocus = focusAll().length === 0;
    fv = true; fvThrows = true;
    let threw = false;
    try { r3.noCallOldEngine = focusAll().length === 0; } catch (e) { threw = true; }
    r3.noThrowOldEngine = !threw;
    W.Element.prototype.matches = matches0;
    row('r3', 'keyboard — a chip that takes keyboard focus is scrolled in (nearest); a pointer focus and an engine without :focus-visible scroll nothing', r3);

    /* ---- the shipped CSS text ---- */
    const css = [...d.querySelectorAll('style')].map((x) => x.textContent).join('\n').replace(/\/\*[\s\S]*?\*\//g, ' ');
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
    const R = rules.filter((x) => /\.c-chats-header__filters/.test(x.sel));
    const ofSel = (re) => R.filter((x) => re.test(x.sel));
    const decls = (list) => list.flatMap((x) => x.body.split(';').map((p) => p.trim()).filter(Boolean).map((p) => [p.slice(0, p.indexOf(':')).trim(), p.slice(p.indexOf(':') + 1).trim()]));
    const fadeRules = ofSel(/is-fade/);
    const fadeWidthOf = (side) => { const m = decls(ofSel(new RegExp('^[^,]*\\.is-fade-' + side + '\\s*$'))).find(([k]) => k === '--chips-fade-' + side); return m ? m[1] : null; };
    const pad = decls(R.filter((x) => !/is-fade/.test(x.sel))).filter(([k]) => k === 'scroll-padding-inline').map(([, v]) => v);

    const r2 = {};
    const wL = fadeWidthOf('l'), wR = fadeWidthOf('r');
    r2.padding = pad.length === 1;
    r2.equalsFade = pad.length === 1 && !!wL && wL === pad[0] && wR === pad[0];
    row('r2', 'focus — scroll-padding-inline on the row equals the fade width (a focused chip scrolled into view stops clear of the fade)', r2);

    const n1 = {};
    n1.onlyChips = [...rowEl.children].every((c) => c.classList.contains('c-chip') && c.tagName === 'BUTTON');
    n1.noOverlay = !rowEl.querySelector('[class*="fade"], [class*="more"], [class*="arrow"], [class*="scroll"]');
    n1.noPseudo = !R.some((x) => /::?(before|after)/.test(x.sel) && !/\.c-chip/.test(x.sel));
    const allowed = new Set(['--chips-fade-l', '--chips-fade-r', 'mask-image', '-webkit-mask-image']);
    const bad = decls(fadeRules).map(([k]) => k).filter((k) => !allowed.has(k));
    n1.maskOnly = fadeRules.length >= 2 && bad.length === 0;
    const keysBox = ['height', 'min-height', 'padding-top', 'padding-bottom', 'padding-left', 'padding-right', 'margin-top', 'margin-bottom', 'overflow-x', 'position', 'display', 'border-top-width', 'border-bottom-width'];
    const box = () => keysBox.map((k) => cs(rowEl).getPropertyValue(k)).join('|');
    rowEl.classList.remove('is-fade-l', 'is-fade-r');
    const plain = box();
    rowEl.classList.add('is-fade-l', 'is-fade-r');
    const faded = box();
    rowEl.classList.remove('is-fade-l', 'is-fade-r');
    n1.sameBox = plain === faded && plain.length > keysBox.length;
    row('n1', 'no box — no arrow, no More chip, no overlay element, a mask and fade widths only, the row\'s box unchanged by the classes', n1);

    const n2 = {};
    const src = readFileSync(join(root, 'src/components/chats-header.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const keys = new Set([...src.matchAll(/strings(?:\.|\[')(\w+)/g)].map((m) => m[1]));
    n2.keys = JSON.stringify([...keys].sort()) === JSON.stringify(['chatsFilter_', 'filterChats', 'searchChats']);
    n2.labels = /strings\['chatsFilter_' \+ f\.id\]/.test(src);
    row('n2', 'no string — the chip row reads only searchChats, filterChats and the chatsFilter_<id> labels (source text)', n2);

    const p1 = {};
    const maskOf = (side) => { const x = ofSel(/is-fade/).filter((r) => /mask-image/.test(r.body)); return x; };
    const maskBodies = maskOf().map((x) => x.body).join(';');
    p1.mask = /(^|[;\s])mask-image\s*:\s*linear-gradient\(/.test(maskBodies);
    p1.webkitMask = /-webkit-mask-image\s*:\s*linear-gradient\(/.test(maskBodies);
    p1.startEdge = /linear-gradient\(\s*to right\s*,\s*transparent\s*,\s*#000 var\(--chips-fade-l\)\s*,\s*#000 calc\(100% - var\(--chips-fade-r\)\)\s*,\s*transparent\s*\)/.test(maskBodies);
    p1.sidesNamed = /\.is-fade-l\s*$/.test(fadeRules.map((x) => x.sel).join('\n')) || fadeRules.some((x) => /\.is-fade-l\s*$/.test(x.sel));
    p1.leftWidth = !!wL && wL !== '0px';
    p1.rightWidth = !!wR && wR !== '0px';
    row('p1', 'paint — is-fade-l sets a fade width at the start edge, is-fade-r at the end edge, through mask-image and -webkit-mask-image', p1);
    s.dom.window.close();

    /* ---- right-to-left: the start of the row is on the right ---- */
    s = await boot({ rtl: true });
    const rrow = s.d.querySelector('.c-chats-header__filters');
    const f5 = {};
    f5.isRtl = s.d.documentElement.getAttribute('dir') === 'rtl';
    const rd = dimsOf(rrow);
    const rat = (sw, cw, left) => { rd.sw = sw; rd.cw = cw; rd.left = left; fire(s.W, rrow, 'scroll'); fire(s.W, s.W, 'resize'); s.roFire(rrow); return state(rrow); };
    f5.fit = rat(400, 400, 0) === 'false/false';
    f5.start = rat(560, 400, 0) === 'true/false';
    f5.middle = rat(560, 400, -80) === 'true/true';
    f5.end = rat(560, 400, -160) === 'false/true';
    row('f5', 'rtl — at the start the chips are hidden on the physical left; at the far end on the right', f5);
    s.dom.window.close();
  } catch (e) {
    ok(false, T + 'f0 the pin ran to its end — ' + String(e && e.stack || e).slice(0, 300));
    try { s.dom.window.close(); } catch (e2) { /* closed */ }
  }
}
