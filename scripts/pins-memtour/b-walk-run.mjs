#!/usr/bin/env node
/* ==== memtour · B (BY HAND) — runs the REAL scripts/device/adb-walk.ps1 on PowerShell 7 against a fake adb and prints ok / FAIL per key.
 *
 *   node scripts/pins-memtour/b-walk-run.mjs [--pwsh pwsh] [--walk <adb-walk.ps1>] [--map <a52s.json>] [--parser <adb-walk-parse.ps1>] [--base-ref e3d69266] [--only r2,r5]
 *
 * NEEDS pwsh (PowerShell 7, tested with 7.4.6 on Linux) and git (the base script). NOT in the smoke (CI has no PowerShell step): the
 * in-smoke pin is b-walk.mjs (source text). Exit 0 = every key ok, 1 = a FAIL, 2 = no pwsh / no base. Never run on Windows PowerShell 5.1,
 * never on a phone. Every run happens in a temp folder; the repo is never written. The fake adb and its scenarios are SYNTHETIC
 * (scripts/pins-memtour/fixtures/b/: date 12-01, pids 43xx, renderer 23456, the meminfo answers in the Android 14 dumpsys meminfo <pid>
 * layout with invented numbers): no line of a real phone.
 * TEST-TIME ARRANGEMENTS (the only ones): (1) the copy of the walk gets ONE patch, its Test-Screen function (System.Drawing does not work on
 * Linux) is replaced by a check of a marker that the fake writes into its PNG (FAKESCREEN:<screen>;) after the same IHDR size check;
 * (2) the map of the temp tree has the sleep times 0 (coldStartIdleSec, coldStartSettleSec, chatSettleMs, backSettleMs, scrollSettleMs,
 * memQuietSec, historySwipeMs and the four memTour*Sec keys; the counts stay, except memTourOpens 3 in r3..r5, r8..r10 and r12..r19 and historyMaxSwipes 5 in r15, to keep them short);
 * (3) the parser next to the walk is a stub that writes "RESULT: stub" and exits 0 (item C builds the parser of the tour; this pin proves
 * the DRIVER: its exit 0 means the walk finished and handed over to the parser; ONLY r12 puts the REAL parser there, see r12). The script constants of the walk are not changed (the
 * viewer gate of r4 waits its real 6 s).
 *   r1 allowlist   — the constants block and the allowlist functions taken out of the script BY AST (as pins-walktools2/b-coldwatch-run):
 *                    the 12 memtag shapes and the HIDDEN trim are accepted; near misses are refused (s6, S1, gc 0, gc 1 before memtag,
 *                    ;rm -f x, --ez gc true, another package, a double space, COMPLETE, BACKGROUND, MODERATE, ...). A trailing or a
 *                    leading space is NOT refused: the frozen Test-ShellAllowed trims both ends of each piece before it matches (the base
 *                    rule for every shape: 'logcat -c ' passes the base too; the phone's shell drops the space) — held as that fact;
 *                    every old shape (one sample per base ShellAllow entry, every PipedCmds string, the log pull) is still accepted; the
 *                    base script (git <base-ref>) refuses the new shapes and accepts the same old samples; ShellAllow = the base entries
 *                    + exactly the two new ones, PipedCmds equal to the base.
 *   r2 validTour   — a full tour (memTourOpens 30, memTourViewerOpens 10, memTourTopSwipes 8): exit 0; run.json memTour with every field
 *                    of I3 (status ok, pid, tap, 7 states in order each ok with 3 reads of the tour pid, s1 30/30, s2 100 rows, 48 thumbs,
 *                    1 page request, 10 swipes, 10/10 opens, gate ok); 21 app + 21 renderer meminfo files and the 7 pulls + the open pull
 *                    on disk; the trace = the command order of contract § 4 (a token string compared whole); the HIDDEN trim right after a
 *                    focus answer "not ours"; gc 1 only with s0 and s5; every traced shell command passes the real Test-ShellAllowed; no
 *                    unknown command; no PNG left in the run folder; every input (tap, swipe, BACK, HOME) of the tour comes right after a
 *                    focus answer "ours" (no other command between); every line the fake logs has the app's real shape and passes the
 *                    walk's $script:LogRe; the console says "walk: mem-tour (one tour)" (no " x <repeats>").
 *   r3 emptyChat   — the open pull has no [P1] chat read / chat media line: no swipe and no tap, gate empty, readRows / mediaThumbs absent.
 *   r4 viewerGate  — the viewer gate never fires: exactly ONE tap, gate viewer, viewerOpened 0, the tour goes on to s5.
 *   r5 pidChange   — the app pid changes at the first s2 read: s2 error, the tour stopped, s3 s4 s4t s5 skipped, no s2 read recorded.
 *   r6 calibrate   — -Calibrate with mem-tour (alone and with other steps): a usage error and NO adb call.
 *   r7 oldRun      — -Steps coldstart,mem-home,mem-trim -Repeats 2: the base script (git <base-ref>, its own map) and the new one send the
 *                    SAME commands in the same order (local pull paths reduced to file names), print the same "walk:" line, and run.json has
 *                    no memTour key.
 *   r8 flags       — -Flags: (a) every start logs the asked state: exit 0, the s0 pull proves the new process, run.json flags ok, tour ok;
 *                    (b) the s0 start logs another state: exit 1, flags.stop state-differs, memTour stopped, s0 error; (c) no state line
 *                    in the s0 pull: exit 1, flags.stop no-state-line.
 *   r9 foreign     — a photo tap that opens a foreign window: no input to it, the restart is proven (Invoke-FileReset: exactly ONE console line
 *                    "  restart proven: a new app process, Chats in front"; the s0 line has its own prefix), the s2 note names the restart
 *                    after a tap and not "not proven", the tour stopped.
 *   r10 frontHome  — HOME leaves our app in front: s4t error, NO HIDDEN trim in the trace, s4 and s5 still run (memTour.status error);
 *                    r10b: am answers HIDDEN with "Error: Unable to set a background trim level ..." and exit 0: s4t error with NO reads, the
 *                    tour goes on; r10c: am answers HIDDEN with exit 255 and an Exception text: s4t error with no reads, the return and s5 run.
 *   r11 mapUsage   — with mem-tour named: a present key out of range (memTourOpens 51, memTourViewerOpens 0, memTourReadGapSec 1.5) is a
 *                    usage error with no adb call; an absent key = the step is a gap (memTour skipped, every state skipped, no tour command).
 * 
 *   r12 realParser — the same fake-adb tour with the REAL parser (--parser <file>, default scripts/device/adb-walk-parse.ps1 next to the walk) copied
 *                    into the temp tree instead of the stub, for r12 only: scenario-valid: exit 0, summary.md has the line "Tour: VALID", and
 *                    the rows "mem-tour s0" / "Unknown Pss" and "mem-tour s2" / "viewer opens" hold numbers; scenario-empty (the photo chat
 *                    without its lines): exit 2, "Tour: NOT VALID" with the reason of the empty photo chat, and the "mem-tour s2" / "Unknown Pss"
 *                    row says "not valid"; scenario-viewer-never: exit 2, "Tour: NOT VALID" naming the viewer.
 *   r13 focusUnknown — after HOME the focus answer is null, the shade, exit 1, a malformed line, or a good line next to a malformed one: no
 *                    proof of a foreign window, so NO HIDDEN trim, s4t error with no reads and the note "the focus after the background wait could
 *                    not be proven (<word>): no background trim sent" with the ONE fixed word of each answer (noline, shape, exit, shape, shape)
 *                    (#46 r1 S-1, r2 T2-1); s4 and s5 run. focusNullSecond: the launcher line and a mCurrentFocus=null line (a second display with
 *                    no focus): the null line is skipped, the HIDDEN trim is sent once right after that focus answer, s4t ok, the tour ok.
 *   r14 gate1      — the photo chat reads 100 rows and makes 0 thumbnails, and reads 0 rows with 48 thumbnails: gate empty, no swipe, no tap.
 *   r15 nopage     — no page request (historyMaxSwipes 5): 5 swipes, gate nopage, pageRequests 0, no tap, the later states run.
 *   r16 s1Fail     — the 2nd S1 open is covered by a foreign dialog: the chat check fails, no BACK, the recovery am start, opened 2 of 3; one
 *                    note of s1 (the notes are joined by ", ") is exactly "open 2: no BACK at the check (one recovery BACK only when our app is in front)" (#46 r2 T2-3).
 *   r17 flagsPid   — -Flags and a pid change after the s2 door: exit 1, flags.stop unproven-process, the tour stopped, no later input.
 *   r18 meminfoFail — the first s1 app meminfo read gives no MEMINFO: s1 error and the tour ENDS (s2 .. s5 skipped, no later tour command).
 *   r19 broughtFront — the s4 return is answered "brought to the front" (SingleInstance): no failure, the fixed s4 note (the s4 dev line in the
 *                    s4 pull shows whether the extra arrived), never "intent not delivered".
 * Re-based for tourfix (contract docs/contract-tourfix.md; the batch's own by-hand runner is scripts/pins-tourfix/b-tour-run.mjs): the fake adb
 *   knows the tour pull command (fixtures/b/fake-adb.mjs); the harness of r1 sets timing.memTourPullSec (45, the map's value) so the real
 *   Test-ShellAllowed can rebuild the tour command; r1 admits exactly ONE more ShellAllow entry (the rm line of the two tour pull files, 33 -> 34);
 *   the tokens: a tour pull is `L`, the old pull command `OL` (so a tour pull through the old command breaks the order); r2 expects the
 *   parts of contract I3 (`L C` after s1 opens 8, 16, 24 and after viewer opens 4, 8 with the map's 8 / 4); r7 admits exactly the two
 *   `rm -f` of the raw and candidate files right after the last `rm -f` of the log (Restore-Phone in the finally of every run) and the same two
 *   right before `dumpsys battery` (Invoke-Preflight, after Invoke-PendingRestore; review round 3: with the `rm -f` of the log before them).
 * Deliberate breaks (#802): the builder's report (--walk <mutated copy>, r12: --parser <mutated copy>). */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync, existsSync, readdirSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const here = dirname(fileURLToPath(import.meta.url));
