#!/usr/bin/env node
/* ==== tourfix · B (BY HAND) — runs the REAL scripts/device/adb-walk.ps1 on PowerShell 7 against the memtour fake adb (taught the tour pull
 * command, scripts/pins-memtour/fixtures/b/fake-adb.mjs) and the REAL parser, and prints ok / FAIL per case.
 *
 *   node scripts/pins-tourfix/b-tour-run.mjs [--pwsh pwsh] [--walk <adb-walk.ps1>] [--map <a52s.json>] [--parser <adb-walk-parse.ps1>] [--only t0,t1,t7]
 *
 * NEEDS pwsh (PowerShell 7, tested with 7.4.6 on Linux). NOT in the smoke (CI has no PowerShell step): the in-smoke pin is a-pull.mjs (source
 * text). Exit 0 = every case ok, 1 = a FAIL, 2 = no pwsh. Never run on Windows PowerShell 5.1, never on a phone. Every run happens in a temp
 * folder (mkdtemp); the repo is never written. The fake adb and its scenarios are SYNTHETIC (no line of a real phone).
 * TEST-TIME ARRANGEMENTS (as scripts/pins-memtour/b-walk-run.mjs): the copy of the walk gets ONE patch (Test-Screen reads the fake's PNG marker);
 * the map of the temp tree has the sleep times 0 (the memtour list; memTourPullSec, memTourPartOpens and memTourPartViewer stay as the map has
 * them unless a case sets them); the REAL parser is next to the walk (summary.md is read).
 * LIMITS: the fake answers the tour command from its own model of the phone (contract I1: the stages on its state, the exit codes the scenario
 * sets); it proves the WALK's handling of each answer, not the phone's toybox (card T-2 of the walk sheet measures that); t0 runs the real
 * Test-ShellAllowed / Get-TourPullCmd taken out of the script by AST.
 *   t0 allowPS    - the real Test-ShellAllowed (by AST, timing.memTourPullSec 45) accepts Get-TourPullCmd 4301 (its head: the umask and the two
 *                   traps, the second on HUP PIPE; each stage wrapped; both greps with -a) and refuses near misses (another pid in the body, a
 *                   tail, N 46, the RE cut, a prefilter literal changed, `p=4301; rm -rf /`, 10 digits, the umask dropped, the HUP / PIPE trap
 *                   dropped or without PIPE, the filter stage not wrapped, -a dropped from either grep);
 *                   Get-TourPullCmd is '' with no memTourPullSec, with 4 and with 301; the two rm commands of the raw / cand file are accepted
 *   t1 validTour  — scenario-valid with the map 8 / 4: exit 0, Tour: VALID; s1 parts p1 p2 p3 + its own pull, s2 the open pull + p1 p2 + its own
 *                   pull (run.json parts and pulls in order, partOpens 8, partViewer 4); each part pull is followed by `rm -f` of the log and
 *                   `logcat -c` in the trace, the open pull is not; 12 tour pull commands, no unknown command, no phone file left; the 12
 *                   console lines of § 3; summary.md has the table "Log pulls (the tour)" with 12 rows (p1 .. p3 of s1, p1 p2 of s2)
 *   t2 a137       — s1 part 2 answers a = 137: the tour ends in s1 (s2 .. s5 skipped, no s1 door); the s1 note names `s1 part 2` and
 *                   `logcat did not end in 45 s`; the three rm -f (log, raw, cand) right after that command, no pull after it; s1 parts = p1;
 *                   stay_on_while_plugged_in restored in the finally; Tour: NOT VALID
 *   t3 a127       — s0 final pull answers a = 127: `s0 final pull` + `the phone has no timeout command`, the three rm, the tour ends in s0
 *   t4 garbage    — the s2 open pull answers a line that is not the answer: `s2 open pull` + `answer not readable`, the three rm
 *   t5 b1c0       — s2 part 2 answers b = 1, c = 0: `s2 part 2` + `filter matched with no candidate`, the three rm
 *   t6 c124       — the s2 final pull answers c = 124: `s2 final pull` + `the filter did not end in 45 s`, the three rm
 *   t7 localLimit — memTourPullSec 5: s1 part 1 gives no answer (the fake sleeps 40 s): `no answer in 35 s` (3 x 5 + 20), the three rm, and
 *                   the raw / cand files the fake left on its phone are gone
 *   t8 pullFail   - s1 part 1 answers well, then the adb pull of the phone log fails: `s1 part 1: log pull failed: the tour ends`, the rm of
 *                   the log right after the pull, no local part file
 *   t9 kGtR       - the s0 final pull reports b = 0 and 99999 candidates (more than its lines on the phone): `answer not consistent` before any
 *                   pull, the three rm
 *   t10 emptyLog  - the s0 final pull answers c = 0 but the pulled log is empty: `answer not consistent` after the pull, the local file
 *                   removed, the three rm
 *   t11 earlierNote - the 2nd s1 chat open fails its check (a note in s1 first), then s1 part 2 answers a = 137: the FAILED line with the
 *                   reason and the numbers reaches the console and walk.log
 *   t12 refusedLine - (round 2, the PC-side line check) the s0 final pull answers well, but the first pulled line has " X" at its end (a line
 *                   $script:LogRe refuses): `answer not consistent` after the pull, the local file removed, the three rm, the tour ends
 *   t13 binary    - (round 2) the s0 final pull: a NUL line is the first candidate and the fake's greps run toybox's binary check (the answer
 *                   of a grep without -a): the pulled log holds only `Binary file /data/local/tmp/adbwalk-cand.txt matches` lines, c = 0 and
 *                   the count fits: `answer not consistent` after the pull, the local file removed, the tour ends
 *   t14 noDashA   - (round 2) the s0 final pull on a toybox without -a: b = c = 2 -> `prefilter exit 2`, the three rm, the tour ends
 *   t15 nulLines  - (round 2) the s0 final pull with a NUL line first in raw and a NUL line as the first candidate: with -a the fake models
 *                   no binary check, the tour is VALID and the pulled s0 file is byte-identical to the s0 file of scenario-valid
 *   t16 unreadable - (round 3) the s0 final pull answers c = 1 (no line: the counts alone are consistent with an empty file), but the pulled
 *                   local file cannot be read on the PC (the fake leaves an empty directory at the target, so ReadAllBytes throws): only the
 *                   catch's refused line ends it, `answer not consistent` after the pull, the local target removed, the three rm, the tour
 *                   ends. LIMIT: a directory models a read that throws; a sharing violation on Windows is not run here
 *   Every fail case: exactly ONE console line `  mem-tour <state> <part>: FAILED (<reason>)` (+ `; exits <a> <b> <c>, <r> lines on the phone,
 *                   <k> candidates, logcat 12 ms, prefilter 3 ms, filter 40 ms` when the answer was parsed), the same line in walk.log; the
 *                   recovery BACK (`recover: back once` in walk.log) only after a failed s2 open pull or s2 part (t4, t5), never after the others
 * Deliberate breaks (#802): the builder's report (--walk <mutated copy> --only <case>). */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync, existsSync, readdirSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const tree = resolve(here, '..', '..');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const PWSH = opt('--pwsh', 'pwsh');
