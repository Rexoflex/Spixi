/* ==== tourfix · A — the memory tour's log pull: the tour pull command of scripts/device/adb-walk.ps1 (Get-TourPullCmd, its allowlist branch,
 * Save-TourLog and Stop-TourLog, the parts of s1 / s2), its map keys in scripts/device/a52s.json and the parts / the "Log pulls" table of
 * scripts/device/adb-walk-parse.ps1 (contract docs/contract-tourfix.md I1-I5, § 7).
 *
 * LIMITS (#1735, stated in the FIRST version). Pure node: CI has no PowerShell step, so every key is a SOURCE pin on the two scripts (the <# #>
 * header and whole-line comments dropped; a line is compared as its trimmed text; function bodies are cut by brace matching) plus the BEHAVIOUR of
 * what can run in JavaScript: Get-TourPullCmd is EVALUATED from its own statements (every statement is either a held guard / lookup or an
 * assignment of single-quoted literals and known variables, so the rebuilt command is the text the script builds; an unknown statement makes p1
 * red), the `p=` branch of Test-ShellAllowed is run as JavaScript with the regexes cut out of the script (PowerShell \z -> $), the new rm line
 * and $script:LogRe are run as JavaScript regexes, and the prefilter cover (p4) is a property test over lines GENERATED from $script:LogRe itself
 * (seeded, every alternative of its message group, plus random near misses that it still accepts). A source pin does NOT prove that PowerShell runs
 * the statements in this order, that the phone's toybox grep / timeout behave as the JavaScript model (grep -F = a substring, grep -E = a
 * JavaScript regex of the same text: the subset used has the same meaning), that a part is pulled at run time, that the parser joins the files at
 * run time, or that either script parses on Windows PowerShell 5.1 (p10 is a token scan of the added code, string literals removed). The run order,
 * the fail paths and the parser are the job of the BY-HAND runners scripts/pins-tourfix/b-tour-run.mjs (pwsh 7.4.6 + the memtour fake adb) and
 * scripts/pins-tourfix/c-parser-run.mjs (pwsh); nothing here or there ran on Windows PowerShell 5.1 or on a phone. NOT caught here: a change inside
 * a helper the new code calls (Invoke-Shell, Invoke-Adb, Get-Pids, Remove-LocalFile, Read-TourLog, Get-Prop, Test-Same; the walk pins of other
 * batches hold those); the text of a note outside the lines held; summary.csv (unchanged by the contract; not held here).
 *   p1 command    — Get-TourPullCmd for pid 4301 and N 45 is EXACTLY the whole string of contract § 2 (written below, $script:LogRe inserted);
 *                   its head is `p=<pid>; umask 077;` then the EXIT trap that removes exactly the raw and the candidate file and the HUP / PIPE
 *                   trap `exit 129` (round 2: PIPE too); each of the three stages is wrapped in $script:TourStageWrap (sh -c 'sleep 0.05; exec
 *                   "$0" "$@"': the toybox timeout race); both greps run with -a (round 2: toybox grep's binary check on a file); '' for a pid
 *                   that is not 1..9 digits and for N not a whole number in 5..300 (its two guards, held by text)
 *   p2 allowlist  — the `p=` branch of Test-ShellAllowed (8 statements) sits right after the printable-ASCII check and before the LogPull branch
 *                   and the `|` rule; it compares the WHOLE string (Test-Ordinal) with Get-TourPullCmd of the head pid; run in JavaScript it
 *                   accepts the command and refuses the near misses (another pid inside the body, `p=4301; rm -rf /`, a tail, N changed, the RE
 *                   changed, a prefilter literal changed or dropped, another file, a newline, no space, 10 digits, a leading space, `P=`, the
 *                   umask or a trap dropped or changed, the PIPE of the trap dropped, -a dropped from either grep, a stage not wrapped, the
 *                   wrap's sleep or exec changed)
 *   p3 whatLeaves — $script:LogRe, LogPullPrefix / Suffix, Get-LogPullCmd, Save-Log, PipedCmds, Assert-AdbCommand, Test-LocalPullTarget, PhoneShot,
 *                   PhoneLog and PhoneFiles are byte-identical to the base e2cc4ca9 (SHA-256); the last stage of the tour command is
 *                   `timeout -s 9 45 <wrap> grep -a -E '<LogRe>' <cand> > /data/local/tmp/adbwalk-log.txt`; PhoneFiles holds exactly the shot and the log
 *                   (never raw / cand); the only pull of the tour pull is the phone log, as in Save-Log
 *   p4 prefilter  — STRUCTURE: each of the 5 alternatives of the message group of $script:LogRe has a required literal run (a run of literals
 *                   and of groups of literals, every expansion of it) that holds one of the six literals of the prefilter, so no line that
 *                   $script:LogRe accepts is dropped by the prefilter; SAMPLE: the same over lines GENERATED from $script:LogRe (each alternative,
 *                   plus near misses); $script:LogRe itself is frozen by p3; the six literals of the command = the six of the contract (in the
 *                   pin and in the doc)
 *   p5 cleanup    — the new ShellAllow line accepts exactly the raw and the candidate file (and the union of ShellAllow accepts exactly the four
 *                   phone files of the walk for `rm -f`); Restore-Phone removes shot, log, raw, cand (each its own try); Invoke-Preflight
 *                   removes log, raw and cand (each its own try; round 3: the log too) right after Invoke-PendingRestore; Write-TourFail = the
 *                   recovery kind ('ui' only for the s2 parts and the open pull, else 'front'; round 3: set BEFORE the line is written) and the
 *                   ONE FAILED line (fixed words and whole numbers: the exits and line counts when parsed, the times when the clock rose); Stop-TourLog = Write-TourFail, the three rm -f (log, raw,
 *                   cand) then the throw; every fail path of Save-TourLog goes through Stop-TourLog, except the failed adb pull (Write-TourFail,
 *                   then a throw that names the state, the part and "the tour ends") and the `exists already` throw (round 2: the recovery kind
 *                   of the Write-TourFail rule set right before it; the part's logcat -c: p7)
 *   p6 failTable  — the 14 fail lines of Save-TourLog in the contract order (§ 3: the local timeout, the answer, a = 127, a = 124 / 137, a != 0,
 *                   b / c = 124 / 137, b / c not 0 / 1, b = 1 and c = 0, the clock, k > r or b = 0 not exactly when k >= 1; after the pull:
 *                   the pulled count > k or c = 0 not exactly when it is >= 1, or (round 2, the PC-side line check) a pulled line that
 *                   [regex]::IsMatch(<line>, $script:LogRe) refuses or a last line without its LF, the local file removed; the rule run in
 *                   JavaScript refuses `Binary file ... matches`; round 3: the read of the local file and the check in ONE try whose catch sets
 *                   one refused line, after `$nl = 0` and `$nb = 0`, so a read that throws also ends there), the parsed numbers passed from the
 *                   a = 127 line on, the local limit 3 * N + 20, the answer regex of the contract (run in JavaScript with the ordinal line-end
 *                   rule of Save-TourLog), the start (= Save-Log's) and the success line / pulls entry
 *   p7 parts      — s1: a part after open k+1 when (k+1) % memTourPartOpens = 0 and k+1 < asked, the last statement of the open loop; s2: a part
 *                   only in Invoke-MemTourViewer right after the success counter; Invoke-MemTourPart = the pull, the parts list, then logcat -c
 *                   with the recovery kind of the Write-TourFail rule for a part set before it and the state's kind put back after it;
 *                   no other call (not in Invoke-MemTourTop, s0, s3, s4, s5); no logcat -c after the s2 open pull
 *   p8 map        — a52s.json memTourPullSec 45, memTourPartOpens 8, memTourPartViewer 4; MemTourKeys holds 5..300, 1..50, 1..20; run.json
 *                   (partOpens, partViewer, parts, pulls) and the estimate lines
 *   p9 parser     — Read-TourStateLog joins the parts in order, then the own pull; Get-TourPartPlan's formulas (s1 floor((asked-1)/partOpens),
 *                   s2 floor(min(viewerOpened, viewerAsked-1)/partViewer)) and its key guard (a key absent or < 1); round 3: by exact text the
 *                   line of the two states that take parts ($takes), the branch that reads the parts (Names.Length -gt 0) and the part reasons
 *                   missing / too large (the by-hand c-parser-run c10, c4 and c2 run them); Test-SafeName admits exactly
 *                   android-walk-mem-tour-(s1|s2)-p<1..99>.txt (JavaScript); the file list keeps the own pull when a part failed; the Log pulls
 *                   table prints only whole numbers (Format-TourWhole) and derived names (the loop p1..p99 held by text); its one guarded
 *                   Invoke-Main line
 *   p10 ps51      — both scripts ASCII with no BOM; the added code of both uses no PowerShell 7-only syntax
 * Deliberate breaks (#802): the builder's report of batch tourfix, one one-token mutation per key in a scratch copy of the tree. */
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
const unq = (s) => s.replace(/''/g, "'");
const jsRe = (ps) => new RegExp(ps.replace(/\\z$/, '$'));
// Split a shell line on `; ` outside single quotes (the stage wrap holds `; ` inside its quotes).
const splitTop = (c) => { const out = []; let cur = '', q = false; for (let i = 0; i < c.length; i++) { const ch = c[i]; if (ch === "'") q = !q; if (!q && c.startsWith('; ', i)) { out.push(cur); cur = ''; i++; continue; } cur += ch; } out.push(cur); return out; };
const lit = (D, name) => { const m = new RegExp('^\\$script:' + name + " = '((?:[^']|'')*)'\\s*$", 'm').exec(D); return m ? unq(m[1]) : null; };
const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ── the frozen base values (e2cc4ca9; the same method as pins-memtour/b-walk: trimmed non-empty lines of the brace-matched body, comments dropped) ──
export const BASE = {
  'Get-LogPullCmd': '11401bdd230fe9d0245955048f6d99162e4a75fb17b2646b4f8d89fb7dcc56e1', 'Save-Log': 'fa18a650472b10cf3be9f0b1f782b7ca4c25db63bffaa0cdd5710075dc6d37d3',
  'Test-LocalPullTarget': '5e7530be71bd6891ea4d8af5d4b29c9db88a428e96e7b5bb193c411053b07668', 'Assert-AdbCommand': '98bb3adbea326492f87258383668f840741a2e1e5f69c7599dafe3173ee391ef', // re-based by walkauto: THIS VALUE IS THE WALKAUTO TREE'S, NOT THE BASE'S (the constant keeps its name BASE; the base value of this function is 6907f808...): the pull branch of Assert-AdbCommand now sends the phone file adbwalk-ui.xml to Test-UiPullTarget (a ui-NN.xml of the run folder) and every other file still to Test-LocalPullTarget (byte-identical); the old pull rule holds
  piped: '9f402ea1c24da7baa463f1132b6e907c7cef4c74bd440a5e2e80a0e1e9ec2024', // re-based by walkauto: THIS VALUE IS THE WALKAUTO TREE'S, NOT THE BASE'S (the base value is 8b71f3ef...): PipedCmds = the base list + exactly the four count polls FramePoll autostart / autoword / automediaword / automemlean (each `| grep -c -e ...`, a count only); no entry removed or changed
  '$script:LogRe ': '496b7254ecc65bd682a6981ef64d24a12010deb4e29fa828f7612a814b2f1251', '$script:LogPullPrefix ': 'df5727deb1033f2bd896620e46cbb56434b02425f282832cc6e211ac87f9fea6',
  '$script:LogPullSuffix ': 'ad1bc80ab342a4e0762f7f2e763ebd9ab173eb8cbb5db56ff77d76cfff2c9b79', '$script:PhoneShot ': 'a84e818f12d4e704bf7a8d477766081b3968ce4878f2570a655491ce0f688623',
  '$script:PhoneLog ': 'e21b69ef839bd97dea5bb1fb89abbb262430c23d427cfc9c1cec2f044be29587', '$script:PhoneFiles ': '7520645693e5e11429a53119fb4e781a2399c98a318a35607a3f44e8a3533ab9',
};
// The six literals of the prefilter, word for word from contract § 2.
export const CONTRACT_SIX = ['[P1]', '[CDPERF]', 'Starting Spixi ', 'Network client connected to ', 'Received Hello: Node version ', '[FLAGS] warmidle='];
// The wrap of each stage (contract section 2: the toybox timeout race) and the head of the command (the umask, the two traps).
export const WRAP = `sh -c 'sleep 0.05; exec "$0" "$@"'`;
export const HEAD = "p=4301; umask 077; trap 'rm -f /data/local/tmp/adbwalk-raw.txt /data/local/tmp/adbwalk-cand.txt' EXIT; trap 'exit 129' HUP PIPE; ";
// Contract § 2, the whole command for pid 4301 and N 45; <LOGRE> = $script:LogRe unchanged.
export const expectCmd = (logRe) => HEAD + "t0=$(date +%s%N); timeout -s 9 45 " + WRAP + " logcat -d --pid=$p -v threadtime -s DOTNET:I > /data/local/tmp/adbwalk-raw.txt; a=$?; t1=$(date +%s%N); "
  + "timeout -s 9 45 " + WRAP + " grep -a -F -e '[P1]' -e '[CDPERF]' -e 'Starting Spixi ' -e 'Network client connected to ' -e 'Received Hello: Node version ' -e '[FLAGS] warmidle=' /data/local/tmp/adbwalk-raw.txt > /data/local/tmp/adbwalk-cand.txt; b=$?; t2=$(date +%s%N); "
  + "timeout -s 9 45 " + WRAP + " grep -a -E '" + logRe + "' /data/local/tmp/adbwalk-cand.txt > /data/local/tmp/adbwalk-log.txt; c=$?; t3=$(date +%s%N); "
  + 'r=$(wc -l < /data/local/tmp/adbwalk-raw.txt); k=$(wc -l < /data/local/tmp/adbwalk-cand.txt); rm -f /data/local/tmp/adbwalk-raw.txt /data/local/tmp/adbwalk-cand.txt; echo tourpull $a $b $c $r $k $t0 $t1 $t2 $t3';
