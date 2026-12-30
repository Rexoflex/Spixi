/* ==== walkauto · A — the automatic Developer cards of scripts/device/adb-walk.ps1 (-Plan / -SelfTest, contract docs/contract-walkauto.md
 * § 3): the tables $script:AutoRows / $script:AutoShapes / $script:AutoNav / $script:AutoRe, the state pull Get-AutoPullCmd, the new allowlist
 * shapes, the frozen old pull, the head comment.
 *
 * LIMITS (#1735, stated in the FIRST version). Pure node: CI has no PowerShell step, so this is a SOURCE-TEXT pin on the script (the <# #>
 * header and whole-line comments dropped where code is read; a line is compared as its trimmed text; function bodies are cut by brace
 * matching). What runs here as JavaScript is evaluated from the script's OWN text: the Label expressions of $script:AutoRows (single-quoted
 * literals, [char]0xNNNN and +, nothing else: an unknown term makes w1 red), the AutoRe literal (as a JavaScript RegExp: the subset used has the
 * same meaning in .NET, in toybox grep -E and in JavaScript), the regexes of $script:ShellAllow and of the two pull-target checks (PowerShell
 * \z -> $), Get-AutoPullCmd (its guard and its one return of literals and $script: values). It CANNOT see what PowerShell does at run time:
 * that the screen read is deleted, that a tap is sent only after the focus check, the scroll, the plan validator, the order of a card, the exit
 * codes, the results.md lines. The executing twin scripts/pins-walkauto/b-auto-run.mjs (pwsh 7.4.6 + the fake adb of fixtures/) covers those;
 * nothing here or there ran on Windows PowerShell 5.1 or on a phone (uiautomator on Android 14, toybox grep -E with this pattern). The labels
 * and the C# fixed words are compared as the files say them today: a row the app shows under another label in another locale (sq-al) is
 * out of scope (the walk is an English-locale tool). NOT caught here: a change inside a helper the new code calls (Invoke-Shell, Invoke-Adb,
 * Get-Pids, Test-AppFront: the pins of other batches hold those).
 *   w1 rows      — $script:AutoRows: 20 entries, each on ONE line, in the card's order = the rows of src/shells/dev.html mountFlagsDev (the 14
 *                  fallback strings, then SWITCH_ROWS) by name AND exact label (the curly apostrophe and the em dashes as [char] values: the
 *                  file stays ASCII); the names of Spixi/Utils/SwitchRowRules.cs Rows = the last six, in order; each Shape a key of AutoShapes
 *                  and each Field a {field} of that shape's text, exactly once over the table
 *                  Re-based by merge train 5 (idlefix + bgpause, no git conflict): the card has two more rows, `unobservedlimit` and
 *                  `netpause`, that the walk script does not set (the train's prompt: no AUTO card for them, no file of
 *                  scripts/device/** changed). They are the closed list NOT_AUTO: each must stand exactly once in SWITCH_ROWS and in
 *                  SwitchRowRules.Rows, and the 20 rows of the table = the card's rows without them; any other new row is red as
 *                  before. A later batch that adds them to $script:AutoRows empties NOT_AUTO. Every other rule is unchanged.
 *                  Re-based by renewkeys: the card has a ninth row not set by the walk script, `addagain` (flagAddAgain, "Add again" on the
 *                  Add contact card; the batch changes no file of scripts/device/**): NOT_AUTO holds three names and the derived counts
 *                  (6 + NOT_AUTO.length) read nine switch rows in dev.html and in SwitchRowRules.Rows; the 20 rows of the table stay.
 *                  honesttick re-base: a tenth row not set by the walk script, `openfail` (flagOpenFail; no file of scripts/device/** changes):
 *                  NOT_AUTO holds four names and the derived counts read ten switch rows in dev.html and in SwitchRowRules.Rows; the 20 stay.
 *                  Re-based by fixb7: a tenth row not set by the walk script, `pushrow` (flagPushRow); NOT_AUTO holds four names, the counts read ten.
 *                  Merge train 7: both tenth rows together (`openfail` tenth, `pushrow` eleventh): NOT_AUTO holds five names, `openfail`
 *                  first, and the derived counts read eleven; the 20 stay.
 *   w2 shapes    — $script:AutoShapes: the 11 keys in the contract's order with their triggers; each text's fixed words and its {fields} =
 *                  the literals of the C# builder that writes the line (S16PassRules.flagsLine, S17Rules.flagLine, S17MomentRules.flagLine,
 *                  S11MediaRules.fileSizeFlagLine, S20GRules.flagLine, V1AMRules.flagLineIxiHelp / flagLineHints, SafetyRules.flagsLine,
 *                  MediaAutoFlags.flagsLine, MediaWordFlags.flagsLine, P1Perf's "[P1] " + MemoryFlags.flagsBody); the start builders are
 *                  logged INSIDE the body of SpixiFlags.init (cut by brace matching: C# strings, chars and comments skipped), the lazy ones by
 *                  their own Logging.info / MemoryFlagsLine.state
 *   w3 autoRe    — $script:AutoRe = the line head of $script:LogRe + the 11 shapes ({x} -> [01], [ ] escaped, joined by |) + )$, whole;
 *                  no class but [01] in its message group; run in JavaScript it passes every shape with every 0/1 value in a real line
 *                  shape and refuses the near misses (a word changed, a 2, text appended, an address appended, [FLAGS] warmidle=..., a pid-only
 *                  line, a field missing, a double space, another case, [P1] without its words, the mediagate=1 of the start line alone)
 *   w4 autoPull  — Get-AutoPullCmd, evaluated from its own statements, is for pid 4301 EXACTLY `logcat -d --pid=4301 -v threadtime -s
 *                  DOTNET:I | grep -E '<AutoRe>' > /data/local/tmp/adbwalk-log.txt`, '' for a pid that is not 1..9 digits; the LogPullPrefix
 *                  branch of Test-ShellAllowed accepts it (and the old pull) whole and refuses near misses
 *   w5 allow     — ShellAllow = the 34 base entries (SHA-256) + exactly the dump, its rm -f and the piece `umask 077`, run in JavaScript (the
 *                  general branch: the metacharacter rule, the split on ; and |, the trim): the commands the script SENDS (the dump
 *                  `umask 077; rm -f <ui>; uiautomator dump <ui>` of Read-AutoDump and `umask 077; rm -f <shot>; screencap -p <shot>` of Save-AutoShot, evaluated
 *                  from their own statements; the swipe at x = 20) pass, their near misses (another umask, umask with a tail, && ...) do not;
 *                  `umask 077` alone passes too (a piece of the split rule: recorded, harmless); the four count polls = the
 *                  contract strings, in FramePoll and in PipedCmds; the ui pull: Test-UiPullTarget admits exactly ui-NN.xml (2..4 digits),
 *                  Test-LocalPullTarget still refuses it, Assert-AdbCommand sends the ui file only to Test-UiPullTarget and the old phone
 *                  files only to the old check; PhoneFiles unchanged (the ui file is not in it)
 *   w6 frozen    — $script:LogRe, LogPullPrefix, LogPullSuffix, PhoneFiles and Get-LogPullCmd byte-identical to the base 5b12266b (SHA-256)
 *   w7 navPlan   — $script:AutoNav exact; the built-in self-test = contract § 3.5 (batch selftest, ST-OFF v1hints 0, ST-ON v1hints 1)
 *   w8 head      — the head comment states, in its walkauto safety bullets, the read rule (uiautomator dump, ui-NN.xml, deleted at once unless
 *                  -KeepUiRead) and the focus rule of the read (the focus checked before and after the dump, a foreign window); in the walkauto
 *                  paragraph the plan rule (the plan is data, checked before any adb command; no text of a plan is ever tapped or searched,
 *                  the navigation bullet); and somewhere the model check (the phone model of a52s.json, in the pre-flight / before any input)
 *   w9 ascii     — the script is ASCII with no BOM (Windows PowerShell 5.1 reads a file without a BOM as ANSI)
 *   w10 round1   — the rules of the #46 round 1 fix list as the script states and holds them: the constants $script:AutoTapBandPx = 150,
 *                  $script:AutoSwipeInsetPx = 20, $script:AutoSafetyRows (the eight safety rows), $script:AutoShotLine, $script:AutoPlanNameRe
 *                  exactly; Get-AutoKept keeps a text that starts with AutoNav.Hub (round 2: no space needed) as AutoNav.Hub alone; Test-AutoInView refuses a top in
 *                  the band; the check PNGs are shot-autochk-NN (Invoke-AutoCheck and the sweep); Invoke-Preflight stops mode auto when Do not
 *                  disturb is not on; the head comment states the hub rule (exactly / starts with), the language note of the stop line, the
 *                  fifth phone file (rm -f only these five), the DND stop, the band, the swipe x, the screenshot line, the WARNING line, the
 *                  plan name rule, the transfer rules and the accessibility pause during a dump. Source text only: the twin (b-auto-run c1,
 *                  c20 .. c31) runs them.
 *   w11 round2   — the rules of the #46 round 2 fix list: $script:AutoTapFloorPx = 450 used by Test-AutoInView, Invoke-AutoTap and
 *                  Get-AutoSwipeText; $script:AutoKeepMarker = 'keep-ui.txt' used by the main block and Clear-AutoOldReads; the provisional
 *                  RESULT line and the "logged (pull a, before the tap)" label of Get-AutoResultText; Write-AutoProvisional called in
 *                  Invoke-AutoTap and after both state pulls; Test-AutoDnd at the start of Invoke-AutoCard; $nodes = $null after pull a;
 *                  Clear-AutoTransfer tests a Leaf; the main finally writes the auto results BEFORE Restore-Phone; the head comment states
 *                  the console tee file, the killed-window sweep, the floor, the zen read per card, the provisional results and the
 *                  "stopped at" rule. Source text only: the twin (b-auto-run c19, c32 .. c41) runs them.
 *   w12 round3   — the rules of the #46 round 3 fix list: Invoke-AutoTap marks the row and writes the provisional results.md (a failed
 *                  run-folder write = Fail with no tap) BEFORE its focus check, and the focus check comes right before the input tap, the
 *                  old state put back on a failed check; Write-AutoFile = temp file + move; Write-AutoResults writes (one retry, the copy
 *                  whatever) before its console lines and sets AutoWritten after the writes; the normal-end call in a try; the RESTORE FAILED
 *                  line of Add-AutoRestoreLine after Restore-Phone in the main finally; Clear-AutoOldReads skips links and sweeps
 *                  shot-autochk-NN.png; Save-AutoShot checks the focus right after the screencap; Test-AutoDnd's two reasons; the entry,
 *                  the rows and the page box scoped to their WebView (Get-AutoWvOf, -Scope). Source text only: b-auto-run c43 .. c49 run them.
 *   w13 round4   — the rules of the #46 round 4 fix list: Get-AutoWvOf collects the DISTINCT WebViews of a marker (more than one = Fail
 *                  "the <Account hub | Developer page> is ambiguous"), used by the hub test of Open-AutoDevPage, the entry, the rows and the
 *                  page box; the entry is only a clickable android.widget.Button; Write-AutoProvisional retries each file once and needs the
 *                  copy too when its base folder exists; a provisional write after the put-back of a failed focus check; exit 1 when no final
 *                  text was written; Clear-AutoTransfer deletes <copy>.tmp too; the head comment says so. Source text only: b-auto-run c19,
 *                  c26, c50 .. c54 run them.
 * Deliberate breaks (#802): the builder's report of batch walkauto, one one-token mutation per key in a scratch copy of the tree. */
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
    if (c === "'") { k++; while (k < t.length) { if (t[k] === "'") { if (t[k + 1] === "'") { k += 2; continue; } break; } k++; } k++; continue; }
    if (c === '"') { k++; while (k < t.length) { if (t[k] === '`') { k += 2; continue; } if (t[k] === '"') { if (t[k + 1] === '"') { k += 2; continue; } break; } k++; } k++; continue; }
    if (c === '`') { k += 2; continue; }
    if (c === '{') d++; else if (c === '}' && --d === 0) return t.slice(o, k + 1);
    k++;
  }
  return null;
};
// The first {...} at/after `from` in C# text, returned WITHOUT its comments; skips "..." (backslash escapes), '.' chars, // and /* */
// comments while it counts braces (a verbatim @"..\" string is not handled: none in SpixiFlags.init).
const csMatch = (t, from) => {
  const o = t.indexOf('{', from); if (o < 0) return null;
  let d = 0, k = o, out = '';
  while (k < t.length) {
    const c = t[k], n = t[k + 1];
    if (c === '/' && n === '/') { const e = t.indexOf('\n', k); if (e < 0) return null; k = e; continue; }
    if (c === '/' && n === '*') { const e = t.indexOf('*/', k + 2); if (e < 0) return null; k = e + 2; continue; }
    if (c === '"' || c === "'") { const s = k; k++; while (k < t.length && t[k] !== c) { if (t[k] === '\\') k++; k++; } k++; out += t.slice(s, k); continue; }
    out += c;
    if (c === '{') d++; else if (c === '}' && --d === 0) return out;
    k++;
  }
  return null;
};
const fnPS = (t, name) => { const m = new RegExp('^function ' + name.replace(/[\\^$.*+?()[\]{}|-]/g, '\\$&') + '\\b', 'm').exec(t); return m ? (psMatch(t, m.index) || '') : ''; };
const lines = (t) => t.split('\n').map((l) => l.trim()).filter(Boolean);
const unq = (s) => s.replace(/''/g, "'");
const lit = (D, name) => { const m = new RegExp('^\\$script:' + name + " = '((?:[^']|'')*)'\\s*$", 'm').exec(D); return m ? unq(m[1]) : null; };
const jsRe = (ps) => new RegExp(ps.replace(/\\z/g, '$'));
const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// A PowerShell string expression: optional outer ( ), terms joined by ` + ` outside quotes: '...' ('' = '), [char]0xNNNN / [char]NNNN, $script:<name>
// (from env); anything else -> null.
const splitPlus = (e) => { const out = []; let cur = '', q = false; for (let i = 0; i < e.length; i++) { const ch = e[i]; if (ch === "'") { if (q && e[i + 1] === "'") { cur += "''"; i++; continue; } q = !q; } if (!q && e.startsWith(' + ', i)) { out.push(cur); cur = ''; i += 2; continue; } cur += ch; } out.push(cur); return out.map((x) => x.trim()); };
export function psStr(expr, env = {}) {
  let e = expr.trim();
  if (e.startsWith('(') && e.endsWith(')')) e = e.slice(1, -1).trim();
  let v = '';
  for (const t of splitPlus(e)) {
    let m;
    if (/^'(?:[^']|'')*'$/.test(t)) v += unq(t.slice(1, -1));
    else if ((m = /^\[char\]0x([0-9A-Fa-f]{1,4})$/.exec(t))) v += String.fromCharCode(parseInt(m[1], 16));
    else if ((m = /^\[char\]([0-9]{1,5})$/.exec(t))) v += String.fromCharCode(Number(m[1]));
    else if (t in env && typeof env[t] === 'string') v += env[t];
    else return null;
  }
  return v;
}
// The entries of an `$script:<name> = [ordered]@{` table, one per line, up to its closing `}`.
const tableLines = (D, name) => { const i = D.indexOf('$script:' + name + ' = [ordered]@{\n'); if (i < 0) return null; const body = psMatch(D, i); return body ? body.slice(1, -1).split('\n').map((l) => l.trim()).filter(Boolean) : null; };

