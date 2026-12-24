/* ==== artbatch4 — the sent bubble in dark with less colour, and the two moves on Chat appearance ====
 *  (F1) on the BUILT chat.html, dark: --surface-bubble-sent and --gradient-bubble-sent of the seven canvases are the ruled values (ruling
 *       2753 (1)), on the chat root and on a descendant with its own data-chat-ground (the Settings preview and its tiles)
 *  (F2) on the BUILT settings.html, phone and desktop form: the preview card holds, in this order, the text size label, the preview, the size
 *       slider, the bubble colour and its swatches, the corners and their slider; each control has its label in that card; a pick there
 *       changes the preview of the same card; no other card holds one of them
 *  (F3) one card holds the Canvas row and then the Background tiles; the cards after the preview card are that card, Theme, the list card
 *  (F4) two columns: in every window height from the pinned limit up, the preview card fits (the height rule of the preview is read from the
 *       built CSS and computed; the rest of the card, 352 px with the bar and the gap above it, is the height measured in Chromium in 14
 *       languages); under that limit the column is not pinned
 * LIMITS: no layout (jsdom). F4 trusts the 352 px: a taller label or slider is not seen here. The floors of the sent colours are in
 *   pins-photo1b/g-tokens.mjs (F2, F5, F6) and pins-s20g/c-n1.mjs. F2 and F3 read the component as the page builds it, not a picture.
 * Deliberate breaks: breaks.mjs (one per clause). */
import { aKit } from '../pins-s11/a-kit.mjs';

