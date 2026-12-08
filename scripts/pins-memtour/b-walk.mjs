/* ==== memtour · B — the opt-in walk step mem-tour of scripts/device/adb-walk.ps1 and its map keys in scripts/device/a52s.json
 * (contract docs/contract-memtour.md item B: § 4 the step, I2 the intent extras, I3 run.json and the files, I4 the map keys).
 *
 * LIMITS (#1735, stated in the FIRST version). Pure node: CI has no PowerShell step, so every key is a SOURCE pin on the script text
 * (the <# #> header and whole-line comments dropped; a line is compared as its trimmed text; function bodies are cut by brace matching)
 * plus the BEHAVIOUR of what can run in JavaScript: the two new allowlist patterns are expanded with the pinned package and run as
 * JavaScript regexes (PowerShell \z -> $). A source pin does NOT prove that PowerShell runs the statements in this order, that a gate
 * fails closed at run time, that the fake-adb trace has the order of § 4, or that the script runs on Windows PowerShell 5.1: the order
 * and the gates are the job of the BY-HAND runner scripts/pins-memtour/b-walk-run.mjs (pwsh 7.4.6 + a fake adb); nothing here or there ran
 * on Windows PowerShell 5.1 or on a phone. NOT caught: a change inside a helper that is not in b8's list; a call of a new function from
 * an unexpected place that b3 / b4 do not name; a statement moved between two places with the same neighbours; text built at run time
 * from pieces that this pin reads as separate literals (b4 reads the literal text only).
 *   b1 allowlist   — $script:ShellAllow = the 31 entries of the base e3d69266 (SHA-256 of the entry lines) + EXACTLY the two new lines;
 *                    PipedCmds, Test-ShellAllowed, Assert-AdbCommand, Get-LogPullCmd, Test-LocalPullTarget and the LogRe line are
 *                    byte-identical to the base (SHA-256); in JavaScript the two new patterns accept the 12 memtag shapes and the HIDDEN
 *                    trim and refuse the near misses (s6, S1, gc 0, gc before memtag, ;rm, --ez, another package, other trim levels)
 *   b2 hiddenTrim  — the HIDDEN trim is sent at ONE place, Invoke-MemTourS4, in the else branch of `if ($fc -cne 'foreign') {` right after
 *                    `$fc = Get-MemTourFocus` (nothing is sent in the then branch), after the s4 reads and before the s4 return, under the
 *                    comment that says so; Get-MemTourFocus (the focus read, #46 r1 S-1: 'foreign' or ONE fixed reason word, the null lines
 *                    skipped, #46 r2 T2-1) is held line by line and the s4t note names its word (FOCUS_NOTE); s4t is set ok only
 *                    in the branch after a trim with exit 0 and no Exception / Error text (T-1); HOME comes right after Assert-AppFront
 *                    (N-1); RUNNING_LOW is sent only by Invoke-MemPhase and Invoke-MemTourS3 (the foreground trims)
 *   b3 memtag      — the word memtag appears in the code only in the allowlist line and in Get-MemTourDoorCmd, whose six return lines
 *                    carry the literal tags s0 .. s5 (gc 1 only with s0 and s5); Get-MemTourDoorCmd is called only by Invoke-MemTourDoor,
 *                    and Invoke-MemTourDoor only with the literal tag of each state, once, from that state's function
 *   b4 noForbidden — the new functions hold no uninstall, pm clear, rm -r, rm -f, input text, reboot, root, su, settings put, svc, kill,
 *                    install, Invoke-Adb / Invoke-Native; every line of them that sends a command (Invoke-Shell / Invoke-ShellReq) is
 *                    one of a fixed list
 *   b5 optIn       — mem-tour is in AllSteps and OptInSteps right after mem-photos and right before coldstart-watch; the DefaultSteps
 *                    rule is unchanged (so it is never a default); Invoke-Walk dispatches it; -Calibrate with mem-tour is a usage error
 *                    placed before the map is read and before the pre-flight (before any adb command); Get-StepGap names its needs
 *   b6 runJson     — the field names of I3 (memTour: status, note, pid, tap, states, s1, s2; a state: state, status, note, log, reads; a
 *                    read: n, appPid, appFile, rendererPid, rendererFile; s1: asked, opened; s2: openLog, readRows, mediaThumbs,
 *                    pageRequests, swipes, viewerAsked, viewerOpened, gate), the state list in its order, the file names; Save-RunJson
 *                    writes memTour only when the tour started
 *   b7 map         — a52s.json timing has the seven keys of I4 with their values (60, 5, 10, 60, 30, 10, 8), no taps.memPhotoTile, and
 *                    every other value equal to the base map (SHA-256 of the canonical JSON); the ranges of the keys in the script
 *   b8 helpers     — the helpers the step reuses are byte-identical to the base (SHA-256): Invoke-FileShot, Invoke-FileReset, Find-Renderer,
 *                    Save-Meminfo, Save-Log, Wait-FileGate, Test-AppFront, Invoke-EnsureHome, Reset-AppToChats, Get-FlagStates, Stop-Flags,
 *                    Test-ApkName
 *   b9 definitions — each new function is defined exactly once (names ignore case)
 *   b10 ps51       — the script is ASCII with no BOM, and the new functions use none of ?? ?. && || -AsHashtable -Parallel
 *                    GetRelativePath -AsByteStream (Windows PowerShell 5.1 runs the walk; text only: it does not prove 5.1 parses it)
 * Deliberate breaks (#802): the builder's report, one one-token mutation per key in a full copy of the tree.
 * Re-based for tourfix (contract docs/contract-tourfix.md; after a look at `git diff e2cc4ca9 -- scripts/device/`): b1 admits EXACTLY the
 *   batch's two allowlist additions — the ShellAllow line `'^rm -f /data/local/tmp/adbwalk-(raw|cand)\.txt\z'` (once, right after the old
 *   rm line; 33 -> 34) and the `p=` branch of Test-ShellAllowed (TOURFIX_SA_BRANCH: exactly these 8 statements, right after the
 *   printable-ASCII check; without them the function hashes to the base again); b7 admits the three new timing keys memTourPullSec 45,
 *   memTourPartOpens 8, memTourPartViewer 4 and their ranges (5..300, 1..50, 1..20) appended to MemTourKeys. Every other check of b1 and b7
 *   is unchanged; the tour pull itself is pinned by scripts/pins-tourfix/a-pull.mjs. */
