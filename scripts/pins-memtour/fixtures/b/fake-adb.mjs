/* memtour · B — a SYNTHETIC fake adb for scripts/pins-memtour/b-walk-run.mjs (by hand; never a phone). The walk calls it through the test
 * hook ADBWALK_ADB (a small launcher written by the run pin). One process per adb call: the phone state lives in FAKEADB_STATE (JSON), every
 * argv is appended to FAKEADB_TRACE (one JSON array per line), the behaviour comes from FAKEADB_SCENARIO (one of scenario-*.json here).
 * The app is a little state machine: screen none | home | chat | chat56 | viewer | bg | foreign, one app pid, the DOTNET lines since the
 * last logcat -c. Every line and number is invented (date 12-01, pids 43xx / 23456); the meminfo answers use the Android 14
 * dumpsys meminfo <pid> layout with invented numbers (meminfo-app.txt, meminfo-renderer.txt). A command it does not know is answered
 * with exit 1 and traced as ["UNKNOWN", cmd]. The log lines have the shapes the app writes (#46 r1 N-2): the C# P1Perf lines
 * `[P1] chat read rows= passes= ms=` (Spixi/Utils/PhotoOpenRules.cs readBody), `[P1] chat media thumbs= hit= pre= voice= vpre= held= q=`
 * (mediaBody), `[P1] boot hold ms= why=`, `[P1] mem tag=...`; the shell lines arrive through the WebView console route as
 * `[WEBVIEW] WARNING [P1] shell ... (file:///android_asset/html/<shell>.html:<line>)` (WebViewRenderer.cs OnConsoleMessage; p1.js p1Sent /
 * p1Shown: `shell send <verb> dt=`, `shell <what> first=`, `shell frames-<what> n= drop= max=`). Every line logged is also appended to
 * FAKEADB_LINES (when set), and the filtered pull applies the command's own grep -E pattern (the walk's $script:LogRe), as the phone does.
 * Batch tourfix: the tour pull command (contract docs/contract-tourfix.md I1, one `shell` argument that starts with `p=<digits>; `) is known
 * when it equals, as a whole string, the command rebuilt here from its pid, its N and its own grep -a -E pattern (tourCmd below: the umask,
 * the EXIT trap and the HUP / PIPE trap, both greps with -a, each stage wrapped in sh -c 'sleep 0.05; exec "$0" "$@"'; any other `p=` text is
 * UNKNOWN). The three stages run on the fake's state: raw = the DOTNET lines of that pid since the last logcat -c (the phone file
 * FAKEADB_PHONE-raw.txt), the prefilter keeps the lines that hold one of the six literals (-cand.txt), the filter keeps those its pattern
 * passes (written to the phone log); the command's own rm -f removes raw and cand; the answer is `tourpull a b c r k t0 t1 t2 t3` (a = 0,
 * b / c = 0 when the stage kept a line, else 1; t = a rising phone clock in ns). Each grep stage models toybox grep's binary check (it reads
 * a FILE): without -a, a NUL in the first 256 bytes of its input turns each matching line into `Binary file <phone path> matches`; with -a
 * (the stage text holds `grep -a `) there is no check. Scenario field `tourPull` (optional; absent = every pull ok): an object keyed by the
 * tour pull index (1, 2, ... in call order) with any of { a, b, c } (the exit code reported for that stage), k (the candidate count
 * reported), `emptyLog: true` (the phone log is empty whatever c says), `pullFail: true` (the next adb pull of the phone log fails),
 * `answer: "garbage"` (the answer line is not readable), `sleepSec` (the fake writes raw and cand, saves its state, sleeps that long and
 * exits WITHOUT writing the state again: the walk's local limit ends the call), `nulRaw: true` (a line with a NUL and no literal first in
 * raw), `nulCand: true` (three lines with no literal, then a [P1] line with a NUL, which the filter refuses: raw is clean in its first 256
 * bytes, the NUL line is the first candidate), `binaryCheck: true` (both greps
 * run the binary check although the command has -a: the answer of a grep that ran it), `noDashA: true` (a toybox without -a: both greps
 * print nothing and exit 2) or `refusedLine: true` (the first line of the phone log gets " X" at its end: a line the walk's pattern
 * refuses) or `pullDir: true` (round 3: the next adb pull of the phone log exits 0 but leaves an empty directory at the local target, so the
 * walk's read of the pulled file throws). The old pull command and every old answer are unchanged;
 * `rm -f` of the raw / cand file removes only that file (`rm -f` of the shot or the log removes both, as before). */
