/* html-equal — do two revisions hold the same pages once the comments are taken out?
 *
 *   node scripts/quality/html-equal.mjs [--repo <dir>] --base <rev> --head <rev>
 *   node scripts/quality/html-equal.mjs --self-test
 *
 * The proof for a commit that changes only the words of comments in a page. Every changed .html file is read on both sides
 * with parse5 (it comes with the pinned jsdom), a page of src/shells and its built page alike:
 *   · the trees are compared with the comments left out: each element, its attributes in order, each text. A text with
 *     words counts letter by letter; the white space at its two ends, and a text of white space only, count as one space:
 *     it may be longer or shorter, but it may not appear or vanish. In <pre> and <textarea> every character counts;
 *   · the source outside the comments, the scripts and the styles is compared too, white space as one space, so that a tag
 *     that the parser mends or drops cannot hide;
 *   · each script by js-equal.mjs, each style by css-equal.mjs, a script of another type byte for byte;
 *   · the *SL{…} words that C# replaces, which stand outside the comments, are part of these texts.
 * Any other changed file is counted and named, not compared.
 *
 * Exit: 0 = equal · 1 = a difference, a new file or a deleted file · 2 = usage, git or parser error (never a pass).
 * It does not say that a comment is true, and it does not see a script that looks for a comment node. */
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'parse5';
import { cssDiff } from './css-equal.mjs';
import { jsDiff } from './js-equal.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT_TYPE = /^(|module|text\/javascript|application\/javascript)$/i;

/** { parts, scripts, styles, rest }: the page as a flat list without comments, its two languages apart. */
export function readPage(html) {
  const parts = [], scripts = [], styles = [], cuts = [];
  let text = '', exact = 0;
  const flush = () => {
    if (!text) return;
    parts.push(['text', exact ? text : /[^ \t\r\n\f]/.test(text) ? text.replace(/^[ \t\r\n\f]+/, ' ').replace(/[ \t\r\n\f]+$/, ' ') : ' ', 0]);
    text = '';
  };
  const walk = (node) => {
    const at = node.sourceCodeLocation;
    if (node.nodeName === '#comment') { if (at) cuts.push([at.startOffset, at.endOffset]); return; }
    if (node.nodeName === '#text') { text += node.value; return; }
    flush();
    const line = at ? at.startLine : 0;
    if (node.nodeName === '#documentType') { parts.push(['doctype', [node.name, node.publicId, node.systemId].join('|'), line]); return; }
    if (node.tagName) parts.push(['tag', node.tagName + ' ' + JSON.stringify((node.attrs || []).map((a) => [a.prefix || '', a.name, a.value])), line]);
    if (node.tagName === 'script' || node.tagName === 'style') {
      const body = (node.childNodes || []).map((c) => c.value).join('');
      const type = ((node.attrs || []).find((a) => a.name === 'type') || { value: '' }).value.trim();
      if (node.tagName === 'style') styles.push(body);
      else if (SCRIPT_TYPE.test(type)) scripts.push([body, /^module$/i.test(type) ? 'module' : 'script']);
      else parts.push(['data', body, line]);
      if (at && at.startTag && at.endTag) cuts.push([at.startTag.endOffset, at.endTag.startOffset]);
    } else {
      const keeps = /^(pre|textarea)$/.test(node.nodeName) ? 1 : 0;
      exact += keeps;
      for (const c of (node.content ? node.content.childNodes : node.childNodes) || []) walk(c);
      flush();
      exact -= keeps;
    }
    if (node.tagName) parts.push(['end', node.tagName, 0]);
  };
  walk(parse(html, { sourceCodeLocationInfo: true }));
  let rest = '', from = 0;
  for (const [a, b] of cuts.sort((p, q) => p[0] - q[0])) { rest += html.slice(from, a); from = b; }
  return { parts, scripts, styles, rest: (rest + html.slice(from)).replace(/[ \t\r\n\f]+/g, ' ') };
}

/** null when the two pages are equal, else { base, head } = the first place that differs on each side. */
export function pageDiff(a, b) {
  const x = readPage(a), y = readPage(b);
  for (let i = 0; i < Math.max(x.parts.length, y.parts.length); i++) {
    const p = x.parts[i], q = y.parts[i];
    const say = (t) => (t ? (t[2] ? 'line ' + t[2] + ' ' : '') + t[0] + ' ' + JSON.stringify(t[1].slice(0, 100)) : 'the end of the page');
    if (!p || !q || p[0] !== q[0] || p[1] !== q[1]) return { base: say(p), head: say(q) };
  }
  if (x.rest !== y.rest) {
    let i = 0;
    while (x.rest[i] === y.rest[i]) i++;
    return { base: 'source ' + JSON.stringify(x.rest.slice(i, i + 80)), head: 'source ' + JSON.stringify(y.rest.slice(i, i + 80)) };
  }
  const say = (what, i, d) => ({ base: what + ' ' + (i + 1) + ', ' + d.base, head: what + ' ' + (i + 1) + ', ' + d.head });
  for (let i = 0; i < x.scripts.length; i++) {   // the trees are equal: as many scripts and styles on both sides
    const d = jsDiff(x.scripts[i][0], y.scripts[i][0], x.scripts[i][1]);
    if (d) return say('script', i, d);
  }
  for (let i = 0; i < x.styles.length; i++) {
    const d = cssDiff(x.styles[i], y.styles[i]);
    if (d) return say('style', i, d);
  }
  return null;
}

