/* ==== artbatch2 item 2 (rulings 2682 (3), 2607; DECISIONS #2702) — Dunes, the default chat background, and Contours; both in dark ====
 *  (1) the list has three choices in the order None · Dunes · Contours (the REAL Chat appearance screen); with nothing stored Dunes is the
 *      picked one; a tap on Contours stores 'rings'
 *  (2) the THREE ladders (chat.html head script, its live read, settings.html): 'rings' is kept by each; nothing stored, 'contours' (a
 *      retired style that devices hold) and an unknown value are 'dunes' in each; a stored None stays None
 *  (3) the tile: one data: picture of ours, 480 × 720, only fragment references in it, no address, no @import in the sheet; the
 *      generator draws it and reads no file; desktop draws it at 1320 × 1980, and as wide as a wider window (no repeat on a window)
 *  (4) the paint, by the cascade, on every canvas: dark Contours has the canvas's three colours and the two-corner glow,
 *      dark Dunes the colours and NO glow, light Dunes the colours, light Contours nothing new; None (level 0) has no
 *      pattern and a glow of alpha 0 (the glow's alpha multiplies --chat-pattern-opacity)
 *  (5) the strength of dark Dunes per canvas stays at or under the measured value (the incoming bubble stays clear of the folds)
 * LIMITS: jsdom paints nothing: the bubble numbers are in the handoff, measured on pictures of the built page.
 * Deliberate breaks (breaks.mjs): another default in the head script / the live read / settings.html / the :root block → (2), each alone ·
 *  'contours' kept by a ladder → (2) · the desktop size out → (3) · an https address in the tile → (3) · the glow for dunes → (4) ·
 *  the glow with a constant alpha → (4) · --chat-dunes-k 1.9 on Aurora → (5). */
