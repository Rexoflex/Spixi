/* codeqlfix — the deliberate-break runner (by hand, NOT part of the smoke): node scripts/pins-codeqlfix/breaks.mjs [<break id> …]
 *
 * Each break is ONE edit of a COPY of the tree (data below); the copy is a temp folder that is removed at the end (`node_modules`
 * linked, `.git` and the folders no pin of this batch reads left out). The runner then runs the break's pin modules
 *   node scripts/run-pins.mjs --root <copy> pins-codeqlfix/<mod> …
 * and parses the rows (`  ✓ …` / `  ✗ …`). A break PASSES when every `expectRed` row prefix is red and no other row is red.
 * Before the breaks a CONTROL runs all three modules on the unedited copy: 0 red rows, else the breaks prove nothing.
 * Rows 1a2 and 2b have no break of their own: they check the pin's own copies of the old forms (that the old one-pass strip and
 * the old partial escapes really fail), not the code of the scripts.
 * LIMITS: the break set is the one written down here; a regression nobody wrote is not covered. The copy holds scripts/, src/,
 * Spixi/ and package.json (what these pins read). Exit 1 unless the control and every break are as expected. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const MODS = ['pins-codeqlfix/a-strip', 'pins-codeqlfix/b-escape', 'pins-codeqlfix/c-sweep'];
const PX = '★ codeqlfix ';
const HELPER = 'scripts/lib/strip-xml-comments.mjs';
const E_FN = "const E = (s) => s.replace(/[\\\\^$.*+?()[\\]{}|-]/g, '\\\\$&');";

// one full-escape site of the smoke (row 2c counts the exact text of E)
const SITE = "const rule = (sel) => (new RegExp('\\\\.' + sel.replace(/[\\\\^$.*+?()[\\]{}|-]/g, '\\\\$&') + ' \\\\{([^}]*)\\\\}').exec(css) || [null, ''])[1];";

export const BREAKS = [
  // the loop is removed: the helper strips once
  { id: 'q1', what: 'the helper makes one pass', file: HELPER, find: '} while (s !== prev);', replace: '} while (false);',
    pins: [MODS[0]], expectRed: [PX + '1a:'] },
  // the helper returns its input: no comment is removed, the unclosed / empty / plain inputs still agree
  { id: 'q2', what: 'the helper returns its input unchanged', file: HELPER, find: "s = s.replace(/<!--[\\s\\S]*?-->/g, '');", replace: 's = s;',
    pins: [MODS[0]], expectRed: [PX + '1a:', PX + '1b:', PX + '1d:'] },
  // the escape loses the backslash in its class: a pattern built from a text with a backslash is another pattern
  { id: 'q3', what: 'the escape E has no backslash in its class', file: 'scripts/pins-codeqlfix/b-escape.mjs', find: E_FN, replace: E_FN.replace('[\\\\^$', '[^$'),
    pins: [MODS[1]], expectRed: [PX + '2a:'] },
  // a one-pass strip appears in a pin file
  { id: 'q4', what: 'a one-pass strip is planted in a pin file', file: 'scripts/pins-freezeprep/c-summary.mjs',
    find: 'export default async function ({ ok, root, readFileSync, join }) {',
    replace: "export default async function ({ ok, root, readFileSync, join }) {\n  const planted = ''.replace(/<!--[\\s\\S]*?-->/g, '');",
    pins: [MODS[2]], expectRed: [PX + '3a:'] },
  // an execSync( call appears in the smoke (on an existing line, so the 334 lines run-pins copies keep their length)
  { id: 'q5', what: 'an execSync( call is planted in the smoke', file: 'scripts/smoke-test.mjs',
    find: "const sleep = (ms) => new Promise((r) => setTimeout(r, ms));",
    replace: "const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const planted = () => execSync('x');",
    pins: [MODS[2]], expectRed: [PX + '3b:'] },
  // the helper also drops an unclosed opener and everything after it: one pass keeps it (row 1c), and the random strings that hold one
  // no longer equal one pass (row 1a)
  { id: 'q6', what: 'the helper drops an unclosed opener', file: HELPER, find: '  return s;\n', replace: "  return s.replace(/<!--[\\s\\S]*$/, '');\n",
    pins: [MODS[0]], expectRed: [PX + '1a:', PX + '1c:'] },
  // one full escape of the smoke is put back to a partial one: the count of E falls below E_SITES_MIN (row 2c)
  { id: 'q7', what: 'one full escape of the smoke made partial again', file: 'scripts/smoke-test.mjs',
    find: SITE, replace: SITE.replace("/[\\\\^$.*+?()[\\]{}|-]/g, '\\\\$&'", "/-/g, '\\\\-'"),
    pins: [MODS[1]], expectRed: [PX + '2c:'] },
  // the file walk misses the pins folders: row 3c (fewer files read) and row 2c (fewer E sites) go red
  { id: 'q8', what: 'the sweep walk misses the pins folders', file: 'scripts/pins-codeqlfix/source-files.mjs',
    find: "startsWith('pins-')", replace: "startsWith('pinz-')",
    pins: [MODS[1], MODS[2]], expectRed: [PX + '2c:', PX + '3c:'] },
];

const temps = [];
const cleanup = () => { for (const t of temps.splice(0)) { try { rmSync(t, { recursive: true, force: true }); } catch (e) { /* best effort */ } } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });

