/* The note of the push-off row — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-bgpause/breaks-b.mjs [<break id> …]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` and
 * `../Ixian-Core` linked beside it). A CONTROL runs first on the unedited copy (0 red). Then, per break: the replacements of ONE
 * break (each `find` must stand exactly once in its file), `node scripts/run-pins.mjs --root <copy> pins-bgpause/b-note`, and the
 * files are put back. The pin reads the BUILT files, so the edits are made to the built files and nothing is rebuilt.
 * A red row is read as its id (`★ bgpause <id> …`) and the key list after `failing: `. PASS = the red rows AND their failing keys
 * are exactly `red`.
 * Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PIN = ['pins-bgpause/b-note'];
const BUNDLE = 'Spixi/Resources/Raw/html/spixi.bundle.js';
const STRINGS = 'Spixi/Resources/Raw/html/spixi.strings.js';
const DE = 'src/strings/de-de.js';
const OFF_FALLBACK = "'Off: nothing more is sent to OneSignal and this device is unsubscribed there. New messages appear when you open Spixi. The record OneSignal already holds is not deleted by this switch.'";
const OLD_ANDROID = "'Off: nothing more is sent to OneSignal and this device is unsubscribed there. Spixi checks for new messages itself and notifies you when it finds some, so they can arrive a little later. The record OneSignal already holds is not deleted by this switch.'";

const BREAKS = [
  { id: 'n1', why: 'the Android branch is back: the old ternary and its old text in the built component (the key name is not used, so b3 stays green)',
    edits: [{ file: BUNDLE, find: ': (strings.notifPushProviderOffIos || ' + OFF_FALLBACK + ');',
      replace: ": (platform === 'ios' ? (strings.notifPushProviderOffIos || " + OFF_FALLBACK + ') : ' + OLD_ANDROID + ');' }],
    red: { b1: ['exact', 'noPolling', 'opens', 'same'] } },
  { id: 'n2', why: 'the "on" text is changed in the built strings',
    edits: [{ file: STRINGS, find: 'On: OneSignal wakes this device the moment a message arrives.', replace: 'On: OneSignal wakes this device when a message arrives.' }],
    red: { b2: ['android', 'ios'] } },
  { id: 'n3', why: 'the retired key is put back into one built locale file',
    edits: [{ file: DE, find: '  notifPushProviderOffIos: "', replace: '  notifPushProviderOffAndroid: "x",\n  notifPushProviderOffIos: "' }],
    red: { b3: [DE] } },
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks-b: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + BREAKS.map((b) => b.id).join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'bgpause-note-break-'));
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

/* → { '<row id>': [failing keys, sorted] } of the red rows; throws when the run printed no RESULT line */
function runPins() {
  const r = run(['scripts/run-pins.mjs', '--root', copy, ...PIN]);
  const out = String(r.stdout || '');
  if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line (exit ' + r.status + '): ' + (String(r.stderr) + out).slice(-600));
  const red = {};
  let rows = 0;
  for (const m of out.matchAll(/^ {2}([✓✗]) (.*)$/gmu)) {
    rows += 1;
    if (m[1] === '✓') continue;
    const id = (/^★ bgpause (\w+) /.exec(m[2]) || [])[1] || m[2].slice(0, 60);
    let keys = ['<no key list>'];
    try { keys = JSON.parse((/failing: (\[.*\])/.exec(m[2]) || [])[1]); } catch (e) { /* keeps the marker */ }
    red[id] = keys.slice().sort();
  }
  return { red, rows };
}
const sortRed = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k].slice().sort()]));

let controlOk = true;
{
  let note;
  try { const c = runPins(); note = PIN[0] + ': ' + c.rows + ' rows, ' + Object.keys(c.red).length + ' red'; if (Object.keys(c.red).length || !c.rows) controlOk = false; }
  catch (e) { controlOk = false; note = 'ERROR ' + e.message; }
  console.log((controlOk ? 'CONTROL: ' : 'CONTROL FAILED: ') + note);
}

let good = 0;
for (const b of selected) {
  const saved = [];
  let verdict, pass = false;
  try {
    for (const e of b.edits) {
      const file = join(copy, e.file);
      const text = readFileSync(file, 'utf8');
      const n = text.split(e.find).length - 1;
      if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + e.file + ' (must be exactly once)');
      saved.push([file, text]);
      writeFileSync(file, text.split(e.find).join(e.replace));
    }
    const got = sortRed(runPins().red), plan = sortRed(b.red);
    pass = same(got, plan);
    verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(plan)) + ' — red ' + JSON.stringify(got);
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  finally { for (const [file, text] of saved.reverse()) writeFileSync(file, text); }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
