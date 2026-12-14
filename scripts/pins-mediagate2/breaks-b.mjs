/* The Developer rows of the runtime switches — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-mediagate2/breaks-b.mjs [<break id> …]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` and
 * `../Ixian-Core` linked beside it). A CONTROL runs first on the unedited copy (0 red). Then, per break: ONE replacement in ONE
 * file (`find` must stand exactly once), the run, and the file is put back.
 *   kind 'pins' — `node scripts/run-pins.mjs --root <copy> <pins>`; a red row is read as its id (`★ devrows <id> …`) and the
 *                 key list after `failing: `. PASS = the red rows AND their failing keys are exactly `red`. An edit of
 *                 src/shells/dev.html is followed by `node scripts/build-shells.mjs dev` in the copy (the pin reads the BUILT
 *                 shell); the source and the built file are both put back afterwards.
 *   kind 'csh'  — `node scripts/run-csh.mjs` in the copy; PASS = the red tests are exactly `red` (SwitchRowTests.<name>) and no
 *                 other test is red.
 * Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * Re-based by idlefix item 2: a seventh row, and the second argument is checked against SWITCH_ROWS.length (no fixed grammar) —
 * s1 / s3 find the new check line, s2 lets more values than rows pass, s8 starts with seven rows; every planned red row is
 * unchanged.
 * Merge train 5: both re-bases together — eight rows; the check keeps the idlefix spelling (`parts`), so s1 / s2 / s3 find it;
 *   the red sets are those of bgpause (its d5 pushes a good argument before each bad one); s8 starts with eight rows.
 * renewkeys re-base: nine rows (addagain ninth); s2 lets eight and ten values pass, s8 starts with nine rows.
 * honesttick re-base: ten rows (openfail tenth); s2 lets nine and eleven values pass, s8 starts with ten rows.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. A break that turns several
 * rows red says so in `red`, with the reason in `why`. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = 'src/shells/dev.html', BUILT = 'Spixi/Resources/Raw/html/dev.html', DP = 'Spixi/Pages/Dev/DevPage.xaml.cs', RU = 'Spixi/Utils/SwitchRowRules.cs';
const D = ['pins-mediagate2/b-dev'], C = ['pins-mediagate2/b-cs'];

const BREAKS = [
  /* ── the dev shell (pin b-dev; the source edited, the shell rebuilt) ── */
  { id: 's1', kind: 'pins', pins: D, file: SRC, why: 'the second argument is not read: no new row ever',
    find: "flagsDevRows = parts.length === SWITCH_ROWS.length && parts.every((x) => x === '0' || x === '1') ? parts.map((x) => x === '1') : null;", replace: 'flagsDevRows = null;',
    red: { d3: ['afterSafety', 'labels', 'notMediaGate', 'order', 'rows', 'states'], d4: ['eachSendsItsVerb'], d5: ['badSecond', 'goodFirst'] } },
  { id: 's2', kind: 'pins', pins: D, file: SRC, why: 'the second argument is not held to SWITCH_ROWS.length values (nine and eleven values pass)',
    find: "flagsDevRows = parts.length === SWITCH_ROWS.length && parts.every(", replace: "flagsDevRows = parts.every(",
    red: { d5: ['badSecond'] } },
  { id: 's3', kind: 'pins', pins: D, file: SRC, why: 'a one-argument push keeps the rows of an earlier push',
    find: "flagsDevRows = parts.length === SWITCH_ROWS.length && parts.every((x) => x === '0' || x === '1') ? parts.map((x) => x === '1') : null;", replace: "if (parts.length === SWITCH_ROWS.length && parts.every((x) => x === '0' || x === '1')) flagsDevRows = parts.map((x) => x === '1');",
    red: { d5: ['badSecond', 'oneArgLater'] } },
  { id: 's4', kind: 'pins', pins: D, file: SRC, why: 'the rows show the opposite of the stored digit',
    find: 'rows.push([name, label, flagsDevRows[i]])', replace: 'rows.push([name, label, !flagsDevRows[i]])',
    red: { d3: ['states'] } },
  { id: 's5', kind: 'pins', pins: D, file: SRC, why: 'the rows go to the top of the card, not after the safety rows',
    find: 'rows.push([name, label, flagsDevRows[i]])', replace: 'rows.unshift([name, label, flagsDevRows[i]])',
    red: { d3: ['afterSafety', 'order'] } },
  { id: 's6', kind: 'pins', pins: D, file: SRC, why: 'a label does not name its key',
    find: "Android: trim caches in the background — flagCacheTrim (next start)'", replace: "Android: trim caches in the background (next start)'",
    red: { d3: ['labels'] } },
  { id: 's7', kind: 'pins', pins: D, file: SRC, why: 'the flagMediaAutoWord row no longer says it is not the voice and paste row',
    find: 'flagMediaAutoWord (not the voice and paste row; next start)', replace: 'flagMediaAutoWord (next start)',
    red: { d3: ['notMediaGate'] } },
  { id: 's8', kind: 'pins', pins: D, file: SRC, why: 'the rows show before C# sends their positions',
    find: 'let flagsDevRows = null;', replace: 'let flagsDevRows = [true, true, true, true, true, true, true, true, true, true];',
    red: { d1: ['noRow'] } },   // d2's one-argument push sets the rows to none again
  { id: 's10', kind: 'pins', pins: D, file: SRC, why: 'the network pause row does not name its key',
    find: 'flagNetPause (default OFF; next start)', replace: '(default OFF; next start)',
    red: { d3: ['labels'] } },
  { id: 's9', kind: 'pins', pins: D, file: SRC, why: 'a label does not say it acts at the next start',
    find: "'Load pictures change re-sent to open chats — flagMediaWordResend (next start)'", replace: "'Load pictures change re-sent to open chats — flagMediaWordResend'",
    red: { d3: ['labels'] } },
  /* ── the page (pin b-cs) ── */
  { id: 'p1', kind: 'pins', pins: C, file: DP, why: 'an earlier branch takes the verbs of the row names',
    find: 'else if (SwitchRowRules.devSwitchVerb(current_url, out string rowKey, out string rowTail))',
    replace: 'else if (current_url.StartsWith("ixian:devflash:m", StringComparison.Ordinal))\n            {\n            }\n            else if (SwitchRowRules.devSwitchVerb(current_url, out string rowKey, out string rowTail))',
    red: { c2: ['noneTaken'] } },
  { id: 'p2', kind: 'pins', pins: C, file: DP, why: 'a second catch-all devflash branch stands before the branch',
    find: 'else if (SwitchRowRules.devSwitchVerb(current_url, out string rowKey, out string rowTail))',
    replace: 'else if (current_url.StartsWith("ixian:devflash:", StringComparison.Ordinal))\n            {\n                pushFlashDev();\n            }\n            else if (SwitchRowRules.devSwitchVerb(current_url, out string rowKey, out string rowTail))',
    red: { c1: ['beforeCatchAll'], c2: ['noneTaken'] } },
  { id: 'p3', kind: 'pins', pins: C, file: DP, why: 'the branch stores without dev mode',
    find: 'if (Preferences.Default.Get("devMode", false) && S16PassRules.parseFlagTail(rowTail, out int value))', replace: 'if (S16PassRules.parseFlagTail(rowTail, out int value))',
    red: { c3: ['shape'] } },
  { id: 'p4', kind: 'pins', pins: C, file: DP, why: 'the failure line carries the exception message',
    find: 'catch (Exception ex) { Logging.warn("DevPage: flag switch failed: " + ex.GetType().Name); }', replace: 'catch (Exception ex) { Logging.warn("DevPage: flag switch failed: " + ex.Message); }',
    red: { c3: ['shape'] } },
  { id: 'p5', kind: 'pins', pins: C, file: DP, why: 'the push carries no second argument',
    find: 'SafetyRules.devFlagsArg(xi, xs, xp, xc, xh, xw), rows);', replace: 'SafetyRules.devFlagsArg(xi, xs, xp, xc, xh, xw));',
    red: { c4: ['secondArg'] } },
  { id: 'p6', kind: 'pins', pins: C, file: DP, why: 'the positions ride a new push name',
    find: 'SafetyRules.devFlagsArg(xi, xs, xp, xc, xh, xw), rows);', replace: 'SafetyRules.devFlagsArg(xi, xs, xp, xc, xh, xw)); Utils.sendUiCommand(this, "window.setSwitchRows", rows);',
    red: { c4: ['noNewPush', 'secondArg'] } },
  { id: 'p7', kind: 'pins', pins: C, file: DP, why: 'the stored values are never read',
    find: 'string rows = SwitchRowRules.positionsArg(k => Preferences.Default.Get(k, NetPauseFlags.rowAbsent(k)));', replace: 'string rows = SwitchRowRules.positionsArg(null);',
    red: { c4: ['read'] } },
  { id: 'p9', kind: 'pins', pins: C, file: DP, why: 'the page reads an absent network pause row as ON (the default of every other row)',
    find: 'string rows = SwitchRowRules.positionsArg(k => Preferences.Default.Get(k, NetPauseFlags.rowAbsent(k)));', replace: 'string rows = SwitchRowRules.positionsArg(k => Preferences.Default.Get(k, 1));',
    red: { c4: ['read'] } },
  { id: 'p8', kind: 'pins', pins: C, file: RU, why: 'the rule file reads the store itself',
    find: 'try { return read == null || read(r.Key) != 0 ? "1" : "0"; }', replace: 'try { return (read == null ? Microsoft.Maui.Storage.Preferences.Default.Get(r.Key, 1) : read(r.Key)) != 0 ? "1" : "0"; }',
    red: { c5: ['pure'] } },
  /* ── the rule, executed (csh SwitchRowTests) ── */
  { id: 'k1', kind: 'csh', file: RU, why: 'two names swapped in the table (the keys stay)',
    find: '("memcollect", MemoryFlags.MemCollectKey), ("cachetrim", MemoryFlags.CacheTrimKey)', replace: '("cachetrim", MemoryFlags.MemCollectKey), ("memcollect", MemoryFlags.CacheTrimKey)',
    red: ['every_name_maps_to_its_key', 'store_only_in_dev_mode_with_a_good_tail', 'table_order_and_keys'] },
  { id: 'k2', kind: 'csh', file: RU, why: 'a name matches without its colon',
    find: 'PerfB1Rules.DevFlashPrefix + r.Name + ":", StringComparison.Ordinal', replace: 'PerfB1Rules.DevFlashPrefix + r.Name, StringComparison.Ordinal',
    red: ['other_verbs_are_refused', 'unobservedlimit_row'] },   // re-based by idlefix item 2: the seventh row's test refuses `unobservedlimit` without its colon too
  { id: 'k3', kind: 'csh', file: RU, why: 'the name is matched without letter case',
    find: 'StringComparison.Ordinal)', replace: 'StringComparison.OrdinalIgnoreCase)',
    red: ['other_verbs_are_refused', 'unobservedlimit_row'] },   // re-based by idlefix item 2: the seventh row's test refuses `UNOBSERVEDLIMIT` too
  { id: 'k4', kind: 'csh', file: RU, why: 'a read that throws reads 0',
    find: 'catch (Exception) { return "1"; }', replace: 'catch (Exception) { return "0"; }',
    red: ['positions_argument'] },
  { id: 'k5', kind: 'csh', file: RU, why: 'only a stored 1 reads 1 (7 and -1 read 0)',
    find: 'read(r.Key) != 0 ? "1" : "0"', replace: 'read(r.Key) == 1 ? "1" : "0"',
    red: ['positions_argument'] },
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks-b: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + BREAKS.map((b) => b.id).join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'devrows-break-'));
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
function runPins(pins) {
  const r = run(['scripts/run-pins.mjs', '--root', copy, ...pins]);
  const out = String(r.stdout || '');
  if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line (exit ' + r.status + '): ' + (String(r.stderr) + out).slice(-600));
  const red = {};
  let rows = 0;
  for (const m of out.matchAll(/^ {2}([✓✗]) (.*)$/gmu)) {
    rows += 1;
    if (m[1] === '✓') continue;
    const id = (/^★ devrows (\w+) /.exec(m[2]) || [])[1] || m[2].slice(0, 60);
    let keys = ['<no key list>'];
    try { keys = JSON.parse((/failing: (\[[^\]]*\])/.exec(m[2]) || [])[1]); } catch (e) { /* keeps the marker */ }
    red[id] = keys.slice().sort();
  }
  return { red, rows };
}
/* → the red test names of SwitchRowTests, sorted, and every other red line */
function runCsh() {
  const r = run(['scripts/run-csh.mjs']);
  const out = String(r.stdout || '') + String(r.stderr || '');
  const m = /CSH pass=(\d+) fail=(\d+)/.exec(out);
  if (!m) throw new Error('the harness did not run: ' + out.slice(-800));
  const lines = [...out.matchAll(/^ {2}✗ (.*)$/gmu)].map((x) => x[1]);
  const mine = lines.map((l) => (/^SwitchRowTests\.(\w+)/.exec(l) || [])[1]).filter(Boolean).sort();
  return { mine, others: lines.filter((l) => !/^SwitchRowTests\./.test(l)), pass: Number(m[1]), fail: Number(m[2]) };
}
/* the dev shell is rebuilt from the copy's source (the pin reads the built file) */
function buildDev() {
  const r = run(['scripts/build-shells.mjs', 'dev']);
  if (r.status !== 0) throw new Error('build-shells dev failed (exit ' + r.status + '): ' + (String(r.stderr) + String(r.stdout)).slice(-600));
}
const sortRed = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k].slice().sort()]));