const tree = resolve(here, '..', '..');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const PWSH = opt('--pwsh', 'pwsh');
const WALK = resolve(opt('--walk', join(tree, 'scripts/device/adb-walk.ps1')));
const MAP = resolve(opt('--map', join(dirname(WALK), 'a52s.json')));
const PARSER = resolve(opt('--parser', join(dirname(WALK), 'adb-walk-parse.ps1')));
const BASE_REF = opt('--base-ref', 'e3d69266');
const ONLY = opt('--only', '').split(',').filter(Boolean);
const want = (k) => ONLY.length === 0 || ONLY.includes(k);
const FIX = join(here, 'fixtures', 'b');

const probe = spawnSync(PWSH, ['-NoProfile', '-NonInteractive', '-Command', '$PSVersionTable.PSVersion.ToString()'], { encoding: 'utf8' });
if (probe.error || probe.status !== 0) { console.log('b-walk-run: this tool NEEDS pwsh; "' + PWSH + '" did not run. Pass --pwsh <path>.'); process.exit(2); }
console.log('pwsh ' + probe.stdout.trim() + ' · walk ' + WALK + ' · map ' + MAP);
const work = mkdtempSync(join(tmpdir(), 'memtour-b-'));
process.on('exit', () => { try { rmSync(work, { recursive: true, force: true }); } catch { /* by hand tool */ } });
const gitShow = (path) => { const g = spawnSync('git', ['-C', tree, 'show', BASE_REF + ':' + path], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); return g.status === 0 && g.stdout.length > 100 ? g.stdout : null; };
const baseWalkText = gitShow('scripts/device/adb-walk.ps1');
const baseMapText = gitShow('scripts/device/a52s.json');
if (!baseWalkText || !baseMapText) { console.log('b-walk-run: cannot read the base files (git show ' + BASE_REF + ':...).'); process.exit(2); }
const BASE_WALK = join(work, 'base-adb-walk.ps1'); writeFileSync(BASE_WALK, baseWalkText);

const results = [];
const ok = (name, cond, detail) => { results.push([name, !!cond]); console.log((cond ? '  ok   ' : '  FAIL ') + name + (cond ? '' : ' — ' + detail)); };
const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
const pw = (args, env = {}, cwd = work) => { const r = spawnSync(PWSH, ['-NoProfile', '-NonInteractive', ...args], { encoding: 'utf8', cwd, env: { ...process.env, ...env }, timeout: 900000, maxBuffer: 64 * 1024 * 1024 }); return { code: r.status, out: (r.stdout || '') + (r.stderr || '') }; };

const PKG = 'com.ixilabs.spixi.dev';
const COMP = PKG + '/crc64e0b33a801f5f9986.MainActivity';
const MEMTAG = [];
for (const s of ['s0', 's1', 's2', 's3', 's4', 's5']) { MEMTAG.push('am start -n ' + COMP + ' --es memtag ' + s); MEMTAG.push('am start -n ' + COMP + ' --es memtag ' + s + ' --es gc 1'); }
const HIDDEN = 'am send-trim-memory ' + PKG + ' HIDDEN';

