/* ==== artbatch3 — the flat tonal button and the update card on a very narrow screen ====
 * On the BUILT pages, by the cascade (which rule wins for a real element in a given state and at a given width):
 *  (L1) the tonal button is flat: at rest, hovered and pressed, in both themes, neither the button nor its ::before / ::after wins a
 *       box-shadow or a picture (gradient, url). Read on the two real buttons of index.html ("Add app" of the Apps bar, "View on ixiscope"
 *       of the sheet, full width) and, with a probe button, against the sheets of every other built page that has the tonal type
 *  (L2) its state is told by the fill alone: three colours, every pair ≥ 1.1 : 1 (measured lowest: 1.12, rest to hover in light)
 *  (L3) the update card at 260, 320 and 359 px: the title keeps clear of the X only, the text has the full width, the link ends left of
 *       the peek, the lines above the link end above the peek; the picture is a strip at the bottom. The place of the peek is computed
 *       from the drawing itself (its figure, scaled to the strip)
 *  (L4) the same card at 360, 390 and 1280 px: the 84 px clearance of title and text, the full picture
 *  (L5) the picture is ONE data: picture, written once in the page; it names no address and nothing of the card draws another url
 * LIMITS: no layout and no paint (jsdom): the wrap of a long label, the drawn colours and the contrast of the text on the picture were
 *   measured in Chromium, not here. A selector with :not(:hover) or :not(:active), a rule with :focus and an animation are not read; a rule
 *   inside @supports counts as applied. "Above the peek" takes one line of the link (44 px); more lines only add room. The other pages get
 *   a probe directly in body, so a rule that raises a tonal button only inside one of THEIR components is not seen.
 * Deliberate breaks: breaks-look.mjs (one per clause). */
import { aKit } from '../pins-s11/a-kit.mjs';
import { cascade } from '../pins-s19/r-cascade.mjs';

/* the winner like r-cascade.mjs (its rule list is used), and in addition a width, :active and ::after */
function winner(W) {
  const { rules } = cascade(W);
  const split = (s, sep) => { const out = []; let n = 0, c = ''; for (const ch of s) { if (ch === '(') n++; if (ch === ')') n--; if (ch === sep && n === 0) { out.push(c.trim()); c = ''; } else c += ch; } if (c.trim()) out.push(c.trim()); return out; };
  const spec = (sel) => {
    let s = sel, a = 0, b = 0, c = 0; const take = (re, f) => { s = s.replace(re, () => { f(); return ' '; }); };
    for (let i = 0; i < 5; i++) s = s.replace(/:(?:not|is)\(([^()]*)\)/g, ' $1');
    take(/::[\w-]+/g, () => c++); take(/\[[^\]]*\]/g, () => b++); take(/#[\w-]+/g, () => a++); take(/\.[\w-]+/g, () => b++); take(/:[\w-]+(\([^)]*\))?/g, () => b++);
    (s.match(/(^|[\s>+~])[a-zA-Z][\w-]*/g) || []).forEach(() => c++);
    return a * 10000 + b * 100 + c;
  };
  const feature = (f, o) => { let m;
    if (/^(all|screen)$/.test(f)) return true;
    if ((m = /^\(\s*(max|min)-width:\s*([\d.]+)px\s*\)$/.exec(f))) return m[1] === 'max' ? o.width <= +m[2] : o.width >= +m[2];
    if (/^\(\s*(any-)?hover:\s*hover\s*\)$|^\(\s*(any-)?pointer:\s*fine\s*\)$/.test(f)) return !!o.hover;
    if (/^\(\s*prefers-reduced-motion:\s*no-preference\s*\)$/.test(f)) return true;
    return false; };
  const applies = (media, o) => media.every((m) => split(m, ',').some((q) => q.split(/\s+and\s+/i).every((f) => feature(f.trim(), o))));
  const list = [];
  rules.forEach(({ r, media }, idx) => { for (const sel of split(r.selectorText, ',')) list.push({ r, media, idx, sel, sp: spec(sel) }); });
  /* props: the first one that a rule sets is its value (a longhand before its shorthand) */
  return (el, props, o) => {
    let best = null;
    for (const x of list) {
      const p = props.find((q) => x.r.style.getPropertyValue(q)); if (!p) continue;
      const ps = (/::?(before|after)\s*$/.exec(x.sel) || ['', ''])[1];
      if (ps !== (o.pseudo || '')) continue;
      let t = x.sel.replace(/::?(before|after)\s*$/, '');
      if (/::|:focus/.test(t)) continue;
      if (/:hover/.test(t)) { if (!o.hover) continue; t = t.replace(/:hover/g, ''); }
      if (/:active/.test(t)) { if (!o.active) continue; t = t.replace(/:active/g, ''); }
      if (!applies(x.media, o)) continue;
      let hit = false; try { hit = el.matches(t.trim() || '*'); } catch (e) { hit = false; }
      if (!hit) continue;
      const imp = x.r.style.getPropertyPriority(p) === 'important' ? 1 : 0;
      if (!best || imp > best.imp || (imp === best.imp && (x.sp > best.sp || (x.sp === best.sp && x.idx >= best.idx)))) best = { imp, sp: x.sp, idx: x.idx, v: x.r.style.getPropertyValue(p).trim() };
    }
    return best ? best.v : '';
  };
}