export const CONTRACT_ANSWER_RE = '^tourpull ([0-9]{1,3}) ([0-9]{1,3}) ([0-9]{1,3}) ([0-9]{1,9}) ([0-9]{1,9}) ([0-9]{1,20}) ([0-9]{1,20}) ([0-9]{1,20}) ([0-9]{1,20})\\z';
export const SA_BRANCH = ["if ($Cmd.StartsWith('p=', [System.StringComparison]::Ordinal)) {", "if ($Cmd -cmatch '^p=([0-9]{1,9}); ') {", '$tp = Get-TourPullCmd $Matches[1]', 'if (-not $tp) { return $false }', 'return (Test-Ordinal $Cmd $tp)', '}', 'return $false', '}'];
const GUARD_PID = "if ($ProcId -cnotmatch '^[0-9]{1,9}\\z') { return '' }";
const GUARD_N = "if (-not (Test-IsInt $nv) -or $nv -lt $nr[0] -or $nv -gt $nr[1]) { return '' }";
const LOOKUPS = ["$nv = $script:Tm['memTourPullSec']", "$nr = $script:MemTourKeys['memTourPullSec']"];

// Split a PowerShell expression on ` + ` outside single quotes.
const splitPlus = (e) => { const out = []; let cur = '', q = false; for (let i = 0; i < e.length; i++) { const ch = e[i]; if (ch === "'") { if (q && e[i + 1] === "'") { cur += "''"; i++; continue; } q = !q; } if (!q && e.startsWith(' + ', i)) { out.push(cur); cur = ''; i += 2; continue; } cur += ch; } out.push(cur); return out.map((x) => x.trim()); };
// Get-TourPullCmd evaluated from its own statements (see LIMITS); returns { cmd, bad } (bad = the statements it does not know).
export function evalTourCmd(D, pid, n) {
  const body = lines(fnPS(D, 'Get-TourPullCmd'));
  const env = { $ProcId: String(pid) };
  for (const v of ['PhoneRaw', 'PhoneCand', 'PhoneLog', 'LogRe', 'TourPrefilter', 'TourStageWrap']) env['$script:' + v] = lit(D, v);
  const keys = (/memTourPullSec = @\(([0-9]+), ([0-9]+)\)/.exec(D) || []);
  const bad = [];
  let ret = null;
  const gp = (/^if \(\$ProcId -cnotmatch '([^']*)'\) \{ return '' \}$/.exec(body.find((l) => l.startsWith('if ($ProcId ')) || '') || [])[1];
  for (const l of body.slice(1, -1)) {
    if (l === GUARD_PID) { if (!gp || !jsRe(gp).test(String(pid))) return { cmd: '', bad }; continue; }
    if (LOOKUPS.includes(l)) continue;
    if (l === GUARD_N) { if (!keys[1] || !Number.isFinite(n) || n !== Math.floor(n) || n < Number(keys[1]) || n > Number(keys[2])) return { cmd: '', bad }; continue; }
    if (l === 'return $c') { ret = env.$c; continue; }
    const m = /^(\$[a-z]+) (\+?=) (.+)$/.exec(l);
    if (!m) { bad.push(l); continue; }
    let v = '';
    for (const t of splitPlus(m[3])) {
      if (/^'(?:[^']|'')*'$/.test(t)) v += unq(t.slice(1, -1));
      else if (t === '([int]$nv).ToString($script:Inv)') v += String(Math.trunc(n));
      else if (t in env && env[t] !== null && env[t] !== undefined) v += env[t];
      else { bad.push(l); v += '\u0000'; }
    }
    env[m[1]] = m[2] === '+=' ? (env[m[1]] || '') + v : v;
  }
  return { cmd: ret === null ? '\u0000no return' : ret, bad };
}

// ── a tiny generator for the regex subset of $script:LogRe (literals, \x escapes, [..] classes with ranges, (..|..) groups, ? * + {m} {m,n}, ^ $) ──
function parseRe(src) {
  let i = 0;
  const alt = () => { const alts = [seq()]; while (src[i] === '|') { i++; alts.push(seq()); } return { t: 'alt', alts }; };
  const seq = () => { const items = []; while (i < src.length && src[i] !== '|' && src[i] !== ')') items.push(quant(atom())); return { t: 'seq', items }; };
  const atom = () => {
    const c = src[i];
    if (c === '(') { i++; const a = alt(); if (src[i] !== ')') throw new Error('no ) at ' + i); i++; return { t: 'grp', a }; }
    if (c === '[') { i++; const set = []; let first = true; while (src[i] !== ']' || first) { first = false; let ch = src[i++]; if (ch === '\\') ch = src[i++]; if (src[i] === '-' && src[i + 1] !== ']') { i++; let to = src[i++]; if (to === '\\') to = src[i++]; for (let k = ch.charCodeAt(0); k <= to.charCodeAt(0); k++) set.push(String.fromCharCode(k)); } else set.push(ch); } i++; return { t: 'set', set }; }
    if (c === '\\') { i += 2; return { t: 'lit', s: src[i - 1] }; }
    if (c === '^' || c === '$') { i++; return { t: 'anchor' }; }
    if (c === '.') throw new Error('. is not in the subset');
    i++; return { t: 'lit', s: c };
  };
  const quant = (a) => {
    const c = src[i];
    if (c === '?') { i++; return { t: 'q', a, min: 0, max: 1 }; }
    if (c === '*') { i++; return { t: 'q', a, min: 0, max: 3 }; }
    if (c === '+') { i++; return { t: 'q', a, min: 1, max: 3 }; }
    if (c === '{') { const m = /^\{([0-9]+)(?:,([0-9]+))?\}/.exec(src.slice(i)); i += m[0].length; return { t: 'q', a, min: Number(m[1]), max: m[2] === undefined ? Number(m[1]) : Number(m[2]) }; }
    return a;
  };
  const r = alt(); if (i !== src.length) throw new Error('unparsed tail at ' + i); return r;
}
function genRe(node, rnd, force) {
  switch (node.t) {
    case 'alt': { const k = force && force.has(node) ? force.get(node) : Math.floor(rnd() * node.alts.length); return genRe(node.alts[k], rnd, force); }
    case 'seq': return node.items.map((x) => genRe(x, rnd, force)).join('');
    case 'grp': return genRe(node.a, rnd, force);
    case 'set': return node.set[Math.floor(rnd() * node.set.length)];
    case 'lit': return node.s;
    case 'anchor': return '';
    case 'q': { const r = rnd(); const n = r < 0.2 ? node.min : r < 0.4 ? node.max : node.min + Math.floor(rnd() * (node.max - node.min + 1)); let s = ''; for (let k = 0; k < n; k++) s += genRe(node.a, rnd, force); return s; }
    default: throw new Error('node ' + node.t);
  }
}
const prng = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