export default async function (h) {
  const { ok, root, readFileSync, join, stripCssComments } = h;
  const K = aKit(h);
  const all = (o) => Object.values(o).every((x) => x === true);
  const rep = (r, m) => ' — ' + JSON.stringify(r) + (m ? ' · ' + JSON.stringify(m) : '');
  const RULED = { flat: '#244b8d', gradient: '#4a38ab', blue: '#3d4daa', green: '#215e42', aurora: '#6639a2', dusk: '#9e3164', ocean: '#2a7194' };
  let s = null;
  try {
    s = await K.boot('chat.html', { theme: 'dark' });
    { const { d, W } = s, R = d.documentElement, r = {}, off = [];
      R.setAttribute('data-theme', 'dark'); R.removeAttribute('data-chat-sent');
      const both = (el) => ['--surface-bubble-sent', '--gradient-bubble-sent'].map((n) => W.getComputedStyle(el).getPropertyValue(n).trim().toLowerCase());
      for (const [g, v] of Object.entries(RULED)) {
        R.setAttribute('data-chat-ground', g); const chat = both(R);
        R.removeAttribute('data-chat-ground'); const t = d.createElement('div'); t.setAttribute('data-chat-ground', g); d.body.append(t); const tile = both(t); t.remove();
        r[g] = [...chat, ...tile].every((x) => x === v); if (!r[g]) off.push([g, v, chat, tile]); }
      ok(all(r), '★ artbatch4 (F1): in dark the sent bubble of the seven canvases has the ruled colour (OKLab chroma × 0.88), in the chat and on a Settings tile' + rep(r, off)); }
    s.close(); s = null;

    s = await K.boot('settings.html');
    const { d, W } = s, F2 = {}, F3 = {}, seen = {};
    const A = '.c-settings-appearance__';
    for (const isDesktop of [false, true]) {
      const f = isDesktop ? 'Desk' : 'Phone', set = (o, k, v) => { o[k + f] = v === true; };
      const el = W.Spixi.createChatAppearance({ isDesktop, theme: 0, onTheme() {}, onPreviewLines() {}, onListDensity() {} });
      d.body.append(el);
      const q = (x) => el.querySelector(A + x), cards = [...el.querySelectorAll(A + 'card')];
      const name = (n) => (n.matches('h3') ? 'h3' : ['preview', 'size', 'colours', 'corners', 'ground'].find((x) => n.matches(A + x)) || (n.matches('.c-settings-swatches--style') ? 'background' : n.className));
      const parts = (c) => (c ? [...c.children].map(name).join(' ') : '');
      const pc = q('card--preview'), cc = q('ground') && q('ground').closest(A + 'card');
      seen[f] = [parts(pc), parts(cc)];
      set(F2, 'order', parts(pc) === 'h3 preview size h3 colours h3 corners');
      set(F2, 'onlyThere', !!pc && ['size', 'colours', 'corners', 'preview'].every((x) => el.querySelectorAll(A + x).length === 1 && pc.contains(q(x))));
      const lab = (x) => { const n = q(x), c = n && (n.matches('[aria-labelledby]') ? n : n.querySelector('[aria-labelledby]')), l = c && d.getElementById(c.getAttribute('aria-labelledby')); return !!l && l.nextElementSibling === (x === 'size' ? q('preview') : n) && !!l.textContent; };
      set(F2, 'labels', ['size', 'colours', 'corners'].every(lab));
      const pv = pc && pc.querySelector(A + 'preview'), cr = pc && pc.querySelector(A + 'corners input'), teal = pc && pc.querySelector(A + 'colour[data-value="teal"]');
      if (teal) teal.click(); if (cr) { cr.value = '9'; cr.dispatchEvent(new W.Event('input')); }
      set(F2, 'live', !!pv && pv.getAttribute('data-chat-sent') === 'teal' && pv.style.getPropertyValue('--bubble-radius') === '9px');
      set(F3, 'oneCard', parts(cc) === 'h3 ground h3 background');
      set(F3, 'sevenAndTiles', !!cc && cc.querySelectorAll(A + 'dot').length === 7 && cc.querySelectorAll('.c-settings-swatch').length === 4);
      const kind = (c) => (c === pc ? 'preview' : c === cc ? 'canvas' : c.matches(A + 'card--theme') ? 'theme' : c.matches(A + 'card--list') ? 'list' : '?');
      set(F3, 'cards', [q('col--a'), q('col--b')].map((c) => (c ? [...c.children].map(kind).join(' ') : '')).join(' | ') === 'preview | canvas theme list' && cards.length === 4);
      el.release(); el.remove();
    }
    F2.noErr = K.noErr(s.errs);
    ok(all(F2), '★ artbatch4 (F2): Chat appearance — the text size, the bubble colour and the corners stand in the preview card, each with its label, and change the preview above them (phone and desktop form)' + rep(F2, seen));
    ok(all(F3), '★ artbatch4 (F3): Chat appearance — Canvas and Background are one card; then Theme, then the list card' + rep(F3, seen));

    const css = stripCssComments(readFileSync(join(root, 'Spixi/Resources/Raw/html/settings.html'), 'utf8')), F4 = {};
    const rule = /\.c-settings-appearance__body\[data-cols\] \.c-chat-canvas\.c-settings-appearance__preview \{([^}]*)\}/.exec(css), m = /(?:^|[;\s])height: clamp\((\d+)px, calc\(100vh - (\d+)px\), (\d+)px\);/.exec(rule ? rule[1] : '');
    const st = /@media \(max-height: (\d+)px\) \{\s*\.c-settings-appearance__body\[data-cols\] \.c-settings-appearance__col--a \{ position: static; \}\s*\}/.exec(css);
    const pin = css.indexOf('.c-settings-appearance__body[data-cols] .c-settings-appearance__col--a { position: sticky;');
    const lim = st ? +st[1] : NaN, height = (vh) => Math.min(+m[3], Math.max(+m[1], vh - +m[2])), REST = 352;
    const cut = []; if (m && st) for (let vh = lim + 1; vh <= 1600; vh++) if (height(vh) + REST > vh) cut.push(vh);
    F4.rule = !!m; F4.fits = !!m && !!st && cut.length === 0; F4.fourMessages = !!m && +m[1] >= 264;
    F4.scrollsBelow = !!st && pin > -1 && st.index > pin && lim < 660;   // a 1280 × 700 window with its title bar still pins
    F4.foot = !!rule && /justify-content: flex-end;/.test(rule[1]);
    ok(all(F4), '★ artbatch4 (F4): two columns — the whole preview card fits in every window height from the pinned limit up, and under it the column scrolls with the page' + rep(F4, { height: m && m[0].trim(), pinnedFrom: lim + 1, at700: m && height(700), at800: m && height(800), cut: cut.slice(0, 3) }));
  } catch (e) { ok(false, '★ artbatch4 (F0): the pins ran — ' + String(e && e.stack || e).slice(0, 400)); }
  finally { if (s) s.close(); }
}
