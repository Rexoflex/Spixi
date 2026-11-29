/* freezeprep — the deliberate-break runner (by hand, NOT part of the smoke): node scripts/pins-freezeprep/breaks.mjs [<break id> …]
 *
 * For each break of ./breaks-ab.mjs (BREAKS_AB) and, when the file exists, ./breaks-cd.mjs (BREAKS_CD):
 *   1. a fresh temp copy of the tree: every tracked file plus every untracked-not-ignored file (`git ls-files -z --cached --others
 *      --exclude-standard`, as bytes, never hard links), `node_modules` and `../Ixian-Core` linked beside it;
 *   2. ONE edit: `find` must occur exactly once in `file`, else the break ERRORS;
 *   3. the rebuild the edit needs (rebuild: 'bundle' | 'shells' | 'both' | null), and `built` (when given) must differ from the original;
 *   4. `node scripts/run-pins.mjs --root <copy> <pins>` (pins: the break's own list, else the three freezeprep modules); its rows
 *      (`  ✓ …` / `  ✗ …`) are parsed;
 *   5. PASS when every `expectRed` prefix matches a red row AND no other row of the run is red.
 * Before the breaks a CONTROL runs the UNION of the pin modules of the selected breaks (each break's own `pins`, else the three
 * freezeprep modules) on an unedited copy, rebuilt both ways: 0 red in that union, and the rebuilt built files must equal the
 * committed ones (else a break's red could come from the rebuild itself). The temp copies are always deleted.
 * Exit 1 unless every break (and the control) is as expected. Prints `BREAKS: k/n red for exactly their reason`.
 * LIMITS: the break set is the one written down in the break files; a regression nobody wrote there is not covered. */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const tree = resolve(here, '..', '..');
const DEFAULT_PINS = ['pins-freezeprep/a-receive-cap', 'pins-freezeprep/b-clear-entries', 'pins-freezeprep/c-summary']
  .filter((p) => existsSync(join(tree, 'scripts', p + '.mjs')));

let BREAKS = [];
for (const [file, name] of [['./breaks-ab.mjs', 'BREAKS_AB'], ['./breaks-cd.mjs', 'BREAKS_CD']]) {
  if (!existsSync(join(here, file))) continue;
  const mod = await import(pathToFileURL(join(here, file)).href);
  BREAKS = BREAKS.concat(mod[name] || []);
}
const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + BREAKS.map((b) => b.id).join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
if (!selected.length) { console.error('breaks: no break selected (known: ' + BREAKS.map((b) => b.id).join(' ') + ')'); process.exit(2); }

const temps = [];
const cleanup = () => { for (const t of temps.splice(0)) { try { rmSync(t, { recursive: true, force: true }); } catch (e) { /* best effort */ } } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });

function makeCopy() {
  const top = mkdtempSync(join(tmpdir(), 'freezeprep-break-'));
  temps.push(top);
  const copy = join(top, 'spixi');
  mkdirSync(copy);
  const list = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 });
  if (list.status !== 0) throw new Error('git ls-files failed: ' + list.stderr);
  for (const rel of list.stdout.toString('utf8').split('\0').filter(Boolean)) {
    if (rel === 'node_modules' || rel.startsWith('node_modules/')) continue;
    const src = join(tree, rel);
    if (!existsSync(src)) continue;                      // tracked but deleted in the working tree
    const dst = join(copy, rel);
    mkdirSync(dirname(dst), { recursive: true });
    copyFileSync(src, dst);
  }
  symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
  symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
  return copy;
}
function run(copy, args) {
  return spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
}
function rebuild(copy, kind) {
  const steps = kind === 'bundle' ? ['build-demo-bundle'] : kind === 'shells' ? ['build-shells'] : kind === 'both' ? ['build-demo-bundle', 'build-shells'] : [];
  for (const s of steps) {
    const r = run(copy, ['scripts/' + s + '.mjs']);
    if (r.status !== 0) throw new Error(s + ' exited ' + r.status + ': ' + String(r.stderr || r.stdout).slice(-600));
  }
}
function runPins(copy, pins) {
  const r = run(copy, ['scripts/run-pins.mjs', '--root', copy, ...pins]);
  const out = String(r.stdout || '');
  const rows = [...out.matchAll(/^ {2}([✓✗]) (.*)$/gmu)].map((m) => ({ pass: m[1] === '✓', label: m[2] }));
  const result = /^RESULT pass=(\d+) fail=(\d+)/m.exec(out);
  if (!result) throw new Error('run-pins printed no RESULT line (exit ' + r.status + '): ' + (String(r.stderr) + out).slice(-600));
  if (rows.length !== Number(result[1]) + Number(result[2])) throw new Error('parsed ' + rows.length + ' rows, RESULT says ' + (Number(result[1]) + Number(result[2])));
  return rows;
}
const same = (a, b) => existsSync(a) && existsSync(b) && readFileSync(a).equals(readFileSync(b));