const WALK = resolve(opt('--walk', join(tree, 'scripts/device/adb-walk.ps1')));
const MAP = resolve(opt('--map', join(tree, 'scripts/device/a52s.json')));
const PARSER = resolve(opt('--parser', join(tree, 'scripts/device/adb-walk-parse.ps1')));
const ONLY = opt('--only', '').split(',').filter(Boolean);
const want = (k) => ONLY.length === 0 || ONLY.includes(k);
const FIX = join(tree, 'scripts', 'pins-memtour', 'fixtures', 'b');

const probe = spawnSync(PWSH, ['-NoProfile', '-NonInteractive', '-Command', '$PSVersionTable.PSVersion.ToString()'], { encoding: 'utf8' });
if (probe.error || probe.status !== 0) { console.log('b-tour-run: this tool NEEDS pwsh; "' + PWSH + '" did not run. Pass --pwsh <path>.'); process.exit(2); }
console.log('pwsh ' + probe.stdout.trim() + ' · walk ' + WALK + ' · map ' + MAP + ' · parser ' + PARSER);
const work = mkdtempSync(join(tmpdir(), 'tourfix-b-'));
process.on('exit', () => { try { rmSync(work, { recursive: true, force: true }); } catch { /* by hand tool */ } });

const results = [];
const ok = (name, cond, detail) => { results.push([name, !!cond]); console.log((cond ? '  ok   ' : '  FAIL ') + name + (cond ? '' : ' — ' + detail)); };
const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
const pw = (args, env = {}, cwd = work) => { const r = spawnSync(PWSH, ['-NoProfile', '-NonInteractive', ...args], { encoding: 'utf8', cwd, env: { ...process.env, ...env }, timeout: 900000, maxBuffer: 64 * 1024 * 1024 }); return { code: r.status, out: (r.stdout || '') + (r.stderr || '') }; };
const RM = { log: 'rm -f /data/local/tmp/adbwalk-log.txt', raw: 'rm -f /data/local/tmp/adbwalk-raw.txt', cand: 'rm -f /data/local/tmp/adbwalk-cand.txt' };