/* ───────────── r1 the allowlist table (constants + functions by AST) */
const HARNESS = String.raw`param([string]$Script, [string]$CasesFile, [string]$OutFile, [string]$PullDir, [int]$PullSec = 45)
$ErrorActionPreference = 'Stop'
$text = [System.IO.File]::ReadAllText($Script)
$i0 = $text.IndexOf('$script:PinnedPackage = ')
$i1 = [regex]::Match($text, '(?m)^function ').Index
if ($i0 -lt 0 -or $i1 -le $i0) { throw 'constants block not found' }
Invoke-Expression $text.Substring($i0, $i1 - $i0)
$tokens = $null; $errs = $null
$ast = [System.Management.Automation.Language.Parser]::ParseInput($text, [ref]$tokens, [ref]$errs)
$want = @('Get-LogPullCmd', 'Initialize-Allowlist', 'Test-Ordinal', 'Test-ShellAllowed', 'Test-LocalPullTarget', 'Test-ApkName', 'Assert-AdbCommand', 'Stop-Walk', 'Get-TourPullCmd', 'Test-IsInt')
$script:Tm['memTourPullSec'] = $PullSec
foreach ($f in $ast.FindAll({ param($n) $n -is [System.Management.Automation.Language.FunctionDefinitionAst] }, $false)) { if ($want -contains $f.Name) { Invoke-Expression $f.Extent.Text } }
$script:Pkg = $script:PinnedPackage
$script:RunDir = $PullDir
Initialize-Allowlist
$out = [ordered]@{ shellAllow = @($script:ShellAllow); piped = @($script:PipedCmds); logpull = (Get-LogPullCmd '4302'); cases = @() }
$cases = Get-Content -Raw -LiteralPath $CasesFile | ConvertFrom-Json
foreach ($c in @($cases)) {
    $cmd = [string]$c
    $allowed = [bool](Test-ShellAllowed $cmd)
    $threw = $false
    try { Assert-AdbCommand @('shell', $cmd) } catch { $threw = $true }
    $out.cases += [ordered]@{ allowed = $allowed; threw = $threw }
}
[System.IO.File]::WriteAllText($OutFile, (ConvertTo-Json -InputObject $out -Depth 6))
`;
const hp = join(work, 'harness.ps1'); writeFileSync(hp, HARNESS);
let hn = 0;
function allowTable(script, cmds) {
  hn++;
  const rd = join(work, 'rundir-' + hn); mkdirSync(rd);
  const cf = join(work, 'cases-' + hn + '.json'); writeFileSync(cf, JSON.stringify(cmds));
  const of = join(work, 'out-' + hn + '.json');
  const r = pw(['-File', hp, '-Script', script, '-CasesFile', cf, '-OutFile', of, '-PullDir', rd]);
  try { const o = JSON.parse(readFileSync(of, 'utf8')); o.cases = [].concat(o.cases || []); o.shellAllow = [].concat(o.shellAllow || []); o.piped = [].concat(o.piped || []); return o; }
  catch { return { error: r.out.slice(0, 800) }; }
}
const ADDR = '1' + 'A'.repeat(44);
const OLD_SAMPLES = [
  'date +%m-%dT%H:%M:%S.%N', 'am force-stop ' + PKG, 'am start -W -n ' + COMP, 'am start -n ' + COMP, 'am start -n ' + COMP + ' --es fa ' + ADDR,
  'am start -n ' + COMP + ' --es perfb1flags warmidle=0,sparerearm=1,sparekeep=0,noemptydetail=1', 'am send-trim-memory ' + PKG + ' RUNNING_LOW',
  'logcat -c', 'logcat -G 16M', 'input tap 540 654', 'input swipe 540 700 540 1900 150', 'input keyevent 3', 'input keyevent 4', 'input keyevent KEYCODE_WAKEUP',
  'wm dismiss-keyguard', 'wm size', 'wm density', 'getprop ro.product.model', 'getprop ro.build.version.release', 'getprop ro.build.version.sdk',
  'dumpsys battery', 'dumpsys activity activities', 'dumpsys activity services ' + PKG, 'dumpsys package ' + PKG, 'dumpsys meminfo 4302', 'pm path ' + PKG,
  'cmd package resolve-activity --brief -c android.intent.category.LAUNCHER ' + PKG, 'settings get global stay_on_while_plugged_in', 'settings get global zen_mode',
  'settings put global stay_on_while_plugged_in 2', 'svc power stayon usb', 'svc wifi enable', 'svc wifi disable', 'screencap -p /data/local/tmp/adbwalk-shot.png',
  'rm -f /data/local/tmp/adbwalk-shot.png', 'rm -f /data/local/tmp/adbwalk-log.txt', 'pidof ' + PKG, 'kill 23456', 'date +%m-%dT%H:%M:%S.%N; am start -W -n ' + COMP,
];
const NEAR = [
  'am start -n ' + COMP + ' --es memtag s6', 'am start -n ' + COMP + ' --es memtag S1',
  'am start -n ' + COMP + ' --es memtag s1 --es gc 0', 'am start -n ' + COMP + ' --es gc 1 --es memtag s1', 'am start -n ' + COMP + ' --es memtag s1;rm -f x',
  'am start -n ' + COMP + ' --es memtag s1; rm -f x', 'am start -n ' + COMP + ' --ez gc true --es memtag s1', 'am start -n ' + COMP + ' --es memtag s1 --ez gc true',
  'am start -n com.ixilabs.spixi/crc64e0b33a801f5f9986.MainActivity --es memtag s1', 'am start -n com.other.app/x.Main --es memtag s1',
  'am start -n ' + COMP + ' --es memtag tick', 'am start -n ' + COMP + ' --es memtag s', 'am start -n ' + COMP + ' --es memtag s10', 'am start -n ' + COMP + ' --es memtag s1 --es gc 1 --es gc 1',
  'am start -W -n ' + COMP + ' --es memtag s1', 'am start -n ' + COMP + '  --es memtag s1', 'am start -n ' + COMP + ' --es memtag s1 --es fa ' + ADDR,
  'am send-trim-memory ' + PKG + '  HIDDEN', 'am send-trim-memory ' + PKG + ' hidden', 'am send-trim-memory ' + PKG + ' COMPLETE',
  'am send-trim-memory ' + PKG + ' BACKGROUND', 'am send-trim-memory ' + PKG + ' MODERATE', 'am send-trim-memory ' + PKG + ' RUNNING_CRITICAL',
  'am send-trim-memory com.ixilabs.spixi HIDDEN', 'am send-trim-memory ' + PKG + ' HIDDEN; rm -f x', 'am send-trim-memory ' + PKG + ' HIDDEN | cat',
];
// The frozen Test-ShellAllowed (byte-identical to the base) trims spaces at BOTH ends of each piece before it matches: a trailing or a leading
// space passes as the trimmed shape. That is the base rule for EVERY shape ('logcat -c ' passes the base too); the phone's shell splits on the
// space, so the app gets the extra "s1", not "s1 ". The walk never builds such a string (b-walk.mjs b3). Held here as a fact, not a refusal.
const TRIMMED = ['am start -n ' + COMP + ' --es memtag s1 ', ' am start -n ' + COMP + ' --es memtag s1', 'am send-trim-memory ' + PKG + ' HIDDEN '];
const BASE_TRIMMED = ['logcat -c ', ' pidof ' + PKG];
let baseAllow = [], newAllow = [], newTable = null;
if (want('r1')) {
  const N = allowTable(WALK, [...MEMTAG, HIDDEN, ...OLD_SAMPLES, ...NEAR]);
  const B = allowTable(BASE_WALK, [...MEMTAG, HIDDEN, ...OLD_SAMPLES, ...NEAR]);
  if (N.error || B.error) ok('r1 allowlist', false, 'harness failed: ' + (N.error || B.error));
  else {
    newTable = N; newAllow = N.shellAllow; baseAllow = B.shellAllow;
    const n0 = MEMTAG.length + 1, n1 = n0 + OLD_SAMPLES.length;
    const res = (T, i) => T.cases[i] && T.cases[i].allowed === true && T.cases[i].threw === false;
    const ref = (T, i) => T.cases[i] && T.cases[i].allowed === false && T.cases[i].threw === true;
    const idx = (a, b) => Array.from({ length: b - a }, (_, k) => a + k);
    const pipedN = allowTable(WALK, [...N.piped, N.logpull]);
    const trN = allowTable(WALK, [...TRIMMED, ...BASE_TRIMMED]), trB = allowTable(BASE_WALK, [...TRIMMED, ...BASE_TRIMMED]);
    const added = newAllow.filter((x) => !baseAllow.includes(x));
    const t = {
      newAccepted: idx(0, n0).every((i) => res(N, i)),
      oldAccepted: idx(n0, n1).every((i) => res(N, i)),
      nearRefused: idx(n1, N.cases.length).every((i) => ref(N, i)),
      baseRefusesNew: idx(0, n0).every((i) => ref(B, i)),
      baseAcceptsOld: idx(n0, n1).every((i) => res(B, i)),
      baseRefusesNear: idx(n1, B.cases.length).every((i) => ref(B, i)),
      pipedAndLogPullAccepted: !pipedN.error && pipedN.cases.length === N.piped.length + 1 && pipedN.cases.every((c) => c.allowed && !c.threw),
      shellAllowDelta: baseAllow.length === 31 && newAllow.length === 34 && added.length === 3 && baseAllow.every((x) => newAllow.includes(x))   // re-based for tourfix: + the rm line of the two tour pull files
        && added.includes('^am start -n com\\.ixilabs\\.spixi\\.dev/[A-Za-z0-9_.]+ --es memtag s[0-5]( --es gc 1)?\\z') && added.includes('^am send-trim-memory com\\.ixilabs\\.spixi\\.dev HIDDEN\\z')
        && added.includes('^rm -f /data/local/tmp/adbwalk-(raw|cand)\\.txt\\z'),
      pipedUnchanged: JSON.stringify(N.piped) === JSON.stringify(B.piped),
      trimRuleIsTheBase: !trN.error && !trB.error && trN.cases.every((c) => c.allowed && !c.threw)
        && trB.cases.slice(0, TRIMMED.length).every((c) => !c.allowed && c.threw) && trB.cases.slice(TRIMMED.length).every((c) => c.allowed && !c.threw),
    };
    const bad = [...idx(0, N.cases.length)].filter((i) => (i < n1 ? !res(N, i) : !ref(N, i))).map((i) => [...MEMTAG, HIDDEN, ...OLD_SAMPLES, ...NEAR][i]);
    ok('r1 allowlist (' + N.cases.length + ' cases on the new script, the same on the base ' + BASE_REF + ')', F(t).length === 0, JSON.stringify(F(t)) + ' ' + JSON.stringify(bad) + ' added=' + JSON.stringify(added));
  }
}