import { aKit } from '../pins-s11/a-kit.mjs';
import { cascade } from '../pins-s19/r-cascade.mjs';
export default async function (h) {
  const { ok, sleep, readFileSync, join, root, stripCssComments } = h;
  const K = aKit(h);
  const all = (o) => Object.values(o).every((x) => x === true);
  const rep = (o) => (all(o) ? '' : ' — ' + JSON.stringify(o));
  const KEY = 'spixi.chat.patternstyle';
  const shut = (s) => { try { s.close(); } catch (e) { /* */ } };
  const css = stripCssComments(readFileSync(join(root, 'Spixi/Resources/Raw/html/spixi.chat-pattern.css'), 'utf8'));
  const css0 = readFileSync(join(root, 'src/styles/chat-pattern.css'), 'utf8');
  const gen = h.stripCode(readFileSync(join(root, 'scripts/generate-chat-pattern.mjs'), 'utf8'));

  /* (1) + the settings ladder */
  const appearance = async (storage) => {
    const s = await K.boot('settings.html', { storage });
    [...s.d.querySelectorAll('button.c-settings__row')].find((x) => /Chat appearance/.test(x.textContent || '')).click();
    await sleep(250);
    const g = s.d.querySelector('.c-settings-swatches--style');
    const ids = g ? [...g.children].map((b) => b.dataset.value) : [];
    const names = g ? [...g.children].map((b) => b.getAttribute('aria-label')) : [];
    const on = g ? [...g.children].filter((b) => b.getAttribute('aria-checked') === 'true').map((b) => b.dataset.value) : [];
    const pv = s.d.querySelector('.c-settings-appearance__preview');
    return { s, g, ids, names, on: on.join(), preview: pv ? pv.getAttribute('data-chat-pattern') : '' };
  };
  const set = {};
  try {
    const r = {};
    let a = await appearance({});
    r.order = a.ids.join() === 'none,dunes,rings' && a.names.join() === 'None,Dunes,Contours';
    r.defaultDunes = a.on === 'dunes';
    set.none = a.preview;
    [...a.g.children].find((b) => b.dataset.value === 'rings').click(); await sleep(30);
    r.stores = a.s.W.localStorage.getItem(KEY) === 'rings';
    r.checked = [...a.g.children].filter((b) => b.getAttribute('aria-checked') === 'true').map((b) => b.dataset.value).join() === 'rings';
    r.noErr = a.s.errs.filter((e) => /ReferenceError|TypeError|SyntaxError/.test(e)).length === 0;
    shut(a.s);
    a = await appearance({ [KEY]: 'rings' }); set.rings = a.preview; r.reopened = a.on === 'rings'; shut(a.s);
    a = await appearance({ [KEY]: 'contours' }); set.waves = a.preview; r.waves = a.on === 'dunes'; shut(a.s);
    a = await appearance({ 'spixi.chat.pattern': '0' }); r.none = a.on === 'none'; shut(a.s);
    a = await appearance({ [KEY]: 'matrix"><img src=x>' }); set.junk = a.preview; shut(a.s);
    ok(all(r), '★ artbatch2 (P1): Background offers None · Dunes · Contours in this order; Dunes is picked when nothing or a retired style is stored; a stored None stays; a tap on Contours stores it, checks it and it is there again when the screen opens' + rep(r));
  } catch (e) { ok(false, '★ artbatch2 (P1) threw: ' + e.message); }

  /* (2) */
  try {
    const got = { settings: set, head: {}, live: {} };
    const html = readFileSync(join(root, 'Spixi/Resources/Raw/html/chat.html'), 'utf8');
    const head = (/<script>(\(function\(\)\{var r=document\.documentElement\.style,de=[\s\S]*?)<\/script>/.exec(html) || [])[1] || '';
    const runHead = (v) => { const attrs = {}; const el = { style: { setProperty() {} }, hasAttribute: () => false, setAttribute: (k, x) => { attrs[k] = x; } };
      new Function('document', 'localStorage', head)({ documentElement: el }, { getItem: (k) => (k === KEY ? v : null) }); return attrs['data-chat-pattern']; };
    got.head = { none: runHead(null), rings: runHead('rings'), waves: runHead('contours'), junk: runHead('matrix"><img src=x>') };
    const s = await K.boot('chat.html', { wait: 900 });
    const R = s.d.documentElement;
    const live = async (v) => { if (v == null) s.W.localStorage.removeItem(KEY); else s.W.localStorage.setItem(KEY, v); s.W.dispatchEvent(new s.W.Event('focus')); await sleep(30); return R.getAttribute('data-chat-pattern'); };
    got.live.rings = await live('rings'); got.live.junk = await live('matrix"><img src=x>'); got.live.rings2 = await live('rings'); got.live.waves = await live('contours'); await live('rings'); got.live.none = await live(null);
    shut(s);
    const want = (o) => o.none === 'dunes' && o.rings === 'rings' && o.waves === 'dunes' && o.junk === 'dunes';
    const rootBlock = css0.slice(css0.indexOf(':root {'), css0.indexOf('[data-chat-pattern='));
    const r = { head: want(got.head), live: want(got.live) && got.live.rings2 === 'rings', settings: want(got.settings), sheet: /--chat-pattern-uri: var\(--chat-pattern-uri-dunes\);/.test(rootBlock) };
    ok(all(r), '★ artbatch2 (P2): the three ladders of the pattern (chat.html before the first paint, its live read, Settings) all keep a stored Contours (rings), and all answer Dunes for nothing stored, for the retired contours and for an unknown value' + (all(r) ? '' : ' — ' + JSON.stringify({ r, got })));
  } catch (e) { ok(false, '★ artbatch2 (P2) threw: ' + e.message); }

  /* (3) */
  try {
    const r = {};
    const m = /--chat-pattern-uri-dunes:\s*url\("data:image\/svg\+xml,([^"]*)"\)/.exec(css0);
    const svg = m ? decodeURIComponent(m[1]) : '';
    r.tile = /^<svg width='480' height='720' viewBox='0 0 480 720'/.test(svg) && (svg.match(/<path /g) || []).length === 12;
    r.own = /buildDunesSvg\(\)/.test(gen) && !/\breadFile|existsSync/.test(gen);   // drawn by the generator, which reads no file
    const refs = [...svg.matchAll(/url\(([^)]*)\)|(?:href|src)=|\son\w+=|<(?:script|style|image|foreignObject|use)\b/gi)].filter((x) => !/^url\(#d\d\)$/.test(x[0]));
    r.closed = refs.length === 0 && svg.replace("xmlns='http://www.w3.org/2000/svg'", '').search(/https?:|\/\//i) < 0;
    r.small = svg.length < 11000;
    r.sheet = !/@import/i.test(css0) && [...css0.matchAll(/url\(\s*["']?([^)"']{0,24})/g)].every((x) => /^(?:data:image\/svg|%23d\d$)/.test(x[1]));
    r.phone = /--chat-pattern-size-dunes:\s*480px 720px/.test(css);
    r.desktop = /:root\[data-desktop\]\s*\{\s*--chat-pattern-size-dunes:\s*max\(1320px, ?100vw\) max\(1980px, ?150vw\);?\s*\}/.test(css);
    ok(all(r), '★ artbatch2 (P3): the Dunes tile is our own picture inside the sheet (a data: picture, only fragment references, no address), 480 × 720 on the phone, and on a desktop 1320 × 1980 or as wide as the window' + rep(r));
  } catch (e) { ok(false, '★ artbatch2 (P3) threw: ' + e.message); }

  /* (4) (5) */
  try {
    const s = await K.boot('chat.html', { wait: 700 });
    const R = s.d.documentElement, canvas = s.d.querySelector('.c-chat-canvas');
    const C = cascade(s.W);
    const tok = (n) => s.W.getComputedStyle(R).getPropertyValue(n).trim();
    const G = ['flat', 'gradient', 'blue', 'green', 'aurora', 'dusk', 'ocean'];
    const MAX = { flat: 1.6, gradient: 1.7, blue: 1.5, green: 1.15, aurora: 1.05, dusk: 1.5, ocean: 1.2 };
    const bad = [], kBad = [], paints = new Set();
    for (const th of ['light', 'dark']) for (const g of G) for (const p of ['rings', 'dunes']) {
      R.setAttribute('data-theme', th); R.setAttribute('data-chat-ground', g); R.setAttribute('data-chat-pattern', p);
      const paint = tok('--chat-pattern-paint'), glow = tok('--chat-pattern-glow'), own = tok('--chat-paint'), k = tok('--chat-pattern-k');
      const wantPaint = th === 'dark' || p === 'dunes', wantGlow = th === 'dark' && p !== 'dunes';
      const okPaint = wantPaint ? /--chat-paint|linear-gradient/.test(paint) && /^linear-gradient\(165deg, ?#[0-9A-F]{6} 5%, ?#[0-9A-F]{6} 55%, ?#[0-9A-F]{6} 100%\)$/i.test(own) : paint === '';
      const okGlow = wantGlow ? (glow.match(/radial-gradient/g) || []).length === 2 && /--chat-glow-on|--chat-pattern-opacity/.test(glow + tok('--chat-glow-on')) && ['--chat-glow-a', '--chat-glow-b'].every((n) => /^\d+, ?\d+, ?\d+$/.test(tok(n)) && !/^0, ?0, ?0$/.test(tok(n)))   /* its own colour, not the default of :root */ : glow === '';
      if (!okPaint || !okGlow) bad.push([th, g, p, okPaint, okGlow]);
      if (wantPaint) paints.add(th + own);
      if (th === 'dark' && p === 'dunes' && !(parseFloat(tok('--chat-dunes-k')) <= MAX[g] && /--chat-dunes-k/.test(k + css))) kBad.push([g, tok('--chat-dunes-k')]);
    }
    const op = C.win(canvas, 'opacity', { pseudo: true }).replace(/\s+/g, '');
    const r = { all: bad.length === 0, fourteen: paints.size === 14,
      image: /var\(--chat-pattern-paint, ?none\)/.test(C.win(canvas, 'background-image', { pseudo: true })),
      ground: /var\(--chat-pattern-glow, ?none\), ?var\(--gradient-chat\)/.test(stripCssComments(readFileSync(join(root, 'src/styles/components/message-bubble.css'), 'utf8'))),
      level: op === 'calc(var(--chat-pattern-opacity)*var(--chat-pattern-k,1))',
      glowOff: /--chat-glow-on:\s*min\(1, ?calc\(var\(--chat-pattern-opacity\) ?\* ?100\)\)/.test(css) && (css.match(/rgba\(var\(--chat-glow-[ab]\), ?calc\(var\(--chat-glow-on\) ?\* ?0?\.2[24]\)\)/g) || []).length === 2 };
    shut(s);
    ok(all(r), '★ artbatch2 (P4): on all seven canvases dark Contours is drawn in the three colours of the canvas over a two-corner glow, Dunes in the colours and with no glow; light Contours does not change; the glow and the lines both go with the level (None = nothing)' + (all(r) ? '' : ' — ' + JSON.stringify({ r, bad: bad.slice(0, 6) })));
    ok(kBad.length === 0 && /\[data-chat-pattern='dunes'\] \{[^}]*--chat-pattern-k: var\(--chat-dunes-k\);/.test(css0),
      '★ artbatch2 (P5): dark Dunes keeps its measured strength per canvas or less, so that the incoming bubble stays clear of the brightest fold' + (kBad.length ? ' — ' + JSON.stringify(kBad) : ''));
  } catch (e) { ok(false, '★ artbatch2 (P4) threw: ' + e.message); }
}
