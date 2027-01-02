/* One weight rule for the whole app: every text has weight 400 or 500.
 *  (1) every style sheet and every page, source and built: no weight over 500 in `font-weight`, in the shorthand `font:`, in
 *      `font-variation-settings`, in a style attribute or behind a token, outside KEPT; no script of ours writes one
 *  (2) KEPT stands as it is, and it shows: on the built chat page the bold of a person and the bold, the headings and the table head of an
 *      agent are 600, and so is a link and a name inside them; a name in plain text is 500
 *  (3) no tag brings a bold of its own: h1 to h6, b, strong and th are medium in base.css, and every page loads it
 *  (4) the white titles on the pictures of About and Contributors, which are under 24 px, have a shade round the letters; on the first
 *      colour of the picture half of its layers give 4.5 : 1, light and dark
 *  (5) the built chats list: the message line of an unread chat has the full ink and weight 500, of a read one the quiet ink and no
 *      weight; a line with a colour of its own keeps it, and in the one-line rows of a computer it stays quiet beside the
 *      name; the name has one weight
 *  (6) the built chats list: the wordmark is bold in the display face, and a title that shows the connection is not
 * LIMITS: source text. Not read: a drawing (an svg in a script, a data URI), a weight that a script puts together from parts, the demo
 * pages (src/demo), a library, a script that sets one of our weight tokens or gives the shorthand in an object, and in the shorthand
 * `font:` a calc() or a token that nobody sets. In `font-weight` those two are red: write the weight out. Breaks: breaks.mjs. */
import { dKit } from '../pins-s10/d-kit.mjs';
import { cascade } from '../pins-s19/r-cascade.mjs';
import { stripXmlComments } from '../lib/strip-xml-comments.mjs';
import { readPage } from '../quality/lib-pages.mjs';

const KEPT = {   // the whole selector → its weight
  '.c-fmt-b': '600', '.c-agent-md strong': '600', '.c-agent-md__h1': '600', '.c-agent-md__h2': '600', '.c-agent-md th': '600',
  '.c-topbar[data-variant="root"] .c-topbar__title > .c-topbar__word': '700',
};
const HEAVY_TOKENS = { '--font-weight-semibold': '600', '--font-weight-bold': '700' };
const TAGS = 'h1, h2, h3, h4, h5, h6, b, strong, th';
const UNREADABLE = 1000;   // a weight that this check cannot work out counts as too heavy

