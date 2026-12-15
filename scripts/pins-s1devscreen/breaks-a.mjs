/* The fence of the developer half of the Developer screen: the deliberate breaks of a-fence (#802). BY HAND, not a pin and not part of
 * the smoke:  node scripts/pins-s1devscreen/breaks-a.mjs [<break id> ...] [--dry]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` and `../Ixian-Core` linked
 * beside it); the tree itself is never written. A CONTROL runs first on the unedited copy (0 red). Then, per break: ONE replacement in ONE
 * file (`find` must stand exactly once), `build-shells dev` for the shell source, the run of `pins-s1devscreen/a-fence` (kind pins) or of
 * the C# harness (kind csh: the red tests of DevPageTests), and the file and the built page are put back. PASS = the red rows AND their
 * failing keys (or the red tests) are exactly `red`.
 * Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * `--dry` checks only that every `find` stands exactly once.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGE_F, DEV_F } from './kit.mjs';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DRY = process.argv.includes('--dry');
const SRC = 'src/shells/dev.html', BUILT = 'Spixi/Resources/Raw/html/dev.html';
const PINS = ['pins-s1devscreen/a-fence'];
const P = (id, file, why, find, replace, red) => ({ id, kind: 'pins', file, why, find, replace, red });
const C = (id, why, find, replace, red) => ({ id, kind: 'csh', file: DEV_F, why, find, replace, red });
const TAIL = '    }\n}\n#endif\n';
const GATE = 'if (Preferences.Default.Get("devMode", false) && S16PassRules.parseFlagTail(flagTail, out int value))';
const S17 = '("s17m", SpixiFlags.S17MomentsKey),\n            ("s17", SpixiFlags.S17BridgeKey)', S17X = '("s17m", SpixiFlags.S17BridgeKey),\n            ("s17", SpixiFlags.S17MomentsKey)';
const LOOK = 's => url.StartsWith("ixian:devflash:" + s.Name + ":", StringComparison.Ordinal)';

const BREAKS = [
  /* a: the fence */
  P('a1', DEV_F, 'a code line above the fence', '#if SPIXI_DEV_COEXIST\n', 'using System.IO;\n#if SPIXI_DEV_COEXIST\n', { a: ['first', 'noStoreLine', 'oneFence'] }),
  P('a2', DEV_F, 'code below the fence', TAIL, TAIL + 'namespace SPIXI { public partial class DevPage { } }\n', { a: ['last', 'noStoreLine', 'oneFence'] }),
  P('a3', DEV_F, 'an #else leg that a store build compiles', TAIL, '    }\n}\n#else\nnamespace SPIXI { public partial class DevPage { } }\n#endif\n', { a: ['noStoreLine', 'oneFence'] }),
  P('a4', DEV_F, 'a wider fence symbol', '#if SPIXI_DEV_COEXIST\n', '#if SPIXI_DEV_COEXIST || WINDOWS\n', { a: ['first', 'noStoreLine'] }),
  /* b: the store path */
  P('b1', PAGE_F, 'a switch verb back in the page', '                onNavigatingDev(current_url);\n',
    '                onNavigatingDev(current_url);\n                if (current_url.StartsWith("ixian:devflash:s17:0", StringComparison.Ordinal)) Preferences.Default.Set(SpixiFlags.S17BridgeKey, 0);\n', { b: ['noDevText'], c: ['navWhole'] }),
  P('b2', PAGE_F, 'Send log without the dev-mode test', 'if (!S15SecRules.devLogExportAllowed(Preferences.Default.Get("devMode", false)))', 'if (Config.spixiUserFolder == null)', { b: ['devModeFirst', 'sendLogIsBase'] }),
  P('b3', PAGE_F, 'a log copy before the dev-mode test', '                if (!S15SecRules.devLogExportAllowed(', '                File.Copy("a", "b", true);\n                if (!S15SecRules.devLogExportAllowed(', { b: ['devModeFirst', 'oneCopyEach', 'sendLogIsBase'] }),
  P('b4', PAGE_F, 'a locked log throws again', 'Logging.warn("DevPage: log read failed: " + ex.GetType().Name);', 'throw;', { b: ['logCopyCaught'], c: ['loadWhole'] }),
  P('b5', PAGE_F, 'the Send log verb matched as a prefix', 'current_url.Equals("ixian:sendlog", StringComparison.Ordinal)', 'current_url.StartsWith("ixian:sendlog", StringComparison.Ordinal)', { b: ['sendlogVerb'], c: ['navWhole'] }),
  P('b6', PAGE_F, 'a switch road through a new unfenced file', 'else if (current_url.Equals("ixian:back"', 'else if (StoreSwitches.handle(current_url))\n            {\n            }\n            else if (current_url.Equals("ixian:back"', { c: ['navWhole'] }),
  /* c: the two hooks */
  P('c1', PAGE_F, 'the verb hook is not called', '                onNavigatingDev(current_url);\n', '', { c: ['calledOnce', 'navWhole'] }),
  P('c2', PAGE_F, 'a body in the page (a store build then has the method)', 'partial void onLoadDev();', 'partial void onLoadDev() { }', { c: ['bodiesFenced', 'declared'] }),
  P('c3', PAGE_F, 'the developer pushes before setCaps "sendlog"', 'Utils.sendUiCommand(this, "setCaps", "sendlog");\n            onLoadDev();', 'onLoadDev();\n            Utils.sendUiCommand(this, "setCaps", "sendlog");', { c: ['loadWhole'] }),
  P('c4', PAGE_F, 'every URL may navigate, not only a local file', 'if (current_url.Trim().StartsWith("file:", StringComparison.OrdinalIgnoreCase))', 'if (current_url.Trim().Length > 0)', { c: ['navWhole'] }),
  P('c5', 'Spixi/Utils/SwitchRowRules.cs', 'another file sends a switch push', 'public static class SwitchRowRules\n{', 'public static class SwitchRowRules\n{\n    public const string Push = "window.setFlagsDevSafety";', { c: ['pushesFenced'] }),
  P('c6', PAGE_F, 'a push road through a new unfenced file', 'Utils.sendUiCommand(this, "setLog", logContents);', 'StoreSwitches.push(this);\n            Utils.sendUiCommand(this, "setLog", logContents);', { c: ['loadWhole'] }),
  P('c7', 'Spixi/Utils/SwitchRowRules.cs', 'another file holds a push name without "window."', 'public static class SwitchRowRules\n{', 'public static class SwitchRowRules\n{\n    public const string Push = "setFlagsDev";', { c: ['pushesFenced'] }),
  /* d: the table and the branches */
  P('d1', DEV_F, 'two keys swapped in the table', S17, S17X, { d: ['pairs', 'rule'] }),
  P('d2', DEV_F, 'a name is missing from the table', '("v1hints", SpixiFlags.V1HintsKey),\n            ', '', { d: ['pairs', 'rule'] }),
  P('d3', DEV_F, 'the lookup matches a name without its colon', LOOK, LOOK.replace(' + ":"', ''), { d: ['rule'] }),
  P('d4', DEV_F, 'the table branch stores without dev mode', GATE, 'if (S16PassRules.parseFlagTail(flagTail, out int value))', { d: ['rule'] }),
  P('d5', DEV_F, 'one more devflash branch before the switch rows', 'else if (SwitchRowRules.devSwitchVerb(', 'else if (current_url.StartsWith("ixian:devflash:m", StringComparison.Ordinal))\n            {\n            }\n            else if (SwitchRowRules.devSwitchVerb(', { d: ['order'] }),
  P('d6', DEV_F, 'the reset row is declared before the flags', '            pushFlagsDev();\n            Utils.sendUiCommand(this, "setCaps", "devmoments");', '            Utils.sendUiCommand(this, "setCaps", "devmoments");\n            pushFlagsDev();', { d: ['loadOrder'] }),
  P('d7', DEV_F, 'a ninth name with the key of another class', '("mediagate", SpixiFlags.MediaInputGateKey) }', '("mediagate", SpixiFlags.MediaInputGateKey),\n            ("netpause", AddAgainFlags.OnKey) }', { d: ['pairs'] }),
  P('d8', DEV_F, 'a ninth name with a computed key', '("mediagate", SpixiFlags.MediaInputGateKey) }', '("mediagate", SpixiFlags.MediaInputGateKey),\n            ("netpause", string.Concat("flag", "NetPause")) }', { d: ['pairs'] }),
  /* e: the built shell */
  P('e1', SRC, 'the flag card shows before C# sends a position', 'let flagsDev = null;', 'let flagsDev = [true, true];', { e1: ['noCard', 'noSwitch', 'onlyFour', 'verbs'] }),
  P('e2', SRC, 'the Send log button never comes', "if (!had && bridge.cap('sendlog')) buildDev();\n      else if", 'if', { e1: ['onlyFour', 'sendButton', 'verbs'], e2: ['sendStays'] }),
  P('e3', SRC, 'the log does not show', "setLog(text) { lastLog = text || '';", "setLog(text) { lastLog = '';", { e1: ['logShown', 'verbs'] }),   // with an empty log the Send log button does nothing
  P('e4', SRC, 'the container card never mounts', "let containerDev = null;", "const containerDev = null;", { e2: ['cards', 'containerRows'] }),
  P('e5', SRC, 'a flag row is gone', "if (flagsDevS20G !== null) rows.push(", 'if (false) rows.push(', { e2: ['flagRows'] }),
  P('e6', SRC, 'a flash row is gone', "      ['grounds', strings.devFlashGrounds || 'Paint the background at release'],\n", '', { e2: ['flashRows'] }),
  P('e7', SRC, 'the reset row never shows', "if (flagsDev.length > 3 && bridge.cap('devmoments')) {", 'if (false) {', { e2: ['reset'] }),
  P('e8', SRC, 'a container row is gone', "      ['shadow', strings.devContainerShadow || 'Shadow (13c)'],\n", '', { e2: ['containerRows'] }),
  /* the verbs, executed */
  C('k1', 'two keys swapped in the table', S17, S17X, ['each_table_name_stores_its_own_key_and_echoes']),
  C('k2', 'the lookup matches a name without its colon', LOOK, LOOK.replace(' + ":"', ''), ['an_unknown_name_falls_to_the_flash_verb_and_stores_nothing']),
  C('k3', 'the table branch stores without dev mode', GATE, 'if (S16PassRules.parseFlagTail(flagTail, out int value))', ['a_bad_tail_or_dev_mode_off_stores_nothing_and_still_echoes']),
  C('k4', 'the safety keys in another order', 'string[] keys = { SpixiFlags.SafeAppIdKey, SpixiFlags.SafeStorageKey,', 'string[] keys = { SpixiFlags.SafeStorageKey, SpixiFlags.SafeAppIdKey,', ['the_other_verbs_keep_their_rule']),
  C('k5', 'the reset runs without dev mode', 'if (Preferences.Default.Get("devMode", false)) SMoments.resetForDev();', 'SMoments.resetForDev();', ['the_reset_verb_is_exact_and_needs_dev_mode']),
  C('k7', 'the perfb1 names store without dev mode', 'if (Preferences.Default.Get("devMode", false) && perfIndex <', 'if (perfIndex <', ['the_other_verbs_keep_their_rule']),
  C('k6', 'the flags go out before the flash positions', 'pushFlashDev();\n            pushContainerDev();\n            pushFlagsDev();', 'pushContainerDev();\n            pushFlagsDev();\n            pushFlashDev();', ['the_load_pushes_keep_their_order']),
];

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
const top = mkdtempSync(join(tmpdir(), 's1devscreen-break-'));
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
    const id = (/^★ devfence (\w+) /.exec(m[2]) || [])[1] || m[2].slice(0, 60);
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
/* -> the red tests of DevPageTests, sorted; a red test of another class is named too */
function runCsh() {
  const r = run(['scripts/run-csh.mjs']);
  const out = String(r.stdout || '') + String(r.stderr || '');
  if (!/CSH pass=\d+ fail=\d+/.test(out)) throw new Error('the harness did not run: ' + out.slice(-600));
  return [...out.matchAll(/^ {2}✗ (\S+)/gmu)].map((x) => x[1].replace(/^DevPageTests\./, '').replace(/:$/, '')).sort();
}
const sortRed = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k].slice().sort()]));

let controlOk = true;
{
  const notes = [];
  try {
    const k = selected.some((b) => b.kind === 'csh') ? runCsh() : [];
    if (k.length) { controlOk = false; notes.push('csh red: ' + k.join(' ')); }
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
  const built = b.file === SRC ? readFileSync(join(copy, BUILT)) : null;
  let verdict, pass = false;
  try {
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file + ' (must be exactly once)');
    writeFileSync(file, text.split(b.find).join(b.replace));
    if (built) step(['scripts/build-shells.mjs', 'dev']);
    const got = b.kind === 'csh' ? runCsh() : sortRed(runPins(PINS).red), plan = b.kind === 'csh' ? b.red.slice().sort() : sortRed(b.red);
    pass = same(got, plan);
    verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH - planned ' + JSON.stringify(plan)) + ' - red ' + JSON.stringify(got);
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  finally {
    writeFileSync(file, text);
    if (built) writeFileSync(join(copy, BUILT), built);
  }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