function selfTest() {
  const base = [
    '<!DOCTYPE html>', '<html lang="en"><head>', '<!-- why -->', '<style>', '/* a */ .a { color: red; }', '</style>',
    '<script>var n = "*SL{Name}"; /* b */ return_(n);</script>', '<script type="application/json">{"a":"/* c */"}</script>', '</head><body>',
    '<p class="x">two  words <!-- c --></p>', '<b>one</b> <i>two</i>', '<template><u>t</u><!-- d --></template>', '<pre>a <i>b  </i></pre>', '</body></html>', '',
  ].join('\n');
  const rows = [
    ['a page comment with other words', null, (t) => t.replace('<!-- why -->', '<!-- another\n  reason -->')],
    ['a page comment that is gone with its line', null, (t) => t.replace('<!-- why -->\n', '')],
    ['a script comment with other words', null, (t) => t.replace('/* b */', '/* other */')],
    ['a style comment that is gone', null, (t) => t.replace('/* a */ ', '')],
    ['a changed attribute', 'differs', (t) => t.replace('class="x"', 'class="y"')],
    ['a changed word', 'differs', (t) => t.replace('two  words', 'two  word')],
    ['white space inside a text', 'differs', (t) => t.replace('two  words', 'two words')],
    ['a space gone between two elements', 'differs', (t) => t.replace('</b> <i>', '</b><i>')],
    ['a no-break space that became a space', 'differs', (t) => t.replace('</b> <i>', '</b>\u00a0<i>')],
    ['a space gone at the end of a text in pre', 'differs', (t) => t.replace('b  </i>', 'b </i>')],
    ['a tag that went into a comment', 'differs', (t) => t.replace('<b>one</b>', '<!-- <b>one</b> -->')],
    ['a second end tag that the parser drops', 'differs', (t) => t.replace('</i>', '</i></i>')],
    ['a changed element of a template', 'differs', (t) => t.replace('<u>t', '<s>t')],
    ['a changed style value', 'differs', (t) => t.replace('red', 'blue')],
    ['a changed script string', 'differs', (t) => t.replace('*SL{Name}', '*SL{Nick}')],
    ['a changed data script', 'differs', (t) => t.replace('/* c */', '/* d */')],
    ['a script comment that closes the script', 'differs', (t) => t.replace('/* b */', '/* </script> */')],
  ];
  let bad = 0;
  for (const [name, want, change] of rows) {
    const other = change(base);
    let got;
    try { got = pageDiff(base, other) ? 'differs' : null; } catch { got = 'differs'; }
    if (other === base) got = 'the case changes nothing';
    const ok = got === want;
    if (!ok) bad++;
    console.log((ok ? 'ok   ' : 'FAIL ') + name + ' → ' + (got || 'equal'));
  }
  console.log(bad ? 'SELF-TEST FAILED (' + bad + ')' : 'SELF-TEST OK (' + rows.length + ' rows)');
  return bad ? 1 : 0;
}

function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  const opt = (n) => { const i = argv.indexOf(n); return i === -1 ? null : argv[i + 1]; };
  const repo = opt('--repo') || join(HERE, '..', '..'), base = opt('--base'), head = opt('--head');
  if (!base || !head) { console.error('usage: node scripts/quality/html-equal.mjs [--repo <dir>] --base <rev> --head <rev> | --self-test'); return 2; }
  const git = (...a) => { const r = spawnSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error('git ' + a.join(' ') + ': ' + r.stderr); return r.stdout; };
  const [b, h] = [base, head].map((r) => git('rev-parse', '--verify', r + '^{commit}').trim());
  if (b === h) { console.error('html-equal: base and head are the same commit'); return 2; }
  const cells = git('diff', '--name-status', '--no-renames', '-z', b, h).split('\0').filter(Boolean);
  const others = [];
  let same = 0, bad = 0;
  for (let i = 0; i < cells.length; i += 2) {
    const state = cells[i], file = cells[i + 1];
    if (!file.endsWith('.html')) { others.push(file); continue; }
    if (state !== 'M') { console.log('DIFF ' + file + ' (' + (state === 'A' ? 'new' : state === 'D' ? 'deleted' : state) + ')'); bad++; continue; }
    let d;
    try { d = pageDiff(git('show', b + ':' + file), git('show', h + ':' + file)); } catch (e) { throw new Error(file + ': ' + e.message); }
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
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error('html-equal: ' + e.message); process.exitCode = 2; }
}
