/* The unobserved task exception handler and its Developer row — the deliberate-break runner (#802). BY HAND, not a pin and
 * not part of the smoke:
 *   node scripts/pins-idlefix/breaks-b.mjs [<break id> …]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` and
 * `../Ixian-Core` linked beside it). A CONTROL runs first on the unedited copy (0 red). Then, per break: ONE replacement in ONE
 * file (`find` must stand exactly once), the run, and the file is put back.
 *   kind 'pins' — `node scripts/run-pins.mjs --root <copy> <pins>`; a red row is read as its id (`★ idlefix-b <id> …`) and the
 *                 key list after `failing: `. PASS = the red rows AND their failing keys are exactly `red`. An edit of
 *                 src/shells/dev.html is followed by `node scripts/build-shells.mjs dev` in the copy (the pin reads the BUILT
 *                 shell); the source and the built file are both put back afterwards.
 *   kind 'csh'  — `node scripts/run-csh.mjs` in the copy; PASS = the red tests (Class.method, every class) are exactly `red`.
 * Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. A break that turns several
 * rows red says so in `red`, with the reason in `why`. A lost lock (a race) is not a break here: a race is not red on every
 * run; the threads test shows the lock's effect when it holds. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = 'src/shells/dev.html', BUILT = 'Spixi/Resources/Raw/html/dev.html', APP = 'Spixi/App.xaml.cs', RF = 'Spixi/Utils/UnobservedLogRules.cs';
const SF = 'Spixi/Utils/SpixiFlags.cs', RU = 'Spixi/Utils/SwitchRowRules.cs';
const D = ['pins-idlefix/b-dev'], C = ['pins-idlefix/b-cs'];
const CALL = 'UnobservedLogRules.Shared.handle(UnobservedFlags.RateLimit, Environment.TickCount64, () => unobservedTaskExceptionEventArgs.Exception.ToString(), s => Logging.error(s), Logging.flush);';
const U = (xs) => xs.map((x) => 'UnobservedLogTests.' + x);
const S = (xs) => xs.map((x) => 'SwitchRowTests.' + x);
const LABEL_ROW = "    ['unobservedlimit', 'Unobserved task exceptions: no log flush per exception; one full entry, then one count line per 10 s window — flagUnobservedRateLimit (next start)'],\n";

const BREAKS = [
  /* ── the C# text (pin b-cs) ── */
  { id: 'p1', kind: 'pins', pins: C, file: APP, why: 'the handler flushes again after the call',
    find: CALL + '\n', replace: CALL + '\n            Logging.flush();\n',
    red: { c1: ['exact', 'noFlushCall'] } },
  { id: 'p2', kind: 'pins', pins: C, file: APP, why: 'the crash handler loses its flush',
    find: 'Logging.error(e.ToString());\n            Logging.flush();', replace: 'Logging.error(e.ToString());',
    red: { c2: ['flush', 'order'] } },
  { id: 'p3', kind: 'pins', pins: C, file: APP, why: 'App.xaml.cs grows past 1,878 lines',
    find: '    public static void EnsureNodeRunning()', replace: '\n\n    public static void EnsureNodeRunning()',
    red: { c3: ['size'] } },
  { id: 'p4', kind: 'pins', pins: C, file: APP, why: 'the handler ignores the switch (always ON)',
    find: 'handle(UnobservedFlags.RateLimit, Environment.TickCount64,', replace: 'handle(true, Environment.TickCount64,',
    red: { c1: ['exact'] } },
  { id: 'p5', kind: 'pins', pins: C, file: APP, why: 'the handler reads the wall clock',
    find: 'handle(UnobservedFlags.RateLimit, Environment.TickCount64,', replace: 'handle(UnobservedFlags.RateLimit, DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),',
    red: { c1: ['exact'] } },
  { id: 'p6', kind: 'pins', pins: C, file: APP, why: 'the handler is subscribed twice',
    find: 'TaskScheduler.UnobservedTaskException += TaskSchedulerOnUnobservedTaskException;',
    replace: 'TaskScheduler.UnobservedTaskException += TaskSchedulerOnUnobservedTaskException;\n            TaskScheduler.UnobservedTaskException += TaskSchedulerOnUnobservedTaskException;',
    red: { c1: ['subscribedAfterInit'] } },
  { id: 'p7', kind: 'pins', pins: C, file: APP, why: 'App writes the key by name',
    find: '            SpixiFlags.init();\n', replace: '            Preferences.Default.Set(UnobservedFlags.RateLimitKey, 1);\n            SpixiFlags.init();\n',
    red: { c6: ['namedTwoFiles', 'noWriter'] } },
  { id: 'p8', kind: 'pins', pins: C, file: RF, why: 'the rule starts a timer',
    find: '        if (ended > 0) error(countLine(ended));', replace: '        if (ended > 0) error(countLine(ended));\n        new System.Threading.Timer(_ => { }, null, 0, 0);',
    red: { c4: ['noTimerNoThread'] } },
  { id: 'p9', kind: 'pins', pins: C, file: RF, why: 'the rule logs through Core itself',
    find: 'if (!on) { error(text()); flush(); return; }', replace: 'if (!on) { IXICore.Meta.Logging.error(text()); flush(); return; }',
    red: { c4: ['pure'] } },
  { id: 'p10', kind: 'pins', pins: C, file: SF, why: 'the read is behind #if ANDROID',
    find: '            UnobservedFlags.read();\n', replace: '#if ANDROID\n            UnobservedFlags.read();\n#endif\n',
    red: { c5: ['outsideIf'] } },
  { id: 'p11', kind: 'pins', pins: C, file: SF, why: 'init reads the switch twice',
    find: '            UnobservedFlags.read();\n', replace: '            UnobservedFlags.read();\n            UnobservedFlags.read();\n',
    red: { c5: ['once'] } },
  /* ── the dev shell (pin b-dev; the source edited, the shell rebuilt) ── */
  { id: 's1', kind: 'pins', pins: D, file: SRC, why: 'the row is not in SWITCH_ROWS (six rows: a seven-value push shows none, so e4 never sees its good push either)',
    find: LABEL_ROW, replace: '',
    red: { e1: ['aria', 'label', 'last', 'row', 'switch'], e2: ['seventhOff', 'seventhOn'], e3: ['sendsItsVerb'], e4: ['noRow'] } },
  { id: 's2', kind: 'pins', pins: D, file: SRC, why: 'the second argument takes a fixed six values (a hard-coded count)',
    find: 'parts.length === SWITCH_ROWS.length &&', replace: 'parts.length === 6 &&',
    red: { e1: ['aria', 'label', 'last', 'row', 'switch'], e2: ['seventhOff', 'seventhOn'], e3: ['sendsItsVerb'], e4: ['noRow'] } },
  { id: 's5', kind: 'pins', pins: D, file: SRC, why: 'more values than rows pass',
    find: 'parts.length === SWITCH_ROWS.length &&', replace: 'parts.length >= SWITCH_ROWS.length &&',
    red: { e4: ['noRow'] } },
  { id: 's6', kind: 'pins', pins: D, file: SRC, why: 'a value other than 0 | 1 passes',
    find: "parts.every((x) => x === '0' || x === '1')", replace: "parts.every((x) => x !== '')",
    red: { e4: ['noRow'] } },
  { id: 's7', kind: 'pins', pins: D, file: SRC, why: 'a bad or missing second argument keeps the rows of an earlier push',
    find: "flagsDevRows = parts.length === SWITCH_ROWS.length && parts.every((x) => x === '0' || x === '1') ? parts.map((x) => x === '1') : null;",
    replace: "if (parts.length === SWITCH_ROWS.length && parts.every((x) => x === '0' || x === '1')) flagsDevRows = parts.map((x) => x === '1');",
    red: { e4: ['noRow'] } },
  { id: 's3', kind: 'pins', pins: D, file: SRC, why: 'the label does not name its key',
    find: 'one count line per 10 s window — flagUnobservedRateLimit (next start)', replace: 'one count line per 10 s window (next start)',
    red: { e1: ['aria', 'label'] } },
  { id: 's4', kind: 'pins', pins: D, file: SRC, why: 'the seventh row reads the sixth digit (e3 starts from a 7th value 0, so its first tap sends 0)',
    find: 'rows.push([name, label, flagsDevRows[i]])', replace: 'rows.push([name, label, flagsDevRows[Math.min(i, 5)]])',
    red: { e2: ['seventhOff', 'seventhOn'], e3: ['sendsItsVerb'] } },
  /* ── the rule and the switch, executed (csh) ── */
  { id: 'u1', kind: 'csh', file: RF, why: 'OFF flushes before it logs',
    find: 'if (!on) { error(text()); flush(); return; }', replace: 'if (!on) { flush(); error(text()); return; }',
    red: U(['off_error_then_flush_every_call']) },
  { id: 'u2', kind: 'csh', file: RF, why: 'ON flushes after the full entry (the OFF test ends with one ON call)',
    find: '\n        error(text());\n', replace: '\n        error(text()); flush();\n',
    red: U(['off_error_then_flush_every_call', 'on_a_clock_below_the_start_opens_a_new_window', 'on_a_window_of_one_call_writes_no_count', 'on_after_the_window_the_count_then_the_entry',
      'on_inside_one_window_one_full_entry', 'on_one_call_one_full_entry', 'threads_one_window_one_entry_then_one_count']) },
  { id: 'u3', kind: 'csh', file: RF, why: 'the window holds its end (start + 10 000 is still counted)',
    find: 'nowMs - start < WindowMs', replace: 'nowMs - start <= WindowMs',
    red: U(['on_after_the_window_the_count_then_the_entry', 'the_count_line', 'threads_one_window_one_entry_then_one_count']) },
  { id: 'u4', kind: 'csh', file: RF, why: 'a clock below the start is counted in the old window',
    find: 'open && nowMs >= start && nowMs - start', replace: 'open && nowMs - start',
    red: U(['on_a_clock_below_the_start_opens_a_new_window']) },
  { id: 'u5', kind: 'csh', file: RF, why: 'a counted call builds the text',
    find: '{ count++; return; }', replace: '{ count++; text(); return; }',
    red: U(['on_after_the_window_the_count_then_the_entry', 'on_inside_one_window_one_full_entry', 'threads_one_window_one_entry_then_one_count']) },
  { id: 'u6', kind: 'csh', file: RF, why: 'the count line carries the exception text',
    find: 'error(countLine(ended));', replace: 'error(countLine(ended) + " " + text());',
    red: U(['on_a_clock_below_the_start_opens_a_new_window', 'on_after_the_window_the_count_then_the_entry', 'the_count_line', 'threads_one_window_one_entry_then_one_count']) },
  { id: 'u7', kind: 'csh', file: RF, why: 'the count is not reset at a new window',
    find: 'start = nowMs; count = 0;', replace: 'start = nowMs;',
    red: U(['on_after_the_window_the_count_then_the_entry']) },
  { id: 'u8', kind: 'csh', file: RF, why: 'a count line is written for a window of one call (n = 0)',
    find: 'if (ended > 0) error', replace: 'if (ended >= 0) error',
    red: U(['on_a_clock_below_the_start_opens_a_new_window', 'on_a_window_of_one_call_writes_no_count', 'on_after_the_window_the_count_then_the_entry',
      'on_inside_one_window_one_full_entry', 'on_one_call_one_full_entry', 'off_error_then_flush_every_call', 'the_count_line', 'threads_one_window_one_entry_then_one_count']) },
  { id: 'f1', kind: 'csh', file: SF, why: 'a stored 0 acts without dev mode',
    find: 'RateLimit = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(RateLimitKey, 1));',
    replace: 'RateLimit = Preferences.Default.Get(RateLimitKey, 1) != 0;',
    red: U(['flags_stored_zero_acts_only_in_dev_mode']) },
  { id: 'f2', kind: 'csh', file: SF, why: 'a store that throws turns the switch OFF',
    find: 'catch (Exception) { RateLimit = true; }', replace: 'catch (Exception) { RateLimit = false; }',
    red: U(['flags_a_throwing_store_is_on']) },
  { id: 'f3', kind: 'csh', file: SF, why: 'an absent key reads 0',
    find: 'Preferences.Default.Get(RateLimitKey, 1)', replace: 'Preferences.Default.Get(RateLimitKey, 0)',
    red: U(['flags_key_and_default']) },
  { id: 'f4', kind: 'csh', file: SF, why: 'the [FLAGS] line has other words',
    find: '"[FLAGS] idlefix unobservedlimit="', replace: '"[FLAGS] idlefix unobserved="',
    red: U(['flags_a_throwing_store_is_on', 'flags_line']) },
  { id: 'k1', kind: 'csh', file: RU, why: 'the seventh pair is not in the table',
    find: '("invskipblock", MemoryFlags.InvSkipBlockKey),\n        ("unobservedlimit", UnobservedFlags.RateLimitKey),\n', replace: '("invskipblock", MemoryFlags.InvSkipBlockKey),\n',
    /* merge train 5: the merged table has netpause after it, so the pair goes with its own line; the train's eight-row test is red too */
    red: S(['eight_rows_devpage_reader_absent', 'every_name_maps_to_its_key', 'positions_argument', 'store_only_in_dev_mode_with_a_good_tail', 'table_order_and_keys', 'unobservedlimit_row']).concat(['AddAgainRulesTests.switch_row_and_flag']) },   // renewkeys re-base: the ninth-row test reads the table too
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('idlefix breaks-b: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + BREAKS.map((b) => b.id).join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'idlefix-b-break-'));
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
    const id = (/^★ idlefix-b (\w+) /.exec(m[2]) || [])[1] || m[2].slice(0, 60);
    let keys = ['<no key list>'];
    try { keys = JSON.parse((/failing: (\[[^\]]*\])/.exec(m[2]) || [])[1]); } catch (e) { /* keeps the marker */ }
    red[id] = keys.slice().sort();
  }
  return { red, rows };
}
/* → every red test of the harness as Class.method, sorted */
function runCsh() {
  const r = run(['scripts/run-csh.mjs']);
  const out = String(r.stdout || '') + String(r.stderr || '');
  const m = /CSH pass=(\d+) fail=(\d+)/.exec(out);
  if (!m) throw new Error('the harness did not run: ' + out.slice(-800));
  const red = [...out.matchAll(/^ {2}✗ ([\w.]+)/gmu)].map((x) => x[1]).sort();
  return { red, pass: Number(m[1]), fail: Number(m[2]) };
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
      pass = same(got.red, b.red.slice().sort());
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(b.red.slice().sort())) + ' — red ' + JSON.stringify(got.red);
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
