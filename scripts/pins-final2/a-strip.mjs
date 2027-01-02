/* The built pages carry no comment: the reader that takes them out (scripts/lib/strip-comments.mjs), and what is shipped.
 *  (1) what only looks like a comment stays, letter by letter, in each language and in a page
 *  (2) a comment goes, with its own lines, and the code round it keeps its meaning where a space or a line break carries one
 *  (3) a comment between every two tokens of the real bundle, the real style sheets and a real page, and all of them gone again:
 *      the code is equal to the one before, by the parsers of scripts/quality
 *  (4) text that cannot be read stops, the comparison finds a changed token in each kind of file, and the page build asks it before it
 *      writes (source text of build-shells.mjs; breaks.mjs runs it)
 *  (5) every shipped page, sheet and script, read again: no comment but the two notices, the one of the QR code library line for line, and the app holds both licence texts
 * LIMIT: a comment inside a string of a script is content and would stay; (5) says so when one ships. Breaks: breaks.mjs. */
import { parse as parseJs } from 'acorn';
import { tokenize } from '@csstools/css-tokenizer';
import { codeDiff, stripComments } from '../lib/strip-comments.mjs';
import { readPage } from '../quality/lib-pages.mjs';
import { parse as parseHtml } from 'parse5';

const HTML = 'Spixi/Resources/Raw/html';
const NOTICES = { 'spixi.bundle.js': ['Copyright (c) 2009 Kazuhiko Arase', 'qrcode-generator.MIT.txt'], 'fonts/TwemojiCountryFlags.js': ['CC-BY 4.0', 'twemoji-country-flags.CC-BY-4.0.txt'] };

const STAYS = {
  'a.js': ["var a = '/* x */', b = \"// y\", u = 'https://spixi.io/a'; // end", "var a = '/* x */', b = \"// y\", u = 'https://spixi.io/a';",
    'var r = /a\\/*b/g, s = /[/*]/, d = a / b / c; /* end */', 'var r = /a\\/*b/g, s = /[/*]/, d = a / b / c;',
    'var t = `/* x */ ${ /* in */ a + `// ${b} <!-- y -->` } // z`;', 'var t = `/* x */ ${ a + `// ${b} <!-- y -->` } // z`;',
    "var c = '<!-- x -->', e = '-->'; i--\n> 0;", "var c = '<!-- x -->', e = '-->'; i--\n> 0;",
    "var q = 'it\\'s /* x */', l = 'a\\\n// b';", "var q = 'it\\'s /* x */', l = 'a\\\n// b';"],
  'a.css': ['.a { content: "/* x */"; background: url(x/*y); } /* end */', '.a { content: "/* x */"; background: url(x/*y); }',
    ".b { background: url('a//b/*c.png'); --d: \"\\\"/*\"; }", ".b { background: url('a//b/*c.png'); --d: \"\\\"/*\"; }"],
  'a.html': ['<p title="<!-- x -->">a /* b */ // c</p><!-- end -->', '<p title="<!-- x -->">a /* b */ // c</p>',
    '<b>10</b>\u00a0<!-- c --><i>IXI</i>', '<b>10</b>\u00a0<i>IXI</i>',
    '<script type="application/json">{"a":"/* x */"}</script><textarea><!-- x --></textarea>', '<script type="application/json">{"a":"/* x */"}</script><textarea><!-- x --></textarea>',
    "<script>var a = '--' + '>', b = 'http://x';/* </p> */</script><style>.a{color:red}/* x */</style>", "<script>var a = '--' + '>', b = 'http://x';</script><style>.a{color:red}</style>"],
};
const GOES = {
  'a.js': ['/* head\n * two */\n\nf();\n\n\n// one\n// two\n\n  g(/* x */ 1 /* y */, 2); // z\n', 'f();\n\n  g(1, 2);\n',
    'function f() { return /* a\n */ 1 }', 'function f() { return\n 1 }',
    'a/* x */in/* y */b', 'a in b',
    'x = a +/* y */+b', 'x = a + +b',
    '/** @license ISC */\nf();/* x */', '/** @license ISC */\nf();',
    '// a\r\n// Copyright (c) 2020 A\r\n// MIT\r\nf();// x', '// a\r\n// Copyright (c) 2020 A\r\n// MIT\r\nf();',
    '// Copyright © 2020 A\nf();// x', '// Copyright © 2020 A\nf();',
    '// ours\nf();\n\n// The lib\n// Copyright (c) 2020 A\n// MIT\ng();', 'f();\n\n// The lib\n// Copyright (c) 2020 A\n// MIT\ng();'],
  'a.css': ['/* head */\n.a/* x */.b /* y */ .c { /* z */\n  color: red; /* w */\n  /* alone */\n\n\n  top: 0;\n}', '.a.b .c {\n  color: red;\n\n  top: 0;\n}'],
  'a.html': ['<!-- a -->\n<!DOCTYPE html>\n<b>x</b><!-- b --><i>y</i> <!-- c --> <u>z</u>\n  <!-- d\n  d -->\n  <!-- e -->\n\n\n  <p>t</p>\n', '<!DOCTYPE html>\n<b>x</b><i>y</i> <u>z</u>\n\n  <p>t</p>\n'],
};