// ── the contract (§ 3.2) and the frozen base 5b12266b ──
export const SHAPE_KEYS = [['start16', 'start'], ['s17bridge', 'start'], ['s17moments', 'start'], ['s20filesize', 'start'], ['s20g', 'start'], ['v1ixihelp', 'start'], ['v1hints', 'start'], ['safety', 'start'],
  ['autoword', 'chat'], ['mediaword', 'account'], ['memlean', 'background']];
export const ROW_FIELD = { securepass: 'securepass', mediagate: 'mediagate', s17: 's17bridge', s17m: 's17moments', s20size: 's20filesize', s20g: 's20g', v1ixihelp: 'v1ixihelp', v1hints: 'v1hints',
  safeappid: 'safeappid', safestorage: 'safestorage', safepick: 'safepick', nativeconfirm: 'nativeconfirm', historylock: 'historylock', winappmarker: 'winappmarker',
  mediaautoword: 'autoword', mediasettings: 'settings', mediaresend: 'resend', memcollect: 'memcollect', cachetrim: 'cachetrim', invskipblock: 'invskipblock' };
export const NAV = { Hub: 'How to use Spixi', Entry: 'Developer', Card: 'Release flags (a change acts after a restart)' };
export const POLLS = { autostart: 'FLAGS..s20g=', autoword: 'FLAGS..mediagate.autoword=', automediaword: 'FLAGS..mediaword.settings=', automemlean: 'P1..flags.memlean' };
export const BASE = {
  '$script:LogRe ': '496b7254ecc65bd682a6981ef64d24a12010deb4e29fa828f7612a814b2f1251', '$script:LogPullPrefix ': 'df5727deb1033f2bd896620e46cbb56434b02425f282832cc6e211ac87f9fea6',
  '$script:LogPullSuffix ': 'ad1bc80ab342a4e0762f7f2e763ebd9ab173eb8cbb5db56ff77d76cfff2c9b79', '$script:PhoneFiles ': '7520645693e5e11429a53119fb4e781a2399c98a318a35607a3f44e8a3533ab9',
  'Get-LogPullCmd': '11401bdd230fe9d0245955048f6d99162e4a75fb17b2646b4f8d89fb7dcc56e1', shellAllow34: '810f08d8903c4d537080d037749e72dd18a895b7e89c419efb658acf2bf79058',
};
const NEW_ALLOW = ['^uiautomator dump /data/local/tmp/adbwalk-ui\\.xml\\z', '^rm -f /data/local/tmp/adbwalk-ui\\.xml\\z', '^umask 077\\z'];
const LOGCMD = 'logcat -d -v threadtime -s DOTNET:I';
const PULL_TAIL = " > /data/local/tmp/adbwalk-log.txt";