let controlOk = true;
{
  const notes = [];
  try {
    const pins = [...new Set(selected.filter((b) => b.kind === 'pins').flatMap((b) => b.pins))];
    if (pins.length) { const c = runPins(pins); notes.push(pins.join(' + ') + ': ' + c.rows + ' rows, ' + Object.keys(c.red).length + ' red'); if (Object.keys(c.red).length || !c.rows) controlOk = false; }
    if (selected.some((b) => b.kind === 'csh')) { const c = runCsh(); notes.push('csh: pass=' + c.pass + ' fail=' + c.fail); if (c.fail) controlOk = false; }
  } catch (e) { controlOk = false; notes.push('ERROR ' + e.message); }
  console.log((controlOk ? 'CONTROL: ' : 'CONTROL FAILED: ') + notes.join(' · '));
}

let good = 0;
for (const b of selected) {
  const file = join(copy, b.file);
  const text = readFileSync(file, 'utf8');
  const shell = b.file === SRC;
  const builtText = shell ? readFileSync(join(copy, BUILT)) : null;
  let verdict, pass = false;
  try {
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file + ' (must be exactly once)');
    writeFileSync(file, text.split(b.find).join(b.replace));
    if (shell) buildDev();
    if (b.kind === 'csh') {
      const got = runCsh();
      pass = same(got.mine, b.red.slice().sort()) && got.others.length === 0;
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(b.red.slice().sort())) + ' — red ' + JSON.stringify(got.mine) + (got.others.length ? ' · OTHER RED ' + JSON.stringify(got.others.slice(0, 5)) : '');
    } else {
      const got = sortRed(runPins(b.pins).red), plan = sortRed(b.red);
      pass = same(got, plan);
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(plan)) + ' — red ' + JSON.stringify(got);
    }
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  finally {
    writeFileSync(file, text);
    if (shell) writeFileSync(join(copy, BUILT), builtText);
  }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