/* ───────────── the fake tree */
const TEST_SCREEN = String.raw`function Test-Screen([string]$Png, [string]$Name) {
    # b-walk-run TEST PATCH (the only patch of the walk copy): the IHDR size check as the real function, then the fake's marker instead of the probes.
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
const STUB_PARSER = "param([string]$RunDir)\n[System.IO.File]::WriteAllText((Join-Path $RunDir 'summary.md'), \"RESULT: stub parser (b-walk-run)`n\")\nexit 0\n";
const ZERO = ['coldStartIdleSec', 'coldStartSettleSec', 'chatSettleMs', 'backSettleMs', 'scrollSettleMs', 'memQuietSec', 'historySwipeMs', 'memTourSettleSec', 'memTourReadGapSec', 'memTourTrimSec', 'memTourBackgroundSec'];
function fakeTree(scenario, { walkText = readFileSync(WALK, 'utf8'), mapText = readFileSync(MAP, 'utf8'), timing = {}, drop = [], parserText = null } = {}) {
  const root = mkdtempSync(join(work, 'tree-'));
  mkdirSync(join(root, 'scripts', 'device'), { recursive: true });
  writeFileSync(join(root, 'scripts', 'device', 'adb-walk.ps1'), patchWalk(walkText));
  writeFileSync(join(root, 'scripts', 'device', 'adb-walk-parse.ps1'), parserText === null ? STUB_PARSER : parserText);
  const map = JSON.parse(mapText);
  for (const k of ZERO) if (k in map.timing) map.timing[k] = 0;
  Object.assign(map.timing, timing);
  for (const k of drop) delete map.timing[k];
  writeFileSync(join(root, 'scripts', 'device', 'a52s.json'), JSON.stringify(map, null, 2));
  const fk = join(root, 'fake-adb');
  writeFileSync(fk, '#!/bin/sh\nexec "' + process.execPath + '" "' + join(FIX, 'fake-adb.mjs') + '" "$@"\n'); chmodSync(fk, 0o755);
  const trace = join(root, 'trace.jsonl'); writeFileSync(trace, '');
  const linesF = join(root, 'lines.txt'); writeFileSync(linesF, '');
  return { root, trace, linesF, env: { ADBWALK_ADB: fk, FAKEADB_SCENARIO: join(FIX, scenario), FAKEADB_STATE: join(root, 'state.json'), FAKEADB_TRACE: trace, FAKEADB_PHONE: join(root, 'phone'), FAKEADB_LINES: linesF } };
}
function fakeRun(scenario, args, o = {}) {
  const T = fakeTree(scenario, o);
  const r = pw(['-File', join(T.root, 'scripts', 'device', 'adb-walk.ps1'), ...args], T.env, T.root);
  const tr = readFileSync(T.trace, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const outRoot = join(T.root, 'Claude outputs', 'adbwalk');
  const runs = existsSync(outRoot) ? readdirSync(outRoot).filter((n) => n.startsWith('hook-')) : [];
  const dir = runs.length === 1 ? join(outRoot, runs[0]) : null;
  const run = dir && existsSync(join(dir, 'run.json')) ? JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8')) : null;
  const files = dir ? readdirSync(dir) : [];
  const calls = tr.filter((x) => x[0] !== 'FOCUS' && x[0] !== 'UNKNOWN').map((x) => (x[0] === '-s' ? x.slice(2) : x));
  const cmds = calls.filter((x) => x[0] === 'shell').map((x) => x[1]);
  const lines = readFileSync(T.linesF, 'utf8').split('\n').filter(Boolean);
  return { code: r.code, out: r.out, tr, calls, cmds, dir, run, files, lines, unknown: tr.filter((x) => x[0] === 'UNKNOWN') };
}
// One token per command of the tour (polls, pidof, the focus reads, ps / services lookups, rm -f and pulls are left out).
function tokens(cmds) {
  const t = [];
  for (const c of cmds) {
    let m;
    if (c === 'logcat -c') t.push('C');
    else if (c === 'am force-stop ' + PKG) t.push('K');
    else if (c === 'am start -W -n ' + COMP) t.push('W');
    else if ((m = /^am start -n [^ ]+ --es fa ([1-9A-HJ-NP-Za-km-z]+)$/.exec(c))) t.push(m[1] === SEED55 ? 'F56' : 'F');
    else if ((m = /^am start -n [^ ]+ --es memtag (s[0-5])( --es gc 1)?$/.exec(c))) t.push('D' + m[1] + (m[2] ? 'g' : ''));
    else if (c === 'screencap -p /data/local/tmp/adbwalk-shot.png') t.push('P');
    else if (/^input tap /.test(c)) t.push('T');
    else if (/^input swipe /.test(c)) t.push('S');
    else if (c === 'input keyevent 4') t.push('B');
    else if (c === 'input keyevent 3') t.push('H');
    else if (c === 'am send-trim-memory ' + PKG + ' RUNNING_LOW') t.push('RL');
    else if (c === HIDDEN) t.push('HID');
    else if (/^dumpsys meminfo /.test(c)) t.push('M');
    else if (/^p=[0-9]+; /.test(c)) t.push('L');   // re-based for tourfix: the tour pull command
    else if (/^logcat -d --pid=/.test(c)) t.push('OL');   // the old pull command (no tour pull uses it)
  }
  return t.join(' ');
}
const b58 = (bytes) => { const al = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'; let n = BigInt('0x' + Buffer.from(bytes).toString('hex')); let s = ''; while (n > 0n) { s = al[Number(n % 58n)] + s; n /= 58n; } for (const b of bytes) { if (b === 0) s = '1' + s; else break; } return s; };
const seedAddr = (i) => { const raw = Buffer.concat([Buffer.from([0]), createHash('sha256').update('spixi-dev-seed:' + i).digest()]); const ck = createHash('sha512').update(createHash('sha512').update(raw).digest()).digest().subarray(0, 3); return b58(Buffer.concat([raw, ck])); };
const SEED55 = seedAddr(55);
const rep = (s, n) => Array(n).fill(s).join(' ');
const READS = rep('M', 6);
// The expected tour (contract § 4), with memTourOpens = o, memTourViewerOpens = v, the swipes until the page + memTourTopSwipes = sw.
// Re-based for tourfix (contract I3): a part (`L C`, the pull then logcat -c) after s1 open k when k % po = 0 and k < o, and after viewer open i
// when i % pv = 0 and i < v (po / pv = the map's memTourPartOpens / memTourPartViewer, 8 / 4).
const withParts = (one, n, every) => Array.from({ length: n }, (_, i) => one + ((i + 1) % every === 0 && i + 1 < n ? ' L C' : '')).join(' ');
const expectTour = (o, sw, v, po = 8, pv = 4) => [
  'C K W P Ds0g', READS, 'L',
  'C', withParts('F P B', o, po), 'Ds1', READS, 'L',
  'C F56 P L', rep('S', sw), withParts('P T P B', v, pv), 'P B P Ds2', READS, 'L',
  'C P RL Ds3', READS, 'L',
  'C H', READS, 'HID', READS, 'Ds4 L',
  'C P Ds5g', READS, 'L',
].filter(Boolean).join(' ');
const tourPart = (X) => { const t = tokens(X.cmds); const i = t.indexOf('C K W'); return i < 0 ? '' : t.slice(i); };
const noPng = (X) => !X.files.some((f) => /\.png$/.test(f));
const stateOf = (X, s) => (X.run && X.run.memTour && X.run.memTour.states.find((e) => e.state === s)) || {};
// #46 r1 T-2: every input of the tour (tap, swipe, BACK, HOME) comes RIGHT after a focus answer "ours" (the fake traces the answer kind just
// after the focus command; no other command between). The tour part starts at its s0 force-stop. Returns the inputs that break the rule.
const INPUT = /^input (tap|swipe) |^input keyevent [34]$/;
const shellOf = (x) => (x[0] === '-s' ? x.slice(2) : x);
const unguardedInputs = (X) => {
  const i0 = X.tr.findIndex((x) => { const y = shellOf(x); return y[0] === 'shell' && y[1] === 'am force-stop ' + PKG; });
  if (i0 < 0) return ['no tour'];
  const bad = [];
  for (let i = i0; i < X.tr.length; i++) {
    const y = shellOf(X.tr[i]);
    if (y[0] === 'shell' && INPUT.test(y[1])) { const p = X.tr[i - 1]; if (!(p && p[0] === 'FOCUS' && p[1] === 'ours')) bad.push(i + ':' + y[1]); }
  }
  return bad;
};
// #46 r1 N-2: every line the fake logs passes the walk's own $script:LogRe (read from the walk text), except the app's fixed "[FLAGS] perfb1 extra
// stored" line (PerfB1ExtraRules.StoredLine), which the real filter drops too; and the fake logged the real shell shapes.
const LOGRE = (() => { const m = /^\$script:LogRe = '(.*)'\s*$/m.exec(readFileSync(WALK, 'utf8')); return m ? new RegExp(m[1].replace(/''/g, "'")) : null; })();
const badLines = (X) => (LOGRE ? X.lines.filter((l) => !l.endsWith('|info|1: [FLAGS] perfb1 extra stored') && !LOGRE.test(l)) : ['no LogRe in the walk']);
const walkLine = (X) => X.out.split(/\r?\n/).filter((l) => l.startsWith('walk: '));
const allowedAll = (X) => { const u = [...new Set(X.cmds)]; const T = allowTable(WALK, u); return !T.error && T.cases.length === u.length && T.cases.every((c) => c.allowed && !c.threw); };

/* ───────────── r2 a full VALID tour */
if (want('r2')) {
  const X = fakeRun('scenario-valid.json', ['-Steps', 'mem-tour']);
  const mt = X.run && X.run.memTour;
  const order = ['s0', 's1', 's2', 's3', 's4', 's4t', 's5'];
  const readsOk = !!mt && mt.states.every((e) => e.reads.length === 3 && e.reads.every((r, k) => r.n === k + 1 && r.appPid === 4302
    && r.appFile === 'meminfo-tour-' + e.state + '-' + (k + 1) + '-app.txt' && r.rendererPid === 23456 && r.rendererFile === 'meminfo-tour-' + e.state + '-' + (k + 1) + '-renderer.txt'
    && X.files.includes(r.appFile) && X.files.includes(r.rendererFile)));
  const logs = { s0: 'android-walk-mem-tour-s0.txt', s1: 'android-walk-mem-tour-s1.txt', s2: 'android-walk-mem-tour-s2.txt', s3: 'android-walk-mem-tour-s3.txt', s4: 'android-walk-mem-tour-s4.txt', s4t: 'android-walk-mem-tour-s4.txt', s5: 'android-walk-mem-tour-s5.txt' };
  const tour = tourPart(X), want = expectTour(30, 2 + 8, 10);
  const iHid = X.tr.findIndex((x) => x[0] === 'shell' || (x[0] === '-s' && x[2] === 'shell') ? (x[x.length - 1] === HIDDEN) : false);
  const before = X.tr.slice(0, iHid);
  const lastShell = [...before].reverse().find((x) => x[0] === '-s' || x[0] === 'shell');
  const lastFocus = [...before].reverse().find((x) => x[0] === 'FOCUS');
  const s2open = X.dir && existsSync(join(X.dir, 'android-walk-mem-tour-s2-open.txt')) ? readFileSync(join(X.dir, 'android-walk-mem-tour-s2-open.txt'), 'utf8') : '';
  const t = {
    exit0: X.code === 0,
    statusOk: !!mt && mt.status === 'ok' && mt.pid === 4302 && mt.tap === 'photoTile' && typeof mt.note === 'string',
    stateOrder: !!mt && JSON.stringify(mt.states.map((e) => e.state)) === JSON.stringify(order),
    everyStateOk: !!mt && mt.states.every((e) => e.status === 'ok' && typeof e.note === 'string' && e.log === logs[e.state] && X.files.includes(e.log)),
    reads21: readsOk && X.files.filter((f) => /^meminfo-tour-s[0-5]t?-[123]-app\.txt$/.test(f)).length === 21 && X.files.filter((f) => /^meminfo-tour-s[0-5]t?-[123]-renderer\.txt$/.test(f)).length === 21,
    s1: !!mt && JSON.stringify(mt.s1) === JSON.stringify({ asked: 30, opened: 30 }),
    s2: !!mt && JSON.stringify(mt.s2) === JSON.stringify({ openLog: 'android-walk-mem-tour-s2-open.txt', readRows: 100, mediaThumbs: 48, pageRequests: 1, swipes: 10, viewerAsked: 10, viewerOpened: 10, gate: 'ok' }),
    openPull: /\[P1\] chat read rows=100 /.test(s2open) && /\[P1\] chat media thumbs=48 /.test(s2open),
    order: tour === want,
    hiddenAfterNotOurs: iHid > 0 && !!lastShell && lastShell[lastShell.length - 1] === 'dumpsys window | grep -e mCurrentFocus=' && !!lastFocus && lastFocus[1] === 'launcher',
    gcOnlyS0S5: X.cmds.filter((c) => c.includes('--es gc 1')).every((c) => /memtag s[05] --es gc 1$/.test(c)) && X.cmds.filter((c) => c.includes('--es gc 1')).length === 2,
    sixDoors: X.cmds.filter((c) => c.includes('--es memtag ')).length === 6,
    oneHidden: X.cmds.filter((c) => c === HIDDEN).length === 1,
    allAllowed: allowedAll(X),
    noUnknown: X.unknown.length === 0,
    noPng: noPng(X),
    flagsUntouched: !!X.run && X.run.flags && X.run.flags.ok === true && !('stop' in X.run.flags),
    focusBeforeInput: unguardedInputs(X).length === 0,
    fakeShapes: badLines(X).length === 0 && X.lines.some((l) => l.endsWith(': [WEBVIEW] WARNING [P1] shell send viewimage dt=35 (file:///android_asset/html/chat.html:123)'))
      && X.lines.some((l) => /: \[WEBVIEW\] WARNING \[P1\] shell frames-overlay-open n=[0-9]+ drop=[0-9]+ max=[0-9]+ \(file:\/\/\/android_asset\/html\/chat\.html:[0-9]+\)$/.test(l))
      && X.lines.some((l) => /: \[P1\] chat read rows=100 passes=[0-9]+ ms=[0-9]+$/.test(l)) && X.lines.some((l) => /: \[P1\] chat media thumbs=48 hit=[0-9]+ pre=[0-9]+ voice=[0-9]+ vpre=[0-9]+ held=[01] q=[0-9]+$/.test(l)),
    oneTourLine: JSON.stringify(walkLine(X).map((l) => l.replace(/ - estimate about [0-9]+ min$/, ''))) === JSON.stringify(['walk: mem-tour (one tour)']),
  };
  ok('r2 validTour (exit 0, memTour of I3, 21 reads, the order of § 4, HIDDEN after "not ours", focus "ours" right before every input, the real line shapes, "mem-tour (one tour)")', F(t).length === 0, JSON.stringify(F(t)) + ' unguarded=' + JSON.stringify(unguardedInputs(X).slice(0, 5)) + ' badLines=' + JSON.stringify(badLines(X).slice(0, 3)) + ' walk=' + JSON.stringify(walkLine(X)) + '\n      got:  ' + tour + '\n      want: ' + want + '\n' + JSON.stringify(mt).slice(0, 1500) + '\n' + X.out.slice(-1500));
}

const SHORT = { memTourOpens: 3 };
/* ───────────── r3 the photo chat without its lines (Gate 1) */
if (want('r3')) {
  const X = fakeRun('scenario-empty.json', ['-Steps', 'mem-tour'], { timing: SHORT });
  const mt = X.run && X.run.memTour;
  const s2t = tourPart(X).split(' Ds2 ')[0].split('C F56 ')[1] || '';
  const t = {
    exit0: X.code === 0,
    gateEmpty: !!mt && mt.s2 && mt.s2.gate === 'empty' && !('readRows' in mt.s2) && !('mediaThumbs' in mt.s2) && !('pageRequests' in mt.s2) && !('swipes' in mt.s2) && mt.s2.viewerOpened === 0,
    noSwipeNoTap: !X.cmds.some((c) => /^input (swipe|tap) /.test(c)),
    s2Path: s2t === 'P L P B P',
    laterStatesRan: ['s3', 's4', 's4t', 's5'].every((s) => stateOf(X, s).status === 'ok'),
    noUnknown: X.unknown.length === 0,
    focusBeforeInput: unguardedInputs(X).length === 0,
  };
  ok('r3 emptyChat (no chat read / chat media line: no swipe, no tap, gate empty)', F(t).length === 0, JSON.stringify(F(t)) + ' ' + s2t + '\n' + JSON.stringify(mt && mt.s2) + '\n' + X.out.slice(-1200));
}

/* ───────────── r4 a viewer gate that never fires (Gate 2) */
if (want('r4')) {
  const X = fakeRun('scenario-viewer-never.json', ['-Steps', 'mem-tour'], { timing: SHORT });
  const mt = X.run && X.run.memTour;
  const t = {
    exit0: X.code === 0,
    oneTap: X.cmds.filter((c) => /^input tap /.test(c)).length === 1,
    gateViewer: !!mt && mt.s2 && mt.s2.gate === 'viewer' && mt.s2.viewerOpened === 0 && mt.s2.viewerAsked === 10 && mt.s2.pageRequests === 1,
    tourGoesOn: !!mt && mt.status === 'ok' && ['s3', 's4', 's4t', 's5'].every((s) => stateOf(X, s).status === 'ok'),
    noUnknown: X.unknown.length === 0,
    focusBeforeInput: unguardedInputs(X).length === 0,
  };
  ok('r4 viewerGate (the gate never fires: ONE tap, gate viewer, the tour goes on)', F(t).length === 0, JSON.stringify(F(t)) + '\n' + JSON.stringify(mt && mt.s2) + '\n' + X.out.slice(-1200));
}

/* ───────────── r5 a pid change at a read */
if (want('r5')) {
  const X = fakeRun('scenario-pid-change.json', ['-Steps', 'mem-tour'], { timing: SHORT });
  const mt = X.run && X.run.memTour;
  const s2 = stateOf(X, 's2');
  const t = {
    exit0: X.code === 0,
    stopped: !!mt && mt.status === 'stopped' && /the tour ended in s2/.test(mt.note),
    s2Error: s2.status === 'error' && s2.reads.length === 0 && /read 1: the app process is not the process of the tour/.test(s2.note),
    laterSkipped: ['s3', 's4', 's4t', 's5'].every((s) => stateOf(X, s).status === 'skipped' && stateOf(X, s).reads.length === 0),
    earlierOk: ['s0', 's1'].every((s) => stateOf(X, s).status === 'ok'),
    noLaterInput: !tourPart(X).split(' Ds2 ')[1] || !/\b(RL|HID|H|Ds3|Ds4|Ds5g|T|S)\b/.test(tourPart(X).split(' Ds2 ')[1]),
    noUnknown: X.unknown.length === 0,
  };
  ok('r5 pidChange (the first s2 read is of another pid: the tour ends, the later states skipped)', F(t).length === 0, JSON.stringify(F(t)) + '\n' + JSON.stringify(mt).slice(0, 1200) + '\n' + tourPart(X).slice(-200));
}

/* ───────────── r6 -Calibrate */
if (want('r6')) {
  const a = fakeRun('scenario-valid.json', ['-Steps', 'mem-tour', '-Calibrate']);
  const b = fakeRun('scenario-valid.json', ['-Steps', 'coldstart,mem-tour', '-Calibrate']);
  const t = {
    usage: a.code === 1 && /adb-walk: the step mem-tour cannot be used with -Calibrate/.test(a.out),
    noAdb: a.tr.length === 0,
    withOthers: b.code === 1 && b.tr.length === 0 && /cannot be used with -Calibrate/.test(b.out),
  };
  ok('r6 calibrate (-Calibrate with mem-tour: usage error, NO adb call)', F(t).length === 0, JSON.stringify(F(t)) + ' ' + a.out.slice(0, 300));
}

/* ───────────── r7 an old run: the base and the new driver send the same commands */
if (want('r7')) {
  const args = ['-Steps', 'coldstart,mem-home,mem-trim', '-Repeats', '2'];
  const N = fakeRun('scenario-old.json', args);
  const B = fakeRun('scenario-old.json', args, { walkText: baseWalkText, mapText: baseMapText });
  const norm = (X) => X.calls.map((x) => (x[0] === 'pull' || x[0] === 'install' ? [x[0], x[1], basename(x[2] || '')] : x)).map((x) => JSON.stringify(x));
  // re-based for tourfix: Restore-Phone (the finally of every run) sends two more commands, `rm -f` of the raw and of the candidate file, right
  // after the last `rm -f` of the log; exactly those two are taken out at exactly that place before the compare.
  const RM_LOG = JSON.stringify(['shell', 'rm -f /data/local/tmp/adbwalk-log.txt']);
  const RM_TWO = [JSON.stringify(['shell', 'rm -f /data/local/tmp/adbwalk-raw.txt']), JSON.stringify(['shell', 'rm -f /data/local/tmp/adbwalk-cand.txt'])];
  // re-based for tourfix review round 1: Invoke-Preflight sends the same two `rm -f` right before `dumpsys battery` (after Invoke-PendingRestore);
  // re-based for tourfix review round 3 (S3-4): and the `rm -f` of the log right before them; exactly those three are taken out at exactly that
  // place too.
  const BAT = JSON.stringify(['shell', 'dumpsys battery']);
  const n00 = norm(N), iBat = n00.indexOf(BAT);
  const preRm = iBat >= 3 && n00[iBat - 3] === RM_LOG && n00[iBat - 2] === RM_TWO[0] && n00[iBat - 1] === RM_TWO[1];
  const n0 = preRm ? n00.slice(0, iBat - 3).concat(n00.slice(iBat)) : n00, iLog = n0.lastIndexOf(RM_LOG);
  const twoRm = iLog >= 0 && n0[iLog + 1] === RM_TWO[0] && n0[iLog + 2] === RM_TWO[1] && n0.filter((x) => RM_TWO.includes(x)).length === 2;
  const n = twoRm ? n0.slice(0, iLog + 1).concat(n0.slice(iLog + 3)) : n0, b = norm(B);
  const firstDiff = n.findIndex((x, i) => x !== b[i]);
  const t = {
    bothExit0: N.code === 0 && B.code === 0,
    sameCommands: n.length > 30 && n.length === b.length && firstDiff < 0,
    twoFinallyRm: twoRm,
    threePreflightRm: preRm,
    noMemTour: !!N.run && !('memTour' in N.run) && !!B.run && !('memTour' in B.run),
    sameKeys: !!N.run && !!B.run && JSON.stringify(Object.keys(N.run)) === JSON.stringify(Object.keys(B.run)),
    sameWalkLine: walkLine(N).length === 1 && JSON.stringify(walkLine(N)) === JSON.stringify(walkLine(B)) && / x 2 - estimate about /.test(walkLine(N)[0]),
    noUnknown: N.unknown.length === 0 && B.unknown.length === 0,
  };
  ok('r7 oldRun (coldstart, mem-home, mem-trim x 2: the same ' + n.length + ' adb calls as the base ' + BASE_REF + ', no memTour key)', F(t).length === 0, JSON.stringify(F(t)) + ' first diff at ' + firstDiff + ': ' + n[firstDiff] + ' vs ' + b[firstDiff]);
}

/* ───────────── r8 -Flags */
if (want('r8')) {
  const FL = ['-Steps', 'mem-tour', '-Flags', 'warmidle=1,sparerearm=0,sparekeep=0,noemptydetail=0'];
  const A = fakeRun('scenario-flags-ok.json', FL, { timing: SHORT });
  const ma = A.run && A.run.memTour;
  const ta = {
    exit0: A.code === 0,
    flagsOk: !!A.run && A.run.flags.ok === true && A.run.flags.logged === 'warmidle=1 sparerearm=0 sparekeep=0 noemptydetail=0' && !('stop' in A.run.flags),
    tourOk: !!ma && ma.status === 'ok' && ma.pid === 4304 && ma.states.every((e) => e.status === 'ok' && e.reads.every((r) => r.appPid === 4304)),
    s0PullHoldsState: !!A.dir && /\[FLAGS\] warmidle=1 sparerearm=0 sparekeep=0 noemptydetail=0/.test(readFileSync(join(A.dir, 'android-walk-mem-tour-s0.txt'), 'utf8')),
    fakeShapes: badLines(A).length === 0,
  };
  ok('r8a flags (every start logs the asked state: the s0 pull proves the new process, the tour runs)', F(ta).length === 0, JSON.stringify(F(ta)) + '\n' + JSON.stringify(A.run && A.run.flags) + JSON.stringify(ma).slice(0, 600) + '\n' + A.out.slice(-1000));
  const D = fakeRun('scenario-flags-differs.json', FL, { timing: SHORT });
  const md = D.run && D.run.memTour;
  const td = {
    exit1: D.code === 1,
    stop: !!D.run && D.run.flags.stop === 'state-differs' && D.run.flags.ok === false && D.run.flags.logged === 'warmidle=0 sparerearm=0 sparekeep=0 noemptydetail=0',
    tourStopped: !!md && md.status === 'stopped' && stateOf(D, 's0').status === 'error' && stateOf(D, 's1').status === 'skipped',
    noS1Input: !D.cmds.some((c) => / --es fa /.test(c)),
  };
  ok('r8b flags (the s0 start logs another state: stop state-differs, no further input)', F(td).length === 0, JSON.stringify(F(td)) + '\n' + JSON.stringify(D.run && D.run.flags) + JSON.stringify(md).slice(0, 600) + '\n' + D.out.slice(-800));
  const L = fakeRun('scenario-flags-noline.json', FL, { timing: SHORT });
  const tl = { exit1: L.code === 1, stop: !!L.run && L.run.flags.stop === 'no-state-line', tourStopped: !!L.run && L.run.memTour && L.run.memTour.status === 'stopped' };
  ok('r8c flags (no state line in the s0 pull: stop no-state-line)', F(tl).length === 0, JSON.stringify(F(tl)) + ' ' + JSON.stringify(L.run && L.run.flags) + '\n' + L.out.slice(-600));
}

/* ───────────── r9 a foreign window after a photo tap */
if (want('r9')) {
  const X = fakeRun('scenario-foreign.json', ['-Steps', 'mem-tour'], { timing: SHORT });
  const mt = X.run && X.run.memTour;
  const s2t = tourPart(X).split('C F56 ')[1] || '';
  const t = {
    exit0: X.code === 0,
    oneTap: X.cmds.filter((c) => /^input tap /.test(c)).length === 1,
    noInputToForeign: /^P L( S)+ P T K W P$/.test(s2t.trim()),
    restartProven: X.out.split(/\r?\n/).filter((l) => l === '  restart proven: a new app process, Chats in front').length === 1
      && /the app was restarted after a tap/.test(stateOf(X, 's2').note || '') && !/not proven/.test(stateOf(X, 's2').note || ''),
    focusBeforeInput: unguardedInputs(X).length === 0,
    stopped: !!mt && mt.status === 'stopped' && mt.s2.gate === 'viewer' && stateOf(X, 's2').status === 'error' && ['s3', 's4', 's4t', 's5'].every((s) => stateOf(X, s).status === 'skipped'),
  };
  ok('r9 foreign (a foreign window after the tap: no input to it, the restart proven, the tour stopped)', F(t).length === 0, JSON.stringify(F(t)) + ' s2: ' + s2t + '\n' + JSON.stringify(mt && mt.s2) + ' ' + stateOf(X, 's2').note + '\n' + X.out.slice(-800));
}

/* ───────────── r10 HOME leaves our app in front: no HIDDEN */
if (want('r10')) {
  const X = fakeRun('scenario-front-home.json', ['-Steps', 'mem-tour'], { timing: SHORT });
  const mt = X.run && X.run.memTour;
  const t = {
    exit0: X.code === 0,
    noHidden: !X.cmds.includes(HIDDEN),
    s4tError: stateOf(X, 's4t').status === 'error' && stateOf(X, 's4t').reads.length === 0 && /no background trim sent/.test(stateOf(X, 's4t').note),
    s4AndS5Ran: stateOf(X, 's4').status === 'ok' && stateOf(X, 's5').status === 'ok',
    statusError: !!mt && mt.status === 'error',
  };
  ok('r10 frontHome (our app still in front after HOME: s4t error, NO HIDDEN trim)', F(t).length === 0, JSON.stringify(F(t)) + '\n' + JSON.stringify(mt).slice(0, 800));
  const Y = fakeRun('scenario-refuse-hidden.json', ['-Steps', 'mem-tour'], { timing: SHORT });
  const my = Y.run && Y.run.memTour;
  const t2 = {
    exit0: Y.code === 0,
    hiddenSentOnce: Y.cmds.filter((c) => c === HIDDEN).length === 1,
    s4tError: stateOf(Y, 's4t').status === 'error' && /am refused the background trim/.test(stateOf(Y, 's4t').note) && stateOf(Y, 's4t').reads.length === 0,
    s4AndS5Ran: stateOf(Y, 's4').status === 'ok' && stateOf(Y, 's5').status === 'ok' && !!my && my.status === 'error',
  };
  ok('r10b refusedHidden (am answers HIDDEN with its Error line and exit 0: s4t error with no reads, the tour goes on)', F(t2).length === 0, JSON.stringify(F(t2)) + '\n' + JSON.stringify(my).slice(0, 800));
  const Z = fakeRun('scenario-refuse-exit255.json', ['-Steps', 'mem-tour'], { timing: SHORT });
  const mz = Z.run && Z.run.memTour;
  const s4tail = tourPart(Z).split(' HID ')[1] || '';
  const t3 = {
    exit0: Z.code === 0,
    hiddenSentOnce: Z.cmds.filter((c) => c === HIDDEN).length === 1,
    s4tError: stateOf(Z, 's4t').status === 'error' && stateOf(Z, 's4t').reads.length === 0 && /the background trim failed \(exit 255\)/.test(stateOf(Z, 's4t').note || ''),
    returnAndS5: stateOf(Z, 's4').status === 'ok' && stateOf(Z, 's4').reads.length === 3 && stateOf(Z, 's5').status === 'ok' && /^Ds4 L C P Ds5g( M){6} L$/.test(s4tail.trim()),
    statusError: !!mz && mz.status === 'error',
  };
  ok('r10c refusedHidden255 (am answers HIDDEN with exit 255 and an Exception text: s4t error with no reads, the return and s5 run)', F(t3).length === 0, JSON.stringify(F(t3)) + ' tail: ' + s4tail + '\n' + JSON.stringify(mz).slice(0, 900));
}

/* ───────────── r11 the map keys */
if (want('r11')) {
  const one = (timing, drop = []) => fakeRun('scenario-valid.json', ['-Steps', 'mem-tour'], { timing, drop });
  const u1 = one({ memTourOpens: 51 }), u2 = one({ memTourViewerOpens: 0 }), u3 = one({ memTourReadGapSec: 1.5 });
  const g = one({}, ['memTourTopSwipes']);
  const old = fakeRun('scenario-old.json', ['-Steps', 'coldstart', '-Repeats', '1'], { timing: { memTourOpens: 51 } });
  const mt = g.run && g.run.memTour;
  const t = {
    opens51: u1.code === 1 && u1.tr.length === 0 && /timing\.memTourOpens is not an integer 1\.\.50/.test(u1.out),
    viewer0: u2.code === 1 && u2.tr.length === 0 && /timing\.memTourViewerOpens is not an integer 1\.\.20/.test(u2.out),
    gapNotInt: u3.code === 1 && u3.tr.length === 0 && /timing\.memTourReadGapSec is not an integer 0\.\.60/.test(u3.out),
    absentIsGap: g.code === 0 && !!mt && mt.status === 'skipped' && /no timing\.memTourTopSwipes/.test(mt.note) && mt.states.every((e) => e.status === 'skipped' && e.reads.length === 0)
      && !g.cmds.some((c) => /memtag|--es fa|am force-stop|HIDDEN|RUNNING_LOW|^input (tap|swipe)|keyevent 3/.test(c)),
    oldRunIgnoresKeys: old.code === 0 && !!old.run && !('memTour' in old.run),
  };
  ok('r11 mapUsage (a present key out of range = usage error, no adb call; an absent key = a gap, no tour command)', F(t).length === 0, JSON.stringify(F(t)) + ' ' + u1.out.slice(0, 200) + ' | ' + JSON.stringify(mt).slice(0, 300));
}

/* ───────────── r13 a focus that cannot be proven after HOME: no HIDDEN (#46 r1 S-1); the fixed reason word in the s4t note (#46 r2 T2-1) */
if (want('r13')) {
  // The scenario -> the ONE fixed word of Get-MemTourFocus in the note "... could not be proven (<word>): no background trim sent".
  const WORD = { null: 'noline', shade: 'shape', exit: 'exit', malformed: 'shape', goodmalformed: 'shape' };
  for (const v of ['null', 'shade', 'exit', 'malformed', 'goodmalformed']) {
    const X = fakeRun('scenario-focus-' + v + '.json', ['-Steps', 'mem-tour'], { timing: SHORT });
    const mt = X.run && X.run.memTour;
    const t = {
      exit0: X.code === 0,
      noHidden: !X.cmds.includes(HIDDEN) && X.tr.some((x) => x[0] === 'FOCUS' && x[1] === 'unknown-' + v),
      s4tError: stateOf(X, 's4t').status === 'error' && stateOf(X, 's4t').reads.length === 0
        && stateOf(X, 's4t').note === 'the focus after the background wait could not be proven (' + WORD[v] + '): no background trim sent',
      s4AndS5Ran: stateOf(X, 's4').status === 'ok' && stateOf(X, 's4').reads.length === 3 && stateOf(X, 's5').status === 'ok',
      statusError: !!mt && mt.status === 'error',
    };
    ok('r13 focusUnknown ' + v + ' (no proof of a foreign window after HOME: NO HIDDEN, s4t error naming "' + WORD[v] + '", s4 and s5 run)', F(t).length === 0, JSON.stringify(F(t)) + ' note=' + JSON.stringify(stateOf(X, 's4t').note) + '\n' + JSON.stringify(mt).slice(0, 900));
  }
  // A null line next to the launcher line (a second display with no focus) is skipped: the launcher line proves a foreign window.
  const X = fakeRun('scenario-focus-nullsecond.json', ['-Steps', 'mem-tour'], { timing: SHORT });
  const mt = X.run && X.run.memTour;
  const iHid = X.tr.findIndex((x) => { const y = shellOf(x); return y[0] === 'shell' && y[1] === HIDDEN; });
  const t = {
    exit0: X.code === 0,
    oneHidden: X.cmds.filter((c) => c === HIDDEN).length === 1 && iHid > 1 && X.tr[iHid - 1][0] === 'FOCUS' && X.tr[iHid - 1][1] === 'unknown-nullsecond',
    s4tOk: stateOf(X, 's4t').status === 'ok' && stateOf(X, 's4t').reads.length === 3 && stateOf(X, 's4t').note === '',
    tourOk: !!mt && mt.status === 'ok' && mt.states.every((e) => e.status === 'ok'),
  };
  ok('r13 focusNullSecond (the launcher line and a null line: the null line is skipped, a foreign window is proven, ONE HIDDEN, s4t ok)', F(t).length === 0, JSON.stringify(F(t)) + ' note=' + JSON.stringify(stateOf(X, 's4t').note) + '\n' + JSON.stringify(mt).slice(0, 900));
}

/* ───────────── r14 Gate 1: rows without thumbnails and thumbnails without rows (#46 r1 T-2) */
if (want('r14')) {
  for (const [sc, rows, thumbs] of [['scenario-thumbs0.json', 100, 0], ['scenario-rows0.json', 0, 48]]) {
    const X = fakeRun(sc, ['-Steps', 'mem-tour'], { timing: SHORT });
    const mt = X.run && X.run.memTour;
    const t = {
      exit0: X.code === 0,
      gateEmpty: !!mt && !!mt.s2 && mt.s2.gate === 'empty' && mt.s2.readRows === rows && mt.s2.mediaThumbs === thumbs && !('swipes' in mt.s2) && !('pageRequests' in mt.s2) && mt.s2.viewerOpened === 0,
      noSwipeNoTap: !X.cmds.some((c) => /^input (swipe|tap) /.test(c)),
      laterStatesRan: ['s3', 's4', 's4t', 's5'].every((s) => stateOf(X, s).status === 'ok'),
    };
    ok('r14 gate1 rows=' + rows + ' thumbs=' + thumbs + ' (gate empty, no swipe, no tap)', F(t).length === 0, JSON.stringify(F(t)) + '\n' + JSON.stringify(mt && mt.s2));
  }
}

/* ───────────── r15 no page request (#46 r1 T-2) */
if (want('r15')) {
  const X = fakeRun('scenario-nopage.json', ['-Steps', 'mem-tour'], { timing: { memTourOpens: 3, historyMaxSwipes: 5 } });
  const mt = X.run && X.run.memTour;
  const t = {
    exit0: X.code === 0,
    gateNopage: !!mt && !!mt.s2 && mt.s2.gate === 'nopage' && mt.s2.swipes === 5 && mt.s2.pageRequests === 0 && mt.s2.viewerOpened === 0 && /gate nopage/.test(stateOf(X, 's2').note || ''),
    fiveSwipesNoTap: X.cmds.filter((c) => /^input swipe /.test(c)).length === 5 && !X.cmds.some((c) => /^input tap /.test(c)),
    laterStatesRan: ['s3', 's4', 's4t', 's5'].every((s) => stateOf(X, s).status === 'ok'),
    focusBeforeInput: unguardedInputs(X).length === 0,
  };
  ok('r15 nopage (no page request within historyMaxSwipes: gate nopage, no tap)', F(t).length === 0, JSON.stringify(F(t)) + '\n' + JSON.stringify(mt && mt.s2));
}

/* ───────────── r16 a failed S1 chat check sends no BACK (#46 r1 T-2) */
if (want('r16')) {
  const X = fakeRun('scenario-s1-foreign.json', ['-Steps', 'mem-tour'], { timing: SHORT });
  const mt = X.run && X.run.memTour;
  const tp = tourPart(X), a = tp.indexOf(' L C F ') + 3, b = tp.indexOf(' Ds1 ');
  const s1t = a > 2 && b > a ? tp.slice(a, b) : '';
  const t = {
    exit0: X.code === 0,
    s1Counts: !!mt && JSON.stringify(mt.s1) === JSON.stringify({ asked: 3, opened: 2 }) && stateOf(X, 's1').status === 'ok' && (stateOf(X, 's1').note || '').split(', ').includes('open 2: no BACK at the check (one recovery BACK only when our app is in front)'),   // #46 r2 T2-3: the note says what Invoke-EnsureHome does
    noBackRecoverByAmStart: s1t === 'C F P B F W F P B',
    tourGoesOn: ['s2', 's3', 's4', 's4t', 's5'].every((s) => stateOf(X, s).status === 'ok'),
    focusBeforeInput: unguardedInputs(X).length === 0,
  };
  ok('r16 s1Fail (the 2nd chat check fails: no BACK, the recovery am start, opened 2 of 3)', F(t).length === 0, JSON.stringify(F(t)) + ' s1: ' + s1t + '\n' + JSON.stringify(mt && mt.s1) + ' ' + stateOf(X, 's1').note);
}

/* ───────────── r17 -Flags and a pid change at a later read (#46 r1 T-2) */
if (want('r17')) {
  const X = fakeRun('scenario-flags-pid.json', ['-Steps', 'mem-tour', '-Flags', 'warmidle=1,sparerearm=0,sparekeep=0,noemptydetail=0'], { timing: SHORT });
  const mt = X.run && X.run.memTour;
  const after = tourPart(X).split(' Ds2 ')[1] || '';
  const t = {
    exit1: X.code === 1,
    stop: !!X.run && X.run.flags && X.run.flags.stop === 'unproven-process' && X.run.flags.ok === false,
    tourStopped: !!mt && mt.status === 'stopped' && stateOf(X, 's2').status === 'error' && /the app process is not the proven process/.test(stateOf(X, 's2').note || '')
      && ['s3', 's4', 's4t', 's5'].every((s) => stateOf(X, s).status === 'skipped'),
    noLaterInput: !/\b(RL|HID|H|Ds3|Ds4|Ds5g|T|S|B)\b/.test(after),
  };
  ok('r17 flagsPid (-Flags, the pid changes at the first s2 read: exit 1, flags.stop unproven-process, the tour stopped)', F(t).length === 0, JSON.stringify(F(t)) + ' after: ' + after + '\n' + JSON.stringify(X.run && X.run.flags) + JSON.stringify(mt).slice(0, 800));
}

/* ───────────── r18 a failed app meminfo read ENDS the tour (#46 r1 T-5) */
if (want('r18')) {
  const X = fakeRun('scenario-meminfo-fail.json', ['-Steps', 'mem-tour'], { timing: SHORT });
  const mt = X.run && X.run.memTour;
  const after = tourPart(X).split(' Ds1 ')[1] || '';
  const t = {
    exit0: X.code === 0,
    stopped: !!mt && mt.status === 'stopped' && /the tour ended in s1/.test(mt.note),
    s1Error: stateOf(X, 's1').status === 'error' && /read 1: dumpsys meminfo [0-9]+ gave no MEMINFO/.test(stateOf(X, 's1').note || '') && !stateOf(X, 's1').log,
    laterSkipped: ['s2', 's3', 's4', 's4t', 's5'].every((s) => stateOf(X, s).status === 'skipped' && stateOf(X, s).reads.length === 0),
    noLaterTourCmd: after.trim() === 'M' && !X.cmds.some((c) => c.includes('memtag s2') || c === HIDDEN || / RUNNING_LOW$/.test(c)),
  };
  ok('r18 meminfoFail (the first s1 app read gives no MEMINFO: s1 error, the tour ENDS, s2 .. s5 skipped)', F(t).length === 0, JSON.stringify(F(t)) + ' after: ' + after + '\n' + JSON.stringify(mt).slice(0, 900));
}

/* ───────────── r19 the s4 return answered "brought to the front" (#46 r1 N-3) */
if (want('r19')) {
  const X = fakeRun('scenario-brought-front.json', ['-Steps', 'mem-tour'], { timing: SHORT });
  const mt = X.run && X.run.memTour;
  const n4 = stateOf(X, 's4').note || '';
  const pull = X.dir && existsSync(join(X.dir, 'android-walk-mem-tour-s4.txt')) ? readFileSync(join(X.dir, 'android-walk-mem-tour-s4.txt'), 'utf8') : '';
  const t = {
    exit0: X.code === 0,
    noFailure: !!mt && mt.status === 'ok' && stateOf(X, 's4').status === 'ok' && stateOf(X, 's5').status === 'ok',
    fixedNote: n4.includes('am: task brought to the front (the s4 dev line in the s4 pull shows whether the extra arrived)') && !/intent not delivered/.test(JSON.stringify(mt)),
    devLineInPull: /\[P1\] mem tag=s4 /.test(pull),
  };
  ok('r19 broughtFront (the s4 return answered "brought to the front": no failure, the fixed s4 note, never "intent not delivered")', F(t).length === 0, JSON.stringify(F(t)) + ' s4 note: ' + n4);
}

/* ───────────── r12 the REAL parser behind the same fake tour */
if (want('r12')) {
  const parserText = readFileSync(PARSER, 'utf8');
  const sum = (X) => (X.dir && existsSync(join(X.dir, 'summary.md')) ? readFileSync(join(X.dir, 'summary.md'), 'utf8') : '');
  const row = (text, a, b) => text.split('\n').find((l) => l.includes(a) && l.includes(b)) || '';
  const hasNum = (l) => /\d/.test(l.split('|').slice(3).join('|')) && !/not valid/i.test(l);
  const V = fakeRun('scenario-valid.json', ['-Steps', 'mem-tour'], { parserText });
  const sv = sum(V), rPss = row(sv, 'mem-tour s0', 'Unknown Pss'), rView = row(sv, 'mem-tour s2', 'viewer opens');
  const tv = {
    exit0: V.code === 0,
    tourValid: /^Tour: VALID\s*$/m.test(sv),
    s0PssNumber: !!rPss && hasNum(rPss),
    s2ViewerNumber: !!rView && hasNum(rView),
    noPng: noPng(V),
  };
  ok('r12a realParser valid (exit 0, "Tour: VALID", the s0 Unknown Pss and the s2 viewer opens rows hold numbers)', F(tv).length === 0, JSON.stringify(F(tv)) + '\n' + rPss + '\n' + rView + '\n' + sv.slice(0, 1500) + '\n' + V.out.slice(-800));
  const E = fakeRun('scenario-empty.json', ['-Steps', 'mem-tour'], { timing: SHORT, parserText });
  const se = sum(E), eNv = row(se, 'mem-tour s2', 'Unknown Pss');
  const te = {
    exit2: E.code === 2,
    notValid: /^Tour: NOT VALID/m.test(se),
    reasonNoReadRows: /^Tour: NOT VALID.*s2 gate: no read rows/im.test(se),
    reasonNoThumbs: /^Tour: NOT VALID.*s2 gate: no media thumbs/im.test(se),
    s2PssNotValid: /not valid/i.test(eNv),
  };
  ok('r12b realParser emptyChat (exit 2, "Tour: NOT VALID" with the reason of the empty photo chat: no read rows, no media thumbs; the s2 Unknown Pss row says "not valid")', F(te).length === 0, JSON.stringify(F(te)) + '\n' + eNv + '\n' + se.slice(0, 1500) + '\n' + E.out.slice(-800));
  const W = fakeRun('scenario-viewer-never.json', ['-Steps', 'mem-tour'], { timing: SHORT, parserText });
  const sw = sum(W);
  const tw = {
    exit2: W.code === 2,
    notValid: /^Tour: NOT VALID/m.test(sw),
    namesViewer: /^Tour: NOT VALID.*viewer/im.test(sw),
  };
  ok('r12c realParser viewerNever (exit 2, "Tour: NOT VALID" naming the viewer)', F(tw).length === 0, JSON.stringify(F(tw)) + '\n' + sw.slice(0, 1500) + '\n' + W.out.slice(-800));
}

const fails = results.filter(([, v]) => !v).length;
console.log('\nb-walk-run: ' + (results.length - fails) + ' / ' + results.length + ' ok' + (fails ? ' — ' + fails + ' FAIL' : ''));
process.exit(fails ? 1 : 0);
