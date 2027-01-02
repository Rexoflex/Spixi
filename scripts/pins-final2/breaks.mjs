/* The deliberate breaks of a-strip.mjs and of the proof inside build-shells.mjs. BY HAND: node scripts/pins-final2/breaks.mjs [<id> …]
 * One edit of one file in a copy of the tree, then the page build, then the pin. `build`: 'stops' = build-shells must refuse and leave every
 * built file as it was; 'passes' = the fault shows in no page of today, and the pin alone finds it. `red` = the rows that go red, and no other. */
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'), STRIP = 'scripts/lib/strip-comments.mjs', BUILD = 'scripts/build-shells.mjs';
const HTML = 'Spixi/Resources/Raw/html/';
const b = (id, file, find, to, build, ...red) => ({ id, file, find, to, build, red });
const BREAKS = [
  b('css-by-a-pattern', STRIP, 'export function stripCss(css) {', "export function stripCss(css) {\n  if (css) return css.replace(/\\/\\*[\\s\\S]*?\\*\\//g, '');", 'passes', 1, 2, 4),
  b('js-by-a-pattern', STRIP, "export function stripJs(js, sourceType = 'script') {", "export function stripJs(js, sourceType = 'script') {\n  if (sourceType) return js.replace(/\\/\\*[\\s\\S]*?\\*\\/|\\/\\/.*$/gm, '');", 'stops', 1, 2, 3, 4),
  b('html-by-a-pattern', STRIP, 'export function stripHtml(html) {', "export function stripHtml(html) {\n  html = html.replace(/<!--[\\s\\S]*?-->/g, '');", 'passes', 1, 2, 4),
  b('a-line-break-is-lost', STRIP, "(js && text.slice(a, b).includes('\\n') ? CUT + '\\n' + CUT : CUT)", 'CUT', 'passes', 2),
  b('a-space-is-lost', STRIP, "return js || /\\s/.test(s) ? ' ' : '';", "return '';", 'stops', 1, 2, 3),
  b('the-notice-goes', STRIP, 'const NOTICE = /\\bCopyright (?:\\(c\\)|©) \\d{4}\\b|@licen[cs]e\\b/i;', 'const NOTICE = /$^/;', 'passes', 2, 5),
  b('page-comments-stay', STRIP, '      comments.push([at.startOffset, at.endOffset]);\n', '', 'passes', 1, 2, 3, 5),
  b('a-token-changes', STRIP, '    out += text.slice(a, b);\n', "    out += text.slice(a, b).replace('#fff', '#ffe');\n", 'stops', 3),
  b('a-css-comment-with-no-end', STRIP, "if (end - start < 4 || !css.startsWith('*/', end - 2)) throw new Error('strip-comments: a CSS comment with no end');", '', 'passes', 4),
  b('a-blind-comparison', STRIP, '({ html: pageDiff, css: cssDiff,', '({ html: () => null, css: cssDiff,', 'passes', 4),
  b('the-build-keeps-them', BUILD, 'text = reading(name, () => stripComments(name, source)), diff', 'text = source, diff', 'passes', 5),
  b('the-build-does-not-ask', BUILD, 'if (diff) die([name', 'if (diff && !name) die([name', 'passes', 4),
  b('a-no-break-space-is-white-space', STRIP, 'const PAGE_SPACE = /[ \\t\\r\\n\\f]/;', 'const PAGE_SPACE = /\\s/;', 'passes', 1),
  b('half-a-notice', HTML + 'spixi.bundle.js', '  // Licensed under the MIT license:\n', '', 'not run', 5),
  b('a-page-by-hand', HTML + 'lock.html', '<head>', '<head><!-- by hand -->', 'not run', 5),
];
const only = process.argv.slice(2), picked = only.length ? BREAKS.filter((x) => only.includes(x.id)) : BREAKS;
const tmp = mkdtempSync(join(tmpdir(), 'final2-breaks-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
const files = execFileSync('git', ['-C', tree, 'ls-files', '-z', '-co', '--exclude-standard', '--', 'scripts', 'src', 'package.json', 'Spixi/Resources/Raw', 'Spixi/Spixi.csproj'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter((f) => f && existsSync(join(tree, f)));
const restore = (list) => { for (const f of list) { mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(tree, f), join(tmp, f)); } };
restore(files);
symlinkSync(join(tree, 'node_modules'), join(tmp, 'node_modules'));
const pages = files.filter((f) => f.startsWith(HTML)), state = () => { const h = createHash('sha256'); for (const f of pages) h.update(readFileSync(join(tmp, f))); return h.digest('hex'); };
const node = (...a) => spawnSync(process.execPath, a, { cwd: tmp, encoding: 'utf8', maxBuffer: 1 << 28 });
const red = () => { const r = node('scripts/run-pins.mjs', 'pins-final2/a-strip'), o = r.stdout || ''; if (!/RESULT pass=/.test(o)) throw new Error('no RESULT: ' + (o + r.stderr).slice(-300)); return o.split('\n').filter((l) => /^\s*✗/.test(l)).map((l) => Number(/final2 \((\d)\)/.exec(l)[1])); };
{ const r = red(); if (r.length) { console.log('CONTROL RED: row ' + r); process.exit(1); } console.log('control: green'); }
let good = 0;
for (const x of picked) {
  const p = join(tmp, x.file), was = readFileSync(p, 'utf8'); let why = '';
  if (was.split(x.find).length !== 2) why = 'the text stands ' + (was.split(x.find).length - 1) + ' times';
  else {
    writeFileSync(p, was.replace(x.find, () => x.to));
    try {
      const before = state(), r = x.build === 'not run' ? null : node(BUILD), said = r ? r.stderr + r.stdout : '';
      const did = !r ? 'not run' : r.status === 0 ? 'passes' : /taking out the comments changed the code/.test(said) && state() === before ? 'stops' : 'another end: ' + said.slice(-200);
      if (did !== x.build) why = 'the build ' + did + ', not ' + x.build;
      const rows = red();
      if (JSON.stringify(rows) !== JSON.stringify(x.red)) why += ' red rows ' + JSON.stringify(rows) + ', not ' + JSON.stringify(x.red);
    } catch (e) { why = e.message; }
    writeFileSync(p, was); restore(pages);
  }
  if (!why) good++;
  console.log((why ? 'BAD  ' : 'ok   ') + x.id + ' → the build ' + x.build + ', red rows ' + x.red + (why ? ' — ' + why : ''));
}
console.log('BREAKS: ' + good + '/' + picked.length + ' red for exactly their reason');
process.exitCode = good === picked.length ? 0 : 1;