export default async function (h) {
  const { ok, root, readFileSync, readdirSync, join, stripCssComments, stripCode, sleep } = h;
  const all = (o) => Object.values(o).every((x) => x === true), rep = (o) => (all(o) ? '' : ' — ' + JSON.stringify(o).slice(0, 900));
  const read = (p) => readFileSync(join(root, p), 'utf8'), list = (dir, end) => readdirSync(join(root, dir)).filter((f) => f.endsWith(end)).map((f) => dir + '/' + f);
  const HTML = 'Spixi/Resources/Raw/html';
  const sheets = {}, rest = {}, pages = {};
  const clean = (css) => stripCssComments(css).replace(/url\("[^"]*"\)|url\('[^']*'\)|url\([^)]*\)/g, 'url()');
  for (const p of [...list('src/styles', '.css'), ...list('src/styles/components', '.css'), ...list(HTML, '.css')]) sheets[p] = clean(read(p));
  for (const p of [...list('src/shells', '.html'), ...list(HTML, '.html')]) {
    const text = pages[p] = stripXmlComments(read(p)), { parts } = readPage(text);
    rest[p] = parts.filter((x) => x.kind !== 'style').map((x) => x.text).join('');
    sheets[p] = clean(parts.filter((x) => x.kind === 'style').map((x) => x.text).join('\n'));
  }
  for (const p of [...list('src/components', '.js'), ...list('src/bridge', '.js')]) rest[p] = stripCode(read(p));

  /* every declaration of a sheet with the selector that holds it, nested rules too */
  const declarations = (css) => {
    const out = [], holders = []; let from = 0;
    const take = (to) => { const d = /^\s*([-\w]+)\s*:\s*([\s\S]+?)\s*$/.exec(css.slice(from, to)); if (d && holders.length) out.push([holders.at(-1), d[1].startsWith('--') ? d[1] : d[1].toLowerCase(), d[2].replace(/\s*!important$/, '')]); from = to + 1; };
    for (let i = 0, quote = ''; i < css.length; i++) {
      const c = css[i];
      if (quote) { if (c === quote) quote = ''; continue; }
      if (c === '"' || c === "'") quote = c;
      else if (c === '{') { holders.push(css.slice(from, i).trim().replace(/\s+/g, ' ')); from = i + 1; }
      else if (c === ';') take(i);
      else if (c === '}') { take(i); holders.pop(); }
    }
    return out;
  };
  const sheetRules = Object.entries(sheets).map(([p, css]) => [p, declarations(css).filter(([s]) => !s.startsWith('@font-face'))]);

  /* ── the weights that a value can have ── */
  const tokens = {};
  for (const [, rules] of sheetRules) for (const [, prop, value] of rules) if (prop.startsWith('--')) (tokens[prop] ||= new Set()).add(value);
  const open = (v, seen = []) => {   // each var() by every value of its token, and by its fallback
    const m = /var\(\s*(--[\w-]+)\s*(?:,((?:[^()]|\([^()]*\))*))?\)/.exec(v);
    if (!m) return [v];
    const into = [...(seen.includes(m[1]) ? [] : tokens[m[1]] || []), ...(m[2] === undefined ? [] : [m[2]])];
    return (into.length ? into : ['calc()']).flatMap((x) => open(v.slice(0, m.index) + x + v.slice(m.index + m[0].length), [...seen, m[1]]));
  };
  const heaviest = (prop, value) => Math.max(0, ...open(value).map((v) => {
    if (/\b(bold|bolder)\b/i.test(v)) return 700;
    if (prop === 'font-variation-settings') return Number((/["']wght["']\s+([\d.]+)/.exec(v) || [])[1] || 0);
    const part = prop === 'font' ? v.split('/')[0] : v;
    if (prop === 'font-weight' && /\(/.test(part)) return UNREADABLE;
    return Math.max(0, ...part.split(/[\s,()+*]+/).filter((x) => /^\d*\.?\d+$/.test(x)).map(Number));
  }));
  const WEIGHTS = ['font-weight', 'font-variation-settings', 'font'];

  /* ── (1) (2) ── */
  const over = [], kept = {}, named = [], scripts = [];
  for (const [p, rules] of sheetRules) for (const [holder, prop, value] of rules) {
    if (prop.startsWith('--')) { if (/weight/.test(prop) ? heaviest('font-weight', value) > 500 && HEAVY_TOKENS[prop] !== value : Object.keys(HEAVY_TOKENS).some((t) => value.includes(t))) named.push(p + ' ' + prop); continue; }
    if (!WEIGHTS.includes(prop)) continue;
    const w = heaviest(prop, value);
    if (w > 500) for (const s of holder.split(',').map((x) => x.trim())) { if (KEPT[s] === String(w) && prop === 'font-weight') (kept[s] ||= new Set()).add(p.startsWith('src/') ? 'src' : 'built'); else over.push(p + ' ' + s + ' ' + w); }
  }
  for (const [p, code] of Object.entries(rest)) {
    if (/\bfontWeight\b|\bfontVariationSettings\b|['"`]font-weight['"`]|setProperty\(\s*['"`]font['"`]/.test(code)) scripts.push(p + ' a script');
    for (const d of code.matchAll(/(?:^|[^\w-])(font-weight|font-variation-settings|font)\s*:\s*([^;{}<>`\n]+?)(?=["'`;{}<>\n])/gi)) if (heaviest(d[1].toLowerCase(), d[2]) > 500) scripts.push(p + ' ' + d[0].trim());
    for (const d of code.matchAll(/\.font\s*=\s*['"`]([^'"`]*)/g)) if (heaviest('font', d[1]) > 500) scripts.push(p + ' .font ' + d[1]);
  }
  const uniq = (x) => (x.length ? [...new Set(x)].slice(0, 6) : true);
  const r1 = { read: Object.keys(sheets).length > 100 && sheetRules.every(([p, r]) => r.length > 0 || /launch-font|fonts/.test(p)), over: uniq(over), tokens: uniq(named), scripts: uniq(scripts),
    medium: [...(tokens['--font-weight-medium'] || [])].join() === '500', regular: [...(tokens['--font-weight-regular'] || [])].join() === '400' };
  ok(all(r1), '★ calm1 weights: no text of the app is heavier than 500, in every style sheet and every page, source and built' + rep(r1));

  const M = 'var(--font-weight-medium)', B = 'var(--font-weight-semibold)';
  const r2 = Object.fromEntries(Object.keys(KEPT).map((s) => [s, !!kept[s] && kept[s].size === 2]));
  const run = async (file, r, act) => { let s; try { s = await dKit(h).boot(file, { wait: 900, query: 'mobile=1' }); await act(s, cascade(s.W)); } catch (e) { r.error = String(e.message); } finally { if (s) s.dom.window.close(); } };
  await run('chat.html', r2, async (s, C) => {
    const weight = (n) => { for (; n && n.nodeType === 1; n = n.parentElement) { const w = C.win(n, 'font-weight'); if (w && w !== 'inherit') return w; } return ''; };   // a weight is inherited
    const TS = String(Math.floor(Date.now() / 1000)), say = (fn, id, who, text) => s.push(fn, id, who, 'N', '', text, TS, 'True', 'True', 'True', 'False', 'False');
    const open2 = (name, agent) => { s.push('onChatScreenReady', name); s.push('setSelfNick', 'Me'); s.push('setNickname', name); s.push('setChatMode', '0', '0', '', 'False'); if (agent) s.push('setAgentChat', '1', '0', '1', '1'); s.push('clearMessages', 'false'); };
    const shown = async () => { s.push('messagesDone'); s.push('onChatScreenLoaded'); await sleep(400); };
    const texts = (q) => [...s.d.querySelectorAll('#messages ' + q)], each = (got, n, w) => (got.length === n && got.every((x) => weight(x) === w)) || got.map((x) => x.textContent + ' ' + weight(x));
    open2('Ana', false); say('addMe', 'p1', 'me', '*bold @Me https://ixian.io* plain @Me'); await shown();
    r2.person = each(texts('.c-fmt-b, .c-fmt-b .c-bubble__mention, .c-fmt-b .c-bubble__link'), 3, B); r2.plainName = each(texts('.c-bubble__mention').filter((n) => !n.closest('.c-fmt-b')), 1, M);
    open2('Atlas', true); say('addThem', 'a1', 'Atlas', '# One @Me\n\n## Two @Me\n\nA **bold @Me https://ixian.io** word, @Me\n\n| Head @Me | B |\n|---|---|\n| x | y |'); await shown();
    r2.agent = each(texts('.c-agent-md__h1, .c-agent-md__h2, .c-agent-md strong, .c-agent-md th'), 5, B);
    r2.agentInside = each(texts(':is(.c-agent-md__h1, .c-agent-md__h2, .c-agent-md strong, .c-agent-md th) :is(.c-bubble__mention, .c-bubble__link)'), 5, B);
  });
  ok(Object.keys(r2).length === 10 && all(r2), '★ calm1 weights: bold that a person or an agent wrote, with the links and names in it, and the wordmark keep their weight' + rep(r2));

  /* ── (3) ── */
  const r3 = {};
  for (const p of ['src/styles/base.css', HTML + '/spixi.base.css']) r3[p] = new RegExp('(?:^|[;{}])\\s*' + TAGS.replace(/ /g, '\\s*') + '\\s*\\{\\s*font-weight:\\s*var\\(--font-weight-medium\\);?\\s*\\}').test(sheets[p]);
  r3.loaded = uniq(Object.keys(pages).filter((p) => p.startsWith(HTML) && !/<link[^>]+spixi\.base\.css/.test(pages[p]) && !new RegExp(TAGS.replace(/ /g, '\\s*') + '\\s*\\{\\s*font-weight').test(sheets[p])));
  ok(all(r3), '★ calm1 weights: no tag brings a bold of its own' + rep(r3));

  /* ── (4) ── */
  const r4 = {}, tok = sheets['src/styles/tokens.css'];
  const title = declarations(sheets['src/styles/components/settings-app.css']).filter(([s, prop]) => prop === 'text-shadow' && /--hdr > \.c-topbar:not\(\[data-solid\]\) \.c-topbar__title/.test(s));
  r4.shade = title.length === 1 && (title[0][2].match(/0 0 [48]px var\(--ab-scrim\)/g) || []).length === 4 && title[0][0].split(',').length === 2;
  const rgb = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) : (v.match(/[\d.]+/g) || []).map(Number));
  const lum = (c) => c.map((x) => x / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0);
  const values = (n) => [...tok.matchAll(new RegExp(n + ':\\s*([^;]+);', 'g'))].map((m) => m[1].trim());   // light first, then dark
  const flat = (v) => { for (let m; (m = /^var\((--[\w-]+)\)$/.exec(v));) v = values(m[1])[0] || ''; return v; };
  for (const g of ['--ab-band-from', '--dc-a']) for (const [i, theme] of ['light', 'dark'].entries()) {
    const s = rgb(values('--ab-scrim')[i] || ''), two = (x, k) => [0, 1].reduce((y) => y + (s[k] - y) * s[3], x);
    const q = (lum(rgb(flat(values('--text-on-hero')[i] || ''))) + 0.05) / (lum(rgb(values(g)[i] || '').map(two)) + 0.05);
    r4[g + ' ' + theme] = q >= 4.5 || +q.toFixed(2);
  }
  ok(Object.keys(r4).length === 5 && all(r4), '★ calm1 titles: the white title on a picture has a shade round its letters, 4.5 : 1' + rep(r4));

  /* ── (5) (6) ── */
  const r5 = {}, r6 = {};
  await run('index.html', r5, async (s, C) => {
    const TS = String(Math.floor(Date.now() / 1000));
    const ROWS = [['text', '3', ''], ['photo', '1', ''], ['text', '2', 'Ana'], ['draft', '1', ''], ['voice', '1', ''], ['call-missed', '1', ''], ['file', '1', ''], ['typing', '1', ''], ['text', '0', ''], ['call-missed', '0', '']];
    s.push('clearChats');
    ROWS.forEach(([kind, unread, from], i) => s.push('addChat', 'a' + i, 'N' + i, TS, 'img/spixiavatar.png', 'false', 'words', '', unread, from ? 'group' : '', 'False', kind, from));
    s.push('clearChatsDone');
    await sleep(400);
    const look = (i) => { const row = [...s.d.querySelectorAll('.c-chatlist-item')].find((x) => x.querySelector('.c-chatlist-item__name').textContent === 'N' + i), line = row.querySelector('.c-excerpt'), text = line.querySelector('.c-excerpt__text'), from = line.querySelector('.c-excerpt__sender');
      return { ink: C.win(text, 'color') || C.win(line, 'color'), weight: C.win(text, 'font-weight') || C.win(line, 'font-weight') || '', from: !from || !C.win(from, 'font-weight'), name: C.win(row.querySelector('.c-chatlist-item__name'), 'font-weight'), on: row.hasAttribute('data-unread') }; };
    const is = (i, ink, weight, on) => { const k = look(i); return (k.ink === ink && k.weight === weight && k.on === on && k.name === M && k.from) || JSON.stringify(k); };
    const FULL = 'var(--text-neutral-01)', QUIET = 'var(--text-neutral-02)', BLUE = 'var(--text-action-default)', RED = 'var(--text-error)';
    for (const [i, n] of [[0, 'text'], [1, 'photo'], [2, 'group'], [3, 'draft'], [4, 'voice']]) r5[n] = is(i, FULL, M, true);
    r5.missed = is(5, RED, M, true); r5.file = is(6, BLUE, M, true); r5.typing = is(7, BLUE, M, true); r5.read = is(8, QUIET, '', false); r5.readMissed = is(9, RED, '', false);
    Object.assign(s.d.documentElement.dataset, { desktop: '', rowDensity: 'dense' }); r5.oneLine = is(0, QUIET, M, true); r5.oneLineMissed = is(5, RED, M, true);
    const bar = s.d.querySelector('.c-topbar__title[data-logotype]'), word = bar && bar.querySelector('.c-topbar__word');
    r6.word = !!word && word.textContent === 'Spixi' && C.win(word, 'font-weight') === 'var(--font-weight-bold)' && C.win(word, 'font-family') === 'var(--font-display)';
    if (bar) bar.setAttribute('data-connecting', '');
    r6.connecting = !!word && C.win(word, 'font-weight') === M && C.win(word, 'font-family') === 'var(--font-secondary)';
  });
  ok(Object.keys(r5).length === 12 && all(r5), '★ calm1 unread: the message line of an unread chat has the full ink and weight 500, a read one the quiet ink; a line with a colour of its own keeps it' + rep(r5));
  ok(Object.keys(r6).length === 2 && all(r6), '★ calm1 wordmark: the word Spixi is bold in its own face, and the title that shows the connection is a plain title' + rep(r6));
}
