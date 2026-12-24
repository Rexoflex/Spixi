/* ==== S8 PICKS (P-G) — #1237 FOUR CHAT GROUNDS IN BOTH THEMES (Solid · Brand · Green · Blue), on the BUILT shells (jsdom).
 * A stored `spixi.chat.ground` (a Map-backed localStorage stub, installed before parse) is read by ALL THREE #690 ladders:
 *   · chat.html — the PRE-PAINT head script (the FIRST data-chat-ground write, recorded at setAttribute) and the live
 *     re-resolve (the attribute after the screen is up): 'blue' / 'green' survive both; an unknown or an s8x scratch id
 *     ('x-b1') lands on 'flat' in both
 *   · settings.html readChatPrefs → Settings → Chat appearance: FOUR dots in BOTH themes, in order flat · gradient ·
 *     green · blue, named Solid / Brand gradient / Green gradient / Blue gradient, the STORED one checked (blue, and green
 *     in dark — it used to be light-only and showed the flat dot), the preview stamped with it; a tap writes the pref
 *   · the BUILT token sheet paints each new ground with Damir's picked values: light blue = B1 Sky, dark green = DG1
 *     Forest, dark blue = DB1 Azure (each with its own ink and select-row gap); the dark-blue notice card gets the
 *     #1066 hairline; the two new dark dots paint their ground's top stop ==== */