import { createHash } from 'node:crypto';

const sha = (x) => createHash('sha256').update(x).digest('hex');
const code = (t) => t.replace(/<#[\s\S]*?#>/g, '').split('\n').filter((l) => !/^\s*#/.test(l)).join('\n');
const psMatch = (t, from) => {   // the first {...} at/after `from`; skips '..' (''), ".." (` and ""), here-strings, <# #>, #
  const o = t.indexOf('{', from); if (o < 0) return null;
  let d = 0, k = o;
  while (k < t.length) {
    const c = t[k], n = t[k + 1];
    if (c === '<' && n === '#') { const e = t.indexOf('#>', k + 2); if (e < 0) return null; k = e + 2; continue; }
    if (c === '#') { const e = t.indexOf('\n', k); if (e < 0) return null; k = e; continue; }
    if (c === '@' && (n === "'" || n === '"') && /^[ \t]*\n/.test(t.slice(k + 2, k + 6))) { const e = t.indexOf('\n' + n + '@', k + 2); if (e < 0) return null; k = e + 3; continue; }
    if (c === "'") { k++; while (k < t.length) { if (t[k] === "'") { if (t[k + 1] === "'") { k += 2; continue; } break; } k++; } k++; continue; }
    if (c === '"') { k++; while (k < t.length) { if (t[k] === '`') { k += 2; continue; } if (t[k] === '"') { if (t[k + 1] === '"') { k += 2; continue; } break; } k++; } k++; continue; }
    if (c === '`') { k += 2; continue; }
    if (c === '{') d++; else if (c === '}' && --d === 0) return t.slice(o, k + 1);
    k++;
  }
  return null;
};
const fnPS = (t, name) => { const m = new RegExp('^function ' + name.replace(/[\\^$.*+?()[\]{}|-]/g, '\\$&') + '\\b', 'm').exec(t); return m ? (psMatch(t, m.index) || '') : ''; };
const lines = (t) => t.split('\n').map((l) => l.trim()).filter(Boolean);
const countOf = (t, s) => t.split(s).length - 1;
const defs = (t, n) => (t.match(new RegExp('^function ' + n.replace(/[\\^$.*+?()[\]{}|-]/g, '\\$&') + '\\b', 'gmi')) || []).length;

const PKG = 'com.ixilabs.spixi.dev';
const COMP = PKG + '/crc64e0b33a801f5f9986.MainActivity';
// SHA-256 at the base e3d69266 (trimmed, non-empty lines of the brace-matched body, comments dropped).
export const BASE_SHA = {
  'Test-ShellAllowed': '1645be543b1068a00d68c9ad40ca27a9ea225a66684e84b687764f21f22f58f5',
  'Assert-AdbCommand': '6907f808b2b25b6d46feb2973ad67a10649c48b724df88a17ebb69cf548e3ca6',
  'Get-LogPullCmd': '11401bdd230fe9d0245955048f6d99162e4a75fb17b2646b4f8d89fb7dcc56e1',
  'Test-LocalPullTarget': '5e7530be71bd6891ea4d8af5d4b29c9db88a428e96e7b5bb193c411053b07668',
  'Test-ApkName': '9ea3ef1682273d6089cde882c98d1fbeb46f435e1ad249996a1127b0c1d7d556',
  'Invoke-FileShot': 'd83c6fa809657089c4cc0891fba848ba7a1723d272fd7bea907a3ddaf27a15a9',
  'Invoke-FileReset': '19fbc7f9194ae92b1a852445769781b5c83db461f803130a840c4fd767ec0e1c',
  'Find-Renderer': 'a189b0d92320e940530607ad071b48c322d01f771b02eca5fdccd6e26b03565f',
  'Save-Meminfo': 'caba61fe977672151225527b1a5effe342a4ae8d3818c36f2ace19c01cc29376',
  'Save-Log': 'fa18a650472b10cf3be9f0b1f782b7ca4c25db63bffaa0cdd5710075dc6d37d3',
  'Wait-FileGate': '4c6876a8ecbb86924bb5285496f3644a31ebe15db00ac9022de2a53781ff785e',
  'Test-AppFront': 'e2ecce44ac0e903a622fb2a3ef57fa22b197792581ba1aafcf5bb80618a4bf9c',
  'Invoke-EnsureHome': '3b00a059b0ba586e7a831f637e1876fb660258212dbb9a86af5b3670ca8cff2c',
  'Reset-AppToChats': '8d4d9e7dc5a54cb5dde128c8a2fc8ed9519366a79f603ef177d6b9140760a60c',
  'Get-FlagStates': '3db0a48518a87dfe92113211630b2eddd1e97822731ea5fa8049580d8ab8529c',
  'Stop-Flags': 'e7300a2a58f27d38f54aca22d2b19aee9f371b9846e35eef5a5ae13be1fcb574',
};
export const BASE_PIPED_SHA = '8b71f3ef2eeaabfa1eda70b74f4d7029bdca737cb029f80d1256e89aa02895e8';        // the $script:PipedCmds = @( ... ) block
export const BASE_SHELLALLOW_ENTRIES_SHA = '7aa7f5fedf053c9c82f311f2710d40d5cfca84ea4ae11bfc0f4322ea5e2efa5e';   // the 31 entry lines, trailing comma cut
export const BASE_LOGRE_SHA = '496b7254ecc65bd682a6981ef64d24a12010deb4e29fa828f7612a814b2f1251';
export const BASE_MAP_SHA = '13f8ebaecd223737d2a0833ab531e0126c6fd7416c5da2100a11709f7d41ae40';           // JSON.stringify(JSON.parse(a52s.json)) at the base
export const NEW_ALLOW = [
  "('^am start -n ' + $ce + ' --es memtag s[0-5]( --es gc 1)?\\z')",
  "('^am send-trim-memory ' + $pe + ' HIDDEN\\z')",
];
// Re-based for tourfix: the ONE new ShellAllow line (the cleanup of the two tour pull files) and the `p=` branch of Test-ShellAllowed, by exact text.
export const TOURFIX_ALLOW = ["'^rm -f /data/local/tmp/adbwalk-(raw|cand)\\.txt\\z'"];
export const TOURFIX_SA_BRANCH = [
  "if ($Cmd.StartsWith('p=', [System.StringComparison]::Ordinal)) {", "if ($Cmd -cmatch '^p=([0-9]{1,9}); ') {", '$tp = Get-TourPullCmd $Matches[1]',
  'if (-not $tp) { return $false }', 'return (Test-Ordinal $Cmd $tp)', '}', 'return $false', '}',
];
// re-based by walkauto: the batch's shapes, word for word. ShellAllow gains EXACTLY these two lines (the screen read of the auto cards and its cleanup, right
// after the tourfix rm line), PipedCmds gains EXACTLY the four count polls of the state lines, Test-ShellAllowed's LogPull branch is the base's one-line
// `if ($rest -cmatch ...) { return (Test-Ordinal $Cmd (Get-LogPullCmd $Matches[1])) }` written over four lines that also accept Get-AutoPullCmd of the
// same pid, Assert-AdbCommand's pull line is the base's one `$ok = (...Test-LocalPullTarget $A[2])` as the else of one new if for the ui file. Each is
// put back to its base text before the base hash is compared (the rule "the base, byte for byte, but for the named additions" holds; BASE_* unchanged).
// walkauto round 2 (after a look at the diff): + exactly ONE more ShellAllow line, the piece `'^umask 077\z'` (the screen read is ONE command `umask 077; rm -f <ui file>; uiautomator dump <ui file>`, the Developer-page screenshot `umask 077; screencap -p <shot>`; each piece must pass its own line, so umask is allowed only as the exact word pair `umask 077`), right after the ui rm line and before the pidof line: 36 -> 37.
export const WALKAUTO_ALLOW = ["'^uiautomator dump /data/local/tmp/adbwalk-ui\\.xml\\z'", "'^rm -f /data/local/tmp/adbwalk-ui\\.xml\\z'", "'^umask 077\\z'"];
export const WALKAUTO_PIPED = ["$script:FramePoll['autostart'],", "$script:FramePoll['autoword'],", "$script:FramePoll['automediaword'],", "$script:FramePoll['automemlean'],"];
export const WALKAUTO_SA_NEW = ["if ($rest -cmatch '^([0-9]{1,9}) ') {", '$pullPid = $Matches[1]', 'return ((Test-Ordinal $Cmd (Get-LogPullCmd $pullPid)) -or (Test-Ordinal $Cmd (Get-AutoPullCmd $pullPid)))', '}'];
export const WALKAUTO_SA_BASE = ["if ($rest -cmatch '^([0-9]{1,9}) ') { return (Test-Ordinal $Cmd (Get-LogPullCmd $Matches[1])) }"];
export const WALKAUTO_AA_NEW = ["if (Test-Ordinal $A[1] $script:PhoneUi) { $ok = ($A.Count -eq 3 -and (Test-UiPullTarget $A[2])) }", 'else { $ok = ($A.Count -eq 3 -and $known -and (Test-LocalPullTarget $A[2])) }'];
export const WALKAUTO_AA_BASE = ['$ok = ($A.Count -eq 3 -and $known -and (Test-LocalPullTarget $A[2]))'];
export const TOURFIX_SA_AFTER = "if ($Cmd -cmatch '[^\\x20-\\x7E]') { return $false }";
export const NEW_FNS = ['Get-MemTourTapName', 'Get-MemTourDoorCmd', 'Get-MemTourStepsText', 'Get-MemTourFocus', 'New-MemTour', 'Get-MemTourDoc', 'Add-MemTourNote', 'Get-MemTourEstimateSec',
  'Invoke-MemTourShot', 'Stop-MemTourFlags', 'Assert-MemTourPid', 'Invoke-MemTourReads', 'Invoke-MemTourPull', 'Invoke-MemTourDoor', 'Invoke-MemTourFa',
  'Invoke-MemTourHome', 'Stop-MemTourUnproven', 'Invoke-MemTourS0', 'Invoke-MemTourS1', 'Read-MemTourOpenLog', 'Invoke-MemTourTop', 'Invoke-MemTourViewer',
  'Invoke-MemTourChatHome', 'Invoke-MemTourS2', 'Invoke-MemTourS3', 'Invoke-MemTourS4', 'Invoke-MemTourS5', 'Invoke-MemTourState', 'Invoke-MemTourStep'];
// Every line of the new functions that sends a command (b4), as trimmed text.
export const SEND_LINES = [
  "$r = Invoke-Shell (Get-MemTourDoorCmd $Tag) 60",
  "$r = Invoke-Shell ('am start -n ' + $script:Comp + ' --es fa ' + $addr)",
  "$before = @(Get-Pids (Invoke-Shell ('pidof ' + $script:Pkg)).StdOut)",
  "[void](Invoke-ShellReq 'logcat -c')",
  "[void](Invoke-Shell ('am force-stop ' + $script:Pkg))",
  "[void](Invoke-Shell ('am start -W -n ' + $script:Comp) 60)",
  "$after = @(Get-Pids (Invoke-Shell ('pidof ' + $script:Pkg)).StdOut)",
  "[void](Invoke-ShellReq (Get-SwipeText 'historyOlder'))",
  "[void](Invoke-ShellReq (Get-TapText $tap))",
  "[void](Invoke-ShellReq ('am send-trim-memory ' + $script:Pkg + ' RUNNING_LOW'))",
  "[void](Invoke-ShellReq 'input keyevent 3')",
  "$tr = Invoke-Shell ('am send-trim-memory ' + $script:Pkg + ' HIDDEN')",
  "$r = Invoke-Shell 'dumpsys window | grep -e mCurrentFocus='",
];
// #46 r1 S-1: the tri-state focus read of the background trim, every code line (trimmed) of its body.
export const FOCUS_LINES = [   // #46 r2 T2-1: the null lines are skipped; ONE fixed reason word per answer that is not 'foreign'
  "$r = Invoke-Shell 'dumpsys window | grep -e mCurrentFocus='",
  "if ($r.TimedOut) { return 'timeout' }", "if ($r.ExitCode -ne 0) { return 'exit' }",
  "$re = '^mCurrentFocus=Window\\{[0-9a-f]{1,16} u[0-9]{1,3} ([A-Za-z0-9_.]{1,200})/[A-Za-z0-9_.]{1,200}\\}\\z'",
  '$seen = 0', '$ours = $false', 'foreach ($l in (Split-Lines $r.StdOut)) {', '$t = Get-Clean $l', 'if (-not $t) { continue }',
  "if ($t -ceq 'mCurrentFocus=null') { continue }",
  "if (-not ($t -cmatch $re)) { return 'shape' }", '$seen++', 'if (Test-Ordinal $Matches[1] $script:Pkg) { $ours = $true }', '}',
  "if ($seen -eq 0) { return 'noline' }", "if ($ours) { return 'ours' }", "return 'foreign'",
];
// #46 r2 T2-1: the s4t note of a focus that is not 'foreign' and not 'ours' names the fixed word of Get-MemTourFocus (never phone text).
export const FOCUS_NOTE = "else { Add-MemTourNote $Tt ('the focus after the background wait could not be proven (' + $fc + '): no background trim sent') }";

export default async function (h) {
  const { ok, root, readFileSync, join } = h;
  const rawFile = (f) => readFileSync(join(root, f), 'utf8');
  const RAWD = rawFile('scripts/device/adb-walk.ps1').replace(/\r\n/g, '\n');
  const D = code(RAWD);
  const fn = (n) => fnPS(D, n), rfn = (n) => fnPS(RAWD, n);
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const has = (t, s) => t.includes(s);
  const shaFn = (n) => sha(lines(fn(n)).join('\n'));
  // re-based for tourfix: Test-ShellAllowed = the base + exactly the 8 statements of the `p=` branch right after the printable-ASCII check (else '' = red)
  const saBase = () => { const l = lines(fn('Test-ShellAllowed')); const k = l.indexOf(TOURFIX_SA_AFTER);
    if (k < 0 || l.filter((x) => x === TOURFIX_SA_AFTER).length !== 1 || JSON.stringify(l.slice(k + 1, k + 1 + TOURFIX_SA_BRANCH.length)) !== JSON.stringify(TOURFIX_SA_BRANCH)) return '';
    return sha(l.slice(0, k + 1).concat(l.slice(k + 1 + TOURFIX_SA_BRANCH.length)).join('\n')); };
  // re-based by walkauto: put the named additions of a function back to the base text (each exactly once, else '' = red), then hash
  const unSplice = (l, nw, bs) => { const k = l.findIndex((x, i) => JSON.stringify(l.slice(i, i + nw.length)) === JSON.stringify(nw));
    if (k < 0 || l.filter((x, i) => JSON.stringify(l.slice(i, i + nw.length)) === JSON.stringify(nw)).length !== 1) return null; return l.slice(0, k).concat(bs, l.slice(k + nw.length)); };
  const saBaseWA = () => { const l = lines(fn('Test-ShellAllowed')); const k = l.indexOf(TOURFIX_SA_AFTER);
    if (k < 0 || l.filter((x) => x === TOURFIX_SA_AFTER).length !== 1 || JSON.stringify(l.slice(k + 1, k + 1 + TOURFIX_SA_BRANCH.length)) !== JSON.stringify(TOURFIX_SA_BRANCH)) return '';
    const u = unSplice(l.slice(0, k + 1).concat(l.slice(k + 1 + TOURFIX_SA_BRANCH.length)), WALKAUTO_SA_NEW, WALKAUTO_SA_BASE); return u ? sha(u.join('\n')) : ''; };
  const aaBaseWA = () => { const u = unSplice(lines(fn('Assert-AdbCommand')), WALKAUTO_AA_NEW, WALKAUTO_AA_BASE); return u ? sha(u.join('\n')) : ''; };
  const DL = lines(D);
  const NEWBODY = NEW_FNS.map(fn).join('\n');

  /* ── b1 · the allowlist delta ── */
  const allow = fn('Initialize-Allowlist');
  const iP = allow.indexOf('$script:PipedCmds = @(');
  const piped = iP < 0 ? '' : allow.slice(iP, allow.indexOf('$pe = ', iP));
  const iS = allow.indexOf('$script:ShellAllow = @(');
  const saLines = iS < 0 ? [] : lines(allow.slice(iS)).slice(1, -2).map((x) => x.replace(/,$/, ''));
  const oldEntries = saLines.filter((x) => !NEW_ALLOW.includes(x) && !TOURFIX_ALLOW.includes(x) && !WALKAUTO_ALLOW.includes(x));
  const expand = (line) => {   // the PowerShell entry -> a JavaScript regex (the escaped package, \z -> $)
    const pe = PKG.replace(/[\\^$.*+?()[\]{}|-]/g, '\\$&'), ce = pe + '/[A-Za-z0-9_.]+';
    const parts = line.replace(/^\(|\)$/g, '').split(' + ').map((p) => (p === '$ce' ? ce : p === '$pe' ? pe : p.replace(/^'|'$/g, '')));
    return new RegExp(parts.join('').replace(/\\z$/, '$'));
  };
  const reTag = saLines.includes(NEW_ALLOW[0]) ? expand(NEW_ALLOW[0]) : /(?!)/;
  const reHid = saLines.includes(NEW_ALLOW[1]) ? expand(NEW_ALLOW[1]) : /(?!)/;
  const goodTag = []; for (const s of ['s0', 's1', 's2', 's3', 's4', 's5']) { goodTag.push('am start -n ' + COMP + ' --es memtag ' + s, 'am start -n ' + COMP + ' --es memtag ' + s + ' --es gc 1'); }
  const badTag = ['s6', 'S1', 's1 --es gc 0', 's1 --es gc 2', 's1 --ez gc true', 's10', 'tick', 's', 's1 --es gc 1 --es gc 1', 's1;rm -f x', 's1 --es fa 1AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA']
    .map((x) => 'am start -n ' + COMP + ' --es memtag ' + x)
    .concat(['am start -n ' + COMP + ' --es gc 1 --es memtag s1', 'am start -n com.ixilabs.spixi/x.Main --es memtag s1', 'am start -W -n ' + COMP + ' --es memtag s1', 'am start -n ' + COMP + '  --es memtag s1']);
  const badHid = ['COMPLETE', 'BACKGROUND', 'MODERATE', 'RUNNING_LOW', 'RUNNING_CRITICAL', 'hidden', ' HIDDEN', 'HIDDENX'].map((x) => 'am send-trim-memory ' + PKG + ' ' + x).concat(['am send-trim-memory com.ixilabs.spixi HIDDEN']);
  const jsBad = [...goodTag.filter((c) => !reTag.test(c)), ...badTag.filter((c) => reTag.test(c) || reHid.test(c)), ...(reHid.test('am send-trim-memory ' + PKG + ' HIDDEN') ? [] : ['HIDDEN refused']), ...badHid.filter((c) => reHid.test(c) || reTag.test(c))];
  const b1 = {
    twoNewOnce: NEW_ALLOW.every((x) => saLines.filter((y) => y === x).length === 1) && saLines.length === 37,   // re-based for tourfix: 33 -> 34 (tourfixRm); re-based by walkauto: 34 -> 37 (walkautoUi: the screen read, its rm line and the `umask 077` piece, held by text below)
    tourfixRm: saLines.filter((y) => y === TOURFIX_ALLOW[0]).length === 1 && saLines[saLines.indexOf(TOURFIX_ALLOW[0]) - 1] === "'^rm -f /data/local/tmp/adbwalk-(shot\\.png|log\\.txt)\\z'",
    walkautoUi: WALKAUTO_ALLOW.every((x) => saLines.filter((y) => y === x).length === 1) && saLines.indexOf(WALKAUTO_ALLOW[0]) === saLines.indexOf(TOURFIX_ALLOW[0]) + 1 && saLines.indexOf(WALKAUTO_ALLOW[1]) === saLines.indexOf(WALKAUTO_ALLOW[0]) + 1 && saLines.indexOf(WALKAUTO_ALLOW[2]) === saLines.indexOf(WALKAUTO_ALLOW[1]) + 1,   // re-based by walkauto
    oldEntriesFrozen: oldEntries.length === 31 && sha(oldEntries.join('\n')) === BASE_SHELLALLOW_ENTRIES_SHA,
    pipedFrozen: WALKAUTO_PIPED.every((x) => lines(piped).filter((y) => y === x).length === 1) && sha(lines(piped).filter((x) => !WALKAUTO_PIPED.includes(x)).join('\n')) === BASE_PIPED_SHA,   // re-based by walkauto: minus exactly the four count polls of WALKAUTO_PIPED
    checkersFrozen: ['Get-LogPullCmd', 'Test-LocalPullTarget'].every((n) => fn(n).length > 0 && shaFn(n) === BASE_SHA[n]) && aaBaseWA() === BASE_SHA['Assert-AdbCommand'] && saBaseWA() === BASE_SHA['Test-ShellAllowed'],   // re-based by walkauto: Assert-AdbCommand and Test-ShellAllowed with the named walkauto lines (WALKAUTO_AA_NEW, WALKAUTO_SA_NEW) put back to the base text   // re-based for tourfix: Test-ShellAllowed without the `p=` branch
    logReFrozen: DL.filter((l) => l.startsWith('$script:LogRe ')).length === 1 && sha(DL.filter((l) => l.startsWith('$script:LogRe ')).join('\n')) === BASE_LOGRE_SHA,
    peCe: has(allow, "$pe = [regex]::Escape($script:Pkg)\n") && has(allow, "$ce = $pe + '/[A-Za-z0-9_.]+'\n"),
    jsBehaviour: jsBad.length === 0,
  };
  ok(F(b1).length === 0,
    '★ memtour B (b1 allowlist): ShellAllow = the 31 entries of the base e3d69266 + EXACTLY the two new lines (memtag s[0-5] with an optional " --es gc 1", the HIDDEN trim of the pinned package) + (re-based for tourfix) the rm line of the two tour pull files right after the old rm line; PipedCmds, Test-ShellAllowed (but for the 8 statements of the tourfix `p=` branch right after the printable-ASCII check), Assert-AdbCommand, Get-LogPullCmd, Test-LocalPullTarget and $script:LogRe are byte-identical to the base; run in JavaScript the new patterns accept the 12 memtag shapes and HIDDEN and refuse s6, S1, gc 0, gc before memtag, ;rm, --ez, another package and the other trim levels — failing: ' + JSON.stringify(F(b1)) + ' ' + JSON.stringify(jsBad));

  /* ── b2 · the HIDDEN trim only behind "our app is NOT in front" ── */
  const s4 = fn('Invoke-MemTourS4'), s4raw = rfn('Invoke-MemTourS4');
  const HID = "$tr = Invoke-Shell ('am send-trim-memory ' + $script:Pkg + ' HIDDEN')";
  const RL = "[void](Invoke-ShellReq ('am send-trim-memory ' + $script:Pkg + ' RUNNING_LOW'))";
  const IFF = "if ($fc -cne 'foreign') {";
  const iIf = s4.indexOf(IFF), iElse = s4.indexOf('} else {', iIf), iHid = s4.indexOf(HID);
  const thenPart = iIf < 0 || iElse < 0 ? 'x' : s4.slice(iIf, iElse);
  const L4 = lines(s4);
  const FAIL_EXIT = "if ($tr.ExitCode -ne 0 -or $tr.TimedOut) { $Tt.Status = 'error'; Add-MemTourNote $Tt ('the background trim failed (exit ' + $tr.ExitCode + ')') }";
  const FAIL_TEXT = "elseif ($ta -match 'Exception' -or $ta -match 'Error') { $Tt.Status = 'error'; Add-MemTourNote $Tt 'am refused the background trim' }";
  const iOk = s4.indexOf("$Tt.Status = 'ok'"), iTt = s4.indexOf('Invoke-MemTourReads $Tt');
  const b2 = {
    hiddenOnce: countOf(D, ' HIDDEN') === 2 && countOf(D, HID) === 1 && countOf(s4, HID) === 1,
    elseOfFront: iIf > 0 && iElse > iIf && iHid > iElse && L4.filter((l) => l === IFF).length === 1 && L4[L4.indexOf(IFF) - 1] === '$fc = Get-MemTourFocus'
      && countOf(D, 'Get-MemTourFocus') === 2 && !/Invoke-Shell/.test(thenPart) && /\$Tt\.Status = 'error'/.test(thenPart) && !/Test-AppFront/.test(s4.slice(0, iHid)),
    focusHeld: JSON.stringify(lines(fn('Get-MemTourFocus')).slice(1, -1)) === JSON.stringify(FOCUS_LINES),
    focusWordNote: L4.filter((l) => l === FOCUS_NOTE).length === 1 && L4[L4.indexOf(FOCUS_NOTE) - 1] === "if ($fc -ceq 'ours') { Add-MemTourNote $Tt 'our app is in front after the background wait: no background trim sent' }" && countOf(D, '$fc') === 4,
    refusalSeen: L4.includes("$ta = [string]$tr.StdOut + \"`n\" + [string]$tr.StdErr") && L4[L4.indexOf(HID) + 2] === FAIL_EXIT && L4[L4.indexOf(HID) + 3] === FAIL_TEXT
      && L4[L4.indexOf(HID) + 4] === 'else {' && L4[L4.indexOf(HID) + 5] === "$Tt.Status = 'ok'",
    okOnlyAfterTrim: countOf(D, "$Tt.Status = 'ok'") === 1 && iOk > iHid && iTt > iOk,
    homeAfterFocus: L4[L4.indexOf("[void](Invoke-ShellReq 'input keyevent 3')") - 1] === 'Assert-AppFront',
    afterReadsBeforeReturn: iHid > s4.indexOf('Invoke-MemTourReads $St') && s4.indexOf('Invoke-MemTourReads $St') > s4.indexOf("[void](Invoke-ShellReq 'input keyevent 3')") && iHid < s4.indexOf("Invoke-MemTourDoor $St 's4'"),
    commentSaysSo: has(s4raw, '# HIDDEN tells the app that its UI is hidden: it is sent ONLY after Get-MemTourFocus PROVED a window of another app in front'),
    runningLowTwo: countOf(D, RL) === 2 && countOf(fn('Invoke-MemPhase'), RL) === 1 && countOf(fn('Invoke-MemTourS3'), RL) === 1,
  };
  ok(F(b2).length === 0,
    '★ memtour B (b2 hiddenTrim): am send-trim-memory <pkg> HIDDEN is sent at ONE place, Invoke-MemTourS4, in the else branch of `if ($fc -cne \'foreign\') {` right after `$fc = Get-MemTourFocus` (the then branch sends nothing and makes s4t an error), after the s4 reads and before the s4 return, under a comment that says so; Get-MemTourFocus is held line by line (foreign only on a well-formed line of another package after exit 0, the null lines skipped; any other answer ONE fixed word that the s4t note names); s4t is ok only after a trim with exit 0 and no Exception / Error text; HOME right after Assert-AppFront; RUNNING_LOW is sent only by Invoke-MemPhase and Invoke-MemTourS3 — failing: ' + JSON.stringify(F(b2)));

  /* ── b3 · the memtag shapes ── */
  const door = fn('Get-MemTourDoorCmd');
  const DOOR_LINES = [
    "if ($Tag -ceq 's0') { return ('am start -n ' + $script:Comp + ' --es memtag s0 --es gc 1') }",
    "if ($Tag -ceq 's1') { return ('am start -n ' + $script:Comp + ' --es memtag s1') }",
    "if ($Tag -ceq 's2') { return ('am start -n ' + $script:Comp + ' --es memtag s2') }",
    "if ($Tag -ceq 's3') { return ('am start -n ' + $script:Comp + ' --es memtag s3') }",
    "if ($Tag -ceq 's4') { return ('am start -n ' + $script:Comp + ' --es memtag s4') }",
    "if ($Tag -ceq 's5') { return ('am start -n ' + $script:Comp + ' --es memtag s5 --es gc 1') }",
    "throw 'ADBWALK-REP: no intent shape for this state'",
  ];
  const callOf = { s0: 'Invoke-MemTourS0', s1: 'Invoke-MemTourS1', s2: 'Invoke-MemTourS2', s3: 'Invoke-MemTourS3', s4: 'Invoke-MemTourS4', s5: 'Invoke-MemTourS5' };
  const b3 = {
    doorBody: JSON.stringify(lines(door).slice(1, -1)) === JSON.stringify(DOOR_LINES),
    memtagOnlyThere: countOf(D, 'memtag') === 1 + 6 && countOf(door, 'memtag') === 6 && countOf(allow, 'memtag') === 1,
    gcOnlyS0S5: countOf(D, '--es gc 1') === 1 + 2 && countOf(door, '--es gc 1') === 2,
    doorCmdCalledOnce: countOf(D, 'Get-MemTourDoorCmd') === 2 && countOf(fn('Invoke-MemTourDoor'), '(Get-MemTourDoorCmd $Tag)') === 1,
    literalTags: Object.entries(callOf).every(([t, f]) => countOf(D, "Invoke-MemTourDoor $St '" + t + "'") === 1 && countOf(fn(f), "Invoke-MemTourDoor $St '" + t + "'") === 1)
      && countOf(D, 'Invoke-MemTourDoor ') === 6 && !/Invoke-MemTourDoor \$St \$/.test(D),
  };
  ok(F(b3).length === 0,
    '★ memtour B (b3 memtag): the memtag intent is built ONLY in Get-MemTourDoorCmd, six return lines with the literal tags s0 .. s5 (gc 1 only with s0 and s5, never a variable in the command); it is called only by Invoke-MemTourDoor, which each state function calls once with its own literal tag; the word memtag is nowhere else in the code but the allowlist — failing: ' + JSON.stringify(F(b3)));

  /* ── b4 · no forbidden command in the new functions; the fixed list of send lines ── */
  const forbidden = [/uninstall/i, /pm clear/i, /rm -r/, /rm -f/, /input text/i, /reboot/i, /\broot\b/i, /\bsu\b/, /settings put/, /\bsvc\b/, /\bkill\b/i, /\binstall\b/i, /Invoke-Adb\b/, /Invoke-Native\b/];
  const hits = forbidden.filter((re) => re.test(NEWBODY)).map(String);
  const sendLines = lines(NEWBODY).filter((l) => /Invoke-Shell/.test(l));
  const strange = sendLines.filter((l) => !SEND_LINES.includes(l));
  const b4 = {
    noForbidden: hits.length === 0 && NEWBODY.length > 5000,
    fixedSendLines: strange.length === 0 && SEND_LINES.every((l) => sendLines.includes(l)),
  };
  ok(F(b4).length === 0,
    '★ memtour B (b4 noForbidden): the new mem-tour functions hold no uninstall, pm clear, rm -r, rm -f, input text, reboot, root, su, settings put, svc, kill, install, Invoke-Adb or Invoke-Native, and every line that sends a command is one of ' + SEND_LINES.length + ' fixed lines — failing: ' + JSON.stringify(F(b4)) + ' ' + JSON.stringify(hits) + ' ' + JSON.stringify(strange));

  /* ── b5 · opt-in, the dispatch, the -Calibrate refusal ── */
  const listOf = (prefix) => { const i = D.indexOf(prefix); if (i < 0) return []; const e = D.indexOf(')', i); return [...D.slice(i, e).matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]); };
  const all = listOf('$script:AllSteps = @('), optIn = listOf('$script:OptInSteps = @(');
  const adj = (l) => { const i = l.indexOf('mem-tour'); return i > 0 && l[i - 1] === 'mem-photos' && l[i + 1] === 'coldstart-watch' && l.filter((s) => s === 'mem-tour').length === 1; };
  const iBlock = D.indexOf("if ($want -contains 'mem-tour') {");
  const block = iBlock < 0 ? '' : psMatch(D, iBlock) || '';
  const b5 = {
    allSteps: adj(all),
    optInSteps: adj(optIn),
    defaultRule: DL.filter((l) => l.startsWith('$script:DefaultSteps =')).join('|') === '$script:DefaultSteps = @($script:AllSteps | Where-Object { $script:OptInSteps -cnotcontains $_ })',
    walkDispatch: countOf(fn('Invoke-Walk'), "elseif ($s -eq 'mem-tour') { Invoke-MemTourStep }") === 1 && countOf(D, 'Invoke-MemTourStep') === 2,
    calibrate: lines(block).join('|') === "{|if ($Calibrate) { Exit-Usage 'the step mem-tour cannot be used with -Calibrate' }|}",
    beforeAdb: iBlock > D.indexOf('if ($KillRenderer) { $script:StepsReq =') && iBlock < D.indexOf("$cfgPath = Join-Path $PSScriptRoot 'a52s.json'") && iBlock < D.indexOf('    Invoke-Preflight\n'),
    stepGap: has(fn('Get-StepGap'), "if ($Step -ceq 'mem-tour') { $need = @('mtime:', 'screen:home', 'screen:chat', 'screen:viewer', ('tap:' + (Get-MemTourTapName)), 'swipe:historyOlder', 'count:historyMaxSwipes') }")
      && has(fn('Get-StepGap'), "elseif ($kind -eq 'mtime') { foreach ($mk in @($script:MemTourKeys.Keys)) { if (-not $script:Tm.ContainsKey($mk)) { $gap = ('a52s.json has no timing.' + $mk); break } } }"),
    tapRule: lines(fn('Get-MemTourTapName')).join('|') === "{|if (Test-HasField (Get-Field $script:Cfg 'taps') 'memPhotoTile') { return 'memPhotoTile' }|return 'photoTile'|}",
  };
  ok(F(b5).length === 0,
    '★ memtour B (b5 optIn): mem-tour sits in AllSteps and OptInSteps right after mem-photos and right before coldstart-watch, the DefaultSteps rule (AllSteps minus OptInSteps) is unchanged, so it runs only when named in -Steps; Invoke-Walk dispatches it once; -Calibrate with mem-tour is a usage error checked before a52s.json is read and before the pre-flight; Get-StepGap needs the seven keys, home / chat / viewer, the photo tap (memPhotoTile when present, else photoTile), historyOlder and historyMaxSwipes — failing: ' + JSON.stringify(F(b5)));

  /* ── b6 · run.json and the files (I3) ── */
  const doc = fn('Get-MemTourDoc'), reads = fn('Invoke-MemTourReads');
  const b6 = {
    topKeys: ["$o = [ordered]@{ status = $t.Status; note = (Get-SafeNote ($t.Notes -join ', ')) }", "$o['pid'] = [int]$t.AppPid", "$o['tap'] = $t.Tap", "$o['states'] = $sl", "$o['s1'] = [ordered]@{ asked = [int]$t.S1['asked']; opened = [int]$t.S1['opened'] }", "$o['s2'] = $s2"].every((s) => has(doc, s)),
    stateKeys: has(doc, "$e = [ordered]@{ state = $st.Name; status = $st.Status; note = (Get-SafeNote ($st.Notes -join ', ')) }") && has(doc, "if ($st.Log) { $e['log'] = $st.Log }") && has(doc, "$e['reads'] = $st.Reads"),
    s2Keys: has(doc, "foreach ($k in @('openLog', 'readRows', 'mediaThumbs', 'pageRequests', 'swipes', 'viewerAsked', 'viewerOpened', 'gate')) {"),
    readKeys: ["$rd = [ordered]@{ n = $n; appPid = [int]$f.AppPid }", "$appFile = 'meminfo-tour-' + $St.Name + '-' + $n + '-app.txt'", "$rd['appFile'] = $appFile",
      "throw ('ADBWALK-REP: read ' + $n + ': ' + $e + ': the tour ends')",
      "$rFile = 'meminfo-tour-' + $St.Name + '-' + $n + '-renderer.txt'", "else { $rd['rendererPid'] = [int]$f.RendererPid; $rd['rendererFile'] = $rFile }", "if ($f.Confirmed -and $f.RendererPid) {", 'for ($n = 1; $n -le 3; $n++) {'].every((s) => has(reads, s)),
    states: DL.includes("$script:MemTourStates = @('s0', 's1', 's2', 's3', 's4', 's4t', 's5')"),
    pulls: ['s0', 's1', 's2-open', 's2', 's3', 's4', 's5'].every((s) => countOf(D, "Invoke-MemTourPull $St 'android-walk-mem-tour-" + s + ".txt'") === 1)
      && has(fn('Invoke-MemTourS4'), "if ($Tt.Status -cne 'skipped') { $Tt.Log = 'android-walk-mem-tour-s4.txt' }"),
    onlyWhenStarted: countOf(fn('Save-RunJson'), "if ($null -ne $script:MemTour) { $doc['memTour'] = Get-MemTourDoc }") === 1 && DL.includes('$script:MemTour = $null') && countOf(D, '$script:MemTour = New-MemTour') === 1,
    statusWords: has(fn('Invoke-MemTourStep'), "if ($script:MemTourEnded) { $script:MemTour.Status = 'stopped' }") && has(fn('Invoke-MemTourStep'), "$script:MemTour.Status = 'skipped'") && has(fn('Invoke-MemTourStep'), "$script:MemTour.Status = 'error'"),
  };
  ok(F(b6).length === 0,
    '★ memtour B (b6 runJson): run.json memTour carries the I3 names (status, note, pid, tap, states [state, status, note, log, reads [n, appPid, appFile, rendererPid, rendererFile]], s1 { asked, opened }, s2 { openLog, readRows, mediaThumbs, pageRequests, swipes, viewerAsked, viewerOpened, gate }), the states s0 s1 s2 s3 s4 s4t s5 in that order, 3 reads per state, the I3 file names (the renderer only when confirmed), the seven pulls; Save-RunJson writes memTour only when the tour started — failing: ' + JSON.stringify(F(b6)));

  /* ── b7 · a52s.json and the ranges ── */
  let map = null; try { map = JSON.parse(rawFile('scripts/device/a52s.json')); } catch { map = null; }
  const WANT = { memTourSettleSec: 60, memTourReadGapSec: 5, memTourTrimSec: 10, memTourBackgroundSec: 60, memTourOpens: 30, memTourViewerOpens: 10, memTourTopSwipes: 8 };
  const WANT_TOURFIX = { memTourPullSec: 45, memTourPartOpens: 8, memTourPartViewer: 4 };   // re-based for tourfix: the three keys of the tour pull and its parts
  const rest = map ? JSON.parse(JSON.stringify(map)) : null;
  if (rest) for (const k of Object.keys(WANT).concat(Object.keys(WANT_TOURFIX))) delete rest.timing[k];
  const iKeys = D.indexOf('$script:MemTourKeys = [ordered]@{');
  const keysText = iKeys < 0 ? '' : lines(psMatch(D, iKeys) || '').join(' ');
  const b7 = {
    values: !!map && Object.entries(WANT).every(([k, v]) => map.timing[k] === v),
    tourfixValues: !!map && Object.entries(WANT_TOURFIX).every(([k, v]) => map.timing[k] === v) && Object.keys(map.timing).slice(-10).join() === Object.keys(WANT).concat(Object.keys(WANT_TOURFIX)).join(),
    noMemPhotoTile: !!map && !('memPhotoTile' in map.taps),
    restIsBase: !!rest && sha(JSON.stringify(rest)) === BASE_MAP_SHA,
    ranges: keysText === '{ memTourSettleSec = @(0, 900); memTourReadGapSec = @(0, 60); memTourTrimSec = @(0, 300); memTourBackgroundSec = @(0, 900); memTourOpens = @(1, 50); memTourViewerOpens = @(1, 20); memTourTopSwipes = @(0, 40); memTourPullSec = @(5, 300); memTourPartOpens = @(1, 50); memTourPartViewer = @(1, 20) }',   // re-based for tourfix: + the three ranges
    notInTimingKeys: !/memTour/.test(DL.filter((l) => l.startsWith('$script:TimingKeys') || l.startsWith("'scrollSettleMs'") || l.startsWith("'tabSettleMs'")).join(' ')),
    usageWhenAsked: has(D, "if ($script:StepsReq -contains 'mem-tour') {\n    foreach ($mk in @($script:MemTourKeys.Keys)) {") && has(D, "if (-not (Test-IsInt $mv) -or $mv -lt $mr[0] -or $mv -gt $mr[1]) { Exit-Usage ('a52s.json timing.' + $mk + ' is not an integer ' + $mr[0] + '..' + $mr[1]) }")
      && has(D, "if ($script:Tm['memTourOpens'] -gt $script:MemTourTextSeeds) {") && DL.includes('$script:MemTourTextSeeds = 50'),
  };
  ok(F(b7).length === 0,
    '★ memtour B (b7 map): a52s.json timing has memTourSettleSec 60, memTourReadGapSec 5, memTourTrimSec 10, memTourBackgroundSec 60, memTourOpens 30, memTourViewerOpens 10, memTourTopSwipes 8 (re-based for tourfix: then memTourPullSec 45, memTourPartOpens 8, memTourPartViewer 4, last, with the ranges 5..300, 1..50, 1..20), NO taps.memPhotoTile, and every other value equal to the base map; the script checks the seven keys (whole numbers in their ranges, memTourOpens at most the 50 text seed chats) only when mem-tour is named, outside TimingKeys — failing: ' + JSON.stringify(F(b7)));

  /* ── b8 · the reused helpers are unchanged ── */
  const helpers = ['Invoke-FileShot', 'Invoke-FileReset', 'Find-Renderer', 'Save-Meminfo', 'Save-Log', 'Wait-FileGate', 'Test-AppFront', 'Invoke-EnsureHome', 'Reset-AppToChats', 'Get-FlagStates', 'Stop-Flags', 'Test-ApkName'];
  const changed = helpers.filter((n) => !(fn(n).length > 0 && shaFn(n) === BASE_SHA[n]));
  ok(changed.length === 0,
    '★ memtour B (b8 helpers): the helpers the tour reuses are byte-identical to the base e3d69266 (' + helpers.join(', ') + ') — failing: ' + JSON.stringify(changed));

  /* ── b9 · each new function defined once ── */
  const notOnce = NEW_FNS.filter((n) => defs(D, n) !== 1);
  ok(notOnce.length === 0, '★ memtour B (b9 definitions): each of the ' + NEW_FNS.length + ' new functions is defined exactly once — failing: ' + JSON.stringify(notOnce));

  /* ── b10 · ASCII, no BOM, the PowerShell 5.1 subset ── */
  const rawBytes = readFileSync(join(root, 'scripts/device/adb-walk.ps1'));
  const banned = [/\?\?/, /\?\./, /&&/, /\|\|/, /-AsHashtable/i, /-Parallel/i, /GetRelativePath/, /-AsByteStream/i].filter((re) => re.test(NEWBODY)).map(String);
  const b10 = {
    ascii: !rawBytes.some((b) => b > 0x7e || (b < 0x20 && b !== 0x0a && b !== 0x0d && b !== 0x09)),
    noBom: !(rawBytes[0] === 0xef && rawBytes[1] === 0xbb && rawBytes[2] === 0xbf),
    ps51Subset: banned.length === 0,
  };
  ok(F(b10).length === 0, '★ memtour B (b10 ps51): adb-walk.ps1 is ASCII with no BOM (Windows PowerShell 5.1 reads it as the ANSI code page) and the new functions use none of ?? ?. && || -AsHashtable -Parallel GetRelativePath -AsByteStream — failing: ' + JSON.stringify(F(b10)) + ' ' + JSON.stringify(banned));
}
