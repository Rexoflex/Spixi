/* js-equal — do two revisions hold the same scripts once the comments are taken out?
 *
 *   node scripts/quality/js-equal.mjs [--repo <dir>] --base <rev> --head <rev>
 *   node scripts/quality/js-equal.mjs --self-test
 *
 * The proof for a commit that changes only the words of script comments. Every changed .js file and every changed page
 * (.html under src/shells or Spixi/Resources/Raw/html) is read on both sides:
 *   · A script is parsed with acorn (it comes with the pinned eslint). Two lists are compared: every token in order with
 *     its text as written (a string with its quotes, a regular expression, each piece of a template), and the syntax tree
 *     with the positions left out. The tree carries the line breaks where the language gives them a meaning: after
 *     return, before ++ and wherever a semicolon is left out. A comment that holds a line break counts as one there.
 *   · A page: parse5 (it comes with the pinned jsdom) finds the <script> elements. The text of each is compared as above;
 *     a script of a data type, and everything outside the scripts, byte for byte.
 * Any other changed file is counted and named, not compared.
 *
 * Exit: 0 = equal · 1 = a difference, a new file or a deleted file · 2 = usage, git or parse error (never a pass).
 * It does not say that a comment is true. It does not see a comment that a tool reads (a linter directive, a marker of a
 * generator), a function that is printed with toString(), or a *SL{…} word that C# replaces inside a comment. */
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'acorn';
import { parse as parsePage } from 'parse5';

const HERE = dirname(fileURLToPath(import.meta.url));
const PAGES = ['Spixi/Resources/Raw/html/', 'src/shells/'];

/** A component or bridge source is a module; a bundle and a built script run as a classic script. */
export const kindOf = (file) => (file.startsWith(PAGES[0]) || file.endsWith('.iife.js') ? 'script' : 'module');

/** { tokens: [[text, line]], tree: string } of a script, the comments left out. Throws on text that does not parse. */
export function readJs(js, sourceType = 'module') {
  const tokens = [];
  const ast = parse(js, {
    ecmaVersion: 'latest', sourceType, locations: true,
    onToken(t) { if (t.type.label !== 'eof') tokens.push([t.type.label + ' ' + js.slice(t.start, t.end), t.loc.start.line]); },
  });
  // `value` goes out: a BigInt and a RegExp do not print as JSON, and `raw` and `regex` hold the same
  const tree = JSON.stringify(ast, (key, v) => (key === 'start' || key === 'end' || key === 'loc' ? undefined
    : typeof v === 'bigint' ? String(v) + 'n' : v instanceof RegExp ? String(v) : v));
  return { tokens, tree };
}

/** null when the two scripts are equal, else { base, head } = the first token or the place in the tree that differs. */
export function jsDiff(a, b, sourceType = 'module') {
  const x = readJs(a, sourceType), y = readJs(b, sourceType);
  for (let i = 0; i < Math.max(x.tokens.length, y.tokens.length); i++) {
    const p = x.tokens[i], q = y.tokens[i];
    if (!p || !q || p[0] !== q[0]) {
      const say = (t) => (t ? 'line ' + t[1] + ' ' + JSON.stringify(t[0].slice(0, 80)) : 'the end of the script');
      return { base: say(p), head: say(q) };
    }
  }
  if (x.tree !== y.tree) {
    let i = 0;
    while (x.tree[i] === y.tree[i]) i++;
    const say = (t) => 'same tokens, another syntax tree (a line break): …' + t.slice(Math.max(0, i - 40), i + 60);
    return { base: say(x.tree), head: say(y.tree) };
  }
  return null;
}

