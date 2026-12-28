/* The Scan view that opens without the "Allow camera" card (item 4 of fixb7), the pin and the deliberate breaks (#802). BY HAND, not a pin
 * and not part of the smoke:
 *   node scripts/pins-fixb7/breaks-d.mjs [<break id> ...] [--dry]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` and `../Ixian-Core` linked
 * beside it). A CONTROL runs first on the unedited copy (0 red). Then, per break: ONE replacement in ONE file (`find` must stand exactly once),
 * the rebuild (d-scan reads the BUILT Spixi/Resources/Raw/html/scan.html: `build-demo-bundle`, then `build-shells scan`), the run of
 * `pins-fixb7/d-scan` (kind 'pins': `node scripts/run-pins.mjs --root <copy> pins-fixb7/d-scan`; a red row is read as its id (`★ fixb7 <id> ...`)
 * and the key list after `failing: `), and the source AND everything a build writes (the html folder, src/demo/spixi.iife.js, legal-docs.js) are
 * put back from a stash taken before the first break. PASS = the red rows AND their failing keys are exactly `red`.
 * Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * `--dry` checks only that every `find` stands exactly once.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. The red sets were TRACED by reading the
 *   component, then OBSERVED. The control needs the built scan shell to be current with src/ (run the pipeline first). */
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SS = 'src/components/scan-shell.js', SP = 'src/bridge/scan-page.js';
const HTML = 'Spixi/Resources/Raw/html', STASHED_FILES = ['src/demo/spixi.iife.js', 'src/components/legal-docs.js'];
const PINS = ['pins-fixb7/d-scan'];
const P = (id, file, why, find, replace, red) => ({ id, kind: 'pins', pins: PINS, file, rebuild: 'bundle', why, find, replace, red });
const NO_REQUEST = {   /* the request never runs: the view stays in 'starting' for good, so every row that needs an answer is red */
  d1: ['oneRequest', 'oneTimer'], d2: ['frame', 'hint', 'scanning', 'torch'], d3: ['card', 'denied', 'keyGone', 'retry', 'title'],
  d4: ['card', 'fired', 'inFlight', 'prompt', 'title'], d5: ['frame', 'hint', 'scanning', 'torch'], d6: ['card', 'denied', 'keyGone', 'retry', 'title'],
  d7: ['denied', 'frame', 'scanning', 'timerA', 'timerB', 'title'] };
/* the old path: the view opens in 'prompt' (the card is shown) and no time-out is armed */
const OLD_PATH = { d1: ['cardHidden', 'oneTimer', 'starting'], d4: ['fired'], d7: ['timerA', 'timerB'] };

const BREAKS = [
  P('b1', SS, 'the card is not hidden in starting (the flash stays)', 'card.hidden = scanning || starting;', 'card.hidden = scanning;',
    { d1: ['cardHidden'] }),
  P('b2', SS, 'the frame is shown in starting (it claims a live camera)', 'frame.hidden = !scanning;', 'frame.hidden = !scanning && !starting;',
    { d1: ['noFrame'] }),
  P('b3', SS, 'the hint is shown in starting', 'hint.hidden = !scanning;', 'hint.hidden = !scanning && !starting;',
    { d1: ['noHint'] }),
  P('b4', SS, 'the torch is shown in starting', 'if (torch) torch.hidden = !scanning || !st.hasTorch;', 'if (torch) torch.hidden = !scanning && !starting;',
    { d1: ['noTorch'] }),
  P('b5', SS, 'the time-out moves the view to scanning (a timer frees the gate to the dishonest state)', "if (st.state === 'starting') setScanState(el, 'prompt'); }, START_WAIT_MS);", "if (st.state === 'starting') setScanState(el, 'scanning'); }, START_WAIT_MS);",
    { d4: ['card', 'notScanning', 'prompt', 'quiet', 'title'] }),
  P('b6', SS, 'the time-out timer does not look at the state (it drags scanning or denied back to the prompt card)', "setTimeout(() => { if (st.state === 'starting') setScanState(el, 'prompt'); }, START_WAIT_MS);", "setTimeout(() => { setScanState(el, 'prompt'); }, START_WAIT_MS);",
    { d7: ['cardHiddenA', 'denied', 'frame', 'scanning', 'title'] }),
  P('b7', SS, 'the time-out is far too long (20 s)', 'const START_WAIT_MS = 2000;', 'const START_WAIT_MS = 20000;',
    { d1: ['oneTimer'], d4: ['fired'], d7: ['timerA', 'timerB'] }),
  P('b8', SS, 'no time-out is armed (a start that never answers leaves the neutral screen for good)', "if (st.state === 'starting') {                 // no answer in time", "if (false) {                 // no answer in time",
    { d1: ['oneTimer'], d4: ['card', 'fired', 'prompt', 'title'], d7: ['timerA', 'timerB'] }),
  P('b9', SS, "startScanRequest refuses the 'starting' state (the request never runs)", "(st.state !== 'prompt' && st.state !== 'starting')", "(st.state !== 'prompt')",
    NO_REQUEST),
  P('b10', SS, "'starting' is not a state (the view falls back to the prompt card at once)", "const STATES = ['starting', 'prompt', 'denied', 'scanning'];", "const STATES = ['prompt', 'denied', 'scanning'];",
    OLD_PATH),
  P('b11', SP, 'the page opens in the prompt state whatever the host knows (the old path: the card flashes)', "state: wasGranted ? 'starting' : 'prompt',", "state: 'prompt',",
    OLD_PATH),
  P('b12', SP, 'the page never starts the request (starting for good)', 'if (wasGranted) startScanRequest(el);', '',
    NO_REQUEST),
  P('b13', SP, 'the library check is gone from "allowed before" (no library: starting, then denied, instead of the card)', 'wasGranted = !!cam && !!localStorage.getItem(SCAN_GRANT_KEY);', 'wasGranted = !!localStorage.getItem(SCAN_GRANT_KEY);',
    { d9: ['aPrompt'] }),
  P('b14', SP, 'every visit counts as allowed before (no key read)', 'wasGranted = !!cam && !!localStorage.getItem(SCAN_GRANT_KEY);', 'wasGranted = !!cam;',
    { d8: ['card', 'idle', 'noTimerTapped', 'prompt', 'title'], d9: ['bCard', 'bNoStart', 'bNoTimer', 'bPrompt'] }),
  P('b15', SP, 'a storage that throws is read as "allowed before"', 'catch (e) { /* private mode → card, as before */ }', 'catch (e) { wasGranted = !!cam; }',
    { d9: ['bCard', 'bNoStart', 'bNoTimer', 'bPrompt'] }),
];

