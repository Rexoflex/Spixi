/* illo-moment.css = the rules of illo.css for the drawings that the chat page can show. Breaks: breaks-b.mjs. */
import { readdirSync } from 'node:fs';
export default async function ({ ok, root, stripCode, stripCssComments, readFileSync, join, JSDOM }) {
  const rd = (p) => readFileSync(join(root, p), 'utf8');
  const blocks = (css) => {   // top-level rules, comments gone
    const s = stripCssComments(css), out = [];
    for (let i = 0, d = 0, at = 0; i < s.length; i++) { if (s[i] === '{') d += 1; else if (s[i] === '}' && --d === 0) { out.push(s.slice(at, i + 1).trim()); at = i + 1; } }
    return out;
  };
  const full = blocks(rd('src/styles/components/illo.css')), cut = blocks(rd('src/styles/components/illo-moment.css'));
  const isFrames = (b) => b.startsWith('@keyframes');
  const selectors = (b) => (b.startsWith('@media') ? [...b.slice(b.indexOf('{') + 1, -1).matchAll(/([^{}]+)\{[^{}]*\}/g)].map((m) => m[1]) : [b.slice(0, b.indexOf('{'))]).flatMap((x) => x.split(','));
  const classesOf = (sel) => [...sel.replace(/\[[^\]]*\]/g, '').matchAll(/\.([\w-]+)/g)].map((m) => m[1]);

  /* every drawing of the moment sheets, drawn by the built bundle */
  const w = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' }).window;
  w.matchMedia = () => ({ matches: false, addEventListener() {} });
  w.eval(rd('Spixi/Resources/Raw/html/spixi.icons.js')); w.eval(rd('Spixi/Resources/Raw/html/spixi.bundle.js'));
  const art = new Set();
  for (const kind of w.Spixi.MOMENT_ART_KINDS) { const g = w.Spixi.illoMoment(kind, { className: 'c-moment__illo', greet: 'Hello' }); for (const n of [g, ...g.querySelectorAll('[class]')]) for (const c of n.getAttribute('class').split(/\s+/)) art.add(c); }

  /* (A1) each rule that can match a class of the art, and the keyframes that such a rule names, are in the cut */
  const can = (b) => selectors(b).some((x) => classesOf(x).every((c) => art.has(c)));
  const need = full.filter((b) => !isFrames(b) && can(b));
  const frames = full.filter((b) => isFrames(b) && need.some((r) => new RegExp('\\b' + /@keyframes\s+([\w-]+)/.exec(b)[1] + '\\b').test(r)));
  const missing = [...need, ...frames].filter((b) => !cut.includes(b));
  const inFull = new Set(full.filter((b) => !isFrames(b)).flatMap(selectors).flatMap(classesOf)), inCut = new Set(cut.filter((b) => !isFrames(b)).flatMap(selectors).flatMap(classesOf));
  const lost = [...art].filter((c) => inFull.has(c) && !inCut.has(c));
  ok(w.Spixi.MOMENT_ART_KINDS.length >= 8 && need.length > 3 && frames.length > 0 && !missing.length && !lost.length, 'ag1 B (A1): all ' + (need.length + frames.length) + ' rules of illo.css for the ' + w.Spixi.MOMENT_ART_KINDS.length + ' moment drawings (' + [...art].join(' ') + ') are in illo-moment.css — missing: ' + JSON.stringify(missing.map((x) => x.slice(0, 60))) + ' ' + lost.join());

  /* (A2) nothing else is there: each rule is one of illo.css, unchanged and in its order */
  const raw = rd('src/styles/components/illo.css');
  const at = cut.map((b) => full.indexOf(b));
  ok(cut.length > 0 && at.every((x, i) => x >= 0 && (!i || x > at[i - 1])) && cut.every((b) => raw.includes(b)), 'ag1 B (A2): each rule of illo-moment.css is byte-equal to its rule in illo.css, in the same order — changed: ' + JSON.stringify(cut.filter((b) => !raw.includes(b)).map((x) => x.slice(0, 60))));

  /* (A3) the chat page can show no other drawing: the modules it reaches, by the import graph */
  const dir = join(root, 'src/components'), src = {}, where = {};
  for (const f of readdirSync(dir)) if (f.endsWith('.js') && !f.includes('.iife.')) src[f] = stripCode(rd('src/components/' + f));
  const shell = stripCode(rd('src/shells/chat.html'));
  for (const f in src) for (const m of src[f].matchAll(/export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+(\w+)/g)) (where[m[1]] = where[m[1]] || []).push(f);
  const seen = new Set(Object.keys(where).filter((n) => new RegExp('\\b' + n + '\\b').test(shell)).flatMap((n) => where[n]));
  for (const f of seen) for (const m of src[f].matchAll(/from\s+'\.\/([\w.-]+\.js)'/g)) if (src[m[1]]) seen.add(m[1]);
  const isArt = (f) => /^illustrations/.test(f);
  const drawers = [...seen].filter((f) => !isArt(f) && /from\s+'\.\/illustrations/.test(src[f]));
  const factories = Object.keys(where).filter((n) => where[n].some(isArt) && /^(?:illo|illustrationFor)/.test(n) && n !== 'illoMoment');
  const other = factories.filter((n) => [shell, ...[...seen].filter((f) => !isArt(f)).map((f) => src[f])].some((t) => new RegExp('\\b' + n + '\\b').test(t)));
  const out = [...inFull].filter((c) => !inCut.has(c));
  const used = out.filter((c) => [shell, ...[...seen].filter((f) => !isArt(f)).map((f) => src[f])].some((t) => new RegExp('(?<![\\w-])' + c + '(?![\\w-])').test(t)));
  ok(seen.size > 30 && drawers.join() === 'moment-sheet.js' && !other.length && out.length > 30 && !used.length, 'ag1 B (A3): of the ' + seen.size + ' modules that the chat page reaches only moment-sheet.js draws, with illoMoment only, and none of the ' + out.length + ' classes left out is named there — ' + JSON.stringify({ drawers, other, used }));

  /* (A4) the built page carries the cut in place of the whole sheet */
  const built = rd('Spixi/Resources/Raw/html/chat.html');
  ok(built.includes('@keyframes ilPop') && !built.includes('@keyframes ilWalletCoin') && !/components\/illo\.css/.test(rd('src/shells/chat.html')), 'ag1 B (A4): the built chat page holds the cut sheet and not the whole one');
}