export default async function (h) {
  const { ok, root, readFileSync, join, existsSync } = h;
  const RAWD = readFileSync(join(root, 'scripts/device/adb-walk.ps1'), 'utf8').replace(/\r\n/g, '\n');
  const RAWP = readFileSync(join(root, 'scripts/device/adb-walk-parse.ps1'), 'utf8').replace(/\r\n/g, '\n');
  const D = code(RAWD), P = code(RAWP);
  const DL = lines(D);
  const fn = (n) => fnPS(D, n), pfn = (n) => fnPS(P, n);
  const st = (n) => lines(fn(n)), pst = (n) => lines(pfn(n));
  const LOGRE = lit(D, 'LogRe') || '';

  /* ── p1 · the command ── */
  const want = expectCmd(LOGRE);
  const e45 = evalTourCmd(D, '4301', 45);
  const body1 = st('Get-TourPullCmd');
  const iBuild = body1.findIndex((l) => l.startsWith('$c = '));
  const empty = (pid, n) => evalTourCmd(D, pid, n).cmd === '';
  const p1 = {
    found: LOGRE.length > 500 && body1.length > 8,
    exactWhole: e45.cmd === want && e45.bad.length === 0,
    otherPidN: evalTourCmd(D, '1', 5).cmd === want.replace('p=4301;', 'p=1;').split('timeout -s 9 45 ').join('timeout -s 9 5 ') && evalTourCmd(D, '999999999', 300).cmd !== '',
    badPid: ['', '43a1', '1234567890', '-1', '4301 ', ' 4301', '4301\n', '4,3'].every((p) => empty(p, 45)),
    badN: [4, 301, 0, 4.5, NaN, -45].every((n) => empty('4301', n)),
    guardsFirst: body1[1] === GUARD_PID && body1[2] === LOOKUPS[0] && body1[3] === LOOKUPS[1] && body1[4] === GUARD_N && iBuild > 4,
    oneSource: countOf(D, "$script:Tm['memTourPullSec']") === 2 && countOf(D, 'Get-TourPullCmd') === 3 && countOf(fn('Save-TourLog'), '$cmd = Get-TourPullCmd ([string]$ids[0])') === 1,
    umaskTrapHead: e45.cmd.startsWith(HEAD + 't0=$(date +%s%N); ') && countOf(e45.cmd, 'umask ') === 1 && countOf(e45.cmd, 'trap ') === 2,
    dashA: countOf(e45.cmd, ' grep -a -F ') === 1 && countOf(e45.cmd, ' grep -a -E ') === 1 && countOf(e45.cmd, 'grep ') === 2 && countOf(e45.cmd, "trap 'exit 129' HUP PIPE; ") === 1,
    wrapThree: lit(D, 'TourStageWrap') === WRAP && countOf(e45.cmd, 'timeout -s 9 45 ' + WRAP + ' ') === 3 && countOf(e45.cmd, 'timeout ') === 3 && countOf(e45.cmd, 'sh -c ') === 3,
  };
  ok(F(p1).length === 0,
    '★ tourfix A (p1 command): Get-TourPullCmd, evaluated from its own statements, builds for pid 4301 and N 45 EXACTLY the one-line command of contract § 2 (the head `p=4301; umask 077;`, the EXIT trap `rm -f` of exactly the raw and the candidate file, the HUP / PIPE trap `exit 129`; both greps with -a (toybox grep runs no binary check then); each stage as `timeout -s 9 45 sh -c \'sleep 0.05; exec "$0" "$@"\' <command>`, the wrap against the toybox timeout race; logcat of the pid to adbwalk-raw.txt, the grep -F prefilter of the six literals to adbwalk-cand.txt, the unchanged grep -E \'$script:LogRe\' to adbwalk-log.txt, each under timeout -s 9 N with its exit code and the phone clock, the two line counts, rm -f of raw and cand, `echo tourpull $a $b $c $r $k $t0 $t1 $t2 $t3`); it returns \'\' for a pid that is not 1..9 digits and for N not a whole number in 5..300 (its two guards, held by text, before the build); N is read only from timing.memTourPullSec — failing: ' + JSON.stringify(F(p1)) + ' bad=' + JSON.stringify(e45.bad) + (e45.cmd === want ? '' : '\n   got:  ' + e45.cmd.slice(0, 400) + '\n   want: ' + want.slice(0, 400)));

  /* ── p2 · the allowlist branch ── */
  const sa = st('Test-ShellAllowed');
  const ASCII = "if ($Cmd -cmatch '[^\\x20-\\x7E]') { return $false }";
  const iA = sa.indexOf(ASCII), iB = sa.indexOf(SA_BRANCH[0]);
  const iL = sa.findIndex((l) => l.startsWith('if ($Cmd.StartsWith($script:LogPullPrefix, ')), iP = sa.indexOf("if ($Cmd.Contains('|')) {");
  const headRe = (/^if \(\$Cmd -cmatch '([^']*)'\) \{$/.exec(sa[iB + 1] || '') || [])[1];
  const asciiRe = (/^if \(\$Cmd -cmatch '([^']*)'\)/.exec(ASCII) || [])[1];
  const metaLine = sa.find((l) => l.startsWith('if ($Cmd -match ')) || '';
  const metaRe = (/^if \(\$Cmd -match '((?:[^']|'')*)'\) \{ return \$false \}$/.exec(metaLine) || [])[1];
  // The JavaScript model of the branch: ascii, then `p=` -> head regex -> the rebuilt command, ordinal equal; a command that does not start with
  // p= is refused here only when the general metacharacter rule refuses it (else 'open' = the model cannot say: a near miss must not be open).
  const model = (c) => {
    if (new RegExp(asciiRe).test(c)) return false;
    if (c.startsWith('p=')) { const m = new RegExp(headRe).exec(c); if (!m) return false; const tp = evalTourCmd(D, m[1], 45).cmd; return !!tp && c === tp; }
    if (metaRe && new RegExp(unq(metaRe)).test(c)) return false;
    return 'open';
  };
  const C = e45.cmd;
  const NEAR = [
    C.replace('--pid=$p ', '--pid=4302 '), 'p=4301; rm -rf /', C + '; rm -rf /', C + ' ', C.replace('timeout -s 9 45 ', 'timeout -s 9 46 '), C.split('timeout -s 9 45 ').join('timeout -s 9 46 '),
    C.replace('{1,40}', '{1,41}'), C.replace(LOGRE, LOGRE.slice(0, -1)), C.replace("-e '[P1]'", "-e '[P2]'"), C.replace(" -e '[FLAGS] warmidle='", ''), C.replace('/data/local/tmp/adbwalk-raw.txt;', '/sdcard/adbwalk-raw.txt;'),
    C.replace('; rm -f /data/local/tmp/adbwalk-raw.txt /data/local/tmp/adbwalk-cand.txt; echo ', '; rm -f /data/local/tmp/adbwalk-raw.txt /data/local/tmp/adbwalk-shot.png; echo '), C.replace('echo tourpull', 'cat /data/local/tmp/adbwalk-log.txt; echo tourpull'),
    C + '\n', C.replace('p=4301; ', 'p=4301;'), C.replace('p=4301; ', 'p=1234567890; '), ' ' + C, C.replace('p=4301; ', 'P=4301; '), C.replace('p=4301; ', 'p=4301 ; '), C.replace('\u0020', '\u00a0'),
    C.replace('umask 077; ', ''), C.replace('umask 077; ', 'umask 022; '), C.replace(" EXIT; ", ' INT; '), C.replace("trap 'exit 129' HUP PIPE; ", ''), C.replace("trap 'rm -f /data/local/tmp/adbwalk-raw.txt /data/local/tmp/adbwalk-cand.txt' EXIT; ", ''),
    C.replace("trap 'rm -f /data/local/tmp/adbwalk-raw.txt /data/local/tmp/adbwalk-cand.txt' EXIT", "trap 'rm -f /data/local/tmp/adbwalk-raw.txt /data/local/tmp/adbwalk-shot.png' EXIT"), C.replace('timeout -s 9 45 ' + WRAP + ' grep -a -E ', 'timeout -s 9 45 grep -a -E '),
    C.split('sleep 0.05; ').join('sleep 0; '), C.replace('exec "$0" "$@"', '"$0" "$@"'), C.replace(WRAP + ' logcat ', WRAP + ' sh -c logcat '),
    C.replace("HUP PIPE; ", 'HUP; '), C.replace(' grep -a -F ', ' grep -F '), C.replace(' grep -a -E ', ' grep -E '),
  ];
  const nearOpen = NEAR.map((c, i) => [i, model(c)]).filter(([, v]) => v !== false).map(([i, v]) => i + ':' + v);
  const p2 = {
    branchText: iB > 0 && same(sa.slice(iB, iB + SA_BRANCH.length), SA_BRANCH) && sa.filter((l) => l === SA_BRANCH[0]).length === 1,
    afterAscii: iA > 0 && iB === iA + 1,
    beforeLogPullAndPipe: iL > iB + SA_BRANCH.length - 1 && iP > iL,
    accepts: model(C) === true && model(evalTourCmd(D, '1', 45).cmd) === true && model(evalTourCmd(D, '999999999', 45).cmd) === true,
    nearMisses: NEAR.length === 33 && new Set(NEAR).size === 33 && !NEAR.includes(C) && nearOpen.length === 0,
    viaAssert: same(st('Assert-AdbCommand').filter((l) => l.includes("Test-Ordinal $verb 'shell'")), ["elseif (Test-Ordinal $verb 'shell') { $ok = ($A.Count -eq 2 -and (Test-ShellAllowed $A[1])) }"]),
  };
  ok(F(p2).length === 0,
    '★ tourfix A (p2 allowlist): the `p=` branch of Test-ShellAllowed (8 statements, held by text) sits right after the printable-ASCII check and before the LogPull branch and the `|` rule; a command that starts with p= must match ^p=([0-9]{1,9}); and be ordinal-equal (Test-Ordinal) to Get-TourPullCmd of that pid, else it is refused; run in JavaScript it accepts the command (pids 4301, 1, 999999999) and refuses 33 near misses (another pid inside the body, `p=4301; rm -rf /`, a tail, a space, N 46 in one stage or all, the RE changed or cut, a prefilter literal changed or dropped, the raw file elsewhere, another file in the rm, an extra cat, a newline, no space after the head, 10 digits, a leading space, `P=`, a space before the semicolon, a no-break space, the umask dropped or 022, the EXIT trap on INT or dropped or naming the shot, the HUP / PIPE trap dropped, the filter stage not wrapped, sleep 0 in the wrap, the wrap without exec, a stage wrapped twice, the trap without PIPE, -a dropped from the prefilter or the filter) — failing: ' + JSON.stringify(F(p2)) + ' open=' + JSON.stringify(nearOpen));

  /* ── p3 · what leaves the phone ── */
  const shaFn = (n) => sha(lines(fn(n)).join('\n'));
  const allow = fn('Initialize-Allowlist'), iPi = allow.indexOf('$script:PipedCmds = @(');
  const pipedSha = sha(lines(allow.slice(iPi, allow.indexOf('$pe = ', iPi))).join('\n'));
  const lineSha = (p) => sha(DL.filter((l) => l.startsWith(p)).join('\n'));
  const lineOne = (p) => DL.filter((l) => l.startsWith(p)).length === 1;
  const stages = splitTop(C);
  const last = stages.filter((s) => s.includes(' > /data/local/tmp/adbwalk-log.txt'));
  const PULL = "$r = Invoke-Adb -AdbArgs @('pull', $script:PhoneLog, $local) -TimeoutSec 120";
  const stl = st('Save-TourLog');
  const p3 = {
    frozenFns: ['Get-LogPullCmd', 'Save-Log', 'Test-LocalPullTarget', 'Assert-AdbCommand'].every((n) => fn(n).length > 0 && shaFn(n) === BASE[n]),
    frozenPiped: iPi >= 0 && pipedSha === BASE.piped,
    frozenLines: ['$script:LogRe ', '$script:LogPullPrefix ', '$script:LogPullSuffix ', '$script:PhoneShot ', '$script:PhoneLog ', '$script:PhoneFiles '].every((p) => lineOne(p) && lineSha(p) === BASE[p]),
    lastStage: same(last, ['timeout -s 9 45 ' + WRAP + " grep -a -E '" + LOGRE + "' /data/local/tmp/adbwalk-cand.txt > /data/local/tmp/adbwalk-log.txt"]) && countOf(C, '>') === 3 && countOf(C, 'adbwalk-log.txt') === 1,
    rawCandNotPullable: lit(D, 'PhoneRaw') === '/data/local/tmp/adbwalk-raw.txt' && lit(D, 'PhoneCand') === '/data/local/tmp/adbwalk-cand.txt' && DL.includes('$script:PhoneFiles = @($script:PhoneShot, $script:PhoneLog)')
      && countOf(D, '$script:PhoneFiles') === 2 && !DL.some((l) => /pull/.test(l) && /PhoneRaw|PhoneCand|adbwalk-(raw|cand)/.test(l)),
    onePull: stl.filter((l) => l === PULL).length === 1 && stl.filter((l) => /Invoke-Adb/.test(l)).length === 1 && countOf(fn('Save-Log'), PULL) === 1
      && stl.indexOf("[void](Invoke-Shell ('rm -f ' + $script:PhoneLog))") === stl.indexOf(PULL) + 1,
  };
  ok(F(p3).length === 0,
    '★ tourfix A (p3 whatLeaves): $script:LogRe, LogPullPrefix / Suffix, Get-LogPullCmd, Save-Log, PipedCmds, Assert-AdbCommand, Test-LocalPullTarget, PhoneShot, PhoneLog and PhoneFiles are byte-identical to the base e2cc4ca9 (SHA-256); the ONE stage of the tour command that writes the phone log is `timeout -s 9 45 sh -c \'sleep 0.05; exec "$0" "$@"\' grep -a -E \'<$script:LogRe>\' /data/local/tmp/adbwalk-cand.txt > /data/local/tmp/adbwalk-log.txt` (the old filter with -a, on a subset of the lines); PhoneFiles = the shot and the log only (raw and cand are never pullable, no pull names them); Save-TourLog pulls only the phone log, as Save-Log, then rm -f of it — failing: ' + JSON.stringify(F(p3)));

  /* ── p4 · the prefilter covers every branch of $script:LogRe ── */
  const pre = lit(D, 'TourPrefilter') || '';
  const six = [...pre.matchAll(/-e '([^']*)'/g)].map((m) => m[1]);
  const docPath = join(root, 'docs/contract-tourfix.md');
  const docLine = existsSync(docPath) ? (readFileSync(docPath, 'utf8').split('\n').find((l) => l.startsWith('p=<pid>; umask 077; ')) || '') : '';
  const docSix = [...docLine.matchAll(/-e '([^']*)'/g)].map((m) => m[1]);
  let gen = { per: [], kept: 0, miss: [], err: '' };
  try {
    const ast = parseRe(LOGRE);
    const top = ast.alts[0].items;
    const grpQ = top.filter((x) => x.t === 'grp');
    const msg = grpQ[grpQ.length - 1].a;   // the message group: the last group of the line
    const R = new RegExp(LOGRE);
    const rnd = prng(20261129);
    const PRINT = ' !"#%&()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_`abcdefghijklmnopqrstuvwxyz{|}~';
    for (let k = 0; k < msg.alts.length; k++) {
      let made = 0, acc = 0;
      for (let n = 0; n < 300; n++) {
        const line = genRe(ast, rnd, new Map([[msg, k]]));
        made++;
        const vars = [line];
        for (let v = 0; v < 6; v++) {
          const p = Math.floor(rnd() * line.length), ch = PRINT[Math.floor(rnd() * PRINT.length)], kind = v % 3;
          vars.push(kind === 0 ? line.slice(0, p) + line.slice(p + 1) : kind === 1 ? line.slice(0, p) + ch + line.slice(p + 1) : line.slice(0, p) + ch + line.slice(p));
        }
        for (const x of vars) {
          if (!R.test(x)) { if (x === line) gen.miss.push('generator: ' + line.slice(0, 120)); continue; }
          acc++; gen.kept++;
          if (!six.some((s) => x.includes(s))) gen.miss.push(x.slice(0, 200));
        }
      }
      gen.per.push(made + '/' + acc);
    }
    gen.alts = msg.alts.length;
    // STRUCTURE: the required literal runs of each alternative (a run = consecutive literals and groups whose alternatives are all literal, with
    // every expansion); an alternative is covered when one of its runs holds one of the six literals in EVERY expansion.
    const cart = (A, B) => { const o = new Set(); for (const x of A) for (const y of B) o.add(x + y); return o; };
    const litOnly = (nd) => {
      if (nd.t === 'lit') return new Set([nd.s]);
      if (nd.t === 'anchor') return new Set(['']);
      if (nd.t === 'grp') { const o = new Set(); for (const al of nd.a.alts) { const L = litSeq(al); if (!L) return null; for (const x of L) o.add(x); } return o; }
      if (nd.t === 'q' && nd.min === nd.max && nd.min >= 1) { const L = litOnly(nd.a); if (!L) return null; let o = new Set(['']); for (let k = 0; k < nd.min; k++) o = cart(o, L); return o; }
      return null;
    };
    const litSeq = (sq) => { let o = new Set(['']); for (const it of sq.items) { const L = litOnly(it); if (!L) return null; o = cart(o, L); } return o; };
    const runsOf = (sq) => { const out = []; let cur = new Set(['']); for (const it of sq.items) { const L = litOnly(it); if (L) cur = cart(cur, L); else { out.push(cur); cur = new Set(['']); } } out.push(cur); return out; };
    gen.struct = msg.alts.map((al) => runsOf(al).some((R) => [...R].every((x) => six.some((l) => x.includes(l)))));
  } catch (e) { gen.err = String(e.message || e); }
  const p4 = {
    sixFromCommand: same(six, CONTRACT_SIX) && pre === 'grep -a -F ' + CONTRACT_SIX.map((s) => "-e '" + s + "'").join(' ') && stages.filter((s) => s.startsWith('timeout -s 9 45 ' + WRAP + ' grep -a -F ')).length === 1,
    structural: !gen.err && Array.isArray(gen.struct) && gen.struct.length === 5 && gen.struct.every((x) => x === true),
    sixFromDoc: same(docSix, CONTRACT_SIX),
    generated: !gen.err && gen.alts === 5 && gen.per.length === 5 && gen.per.every((x) => Number(x.split('/')[1]) >= 300),
    covered: !gen.err && gen.miss.length === 0 && gen.kept > 1500,
  };
  ok(F(p4).length === 0,
    '★ tourfix A (p4 prefilter): every line that $script:LogRe accepts holds one of the six literals of the prefilter ([P1] · [CDPERF] · "Starting Spixi " · "Network client connected to " · "Received Hello: Node version " · "[FLAGS] warmidle="), so the prefilter only drops lines the filter drops too — the PROOF is structural: each of the 5 alternatives of the message group of $script:LogRe (frozen by p3) has a required literal run whose every expansion holds one of the six (' + JSON.stringify(gen.struct) + '); a SAMPLED property test adds lines GENERATED from $script:LogRe (300 per alternative of its message group, 5 alternatives, each with 6 random near misses, kept when $script:LogRe accepts them; ' + gen.kept + ' kept, per alternative made/accepted ' + gen.per.join(' ') + '); the six literals of $script:TourPrefilter equal the six of contract § 2 (in this pin and in docs/contract-tourfix.md) — failing: ' + JSON.stringify(F(p4)) + ' ' + gen.err + ' ' + JSON.stringify(gen.miss.slice(0, 3)) + ' six=' + JSON.stringify(six) + ' doc=' + JSON.stringify(docSix));

  /* ── p5 · cleanup ── */
  const iS = allow.indexOf('$script:ShellAllow = @(');
  const saLines = iS < 0 ? [] : lines(allow.slice(iS)).slice(1, -2).map((x) => x.replace(/,$/, ''));
  const RM_LINE = "'^rm -f /data/local/tmp/adbwalk-(raw|cand)\\.txt\\z'";
  const expand = (line) => { const pe = 'com\\.ixilabs\\.spixi\\.dev', ce = pe + '/[A-Za-z0-9_.]+'; const parts = line.replace(/^\(|\)$/g, '').split(' + ').map((p) => (p === '$ce' ? ce : p === '$pe' ? pe : p.replace(/^'|'$/g, ''))); return new RegExp(parts.join('').replace(/\\z$/, '$')); };
  const rmRe = saLines.includes(RM_LINE) ? expand(RM_LINE) : /(?!)/;
  const all = saLines.map(expand);
  const T = '/data/local/tmp/adbwalk-';
  const RM_OK = ['rm -f ' + T + 'raw.txt', 'rm -f ' + T + 'cand.txt'];
  const RM_BAD = ['rm -f ' + T + 'raw.txt ' + T + 'cand.txt', 'rm -f ' + T + 'rawx.txt', 'rm -f ' + T + 'raw.txt2', 'rm -f ' + T + '.txt', 'rm -rf ' + T + 'raw.txt', 'rm -f ' + T + 'Raw.txt', 'rm -f ' + T + 'raw.png', 'rm -f ' + T + 'log.txt', 'rm -f ' + T + 'shot.png', 'rm -f /data/local/tmp/x/adbwalk-raw.txt', 'rm  -f ' + T + 'raw.txt', 'rm -f ' + T + 'rawAtxt'];
  const ALL_RM = ['shot.png', 'log.txt', 'raw.txt', 'cand.txt'].map((f) => 'rm -f ' + T + f);
  const rp = st('Restore-Phone');
  const RP4 = ['PhoneShot', 'PhoneLog', 'PhoneRaw', 'PhoneCand'].map((v) => "try { [void](Invoke-Shell ('rm -f ' + $script:" + v + ')) } catch { }');
  const iRp = rp.indexOf(RP4[0]);
  const FAILLINE = ['{', "$line = '  mem-tour ' + $St.Name + ' ' + $Part + ': FAILED (' + $Reason + ')'", 'if ($null -ne $Num) {',
    "$line += '; exits ' + $Num.A + ' ' + $Num.B + ' ' + $Num.C + ', ' + $Num.R + ' lines on the phone, ' + $Num.K + ' candidates'",
    "if ($null -ne $Num.Lm) { $line += ', logcat ' + $Num.Lm + ' ms, prefilter ' + $Num.Pm + ' ms, filter ' + $Num.Fm + ' ms' }", '}',
    "if (($St.Name -ceq 's2') -and ($Part -cne 'final pull')) { $script:MemTourRecover = 'ui' } else { $script:MemTourRecover = 'front' }", 'Say-Log $line', '}'];   // round 3 (S3-3): the kind first
  const PULLFAIL = ['if ($r.ExitCode -ne 0 -or $r.TimedOut -or -not (Test-Path -LiteralPath $local)) {', "$left = ''", "if (-not (Remove-LocalFile $local)) { $left = ', local file not deleted' }",
    "$why = 'log ' + (Get-AdbWhy $r) + $left", 'Write-TourFail $St $Part $why $num', "throw ('ADBWALK-REP: ' + $St.Name + ' ' + $Part + ': ' + $why + ': the tour ends')", '}'];
  const pf = st('Invoke-Preflight'), iPr = pf.indexOf('Invoke-PendingRestore');
  const STOP = ['{', 'Write-TourFail $St $Part $Reason $Num', "[void](Invoke-Shell ('rm -f ' + $script:PhoneLog))", "[void](Invoke-Shell ('rm -f ' + $script:PhoneRaw))", "[void](Invoke-Shell ('rm -f ' + $script:PhoneCand))",
    "throw ('ADBWALK-REP: ' + $St.Name + ' ' + $Part + ': the filtered log write failed (' + $Reason + '): the tour ends')", '}'];
  const iCmd = stl.indexOf('$cmd = Get-TourPullCmd ([string]$ids[0])'), iPull = stl.indexOf(PULL);
  const failZone = iCmd > 0 && iPull > iCmd ? stl.slice(iCmd, iPull) : [];
  const p5 = {
    rmLineOnce: saLines.filter((l) => l === RM_LINE).length === 1,
    rmExactlyTwo: RM_OK.every((c) => rmRe.test(c)) && RM_BAD.every((c) => !rmRe.test(c)),
    unionRm: ALL_RM.every((c) => all.some((r) => r.test(c))) && RM_BAD.filter((c) => !/log\.txt$|shot\.png$/.test(c)).every((c) => !all.some((r) => r.test(c))),
    restoreFour: iRp > 0 && same(rp.slice(iRp, iRp + 4), RP4) && RP4.every((l) => rp.filter((x) => x === l).length === 1),
    preflightRm: iPr > 0 && pf[iPr + 1] === RP4[1] && pf[iPr + 2] === RP4[2] && pf[iPr + 3] === RP4[3] && countOf(D, RP4[1]) === 2 && countOf(D, RP4[2]) === 2 && countOf(D, RP4[3]) === 2,
    stopBody: same(st('Stop-TourLog'), STOP) && /^function Stop-TourLog\(\$St, \[string\]\$Part, \[string\]\$Reason, \$Num = \$null\) \{$/m.test(D),
    failLine: same(st('Write-TourFail'), FAILLINE) && /^function Write-TourFail\(\$St, \[string\]\$Part, \[string\]\$Reason, \$Num\) \{$/m.test(D) && countOf(D, 'Write-TourFail $St $Part ') === 2,
    pullFailEnds: iPull > 0 && same(stl.slice(iPull + 2, iPull + 2 + PULLFAIL.length), PULLFAIL) && stl.filter((l) => /\bthrow\b/.test(l)).length === 2,
    everyFailStops: failZone.length > 10 && failZone.filter((l) => /\bthrow\b/.test(l)).length === 0 && failZone.filter((l) => l.includes('Stop-TourLog $St $Part ')).length === 13
      && stl.filter((l) => l.includes('Stop-TourLog')).length === 14 && countOf(D, 'Stop-TourLog ') === 14,
  };
  ok(F(p5).length === 0,
    '★ tourfix A (p5 cleanup): the ONE new ShellAllow line \'^rm -f /data/local/tmp/adbwalk-(raw|cand)\\.txt\\z\' accepts exactly `rm -f` of the raw and of the candidate file (JavaScript: 12 near misses refused; the whole ShellAllow accepts `rm -f` of exactly the four phone files of the walk); Restore-Phone removes shot, log, raw and cand, each in its own try; Invoke-Preflight removes the log, raw and cand (each its own try, right after Invoke-PendingRestore); Write-TourFail sets the recovery (\'ui\' only for the s2 parts and the open pull, else \'front\') and THEN writes the ONE line `  mem-tour <state> <part>: FAILED (<reason>)` (+ `; exits <a> <b> <c>, <r> lines on the phone, <k> candidates` when parsed, + the three times when the clock rose); Stop-TourLog = Write-TourFail, rm -f of the log, the raw and the candidate file, then the throw `ADBWALK-REP: <state> <part>: the filtered log write failed (<reason>): the tour ends`; every fail path of Save-TourLog between the command and the pull is one of its 13 Stop-TourLog calls (no other throw there), one more after the pull (the pulled count), and a failed adb pull = Write-TourFail and the throw `<state> <part>: log pull failed...: the tour ends` — failing: ' + JSON.stringify(F(p5)));

  /* ── p6 · the fail table ── */
  const FAILS = [
    "if (-not $cmd) { Stop-TourLog $St $Part 'no pull command' }",
    "if ($w.TimedOut) { Stop-TourLog $St $Part ('no answer in ' + $lim + ' s') }",
    "if ($w.ExitCode -ne 0 -or -not $m.Success) { Stop-TourLog $St $Part 'answer not readable' }",
    "if ($a -eq 127) { Stop-TourLog $St $Part 'the phone has no timeout command' $num }",
    "if ($a -eq 124 -or $a -eq 137) { Stop-TourLog $St $Part ('logcat did not end in ' + $n + ' s') $num }",
    "if ($a -ne 0) { Stop-TourLog $St $Part ('logcat exit ' + $a) $num }",
    "if ($b -eq 124 -or $b -eq 137) { Stop-TourLog $St $Part ('the prefilter did not end in ' + $n + ' s') $num }",
    "if ($c -eq 124 -or $c -eq 137) { Stop-TourLog $St $Part ('the filter did not end in ' + $n + ' s') $num }",
    "if ($b -ne 0 -and $b -ne 1) { Stop-TourLog $St $Part ('prefilter exit ' + $b) $num }",
    "if ($c -ne 0 -and $c -ne 1) { Stop-TourLog $St $Part ('filter exit ' + $c) $num }",
    "if ($b -eq 1 -and $c -eq 0) { Stop-TourLog $St $Part 'filter matched with no candidate' $num }",
    "if (-not ($t0 -le $t1 -and $t1 -le $t2 -and $t2 -le $t3)) { Stop-TourLog $St $Part 'phone clock not readable' $num }",
    "if (($kc -gt $rc) -or (($b -eq 0) -ne ($kc -ge 1))) { Stop-TourLog $St $Part 'answer not consistent' $num }",
    "Stop-TourLog $St $Part ('answer not consistent' + $left) $num",
  ];
  const NUM = ['$num = @{ A = $a; B = $b; C = $c; R = $rc; K = $kc; Lm = $null; Pm = $null; Fm = $null }', 'if ($t0 -le $t1 -and $t1 -le $t2 -and $t2 -le $t3) {',
    '$num.Lm = [long][decimal]::Floor(($t1 - $t0) / 1000000)', '$num.Pm = [long][decimal]::Floor(($t2 - $t1) / 1000000)', '$num.Fm = [long][decimal]::Floor(($t3 - $t2) / 1000000)', '}'];
  // Round 2, the PC-side line check: every pulled line (the text before its LF) passes $script:LogRe, and the file is empty or ends with a LF.
  const LINECHK = ['$pl = $txt.Split([char]10)', 'for ($q = 0; $q -lt ($pl.Length - 1); $q++) { if (-not [regex]::IsMatch($pl[$q], $script:LogRe)) { $nb++ } }', 'if ($pl[$pl.Length - 1].Length -ne 0) { $nb++ }'];
  // Round 3 (S3-1): the read and the check in one try; an exception = one refused line ($nb = 1), so the check after it removes the local file and ends the tour.
  const TXT = '$txt = [System.Text.Encoding]::GetEncoding(28591).GetString([System.IO.File]::ReadAllBytes($local))';
  const TRY_HEAD = ['$nl = 0', '$nb = 0', 'try {', TXT], TRY_END = '} catch { $nb = 1 }';
  const AFTER = ['if (($nl -gt $kc) -or (($c -eq 0) -ne ($nl -ge 1)) -or ($nb -ne 0)) {', "$left = ''", "if (-not (Remove-LocalFile $local)) { $left = ', local file not deleted' }", FAILS[13], '}', '$lm = $num.Lm', '$pm = $num.Pm', '$fm = $num.Fm'];
  const NL = "$nl = $txt.Length - $txt.Replace(\"`n\", '').Length";
  const failsNow = stl.filter((l) => l.includes('Stop-TourLog $St $Part '));
  const LIMIT = ["$n = [int]$script:Tm['memTourPullSec']", '$lim = 3 * $n + 20', '$w = Invoke-Shell $cmd $lim'];
  const iN = stl.indexOf(LIMIT[0]);
  const ANS = ['$ans = [string]$w.StdOut', 'if ($ans.EndsWith("`r`n", [System.StringComparison]::Ordinal)) { $ans = $ans.Substring(0, $ans.Length - 2) }', 'elseif ($ans.EndsWith("`n", [System.StringComparison]::Ordinal)) { $ans = $ans.Substring(0, $ans.Length - 1) }', "else { $ans = '' }", '$m = [regex]::Match($ans, $script:TourAnswerRe)'];
  const ansRe = lit(D, 'TourAnswerRe') || '';
  const AR = ansRe ? new RegExp(ansRe.replace(/\\z$/, '$')) : /(?!)/;
  const answerOf = (out) => { let a = out; if (a.endsWith('\r\n')) a = a.slice(0, -2); else if (a.endsWith('\n')) a = a.slice(0, -1); else a = ''; return AR.test(a); };
  const GOOD = ['tourpull 0 0 0 1234 56 1764583200000000000 1764583200012000000 1764583200015000000 1764583200055000000\n', 'tourpull 137 1 1 0 0 1 2 3 4\r\n', 'tourpull 0 1 1 999999999 999999999 99999999999999999999 99999999999999999999 99999999999999999999 99999999999999999999\n'];
  const BADA = ['tourpull 0 0 0 1 1 1 2 3 4', 'tourpull 0 0 0 1 1 1 2 3 4\n\n', 'x\ntourpull 0 0 0 1 1 1 2 3 4\n', 'tourpull 0 0 0 1 1 1 2 3\n', 'tourpull 0 0 0 1 1 1 2 3 4 5\n', 'tourpull  0 0 0 1 1 1 2 3 4\n', 'tourpull -1 0 0 1 1 1 2 3 4\n', 'tourpull 1000 0 0 1 1 1 2 3 4\n',
    'tourpull 0 0 0 1234567890 1 1 2 3 4\n', 'tourpull 0 0 0 1 1 100000000000000000000 2 3 4\n', 'Tourpull 0 0 0 1 1 1 2 3 4\n', 'tourpull 0 0 0 1 1 1 2 3 4 \n', 'tourpull 0 0 0 1 1 1 2 3 4\r\r\n', 'tourpull 0 0 0 1 1 1 2 3 x\n', 'tourpull 0 0 0 1 1 1 2 3 \u0664\n'];
  const START = ['$local = Join-Path $script:RunDir $LocalName', "if (Test-Path -LiteralPath $local) { throw ('ADBWALK-REP: ' + $LocalName + ' exists already') }", "$script:LastPullPid = ''", "$p = Invoke-Shell ('pidof ' + $script:Pkg)", '$ids = @(Get-Pids $p.StdOut)', 'if ($ids.Count -eq 1) { $script:LastPullPid = [string]$ids[0] }', 'if ($ids.Count -ne 1) {', '[System.IO.File]::WriteAllBytes($local, (New-Object byte[] 0))', "if ($ids.Count -eq 0) { return 'app not running at pull' }", "return 'several app pids at pull'", '}'];
  // Round 2: Save-TourLog's start = Save-Log's, but the `exists already` throw sets the recovery kind of the Write-TourFail rule first.
  const RULE = "if (($St.Name -ceq 's2') -and ($Part -cne 'final pull')) { $script:MemTourRecover = 'ui' } else { $script:MemTourRecover = 'front' }";
  const START_TOUR = [START[0], 'if (Test-Path -LiteralPath $local) {', RULE, "throw ('ADBWALK-REP: ' + $LocalName + ' exists already')", '}', ...START.slice(2)];
  const LOGRE_JS = new RegExp(LOGRE || '(?!)');
  // The line check of LINECHK run in JavaScript on a pulled text: the number of refused lines ($nb).
  const nbOf = (txt) => { const pl = txt.split('\n'); let nb = 0; for (let q = 0; q < pl.length - 1; q++) if (!LOGRE_JS.test(pl[q])) nb++; if (pl[pl.length - 1].length !== 0) nb++; return nb; };
  const GOODL = '12-01 10:00:01.400  4301  4320 I DOTNET  : 12-01 10:00:01.4000|info|1: [P1] chat read rows=100 passes=1 ms=40';
  const sl = st('Save-Log');
  const SAY = "Say-Log ('  mem-tour ' + $St.Name + ' ' + $Part + ': ' + $rc + ' lines on the phone, ' + $kc + ' candidates, ' + $nl + ' pulled; logcat ' + $lm + ' ms, prefilter ' + $pm + ' ms, filter ' + $fm + ' ms')";
  const ENTRY = '$St.Pulls.Add([ordered]@{ file = $LocalName; phoneLines = $rc; candidates = $kc; lines = [int]$nl; logcatMs = $lm; prefilterMs = $pm; filterMs = $fm })';
  const p6 = {
    order: same(failsNow, FAILS),
    limit: iN > 0 && same(stl.slice(iN, iN + 3), LIMIT) && stl[iN + 3] === FAILS[1] && stl[iN - 1] === FAILS[0],
    answerRe: ansRe === CONTRACT_ANSWER_RE && countOf(D, '$script:TourAnswerRe') === 2,
    answerRule: (() => { const i = stl.indexOf(ANS[0]); return i > 0 && same(stl.slice(i, i + 5), ANS) && stl[i + 5] === FAILS[2]; })(),
    answerJs: GOOD.every(answerOf) && BADA.every((x) => !answerOf(x)),
    startAsSaveLog: same(stl.slice(1, 1 + START_TOUR.length), START_TOUR) && same(sl.slice(1, 1 + START.length), START) && countOf(D, RULE) === 2,
    numbers: (() => { const i = stl.indexOf(NUM[0]); return i > 0 && same(stl.slice(i, i + NUM.length), NUM) && stl[i + NUM.length] === FAILS[3] && stl[i - 1].startsWith('$t3 = '); })(),
    consistent: stl.indexOf(FAILS[12]) === stl.indexOf(FAILS[11]) + 1 && stl.indexOf(FAILS[12]) === stl.indexOf(PULL) - 1
      && (() => { const i = stl.indexOf(NL), e = i + 1 + LINECHK.length; return i > 4 && same(stl.slice(i - 4, i), TRY_HEAD) && stl.indexOf(TRY_HEAD[0]) === stl.indexOf(PULLFAIL[0]) + PULLFAIL.length
        && same(stl.slice(i + 1, e), LINECHK) && stl[e] === TRY_END && same(stl.slice(e + 1, e + 1 + AFTER.length), AFTER) && stl[e + 1 + AFTER.length] === ENTRY
        && stl.filter((l) => l === TXT).length === 1 && stl.filter((l) => /\btry\b|\bcatch\b/.test(l)).length === 2 && countOf(fn('Save-TourLog'), 'ReadAllBytes') === 1; })(),
    lineCheckJs: LOGRE_JS.test(GOODL) && nbOf('') === 0 && nbOf(GOODL + '\n' + GOODL + '\n') === 0 && nbOf('Binary file /data/local/tmp/adbwalk-cand.txt matches\n') === 1
      && nbOf(GOODL + '\nBinary file /data/local/tmp/adbwalk-cand.txt matches\n') === 1 && nbOf(GOODL) === 1 && nbOf(GOODL + ' X\n') === 1 && nbOf(GOODL + '\r\n') === 1 && nbOf(GOODL.replace('rows=', 'rows\u0000=') + '\n') === 1,
    successLine: stl.filter((l) => l === ENTRY).length === 1 && stl.filter((l) => l === SAY).length === 1 && stl[stl.length - 2] === "return ''" && stl.indexOf(SAY) === stl.length - 3,
  };
  ok(F(p6).length === 0,
    '★ tourfix A (p6 failTable): Save-TourLog ends the tour (Stop-TourLog) in the order of contract § 3 — no pull command, `no answer in <L> s` (L = 3 * N + 20, the limit of the one Invoke-Shell), `answer not readable` (adb exit not 0, or stdout not exactly one line matching the contract answer regex; JavaScript: 3 answers accepted, 15 refused), a = 127 `the phone has no timeout command`, a = 124 / 137 `logcat did not end in <N> s`, a != 0 `logcat exit <a>`, b / c = 124 / 137 `the prefilter / filter did not end in <N> s`, b / c not 0 / 1 `prefilter / filter exit <x>`, b = 1 and c = 0 `filter matched with no candidate`, t not rising `phone clock not readable`, k > r or b = 0 not exactly when k >= 1 `answer not consistent` (right before the pull) and, after the pull, the pulled count > k or c = 0 not exactly when it is >= 1, or (the PC-side line check, held by text) a pulled line that [regex]::IsMatch(<line>, $script:LogRe) refuses or a last line without its LF, `answer not consistent` (the local file removed first; the rule run in JavaScript refuses `Binary file ... matches`, a cut last line, a CR, a NUL, " X" and passes a good line; the read of the local file and the check sit in ONE try after `$nl = 0` and `$nb = 0`, whose catch sets `$nb = 1`, so a local file that cannot be read also ends the tour there with `answer not consistent`, the local file removed); the parsed numbers ($num: the exits, the counts, the times only when the clock rose) built right after the parse and passed from the a = 127 line on; the line ends are matched ordinally; its start is the start of Save-Log (the local file, the one pid, $script:LastPullPid), but the `exists already` throw sets the recovery kind of the Write-TourFail rule first; success = one pulls entry (file, phoneLines, candidates, lines, logcatMs, prefilterMs, filterMs) and the one console + walk.log line of § 3 — failing: ' + JSON.stringify(F(p6)));

  /* ── p7 · the parts ── */
  const s1 = st('Invoke-MemTourS1'), vw = st('Invoke-MemTourViewer'), s2 = st('Invoke-MemTourS2');
  const PART_S1 = "if ((($k + 1) % $script:Tm['memTourPartOpens']) -eq 0 -and ($k + 1) -lt $asked) { Invoke-MemTourPart $St }";
  const PART_VW = "if (($i % $script:Tm['memTourPartViewer']) -eq 0 -and $i -lt $asked) { Invoke-MemTourPart $St }";
  const iK = s1.indexOf(PART_S1), iV = vw.indexOf(PART_VW);
  const PART_BODY = ['{', '$pk = $St.Parts.Count + 1', "$name = 'android-walk-mem-tour-' + $St.Name + '-p' + $pk.ToString($script:Inv) + '.txt'", "Invoke-MemTourPull $St $name ('part ' + $pk)", '$St.Parts.Add($name)',
    '$rk = $script:MemTourRecover', "if ($St.Name -ceq 's2') { $script:MemTourRecover = 'ui' } else { $script:MemTourRecover = 'front' }", "[void](Invoke-ShellReq 'logcat -c')", '$script:MemTourRecover = $rk', 'Save-RunJson $false', '}'];
  const iOpen = s2.indexOf("Invoke-MemTourPull $St 'android-walk-mem-tour-s2-open.txt' 'open pull'");
  const noPartIn = ['Invoke-MemTourTop', 'Invoke-MemTourS0', 'Invoke-MemTourS2', 'Invoke-MemTourS3', 'Invoke-MemTourS4', 'Invoke-MemTourS5', 'Invoke-MemTourChatHome', 'Invoke-MemTourReads'];
  const PULLS = [['s0', "'android-walk-mem-tour-s0.txt' 'final pull'"], ['s1', "'android-walk-mem-tour-s1.txt' 'final pull'"], ['s2', "'android-walk-mem-tour-s2-open.txt' 'open pull'"], ['s2', "'android-walk-mem-tour-s2.txt' 'final pull'"], ['s3', "'android-walk-mem-tour-s3.txt' 'final pull'"], ['s4', "'android-walk-mem-tour-s4.txt' 'final pull'"], ['s5', "'android-walk-mem-tour-s5.txt' 'final pull'"]];
  // The part plan of the walk (the two held conditions) against the parser's held formulas, over every asked / part size of the map ranges.
  let planBad = 0;
  for (let a = 1; a <= 50; a++) for (let po = 1; po <= 50; po++) { let w = 0; for (let k = 0; k < a; k++) if ((k + 1) % po === 0 && k + 1 < a) w++; if (w !== Math.floor((a - 1) / po)) planBad++; }
  for (let a = 1; a <= 20; a++) for (let pv = 1; pv <= 20; pv++) for (let o = 0; o <= a; o++) { let w = 0; for (let i = 1; i <= o; i++) if (i % pv === 0 && i < a) w++; if (w !== Math.floor(Math.min(o, a - 1) / pv)) planBad++; }
  const p7 = {
    s1Part: iK > 0 && s1[iK + 1] === '}' && s1[iK - 1] === '}' && s1.indexOf('for ($k = 0; $k -lt $asked; $k++) {') < iK && s1.indexOf('Save-RunJson $false') === iK + 2,
    viewerPart: iV > 0 && vw[iV - 1] === "$S2['viewerOpened'] = [int]$S2['viewerOpened'] + 1" && vw[iV + 1] === '}' && vw[iV + 2] === "return 'ok'",
    partBody: same(st('Invoke-MemTourPart'), PART_BODY),
    onlyTwoCalls: countOf(D, 'Invoke-MemTourPart') === 3 && countOf(D, 'Invoke-MemTourPart $St') === 2 && noPartIn.every((n) => fn(n).length > 0 && !fn(n).includes('Invoke-MemTourPart')),
    openPullNoClear: iOpen > 0 && !s2.slice(iOpen).some((l) => l.includes('logcat -c')) && !vw.some((l) => l.includes("'logcat -c'")) && !st('Invoke-MemTourTop').some((l) => l.includes('logcat -c')),
    pullNames: PULLS.every(([s, a]) => countOf(D, 'Invoke-MemTourPull $St ' + a) === 1) && countOf(D, 'Invoke-MemTourPull $St ') === 8
      && same(st('Invoke-MemTourPull').slice(1, -1), ['$n = Save-TourLog $LocalName $St $Part', 'if ($n) { Add-MemTourNote $St $n }', "Assert-MemTourPid $St $script:LastPullPid 'the log pull'"]),
    planAgrees: planBad === 0,
  };
  ok(F(p7).length === 0,
    '★ tourfix A (p7 parts): s1 pulls a part after open k+1 when (k+1) % memTourPartOpens = 0 and k+1 < asked (the last statement of the open loop, after the BACK or the recovery); s2 only in Invoke-MemTourViewer right after the success counter, when i % memTourPartViewer = 0 and i < asked; Invoke-MemTourPart = the pull android-walk-mem-tour-<state>-p<k>.txt (`part <k>`), the parts list, then logcat -c (the recovery kind of the Write-TourFail rule for a part set before it: \'ui\' in s2, else \'front\'; the state\'s kind put back after it), then run.json; no other call (none in Invoke-MemTourTop, s0, s2 outside the viewer, s3, s4, s5); no logcat -c after the s2 open pull; every pull of the tour names its part (final pull / open pull) and goes through Save-TourLog; the walk\'s part counts equal the parser\'s formulas over the map ranges (the held texts, modelled in JavaScript) — failing: ' + JSON.stringify(F(p7)) + ' planBad=' + planBad);

  /* ── p8 · the map and the keys ── */
  let map = null; try { map = JSON.parse(readFileSync(join(root, 'scripts/device/a52s.json'), 'utf8')); } catch { map = null; }
  const doc = st('Get-MemTourDoc'), nm = st('New-MemTour'), est = st('Get-MemTourEstimateSec');
  const p8 = {
    values: !!map && map.timing.memTourPullSec === 45 && map.timing.memTourPartOpens === 8 && map.timing.memTourPartViewer === 4,
    ranges: /memTourPullSec = @\(5, 300\); memTourPartOpens = @\(1, 50\);\s+memTourPartViewer = @\(1, 20\) \}/.test(D) && countOf(D, 'memTourPullSec = @(') === 1,
    runJsonTop: doc.includes("if ($script:Tm.ContainsKey('memTourPartOpens')) { $o['partOpens'] = [int]$script:Tm['memTourPartOpens'] }") && doc.includes("if ($script:Tm.ContainsKey('memTourPartViewer')) { $o['partViewer'] = [int]$script:Tm['memTourPartViewer'] }")
      && doc.indexOf("if ($script:Tm.ContainsKey('memTourPartOpens')) { $o['partOpens'] = [int]$script:Tm['memTourPartOpens'] }") === doc.indexOf("$o['tap'] = $t.Tap") + 1,
    runJsonState: doc.includes("if ($st.Parts.Count -ge 1) { $e['parts'] = $st.Parts }") && doc.includes("if ($st.Pulls.Count -ge 1) { $e['pulls'] = $st.Pulls }") && nm.includes('Parts = (New-Object System.Collections.Generic.List[string]); Pulls = (New-Object System.Collections.Generic.List[object]) }'),
    estimate: est.includes("$sum += 5 * [math]::Floor(($t['memTourOpens'] - 1) / $t['memTourPartOpens'])") && est.includes("$sum += 5 * [math]::Floor(($t['memTourViewerOpens'] - 1) / $t['memTourPartViewer'])"),
  };
  ok(F(p8).length === 0,
    '★ tourfix A (p8 map): a52s.json timing memTourPullSec 45, memTourPartOpens 8, memTourPartViewer 4; $script:MemTourKeys holds their ranges 5..300, 1..50, 1..20 (absent = a gap, outside = a usage error, the memtour rule); run.json memTour gets partOpens / partViewer after tap (each only when read), a state parts (when >= 1) and pulls; Get-MemTourEstimateSec adds about 5 s per planned part of s1 and s2 — failing: ' + JSON.stringify(F(p8)));

  /* ── p9 · the parser ── */
  const plan = pst('Get-TourPartPlan'), rsl = pst('Read-TourStateLog'), tm = pst('Get-TourModel'), sn = pst('Test-SafeName');
  const PLAN = ["$asked = Get-TourInt (Get-Prop (Get-Prop $Tour 's1') 'asked')", "if (($null -ne $asked) -and ($asked -ge 1)) { $o.N = [long][Math]::Floor([double]($asked - 1) / [double]$kOpen) }",
    "$vo = Get-TourInt (Get-Prop $s2 'viewerOpened')", "$va = Get-TourInt (Get-Prop $s2 'viewerAsked')", '$top = [Math]::Min([long]$vo, [long]$va - 1)', '$o.N = [long][Math]::Floor([double]$top / [double]$kView)',
    "for ($k = 1; $k -le $o.N; $k++) { $names.Add('android-walk-mem-tour-' + $State + '-p' + $k.ToString($script:Inv) + '.txt') }", 'if ($o.N -gt 99) { $o.Why = $bad; return $o }', 'if ($got.Count -ne $names.Count) { $o.Why = $bad; return $o }', 'if (-not (Test-Same $got[$k] $names[$k])) { $o.Why = $bad; return $o }',
    "if ($takes -or ($got.Count -gt 0)) { $o.Why = 'memTour part keys not readable' }", 'if (($null -eq $kOpen) -or ($null -eq $kView) -or ($kOpen -lt 1) -or ($kView -lt 1)) {', "$bad = $State + ': the log parts are not the expected parts (' + $got.Count.ToString($script:Inv) + ' of ' + $o.N.ToString($script:Inv) + ')'"];
  // Round 3 (P3-1 / P3-2 / P3-3): the lines a break of one token leaves green in the source pins above, held by exact text (each once): the two
  // states that take parts, the branch that reads the parts (one expected part already), the part reasons missing / too large.
  const PLAN_TAKES = "$takes = (Test-Same $State 's1') -or (Test-Same $State 's2')";
  const RSL_LINES = ['if ($Plan.Why -ne \'\') { $o.PartWhy = $Plan.Why }', 'elseif ($Plan.Names.Length -gt 0) {', "$w = 'unreadable'", "if ($p.Why.EndsWith(' missing', [StringComparison]::Ordinal)) { $w = 'missing' }",
    "elseif ($p.Why.EndsWith(' too large', [StringComparison]::Ordinal)) { $w = 'too large' }"];
  const iPm = rsl.indexOf('foreach ($mg in $p.Msgs) { $joined.Add($mg) }'), iOm = rsl.indexOf('foreach ($mg in $own.Msgs) { $joined.Add($mg) }');
  const alt1 = (/^\$tourAlt = '((?:[^']|'')*)'$/.exec(sn.find((l) => l.startsWith("$tourAlt = '")) || '') || [])[1];
  const TF_ALT = "$tourAlt = $tourAlt + '|android-walk-mem-tour-(s1|s2)-p[1-9][0-9]?\\.txt'";
  const alt2 = (/^\$tourAlt = \$tourAlt \+ '((?:[^']|'')*)'$/.exec(sn.find((l) => l.startsWith('$tourAlt = $tourAlt + ')) || '') || [])[1];
  const RS = alt1 && alt2 ? new RegExp('^(?:' + (unq(alt1) + unq(alt2)).slice(1) + ')$') : /(?!)/;
  const PART_OK = ['android-walk-mem-tour-s1-p1.txt', 'android-walk-mem-tour-s1-p9.txt', 'android-walk-mem-tour-s1-p10.txt', 'android-walk-mem-tour-s2-p99.txt', 'android-walk-mem-tour-s2-p3.txt'];
  const PART_BAD = ['android-walk-mem-tour-s1-p0.txt', 'android-walk-mem-tour-s1-p01.txt', 'android-walk-mem-tour-s1-p100.txt', 'android-walk-mem-tour-s3-p1.txt', 'android-walk-mem-tour-s0-p1.txt', 'android-walk-mem-tour-s4t-p1.txt', 'android-walk-mem-tour-s2-open-p1.txt',
    'android-walk-mem-tour-S1-p1.txt', 'android-walk-mem-tour-s1-p1.txt.bak', 'android-walk-mem-tour-s1-P1.txt', 'android-walk-mem-tour-s1-p1.png', '../android-walk-mem-tour-s1-p1.txt', 'android-walk-mem-tour-s1-p1.txt ', 'android-walk-mem-tour-s1-p-1.txt', 'android-walk-mem-tour-s1p1.txt'];
  const WHOLE = ['{', 'param($V)', "if (-not (($V -is [int]) -or ($V -is [long]) -or ($V -is [double]) -or ($V -is [decimal]))) { return 'not readable' }", '$d = [double]$V',
    "if ([double]::IsNaN($d) -or [double]::IsInfinity($d) -or ($d -lt 0) -or ($d -gt 1e12) -or ($d -ne [Math]::Floor($d))) { return 'not readable' }", 'return ([long]$d).ToString($script:Inv)', '}'];
  const row = pst('Format-TourPullRow');
  // Get-TourFlagsDiffer: the derived part names are read whenever the plan has them (also with a wrong run.json list), before the own pull.
  const FLAGS_PARTS = ['foreach ($pn in $plan.Names) {', '$pres = Read-FlagStates $pn $RunPath', 'foreach ($ln in $pres.Lines) { if (-not (Test-Same $ln $Asked)) { return $ln } }', '}', '$res = Read-FlagStates $exp $RunPath'];
  const TS = [...(((/^\$script:TourStates = @\(([^)]*)\)$/m.exec(P) || [])[1] || '').matchAll(/'([^']*)'/g))].map((m) => m[1]);
  const main = pst('Invoke-Main');
  const PULLS_LINE = 'if ($null -ne $tour) { [void]$md.Append((Format-TourPulls $tour)) }';
  const iRules = main.indexOf('foreach ($l in $script:TourReadingRules) { [void]$md.Append($l + "`n") }');
  const p9 = {
    joinOrder: iPm > 0 && iOm > iPm && rsl.indexOf('$o.Msgs = $joined.ToArray()') === iOm + 1 && rsl.includes('$own = Read-TourLog $Name $Expected $RunPath') && rsl.includes('$p = Read-TourLog $pn $pn $RunPath')
      && rsl.includes("$o.PartWhy = $State + ': log part ' + ($k + 1).ToString($script:Inv) + ' ' + $w") && rsl.includes("if ($o.PartWhy -ne '') { $o.Ok = $false; $o.Msgs = @() }"),
    modelUses: tm.includes('$plan = Get-TourPartPlan $t $e $s') && tm.includes('$x.Log = Read-TourStateLog $plan $s $lg $expLog $RunPath') && countOf(P, 'Read-TourStateLog ') === 2 && countOf(P, 'Get-TourPartPlan ') === 3 && countOf(pfn('Get-TourFlagsDiffer'), '$plan = Get-TourPartPlan $Tour $e $s') === 1,
    planFormulas: PLAN.every((l) => plan.filter((x) => x === l).length === 1),
    partLines: plan.filter((x) => x === PLAN_TAKES).length === 1 && plan.filter((x) => x.startsWith('$takes = ')).length === 1 && RSL_LINES.every((l) => rsl.filter((x) => x === l).length === 1)
      && rsl.indexOf(RSL_LINES[1]) === rsl.indexOf(RSL_LINES[0]) + 1 && rsl.filter((x) => x.includes('$Plan.Names.Length')).length === 2,
    flagsParts: (() => { const fd = pst('Get-TourFlagsDiffer'), i = fd.indexOf('$plan = Get-TourPartPlan $Tour $e $s'); return i > 0 && same(fd.slice(i + 1, i + 6), FLAGS_PARTS) && !fd.some((l) => l.includes('$plan.Why')); })(),
    s2Withholds: (() => { const i = tm.indexOf("if (-not $info['s2'].PartBad) { $g2.Add($whyS2) }"); return i > 0 && tm[i + 1] === 'elseif ($withFrom -gt 3) { $withFrom = 3; $withWhy = $whyS2 }' && same(TS, ['s0', 's1', 's2', 's3', 's4', 's4t', 's5']); })(),
    filesWhenRead: tm.filter((l) => l === "if ($x.Log.PartWhy -eq '') { foreach ($pf in $x.Log.Files) { $o.Files.Add($pf) } }").length === 1 && !tm.includes('foreach ($pf in $x.Log.Files) { $o.Files.Add($pf) }')
      && tm.filter((l) => l === 'if ($x.Log.OwnOk) { $o.Files.Add($expLog) }').length === 1,
    safeName: sn.filter((l) => l === TF_ALT).length === 1 && PART_OK.every((n) => RS.test(n)) && PART_BAD.every((n) => !RS.test(n)),
    wholeOnly: same(pst('Format-TourWhole'), WHOLE) && row.includes("foreach ($key in @('phoneLines', 'candidates', 'lines', 'logcatMs', 'prefilterMs', 'filterMs')) { $cells.Add((Format-TourWhole (Get-Prop $Pull $key))) }"),
    derivedNames: row.includes("for ($k = 1; $k -le 99; $k++) { $names.Add('android-walk-mem-tour-' + $State + '-p' + $k.ToString($script:Inv) + '.txt') }") && row.includes('foreach ($nm in $names) { if (Test-Same $fv $nm) { $file = Format-Span $nm } }') && row.includes("$file = 'not readable'") && row.filter((l) => l.includes('$cells.Add(')).length === 3
      && row.includes('$cells.Add((Format-Span $State))') && row.includes('$cells.Add($file)') && row.filter((l) => /\$fv\b/.test(l)).length === 2,
    mainLine: main.filter((l) => l === PULLS_LINE).length === 1 && iRules > 0 && main.indexOf(PULLS_LINE) === iRules + 2 && countOf(P, 'Format-TourPulls') === 2,
  };
  ok(F(p9).length === 0,
    '★ tourfix A (p9 parser): Read-TourStateLog reads each part (Read-TourLog) and joins their messages in order, THEN those of the own pull (one log; a failed part = `<state>: log part <k> missing|too large|unreadable` and no messages); Get-TourModel reads each state through it with the plan of Get-TourPartPlan, whose formulas are s1 floor((asked - 1) / partOpens) and s2 floor(min(viewerOpened, viewerAsked - 1) / partViewer), the names p1 .. p<n>, a list that differs = `<state>: the log parts are not the expected parts (<got> of <n>)`, a key absent alone or < 1 = `memTour part keys not readable` (the guard held by text; the parts are taken by s1 and s2: the `$takes` line held by text); the parts are read from ONE expected part on (`elseif ($Plan.Names.Length -gt 0) {` held by text, right after the plan reason line) and a failed part is named missing / too large / unreadable (the two EndsWith lines held by text); Get-TourFlagsDiffer reads the derived part names (Get-TourPartPlan Names, no test of the plan reason: also with a wrong run.json list) before the own pull; a failed s2 part withholds s3 and every later state ($withFrom 3 with the s2 reason; $script:TourStates = s0 s1 s2 s3 s4 s4t s5); the file list names the part files only when every part was read (PartWhy \'\') and keeps the own pull when it was read (OwnOk); Test-SafeName admits exactly android-walk-mem-tour-(s1|s2)-p[1-9][0-9]?.txt (JavaScript: 5 accepted, 15 refused); the Log pulls table prints only whole numbers 0..1e12 (Format-TourWhole) and a file name only as the DERIVED name it equals (its own pull, the s4 pull for s4t, the s2 open pull, the parts p1 .. p99 of s1 / s2: the loop held by text); one guarded Invoke-Main line under the reading rules — failing: ' + JSON.stringify(F(p9)));

  /* ── p10 · ASCII, no BOM, the PowerShell 5.1 subset ── */
  const bytesD = readFileSync(join(root, 'scripts/device/adb-walk.ps1')), bytesP = readFileSync(join(root, 'scripts/device/adb-walk-parse.ps1'));
  const asciiOk = (b) => !b.some((x) => x > 0x7e || (x < 0x20 && x !== 0x0a && x !== 0x0d && x !== 0x09)) && !(b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf);
  const codeOnly = (l) => l.replace(/'(?:[^']|'')*'/g, "''").replace(/"(?:[^"`]|`.)*"/g, '""');
  const added = ['Get-TourPullCmd', 'Write-TourFail', 'Stop-TourLog', 'Save-TourLog', 'Invoke-MemTourPart', 'Invoke-Preflight'].map(fn).concat(['Get-TourPartPlan', 'Read-TourStateLog', 'Format-TourWhole', 'Format-TourPullRow', 'Format-TourPulls'].map(pfn)).join('\n')
    + '\n' + SA_BRANCH.join('\n') + '\n' + PULLS_LINE + '\n' + TF_ALT;
  const addedCode = added.split('\n').map(codeOnly);
  const BAN = /\?\?|\?\.|&&|\|\||-AsHashtable|-Parallel|GetRelativePath|-AsByteStream|Join-String|Test-Json|utf8NoBOM|\s\?\s[^:]*\s:\s|\bclass\s|::new\(/;
  const p10 = {
    asciiNoBom: asciiOk(bytesD) && asciiOk(bytesP),
    noPs7: addedCode.length > 150 && !addedCode.some((l) => BAN.test(l)),
    noPidVar: !/\$pid\s*=/i.test(added),
  };
  ok(F(p10).length === 0,
    '★ tourfix A (p10 ps51): adb-walk.ps1 and adb-walk-parse.ps1 are ASCII with no BOM (Windows PowerShell 5.1 reads them as the ANSI code page) and the code tourfix adds (the five driver functions, Invoke-Preflight and the five parser functions, the `p=` branch, the part-name rule, the Invoke-Main line; string literals removed) uses none of ?? ?. && || a ternary -AsHashtable -Parallel GetRelativePath -AsByteStream Join-String Test-Json utf8NoBOM class ::new() and assigns no $PID — failing: ' + JSON.stringify(F(p10)) + ' ' + JSON.stringify(addedCode.filter((l) => BAN.test(l)).slice(0, 3)));
}