const DRY = process.argv.includes('--dry');
const wanted = process.argv.slice(2).filter((x) => x !== '--dry');
const ids = BREAKS.map((b) => b.id);
if (ids.length !== new Set(ids).size) { console.error('breaks-d: a break id is used twice'); process.exit(2); }
const unknown = wanted.filter((id) => !ids.includes(id));
if (unknown.length) { console.error('breaks-d: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + ids.join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

if (DRY) {
  let bad = 0;
  for (const b of selected) {
    const n = readFileSync(join(tree, b.file), 'utf8').split(b.find).length - 1;
    if (n !== 1) { bad += 1; console.log('DRY ' + b.id + ': `find` stands ' + n + ' times in ' + b.file); }
  }
  console.log('DRY: ' + (selected.length - bad) + '/' + selected.length + ' finds stand exactly once');
  process.exit(bad ? 1 : 0);
}
const top = mkdtempSync(join(tmpdir(), 'fixb7d-break-'));
const cleanup = () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
const copy = join(top, 'spixi');
mkdirSync(copy);
{
  const list = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 });
  if (list.status !== 0) { console.error('git ls-files failed: ' + list.stderr); process.exit(2); }
  for (const rel of list.stdout.toString('utf8').split('\0').filter(Boolean)) {
    if (rel === 'node_modules' || rel.startsWith('node_modules/')) continue;
    const src = join(tree, rel);
    if (!existsSync(src)) continue;
    mkdirSync(dirname(join(copy, rel)), { recursive: true });
    copyFileSync(src, join(copy, rel));
  }
  symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
  symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
}
const run = (args) => spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const stash = join(top, 'stash');
mkdirSync(stash);
cpSync(join(copy, HTML), join(stash, 'html'), { recursive: true });
for (const f of STASHED_FILES) { mkdirSync(dirname(join(stash, f)), { recursive: true }); copyFileSync(join(copy, f), join(stash, f)); }
function unstash() {
  rmSync(join(copy, HTML), { recursive: true, force: true });
  cpSync(join(stash, 'html'), join(copy, HTML), { recursive: true });
  for (const f of STASHED_FILES) copyFileSync(join(stash, f), join(copy, f));
}

/* -> { '<row id>': [failing keys, sorted] } of the red rows; throws when the run printed no RESULT line */
function runPins(pins) {
  const r = run(['scripts/run-pins.mjs', '--root', copy, ...pins]);
  const out = String(r.stdout || '');
  if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line (exit ' + r.status + '): ' + (String(r.stderr) + out).slice(-600));
  const red = {};
  let rows = 0;
  for (const m of out.matchAll(/^ {2}([✓✗]) (.*)$/gmu)) {
    rows += 1;
    if (m[1] === '✓') continue;
    const id = (/^★ fixb7 (\w+) /.exec(m[2]) || [])[1] || m[2].slice(0, 60);
    let keys = ['<no key list>'];
    try { keys = JSON.parse((/failing: (\[[^\]]*\])/.exec(m[2]) || [])[1]); } catch (e) { /* keeps the marker */ }
    red[id] = keys.slice().sort();
  }
  return { red, rows };
}
function step(args) {
  const r = run(args);
  if (r.status !== 0) throw new Error(args.join(' ') + ' failed (exit ' + r.status + '): ' + (String(r.stderr) + String(r.stdout)).slice(-600));
}
function rebuild() { step(['scripts/build-demo-bundle.mjs']); step(['scripts/build-shells.mjs', 'scan']); }
const sortRed = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k].slice().sort()]));

let controlOk = true;
{
  const notes = [];
  try {
    const c = runPins(PINS);
    notes.push(PINS.join(' + ') + ': ' + c.rows + ' rows, ' + Object.keys(c.red).length + ' red' + (Object.keys(c.red).length ? ' ' + JSON.stringify(c.red) : ''));
    if (Object.keys(c.red).length || !c.rows) controlOk = false;
  } catch (e) { controlOk = false; notes.push('ERROR ' + e.message); }
  console.log((controlOk ? 'CONTROL: ' : 'CONTROL FAILED: ') + notes.join(' | '));
}

let good = 0;
for (const b of selected) {
  const file = join(copy, b.file);
  const text = readFileSync(file, 'utf8');
  let verdict, pass = false;
  try {
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file + ' (must be exactly once)');
    writeFileSync(file, text.split(b.find).join(b.replace));
    rebuild();
    const got = sortRed(runPins(b.pins).red), plan = sortRed(b.red);
    pass = same(got, plan);
    verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH - planned ' + JSON.stringify(plan)) + ' - red ' + JSON.stringify(got);
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  finally {
    writeFileSync(file, text);
    unstash();
  }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
