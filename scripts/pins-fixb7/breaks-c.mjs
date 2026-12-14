/* The OneSignal row out of v1 (fixb7 item 3) — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:
 *   node scripts/pins-fixb7/breaks-c.mjs [<break id> …]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` and
 * `../Ixian-Core` linked beside it). A CONTROL runs first on the unedited copy (0 red). Then, per break: ONE replacement in ONE
 * file (`find` must stand exactly once), the run, and the file is put back.
 *   kind 'pins' — `node scripts/run-pins.mjs --root <copy> <pins>`; a red row is read as its id (`★ fixb7 c<n>` of c-cs,
 *                 `★ fixb7 c-row r<n>` of c-row) and the key list after `failing: `. PASS = the red rows AND their failing keys
 *                 are exactly `red`.
 *   kind 'csh'  — `node scripts/run-csh.mjs` in the copy; PASS = the red tests (Class.method) are exactly `red`, nothing else.
 * Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. A break that turns several rows
 * or tests red says so in `red`, with the reason in `why`. The c-row breaks edit the BUILT bundle of the copy (the page source
 * is unchanged by this batch). */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const RU = 'Spixi/Utils/PushRowRules.cs', SF = 'Spixi/Utils/SpixiFlags.cs', SR = 'Spixi/Utils/SwitchRowRules.cs';
const NP = 'Spixi/Meta/SNotificationPrefs.cs', SP = 'Spixi/Pages/Settings/SettingsPage.xaml.cs';
const AND = 'Spixi/Platforms/Android/SPushService.cs', IOS = 'Spixi/Platforms/iOS/SPushService.cs';
const DEV = 'src/shells/dev.html', AUTO = 'scripts/pins-walkauto/a-auto.mjs', BUNDLE = 'Spixi/Resources/Raw/html/spixi.bundle.js';
const C = ['pins-fixb7/c-cs'], R = ['pins-fixb7/c-row'];
const COND = 'if (PushRowRules.capGiven(SPushService.pushProviderSupported(), PushRowFlags.On))';
const REF = 'if (!PushRowRules.verbTaken(PushRowFlags.On)) { Logging.info(PushRowRules.RefusedLine); return; }';
const START = 'if (SPIXI.PushRowRules.optInAtStart(SPIXI.PushRowFlags.On, SPIXI.Meta.SNotificationPrefs.pushProviderStored)) ';
const STORE = 'SNotificationPrefs.pushProviderEnabled = status.Equals("on", StringComparison.Ordinal);';
const T = (m) => 'PushRowTests.' + m;

