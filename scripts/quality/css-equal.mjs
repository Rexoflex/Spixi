/* css-equal — do two revisions hold the same CSS once the comments are taken out?
 *
 *   node scripts/quality/css-equal.mjs [--repo <dir>] --base <rev> --head <rev>
 *   node scripts/quality/css-equal.mjs --self-test
 *
 * The proof for a commit that changes only the words of CSS comments. Every changed .css file and every changed built page
 * (.html under Spixi/Resources/Raw/html) is read on both sides:
 *   · CSS is read with @csstools/css-tokenizer (it comes with the pinned jsdom). Comments go out, each run of white space
 *     becomes one space, and the token lists are compared: kind and text of every token, in order. Two tokens that only a
 *     comment keeps apart stay two tokens, and white space between two tokens may neither appear nor vanish.
 *   · A page: the text of each <style> element is compared as CSS, everything outside them byte for byte.
 * A comment inside a value is a difference when it splits a token (4px against 4, comment, px).
 * Any other changed file is counted and named, not compared.
 *
 * Exit: 0 = equal · 1 = a difference, a new file or a deleted file · 2 = usage, git or tokenizer error (never a pass).
 * It does not say that a comment is true, and it does not read a custom property the way a page script would. */
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tokenize } from '@csstools/css-tokenizer';

const HERE = dirname(fileURLToPath(import.meta.url));
const BUILT = 'Spixi/Resources/Raw/html/';

/** The tokens of a sheet without its comments: [kind, text, line], white space as one ' '. */
export function cssTokens(css) {
  const out = [];
  let line = 1, space = false;
  const list = tokenize({ css }, { onParseError(e) { throw new Error('CSS parse error: ' + e.message); } });
  for (const [kind, text] of list) {
    if (kind === 'whitespace-token') space = true;
    else if (kind !== 'comment' && kind !== 'EOF-token') {
      if (space && out.length) out.push([' ', ' ', line]);
      space = false;
      out.push([kind, text, line]);
    }
    for (let i = text.indexOf('\n'); i !== -1; i = text.indexOf('\n', i + 1)) line++;
  }
  return out;
}

/** null when the two sheets are equal, else { base, head } = the first token that differs on each side. */
export function cssDiff(a, b) {
  const x = cssTokens(a), y = cssTokens(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if (!x[i] || !y[i] || x[i][0] !== y[i][0] || x[i][1] !== y[i][1]) {
      const say = (t) => (t ? 'line ' + t[2] + ' ' + JSON.stringify(t[1].slice(0, 80)) : 'the end of the file');
      return { base: say(x[i]), head: say(y[i]) };
    }
  }
  return null;
}

const STYLE = /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi;
/** The same for a built page: its <style> texts as CSS, the rest byte for byte. */
export function pageDiff(a, b) {
  const split = (t) => { const css = []; const rest = t.replace(STYLE, (m, open, body, close) => { css.push(body); return open + close; }); return { css, rest }; };
  const x = split(a), y = split(b);
  if (x.css.length !== y.css.length) return { base: x.css.length + ' style elements', head: y.css.length + ' style elements' };
  if (x.rest !== y.rest) {
    let i = 0;
    while (x.rest[i] === y.rest[i]) i++;
    return { base: 'outside the styles: ' + JSON.stringify(x.rest.slice(i, i + 60)), head: 'outside the styles: ' + JSON.stringify(y.rest.slice(i, i + 60)) };
  }
  for (let i = 0; i < x.css.length; i++) {
    const d = cssDiff(x.css[i], y.css[i]);
    if (d) return { base: 'style ' + (i + 1) + ', ' + d.base, head: 'style ' + (i + 1) + ', ' + d.head };
  }
  return null;
}

function selfTest() {
  const base = '/* why */\n.a { margin: 4px 0; color: #fff; /* white */ }\n.b .c { color: red; }\n';
  const page = '<p>x</p><style data-src="a.css">\n' + base + '</style><script>var a = "/* s */";</script>';
  const rows = [
    ['a comment with other words', null, base.replace('/* why */', '/* another\n   reason */')],
    ['a comment that is gone', null, base.replace('/* white */ ', '')],
    ['a comment that is new, on its own line', null, base.replace('.b', '/* new */\n.b')],
    ['a changed value', 'differs', base.replace('4px', '5px')],
    ['a moved rule', 'differs', '.b .c { color: red; }\n/* why */\n.a { margin: 4px 0; color: #fff; }\n'],
    ['a moved declaration', 'differs', base.replace('margin: 4px 0; color: #fff;', 'color: #fff; margin: 4px 0;')],
    ['a comment inside a value that splits it', 'differs', base.replace('4px', '4/* */px')],
    ['a comment in the place of the space of a selector', 'differs', base.replace('.b .c', '.b/* */.c')],
    ['a declaration that went into a comment', 'differs', base.replace('color: #fff; /* white */', '/* color: #fff; */')],
    ['a comment with no end', 'differs', base.replace('/* white */', '/* white')],
  ];
  let bad = 0;
  const check = (name, want, got) => { const ok = want === got; if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + name + ' → ' + (got || 'equal')); };
  const run = (f) => { try { return f() ? 'differs' : null; } catch (e) { return 'differs'; } };
  for (const [name, want, text] of rows) check(name, want, run(() => cssDiff(base, text)));
  check('a page with other comment words in its style', null, run(() => pageDiff(page, page.replace('/* why */', '/* w */'))));
  check('a page with a changed value in its style', 'differs', run(() => pageDiff(page, page.replace('4px', '5px'))));
  check('a page with a changed comment in its script', 'differs', run(() => pageDiff(page, page.replace('/* s */', '/* t */'))));
  console.log(bad ? 'SELF-TEST FAILED (' + bad + ')' : 'SELF-TEST OK (' + (rows.length + 3) + ' rows)');
  return bad ? 1 : 0;
}

function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  const opt = (n) => { const i = argv.indexOf(n); return i === -1 ? null : argv[i + 1]; };
  const repo = opt('--repo') || join(HERE, '..', '..'), base = opt('--base'), head = opt('--head');
  if (!base || !head) { console.error('usage: node scripts/quality/css-equal.mjs [--repo <dir>] --base <rev> --head <rev> | --self-test'); return 2; }
  const git = (...a) => { const r = spawnSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error('git ' + a.join(' ') + ': ' + r.stderr); return r.stdout; };
  const [b, h] = [base, head].map((r) => git('rev-parse', '--verify', r + '^{commit}').trim());
  if (b === h) { console.error('css-equal: base and head are the same commit'); return 2; }
  let same = 0, bad = 0;
  const others = [];
  for (const row of git('diff', '--name-status', '--no-renames', '-z', b, h).split('\0').filter(Boolean).reduce((a, x, i) => (i % 2 ? a[a.length - 1].push(x) : a.push([x]), a), [])) {
    const [state, file] = row;
    const css = file.endsWith('.css'), page = file.startsWith(BUILT) && file.endsWith('.html');
    if (!css && !page) { others.push(file); continue; }
    if (state !== 'M') { console.log('DIFF ' + file + ' (' + (state === 'A' ? 'new' : state === 'D' ? 'deleted' : state) + ')'); bad++; continue; }
    const d = (css ? cssDiff : pageDiff)(git('show', b + ':' + file), git('show', h + ':' + file));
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
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error('css-equal: ' + e.message); process.exitCode = 2; }
}