import { readFileSync, writeFileSync, appendFileSync, existsSync, copyFileSync, unlinkSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const S = JSON.parse(readFileSync(process.env.FAKEADB_SCENARIO, 'utf8'));
const stF = process.env.FAKEADB_STATE;
const PHONE_SHOT = process.env.FAKEADB_PHONE + '-shot.png', PHONE_LOG = process.env.FAKEADB_PHONE + '-log.txt';
const PHONE_RAW = process.env.FAKEADB_PHONE + '-raw.txt', PHONE_CAND = process.env.FAKEADB_PHONE + '-cand.txt';
const st = existsSync(stF) ? JSON.parse(readFileSync(stF, 'utf8'))
  : { pid: S.startRunning === false ? null : 4301, nextPid: 4302, screen: S.startRunning === false ? 'none' : 'home', prev: 'home', lines: [], swipes: 0, t: 0, tags: [] };
let a = process.argv.slice(2);
appendFileSync(process.env.FAKEADB_TRACE, JSON.stringify(a) + '\n');
if (a[0] === '-s') a = a.slice(2);
const out = (t, code = 0, e = '') => { writeFileSync(stF, JSON.stringify(st)); process.stdout.write(t); if (e) process.stderr.write(e); process.exit(code); };
const PKG = 'com.ixilabs.spixi.dev';
const COMP = PKG + '/crc64e0b33a801f5f9986.MainActivity';
const RENDERER = 23456;

// The dev-seed address of index i (Spixi/Utils/SDevSeed.cs addressFor), so the fake knows which fa intent opens Seed 56.
const b58 = (bytes) => {
  const al = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let n = BigInt('0x' + Buffer.from(bytes).toString('hex')); let s = '';
  while (n > 0n) { s = al[Number(n % 58n)] + s; n /= 58n; }
  for (const b of bytes) { if (b === 0) s = '1' + s; else break; }
  return s;
};
const seedAddr = (i) => {
  const raw = Buffer.concat([Buffer.from([0]), createHash('sha256').update('spixi-dev-seed:' + i).digest()]);
  const ck = createHash('sha512').update(createHash('sha512').update(raw).digest()).digest().subarray(0, 3);
  return b58(Buffer.concat([raw, ck]));
};

const stamp = () => { st.t++; const s = String(10 + Math.floor(st.t / 60)).padStart(2, '0') + ':' + String(st.t % 60).padStart(2, '0'); return { a: '12-01 10:' + s + '.400', b: '12-01 10:' + s + '.4000' }; };
const log = (body, pid = st.pid) => {
  if (pid == null) return;
  const t = stamp(); const line = t.a + '  ' + pid + '  ' + (pid + 19) + ' I DOTNET  : ' + t.b + '|info|1: ' + body;
  st.lines.push({ pid, line });
  if (process.env.FAKEADB_LINES) appendFileSync(process.env.FAKEADB_LINES, line + '\n');
};
// A shell (JavaScript) line through the WebView console route: console.warn -> "[WEBVIEW] WARNING <msg> (<source>:<line>)".
const wv = (body, shell = 'chat', ln = 123) => log('[WEBVIEW] WARNING [P1] ' + body + ' (file:///android_asset/html/' + shell + '.html:' + ln + ')');
const front = () => ['home', 'chat', 'chat56', 'viewer'].includes(st.screen);
st.mem = st.mem || 0; st.fa = st.fa || 0;
const boot = () => {
  st.pid = st.nextPid++; st.screen = 'home'; st.swipes = 0;
  log('Starting Spixi 0.9.30-fake (dev)'); log('[P1] boot hold ms=1 why=cap'); wv('shell boot home load=812', 'home', 83);
  // -Flags scenarios: the state line of the k-th start (the last entry repeats; '' = no state line).
  if (S.flagsLines) { const fl = S.flagsLines[Math.min(st.boots || 0, S.flagsLines.length - 1)]; if (fl) log('[FLAGS] ' + fl); }
  st.boots = (st.boots || 0) + 1;
};
// am start of our component over a foreign window (a dialog of another app) brings our task back: Chats.
const toFront = () => { if (st.pid == null) boot(); else if (st.screen === 'bg' || st.screen === 'none') st.screen = st.prev || 'home'; else if (st.screen === 'foreign') st.screen = 'home'; };
const amOut = (extra = '') => 'Starting: Intent { cmp=' + COMP + extra + ' }\n';

if (a[0] === 'start-server') out('');
if (a[0] === 'devices') out('List of devices attached\nFAKESERIAL0001\tdevice\n\n');
if (a[0] === 'pull') {
  const src = a[1] === '/data/local/tmp/adbwalk-shot.png' ? PHONE_SHOT : a[1] === '/data/local/tmp/adbwalk-log.txt' ? PHONE_LOG : null;
  if (src === PHONE_LOG && st.pullFail) { st.pullFail = false; out('adb: error: failed to copy\n', 1); }
  if (src === PHONE_LOG && st.pullDir && existsSync(src)) { st.pullDir = false; mkdirSync(a[2]); out('1 file pulled'); }
  if (src && existsSync(src)) { copyFileSync(src, a[2]); out('1 file pulled'); }
  out('', 1);
}
if (a[0] !== 'shell') out('', 1);
const c = a[1];
const LOGCMD = 'logcat -d -v threadtime -s DOTNET:I';

if (c === 'pidof ' + PKG) out(st.pid ? st.pid + '\n' : '', st.pid ? 0 : 1);
if (c === 'logcat -c') { st.lines = []; out(''); }
if (c.startsWith(LOGCMD + ' | grep -c -e ')) {
  const pats = c.slice((LOGCMD + ' | grep -c ').length).split(/ ?-e /).filter(Boolean).map((p) => new RegExp(p.replace(/\./g, '.')));
  out(st.lines.filter((l) => pats.some((p) => p.test(l.line))).length + '\n');
}
if (c.startsWith('logcat -d --pid=')) {
  const p = Number(/^logcat -d --pid=([0-9]+) /.exec(c)[1]);
  // The phone's grep -E with the walk's own pattern (the text between "grep -E '" and "' > "); no pattern = no filter.
  const g = /\| grep -E '(.*)' > \/data\/local\/tmp\/adbwalk-log\.txt$/.exec(c);
  const re = g ? new RegExp(g[1]) : null;
  const mine = st.lines.filter((l) => l.pid === p && (!re || re.test(l.line))).map((l) => l.line + '\n').join('');
  writeFileSync(PHONE_LOG, mine); out('', mine ? 0 : 1);
}
// tourfix: the two phone files of the tour pull, each removed alone; the old rm commands as before (both the shot and the log).
if (c === 'rm -f /data/local/tmp/adbwalk-raw.txt' || c === 'rm -f /data/local/tmp/adbwalk-cand.txt') { try { unlinkSync(c.endsWith('raw.txt') ? PHONE_RAW : PHONE_CAND); } catch { /* none */ } out(''); }
if (c.startsWith('rm -f ')) { for (const f of [PHONE_SHOT, PHONE_LOG]) { try { unlinkSync(f); } catch { /* none */ } } out(''); }
// tourfix: the tour pull command (contract I1), rebuilt from its pid, N and grep -E pattern and compared as a whole string.
const RAWP = '/data/local/tmp/adbwalk-raw.txt', CANDP = '/data/local/tmp/adbwalk-cand.txt', LOGP = '/data/local/tmp/adbwalk-log.txt';
const SIX = ['[P1]', '[CDPERF]', 'Starting Spixi ', 'Network client connected to ', 'Received Hello: Node version ', '[FLAGS] warmidle='];
const WRAP = `sh -c 'sleep 0.05; exec "$0" "$@"'`;   // the wrap of each stage (exec keeps the pid)
const tourCmd = (pid, n, re) => 'p=' + pid + "; umask 077; trap 'rm -f " + RAWP + ' ' + CANDP + "' EXIT; trap 'exit 129' HUP PIPE; t0=$(date +%s%N); timeout -s 9 " + n + ' ' + WRAP
  + ' logcat -d --pid=$p -v threadtime -s DOTNET:I > ' + RAWP + '; a=$?; t1=$(date +%s%N); timeout -s 9 ' + n + ' ' + WRAP
  + ' grep -a -F ' + SIX.map((x) => "-e '" + x + "'").join(' ') + ' ' + RAWP + ' > ' + CANDP + '; b=$?; t2=$(date +%s%N); timeout -s 9 ' + n + ' ' + WRAP + " grep -a -E '" + re + "' " + CANDP + ' > ' + LOGP
  + '; c=$?; t3=$(date +%s%N); r=$(wc -l < ' + RAWP + '); k=$(wc -l < ' + CANDP + '); rm -f ' + RAWP + ' ' + CANDP + '; echo tourpull $a $b $c $r $k $t0 $t1 $t2 $t3';
// One grep stage of the model: the lines of `input` that `pred` keeps; without -a (or with binaryCheck) and a NUL in the first 256 bytes of
// the input, each kept line is "Binary file <path> matches" (toybox grep's binary check on a file).
const grepStage = (input, path, pred, dashA, binaryCheck) => {
  const kept = input.filter(pred);
  const bin = (!dashA || binaryCheck) && Buffer.from(input.map((l) => l + '\n').join(''), 'latin1').subarray(0, 256).includes(0);
  return bin ? kept.map(() => 'Binary file ' + path + ' matches') : kept;
};
if (c.startsWith('p=')) {
  const h = /^p=([0-9]{1,9}); umask 077; trap '[^']*' EXIT; trap 'exit 129' HUP PIPE; t0=\$\(date \+%s%N\); timeout -s 9 ([0-9]{1,3}) /.exec(c);
  const g = /; timeout -s 9 [0-9]{1,3} sh -c 'sleep 0\.05; exec "\$0" "\$@"' grep -a -E '(.*)' \/data\/local\/tmp\/adbwalk-cand\.txt > /.exec(c);
  if (h && g && c === tourCmd(h[1], h[2], g[1])) {
    const p = Number(h[1]), re = new RegExp(g[1]);
    st.tourN = (st.tourN || 0) + 1;
    const ov = (S.tourPull && S.tourPull[String(st.tourN)]) || {};
    const raw = st.lines.filter((l) => l.pid === p).map((l) => l.line);
    const nulHead = '12-01 10:00:00.400  ' + p + '  ' + (p + 19) + ' I DOTNET  : 12-01 10:00:00.4000|info|1: ';
    // nulCand: three lines with no literal (more than 256 bytes: raw stays clean there), then the [P1] line with the NUL (the first candidate).
    if (ov.nulCand) raw.unshift(nulHead + 'Contact update for some address', nulHead + 'Contact update for some address', nulHead + 'Contact update for some address', nulHead + '[P1] chat \u0000 nul');
    if (ov.nulRaw) raw.unshift(nulHead + 'Contact \u0000 nul');
    const aF = c.includes(' grep -a -F '), aE = c.includes(' grep -a -E ');
    const cand = ov.noDashA ? [] : grepStage(raw, RAWP, (l) => SIX.some((x) => l.includes(x)), aF, ov.binaryCheck);
    let keep = ov.noDashA ? [] : grepStage(cand, CANDP, (l) => re.test(l), aE, ov.binaryCheck);
    if (ov.refusedLine && keep.length) keep = [keep[0] + ' X', ...keep.slice(1)];
    const txt = (xs) => xs.map((l) => l + '\n').join('');
    writeFileSync(PHONE_RAW, txt(raw)); writeFileSync(PHONE_CAND, txt(cand)); writeFileSync(PHONE_LOG, txt(keep));
    if (ov.sleepSec) {   // the phone is still at work: raw and cand stay; the walk's local limit ends this call (no state write after the sleep)
      writeFileSync(stF, JSON.stringify(st));
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ov.sleepSec * 1000);
      process.exit(0);
    }
    for (const f of [PHONE_RAW, PHONE_CAND]) { try { unlinkSync(f); } catch { /* none */ } }
    const ex = { a: 0, b: ov.noDashA ? 2 : cand.length ? 0 : 1, c: ov.noDashA ? 2 : keep.length ? 0 : 1, k: cand.length };
    for (const k of ['a', 'b', 'c', 'k']) if (k in ov) ex[k] = ov[k];
    if (ov.emptyLog) writeFileSync(PHONE_LOG, '');   // the phone log is empty although the answer says c = 0
    if (ov.pullFail) st.pullFail = true;             // the next pull of the phone log fails
    if (ov.pullDir) st.pullDir = true;               // the next pull of the phone log leaves a directory at the local target
    const t0 = 1764583200000000000n + BigInt(st.tourN) * 10000000000n, t1 = t0 + 12000000n, t2 = t1 + 3000000n, t3 = t2 + 40000000n;
    if (ov.answer === 'garbage') out('tourpull x\n');
    out(['tourpull', ex.a, ex.b, ex.c, raw.length, ex.k, t0, t1, t2, t3].join(' ') + '\n');
  }
}
if (c === 'am force-stop ' + PKG) { st.pid = null; st.screen = 'none'; out(''); }
if (c === 'am start -W -n ' + COMP || c === 'am start -n ' + COMP) {
  const cold = st.pid == null; toFront();
  out(amOut() + 'Status: ok\nLaunchState: ' + (cold ? 'COLD' : 'WARM') + '\nActivity: ' + COMP + '\nTotalTime: 900\nWaitTime: 910\nComplete\n');
}
let m = /^am start -n [^ ]+ --es fa ([1-9A-HJ-NP-Za-km-z]{30,60})$/.exec(c);
if (m) {
  toFront();
  st.fa++;
  if (S.s1ForeignOpen && st.fa === S.s1ForeignOpen && m[1] !== seedAddr(55)) {
    // A dialog of another app takes the focus over the chat open (the chat check must fail, no BACK, the recovery am start).
    st.screen = 'foreign';
    out(amOut(' (has extras)') + 'Warning: Activity not started, intent has been delivered to currently running top-most instance.\n');
  }
  if (m[1] === seedAddr(55)) {
    st.screen = 'chat56'; st.swipes = 0;
    if (S.photoChat !== 'empty') log('[P1] chat read rows=' + (S.photoRows ?? 100) + ' passes=1 ms=40');
    if (S.photoChat !== 'empty') log('[P1] chat media thumbs=' + (S.photoThumbs ?? 48) + ' hit=0 pre=0 voice=0 vpre=0 held=0 q=0');
  } else st.screen = 'chat';
  out(amOut(' (has extras)') + 'Warning: Activity not started, intent has been delivered to currently running top-most instance.\n');
}
m = /^am start -n [^ ]+ --es memtag (s[0-5])( --es gc 1)?$/.exec(c);
if (m) {
  st.tags.push(m[1] + (m[2] ? '+gc' : ''));
  const wasBg = st.screen === 'bg';
  toFront();
  log('[P1] mem tag=' + m[1] + ' up=' + st.t + ' gc0=3 gc1=1 heapkb=12000 allockb=50000 commitkb=30000 fragkb=1000 wv=1 jheapkb=8000');
  if (S.pidChangeAfterTag === m[1]) { st.pid = st.nextPid++; st.screen = 'home'; log('Starting Spixi 0.9.30-fake (dev)'); }
  // MainActivity is SingleInstance: am may answer "brought to the front" for the task in the background although OnNewIntent ran.
  if (S.broughtToFront && wasBg) out(amOut(' (has extras)') + 'Warning: Activity not started, its current task has been brought to the front\n');
  out(amOut(' (has extras)') + 'Warning: Activity not started, intent has been delivered to currently running top-most instance.\n');
}
m = /^am start -n [^ ]+ --es perfb1flags (.*)$/.exec(c);
if (m) { boot(); log('[FLAGS] perfb1 extra stored'); out(amOut(' (has extras)')); }
if (c === 'am send-trim-memory ' + PKG + ' HIDDEN' && S.refuseHidden === 'exit255') out('', 255, "Exception occurred while executing 'send-trim-memory':\njava.lang.IllegalArgumentException: Unable to set a background trim level on a foreground process\n");
if (c === 'am send-trim-memory ' + PKG + ' HIDDEN' && S.refuseHidden) out('Error: Unable to set a background trim level on a foreground process\n');
if (c === 'am send-trim-memory ' + PKG + ' RUNNING_LOW' || c === 'am send-trim-memory ' + PKG + ' HIDDEN') out('');
if (c === 'input keyevent 3') { if (front()) st.prev = st.screen; st.screen = S.stayFrontOnHome ? st.screen : 'bg'; out(''); }
if (c === 'input keyevent 4') {
  if (st.screen === 'viewer') { st.screen = 'chat56'; wv('shell overlay-close first=12', 'chat', 96); wv('shell frames-overlay-close n=9 drop=0 max=16', 'chat', 104); }
  else if (st.screen === 'chat' || st.screen === 'chat56') st.screen = 'home';
  else if (st.screen === 'home') { st.prev = 'home'; st.screen = 'bg'; }
  out('');
}
if (/^input swipe [0-9 ]+$/.test(c)) {
  if (st.screen === 'chat56') { st.swipes++; if (st.swipes === (S.pageAfterSwipes ?? 2)) wv('shell send loadmore dt=-1', 'chat', 113); }
  out('');
}
if (/^input tap [0-9]+ [0-9]+$/.test(c)) {
  if (st.screen === 'chat56') {
    if (S.tapForeign) st.screen = 'foreign';
    else if (S.viewerGate !== 'never') { st.screen = 'viewer'; wv('shell send viewimage dt=35', 'chat', 123); wv('shell overlay-open first=31', 'chat', 96); wv('shell frames-overlay-open n=14 drop=0 max=17', 'chat', 104); }
  }
  out('');
}
if (c === 'screencap -p /data/local/tmp/adbwalk-shot.png') {
  // A PNG signature and an IHDR of 1080 x 2400 (Get-PngSize reads only that), then the marker the patched Test-Screen of the run pin reads.
  const head = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 4, 56, 0, 0, 9, 96, 8, 6, 0, 0, 0]);
  const scr = st.screen === 'chat56' ? 'chat' : st.screen;
  writeFileSync(PHONE_SHOT, Buffer.concat([head, Buffer.from('FAKESCREEN:' + scr + ';')]));
  out('');
}
if (c === 'dumpsys window | grep -e mCurrentFocus=') {
  // The answer kind is traced too, so the run pin can prove that the HIDDEN trim followed an answer "not ours".
  // bgFocus (the app in the background): an answer that cannot prove a foreign window: null, the shade, a non-zero exit, a malformed line,
  // a good line next to a malformed one; or one that does: the launcher line next to a null line (nullsecond).
  const bf = st.screen === 'bg' ? S.bgFocus : null;
  appendFileSync(process.env.FAKEADB_TRACE, JSON.stringify(['FOCUS', front() ? 'ours' : bf ? 'unknown-' + bf : st.screen === 'foreign' ? 'foreign' : 'launcher']) + '\n');
  if (bf === 'null') out('  mCurrentFocus=null\n');
  if (bf === 'shade') out('  mCurrentFocus=Window{1a2b3e u0 NotificationShade}\n');
  if (bf === 'exit') out('', 1);
  if (bf === 'malformed') out('  mCurrentFocus=Window{zz9 u0 com.android.launcher3/com.android.launcher3.uioverrides.QuickstepLauncher}\n');
  // #46 r2 T2-1: a second display with no focus (a null line next to the launcher line) proves a foreign window; a good line next to a
  // malformed one does not.
  if (bf === 'nullsecond') out('  mCurrentFocus=Window{1a2b3d u0 com.android.launcher3/com.android.launcher3.uioverrides.QuickstepLauncher}\n  mCurrentFocus=null\n');
  if (bf === 'goodmalformed') out('  mCurrentFocus=Window{1a2b3d u0 com.android.launcher3/com.android.launcher3.uioverrides.QuickstepLauncher}\n  mCurrentFocus=Window{zz9 u0 com.android.launcher3/com.android.launcher3.uioverrides.QuickstepLauncher}\n');
  if (front()) out('  mCurrentFocus=Window{8db8463 u0 ' + COMP + '}\n');
  if (st.screen === 'foreign') out('  mCurrentFocus=Window{1a2b3c u0 android/com.android.internal.app.ChooserActivity}\n');
  out('  mCurrentFocus=Window{1a2b3d u0 com.android.launcher3/com.android.launcher3.uioverrides.QuickstepLauncher}\n');
}
if (c === 'ps -A | grep -e sandboxed') out(st.pid ? 'u0_i12        ' + RENDERER + '   600 1234567  98765 0                   0 S com.google.android.webview:sandboxed_process0:org.chromium.content.app.SandboxedProcessService0:0\n' : '', st.pid ? 0 : 1);
if (c === 'dumpsys activity services ' + PKG) {
  out(st.pid ? 'ACTIVITY MANAGER SERVICES (dumpsys activity services)\n  User 0 active services:\n  * ServiceRecord{5e6f7a8 u0 ' + PKG + '/org.chromium.content.app.SandboxedProcessService0:0}\n    app=ProcessRecord{9a8b7c6 ' + RENDERER + ':com.google.android.webview:sandboxed_process0:org.chromium.content.app.SandboxedProcessService0:0/u0i12}\n' : '  (nothing)\n');
}
m = /^dumpsys meminfo ([0-9]+)$/.exec(c);
if (m) {
  const p = Number(m[1]);
  if (p === st.pid) { st.mem++; if (st.mem === S.meminfoFailAt) out('No process found for: ' + p + '\n'); }
  if (p === st.pid) out(readFileSync(join(here, 'meminfo-app.txt'), 'utf8').replace('{PID}', String(p)));
  if (p === RENDERER && st.pid) out(readFileSync(join(here, 'meminfo-renderer.txt'), 'utf8').replace('{PID}', String(p)));
  out('No process found for: ' + p + '\n');
}
if (c === 'date +%m-%dT%H:%M:%S.%N' || /^date \+%m-%dT%H:%M:%S\.%N; /.test(c)) {
  if (c.includes('; am start -W -n ' + COMP)) { const cold = st.pid == null; toFront(); out('12-01T10:00:00.123456789\n' + amOut() + 'Status: ok\nLaunchState: ' + (cold ? 'COLD' : 'WARM') + '\nTotalTime: 900\nWaitTime: 910\nComplete\n'); }
  out('12-01T10:00:00.123456789\n');
}
if (c === 'getprop ro.product.model') out('SM-A528B\n');
if (c === 'getprop ro.build.version.release') out('14\n');
if (c === 'getprop ro.build.version.sdk') out('34\n');
if (c === 'dumpsys battery') out('Current Battery Service state:\n  level: 90\n');
if (c === 'pm path ' + PKG) out('package:/data/app/x/base.apk\n');
if (c.startsWith('cmd package resolve-activity')) out('priority=0 preferredOrder=0\n' + COMP + '\n');
if (c.startsWith('dumpsys package ' + PKG + ' | grep')) out('    versionCode=1 minSdk=21\n    versionName=0.0.0-fake\n    lastUpdateTime=2026-12-01 09:00:00\n');
if (c === 'wm size') out('Physical size: 1080x2400\n');
if (c === 'wm density') out('Physical density: 420\n');
if (c === 'dumpsys display | grep -i -e framerate') out('renderFrameRate 120.0\n');
if (c === 'settings get global stay_on_while_plugged_in') out('0\n');
if (c === 'settings get global zen_mode') out('1\n');
if (c === 'dumpsys power | grep -e mWakefulness=') out('  mWakefulness=Awake\n');
if (c.startsWith('dumpsys window | grep -e mDreamingLockscreen=')) out('mDreamingLockscreen=false\n');
if (c === 'dumpsys activity activities | grep -e mKeyguardShowing=') out('mKeyguardShowing=false\n');
if (/^(logcat -G 16M$|svc power stayon usb$|input keyevent KEYCODE_WAKEUP$|wm dismiss-keyguard$|settings put global stay_on_while_plugged_in )/.test(c)) out('');
appendFileSync(process.env.FAKEADB_TRACE, JSON.stringify(['UNKNOWN', c]) + '\n');
out('fake: unknown command\n', 1);
