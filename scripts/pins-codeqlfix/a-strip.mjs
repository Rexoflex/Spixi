/* ==== codeqlfix a — stripXmlComments (scripts/lib/strip-xml-comments.mjs), EXECUTED ====
 *
 * What it proves (BEHAVIOUR; the helper is imported and called, nothing here reads its source):
 *   1a  inputs that a single `replace` pass strips wrongly give a text with no complete `<!-- … -->` left: `<!<!-- a -->-- b -->`, a
 *       three-level nest, a comment rebuilt across a line break — and over 600 seeded random strings made of comment tokens the result
 *       holds no complete comment, is a fixed point, and equals one pass whenever one pass leaves no complete comment;
 *   1a2 the single pass really leaves a comment in those inputs (so row 1a shows a difference, not a coincidence);
 *   1b  on every file of the kinds the changed call sites strip (each .xaml, .xml, .plist, .entitlements, .csproj, .svg, .html and
 *       .css file under Spixi/ and src/, not in bin, obj, node_modules or .git; scripts/csh/csh.csproj; and the one C# file a call
 *       site strips, Spixi/Platforms/Android/MainActivity.cs; the named inputs must exist) the helper gives the SAME text as one pass; at least MIN_FILES_WITH_COMMENT of those files hold a
 *       comment, so the row is not vacuous, and the helper shortens each of them;
 *   1c  an unclosed `<!--` stays, the empty string stays, a text with no comment comes back unchanged;
 *   1d  a non-string input throws, as the single `.replace` call did.
 * It does not prove: the call sites (each one still passes the right text into the helper; c-sweep reads their source text), inputs
 * that no repo file or listed string holds, or that the helper is the fastest form (it runs the pass again only while the text changes).
 * The break proofs are data in scripts/pins-codeqlfix/breaks.mjs, run by `node scripts/pins-codeqlfix/breaks.mjs`. */
import { stripXmlComments } from '../lib/strip-xml-comments.mjs';