/** The <script> elements of a page, in order: [{ type, from, to }], from and to = the offsets of the text. */
function scriptsOf(html) {
  const out = [];
  const walk = (node) => {
    if (node.tagName === 'script' && node.sourceCodeLocation) {
      const { startTag, endTag } = node.sourceCodeLocation;
      if (!startTag || !endTag) throw new Error('a script element with no end');
      const type = ((node.attrs.find((a) => a.name === 'type') || {}).value || '').trim().toLowerCase();
      out.push({ type, from: startTag.endOffset, to: endTag.startOffset });
    }
    for (const c of node.childNodes || []) walk(c);
    if (node.content) walk(node.content);   // a <template> keeps its children apart
  };
  walk(parsePage(html, { sourceCodeLocationInfo: true }));
  return out.sort((p, q) => p.from - q.from);
}

const CODE = ['', 'text/javascript', 'application/javascript', 'module'];
/** The same for a page: the text of each script as a script, the rest byte for byte. */
export function pageDiff(a, b) {
  const split = (t) => {
    const js = []; let rest = '', at = 0;
    for (const s of scriptsOf(t)) {
      if (!CODE.includes(s.type)) continue;   // data stays in the rest
      js.push([t.slice(s.from, s.to), s.type === 'module' ? 'module' : 'script']);
      rest += t.slice(at, s.from); at = s.to;
    }
    return { js, rest: rest + t.slice(at) };
  };
  const x = split(a), y = split(b);
  if (x.js.length !== y.js.length) return { base: x.js.length + ' scripts', head: y.js.length + ' scripts' };
  if (x.rest !== y.rest) {
    let i = 0;
    while (x.rest[i] === y.rest[i]) i++;
    return { base: 'outside the scripts: ' + JSON.stringify(x.rest.slice(i, i + 60)), head: 'outside the scripts: ' + JSON.stringify(y.rest.slice(i, i + 60)) };
  }
  for (let i = 0; i < x.js.length; i++) {
    const d = jsDiff(x.js[i][0], y.js[i][0], x.js[i][1]);
    if (d) return { base: 'script ' + (i + 1) + ', ' + d.base, head: 'script ' + (i + 1) + ', ' + d.head };
  }
  return null;
}

function selfTest() {
  const base = [
    "import { a } from './a.js';", '/* why */', 'export async function f(x) {', '  // one line', '  const s = "text"; /* tail */',
    '  await a(s);', '  const r = /a\\/[/*]b/g;', '  const t = `one ${ /* in */ x } // two`;', '  let i = 0;', '  x', '  /* between */ ++i',
    '  if (x) return /* here', '  */ s;', '  return s + t + r + 10n;', '}', ''].join('\n');
  const page = '<!-- <script>old</script> --><p>x</p><script type="application/json">{"a": "/* data */"}</script>'
    + '<script>\nvar a = 1; // why\n</script>';
  const rows = [
    ['a comment with other words', null, base.replace('/* why */', '/* another\n   reason */')],
    ['a comment that is gone', null, base.replace('/* tail */', '')],
    ['a line comment that is gone with its line', null, base.replace('  // one line\n', '')],
    ['a comment that is new', null, base.replace('  let i', '  /* new */\n  let i')],
    ['a comment inside a template expression', null, base.replace('/* in */ ', '')],
    ['a changed string', 'differs', base.replace('"text"', '"texts"')],
    ['a string with other quotes', 'differs', base.replace('"text"', "'text'")],
    ['a removed await', 'differs', base.replace('await a(s)', 'a(s)')],
    ['a comment after return that held the line break', 'differs', base.replace('/* here\n  */ ', '')],
    ['a comment after return that now holds a line break', 'differs', base.replace('return s + t', 'return /* so\n */ s + t')],
    ['a line break on the other side of ++ where the semicolon is left out', 'differs', base.replace('x\n  /* between */ ++i', 'x++\n  /* between */ i')],
    ['a changed regular expression', 'differs', base.replace('/g;', '/gi;')],
    ['changed words inside a regular expression', 'differs', base.replace('[/*]', '[/]')],
    ['a changed template text', 'differs', base.replace('// two', '// three')],
    ['a changed big number', 'differs', base.replace('10n', '11n')],
    ['a statement that went into a comment', 'differs', base.replace('await a(s);', '/* await a(s); */')],
    ['two statements in another order', 'differs', base.replace('  // one line\n  const s = "text"; /* tail */\n  await a(s);', '  await a(s);\n  const s = "text";')],
    ['an import that is gone', 'differs', base.replace("import { a } from './a.js';", '')],
    ['a comment with no end', 'no parse', base.replace('/* tail */', '/* tail')],
  ];
  let bad = 0;
  const check = (name, want, got) => { const ok = want === got; if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + name + ' → ' + (got || 'equal')); };
  const run = (f) => { try { return f() ? 'differs' : null; } catch { return 'no parse'; } };
  for (const [name, want, text] of rows) {
    if (text === base) { bad++; console.log('FAIL ' + name + ' → the row changes nothing'); continue; }
    check(name, want, run(() => jsDiff(base, text)));
  }
  const pages = [
    ['a page with other comment words in its script', null, page.replace('// why', '// because')],
    ['a page with a changed number in its script', 'differs', page.replace('a = 1', 'a = 2')],
    ['a page with other words in a script of data', 'differs', page.replace('/* data */', '/* date */')],
    ['a page with other words outside its scripts', 'differs', page.replace('<p>x', '<p>y')],
    ['a page with a changed script inside a page comment', 'differs', page.replace('old', 'new')],
  ];
  for (const [name, want, text] of pages) check(name, want, run(() => pageDiff(page, text)));
  console.log(bad ? 'SELF-TEST FAILED (' + bad + ')' : 'SELF-TEST OK (' + (rows.length + pages.length) + ' rows)');
  return bad ? 1 : 0;
}