/* ───────────── t0 the real allowlist and Get-TourPullCmd (by AST) */
const HARNESS = String.raw`param([string]$Script, [string]$CasesFile, [string]$OutFile, [string]$PullDir)
$ErrorActionPreference = 'Stop'
$text = [System.IO.File]::ReadAllText($Script)
$i0 = $text.IndexOf('$script:PinnedPackage = ')
$i1 = [regex]::Match($text, '(?m)^function ').Index
Invoke-Expression $text.Substring($i0, $i1 - $i0)
$tokens = $null; $errs = $null
$ast = [System.Management.Automation.Language.Parser]::ParseInput($text, [ref]$tokens, [ref]$errs)
$want = @('Get-LogPullCmd', 'Get-TourPullCmd', 'Test-IsInt', 'Initialize-Allowlist', 'Test-Ordinal', 'Test-ShellAllowed')
foreach ($f in $ast.FindAll({ param($n) $n -is [System.Management.Automation.Language.FunctionDefinitionAst] }, $false)) { if ($want -contains $f.Name) { Invoke-Expression $f.Extent.Text } }
$script:Pkg = $script:PinnedPackage
$script:RunDir = $PullDir
Initialize-Allowlist
$out = [ordered]@{ none = (Get-TourPullCmd '4301') }
$script:Tm['memTourPullSec'] = 4; $out['n4'] = (Get-TourPullCmd '4301')
$script:Tm['memTourPullSec'] = 301; $out['n301'] = (Get-TourPullCmd '4301')
$script:Tm['memTourPullSec'] = 45; $out['cmd'] = (Get-TourPullCmd '4301'); $out['badPid'] = (Get-TourPullCmd '43a1')
$cases = Get-Content -Raw -LiteralPath $CasesFile | ConvertFrom-Json
$res = @()
foreach ($c in @($cases)) { $res += [bool](Test-ShellAllowed ([string]$c)) }
$out['allowed'] = $res
[System.IO.File]::WriteAllText($OutFile, (ConvertTo-Json -InputObject $out -Depth 6))
`;
if (want('t0')) {
  const hp = join(work, 'harness.ps1'); writeFileSync(hp, HARNESS);
  const rd = join(work, 'rundir-t0'); mkdirSync(rd);
  // the command first, from the script itself, then the near misses built from it
  const first = join(work, 'cases-0.json'); writeFileSync(first, JSON.stringify(['logcat -c']));
  const o0f = join(work, 'out-0.json');
  pw(['-File', hp, '-Script', WALK, '-CasesFile', first, '-OutFile', o0f, '-PullDir', rd]);
  let o0 = null; try { o0 = JSON.parse(readFileSync(o0f, 'utf8')); } catch { o0 = null; }
  const C = o0 ? o0.cmd : '';
  const NEAR = [C.replace('--pid=$p ', '--pid=4302 '), C + '; rm -rf /', C.replace('timeout -s 9 45 ', 'timeout -s 9 46 '), C.replace(" /data/local/tmp/adbwalk-cand.txt > /data/local/tmp/adbwalk-log.txt", "x /data/local/tmp/adbwalk-cand.txt > /data/local/tmp/adbwalk-log.txt"),
    C.replace("-e '[P1]'", "-e '[P2]'"), 'p=4301; rm -rf /', C.replace('p=4301; ', 'p=1234567890; '), C + ' ', ' ' + C,
    C.replace('umask 077; ', ''), C.replace("trap 'exit 129' HUP PIPE; ", ''), C.replace(`timeout -s 9 45 sh -c 'sleep 0.05; exec "$0" "$@"' grep -a -E `, 'timeout -s 9 45 grep -a -E '),
    C.replace("trap 'exit 129' HUP PIPE; ", "trap 'exit 129' HUP; "), C.replace(' grep -a -F ', ' grep -F '), C.replace(' grep -a -E ', ' grep -E ')];
  const okCases = [C, C.replace('p=4301; ', 'p=1; '), RM.raw, RM.cand, RM.log];
  const cf = join(work, 'cases-1.json'); writeFileSync(cf, JSON.stringify([...okCases, ...NEAR]));
  const of = join(work, 'out-1.json');
  const r = pw(['-File', hp, '-Script', WALK, '-CasesFile', cf, '-OutFile', of, '-PullDir', rd]);
  let o = null; try { o = JSON.parse(readFileSync(of, 'utf8')); } catch { o = null; }
  const al = o ? [].concat(o.allowed) : [];
  const t = {
    harness: !!o0 && !!o && C.startsWith("p=4301; umask 077; trap 'rm -f /data/local/tmp/adbwalk-raw.txt /data/local/tmp/adbwalk-cand.txt' EXIT; trap 'exit 129' HUP PIPE; t0=$(date +%s%N); timeout -s 9 45 sh -c 'sleep 0.05; exec \"$0\" \"$@\"' logcat -d --pid=$p ") && C.split(' grep -a ').length === 3 && C.endsWith('; echo tourpull $a $b $c $r $k $t0 $t1 $t2 $t3'),
    emptyGuards: !!o && o.none === '' && o.n4 === '' && o.n301 === '' && o.badPid === '',
    accepts: al.slice(0, okCases.length).every((x) => x === true),
    refuses: al.length === okCases.length + NEAR.length && al.slice(okCases.length).every((x) => x === false),
  };
  ok('t0 allowPS (the real Test-ShellAllowed accepts the tour command and the two rm, refuses ' + NEAR.length + ' near misses; Get-TourPullCmd is \'\' without / out of range N)', F(t).length === 0, JSON.stringify(F(t)) + ' ' + JSON.stringify(al) + ' ' + (o ? '' : r.out.slice(0, 800)));
}