const MIN_FILES_WITH_COMMENT = 60;
const COMMENT = /<!--[\s\S]*?-->/;
// One pass of the old call `x.replace(/<!--[\s\S]*?-->/g, '')`, written as a scan: left to right, each `<!--` up to the
// first `-->` after it is cut, and the scan goes on after the cut (it does not look at what the cut joined).
const onePass = (x) => {
  let out = '', i = 0;
  for (;;) {
    const a = x.indexOf('<!--', i);
    if (a < 0) return out + x.slice(i);
    const b = x.indexOf('-->', a + 4);
    if (b < 0) return out + x.slice(i);
    out += x.slice(i, a);
    i = b + 3;
  }
};
const seeded = (seed) => () => {            // mulberry32
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export default async function ({ ok, root, readFileSync, readdirSync, existsSync, join }) {
  const fixed = [
    ['a comment inside a comment opener', '<!<!-- a -->-- b -->', ''],
    ['a three-level nest', '<!<!<!-- a -->-- b -->-- c -->', ''],
    ['a comment rebuilt across a line break', 'x<!<!-- a -->--\n b\n-->y', 'xy'],
    ['a rebuilt comment between two texts', 'keep <!<!-- a -->-- b --> tail', 'keep  tail'],
    ['a closed comment before an unclosed one', 'a <!-- x --> <!-- open', 'a  <!-- open', false],
  ];
  for (const [what, input, want, onePassWrong = true] of fixed) {
    const got = stripXmlComments(input);
    ok(got === want && !COMMENT.test(got), '★ codeqlfix 1a: ' + what + ' leaves no complete comment (' + JSON.stringify(got) + ')');
    if (onePassWrong) ok(COMMENT.test(onePass(input)), '★ codeqlfix 1a2: one pass leaves a complete comment in ' + what + ' (' + JSON.stringify(onePass(input)) + ')');
  }

  const rnd = seeded(20261203);
  const tokens = ['<!--', '-->', '<!', '--', '>', '<', '-', '!', 'a', 'b', ' ', '\n'];
  let badNoComment = 0, notFixed = 0, differsFromOne = 0, onePassLeft = 0;
  const N = 600;
  // half of the strings are token soup, half are a comment with a second comment put inside its opener (`<!` + comment + `-- … -->`)
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const nest = (d) => {
    if (d === 0) return pick(tokens);
    const inner = nest(d - 1), noise = pick(tokens) + pick(tokens);
    return pick([
      () => '<!<!--' + inner + '-->-- ' + noise + ' -->',
      () => '<<!--' + inner + '-->!-- ' + noise + ' -->',
      () => '<!-- ' + noise + ' <!--' + inner + '-->' + noise + ' -->',
      () => '<!<!--' + noise + '-->--' + inner + '-->',
    ])();
  };
  for (let i = 0; i < N; i++) {
    let x = '';
    if (i % 2) x = pick(tokens) + nest(1 + Math.floor(rnd() * 3)) + pick(tokens);
    else for (let k = 3 + Math.floor(rnd() * 12); k > 0; k--) x += pick(tokens);
    const got = stripXmlComments(x), one = onePass(x);
    if (COMMENT.test(got)) badNoComment++;
    if (stripXmlComments(got) !== got) notFixed++;
    if (COMMENT.test(one)) onePassLeft++;
    else if (got !== one) differsFromOne++;
  }
  ok(badNoComment === 0 && notFixed === 0 && differsFromOne === 0,
    '★ codeqlfix 1a: over ' + N + ' seeded random strings no complete comment is left (' + badNoComment + ' bad), the result is a fixed point (' + notFixed + ' not), and it equals one pass wherever one pass is clean (' + differsFromOne + ' differ)');
  ok(onePassLeft >= 20, '★ codeqlfix 1a2: one pass leaves a complete comment in ' + onePassLeft + ' of the ' + N + ' random strings (at least 20 expected)');

  const named = ['Spixi/Spixi.csproj', 'scripts/csh/csh.csproj', 'Spixi/Platforms/Android/AndroidManifest.xml', 'Spixi/Platforms/MacCatalyst/Info.plist',
    'Spixi/Pages/Home/HomePage.xaml', 'Spixi/Resources/AppIcon/appicon.svg', 'src/shells/home.html', 'Spixi/Platforms/Android/MainActivity.cs'];
  if (existsSync(join(root, 'Spixi/Platforms/iOS/Info.plist'))) named.push('Spixi/Platforms/iOS/Info.plist');
  // every file of a kind that the changed call sites strip: XAML, XML resources, plists and entitlements, csproj, svg, html, css
  const KINDS = /\.(xaml|xml|plist|entitlements|csproj|svg|html|css)$/;
  const under = (rel) => {
    const out = [];
    for (const e of readdirSync(join(root, rel), { withFileTypes: true })) {
      if (e.isDirectory()) { if (!['bin', 'obj', 'node_modules', '.git'].includes(e.name)) out.push(...under(rel + '/' + e.name)); }
      else if (KINDS.test(e.name)) out.push(rel + '/' + e.name);
    }
    return out;
  };
  const files = [...new Set([...named, ...under('Spixi'), ...under('src'), 'scripts/csh/csh.csproj'])];
  const missing = named.filter((f) => !existsSync(join(root, f)));
  ok(missing.length === 0, '★ codeqlfix 1b: every named input file exists (missing: ' + (missing.join(', ') || 'none') + ')');
  const differ = [], notShorter = [];
  let withComment = 0;
  for (const f of files) {
    if (!existsSync(join(root, f))) continue;
    const text = readFileSync(join(root, f), 'utf8');
    const got = stripXmlComments(text);
    if (got !== onePass(text)) differ.push(f);
    if (COMMENT.test(text)) { withComment++; if (got.length >= text.length) notShorter.push(f); }
  }
  ok(differ.length === 0, '★ codeqlfix 1b: the helper gives the same text as one pass on all ' + files.length + ' repo files the call sites strip (differ: ' + (differ.slice(0, 3).join(', ') || 'none') + ')');
  ok(withComment >= MIN_FILES_WITH_COMMENT && notShorter.length === 0,
    '★ codeqlfix 1b: ' + withComment + ' of those files hold a comment (at least ' + MIN_FILES_WITH_COMMENT + ') and the helper shortens each (not shorter: ' + (notShorter.slice(0, 3).join(', ') || 'none') + ')');

  const same = [['an unclosed opener stays', '<!-- open'], ['an unterminated closer stays', '<!-- a --'], ['a stray closer stays', 'x --> y'], ['the empty string', ''], ['a text with no comment', 'plain <b>text</b>\n']];
  for (const [what, input] of same) {
    const got = stripXmlComments(input);
    ok(got === onePass(input) && got === input, '★ codeqlfix 1c: ' + what + ' (' + JSON.stringify(got) + ')');
  }
  for (const bad of [undefined, null, 42]) {
    let threw = false;
    try { stripXmlComments(bad); } catch (e) { threw = e instanceof TypeError; }
    ok(threw, '★ codeqlfix 1d: a non-string input (' + String(bad) + ') throws a TypeError');
  }
}