const BREAKS = [
  /* ── csh: the rules (PushRowRules.cs) ── */
  { id: 'x1', kind: 'csh', file: RU, why: 'the switch defaults to ON (the row back in v1)', find: 'public const bool DefaultOn = false;', replace: 'public const bool DefaultOn = true;',
    red: [T('default_is_off'), T('developer_row'), T('effective_table'), T('flag_from_store'), T('flag_read_once_one_line'), 'SwitchRowTests.eight_rows_devpage_reader_absent', 'SwitchRowTests.positions_argument'] },
  { id: 'x2', kind: 'csh', file: RU, why: 'a stored 1 acts outside dev mode', find: '=> devMode && (stored == 0 || stored == 1) ? stored == 1 : DefaultOn;', replace: '=> (stored == 0 || stored == 1) ? stored == 1 : DefaultOn;',
    red: [T('effective_table'), T('flag_from_store')] },
  { id: 'x3', kind: 'csh', file: RU, why: 'the stored Off acts with the switch OFF (the preference is the stored value)', find: '=> !switchOn || stored;', replace: '=> stored;',
    red: [T('preference_table'), T('state_table_rows'), T('unsubscribe_unreachable_switch_off')] },
  { id: 'x4', kind: 'csh', file: RU, why: 'the cap is given with the switch OFF', find: '=> supported && switchOn;', replace: '=> supported;',
    red: [T('cap_table'), T('state_table_rows')] },
  { id: 'x5', kind: 'csh', file: RU, why: 'the verb is taken with the switch OFF', find: 'public static bool verbTaken(bool switchOn) => switchOn;', replace: 'public static bool verbTaken(bool switchOn) => true;',
    red: [T('state_table_rows'), T('verb_table')] },
  { id: 'x6', kind: 'csh', file: RU, why: 'the start opt-in runs with the switch ON too (over the Off path)', find: '=> !switchOn && !stored;', replace: '=> !stored;',
    red: [T('opt_in_at_start_table'), T('state_table_rows')] },
  { id: 'x7', kind: 'csh', file: RU, why: 'the refusal line carries other words', find: 'verb refused, the row is out of this build', replace: 'verb refused',
    red: [T('fixed_texts')] },
  { id: 'x8', kind: 'csh', file: RU, why: 'the [FLAGS] line loses its field name', find: '"[FLAGS] pushrow on="', replace: '"[FLAGS] pushrow="',
    red: [T('fixed_texts'), T('flag_read_once_one_line')] },
  /* ── csh: the switch block (SpixiFlags.cs) and the row ── */
  { id: 'x9', kind: 'csh', file: SF, why: 'an absent key reads ON in dev mode', find: 'Preferences.Default.Get(OnKey, -1)) ? 1 : 0; } catch (Exception) { return PushRowRules.DefaultOn', replace: 'Preferences.Default.Get(OnKey, 1)) ? 1 : 0; } catch (Exception) { return PushRowRules.DefaultOn',
    red: [T('flag_from_store')] },
  { id: 'x10', kind: 'csh', file: SF, why: 'a store that throws gives ON', find: 'catch (Exception) { return PushRowRules.DefaultOn ? 1 : 0; }', replace: 'catch (Exception) { return 1; }',
    red: [T('flag_from_store')] },
  { id: 'x11', kind: 'csh', file: SF, why: 'every read logs a [FLAGS] line (not read once)', find: 'if (System.Threading.Volatile.Read(ref state) < 0 && System.Threading.Interlocked.CompareExchange(ref state, fromStore(), -1) == -1) { try { Logging.info(flagsLine(state == 1));',
    replace: 'if (System.Threading.Interlocked.CompareExchange(ref state, fromStore(), -1) >= -1) { try { Logging.info(flagsLine(state == 1));', red: [T('flag_read_once_one_line')] },
  { id: 'x12', kind: 'csh', file: SF, why: 'the Developer row of an absent flagPushRow shows ON (rowAbsent forgets it)', find: ' : key == PushRowFlags.OnKey ? (PushRowRules.DefaultOn ? 1 : 0) : 1;', replace: ' : 1;',
    red: [T('developer_row'), 'SwitchRowTests.eight_rows_devpage_reader_absent', 'SwitchRowTests.positions_argument'] },
  /* train7 re-base (x13, s13, s14): the openfail row and init line of honesttick stand before pushrow; with pushrow cut the table has ten rows, so the eleven-row test of OpenFailRulesTests is red too */
  { id: 'x13', kind: 'csh', file: SR, why: 'the pushrow Developer row (the eleventh in train7) is gone', find: '("openfail", OpenFailFlags.OnKey),\n        ("pushrow", PushRowFlags.OnKey) };', replace: '("openfail", OpenFailFlags.OnKey) };',
    red: ['AddAgainRulesTests.switch_row_and_flag', T('developer_row'), 'SwitchRowTests.eight_rows_devpage_reader_absent', 'SwitchRowTests.every_name_maps_to_its_key', 'SwitchRowTests.positions_argument',
      'SwitchRowTests.store_only_in_dev_mode_with_a_good_tail', 'SwitchRowTests.table_order_and_keys', 'OpenFailRulesTests.the_tenth_developer_row'] },
  /* ── pins c-cs: the glue ── */
  { id: 's1', kind: 'pins', pins: C, file: SP, why: 'the cap is given without the switch (the base test)', find: COND + '\n            {\n                caps += ",pushProvider";', replace: 'if (SPushService.pushProviderSupported())\n            {\n                caps += ",pushProvider";',
    red: { c5: ['cap', 'twoSupported'], c9: ['users'] } },
  { id: 's2', kind: 'pins', pins: C, file: SP, why: 'the seed is sent without the switch (the base test)', find: COND + '\n            {\n                Utils.sendUiCommand(this, "setNotifPushProvider"', replace: 'if (SPushService.pushProviderSupported())\n            {\n                Utils.sendUiCommand(this, "setNotifPushProvider"',
    red: { c5: ['seed', 'twoSupported'], c9: ['users'] } },
  { id: 's3', kind: 'pins', pins: C, file: SP, why: 'the verb stores BEFORE the refusal', find: REF + '   // the row is out: nothing stored, applied or echoed\n                string status = current_url.Substring("ixian:notifPushProvider:".Length);\n                ' + STORE,
    replace: 'string status = current_url.Substring("ixian:notifPushProvider:".Length);\n                ' + STORE + '\n                ' + REF, red: { c6: ['beforeAll', 'refusalFirst'] } },
  { id: 's4', kind: 'pins', pins: C, file: SP, why: 'the verb is not refused at all', find: REF, replace: '', red: { c6: ['beforeAll', 'oneRefusal', 'refusalFirst'], c9: ['users'] } },
  { id: 's5', kind: 'pins', pins: C, file: SP, why: 'the refusal logs but does not return (the store runs)', find: 'Logging.info(PushRowRules.RefusedLine); return; }', replace: 'Logging.info(PushRowRules.RefusedLine); }',
    red: { c6: ['beforeAll', 'refusalFirst'] } },
  { id: 's6', kind: 'pins', pins: C, file: NP, why: 'the getter reads the stored value again (a stored Off acts in v1)', find: 'get { return PushRowRules.preference(PushRowFlags.On, pushProviderStored); }', replace: 'get { return pushProviderStored; }',
    red: { c4: ['getter'], c9: ['users'] } },
  { id: 's6b', kind: 'pins', pins: C, file: NP, why: 'the getter reads the key itself again (a second read of the key)', find: 'get { return PushRowRules.preference(PushRowFlags.On, pushProviderStored); }', replace: 'get { return PushRowRules.preference(PushRowFlags.On, getBool(KEY_PUSH_PROVIDER, true)); }',
    red: { c4: ['getter', 'oneRead', 'storedReaders'] } },
  { id: 's7', kind: 'pins', pins: C, file: AND, why: 'Android: no start rule (a stored Off stays opted out at the SDK)', find: START + 'applyPushProviderPreference();', replace: '',
    red: { c4: ['storedReaders'], c7: ['afterConsent', 'afterLatch', 'beforeAsk', 'once'], c9: ['users'] } },
  { id: 's8', kind: 'pins', pins: C, file: AND, why: 'Android: the start rule runs before the latch is set (its initialize() call would start again)', find: '            isInitializing = true;\n',
    replace: '            ' + START + 'applyPushProviderPreference();\n            isInitializing = true;\n', red: { c4: ['storedReaders'], c7: ['afterConsent', 'afterLatch', 'latchInOn', 'once'], c9: ['users'] } },
  { id: 's9', kind: 'pins', pins: C, file: IOS, why: 'iOS: no start rule (a stored Off stays opted out at the SDK)', find: START + 'MainThread.BeginInvokeOnMainThread(applyPushProviderPreference);', replace: '',
    red: { c4: ['storedReaders'], c8: ['inContinuation', 'once'], c9: ['users'] } },
  { id: 's10', kind: 'pins', pins: C, file: IOS, why: 'iOS: the start rule calls the apply on the pool thread', find: 'MainThread.BeginInvokeOnMainThread(applyPushProviderPreference);', replace: 'applyPushProviderPreference();',
    red: { c8: ['inContinuation', 'once'] } },
  { id: 's10b', kind: 'pins', pins: C, file: IOS, why: 'iOS: a second start rule before the SDK is initialised (the apply would only reach initialize() at the latch)', find: '            isInitializing = true;\n            OneSignal.Debug.LogLevel',
    replace: '            isInitializing = true;\n            ' + START + 'MainThread.BeginInvokeOnMainThread(applyPushProviderPreference);\n            OneSignal.Debug.LogLevel', red: { c4: ['storedReaders'], c8: ['once'], c9: ['users'] } },
  { id: 's11', kind: 'pins', pins: C, file: DEV, why: 'the dev shell\'s last row is not named pushrow (the label kept)', find: "\n    ['pushrow', ", replace: "\n    ['pushrowx', ", red: { c3: ['devLast', 'sameNames'] } },
  { id: 's12', kind: 'pins', pins: C, file: DEV, why: 'the dev label does not say "default OFF"', find: 'flagPushRow (default OFF; next start)', replace: 'flagPushRow (next start)', red: { c3: ['devLabel'] } },
  { id: 's13', kind: 'pins', pins: C, file: SR, why: 'SwitchRowRules has no pushrow row', find: '("openfail", OpenFailFlags.OnKey),\n        ("pushrow", PushRowFlags.OnKey) };', replace: '("openfail", OpenFailFlags.OnKey) };', red: { c3: ['rowsEnd', 'sameNames'] } },
  { id: 's14', kind: 'pins', pins: C, file: SF, why: 'init() does not read the switch (no [FLAGS] line at start)', find: '            OpenFailFlags.read();\n            PushRowFlags.read();\n', replace: '            OpenFailFlags.read();\n', red: { c2: ['initRead'] } },
  { id: 's15', kind: 'pins', pins: C, file: SF, why: 'rowAbsent forgets flagPushRow', find: ' : key == PushRowFlags.OnKey ? (PushRowRules.DefaultOn ? 1 : 0) : 1;', replace: ' : 1;', red: { c2: ['rowAbsent'] } },
  { id: 's16', kind: 'pins', pins: C, file: SF, why: 'a second writer of the [FLAGS] pushrow text', find: 'public static string flagsLine(bool on) => PushRowRules.flagsLine(on);', replace: 'public static string flagsLine(bool on) => "[FLAGS] pushrow on=" + (on ? 1 : 0);', red: { c2: ['line'] } },
  { id: 's17', kind: 'pins', pins: C, file: SF, why: 'an absent key reads ON in dev mode', find: 'Preferences.Default.Get(OnKey, -1)) ? 1 : 0;', replace: 'Preferences.Default.Get(OnKey, 1)) ? 1 : 0;', red: { c2: ['fromStore'] } },
  { id: 's18', kind: 'pins', pins: C, file: RU, why: 'the rules: the preference is the stored value', find: '=> !switchOn || stored;', replace: '=> stored;', red: { c1: ['preference'] } },
  { id: 's19', kind: 'pins', pins: C, file: RU, why: 'the rules file takes a MAUI using', find: 'namespace SPIXI;', replace: 'using Microsoft.Maui.Storage;\nnamespace SPIXI;', red: { c1: ['pure'] } },
  { id: 's20', kind: 'pins', pins: C, file: AUTO, why: 'NOT_AUTO without pushrow', find: "'openfail', 'pushrow']", replace: "'openfail']",   /* train7 re-base: openfail of honesttick stands before pushrow */ red: { c3: ['notAuto'] } },
  /* ── pins c-row: the built page ── */
  { id: 'r1', kind: 'pins', pins: R, file: BUNDLE, why: 'the page shows the OneSignal row without the cap', find: 'if (capabilities.pushProvider && onPushProvider) {', replace: 'if (onPushProvider) {',
    red: { 'c-row r1': ['androidNoRow', 'iosNoRow'], 'c-row r2': ['androidNoRow', 'iosNoRow'], 'c-row r3': ['noVerb'] } },
  { id: 'r2', kind: 'pins', pins: R, file: BUNDLE, why: 'the page never shows the OneSignal row (with the cap too)', find: 'if (capabilities.pushProvider && onPushProvider) {', replace: 'if (false && onPushProvider) {',
    red: { 'c-row r4': ['androidFalseCard', 'androidFalseLabel', 'androidFalseState', 'androidTrueCard', 'androidTrueLabel', 'androidTrueState', 'iosFalseCard', 'iosFalseLabel', 'iosFalseState', 'iosTrueCard', 'iosTrueLabel', 'iosTrueState'] } },
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks-c: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + BREAKS.map((b) => b.id).join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'fixb7c-break-'));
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
    const id = (/^★ fixb7 (c-row r\d+|c\d+)\b/.exec(m[2]) || [])[1] || m[2].slice(0, 60);
    let keys = ['<no key list>'];
    try { keys = JSON.parse((/failing: (\[[^\]]*\])/.exec(m[2]) || [])[1]); } catch (e) { /* keeps the marker */ }
    red[id] = keys.slice().sort();
  }
  return { red, rows };
}
/* → every red test (Class.method), sorted */
function runCsh() {
  const r = run(['scripts/run-csh.mjs']);
  const out = String(r.stdout || '') + String(r.stderr || '');
  const m = /CSH pass=(\d+) fail=(\d+)/.exec(out);
  if (!m) throw new Error('the harness did not run: ' + out.slice(-800));
  const red = [...out.matchAll(/^ {2}✗ ([^:]*)/gmu)].map((x) => x[1].trim()).sort();
  return { red, pass: Number(m[1]), fail: Number(m[2]) };
}
const sortRed = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k].slice().sort()]));

let controlOk = true;
{
  const notes = [];
  try {
    for (const pins of [C, R]) {
      if (!selected.some((b) => b.kind === 'pins' && same(b.pins, pins))) continue;
      const c = runPins(pins); notes.push(pins.join(' + ') + ': ' + c.rows + ' rows, ' + Object.keys(c.red).length + ' red');
      if (Object.keys(c.red).length || !c.rows) controlOk = false;
    }
    if (selected.some((b) => b.kind === 'csh')) { const c = runCsh(); notes.push('csh: pass=' + c.pass + ' fail=' + c.fail); if (c.fail) controlOk = false; }
  } catch (e) { controlOk = false; notes.push('ERROR ' + e.message); }
  console.log((controlOk ? 'CONTROL: ' : 'CONTROL FAILED: ') + notes.join(' · '));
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
    if (b.kind === 'csh') {
      const got = runCsh();
      pass = same(got.red, b.red.slice().sort());
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(b.red.slice().sort())) + ' — red ' + JSON.stringify(got.red);
    } else {
      const got = sortRed(runPins(b.pins).red), plan = sortRed(b.red);
      pass = same(got, plan);
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(plan)) + ' — red ' + JSON.stringify(got);
    }
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  finally { writeFileSync(file, text); }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