export default async function (h) {
  const { ok, root, readFileSync, readdirSync, join, JSDOM, VirtualConsole } = h;
  const K = aKit(h);
  const all = (o) => Object.values(o).every((x) => x === true);
  const rep = (r, m) => ' — ' + JSON.stringify(r) + (m ? ' · ' + JSON.stringify(m) : '');
  const rgb = (x) => { const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(x).trim()); return m ? (m[1].length === 3 ? [...m[1]].map((c) => c + c) : m[1].match(/../g)).map((c) => parseInt(c, 16)) : null; };
  const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const dir = join(root, 'Spixi/Resources/Raw/html');
  /* var() is followed from the element up to the root, in the same state */
  const resolver = (win) => (el, v, o) => { let s = v;
    for (let i = 0; i < 12 && /var\(/.test(s); i++) s = s.replace(/var\(\s*(--[\w-]+)\s*(?:,([^()]*))?\)/g, (_, n, fb) => { for (let e = el; e; e = e.parentElement) { const x = win(e, [n], { ...o, pseudo: '' }); if (x) return x; } return fb || 'unset'; });
    return s; };
  const STATES = { Rest: {}, Hover: { hover: true }, Pressed: { hover: true, active: true } };
  /* a page's document: what is raised on this button, and its fills */
  const readButton = (d, win, b, bad, fills) => { const res = resolver(win), R = d.documentElement;
    for (const th of ['light', 'dark']) { R.setAttribute('data-theme', th);
      for (const [n, st] of Object.entries(STATES)) { const o = { width: 390, ...st };
        if (st.active) b.setAttribute('data-pressed', 'control'); else b.removeAttribute('data-pressed');
        for (const pseudo of ['', 'before', 'after']) {
          const sh = res(b, win(b, ['box-shadow'], { ...o, pseudo }), o), im = res(b, win(b, ['background-image', 'background'], { ...o, pseudo }), o);
          if (sh && sh !== 'none') bad['shadow' + n] = false;
          if (/gradient\(|url\(|image-set\(/i.test(im)) bad['image' + n] = false;
        }
        if (fills) (fills[th] = fills[th] || {})[n] = res(b, win(b, ['background-color', 'background'], o), o);
      }
      b.removeAttribute('data-pressed'); } };
  const flat = () => ({ shadowRest: true, shadowHover: true, shadowPressed: true, imageRest: true, imageHover: true, imagePressed: true });

  const EN = 'New version of Spixi (0.9.31) is available. Please update for best experience.';
  let s = null;
  try {
    s = await K.boot('index.html');
    const { d, W } = s, R = d.documentElement, win = winner(W), res = resolver(win);
    /* ── (L1) (L2) the button ── */
    const L1 = flat(), F = {}, inPlace = [];
    const pill = [...d.querySelectorAll('.c-topbar .c-button[data-type="tonal"]')][0];
    d.querySelector('.c-bottomnav__item[data-id="wallet"]').click(); await K.sleep(80);
    const ask = d.querySelector('button[aria-label="Missing a transaction?"]'); if (ask) ask.click(); await K.sleep(80);
    const wide = d.querySelector('.c-button[data-type="tonal"][data-width="full"]');
    for (const [n, b] of [['pill', pill], ['wide', wide]]) if (b) { inPlace.push(n); F[n] = {}; readButton(d, win, b, L1, F[n]); }
    L1.twoReal = inPlace.join() === 'pill,wide';
    const pages = []; L1.pages = true; const raised = [];
    for (const f of readdirSync(dir).filter((x) => /\.html$/.test(x) && x !== 'index.html').sort()) {
      const css = (readFileSync(join(dir, f), 'utf8').match(/<style[^>]*>[\s\S]*?<\/style>/g) || []).filter((x) => /data-(type|theme)=/.test(x) && /c-button/.test(x));
      if (!css.some((x) => /\.c-button\[data-type="tonal"\]/.test(x))) continue;
      const dom = new JSDOM('<!doctype html><html><head>' + css.join('') + '</head><body><button class="c-button" data-type="tonal" data-size="44" data-width="full">x</button></body></html>', { virtualConsole: new VirtualConsole() });
      const bad = {}, fl = {}; readButton(dom.window.document, winner(dom.window), dom.window.document.querySelector('.c-button'), bad, fl);
      pages.push(f); if (Object.keys(bad).length || !fl.light.Rest) { L1.pages = false; raised.push(f); }
      dom.window.close();
    }
    L1.manyPages = pages.length >= 10;
    ok(all(L1), '★ artbatch3 (L1): the tonal button is flat — no box-shadow, no gradient and no picture at rest, hovered or pressed, in both themes: "Add app", "View on ixiscope" and a probe on ' + pages.length + ' other built pages' + rep(L1, { raised }));
    const L2 = {}, low = {};
    for (const n of ['pill', 'wide']) for (const th of ['light', 'dark']) { const x = (F[n] || {})[th] || {}, c = ['Rest', 'Hover', 'Pressed'].map((k) => rgb(x[k]));
      const q = [[0, 1], [1, 2], [0, 2]].map(([a, b]) => (c[a] && c[b] ? cr(c[a], c[b]) : 0));   // no plain colour = 0
      low[n + '-' + th] = q.map((v) => +v.toFixed(2));
      L2[th + 'HoverSeen'] = (L2[th + 'HoverSeen'] ?? true) && q[0] >= 1.1; L2[th + 'PressSeen'] = (L2[th + 'PressSeen'] ?? true) && q[1] >= 1.1 && q[2] >= 1.1; }
    ok(all(L2), '★ artbatch3 (L2): the fill alone tells the state of the tonal button — rest, hover and pressed are three colours, every pair ≥ 1.1 : 1 (rest/hover, hover/pressed, rest/pressed)' + rep(L2, low));

    /* ── (L3) (L4) (L5) the card: the real push of C# ── */
    s.push('setCaps', 'composeSend,hints,updateHelp'); s.push('showWarning', EN); await K.sleep(120);
    const card = d.querySelector('.c-glass-card[data-variant="update"]'), $ = (n) => card.querySelector('.c-glass-card__' + n);
    R.setAttribute('data-theme', 'light');
    const px = (v) => { const m = /^(-?[\d.]+)px$/.exec(v); return m ? +m[1] : v === '0' ? 0 : NaN; };
    const pad = (el, side, o) => { const v = win(el, ['padding-' + side], o), sh = res(el, win(el, ['padding'], o), o).split(/\s+/), i = side === 'right' ? 1 : side === 'bottom' ? 2 : 0;
      return px(v ? res(el, v, o) : sh.length === 1 ? sh[0] || '0' : sh[i] ?? sh[i - 2]); };
    const less = (el, o) => { const m = /^calc\(100% - ([\d.]+)px\)$/.exec(res(el, win(el, ['max-width'], o), o)); return m ? +m[1] : 0; };
    const art = res(card, 'var(--upd-art)', { width: 390 });
    /* (jsdom writes a url without its quotes and with \( \) inside) */
    const svg = (() => { const m = /^url\("?data:image\/svg\+xml,([^"]*?)"?\)$/.exec(art); try { return m ? decodeURIComponent(m[1].replace(/\\([()])/g, '$1')) : ''; } catch (e) { return ''; } })();
    const vb = (/viewBox="([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)" preserveAspectRatio="xMaxYMax meet"/.exec(svg) || []).slice(1).map(Number);
    const fig = (/<g transform="translate\(([\d.]+) ([\d.]+)\) rotate\(0\) scale\(([\d.]+)\)"><defs>/.exec(svg) || []).slice(1).map(Number);   // the figure: 80 wide and high, its foot at the origin
    const layers = (o) => { const v = win(card, ['background'], o); let n = 0, c = ''; const out = []; for (const ch of v) { if (ch === '(') n++; if (ch === ')') n--; if (ch === ',' && !n) { out.push(c.trim()); c = ''; } else c += ch; } out.push(c.trim()); return out; };
    const L3 = { titleClearsX: true, textFull: true, linkClearsPeek: true, textAbovePeek: true, strip: true, drawing: vb.length === 4 && fig.length === 3 }, m3 = {};
    for (const width of [260, 320, 359]) { const o = { width }, L = layers(o);
      const st = /^var\(--upd-art\) right bottom \/ 100% ([\d.]+)px no-repeat$/.exec(L[0] || ''), hgt = st ? +st[1] : NaN;
      if (!(hgt >= 40 && hgt <= 60) || L.length !== 3 || !L.slice(1).every((x) => /^linear-gradient\(/.test(x))) L3.strip = false;
      const k = Math.min((width - 32) / vb[2], (hgt || 52) / vb[3]), peekLeft = (vb[0] + vb[2] - (fig[0] - 40 * fig[2])) * k, peekTop = (vb[1] + vb[3] - (fig[1] - 80 * fig[2])) * k;   // from the right / the lower edge of the card
      const right = pad(card, 'right', o), x = $('close'), xEnd = px(res(x, win(x, ['right'], o), o)) + px(res(x, win(x, ['width'], o), o));
      const tp = pad($('title'), 'right', o); if (!(right + tp >= xEnd && tp <= 40)) L3.titleClearsX = false;
      if (pad($('text'), 'right', o) !== 0) L3.textFull = false;
      if (!(right + less($('link'), o) >= peekLeft + 4)) L3.linkClearsPeek = false;
      /* from the lower edge: the padding, the link (44 px, its margins -8 above and -12 below), then the text */
      const under = pad(card, 'bottom', o) - 12 + px(win($('link'), ['min-height'], o)) - 8; if (!(under >= peekTop + 4)) L3.textAbovePeek = false;
      m3[width] = { peekLeft: +peekLeft.toFixed(1), peekTop: +peekTop.toFixed(1), linkEnds: right + less($('link'), o), textEnds: under, xEnd, title: right + tp }; }
    ok(all(L3), '★ artbatch3 (L3): the update card under 360 px — the title keeps clear of the X only, the text has the full width, the link and the text keep clear of the peek, the picture is a low strip at the bottom' + rep(L3, m3));
    const L4 = { title84: true, text84: true, link: true, full: true, bottom: true };
    for (const width of [360, 390, 1280]) { const o = { width };
      if (pad($('title'), 'right', o) !== 84) L4.title84 = false;
      if (pad($('text'), 'right', o) !== 84) L4.text84 = false;
      if (less($('link'), o) !== 76) L4.link = false;
      if (win(card, ['background'], o) !== '#2a1a80 var(--upd-art) right bottom / 100% 100% no-repeat') L4.full = false;
      if (pad(card, 'bottom', o) !== 16) L4.bottom = false; }
    ok(all(L4), '★ artbatch3 (L4): the update card from 360 px — title and text keep 84 px clear, the full picture stands behind them' + rep(L4));
    const html = readFileSync(join(dir, 'index.html'), 'utf8');
    const heads = svg ? html.split(encodeURIComponent(svg.slice(0, svg.indexOf('<defs>')))).length - 1 : 0;
    const L5 = { data: svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"') && svg.endsWith('</svg>'), once: heads === 1,
      noAddress: !!svg && !/(?:href|src)\s*=|<(?:image|script|style|foreignObject|use|animate|set)\b|\son\w+\s*=|@import|&/i.test(svg) && !/:\/\//.test(svg.replace(' xmlns="http://www.w3.org/2000/svg"', '')) && /url\(#/.test(svg) && [...svg.matchAll(/url\(([^)]*)\)/g)].every((m) => /^#[\w-]+$/.test(m[1]) && svg.includes('id="' + m[1].slice(1) + '"')),
      onlyThis: true };
    for (const width of [320, 390]) for (const [el, pseudo] of [[card, ''], [card, 'before'], [card, 'after'], [$('body'), ''], [$('body'), 'before'], [$('body'), 'after'], [$('art'), '']]) { if (!el) continue; const o = { width, pseudo };
      if (win(el, ['display'], o) === 'none') continue;
      const parts = res(el, win(el, ['background-image', 'background'], o), o).split(art || '?'); if (parts.length - 1 !== (el === card && !pseudo ? 1 : 0) || /url\(|image-set\(/i.test(parts.join(' '))) L5.onlyThis = false; }
    L5.noErr = K.noErr(s.errs);
    ok(all(L5), '★ artbatch3 (L5): the picture of the update card is one data: picture, written once in the page; it names no address, and no other url is drawn in the card' + rep(L5));
  } catch (e) { ok(false, '★ artbatch3 (L0): the look pins ran — ' + String(e && e.stack || e).slice(0, 400)); }
  finally { if (s) s.close(); }
}