export default async function (h) {
  const { ok, root, readFileSync, join, JSDOM, VirtualConsole, sleep, stripCssComments } = h;
  const b64 = (x) => Buffer.from(String(x), 'utf8').toString('base64');
  const boot = async (file, store, { wait = 1400 } = {}) => {
    const f = join(root, 'Spixi/Resources/Raw/html', file);
    const errs = [], writes = [], sent = [];
    const vc = new VirtualConsole();
    vc.on('jsdomError', (e) => { const m = String(e.message); if (!/navigation|Not implemented|Could not parse CSS/i.test(m)) errs.push(m); });
    const dom = new JSDOM(readFileSync(f, 'utf8'), {
      runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'file://' + f + '?mobile=1', virtualConsole: vc,
      beforeParse(w) {
        w.matchMedia = (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
        try { w.HTMLCanvasElement.prototype.getContext = () => null; } catch (e) {}
        w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
        w.Element.prototype.scrollIntoView = function () {};
        const m = new Map(Object.entries(store));
        const ls = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } };
        Object.defineProperty(w, 'localStorage', { configurable: true, get: () => ls });
        w.__store = m;
        const sa = w.Element.prototype.setAttribute;
        w.Element.prototype.setAttribute = function (n, v) { if (n === 'data-chat-ground' && this === w.document.documentElement) writes.push(String(v)); return sa.call(this, n, v); };
        const sym = Object.getOwnPropertySymbols(w.location).find((s) => s.description === 'impl');
        const impl = sym ? w.location[sym] : null;
        if (impl) Object.defineProperty(impl, 'href', { configurable: true, get() { return 'file://' + f; }, set(v) { const c = String(v); if (/^ixian:/.test(c)) sent.push(c); } });
      },
    });
    await sleep(wait);
    const W = dom.window;
    const push = (fn, ...a) => W.executeUiCommand(W[fn], ...a.map((x) => (x == null ? null : b64(x))));
    return { dom, W, d: W.document, push, errs, writes, sent };
  };
  const noErr = (errs) => errs.filter((e) => /ReferenceError|TypeError|dispatch failed/.test(e)).length === 0;

  /* —— 1. chat.html: the head script + the live re-resolve —— */
  try {
    const r = {};
    for (const [stored, want] of [['blue', 'blue'], ['green', 'green'], ['gradient', 'gradient'], ['x-b1', 'flat'], ['nope', 'flat']]) {
      const s = await boot('chat.html', { 'spixi.chat.ground': stored });
      s.push('onChatScreenReady', 'addrPeer');
      await sleep(150);
      const head = s.writes[0];
      const live = s.d.documentElement.getAttribute('data-chat-ground');
      r[stored] = head === want && live === want && s.writes.every((v) => v === want) && noErr(s.errs);
      if (!r[stored]) r[stored + '_got'] = JSON.stringify(s.writes) + ' live=' + live;
      s.dom.window.close();
    }
    /* the LIVE ladder on its own: a pick made in Settings while the chat is open (the storage / focus re-resolve) */
    {
      const s = await boot('chat.html', { 'spixi.chat.ground': 'flat' });
      s.push('onChatScreenReady', 'addrPeer');
      await sleep(100);
      const seq = [];
      for (const v of ['blue', 'green', 'x-db1', 'blue', 'nope']) {
        s.W.__store.set('spixi.chat.ground', v);
        s.W.dispatchEvent(new s.W.Event('focus'));
        await sleep(20);
        seq.push(s.d.documentElement.getAttribute('data-chat-ground'));
      }
      r.liveSeq = seq.join() === 'blue,green,flat,blue,flat';
      if (!r.liveSeq) r.liveSeq_got = seq.join();
      s.dom.window.close();
    }
    ok(Object.values(r).every((v) => v === true),
      '★ S8 picks (#1237) the BUILT chat.html admits the four grounds in BOTH of its ladders (the pre-paint head script — the first data-chat-ground write — and the live re-resolve): a stored blue / green / gradient paints as stored before first paint and stays; an unknown value or an s8x scratch id (x-b1) lands on flat; the live re-resolve (a Settings pick while the chat is open) follows blue → green → flat (x-db1) → blue → flat (unknown) — ' + JSON.stringify(r));
  } catch (e) { ok(false, 'S8 #1237 chat ladders THREW: ' + (e && e.stack || e)); }

  /* —— 2. settings.html: readChatPrefs → the Canvas row, both themes —— */
  try {
    const r = {};
    for (const theme of ['light', 'dark']) for (const stored of ['blue', 'green']) {
      const s = await boot('settings.html', { 'spixi.chat.ground': stored });
      const { d, push, W } = s;
      push('setTheme', theme);
      await sleep(120);
      const hub = [...d.querySelectorAll('button, [role="button"]')].find((x) => /^\s*Chat appearance/.test(x.textContent || ''));
      if (hub) hub.click();
      await sleep(250);
      const dots = [...d.querySelectorAll('.c-settings-appearance__dots [role="radio"]')];
      const prev = d.querySelector('.c-settings-appearance__preview');
      const key = theme + ':' + stored;
      /* ★ S17 C RE-BASE (#1334, Damir 15:55): SEVEN canvases in the render's order, renamed (the S8 four keep their ids) */
      const shape = dots.map((b) => b.dataset.value).join() === 'flat,gradient,blue,green,aurora,dusk,ocean'
        && dots.map((b) => b.getAttribute('aria-label')).join('|') === 'Mist|Iris|Spixi|Meadow|Aurora|Dusk|Ocean'
        && dots.every((b) => b.querySelector('.c-settings-appearance__dot-face').getAttribute('data-chat-ground') === b.dataset.value);
      const checked = dots.filter((b) => b.getAttribute('aria-checked') === 'true').map((b) => b.dataset.value).join();
      let wrote = null;
      const other = dots.find((b) => b.dataset.value === (stored === 'blue' ? 'green' : 'blue'));
      if (other) { other.click(); await sleep(20); wrote = W.__store.get('spixi.chat.ground'); }
      r[key] = shape && checked === stored && !!prev && prev.getAttribute('data-chat-ground') === (other ? other.dataset.value : stored) && wrote === (stored === 'blue' ? 'green' : 'blue') && noErr(s.errs);
      if (!r[key]) r[key + '_got'] = JSON.stringify({ n: dots.length, checked, wrote, theme: d.documentElement.getAttribute('data-theme') });
      s.dom.window.close();
    }
    ok(Object.values(r).every((v) => v === true),
      '★ S8 picks (#1237) the BUILT settings.html (the third ladder, readChatPrefs) opens Chat appearance with FOUR canvas dots in BOTH themes — Solid · Brand gradient · Green gradient · Blue gradient, each face painting its own ground — the STORED one checked (green in dark too: it is no longer light-only), and a tap writes the new ground and re-stamps the preview — ' + JSON.stringify(r));
  } catch (e) { ok(false, 'S8 #1237 settings ladder THREW: ' + (e && e.stack || e)); }

  /* —— 3. the BUILT token sheet + the shells' inlined component css carry the picked values —— */
  {
    const html = join(root, 'Spixi/Resources/Raw/html');
    const tk = stripCssComments(readFileSync(join(html, 'spixi.tokens.css'), 'utf8'));
    const chatH = stripCssComments(readFileSync(join(html, 'chat.html'), 'utf8'));       // the component css is inlined per shell
    const setH = stripCssComments(readFileSync(join(html, 'settings.html'), 'utf8'));
    const rule = (css, sel) => {
      const esc = sel.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(',\\s*');
      const m = new RegExp(esc + '\\s*\\{([^}]*)\\}').exec(css);
      return m ? m[1] : '';
    };
    const L = (g) => [":root:not([data-theme='dark'])[data-chat-ground='" + g + "']", ":root:not([data-theme='dark']) [data-chat-ground='" + g + "']"];
    const D = (g) => [":root[data-theme='dark'][data-chat-ground='" + g + "']", ":root[data-theme='dark'] [data-chat-ground='" + g + "']"];
    const lb = rule(tk, L('blue')), dg = rule(tk, D('green')), db = rule(tk, D('blue'));
    const has = (body, decl) => body.replace(/\s+/g, ' ').includes(decl);
    const c = {
      lightBlue: has(lb, '--gradient-chat: linear-gradient(180deg, #CCDDEE 0%, #C7D6ED 50%, #C4CFE9 100%), var(--chat-canvas-base);') && has(lb, '--chat-pattern-ink: #233B60;') && has(lb, '--surface-select-row-gap: #AFC1E5;'),   // ★ photo1b (#1644 Calmer 1): was #C9DDF2 → #C5D6F1 → #C2CFEE · ink #1E3A66 · gap #ADC1E9
      /* ★ S17 C v3 RE-BASE (Damir 21:50): the dark Meadow / Spixi are FULL COVERAGE (no fade to the canvas), new gaps.
         ★ S19 option B RE-BASE (Damir pick, "Dark Bubble Options"): every dark stop L × 0.85, the gaps re-derived over the new middle —
         Meadow #05221A → #05130F gap #1E3748 (was #0F2C23 → #0B1A16, #243E4E) · Spixi #06193E → #050D28 gap #1E3160 (was #0F2349 → #0A1430, #233867) */
      darkGreen: has(dg, '--gradient-chat: linear-gradient(160deg, #09100D 0%, #040706 100%), var(--chat-canvas-base);') && has(dg, '--chat-pattern-ink: #C8E4D0;') && has(dg, '--surface-select-row-gap: #1F2C40;'),   // ★ photo1b (#1644 Calmer 2): was #001A12 → #020D0A · ink #BFE8CB · gap #1B3243   // re-based by S20 R (#1377 D: L × 0.85 again; was #05221A → #05130F gap #1E3748)
      darkBlue: has(db, '--gradient-chat: linear-gradient(160deg, #080D17 0%, #04060C 100%), var(--chat-canvas-base);') && has(db, '--chat-pattern-ink: #C9DCF1;') && has(db, '--surface-select-row-gap: #1F2A46;'),   // ★ photo1b (#1644 Calmer 2): was #021135 → #020721 · ink #C2DDFB · gap #1C2C5A   // re-based by S20 R (#1377 D; was #06193E → #050D28 gap #1E3160)
      noticeEdge: !rule(chatH, D('blue').map((x) => x + ' .c-sysnotice__card')),   /* ★ #1354 RE-BASE: the hairline RETIRED — the neutral card shares no canvas's hue */
      /* ★ S17 C RE-BASE (#1334): the dark "top stop" dot faces are RETIRED — a 92 × 124 mini chat paints the whole ramp
         through --gradient-chat (the same token rules the chat uses), so no dark tile reads as a black disc */
      dotGreen: !rule(setH, [":root[data-theme='dark'] .c-settings-appearance__dot-face[data-chat-ground='green']"]),
      dotBlue: !rule(setH, [":root[data-theme='dark'] .c-settings-appearance__dot-face[data-chat-ground='blue']"]) && /\.c-settings-appearance__dot-face \{[^}]*background: var\(--gradient-chat\)/.test(setH),
      noScratch: !/data-chat-ground[=^]+'x-/.test(tk + chatH + setH) && !/__s8x/.test(chatH),
    };
    ok(Object.values(c).every(Boolean),
      '★ S8 picks (#1237) the BUILT sheets paint Damir\'s picks — light blue = B1 Sky, now the photo1b Calmer 1 pick (#CCDDEE → #C7D6ED → #C4CFE9, ink #233B60; was #C9DDF2 → #C5D6F1 → #C2CFEE, ink #1E3A66), dark green = DG1 Forest, now artbatch3 (#09100D → #040706, ink #C8E4D0; was #001A12 → #020D0A, ink #BFE8CB), dark blue = DB1 Azure, now artbatch3 (#080D17 → #04060C, ink #C9DCF1; was #021135 → #020721, ink #C2DDFB), each with its own select-row gap; the dark-blue notice card carries the #1066 hairline; the two new dark dots paint their ground\'s top; no s8x scratch ground (x-*) ships — ' + JSON.stringify(c));
  }
}