export default async function (h) {
  const { ok, root, readFileSync, join } = h;
  const RAWBUF = readFileSync(join(root, 'scripts/device/adb-walk.ps1'));
  const RAW = String(RAWBUF).replace(/\r\n/g, '\n');
  const D = code(RAW);
  const DL = lines(D);
  const fn = (n) => fnPS(D, n);
  const st = (n) => lines(fn(n));
  const rd = (p) => String(readFileSync(join(root, p))).replace(/\r\n/g, '\n');

  /* ── w1 · the 20 rows ── */
  const rowLines = tableLines(D, 'AutoRows') || [];
  const ROWRE = /^([a-z0-9]+) = @\{ Label = (.+); Shape = '([a-z0-9]+)'; Field = '([a-z0-9]+)' \}$/;
  const rows = rowLines.map((l) => { const m = ROWRE.exec(l); return m ? { name: m[1], label: psStr(m[2]), shape: m[3], field: m[4] } : { bad: l }; });
  const dev = rd('src/shells/dev.html');
  const mfd = (() => { const i = dev.indexOf('function mountFlagsDev() {'); return i < 0 ? '' : dev.slice(i, dev.indexOf('\n  }\n', i)); })();
  const devRows = [...mfd.matchAll(/\['([a-z0-9]+)', strings\.[A-Za-z0-9]+ \|\| '((?:[^'\\]|\\.)*)'/g)].map((m) => [m[1], m[2]]);
  const swText = (() => { const i = dev.indexOf('const SWITCH_ROWS = ['); return i < 0 ? '' : dev.slice(i, dev.indexOf('];', i)); })();
  const swRows = [...swText.matchAll(/\['([a-z0-9]+)', '((?:[^'\\]|\\.)*)'\]/g)].map((m) => [m[1], m[2]]);
  const order = mfd.indexOf("rows.push(['winappmarker'") > 0 && mfd.indexOf('SWITCH_ROWS.forEach(') > mfd.indexOf("rows.push(['winappmarker'");
  const NOT_AUTO = ['unobservedlimit', 'netpause', 'addagain', 'openfail', 'pushrow', 'agentlook', 'agentformat', 'agentfield', 'everythread', 'agentthreads', 'phonefont', 'seennow', 'agentwork', 'albumgeo', 'avatarheal'];   // merge train 5: card rows the walk script does not set (see w1 above); renewkeys: the ninth row `addagain`; honesttick re-base: the tenth row `openfail` (the counts 6 + NOT_AUTO.length now read ten card rows after the six); train7: both keys, openfail first, then `pushrow` of fixb7 (eleven card rows after the six)
  const notAutoOnce = (names) => NOT_AUTO.every((n) => names.filter((x) => x === n).length === 1);
  const want20 = [...devRows, ...swRows.filter(([n]) => !NOT_AUTO.includes(n))];
  const srr = rd('Spixi/Utils/SwitchRowRules.cs');
  const srrNames = [...(/Rows = \{([\s\S]*?)\};/.exec(srr) || ['', ''])[1].matchAll(/\("([a-z0-9]+)", /g)].map((m) => m[1]);
  const shapeLines = tableLines(D, 'AutoShapes') || [];
  const SHRE = /^([a-z0-9]+) = @\{ Text = '((?:[^']|'')*)'; Trigger = '([a-z]+)' \}$/;
  const shapes = shapeLines.map((l) => { const m = SHRE.exec(l); return m ? { key: m[1], text: unq(m[2]), trigger: m[3] } : { bad: l }; });
  const shapeOf = (k) => shapes.find((s) => s.key === k);
  const fieldsOf = (t) => [...t.matchAll(/\{([a-z0-9]+)\}/g)].map((m) => m[1]);
  const allFields = shapes.flatMap((s) => (s.text ? fieldsOf(s.text) : []));
  const w1 = {
    found: rows.length === 20 && rows.every((r) => !r.bad && r.label !== null),
    devRead: devRows.length === 14 && swRows.length === 6 + NOT_AUTO.length && notAutoOnce(swRows.map(([n]) => n)) && order,
    namesLabels: same(rows.map((r) => [r.name, r.label]), want20.map(([n, l]) => [n, l.replace(/\\'/g, "'")])),
    switchRowRules: srrNames.length === 6 + NOT_AUTO.length && notAutoOnce(srrNames) && same(srrNames.filter((n) => !NOT_AUTO.includes(n)), rows.slice(14).map((r) => r.name)),
    fieldMap: rows.every((r) => ROW_FIELD[r.name] === r.field),
    shapeField: rows.every((r) => !!shapeOf(r.shape) && fieldsOf(shapeOf(r.shape).text).includes(r.field)),
    eachFieldOnce: allFields.length === 20 && new Set(allFields).size === 20 && same([...allFields].sort(), rows.map((r) => r.field).sort()),
  };
  ok(F(w1).length === 0,
    '★ walkauto A (w1 rows): $script:AutoRows holds the 20 Developer rows of the card "Release flags (a change acts after a restart)" one per line, in the card\'s order, each name and EXACT label (evaluated: the curly apostrophe and the em dashes as [char] values) = src/shells/dev.html mountFlagsDev (its 14 fallback strings, then SWITCH_ROWS after the safety rows); the six SwitchRowRules.Rows names = the last six; each Shape is a key of $script:AutoShapes whose text holds the row\'s {Field}; the 20 fields are the 20 {fields} of the 11 shapes, each once — failing: ' + JSON.stringify(F(w1)) + ' rows=' + rows.length + ' dev=' + devRows.length + '+' + swRows.length
    + (w1.namesLabels ? '' : ' first diff: ' + JSON.stringify(rows.map((r, i) => [r.name, r.label, want20[i]]).find(([n, l, w]) => !w || n !== w[0] || l !== w[1]) || null).slice(0, 300)));

  /* ── w2 · the 11 shapes = the C# builders ── */
  const U = (p) => rd('Spixi/Utils/' + p);
  const cls = (t, name) => { const i = t.indexOf('public static class ' + name); if (i < 0) return ''; const j = t.indexOf('public static class ', i + 10); return t.slice(i, j < 0 ? t.length : j); };
  const expr = (t, sig) => { const i = t.indexOf(sig); if (i < 0) return null; return t.slice(i + sig.length, t.indexOf(';', i)); };
  const csLits = (e) => (e === null ? null : [...e.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).filter((s) => s !== '1' && s !== '0'));
  const SF = U('SpixiFlags.cs');
  const initBody = (() => { const i = SF.indexOf('public static void init()'); return i < 0 ? '' : csMatch(SF, i) || ''; })();
  const p1Prefix = (/private const string Prefix = "((?:[^"\\]|\\.)*)";/.exec(U('P1Perf.cs')) || [])[1];
  const memBody = csLits(expr(cls(SF, 'MemoryFlags'), 'public static string flagsBody(int b) =>'));
  const CS = {
    start16: csLits(expr(U('S16PassRules.cs'), 'public static string flagsLine(bool securePass, bool mediaGate)')),
    s17bridge: csLits(expr(U('S17Rules.cs'), 'public static string flagLine(bool on)')),
    s17moments: csLits(expr(U('S17MomentRules.cs'), 'public static string flagLine(bool on) =>')),
    s20filesize: csLits(expr(U('S11MediaRules.cs'), 'public static string fileSizeFlagLine(bool on) =>')),
    s20g: csLits(expr(cls(U('RestoreMoves.cs'), 'S20GRules'), 'public static string flagLine(bool on) =>')),
    v1ixihelp: csLits(expr(U('V1AMRules.cs'), 'public static string flagLineIxiHelp(bool on) =>')),
    v1hints: csLits(expr(U('V1AMRules.cs'), 'public static string flagLineHints(bool on) =>')),
    safety: csLits(expr(U('SafetyRules.cs'), 'public static string flagsLine(bool appId, bool appStorage, bool pickName, bool nativeConfirm, bool historyLock, bool winAppMarker) =>')),
    autoword: csLits(expr(cls(SF, 'MediaAutoFlags'), 'public static string flagsLine(int b) =>')),
    mediaword: csLits(expr(cls(SF, 'MediaWordFlags'), 'public static string flagsLine(int b) =>')),
    memlean: memBody && p1Prefix ? [p1Prefix + memBody[0], ...memBody.slice(1)] : null,
  };
  const fixedOf = (t) => t.split(/\{[a-z0-9]+\}/).filter((x) => x !== '');
  const fieldWordsOk = (t) => { const p = t.split(/\{[a-z0-9]+\}/); const f = fieldsOf(t); return f.every((x, k) => p[k].endsWith(x + '=')) && p[p.length - 1] === ''; };
  const calls = ['S16PassRules.flagsLine(', 'S17Rules.flagLine(', 'S17MomentRules.flagLine(', 'S11MediaRules.fileSizeFlagLine(', 'S20GRules.flagLine(', 'V1AMRules.flagLineIxiHelp(', 'V1AMRules.flagLineHints(', 'SafetyRules.flagsLine('];
  const w2 = {
    keysTriggers: same(shapes.map((s) => [s.key, s.trigger]), SHAPE_KEYS),
    csFound: Object.values(CS).every((v) => Array.isArray(v) && v.length > 0),
    fixedWords: shapes.every((s) => !!s.text && same(fixedOf(s.text), CS[s.key] || null)),
    fieldWords: shapes.every((s) => !!s.text && fieldWordsOk(s.text)),
    startLogged: initBody.length > 200 && calls.every((c) => initBody.includes('Logging.info(' + c)),
    lazyLogged: cls(SF, 'MediaAutoFlags').includes('Logging.info(flagsLine(b))') && cls(SF, 'MediaWordFlags').includes('Logging.info(flagsLine(state))')
      && cls(SF, 'MemoryFlags').includes('MemoryFlagsLine.state(b);') && U('MemoryFlagsLine.cs').includes('P1Perf.line(MemoryFlags.flagsBody(b))'),
  };
  ok(F(w2).length === 0,
    '★ walkauto A (w2 shapes): $script:AutoShapes holds the 11 state lines in the contract\'s order with their triggers (8 start, chat, account, background); each text\'s fixed words and its {fields} (each field right after "<field>=") = the string literals of the C# builder that writes that line (S16PassRules / S17Rules / S17MomentRules / S11MediaRules / S20GRules / V1AMRules x2 / SafetyRules, logged INSIDE the body of SpixiFlags.init, its comments dropped; MediaAutoFlags / MediaWordFlags.flagsLine, logged once per process; "[P1] " of P1Perf + MemoryFlags.flagsBody through MemoryFlagsLine.state) — failing: ' + JSON.stringify(F(w2))
    + (w2.fixedWords ? '' : ' first diff: ' + JSON.stringify(shapes.map((s) => [s.key, s.text && fixedOf(s.text), CS[s.key]]).find(([, a, b]) => !same(a, b)) || null).slice(0, 300)));

  /* ── w3 · $script:AutoRe ── */
  const LOGRE = lit(D, 'LogRe') || '';
  const head = LOGRE.slice(0, LOGRE.indexOf(': ((') + 2);
  const AUTORE = lit(D, 'AutoRe') || '';
  const built = head + '(' + shapes.map((s) => (s.text || '').replace(/[\\[\]]/g, '\\$&').replace(/\{[a-z0-9]+\}/g, '[01]')).join('|') + ')$';
  const group = AUTORE.startsWith(head) ? AUTORE.slice(head.length) : '';
  const classes = group.replace(/\\[[\]]/g, '').match(/\[[^\]]*\]/g) || [];
  let R = null; try { R = new RegExp(AUTORE); } catch { R = null; }
  const L = (msg, pid = 4301) => '12-01 10:00:01.400  ' + pid + '  ' + (pid + 19) + ' I DOTNET  : 12-01 10:00:01.4000|info|1: ' + msg;
  const fill = (t, bits) => { let k = 0; return t.replace(/\{[a-z0-9]+\}/g, () => String(bits >> k++ & 1)); };
  const goodLines = shapes.flatMap((s) => { const n = fieldsOf(s.text || '').length; return Array.from({ length: 1 << n }, (_, b) => fill(s.text || '', b)); });
  const NEAR = ['[FLAGS] v1hints=2', '[FLAGS] v1hints=1 ', '[FLAGS] v1hints=1 x', '[FLAGS] v1hints=1 1AbcDefGhiJkLmNoPqRsTuVwXyZ123456789abcde', '[FLAGS] v1hints=', '[FLAGS] v1hint=1', '[flags] v1hints=1',
    '[FLAGS] warmidle=1 sparerearm=1 sparekeep=1 noemptydetail=1', '[FLAGS] s20addrhelp=1', '[FLAGS] securepass=1', '[FLAGS] securepass=1  mediagate=1', '[FLAGS] mediagate=1', '[FLAGS] mediagate autoword=01',
    '[FLAGS] mediaword settings=1', '[FLAGS] mediaword resend=1 settings=1', '[P1] flags memlean memcollect=1 cachetrim=1', '[P1] flags memlean', '[P1] memlean memcollect=1 cachetrim=1 invskipblock=1',
    '[FLAGS] safeappid=1 safestorage=1 safepick=1 nativeconfirm=1 historylock=1', 'x[FLAGS] v1hints=1', ' [FLAGS] v1hints=1', '[FLAGS]  v1hints=1', '[FLAGS] fixb5 opusmanaged=1 declineclears=1',
    '[FLAGS] s20g=1\n[FLAGS] s20g=1', '[WEBVIEW] WARNING [FLAGS] v1hints=1', 'Starting Spixi 0.9.30 (dev)', ''];
  const nearOpen = !R ? ['no regex'] : [...NEAR.map((m) => L(m)), '12-01 10:00:01.400  4301  4320 I DOTNET  : ', '12-01 10:00:01.400  4301  4320 I DOTNET  : 12-01 10:00:01.4000|info|1: ',
    '12-01 10:00:01.400  4301  4320 I OTHER  : 12-01 10:00:01.4000|info|1: [FLAGS] v1hints=1', '[FLAGS] v1hints=1'].filter((x) => R.test(x));
  const w3 = {
    literal: AUTORE.length > 200 && AUTORE === built && head.length > 60 && head.endsWith('[0-9]{1,6}: '),
    onlyBits: classes.length > 0 && classes.every((c) => c === '[01]') && !/[.*+?{]/.test(group.replace(/\\[[\]]/g, '').replace(/\[01\]/g, '')),
    accepts: !!R && goodLines.length === 4 + 2 + 2 + 2 + 2 + 2 + 2 + 64 + 2 + 4 + 8 && goodLines.every((x) => R.test(L(x)) && R.test(L(x, 1)) && R.test(L(x, 999999999))),
    refuses: nearOpen.length === 0,
  };
  ok(F(w3).length === 0,
    '★ walkauto A (w3 autoRe): $script:AutoRe is EXACTLY the line head of $script:LogRe (the logcat threadtime stamp, DOTNET, the Core log stamp) + ( the 11 shapes of $script:AutoShapes, each {field} -> [01], [ and ] escaped, joined by | ) + $; its message group has no class but [01] and no wildcard; run in JavaScript it passes all ' + goodLines.length + ' lines (every shape with every 0/1 value) and refuses ' + (NEAR.length + 4) + ' near misses (a 2, a trailing space, text or an address appended, a field missing or reordered, another case, the warmidle and s20addrhelp lines, a double space, a line with no message, another tag, a bare message) — failing: ' + JSON.stringify(F(w3)) + ' open=' + JSON.stringify(nearOpen.map((x) => x.slice(-60))) + (AUTORE === built ? '' : '\n   got:  ' + AUTORE.slice(-200) + '\n   want: ' + built.slice(-200)));

  /* ── w4 · the state pull ── */
  const env = { $ProcId: '' };
  for (const v of ['LogPullPrefix', 'AutoRe', 'LogRe']) env['$script:' + v] = lit(D, v);
  const sufLine = DL.find((l) => l.startsWith('$script:AutoPullSuffix = ')) || '';
  env['$script:AutoPullSuffix'] = psStr(sufLine.slice('$script:AutoPullSuffix = '.length), env);
  const body4 = st('Get-AutoPullCmd');
  const GUARD = "if ($ProcId -cnotmatch '^[0-9]{1,9}\\z') { return '' }";
  const evalPull = (pid) => {
    const e = { ...env, $ProcId: String(pid) };
    for (const l of body4.slice(1, -1)) {
      if (l === GUARD) { if (!/^[0-9]{1,9}$/.test(String(pid))) return ''; continue; }
      const m = /^return (.+)$/.exec(l); if (m) return psStr(m[1], e);
      return '\u0000unknown statement: ' + l;
    }
    return '\u0000no return';
  };
  const WANT = (pid) => 'logcat -d --pid=' + pid + ' -v threadtime -s DOTNET:I | grep -E \'' + built + '\'' + PULL_TAIL;
  const sa = st('Test-ShellAllowed');
  const BR = 'return ((Test-Ordinal $Cmd (Get-LogPullCmd $pullPid)) -or (Test-Ordinal $Cmd (Get-AutoPullCmd $pullPid)))';
  const iBr = sa.findIndex((l) => l.startsWith('if ($Cmd.StartsWith($script:LogPullPrefix, '));
  const brText = same(sa.slice(iBr, iBr + 8), ['if ($Cmd.StartsWith($script:LogPullPrefix, [System.StringComparison]::Ordinal)) {', '$rest = $Cmd.Substring($script:LogPullPrefix.Length)', "if ($rest -cmatch '^([0-9]{1,9}) ') {", '$pullPid = $Matches[1]', BR, '}', 'return $false', '}']);
  const oldPull = (pid) => env['$script:LogPullPrefix'] + pid + ' -v threadtime -s DOTNET:I | grep -E \'' + LOGRE + '\'' + PULL_TAIL;
  const branch = (c) => { if (!c.startsWith(env['$script:LogPullPrefix'] || '\u0000')) return 'open'; const m = /^([0-9]{1,9}) /.exec(c.slice(env['$script:LogPullPrefix'].length)); if (!m) return false; return c === oldPull(m[1]) || c === evalPull(m[1]); };
  const A = WANT('4301');
  const NEAR4 = [A.replace('s20g=', 's20h='), A + ' ', A.replace(PULL_TAIL, ' > /data/local/tmp/adbwalk-ui.xml'), A.replace('--pid=4301 ', '--pid=4301  '), A.replace('--pid=4301', '--pid=1234567890'), A.replace("grep -E '", "grep -E -o '"),
    A.replace('[01]', '[0-9]'), A + '; rm -rf /', A.replace(built, built.replace('|\\[P1\\] flags memlean', '|.*|\\[P1\\] flags memlean')), A.replace('-s DOTNET:I', '-s DOTNET:V'), A.replace('logcat -d --pid=4301', 'logcat -d --pid=4302 --pid=4301')];
  const w4 = {
    suffix: !!env['$script:AutoPullSuffix'] && env['$script:AutoPullSuffix'] === ' -v threadtime -s DOTNET:I | grep -E \'' + AUTORE + '\'' + PULL_TAIL,
    exactWhole: evalPull('4301') === A && evalPull('1') === WANT('1') && evalPull('999999999') === WANT('999999999'),
    guard: body4[1] === GUARD && ['', '43a1', '1234567890', '-1', ' 4301', '4301 ', '4301\n'].every((p) => evalPull(p) === ''),
    branchText: iBr > 0 && brText && sa.filter((l) => l === BR).length === 1,
    accepts: branch(A) === true && branch(oldPull('4301')) === true,
    refuses: NEAR4.every((c) => branch(c) === false),
  };
  ok(F(w4).length === 0,
    '★ walkauto A (w4 autoPull): Get-AutoPullCmd, evaluated from its own statements, builds for pid 4301 EXACTLY `logcat -d --pid=4301 -v threadtime -s DOTNET:I | grep -E \'<AutoRe>\' > /data/local/tmp/adbwalk-log.txt` (the old pull\'s prefix and tail, $script:AutoRe in place of $script:LogRe) and \'\' for a pid that is not 1..9 digits (its guard, first); the LogPullPrefix branch of Test-ShellAllowed rebuilds both pulls from the head pid and compares whole: run in JavaScript it accepts the old pull and the state pull and refuses ' + NEAR4.length + ' near misses (another shape, a tail, another file, a space, 10 digits, -o, a class widened, a ; command, a wildcard alternative, another priority, a second pid) — failing: ' + JSON.stringify(F(w4)) + (w4.exactWhole ? '' : '\n   got:  ' + String(evalPull('4301')).slice(0, 200)));

  /* ── w5 · the allowlist ── */
  const al = fn('Initialize-Allowlist');
  const allowText = (() => { const i = al.indexOf('$script:ShellAllow = @('); if (i < 0) return []; const j = al.indexOf('\n    )', i); return lines(al.slice(i + '$script:ShellAllow = @('.length, j)); })();
  const pe = 'com\\.ixilabs\\.spixi\\.dev', ce = pe + '/[A-Za-z0-9_.]+';
  const allow = allowText.map((l) => psStr(l.replace(/,$/, ''), { $pe: pe, $ce: ce }));
  const added = allow.filter((x) => NEW_ALLOW.includes(x));
  const baseAllow = allow.filter((x) => !NEW_ALLOW.includes(x));
  const metaLine = sa.find((l) => l.startsWith('if ($Cmd -match ')) || '';
  const metaRe = (/^if \(\$Cmd -match '((?:[^']|'')*)'\) \{ return \$false \}$/.exec(metaLine) || [])[1];
  const general = (c) => { if (/[^\x20-\x7E]/.test(c)) return false; if (c.startsWith('p=') || c.startsWith('logcat -d --pid=') || c.includes('|')) return 'other'; if (!metaRe || new RegExp(unq(metaRe)).test(c)) return false; return c.split(/[;|]/).every((p) => allow.some((r) => r && jsRe(r).test(p.replace(/^ +| +$/g, '')))); };
  const DUMP = 'uiautomator dump /data/local/tmp/adbwalk-ui.xml', RMUI = 'rm -f /data/local/tmp/adbwalk-ui.xml';
  // The commands the script SENDS, evaluated from their own statements (Read-AutoDump: `$d = Invoke-Shell (...) 30`; Save-AutoShot:
  // `$s = Invoke-Shell (...)`; the values of $script:PhoneUi / $script:PhoneShot from the script).
  const sentOf = (f, pre, post) => { const l = st(f).find((x) => x.startsWith(pre) && x.endsWith(post)); return l ? psStr(l.slice(pre.length, l.length - post.length), { '$script:PhoneUi': lit(D, 'PhoneUi'), '$script:PhoneShot': lit(D, 'PhoneShot') }) : null; };
  const SENT_DUMP = sentOf('Read-AutoDump', '$d = Invoke-Shell ', ' 30'), SENT_SHOT = sentOf('Save-AutoShot', '$s = Invoke-Shell ', '');
  const WANT_DUMP = 'umask 077; rm -f ' + lit(D, 'PhoneUi') + '; uiautomator dump ' + lit(D, 'PhoneUi'), WANT_SHOT = 'umask 077; rm -f /data/local/tmp/adbwalk-shot.png; screencap -p /data/local/tmp/adbwalk-shot.png';
  const NEAR5B = [WANT_DUMP.replace('umask 077', 'umask 022'), WANT_DUMP.replace('umask 077', 'umask 0077'), WANT_DUMP.replace('umask 077', 'umask 077 x'), WANT_DUMP.replace('umask 077;', 'umask 077 &&'),
    WANT_DUMP.replace('umask 077;', 'umask 077; umask 022;'), 'umask 077; rm -rf /', 'umask 077; ' + DUMP + ' > /x', 'umask -S 077', 'UMASK 077', WANT_SHOT.replace('umask 077', 'umask 000'), WANT_SHOT + ' x',
    'umask 077; screencap -p /sdcard/x.png', 'input swipe 20 900 20 1700 350 1', 'input swipe 20 900 20 -1700 350'];
  const NEAR5 = ['uiautomator dump', 'uiautomator dump /sdcard/ui.xml', 'uiautomator dump --compressed /data/local/tmp/adbwalk-ui.xml', DUMP + '.x', DUMP + 'x', DUMP + '; rm -rf /', 'uiautomator events',
    'uiautomator dump /data/local/tmp/adbwalk-ui.xml /data/local/tmp/x.xml', 'uiautomator runtest x', RMUI + 'x', 'rm -rf /data/local/tmp/adbwalk-ui.xml', 'rm -f /data/local/tmp/adbwalk-*.xml', 'rm -f /data/local/tmp/adbwalk-ui.xml /data/local/tmp/x',
    'rm -f /data/local/tmp/adbwalk-UI.xml', 'input text 1234', 'Uiautomator dump /data/local/tmp/adbwalk-ui.xml'];
  const fp = (k) => { const l = DL.find((x) => x.startsWith(k + ' = (')); return l ? psStr(l.slice(k.length + 3), { '$script:LogCmd': lit(D, 'LogCmd') }) : null; };
  const pipedIdx = al.indexOf('$script:PipedCmds = @(');
  const piped = pipedIdx < 0 ? '' : al.slice(pipedIdx, al.indexOf('$pe = ', pipedIdx));
  const uiRe = (/return \(\[System\.IO\.Path\]::GetFileName\(\$full\) -cmatch '([^']*)'\)/.exec(fn('Test-UiPullTarget')) || [])[1];
  const lpRe = (/return \(\[System\.IO\.Path\]::GetFileName\(\$full\) -cmatch '([^']*)'\)/.exec(fn('Test-LocalPullTarget')) || [])[1];
  const UI_OK = ['ui-01.xml', 'ui-1234.xml', 'ui-99.xml'], UI_NO = ['ui-1.xml', 'ui-12345.xml', 'ui-01.txt', 'x-01.xml', 'ui-01.xml.x', 'UI-01.xml', 'ui-0a.xml', 'ui-01.XML', 'android-walk-x.txt', 'shot-x.png', 'ui-01.xml '];
  const aa = st('Assert-AdbCommand');
  const PULLBR = ['if (Test-Ordinal $A[1] $script:PhoneUi) { $ok = ($A.Count -eq 3 -and (Test-UiPullTarget $A[2])) }', 'else { $ok = ($A.Count -eq 3 -and $known -and (Test-LocalPullTarget $A[2])) }'];
  const iPB = aa.indexOf(PULLBR[0]);
  const uiFn = st('Test-UiPullTarget'), lpFn = st('Test-LocalPullTarget');
  const w5 = {
    baseKept: baseAllow.length === 34 && allow.every((x) => x !== null) && sha(baseAllow.join('\n')) === BASE.shellAllow34,
    threeAdded: allow.length === 37 && same(added, NEW_ALLOW),
    accepts: general(DUMP) === true && general(RMUI) === true && general('umask 077') === true && general('input swipe 20 900 20 1700 350') === true,
    sent: SENT_DUMP === WANT_DUMP && SENT_SHOT === WANT_SHOT && general(SENT_DUMP) === true && general(SENT_SHOT) === true,
    refuses: NEAR5.every((c) => general(c) === false) && NEAR5B.every((c) => general(c) === false),
    polls: Object.entries(POLLS).every(([k, p]) => fp(k) === LOGCMD + ' | grep -c -e ' + p && piped.includes("$script:FramePoll['" + k + "'],")),
    uiTarget: !!uiRe && UI_OK.every((n) => jsRe(uiRe).test(n)) && UI_NO.every((n) => !jsRe(uiRe).test(n)) && same(uiFn.slice(0, -2), lpFn.slice(0, -2).map((l) => l)) ,
    localUnchanged: !!lpRe && lpRe === '^(shot|android-walk|cal)-[A-Za-z0-9-]{1,60}\\.(png|txt)\\z' && UI_OK.every((n) => !jsRe(lpRe).test(n)),
    pullBranch: iPB > 0 && aa[iPB + 1] === PULLBR[1] && aa.filter((l) => l.includes('Test-UiPullTarget')).length === 1 && lit(D, 'PhoneUi') === '/data/local/tmp/adbwalk-ui.xml',
  };
  ok(F(w5).length === 0,
    '★ walkauto A (w5 allow): $script:ShellAllow = the 34 entries of the base (SHA-256) + exactly `^uiautomator dump /data/local/tmp/adbwalk-ui\\.xml\\z`, `^rm -f /data/local/tmp/adbwalk-ui\\.xml\\z` and `^umask 077\\z`; run in JavaScript (the printable-ASCII rule, the metacharacter rule of Test-ShellAllowed, the split on ; and |, the trim) the commands the script sends — `' + WANT_DUMP + '` (Read-AutoDump) and `' + WANT_SHOT + '` (Save-AutoShot), evaluated from their own statements — pass, so do the dump, its rm -f, a swipe at x = 20 and `umask 077` alone (a piece of the split rule), and ' + (NEAR5.length + NEAR5B.length) + ' near misses do not (no file, another file, --compressed, a tail, a second command, another verb, rm -rf, a glob, a second file, another case, input text, umask 022 / 0077 / with a tail / &&, a redirect, a negative y); the four count polls are FramePoll autostart / autoword / automediaword / automemlean = `' + LOGCMD + ' | grep -c -e <FLAGS..s20g= | FLAGS..mediagate.autoword= | FLAGS..mediaword.settings= | P1..flags.memlean>` and each is in PipedCmds; Test-UiPullTarget is Test-LocalPullTarget with ONLY its name rule `^ui-[0-9]{2,4}\\.xml\\z` (a direct child of the run folder), which admits ui-01 / ui-1234 / ui-99 and refuses ' + UI_NO.length + ' other names; Test-LocalPullTarget is unchanged and refuses ui-NN.xml; Assert-AdbCommand sends $script:PhoneUi only to Test-UiPullTarget and every other phone file only to the old check — failing: ' + JSON.stringify(F(w5)) + ' allow=' + allow.length + ' near-open=' + JSON.stringify([...NEAR5, ...NEAR5B].filter((c) => general(c) !== false)) + ' sent=' + JSON.stringify([SENT_DUMP, SENT_SHOT]));

  /* ── w6 · the old pull is frozen ── */
  const lineSha = (p) => sha(DL.filter((l) => l.startsWith(p)).join('\n'));
  const lineOne = (p) => DL.filter((l) => l.startsWith(p)).length === 1;
  const w6 = {
    lines: ['$script:LogRe ', '$script:LogPullPrefix ', '$script:LogPullSuffix ', '$script:PhoneFiles '].every((p) => lineOne(p) && lineSha(p) === BASE[p]),
    getLogPull: sha(st('Get-LogPullCmd').join('\n')) === BASE['Get-LogPullCmd'],
  };
  ok(F(w6).length === 0, '★ walkauto A (w6 frozen): $script:LogRe, $script:LogPullPrefix, $script:LogPullSuffix, $script:PhoneFiles and Get-LogPullCmd are byte-identical to the base 5b12266b (SHA-256 of the trimmed lines): the old pull and what it lets leave the phone did not change — failing: ' + JSON.stringify(F(w6)));

  /* ── w7 · the navigation texts and the self-test ── */
  const navLine = DL.find((l) => l.startsWith('$script:AutoNav = ')) || '';
  const navM = /^\$script:AutoNav = @\{ Hub = '((?:[^']|'')*)'; Entry = '((?:[^']|'')*)'; Card = '((?:[^']|'')*)' \}$/.exec(navLine);
  let stj = null; try { stj = JSON.parse(lit(D, 'AutoSelfTestJson') || 'null'); } catch { stj = null; }
  const w7 = {
    nav: !!navM && same([unq(navM[1]), unq(navM[2]), unq(navM[3])], [NAV.Hub, NAV.Entry, NAV.Card]) && DL.filter((l) => l.startsWith('$script:AutoNav = ')).length === 1,
    selfTest: same(stj, { schema: 1, batch: 'selftest', cards: [{ id: 'ST-OFF', rows: { v1hints: 0 }, expect: ['[FLAGS] v1hints=0'] }, { id: 'ST-ON', rows: { v1hints: 1 }, expect: ['[FLAGS] v1hints=1'] }] }),
  };
  ok(F(w7).length === 0, '★ walkauto A (w7 navPlan): $script:AutoNav is exactly Hub "How to use Spixi", Entry "Developer", Card "Release flags (a change acts after a restart)" (one line); the built-in self-test is contract § 3.5: batch selftest, ST-OFF rows { v1hints: 0 } expect [FLAGS] v1hints=0, ST-ON rows { v1hints: 1 } expect [FLAGS] v1hints=1 — failing: ' + JSON.stringify(F(w7)));

  /* ── w8 · the head comment ── */
  const hc = (/^<#([\s\S]*?)#>/.exec(RAW) || ['', ''])[1];
  const paras = hc.split(/\n(?=\S)|\n\s*\n/).map((p) => p.replace(/\s+/g, ' '));
  const para = (start) => paras.find((p) => p.startsWith(start)) || '';
  const readB = para('- Batch walkauto, the screen read:'), navB = para('- Batch walkauto, the navigation:'), autoP = para('Batch walkauto - the automatic cards');
  const w8 = {
    readRule: ['uiautomator dump', 'ui-NN.xml', 'deleted at once', 'unless -KeepUiRead'].every((x) => readB.includes(x)),
    focusRule: ['the focus is checked before and after the dump', 'foreign window'].every((x) => readB.includes(x)),
    planRule: ['before any adb command', 'plan is data'].every((x) => autoP.includes(x)) && navB.includes('no text of a plan is ever tapped or searched'),
    modelCheck: paras.some((p) => /\bmodel\b/.test(p) && p.includes('a52s.json') && /before any input|pre-flight/.test(p)),
  };
  ok(F(w8).length === 0, '★ walkauto A (w8 head): the head comment of adb-walk.ps1 states the read rule (its bullet "- Batch walkauto, the screen read:": uiautomator dump, the pull to ui-NN.xml, the local file deleted at once unless -KeepUiRead), the focus rule of the read (the same bullet: the focus is checked before and after the dump, a foreign window), the plan rule (the walkauto paragraph: the plan is data, every usage check before any adb command; the navigation bullet: no text of a plan is ever tapped or searched) and the model check (a paragraph naming the phone model of a52s.json and the pre-flight / before any input) — failing: ' + JSON.stringify(F(w8)));

  /* ── w9 · ASCII ── */
  const w9 = { noBom: !(RAWBUF[0] === 0xef && RAWBUF[1] === 0xbb && RAWBUF[2] === 0xbf), ascii: !RAWBUF.some((b) => b > 0x7e || (b < 0x20 && b !== 9 && b !== 10 && b !== 13)) };
  ok(F(w9).length === 0, '★ walkauto A (w9 ascii): scripts/device/adb-walk.ps1 is printable ASCII (tab, CR, LF allowed) with no BOM: Windows PowerShell 5.1 reads a file without a BOM as ANSI, so the labels\' curly apostrophe and em dashes must stay [char] values — failing: ' + JSON.stringify(F(w9)));

  /* ── w10 · the rules of the #46 round 1 fix list ── */
  const cl = (name) => DL.filter((l) => l.startsWith('$script:' + name + ' = '));
  const SAFE8 = ['securepass', 'mediagate', 'safeappid', 'safestorage', 'safepick', 'nativeconfirm', 'historylock', 'winappmarker'];
  const hasAll = (p, xs) => xs.every((x) => p.includes(x));
  const headAll = paras.join(' ');
  const HEADX = ['STARTS WITH "How to use Spixi", the exact text included, no space needed', 'the app language is not English: the script looks for the English texts', '/data/local/tmp/adbwalk-ui.xml (batch walkauto: the screen read) (rm -f only these five)',
      'the fifth, the ui file, in an auto run', 'each screen read connects the UI automation service for a moment (accessibility services pause during a dump)', 'the pre-flight STOPS',
      'umask 077; rm -f /data/local/tmp/adbwalk-ui.xml; uiautomator dump', 'its top at least 150 px below the top of the box', 'x = the page box left + 20', 'The screenshots shot-auto-*.png show the app',
      'a WARNING line when a safety row', '"(a plan file)"', 'a failed delete = exit 1', 'only when that Claude outputs folder exists', 'the row marked "not proven", the provisional results.md', 'two such nodes that are not nested'];
  const w10 = {
    band: same(cl('AutoTapBandPx'), ['$script:AutoTapBandPx = 150']) && st('Test-AutoInView').includes('if ($N.T -lt ($Box.T + $script:AutoTapBandPx)) { return $false }'),
    swipeX: same(cl('AutoSwipeInsetPx'), ['$script:AutoSwipeInsetPx = 20']) && st('Get-AutoSwipeText').includes('$x = [int]$Box.L + $script:AutoSwipeInsetPx')
      && st('Find-AutoInView').includes('[void](Invoke-ShellReq $st.Cmd)') && !fn('Find-AutoInView').includes('Get-SwipeText'),
    safetyRows: same(cl('AutoSafetyRows'), ["$script:AutoSafetyRows = @(" + SAFE8.map((n) => "'" + n + "'").join(', ') + ')'])
      && SAFE8.every((n) => rows.some((r) => r.name === n && (r.shape === 'start16' || r.shape === 'safety'))),
    lines: lit(D, 'AutoShotLine') === 'The screenshots shot-auto-*.png show the app log of the Developer page: they stay on this PC.' && lit(D, 'AutoPlanNameRe') === '^[A-Za-z0-9._-]{1,80}\\z'
      && fn('Get-AutoSafetyLine').includes("'WARNING: a safety row is OFF or not proven at the end: ' + ($off -join ', ') + '. Set it back ON before you use this phone for anything else.'"),
    hubKept: st('Get-AutoKept').includes("if ($Text -and $Text.StartsWith($script:AutoNav.Hub, [System.StringComparison]::Ordinal)) { return $script:AutoNav.Hub }"),
    checkNames: fn('Invoke-AutoCheck').includes("'shot-autochk-'") && fn('Clear-AutoFiles').includes("'^shot-autochk-[0-9]{2,4}\\.png\\z'") && !D.includes('shot-auto-check'),
    dndStop: st('Invoke-Preflight').includes("if ($script:Mode -eq 'auto' -and $script:Dnd -cne 'on') { Stop-Walk 'Do not disturb is off: turn it on for the automatic cards (a notification can take a tap)' }"),
    headRules: hasAll(headAll, HEADX),
  };
  ok(F(w10).length === 0, '★ walkauto A (w10 round1): the rules of the #46 round 1 fix list stay in the script: the tap band $script:AutoTapBandPx = 150 used by Test-AutoInView; every auto swipe through Get-AutoSwipeText at x = the box left + $script:AutoSwipeInsetPx (20), no map swipe text in Find-AutoInView; $script:AutoSafetyRows = the eight safety rows (securepass, mediagate and the six Safety rows, each a row of the table); the screenshot line, the plan name rule and the WARNING line exactly; Get-AutoKept keeps a text that starts with "How to use Spixi" as the fixed word alone; the check PNGs are shot-autochk-NN (no shot-auto-check name left); Invoke-Preflight stops mode auto when Do not disturb is not on; the head comment states the hub rule, the language note, the fifth phone file, the accessibility pause, the DND stop, the dump command, the band, the swipe x, the screenshot and WARNING lines, the plan name rule, the transfer rules, the row marked before its tap and the ambiguous entry — failing: ' + JSON.stringify(F(w10))
    + (w10.headRules ? '' : ' missing: ' + JSON.stringify(HEADX.filter((x) => !headAll.includes(x)))));

  /* ── w11 · the rules of the #46 round 2 fix list ── */
  const mainFinally = (() => { const i = D.lastIndexOf('\n} finally {\n'); return i < 0 ? '' : D.slice(i, D.indexOf('\n}\n', i + 5)); })();
  const iW = mainFinally.indexOf("if ($script:Mode -eq 'auto' -and $script:AutoStarted) { try { Write-AutoResults }"), iR = mainFinally.indexOf('    Restore-Phone');
  const card = st('Invoke-AutoCard'), tap = st('Invoke-AutoTap');
  const HEAD2 = ['_transfer\\<batch>-auto-console.txt', 'never deletes (Tee-Object holds it', 'A killed window (not Ctrl+C) between the pull of a read and its delete', 'of a folder that holds no keep-ui.txt',
    'not above the floor y = 450 px of the screen', 'it is read again at the start of each card', 'A PROVISIONAL results.md', 'the finally writes the results BEFORE the phone restore',
    '"logged (pull a, before the tap)"', '"stopped at" = the first card that did not pass (Fail or Not run)', 'the swipe of the map is outside the page box', 'umask 077; rm -f of the phone shot file'];
  const w11 = {
    floor: same(cl('AutoTapFloorPx'), ['$script:AutoTapFloorPx = 450']) && st('Test-AutoInView').includes('if ($c.Y -lt $script:AutoTapFloorPx) { return $false }')
      && fn('Invoke-AutoTap').includes('if ($c.Y -lt $script:AutoTapFloorPx)') && fn('Get-AutoSwipeText').includes('$script:AutoTapFloorPx'),
    marker: same(cl('AutoKeepMarker'), ["$script:AutoKeepMarker = 'keep-ui.txt'"]) && fn('Clear-AutoOldReads').includes('(Join-Path $d.FullName $script:AutoKeepMarker)') && D.includes('Write-TextFile (Join-Path $script:RunDir $script:AutoKeepMarker)'),
    texts: fn('Get-AutoResultText').includes("'RESULT: FAIL (the run did not finish: ' + $passed + ' of ' + $n + ' cards passed so far)'") && fn('Get-AutoResultText').includes("'; logged (pull a, before the tap): '"),
    provisional: tap.filter((l) => l.startsWith('if (-not (Write-AutoProvisional)) {') || l === 'if ($Row) { [void](Write-AutoProvisional) }').length === 2 && card.filter((l) => l === '[void](Write-AutoProvisional)').length === 3,
    dndCard: card.includes('$dnd = Test-AutoDnd') && card.includes('if ($dnd) { Stop-AutoCard $dnd }') && card.indexOf('if ($dnd) { Stop-AutoCard $dnd }') < card.indexOf("Invoke-AutoRestart 'the card starts'"),
    freshRead: card.indexOf('$nodes = $null') > card.indexOf("$a = Save-AutoPull $Card 'a'") && card.indexOf("$a = Save-AutoPull $Card 'a'") > 0,
    leaf: st('Clear-AutoTransfer').includes('if (-not (Test-Path -LiteralPath $p -PathType Leaf)) { continue }'),
    finallyOrder: iW > 0 && iR > iW,
    head: hasAll(headAll, HEAD2),
  };
  ok(F(w11).length === 0, '★ walkauto A (w11 round2): the rules of the #46 round 2 fix list stay in the script: the floor $script:AutoTapFloorPx = 450 in Test-AutoInView, Invoke-AutoTap and Get-AutoSwipeText; the -KeepUiRead marker keep-ui.txt written by the main block and honoured by Clear-AutoOldReads; the provisional RESULT line and the "logged (pull a, before the tap)" label; Write-AutoProvisional before and after a row tap and after both state pulls; Test-AutoDnd before the restart of each card; the node list dropped after pull a; Clear-AutoTransfer deletes only a Leaf; the main finally writes the auto results BEFORE Restore-Phone; the head comment states the console tee file, the killed-window sweep, the floor, the zen read per card, the provisional results, the "stopped at" rule and the new screenshot command — failing: ' + JSON.stringify(F(w11)) + (w11.head ? '' : ' missing: ' + JSON.stringify(HEAD2.filter((x) => !headAll.includes(x)))));

  /* ── w12 · the rules of the #46 round 3 fix list ── */
  const tap3 = st('Invoke-AutoTap'), war = st('Write-AutoResults'), sweep = st('Clear-AutoOldReads'), shot3 = st('Save-AutoShot');
  const iMark = tap3.indexOf("$script:AutoNow[$Row] = 'not proven'"), iProv = tap3.findIndex((l) => l.startsWith('if (-not (Write-AutoProvisional)) { & $back; Stop-AutoCard')),
    iFocus = tap3.findIndex((l) => l.startsWith('if (-not (Test-AppFront)) { & $back; [void](Write-AutoProvisional); Stop-AutoCard')), iTap = tap3.indexOf("[void](Invoke-ShellReq ('input tap ' + $c.X + ' ' + $c.Y))");
  const iScr = shot3.findIndex((l) => l.startsWith("$s = Invoke-Shell ('umask 077; rm -f '")), iF2 = shot3.findIndex((l) => l.startsWith("if (-not (Test-AppFront)) { Say-Log '  foreign window during the screenshot: no pull'")), iPull = shot3.findIndex((l) => l.startsWith('$r = Invoke-Adb'));
  const iRP = mainFinally.indexOf('    Restore-Phone'), iRL = mainFinally.indexOf("if ($script:Mode -eq 'auto') { try { Add-AutoRestoreLine } catch { } }");
  const w12 = {
    tapOrder: iMark > 0 && iProv > iMark && iFocus === iProv + 1 && iTap === iFocus + 2 && tap3[iFocus + 1].startsWith('} elseif (-not (Test-AppFront))') && fn('Invoke-AutoTap').includes("'the results file could not be written: no tap'"),
    atomic: fn('Write-AutoFile').includes("$tmp = $Path + '.tmp'") && fn('Write-AutoFile').includes('[System.IO.File]::Replace($tmp, $Path, [NullString]::Value)') && fn('Write-AutoFile').includes('[System.IO.File]::Move($tmp, $Path)'),
    finalWrite: war.indexOf('$script:AutoWritten = $true') > war.findIndex((l) => l.startsWith('if (Write-AutoFile $tr.Path $text)')) && war.indexOf('$script:AutoWritten = $true') < war.indexOf('Say-Log $script:AutoShotLine')
      && war.includes('if (-not $runOk) { Start-Sleep -Milliseconds 300; $runOk = Write-AutoFile $runFile $text }') && fn('Invoke-AutoRun').includes('try { Write-AutoResults } catch {'),
    restoreLine: iRP > 0 && iRL > iRP && fn('Add-AutoRestoreLine').includes("'RESTORE FAILED: the phone is still changed (stay_on / Wi-Fi); the next run applies restore-pending.json first.'"),
    sweep: sweep.includes('if ($d.LinkType) { continue }') && sweep.includes('if ($f.LinkType) { continue }') && sweep.includes("$isChk = ($f.Name -cmatch '^shot-autochk-[0-9]{2,4}\\.png\\z')"),
    shotFocus: iScr > 0 && iF2 > iScr && iPull > iF2,
    dndReasons: fn('Test-AutoDnd').includes("'the Do not disturb state could not be read'") && fn('Test-AutoDnd').includes("'Do not disturb is off'"),
    scope: fn('Get-AutoEntryNode').includes('(Find-AutoNodes $Nodes $script:AutoNav.Entry -Scope $scope)') && fn('Get-AutoRowNode').includes('-SwitchOnly -Scope $scope')
      && fn('Find-AutoInView').includes('$box = Get-AutoPageBox $Nodes $scope') && fn('Read-AutoXml').includes('$wvId.Add($n.Id)'),
  };
  ok(F(w12).length === 0, '★ walkauto A (w12 round3): the rules of the #46 round 3 fix list stay in the script: Invoke-AutoTap marks the row and writes the provisional results.md (a failed run-folder write = Fail with no tap) before its focus check, and the focus check comes right before the input tap, the old state put back on a failed check; Write-AutoFile writes through a temp file and a move; Write-AutoResults writes the run-folder file (one retry) and the copy before its console lines and sets AutoWritten after the writes; Invoke-AutoRun calls it in a try; Add-AutoRestoreLine runs after Restore-Phone in the main finally with its fixed line; Clear-AutoOldReads skips a linked folder or file and sweeps shot-autochk-NN.png; Save-AutoShot checks the focus right after the screencap, before the pull; Test-AutoDnd has its two reasons; the entry, the rows and the page box are scoped to their WebView — failing: ' + JSON.stringify(F(w12)));

  /* ── w13 · the rules of the #46 round 4 fix list ── */
  const wvOf = st('Get-AutoWvOf'), prov4 = st('Write-AutoProvisional'), ent4 = st('Get-AutoEntryNode'), war4 = st('Write-AutoResults'), clr4 = st('Clear-AutoTransfer');
  const HEAD4 = ['the Account hub / the Developer page is ambiguous', 'clickable android.widget.Button with the whole text "Developer"', 'a temp file of the same name + .tmp can exist only while a write runs or after a killed one',
    'A row tap needs the provisional results.md AND, when the transfer base folder exists, its', 'the exit is 1'];
  const w13 = {
    distinct: wvOf.includes("if ($seen.Count -gt 1) { Stop-AutoCard ('the ' + $What + ' is ambiguous in the screen read') }")
      && ['Get-AutoEntryNode', 'Find-AutoInView'].every((f) => fn(f).includes("Get-AutoWvOf $Nodes $script:AutoNav.Hub 'Account hub'")) && fn('Get-AutoRowNode').includes("Get-AutoWvOf $Nodes $script:AutoNav.Card 'Developer page'")
      && fn('Open-AutoDevPage').includes("$hub = ($null -ne (Get-AutoWvOf $nodes $script:AutoNav.Hub 'Account hub'))") && fn('Open-AutoDevPage').includes("$cardWv = Get-AutoWvOf $nodes $script:AutoNav.Card 'Developer page'"),
    button: ent4.includes("foreach ($n in (Find-AutoNodes $Nodes $script:AutoNav.Entry -Scope $scope)) { if ($n.Click -and (Test-Ordinal $n.Cls 'android.widget.Button')) { $m.Add($n) } }"),
    provGate: prov4.includes('$ok = ($ok -and $copyOk)') && prov4.includes('if (-not $ok) { Start-Sleep -Milliseconds 300; $ok = Write-AutoFile $runFile $rt.Text }') && prov4.includes('if (-not $copyOk) { Start-Sleep -Milliseconds 300; $copyOk = Write-AutoFile $tr.Path $rt.Text }'),
    putBack: st('Invoke-AutoTap').some((l) => l.startsWith('if (-not (Test-AppFront)) { & $back; [void](Write-AutoProvisional); Stop-AutoCard')),
    exit1: war4.includes('if (-not $runOk -and -not $copyOk) { $script:AutoExit = 1 }') && war4.indexOf('if (-not $runOk -and -not $copyOk) { $script:AutoExit = 1 }') > war4.indexOf('$script:AutoExit = $rt.Exit'),
    tmp: clr4.includes("foreach ($p in @($tr.Path, ($tr.Path + '.tmp'))) {"),
    head: hasAll(headAll, HEAD4),
  };
  ok(F(w13).length === 0, '★ walkauto A (w13 round4): the rules of the #46 round 4 fix list stay in the script: Get-AutoWvOf fails the card when a marker is in more than one WebView ("the Account hub / the Developer page is ambiguous") and is used by the hub test, the entry, the rows, the dev page check and the page box; the entry is only a clickable android.widget.Button; Write-AutoProvisional retries each file once and needs the copy too when its base folder exists; the put-back of a failed focus check is written; exit 1 when no final text was written; Clear-AutoTransfer deletes the .tmp of the copy too; the head comment says so — failing: ' + JSON.stringify(F(w13)) + (w13.head ? '' : ' missing: ' + JSON.stringify(HEAD4.filter((x) => !headAll.includes(x)))));
}