/* ───────────── the fake tree (as pins-memtour/b-walk-run.mjs) */
const TEST_SCREEN = String.raw`function Test-Screen([string]$Png, [string]$Name) {
    # b-tour-run TEST PATCH (the only patch of the walk copy): the IHDR size check as the real function, then the fake's marker instead of the probes.
    $size = Get-PngSize $Png
    if ($null -eq $size) { return @{ Ok = $false; Note = 'screenshot is not a PNG' } }
    if ($size.W -ne $script:W -or $size.H -ne $script:H) { return @{ Ok = $false; Note = ('screenshot is ' + $size.W + 'x' + $size.H) } }
    $t = [System.Text.Encoding]::ASCII.GetString([System.IO.File]::ReadAllBytes($Png))
    if ($t.Contains('FAKESCREEN:' + $Name + ';')) { return @{ Ok = $true; Note = ''; Set = '' } }
    return @{ Ok = $false; Note = 'probes 0 of 4 match (minMatch 4)'; Sets = 0 }
}
`;
function patchWalk(text) {
  const i = text.indexOf('function Test-Screen([string]$Png, [string]$Name) {');
  const j = text.indexOf('\nfunction ', i + 10);
  if (i < 0 || j < 0) throw new Error('Test-Screen not found in the walk copy');
  return text.slice(0, i) + TEST_SCREEN + text.slice(j + 1);
}
const ZERO = ['coldStartIdleSec', 'coldStartSettleSec', 'chatSettleMs', 'backSettleMs', 'scrollSettleMs', 'memQuietSec', 'historySwipeMs', 'memTourSettleSec', 'memTourReadGapSec', 'memTourTrimSec', 'memTourBackgroundSec'];
function fakeRun(scenario, timing = {}) {
  const root = mkdtempSync(join(work, 'tree-'));
  mkdirSync(join(root, 'scripts', 'device'), { recursive: true });
  writeFileSync(join(root, 'scripts', 'device', 'adb-walk.ps1'), patchWalk(readFileSync(WALK, 'utf8')));
  writeFileSync(join(root, 'scripts', 'device', 'adb-walk-parse.ps1'), readFileSync(PARSER, 'utf8'));
  const map = JSON.parse(readFileSync(MAP, 'utf8'));
  for (const k of ZERO) if (k in map.timing) map.timing[k] = 0;
  Object.assign(map.timing, timing);
  writeFileSync(join(root, 'scripts', 'device', 'a52s.json'), JSON.stringify(map, null, 2));
  const fk = join(root, 'fake-adb');
  writeFileSync(fk, '#!/bin/sh\nexec "' + process.execPath + '" "' + join(FIX, 'fake-adb.mjs') + '" "$@"\n'); chmodSync(fk, 0o755);
  const trace = join(root, 'trace.jsonl'); writeFileSync(trace, '');
  const phoneDir = join(root, 'phone'); mkdirSync(phoneDir);
  const env = { ADBWALK_ADB: fk, FAKEADB_SCENARIO: join(FIX, scenario), FAKEADB_STATE: join(root, 'state.json'), FAKEADB_TRACE: trace, FAKEADB_PHONE: join(phoneDir, 'p') };
  const r = pw(['-File', join(root, 'scripts', 'device', 'adb-walk.ps1'), '-Steps', 'mem-tour'], env, root);
  const tr = readFileSync(trace, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const outRoot = join(root, 'Claude outputs', 'adbwalk');
  const runs = existsSync(outRoot) ? readdirSync(outRoot).filter((n) => n.startsWith('hook-')) : [];
  const dir = runs.length === 1 ? join(outRoot, runs[0]) : null;
  const run = dir && existsSync(join(dir, 'run.json')) ? JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8')) : null;
  const sum = dir && existsSync(join(dir, 'summary.md')) ? readFileSync(join(dir, 'summary.md'), 'utf8') : '';
  const walkLog = dir && existsSync(join(dir, 'walk.log')) ? readFileSync(join(dir, 'walk.log'), 'utf8') : '';
  const calls = tr.filter((x) => x[0] !== 'FOCUS' && x[0] !== 'UNKNOWN').map((x) => (x[0] === '-s' ? x.slice(2) : x));
  return { code: r.code, out: r.out, tr, calls, dir, run, sum, walkLog, files: dir ? readdirSync(dir) : [], phoneLeft: readdirSync(phoneDir).filter((f) => /-(raw|cand|log)\.txt$/.test(f)), unknown: tr.filter((x) => x[0] === 'UNKNOWN') };
}
const isTour = (x) => x[0] === 'shell' && /^p=[0-9]+; /.test(x[1]);
const stateOf = (X, s) => (X.run && X.run.memTour && X.run.memTour.states.find((e) => e.state === s)) || {};
const sh = (X) => X.calls.filter((x) => x[0] === 'shell').map((x) => x[1]);
// The k-th tour pull command (1-based) and the shell commands right after it.
const afterTour = (X, k) => { let n = 0; for (let i = 0; i < X.calls.length; i++) if (isTour(X.calls[i]) && ++n === k) return X.calls.slice(i + 1); return null; };
const threeRm = (rest) => !!rest && rest.length >= 3 && rest[0][0] === 'shell' && rest[0][1] === RM.log && rest[1][1] === RM.raw && rest[2][1] === RM.cand && !rest.slice(0, 3).some((x) => x[0] === 'pull');
const restored = (X) => { const i = X.calls.map((x) => x.join(' ')).lastIndexOf('shell settings put global stay_on_while_plugged_in 0'); return i > 0 && X.out.includes('finally: stay_on_while_plugged_in restored to 0'); };

/* ───────────── t1 a VALID tour with its parts */
let VALID = null;   // the run of t1, reused by t15
if (want('t1')) {
  const X = fakeRun('scenario-valid.json');
  VALID = X;
  const mt = X.run && X.run.memTour;
  const s1 = stateOf(X, 's1'), s2 = stateOf(X, 's2');
  const P = (s, k) => 'android-walk-mem-tour-' + s + '-p' + k + '.txt';
  const pullFiles = (e) => (e.pulls || []).map((p) => p.file);
  const pullIdx = (name) => X.calls.findIndex((x) => x[0] === 'pull' && x[1] === '/data/local/tmp/adbwalk-log.txt' && String(x[2]).endsWith('/' + name));
  const partNames = [P('s1', 1), P('s1', 2), P('s1', 3), P('s2', 1), P('s2', 2)];
  const partsThenClear = partNames.every((n) => { const i = pullIdx(n); return i > 0 && X.calls[i + 1][1] === RM.log && X.calls[i + 2][0] === 'shell' && X.calls[i + 2][1] === 'logcat -c'; });
  const iOpen = pullIdx('android-walk-mem-tour-s2-open.txt');
  const wholeOk = (p) => ['phoneLines', 'candidates', 'lines', 'logcatMs', 'prefilterMs', 'filterMs'].every((k) => Number.isInteger(p[k]) && p[k] >= 0) && p.lines <= p.candidates && p.candidates <= p.phoneLines && p.logcatMs === 12 && p.prefilterMs === 3 && p.filterMs === 40;
  const allPulls = mt ? mt.states.flatMap((e) => (e.pulls || []).map((p) => [e.state, p])) : [];
  const linesOf = (f) => { try { return readFileSync(join(X.dir, f), 'latin1').split('\n').length - 1; } catch { return -1; } };
  const sayRe = /^ {2}mem-tour (s[0-5]) (part [1-9]|final pull|open pull): [0-9]+ lines on the phone, [0-9]+ candidates, [0-9]+ pulled; logcat 12 ms, prefilter 3 ms, filter 40 ms$/;
  const says = X.out.split(/\r?\n/).filter((l) => sayRe.test(l)).map((l) => sayRe.exec(l).slice(1, 3).join(' '));
  const SAYS = ['s0 final pull', 's1 part 1', 's1 part 2', 's1 part 3', 's1 final pull', 's2 open pull', 's2 part 1', 's2 part 2', 's2 final pull', 's3 final pull', 's4 final pull', 's5 final pull'];
  const tbl = X.sum.split('\n'), it = tbl.indexOf('### Log pulls (the tour)');
  const rows = it < 0 ? [] : tbl.slice(it + 4).filter((l) => l.startsWith('| ')).slice(0, 12);
  const t = {
    exit0: X.code === 0,
    tourValid: /^Tour: VALID\s*$/m.test(X.sum),
    keys: !!mt && mt.status === 'ok' && mt.partOpens === 8 && mt.partViewer === 4,
    s1Parts: JSON.stringify(s1.parts) === JSON.stringify([P('s1', 1), P('s1', 2), P('s1', 3)]) && JSON.stringify(pullFiles(s1)) === JSON.stringify([P('s1', 1), P('s1', 2), P('s1', 3), 'android-walk-mem-tour-s1.txt']),
    s2Parts: JSON.stringify(s2.parts) === JSON.stringify([P('s2', 1), P('s2', 2)]) && JSON.stringify(pullFiles(s2)) === JSON.stringify(['android-walk-mem-tour-s2-open.txt', P('s2', 1), P('s2', 2), 'android-walk-mem-tour-s2.txt']),
    otherStates: ['s0', 's3', 's4', 's5'].every((s) => !('parts' in stateOf(X, s)) && pullFiles(stateOf(X, s)).length === 1) && !('pulls' in stateOf(X, 's4t')),
    filesOnDisk: partNames.every((n) => X.files.includes(n)),
    pullNumbers: allPulls.length === 12 && allPulls.every(([, p]) => wholeOk(p) && p.lines === linesOf(p.file)),
    partsThenClear,
    openPullNoClear: iOpen > 0 && X.calls[iOpen + 1][1] === RM.log && X.calls[iOpen + 2][1] !== 'logcat -c',
    twelveTourCmds: X.calls.filter(isTour).length === 12,
    noUnknown: X.unknown.length === 0,
    noPhoneFileLeft: X.phoneLeft.length === 0,
    consoleLines: JSON.stringify(says) === JSON.stringify(SAYS),
    logPullsTable: it > 0 && tbl[it + 2] === '| state | file | lines on the phone | candidates | pulled lines | logcat ms | prefilter ms | filter ms |' && rows.length === 12
      && rows.filter((l) => /^\| `s1` \| `android-walk-mem-tour-s1-p[123]\.txt` \| [0-9]+ \| [0-9]+ \| [0-9]+ \| 12 \| 3 \| 40 \|$/.test(l)).length === 3 && rows.filter((l) => /^\| `s2` \| `android-walk-mem-tour-s2-p[12]\.txt` \|/.test(l)).length === 2
      && rows.every((l) => /^\| `s[0-5]` \| `android-walk-mem-tour-s[0-5](-open|-p[1-9])?\.txt` \| [0-9]+ \| [0-9]+ \| [0-9]+ \| 12 \| 3 \| 40 \|$/.test(l)),
    restored: restored(X),
  };
  if (process.env.TOUR_DUMP) console.log('DUMP-TABLE\n' + tbl.slice(Math.max(0, it - 2), it + 18).join('\n'));
  ok('t1 validTour (s1 3 parts + its pull, s2 open pull + 2 parts + its pull, logcat -c after each part, Tour: VALID, the Log pulls table)', F(t).length === 0, JSON.stringify(F(t)) + ' says=' + JSON.stringify(says) + '\n' + JSON.stringify(mt).slice(0, 1500) + '\n' + X.sum.slice(0, 1200) + '\n' + X.out.slice(-1500));
}

/* ───────────── t2 .. t7 a tour pull that fails closed */
// The FAILED line of a fail case: exits = '<a> <b> <c>' when the answer was parsed (the fake's clock: 12 / 3 / 40 ms), else null.
const esc = (x) => x.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
const failedRe = (state, part, reason, exits) => new RegExp('^ {2}mem-tour ' + state + ' ' + part + ': FAILED \\(' + esc(reason) + '\\)'
  + (exits ? '; exits ' + exits + ', [0-9]+ lines on the phone, [0-9]+ candidates, logcat 12 ms, prefilter 3 ms, filter 40 ms' : '') + '$');
// opt: { exits, note (the throw text), rm: 'three' (right after the command) | 'pull' (after the pull) | 'none', noteInState (default true), back (0 | 1) }
const failCase = (key, label, scenario, timing, k, state, part, reason, opt = {}, extra = () => ({})) => {
  if (!want(key)) return;
  const X = fakeRun(scenario, timing);
  const mt = X.run && X.run.memTour;
  const st = stateOf(X, state);
  const order = ['s0', 's1', 's2', 's3', 's4', 's4t', 's5'];
  const later = order.slice(order.indexOf(state) + 1);
  const rest = afterTour(X, k);
  const note = opt.note || (state + ' ' + part + ': the filtered log write failed (' + reason + '): the tour ends');
  const rm = opt.rm || 'three';
  const cons = X.out.split(/\r?\n/), wl = X.walkLog.split(/\r?\n/);
  const failedCons = cons.filter((l) => / FAILED \(/.test(l));
  const fre = failedRe(state, part, reason, opt.exits || null);
  const iPl = rest ? rest.findIndex((x) => x[0] === 'pull' && x[1] === '/data/local/tmp/adbwalk-log.txt') : -1;
  const t = {
    tourEnds: !!mt && mt.status === 'stopped' && (mt.note || '').includes('the tour ended in ' + state),
    stateError: st.status === 'error' && (opt.noteInState === false || (st.note || '').includes(note)),
    laterSkipped: later.every((s) => stateOf(X, s).status === 'skipped'),
    kTourCmds: X.calls.filter(isTour).length === k,
    rmRule: rm === 'three' ? threeRm(rest) : rm === 'pull' ? (iPl === 0 && rest[1][1] === RM.log && !rest.slice(2, 5).some((x) => x[1] === RM.raw)) : (iPl === 0 && rest[1][1] === RM.log && threeRm(rest.slice(2))),
    noLogPullAfter: !!rest && (rm === 'three' ? !rest.some((x) => x[0] === 'pull' && x[1] === '/data/local/tmp/adbwalk-log.txt') : rest.filter((x) => x[0] === 'pull' && x[1] === '/data/local/tmp/adbwalk-log.txt').length === 1),
    noLaterDoor: !later.some((s) => sh(X).some((c) => c.includes('--es memtag ' + s))),
    restored: restored(X),
    notValid: /^Tour: NOT VALID/m.test(X.sum),
    noUnknown: X.unknown.length === 0,
    noPhoneFileLeft: X.phoneLeft.length === 0,
    consoleNote: opt.noteInState === false || X.out.includes(note),
    failedLine: failedCons.length === 1 && fre.test(failedCons[0]) && wl.filter((l) => / FAILED \(/.test(l)).length === 1 && wl.some((l) => /^[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3} /.test(l) && l.slice(13) === failedCons[0]),
    recover: wl.filter((l) => l.endsWith(' recover: back once')).length === (opt.back || 0),
    ...extra(X, st, rest),
  };
  ok(key + ' ' + label, F(t).length === 0, JSON.stringify(F(t)) + ' note=' + JSON.stringify(st.note) + ' failed=' + JSON.stringify(failedCons) + '\n' + JSON.stringify(rest ? rest.slice(0, 6) : null) + '\n' + JSON.stringify(mt).slice(0, 900) + '\n' + X.out.slice(-1500));
};
failCase('t2', 'a137 (s1 part 2: a = 137 -> logcat did not end in 45 s, the three rm, the tour ends in s1, Tour: NOT VALID)', 'scenario-tour-a137.json', { memTourOpens: 17 }, 3, 's1', 'part 2', 'logcat did not end in 45 s', { exits: '137 1 1' },
  (X, st) => ({ s1PartsOne: JSON.stringify(st.parts) === JSON.stringify(['android-walk-mem-tour-s1-p1.txt']) && (st.pulls || []).length === 1 }));
failCase('t3', 'a127 (s0 final pull: a = 127 -> the phone has no timeout command)', 'scenario-tour-a127.json', { memTourOpens: 3 }, 1, 's0', 'final pull', 'the phone has no timeout command', { exits: '127 0 0' });
failCase('t4', 'garbage (s2 open pull: the answer is not readable; the recovery BACK in the photo chat)', 'scenario-tour-garbage.json', { memTourOpens: 3 }, 3, 's2', 'open pull', 'answer not readable', { back: 1 },
  (X) => ({ noSwipe: !sh(X).some((c) => /^input swipe /.test(c)) }));
failCase('t5', 'b1c0 (s2 part 2: b = 1, c = 0 -> filter matched with no candidate; the recovery BACK in the photo chat)', 'scenario-tour-b1c0.json', { memTourOpens: 3 }, 5, 's2', 'part 2', 'filter matched with no candidate', { exits: '0 1 0', back: 1 },
  (X, st) => ({ s2PartsOne: JSON.stringify(st.parts) === JSON.stringify(['android-walk-mem-tour-s2-p1.txt']) }));
failCase('t6', 'c124 (s2 final pull: c = 124 -> the filter did not end in 45 s)', 'scenario-tour-c124.json', { memTourOpens: 3 }, 6, 's2', 'final pull', 'the filter did not end in 45 s', { exits: '0 0 124' });
failCase('t7', 'localLimit (memTourPullSec 5, s1 part 1 never answers -> no answer in 35 s, the three rm remove the files the fake left)', 'scenario-tour-sleep.json', { memTourOpens: 9, memTourPullSec: 5 }, 2, 's1', 'part 1', 'no answer in 35 s', {},
  (X) => ({ fiveSecStages: (X.calls.find(isTour) || ['', ''])[1].split('timeout -s 9 5 ').length === 4 }));
failCase('t8', 'pullFail (s1 part 1: a good answer, then the adb pull fails -> log pull failed, the tour ends)', 'scenario-tour-pullfail.json', { memTourOpens: 9 }, 2, 's1', 'part 1', 'log pull failed',
  { exits: '0 1 1', rm: 'pull', note: 's1 part 1: log pull failed: the tour ends' }, (X) => ({ noLocalPart: !X.files.includes('android-walk-mem-tour-s1-p1.txt') }));
failCase('t9', 'kGtR (s0 final pull: b = 0 and 99999 candidates > the lines on the phone -> answer not consistent, before the pull)', 'scenario-tour-kgtr.json', { memTourOpens: 3 }, 1, 's0', 'final pull', 'answer not consistent', { exits: '0 0 0' });
failCase('t10', 'emptyLog (s0 final pull: c = 0 but the pulled log is empty -> answer not consistent after the pull, the local file removed)', 'scenario-tour-emptylog.json', { memTourOpens: 3 }, 1, 's0', 'final pull', 'answer not consistent',
  { exits: '0 0 0', rm: 'after' }, (X) => ({ noLocalFile: !X.files.includes('android-walk-mem-tour-s0.txt') }));
failCase('t11', 'earlierNote (a failed s1 chat check first, then s1 part 2: a = 137 -> the FAILED line in the console and walk.log)', 'scenario-tour-note-a137.json', { memTourOpens: 17 }, 3, 's1', 'part 2', 'logcat did not end in 45 s',
  { exits: '137 1 1', noteInState: false }, (X, st) => ({ earlierNote: (st.note || '').includes('open 2: ') && !(st.note || '').includes('logcat did not end') }));
failCase('t12', 'refusedLine (s0 final pull: a pulled line that $script:LogRe refuses -> answer not consistent after the pull, the local file removed)', 'scenario-tour-refused.json', { memTourOpens: 3 }, 1, 's0', 'final pull', 'answer not consistent',
  { exits: '0 0 0', rm: 'after' }, (X) => ({ noLocalFile: !X.files.includes('android-walk-mem-tour-s0.txt') }));
failCase('t13', 'binary (s0 final pull: "Binary file ... matches" lines of a grep that ran its binary check -> answer not consistent after the pull)', 'scenario-tour-binary.json', { memTourOpens: 3 }, 1, 's0', 'final pull', 'answer not consistent',
  { exits: '0 0 0', rm: 'after' }, (X) => ({ noLocalFile: !X.files.includes('android-walk-mem-tour-s0.txt') }));
failCase('t16', 'unreadable (s0 final pull: the pulled local file cannot be read on the PC -> answer not consistent after the pull, the local target removed)', 'scenario-tour-pulldir.json', { memTourOpens: 3 }, 1, 's0', 'final pull', 'answer not consistent',
  { exits: '0 0 1', rm: 'after' }, (X) => ({ noLocalTarget: !X.files.includes('android-walk-mem-tour-s0.txt') && !!X.dir && !existsSync(join(X.dir, 'android-walk-mem-tour-s0.txt')) }));
failCase('t14', 'noDashA (s0 final pull on a toybox without -a: b = c = 2 -> prefilter exit 2)', 'scenario-tour-noa.json', { memTourOpens: 3 }, 1, 's0', 'final pull', 'prefilter exit 2', { exits: '0 2 2' });

/* ───────────── t15 NUL lines with -a: the same pull */
if (want('t15')) {
  const X = fakeRun('scenario-tour-nul.json');
  const V = VALID || fakeRun('scenario-valid.json');
  const f = 'android-walk-mem-tour-s0.txt';
  const rd = (Y) => { try { return readFileSync(join(Y.dir, f)); } catch { return null; } };
  const a = rd(X), b = rd(V);
  const p0 = (stateOf(X, 's0').pulls || [])[0] || {}, v0 = (stateOf(V, 's0').pulls || [])[0] || {};
  const t = {
    exit0: X.code === 0,
    tourValid: /^Tour: VALID\s*$/m.test(X.sum),
    sameFile: !!a && !!b && a.length > 0 && a.equals(b),
    noNulNoBinary: !!a && !a.includes(0) && !a.toString('latin1').includes('Binary file'),
    counts: p0.phoneLines === v0.phoneLines + 5 && p0.candidates === v0.candidates + 1 && p0.lines === v0.lines,
    noUnknown: X.unknown.length === 0,
    noPhoneFileLeft: X.phoneLeft.length === 0,
  };
  ok('t15 nulLines (a NUL line first in raw and as the first candidate: with -a the s0 pull is byte-identical to the valid run, Tour: VALID)', F(t).length === 0, JSON.stringify(F(t)) + ' ' + JSON.stringify([p0, v0]) + '\n' + X.out.slice(-1200));
}

const fails = results.filter(([, v]) => !v).length;
console.log('\nb-tour-run: ' + (results.length - fails) + ' / ' + results.length + ' ok' + (fails ? ' — ' + fails + ' FAIL' : ''));
process.exit(fails ? 1 : 0);