/** The comments of a file, by other readers than the ones that took them out where there are two. */
function commentsOf(name, text) {
  const js = (code) => { const out = []; parseJs(code, { ecmaVersion: 'latest', sourceType: 'script', onComment: (block, body) => out.push(body) }); return out; };
  const css = (code) => tokenize({ css: code }).filter(([kind]) => kind === 'comment').map((t) => t[1]);
  if (name.endsWith('.js')) return js(text);
  if (name.endsWith('.css')) return css(text);
  const out = [];
  const walk = (node) => { if (node.nodeName === '#comment') out.push(node.data); for (const c of node.childNodes || []) walk(c); if (node.content) walk(node.content); };
  walk(parseHtml(text));
  for (const p of readPage(text).parts) if (p.kind !== 'markup') out.push(...(p.kind === 'style' ? css : js)(p.text));
  return out;
}

export default async function ({ ok, root, readFileSync, readdirSync, join }) {
  const read = (p) => readFileSync(join(root, p), 'utf8'), failed = [];
  const cases = (table) => {
    failed.length = 0; let n = 0;
    for (const [name, list] of Object.entries(table)) for (let i = 0; i < list.length; i += 2) {
      n++;
      let got; try { got = stripComments(name, list[i]); } catch (e) { got = 'STOPPED: ' + e.message; }
      if (got !== list[i + 1]) failed.push(JSON.stringify(list[i]) + ' → ' + JSON.stringify(got));
    }
    return n + ' cases' + (failed.length ? ' — ' + failed.join(' | ').slice(0, 900) : '');
  };
  const stays = cases(STAYS); ok(!failed.length, 'final2 (1) what only looks like a comment stays: ' + stays);
  const goes = cases(GOES); ok(!failed.length, 'final2 (2) a comment goes with its own lines, and a space or a line break that carries a meaning stays: ' + goes);

  /* (3) */
  const bundle = read('src/demo/spixi.iife.js'), noted = /\bCopyright \(c\)/;
  const everywhere = (text, ends, mark) => { let out = '', from = 0; for (const end of ends) { out += text.slice(from, end) + mark; from = end; } return out + text.slice(from); };
  const jsEnds = (code) => { const out = []; let inText = 0; parseJs(code, { ecmaVersion: 'latest', sourceType: 'script', onToken: (t) => { if (t.type.label === 'template') inText = 1; else { if (!inText || t.type.label !== '${') out.push(t.end); inText = 0; } } }); return out; };
  const cssEnds = (code) => tokenize({ css: code }).filter(([kind, text]) => kind !== 'EOF-token' && !/^url\($/i.test(text)).map((t) => t[3] + 1);   // after url( no comment can stand
  const page = read('src/shells/lock.html'), lost = [];
  const round = (name, before, after) => {
    const clean = stripComments(name, after), diff = codeDiff(name, before, clean), left = diff ? [] : commentsOf(name, clean).filter((c) => !noted.test(c) && !/^-*$|^ (?:QR Code|URL|Licensed| http|The word|DENSO)/.test(c));
    if (diff || left.length || after.length <= before.length) lost.push(name + ' ' + JSON.stringify(diff || left.slice(0, 2)));
  };
  // not after a backquote or a closing brace: the place after it can be text of a template
  round('spixi.bundle.js', bundle, everywhere(bundle, jsEnds(bundle).filter((end) => bundle[end - 1] !== '`' && bundle.slice(end - 2, end) !== '${' && bundle[end - 1] !== '}'), ' /* + */'));
  for (const f of readdirSync(join(root, 'src/styles/components')).filter((x) => x.endsWith('.css'))) { const css = read('src/styles/components/' + f); round(f, css, everywhere(css, cssEnds(css), '/* + */')); }
  round('lock.html', page, page.replace(/>(\s*)</g, (m, gap, at) => (/<\/?(?:script|style)/.test(page.slice(at + 1, at + 12 + gap.length)) ? m : '><!-- + -->' + gap + '<')));
  ok(!lost.length, 'final2 (3) a comment after every token of the bundle, of each style sheet and between the tags of a page, and all gone again: the code is the one before' + (lost.length ? ' — ' + lost.slice(0, 4).join(' | ').slice(0, 900) : ''));

  /* (4) */
  const stops = { 'a.js': 'var a = "x; /* y */', 'a.css': '.a { } /* y', 'a.html': '<pre>a <!-- y --></pre>' }, went = [];
  for (const [name, text] of [...Object.entries(stops), ['a.html', '<pre><b>a <!-- y --></b></pre>'], ['a.html', '<p>a</p><!-- y <p>b</p>'], ['a.html', '<p>a</p><script>f()']]) { try { stripComments(name, text); went.push(name + ' was read'); } catch { /* as it must be */ } }
  for (const [name, a, b] of [['a.js', 'f(1)', 'f(2)'], ['a.css', '.a .b{}', '.a.b{}'], ['a.html', '<p>a</p>', '<p>b</p>'], ['a.html', '<b>1</b>\u00a0<i>x</i>', '<b>1</b> <i>x</i>'], ['a.html', '<pre><i>b  </i></pre>', '<pre><i>b </i></pre>'], ['a.html', '<script>f(1)</script>', '<script>f(2)</script>'], ['a.html', '<style>.a{top:0}</style>', '<style>.a{top:1px}</style>']]) if (!codeDiff(name, a, b)) went.push(a + ' counts as ' + b);
  try { readPage('<p>a</p><!-- y'); went.push('readPage took a page with an open comment'); } catch { /* as it must be */ }
  const build = read('scripts/build-shells.mjs').replace(/\/\*[\s\S]*?\*\//g, ''), at = (s) => build.indexOf(s);
  if (!(at('diff = codeDiff(name, source, text);') > 0 && at('if (diff) die([name') > at('diff = codeDiff(') && at('writeFileSync(path') > at('if (diff) die([name'))) went.push('build-shells writes before it compares');
  ok(!went.length, 'final2 (4) text that cannot be read stops the build, a changed token is found in a script, a sheet and a page, and the build compares before it writes' + (went.length ? ' — ' + went.join(' | ') : ''));

  /* (5) */
  const files = [...readdirSync(join(root, HTML)).filter((f) => /\.(html|css|js)$/.test(f)), 'fonts/TwemojiCountryFlags.js'], more = [], texts = [];
  const notice = (read('src/components/qr.js').match(/(?:^ *\/\/.*\n)+/gm) || []).filter((run) => run.includes(NOTICES['spixi.bundle.js'][0])).join('').trim().split('\n').map((line) => line.trim().slice(2));
  for (const name of files) {
    const text = read(HTML + '/' + name), [words, licence] = NOTICES[name] || [], found = commentsOf(name, text);
    if (words ? !found.some((c) => c.includes(words)) || (name.startsWith('fonts') ? found.length !== 1 : found.join('\n') !== notice.join('\n')) : found.length) more.push(name + ': ' + JSON.stringify(found.slice(0, 2)));
    if (licence && !read('Spixi/Resources/Raw/licenses/' + licence).trim()) more.push(licence + ' is empty');
    for (const m of text.matchAll(/\/\*[\s\S]{0,40}|<!--[\s\S]{0,40}/g)) if (!words) texts.push(name + ': ' + m[0]);
  }
  ok(files.length === 26 && !more.length && !texts.length, 'final2 (5) the ' + files.length + ' shipped pages, sheets and scripts hold no comment but the notices of ' + Object.values(NOTICES).map((x) => x[0]).join(' and ') + (more.length + texts.length ? ' — ' + [...more, ...texts].slice(0, 5).join(' | ') : ''));
}