function makeCopy() {
  const top = mkdtempSync(join(tmpdir(), 'codeqlfix-break-'));
  temps.push(top);
  const copy = join(top, 'spixi');
  for (const d of ['scripts', 'src', 'Spixi', 'package.json']) cpSync(join(tree, d), join(copy, d), { recursive: true });
  symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
  return copy;
}
function runPins(copy, pins) {
  const r = spawnSync(process.execPath, ['scripts/run-pins.mjs', '--root', copy, ...pins], { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
  if (r.signal) process.exit(130);   // the pin run was stopped by a signal (Ctrl+C): the copies go in the exit handler
  const out = String(r.stdout || '');
  const rows = [...out.matchAll(/^ {2}([✓✗]) (.*)$/gmu)].map((m) => ({ pass: m[1] === '✓', label: m[2] }));
  const result = /^RESULT pass=(\d+) fail=(\d+)/m.exec(out);
  if (!result) throw new Error('run-pins printed no RESULT line (exit ' + r.status + '): ' + (String(r.stderr) + out).slice(-600));
  if (rows.length !== Number(result[1]) + Number(result[2])) throw new Error('parsed ' + rows.length + ' rows, RESULT says ' + result[0]);
  return { rows, result: result[0] };
}

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks: unknown id(s) ' + unknown.join(' ') + ' (known: ' + BREAKS.map((b) => b.id).join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

let controlOk = true;
try {
  const copy = makeCopy();
  const { rows, result } = runPins(copy, MODS);
  const red = rows.filter((r) => !r.pass);
  controlOk = red.length === 0 && rows.length > 0;
  console.log((controlOk ? 'CONTROL: ' + result : 'CONTROL FAILED: ' + result + red.map((r) => '\n    ✗ ' + r.label.slice(0, 160)).join('')));
} catch (e) { controlOk = false; console.log('CONTROL ERROR: ' + e.message); }
cleanup();

let good = 0;
for (const b of selected) {
  let verdict, pass = false;
  try {
    const copy = makeCopy();
    const file = join(copy, b.file);
    const text = readFileSync(file, 'utf8');
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` occurs ' + n + ' times in ' + b.file + ' (must be exactly once)');
    writeFileSync(file, text.split(b.find).join(b.replace));
    const { rows } = runPins(copy, b.pins);
    const red = rows.filter((r) => !r.pass);
    const missing = b.expectRed.filter((p) => !red.some((r) => r.label.startsWith(p)));
    const extra = red.filter((r) => !b.expectRed.some((p) => r.label.startsWith(p)));
    pass = missing.length === 0 && extra.length === 0;
    verdict = 'BREAK ' + b.id + ' (' + b.what + '): ' + (pass ? 'KILLED, red for exactly its row (' + red.length + ' red of ' + rows.length + ')' : 'MISMATCH')
      + red.map((r) => '\n    ✗ ' + r.label.slice(0, 150)).join('')
      + (missing.length ? '\n    expected red, not red: ' + missing.join(', ') : '') + (extra.length ? '\n    red, not expected: ' + extra.map((r) => r.label.slice(0, 80)).join(' | ') : '');
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  if (pass) good += 1;
  console.log(verdict);
  cleanup();
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' KILLED, each red for exactly its row' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
