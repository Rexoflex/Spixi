/* The privacy words (item 1 of fixb8), the deliberate breaks of the pin a-words (#802). BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-fixb8/breaks-a.mjs [<break id> ...] [--dry]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` and `../Ixian-Core` linked
 * beside it); the tree itself is never written. A CONTROL runs first on the unedited copy (0 red). Then, per break: ONE replacement in ONE
 * file (`find` must stand exactly once), the rebuild where `rebuild` is set (`build-demo-bundle`, which bakes docs/legal first, then
 * `build-shells settings`), the run of `pins-fixb8/a-words`, and the source AND everything a build writes are put back from a stash taken
 * before the first break. PASS = the red rows AND their failing keys are exactly `red`.
 * Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * `--dry` checks only that every `find` stands exactly once.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const POLICY = 'docs/legal/privacy-policy.md', BAKED = 'src/components/legal-docs.js', LAUNCH = 'src/components/launch-shell.js';
const HTML = 'Spixi/Resources/Raw/html', STASHED_FILES = ['src/demo/spixi.iife.js', 'src/components/legal-docs.js'];
const SHELL = HTML + '/spixi.bundle.js', DEMO = 'src/demo/spixi.iife.js';
const PINS = ['pins-fixb8/a-words'];
const P = (id, file, why, find, replace, red, rebuild = false) => ({ id, kind: 'pins', pins: PINS, file, rebuild, why, find, replace, red });
const NO_SWITCH = 'have no switch for push in this version', LATER = 'have no switch for push today';
const SETTINGS = "in your phone\\'s settings. The desktop app", OLD_HELD = 'You can turn this off in Settings → Notifications. The desktop app';

const BREAKS = [
  P('s1', POLICY, 'the head line keeps the old date', 'Last updated: 15 December 2026', 'Last updated: 22 September 2026', { w1: ['head'] }),
  P('s2', POLICY, 'a word of the § 4.4 paragraph changed', NO_SWITCH, LATER, { w1: ['para'] }),
  P('s3', POLICY, 'the § 11 cell lost "\'s processes"', "until OneSignal's processes delete it |", 'until OneSignal deletes it |', { w1: ['cell'] }),
  P('s4', LAUNCH, 'another sentence of the held summary changed', 'No phone number or email is required. Your messages', 'No phone number is required. Your messages', { w1: ['held'] }),
  P('s5', LAUNCH, 'the old sentence is back in the held summary (source only)', "To stop push notifications, turn off notifications for Spixi " + SETTINGS, OLD_HELD, { w1: ['held'], w4: ['launch'] }),
  P('b1', BAKED, 'the baked head line is stale', 'Last updated: 15 December 2026', 'Last updated: 22 September 2026', { w2: ['head'] }),
  P('b2', BAKED, 'the baked paragraph is stale', NO_SWITCH, LATER, { w2: ['para'] }),
  P('b3', BAKED, 'the baked § 11 cell is stale', 'is active, and then until OneSignal', 'is active and then until OneSignal', { w2: ['cell'] }),
  P('b4', BAKED, 'the policy is held (no text)', 'privacy: { text: "', 'privacy: { text: null, was: "', { w2: ['cell', 'head', 'para'] }),
  P('c1', SHELL, 'the packaged bundle has another paragraph', NO_SWITCH, LATER, { w3: ['shellPara'] }),
  P('c2', SHELL, 'the packaged bundle has the old held sentence', "To stop push notifications, turn off notifications for Spixi " + SETTINGS, OLD_HELD, { w3: ['shellHeld'], w4: ['shell'] }),
  P('c3', DEMO, 'the demo bundle has another paragraph', NO_SWITCH, LATER, { w3: ['demoPara'] }),
  P('c4', DEMO, 'the demo bundle has the old held sentence', "To stop push notifications, turn off notifications for Spixi " + SETTINGS, OLD_HELD, { w3: ['demoHeld'], w4: ['demo'] }),
  P('c5', SHELL, 'the packaged bundle has the old head line', 'Last updated: 15 December 2026', 'Last updated: 22 September 2026', { w3: ['shellHead'] }),
  P('c6', SHELL, 'the packaged bundle has another § 11 cell', 'is active, and then until OneSignal', 'is active and then until OneSignal', { w3: ['shellCell'] }),
  P('c7', DEMO, 'the demo bundle has the old head line', 'Last updated: 15 December 2026', 'Last updated: 22 September 2026', { w3: ['demoHead'] }),
  P('c8', DEMO, 'the demo bundle has another § 11 cell', 'is active, and then until OneSignal', 'is active and then until OneSignal', { w3: ['demoCell'] }),
  P('o1', POLICY, 'the old opt-out words stand elsewhere in the policy', '### 4.5 Presence on the network', 'The row is a real opt-out.\n\n### 4.5 Presence on the network', { w4: ['policy'] }),
  P('o2', BAKED, 'the old § 11 words stand elsewhere in the baked text', '## 4.5 Presence on the network', 'Uninstall or disable notifications.\\n\\n## 4.5 Presence on the network', { w4: ['baked'] }),
  P('o3', POLICY, 'the § 11 words of ruling 2486 stand elsewhere in the policy', '### 4.5 Presence on the network', 'It is removed when you uninstall or turn off notifications.\n\n### 4.5 Presence on the network', { w4: ['policy'] }),
  P('e1', POLICY, 'one changed word goes through the whole pipeline', NO_SWITCH, LATER, { w1: ['para'], w2: ['para'], w3: ['demoPara', 'shellPara'] }, true),
];

const DRY = process.argv.includes('--dry');
const wanted = process.argv.slice(2).filter((x) => x !== '--dry');
const ids = BREAKS.map((b) => b.id);
if (ids.length !== new Set(ids).size) { console.error('breaks-a: a break id is used twice'); process.exit(2); }
const unknown = wanted.filter((id) => !ids.includes(id));
if (unknown.length) { console.error('breaks-a: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + ids.join(' ') + ')'); process.exit(2); }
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
const top = mkdtempSync(join(tmpdir(), 'fixb8a-break-'));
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
    const id = (/^★ fixb8 (\w+) /.exec(m[2]) || [])[1] || m[2].slice(0, 60);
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
function rebuild() { step(['scripts/build-demo-bundle.mjs']); step(['scripts/build-shells.mjs', 'settings']); }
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
    if (b.rebuild) rebuild();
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