let good = 0, total = 0, controlOk = true;
const pinsOf = (b) => (b && b.pins && b.pins.length ? b.pins : DEFAULT_PINS);

// the control: no edit, both rebuilds, the union of the selected breaks' pin modules
{
  let verdict;
  try {
    const copy = makeCopy();
    rebuild(copy, 'both');
    const rows = runPins(copy, [...new Set(selected.flatMap(pinsOf))]);
    const red = rows.filter((r) => !r.pass);
    const builtSame = [['src/demo/spixi.iife.js'], ['Spixi/Resources/Raw/html/wallet_sent.html']].every(([f]) => same(join(copy, f), join(tree, f)));
    controlOk = red.length === 0 && rows.length > 0 && builtSame;
    verdict = controlOk ? 'CONTROL: ' + rows.length + ' rows, 0 red, the rebuild reproduces the committed generated files'
      : 'CONTROL FAILED: ' + red.length + ' red' + (builtSame ? '' : ' · the rebuild changed a generated file') + red.map((r) => '\n    ✗ ' + r.label.slice(0, 160)).join('');
  } catch (e) { controlOk = false; verdict = 'CONTROL ERROR: ' + e.message; }
  console.log(verdict);
  cleanup();
}

for (const b of selected) {
  total += 1;
  let verdict, pass = false;
  try {
    const copy = makeCopy();
    const file = join(copy, b.file);
    const text = readFileSync(file, 'utf8');
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` occurs ' + n + ' times in ' + b.file + ' (must be exactly once)');
    const edited = text.split(b.find).join(b.replace);
    if (edited === text) throw new Error('the edit changed nothing');
    writeFileSync(file, edited);
    rebuild(copy, b.rebuild);
    if (b.built && same(join(copy, b.built), join(tree, b.built))) throw new Error('the break did not change ' + b.built + ' — it proves nothing');
    const rows = runPins(copy, pinsOf(b));
    const red = rows.filter((r) => !r.pass);
    const missing = (b.expectRed || []).filter((p) => !red.some((r) => r.label.startsWith(p)));
    const extra = red.filter((r) => !(b.expectRed || []).some((p) => r.label.startsWith(p)));
    pass = missing.length === 0 && extra.length === 0 && (b.expectRed || []).length > 0;
    verdict = pass ? 'BREAK ' + b.id + ': red for exactly its reason (' + red.length + ' red of ' + rows.length + ')' + red.map((r) => '\n    ✗ ' + r.label.slice(0, 150)).join('')
      : 'BREAK ' + b.id + ': MISMATCH' + missing.map((p) => '\n    expected red, not red: ' + p).join('') + extra.map((r) => '\n    red, not expected: ' + r.label.slice(0, 150)).join('');
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  if (pass) good += 1;
  console.log(verdict);
  cleanup();
}
console.log('\nBREAKS: ' + good + '/' + total + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === total && controlOk ? 0 : 1);