function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  const opt = (n) => { const i = argv.indexOf(n); return i === -1 ? null : argv[i + 1]; };
  const repo = opt('--repo') || join(HERE, '..', '..'), base = opt('--base'), head = opt('--head');
  if (!base || !head) { console.error('usage: node scripts/quality/js-equal.mjs [--repo <dir>] --base <rev> --head <rev> | --self-test'); return 2; }
  const git = (...a) => { const r = spawnSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error('git ' + a.join(' ') + ': ' + r.stderr); return r.stdout; };
  const [b, h] = [base, head].map((r) => git('rev-parse', '--verify', r + '^{commit}').trim());
  if (b === h) { console.error('js-equal: base and head are the same commit'); return 2; }
  const cells = git('diff', '--name-status', '--no-renames', '-z', b, h).split('\0').filter(Boolean);
  let same = 0, bad = 0;
  const others = [];
  for (let i = 0; i < cells.length; i += 2) {
    const state = cells[i], file = cells[i + 1];
    const js = file.endsWith('.js'), page = file.endsWith('.html') && PAGES.some((p) => file.startsWith(p));
    if (!js && !page) { others.push(file); continue; }
    if (state !== 'M') { console.log('DIFF ' + file + ' (' + (state === 'A' ? 'new' : state === 'D' ? 'deleted' : state) + ')'); bad++; continue; }
    const x = git('show', b + ':' + file), y = git('show', h + ':' + file);
    let d;
    try { d = js ? jsDiff(x, y, kindOf(file)) : pageDiff(x, y); } catch (e) { throw new Error(file + ': ' + e.message); }
    if (d) { console.log('DIFF ' + file + '\n   base: ' + d.base + '\n   head: ' + d.head); bad++; } else same++;
  }
  console.log('compared equal: ' + same + ' · not compared (' + others.length + '): ' + (others.join(', ') || 'none'));
  if (!same && !bad) { console.log('RESULT NOTHING TO COMPARE'); return 2; }
  console.log(bad ? 'RESULT DIFFERENT (' + bad + ')' : 'RESULT EQUAL ' + b.slice(0, 8) + ' → ' + h.slice(0, 8));
  return bad ? 1 : 0;
}

function invokedDirectly() {
  try { return Boolean(process.argv[1]) && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]); } catch { return false; }
}

if (invokedDirectly()) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error('js-equal: ' + e.message); process.exitCode = 2; }
}
