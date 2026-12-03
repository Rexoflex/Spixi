/* ==== memtour · C — the walk parser: the rows of the step mem-tour, its validity gates, -Compare and -Hand in scripts/device/adb-walk-parse.ps1
 * (contract docs/contract-memtour.md § 5, inputs I1 and I3).
 *
 * LIMITS (#1735, stated in the FIRST version). Pure node: CI has no PowerShell step, so every key is a SOURCE pin on the parser script (statements
 * and blocks held by exact text or SHA-256) plus the BEHAVIOUR of the pieces that can be run in JavaScript (the dev-line regex and the safe-name
 * alternatives extracted from the script text, PowerShell `\A` -> `^`, `\z` -> `$`). A source pin does NOT prove that PowerShell runs the statements
 * as written, that a row has the number the meminfo file holds, that a gate withholds the right states, or that an old summary is byte-equal; that is
 * the job of the BY-HAND pin scripts/pins-memtour/c-parser-run.mjs (needs pwsh; it runs the parser on the synthetic fixtures). Nothing here ran on
 * Windows PowerShell 5.1 or on a phone. What stays UNCAUGHT here: a change inside the new tour functions outside the lines the keys name (the run pin
 * catches an effect on the rows, not a change that has none); a whole-line comment; the legend text; a redefinition of a name elsewhere; i ps51 is a
 * token scan of the added lines (string literals removed), not a 5.1 parse.
 *   a rowNames     — $script:TourRows: the 18 meminfo rows of § 5 in this order with their units, file (app / rend), kind (tbl = a table row by its label
 *                    at the line start and its column; key = "<key>:" of the App Summary / Objects), label and column; $script:DevRows: the 9 dev rows in
 *                    the order of § 5 with their units and I1 tokens; the row loop builds the rows from these two tables only (no other row name);
 *                    review round 1 (P-1): the conditional rows Stack / Gfx dev / EGL mtrack / GL mtrack absent = 0 with the fixed note, only with
 *                    exactly one TOTAL row in a file of one MEMINFO header (Get-MemTbl), the note carried to the tour row and the hand row
 *   b devLine      — the I1 regex: exactly the 11 tokens in order, whole numbers, -1 only for up / wv / jheapkb, tag s0..s5 | tick (run in JavaScript on
 *                    15 lines); the LAST valid line with the state's tag; any other `[P1] mem` line counted as ignored; s4t has no dev rows; the dev rows
 *                    are OPTIONAL (n/a, never "no data")
 *   c gateTexts    — the gate texts and the withholding: s1 gate `<o> of <a> chat opens` (withholds from s1), the S2 texts (read rows 0, media thumbs 0,
 *                    no page request, `<n> of <m> viewer opens`, `run.json and the log disagree on <row>` x4, the walk's gate word) (withhold from s2), a
 *                    read of another pid (withholds from its state); page requests = the loadmore lines of the s2 pull minus those of the open pull
 *                    (P-4; negative = not readable); a renderer file of another pid than rendererPid = its rows missing (P-3); `Tour: VALID` / `Tour: NOT VALID <em dash> `; a NOT VALID tour = exit 2 in Invoke-Main
 *   d readingRules — the three reading-rule lines, printed under the table of a tour (Invoke-Main) and of the hand test (Invoke-Hand)
 *   e safeNames    — Test-SafeName accepts the tour files of I3 and the hand files (run in JavaScript: accepted / refused names); the readers check the
 *                    DERIVED name before any open (Read-MemFile, Read-TourLog)
 *   f params       — the param block: -RunDir (mandatory, as before), -Compare [string] '' and -Hand [switch]; -Hand with -Compare = usage error exit 3;
 *                    the header says that -Hand reads the dev package com.ixilabs.spixi.dev only (P-6), and Invoke-Hand refuses any other process
 *   g oldDefs      — the old row definitions are byte-identical to the base e3d69266 (SHA-256 of the raw text from `$script:Cm = ` to the banner before
 *                    "Statistics and rows": the line table, every extractor, New-Def, every def table and the step table); every base function but
 *                    Test-SafeName and Invoke-Main is byte-identical (SHA-256 of its text); the new functions exist once each
 *   h noRaw        — no raw line reaches a row: the message text only goes through the regexes / Get-Tok; the process name of a meminfo header only
 *                    through Test-Same; no run.json note of the tour is read; the meminfo readers return parsed numbers only
 *   i ps51         — ASCII only (the whole file); the added lines use no PowerShell 7-only syntax (?? ?. ternary && || -AsHashtable -Parallel
 *                    GetRelativePath -AsByteStream, Join-Path with 3+ arguments)
 *   j mainHooks    — Invoke-Main: the -Hand branch before run.json is read; the tour rows from Get-TourModel at the step mem-tour; every new output line
 *                    behind `$null -ne $tour` or `$Compare -ne ''` (a run without memTour writes what the base wrote)
 * Deliberate breaks (#802): the builder's report, one one-token mutation per key in a full copy.
 * Re-based for tourfix (contract docs/contract-tourfix.md I5; after a look at `git diff e2cc4ca9 -- scripts/device/adb-walk-parse.ps1`): g admits
 *   EXACTLY the five functions the batch adds (TOURFIX_FNS: Get-TourPartPlan, Read-TourStateLog, Format-TourWhole, Format-TourPullRow,
 *   Format-TourPulls), each once; they join NEW_FNS, so h (no raw line) and i (ps51) read them too. The other changes of the batch sit in
 *   Test-SafeName, Invoke-Main (both CHANGED_FNS) and the memtour functions Get-TourFlagsDiffer / Get-TourModel (NEW_FNS); no base function
 *   moved (the base hash and count are unchanged). The parts themselves are pinned by scripts/pins-tourfix/a-pull.mjs p9 and the by-hand
 *   scripts/pins-tourfix/c-parser-run.mjs. */
import { createHash } from 'node:crypto';

const sha = (x) => createHash('sha256').update(x).digest('hex');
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
const fnNames = (t) => [...t.matchAll(/^function ([A-Za-z]+-[A-Za-z0-9]+)\b/gm)].map((m) => m[1]);
const fnText = (t, name) => { const m = new RegExp('^function ' + name.replace(/[\\^$.*+?()[\]{}|-]/g, '\\$&') + '\\b', 'm').exec(t); return m ? 'function ' + name + ' ' + (psMatch(t, m.index) || '') : ''; };
const stm = (t, name) => fnText(t, name).split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const js = (re) => new RegExp(re.replace(/\\A/g, '^').replace(/\\z/g, '$'));
const lit = (line) => { const m = /'((?:[^']|'')*)'\s*$/.exec(line); return m ? m[1].replace(/''/g, "'") : null; };

// ── the frozen base values (work/memtour base e3d69266, scripts/device/adb-walk-parse.ps1, LF line ends) ──
export const BASE = {
  defsBlock: 'df7df3773f39908217e270385475932638acd5fa5865c5db2eb8958d8cd2d22f',   // raw text from `$script:Cm = '` to the banner line before "# Statistics and rows"
  fns: 'c3e4e5625d54f67f0392a91b4013a9662d4077b0685c9622f1fd812eaeafb781',            // SHA-256 of the sorted `name:sha(text)` lines of every base function but CHANGED_FNS
  fnCount: 85,                                                                         // the base functions but CHANGED_FNS
};
export const CHANGED_FNS = ['Test-SafeName', 'Invoke-Main'];
export const TOURFIX_FNS = ['Get-TourPartPlan', 'Read-TourStateLog', 'Format-TourWhole', 'Format-TourPullRow', 'Format-TourPulls'];   // re-based for tourfix: the five new parser functions
export const NEW_FNS = ['Read-MemText', 'Read-MemFile', 'Get-MemTbl', 'Get-MemKey', 'Get-MemVal', 'Read-TourLog', 'Get-TourHits', 'Get-TourLastTok', 'Get-TourDev', 'Get-TourInt', 'Format-TourWord', 'Get-TourFlagsDiffer', 'New-TourRowsOf', 'New-TourGateRow', 'Get-TourModel', 'Format-TourVerdict', 'Get-TourCompare', 'Format-TourCompare', 'Write-SummaryPair', 'Format-RowsCsv', 'Invoke-Hand', ...TOURFIX_FNS];
export const ROWS = [
  ['Unknown Pss', 'kB', 'app', 'tbl', 'Unknown', 0], ['Unknown Private Dirty', 'kB', 'app', 'tbl', 'Unknown', 1], ['Unknown SwapPss', 'kB', 'app', 'tbl', 'Unknown', 3],
  ['Native Heap Pss', 'kB', 'app', 'tbl', 'Native Heap', 0], ['Native Heap SwapPss', 'kB', 'app', 'tbl', 'Native Heap', 3], ['Native Heap Alloc', 'kB', 'app', 'tbl', 'Native Heap', 6],
  ['Dalvik Heap Pss', 'kB', 'app', 'tbl', 'Dalvik Heap', 0], ['Stack Pss', 'kB', 'app', 'tbl', 'Stack', 0], ['EGL mtrack Pss', 'kB', 'app', 'tbl', 'EGL mtrack', 0],
  ['GL mtrack Pss', 'kB', 'app', 'tbl', 'GL mtrack', 0], ['Gfx dev Pss', 'kB', 'app', 'tbl', 'Gfx dev', 0], ['Code Pss', 'kB', 'app', 'key', 'Code', 0],
  ['TOTAL PSS', 'kB', 'app', 'key', 'TOTAL PSS', 0], ['TOTAL SWAP PSS', 'kB', 'app', 'key', 'TOTAL SWAP PSS', 0], ['TOTAL RSS', 'kB', 'app', 'key', 'TOTAL RSS', 0],
  ['WebViews', 'count', 'app', 'key', 'WebViews', 0], ['renderer TOTAL PSS', 'kB', 'rend', 'key', 'TOTAL PSS', 0], ['renderer Unknown Pss', 'kB', 'rend', 'tbl', 'Unknown', 0],
];
export const DEV = [['dev up', 's', 'up'], ['dev gc0', 'count', 'gc0'], ['dev gc1', 'count', 'gc1'], ['dev heapkb', 'kB', 'heapkb'], ['dev allockb', 'kB', 'allockb'], ['dev commitkb', 'kB', 'commitkb'], ['dev fragkb', 'kB', 'fragkb'], ['dev jheapkb', 'kB', 'jheapkb'], ['dev wv', 'count', 'wv']];
export const RULES = ['- TOTAL PSS includes the zram swap: compare rows, not TOTAL.', '- A difference under 30 MB (30,720 kB) counts only if all tours agree.', '- S2 counts only with its gates.'];
export const _h = { sha, psMatch, fnNames, fnText, stm };

export function defsBlock(par) { const i0 = par.indexOf("$script:Cm = '"), i1 = par.indexOf('# Statistics and rows'); return i0 < 0 || i1 < 0 ? '' : par.slice(i0, par.lastIndexOf('\n# ----', i1)); }
export function oldFnHash(par) {
  const names = fnNames(par).filter((n) => !CHANGED_FNS.includes(n) && !NEW_FNS.includes(n));
  return { hash: sha(names.map((n) => n + ':' + sha(fnText(par, n))).sort().join('\n')), n: names.length };
}

export default async function (h) {
  const { ok, root, readFileSync, join } = h;
  const P = readFileSync(join(root, 'scripts/device/adb-walk-parse.ps1'), 'utf8').replace(/\r\n/g, '\n');
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const S = (n) => stm(P, n);

  /* ── a · the rows ── */
  const tbl = P.slice(P.indexOf('$script:TourRows = @('), P.indexOf('$script:DevRows = @('));
  const rowSpecs = [...tbl.matchAll(/@\{ N = '([^']*)';\s+U = '([^']*)';\s+F = '([^']*)';\s+K = '([^']*)'; L = '([^']*)';\s+C = ([0-9]+) \}/g)].map((m) => [m[1], m[2], m[3], m[4], m[5], Number(m[6])]);
  const dtbl = P.slice(P.indexOf('$script:DevRows = @('), P.indexOf('$script:TourReadingRules = @('));
  const devSpecs = [...dtbl.matchAll(/@\{ N = '([^']*)';\s+U = '([^']*)';\s+T = '([^']*)' \}/g)].map((m) => [m[1], m[2], m[3]]);
  const rowsOf = S('New-TourRowsOf');
  const newSrc = NEW_FNS.map((n) => fnText(P, n)).join('\n');
  const a = {
    tableOnce: P.split('$script:TourRows = @(').length === 2 && P.split('$script:DevRows = @(').length === 2,
    rows: JSON.stringify(rowSpecs) === JSON.stringify(ROWS) && (tbl.match(/@\{ N = /g) || []).length === 18,
    dev: JSON.stringify(devSpecs) === JSON.stringify(DEV) && (dtbl.match(/@\{ N = /g) || []).length === 9,
    loops: rowsOf.includes('foreach ($sp in $script:TourRows) {') && rowsOf.includes('foreach ($dr in $script:DevRows) {') && S('Invoke-Hand').includes('foreach ($sp in $script:TourRows) {'),
    readers: S('Get-MemVal').includes("if ($Spec.K -eq 'tbl') { return (Get-MemTbl $f $Spec.L $Spec.C) }") && S('Get-MemVal').includes('return (Get-MemKey $f $Spec.L)') && S('Get-MemVal').includes("if ($Spec.F -eq 'rend') { $f = $Rd.Rend; $why = $Rd.RendWhy }"),
    tblRegex: S('Get-MemTbl').includes("$rx = New-Rx ('^[ \\t]*' + [regex]::Escape($Label) + '((?:[ \\t]+[0-9]{1,12}){1,8})[ \\t]*\\z')") && S('Get-MemTbl').includes("if ($found -gt 1) { return (New-Res 'missing' $null ('the ' + $Label + ' row appears ' + $found.ToString($script:Inv) + ' times in ' + $F.Name + ' (not readable)')) }"),
    keyRegex: S('Get-MemKey').includes("$rx = New-Rx ('(?:^|[ \\t])' + [regex]::Escape($Key) + ':[ \\t]+([0-9]{1,12})(?![0-9])')") && S('Get-MemKey').some((l) => l.startsWith('if ($found -gt 1) {')),
    threeReads: rowsOf.includes("if (($whys.Count -gt 0) -or ($vals.Count -ne 3)) {") && rowsOf.includes('$med = Get-Median $arr') && rowsOf.some((l) => l.startsWith("$out.Add((New-Row $Step $sp.N '3' (Format-Num $med) (Format-Num $mn) (Format-Num $mx) $sp.U $zn $files 'data'))")),
    zeroRule: P.includes("$script:TourZeroLabels = @('Stack', 'Gfx dev', 'EGL mtrack', 'GL mtrack')") && P.includes("$script:TourZeroNote = 'row absent = 0: dumpsys omits a zero row'")
      && (() => { const t = S('Get-MemTbl'); const i0 = t.indexOf('if ($found -eq 0) {'), i1 = t.indexOf("if (-not $zero) { return (New-Res 'missing' $null ('no ' + $Label + ' row in ' + $F.Name)) }"), i2 = t.indexOf("$trx = New-Rx '^[ \\t]*TOTAL(?:[ \\t]+[0-9]{1,12}){1,8}[ \\t]*\\z'"), i3 = t.indexOf("if ((-not $F.Ok) -or ($totals -ne 1)) { return (New-Res 'missing' $null ('no ' + $Label + ' row in ' + $F.Name + ' (no single TOTAL row: the table may be cut off)')) }"), i4 = t.indexOf("return (New-Res 'value' ([double]0) $script:TourZeroNote)"), i5 = t.findIndex((l) => l.startsWith('if ($found -gt 1) {'));
        return i0 > 0 && i0 < i1 && i1 < i2 && i2 < i3 && i3 < i4 && i4 < i5 && t.includes('foreach ($zl in $script:TourZeroLabels) { if (Test-Same $zl $Label) { $zero = $true } }'); })()
      && rowsOf.includes("if ($r.Why -ceq $script:TourZeroNote) { $zeroReads.Add(($k + 1).ToString($script:Inv)) }") && rowsOf.includes('if ($zeroReads.Count -eq 3) { $zn = $script:TourZeroNote }')
      && S('Invoke-Hand').includes("$rows.Add((New-Row $step $sp.N '1' $v $v $v $sp.U $r.Why $fn 'data'))"),
    stepNames: P.includes("$script:TourStep = 'mem-tour'") && P.includes("$script:TourStates = @('s0', 's1', 's2', 's3', 's4', 's4t', 's5')") && S('Get-TourModel').includes("$step = $script:TourStep + ' ' + $s") && S('Invoke-Hand').includes("$step = 'mem-hand ' + $rn"),
  };
  ok(F(a).length === 0,
    '★ memtour parser (a rowNames): $script:TourRows holds the 18 meminfo rows of § 5 in order (Unknown Pss / Private Dirty / SwapPss, Native Heap Pss / SwapPss / Alloc, Dalvik Heap Pss, Stack Pss, EGL mtrack Pss, GL mtrack Pss, Gfx dev Pss, Code Pss, TOTAL PSS, TOTAL SWAP PSS, TOTAL RSS, WebViews (count), renderer TOTAL PSS, renderer Unknown Pss) with their file, label and column; $script:DevRows the 9 dev rows (dev up (s), gc0, gc1 (count), heapkb, allockb, commitkb, fragkb, jheapkb (kB), wv (count)) with their I1 tokens; a table row = its label at the line start + 1..8 numbers (twice = not readable), a key = "<key>:" once; a value needs all 3 reads (n = 3, the median of the 3); Step `mem-tour <state>` / `mem-hand <read>` — failing: ' + JSON.stringify(F(a)));

  /* ── b · the dev line (I1) ── */
  const devRe = lit((P.split('\n').find((l) => l.startsWith('$script:RxMemLine = New-Rx ')) || '').trim()) || '';
  const anyRe = lit((P.split('\n').find((l) => l.startsWith('$script:RxMemAny = New-Rx ')) || '').trim()) || '';
  const D = devRe ? js(devRe.replace(/\(\?<([a-z0-9]+)>/g, '(?<$1>')) : /(?!)/;
  const A = anyRe ? js(anyRe) : /(?!)/;
  const m = (t) => 'info|1: [P1] mem ' + t;
  const good = 'tag=s3 up=280 gc0=13 gc1=5 heapkb=20300 allockb=530000 commitkb=40300 fragkb=3030 wv=1 jheapkb=9030';
  const yes = [good, good.replace('tag=s3', 'tag=tick'), good.replace('tag=s3', 'tag=s0'), good.replace('tag=s3', 'tag=s5'), good.replace('up=280', 'up=-1').replace('wv=1', 'wv=-1').replace('jheapkb=9030', 'jheapkb=-1'), good.replace('gc0=13', 'gc0=0')];
  const no = [good + ' extra=1', good.replace('gc0=13', 'gc0=1a'), good.replace('tag=s3', 'tag=s9'), good.replace('tag=s3', 'tag=s4t'), good.replace('gc0=13', 'gc0=-1'), good.replace('heapkb=20300', 'heapkb=020300'), good.replace(' gc1=5', ''), good.replace('tag=s3 up=280', 'up=280 tag=s3')];
  const devFn = S('Get-TourDev');
  const b = {
    regexFound: devRe.length > 100 && anyRe.length > 10,
    tokens: [...devRe.matchAll(/ ([a-z0-9]+)=\(\?<\1>/g)].map((x) => x[1]).join(' ') === 'tag up gc0 gc1 heapkb allockb commitkb fragkb wv jheapkb',
    minusOnly: [...devRe.matchAll(/([a-z0-9]+)=\(\?<\1>-1\|/g)].map((x) => x[1]).join(' ') === 'up wv jheapkb',
    accepts: yes.every((t) => D.test(m(t))),
    refuses: no.every((t) => !D.test(m(t))) && !D.test('info|1: [WEBVIEW] INFO [P1] mem ' + good),
    anyCounts: no.concat(yes).every((t) => A.test(m(t))) && !A.test('info|1: [P1] memx tag=s1') && !A.test('info|1: [P1] chat read rows=5'),
    lastWins: devFn.includes("if (-not (Test-Same $mm.Groups['tag'].Value $State)) { continue }") && devFn.indexOf('$o.Line = $mm') > devFn.indexOf("if (-not (Test-Same $mm.Groups['tag'].Value $State)) { continue }") && devFn.includes('if (-not $mm.Success) { $o.Ignored++; continue }'),
    noS4t: S('Get-TourModel').includes("$withDev = -not (Test-Same $s 's4t')"),
    optional: (() => { const i = rowsOf.indexOf('foreach ($dr in $script:DevRows) {'); return i > 0 && !rowsOf.slice(i).some((l) => /\$script:NoData/.test(l)) && rowsOf.slice(i).filter((l) => /'optional'\)\); continue \}$/.test(l)).length === 3; })(),
  };
  ok(F(b).length === 0,
    '★ memtour parser (b devLine): the dev line of I1 is accepted only as exactly `[P1] mem tag=<s0..s5|tick> up= gc0= gc1= heapkb= allockb= commitkb= fragkb= wv= jheapkb=` (11 tokens in this order, whole numbers, -1 only for up / wv / jheapkb; run in JavaScript: 6 accepted, 9 refused — 12 tokens, a letter, tag=s9, tag=s4t, gc0=-1, a leading zero, a missing or moved token, a WEBVIEW prefix); every other `[P1] mem` line is ignored and counted; the LAST valid line with the state\'s tag wins; s4t has no dev rows; the dev rows are n/a when absent, never "no data" — failing: ' + JSON.stringify(F(b)));

  /* ── c · the gates ── */
  const tm = S('Get-TourModel');
  const has = (s) => tm.some((l) => l.includes(s));
  const main = S('Invoke-Main');
  const c = {
    s1Text: has("elseif ($opened1 -ne $asked1) { $g1 = 's1 gate: ' + $opened1.ToString($script:Inv) + ' of ' + $asked1.ToString($script:Inv) + ' chat opens' }"),
    s1Withholds: tm.includes("if ($g1 -ne '') { $o.Reasons.Add($g1); if ($withFrom -gt 1) { $withFrom = 1; $withWhy = $g1 } }"),
    s2Texts: ["$g2.Add('s2 gate: read rows 0')", "$g2.Add('s2 gate: media thumbs 0')", "$g2.Add('s2 gate: no page request')", "$g2.Add('s2 gate: no read rows')", "$g2.Add('s2 gate: no media thumbs')",
      "$g2.Add('s2 gate: ' + $logViewer.ToString($script:Inv) + ' of ' + $jsAsked.ToString($script:Inv) + ' viewer opens')", "$g2.Add('s2 gate: the walk says ' + (Format-TourWord $gateWord @('empty', 'nopage', 'viewer', 'chat')))"].every(has),
    disagree: ['read rows', 'media thumbs', 'page requests', 'viewer opens'].every((r) => has("$g2.Add('run.json and the log disagree on " + r + "')")),
    s2Withholds: tm.includes('if (($g2.Count -gt 0) -and ($withFrom -gt 2)) { $withFrom = 2; $withWhy = $g2[0] }'),
    rules: has("elseif ($logRows -le 0) {") && has("elseif ($logThumbs -le 0) {") && has("if ($null -eq $logPages) { if ($open.Ok) { $g2.Add('s2 gate: page requests not readable (' + $whyPages + ')') } }") && has('elseif ($logPages -lt 1) {') && has("if (($null -ne $logPages) -and (-not (& $agree $logPages $jsPages))) { $g2.Add('run.json and the log disagree on page requests') }") && has('elseif ($logViewer -ne $jsAsked) {') && has("if (-not (Test-Same $gateWord 'ok')) {"),
    logSources: has('$logRows = Get-TourLastTok $open $script:L.ChatRead \'rows\'') && has('$logThumbs = Get-TourLastTok $open $script:L.ChatMedia \'thumbs\'') && has('$pd = [long](Get-TourHits $s2Log $script:L.SendLoadMore).Length - [long](Get-TourHits $open $script:L.SendLoadMore).Length') && has('if ($pd -ge 0) { $logPages = $pd }') && has('$logViewer = [long](Get-TourHits $s2Log $script:L.SendViewImage).Length'),
    pid: has("if (($null -eq $appPid) -or ($null -eq $tourPid) -or ($appPid -ne $tourPid)) { $x.PidBad = $true;") && has('if ($app.HeadPid -ne $tourPid) { $x.PidBad = $true;') && tm.includes("if ($x.PidBad -and ($i -lt $withFrom)) { $withFrom = $i; $withWhy = $s + ': a read of another pid than the tour pid' }"),
    rendPid: has("elseif ($rend.HeadPid -ne $rPid) { $rd.RendWhy = 'the renderer meminfo file is of another pid than rendererPid' }"),
    threeReads: has("if ($rl.Count -ne 3) { $x.Why = $s + ': ' + $rl.Count.ToString($script:Inv) + ' reads in run.json (needs 3)' }"),
    withhold: tm.includes("if ($i -ge $withFrom) { $mode = 'withheld'; $why = $withWhy; $o.Withheld[$s] = $withWhy }") && S('New-TourRowsOf').includes("if ($Mode -eq 'withheld') { $out.Add((New-Row $Step $sp.N '' $script:NotValid $script:NotValid $script:NotValid $sp.U ('withheld: ' + $Why) '' 'notvalid')); continue }") && P.includes("$script:NotValid = 'not valid'"),
    valid: tm[tm.length - 3] === '$o.Valid = ($o.Reasons.Count -eq 0)',
    verdict: S('Format-TourVerdict').includes("if ($T.Valid) { return 'Tour: VALID' }") && S('Format-TourVerdict').includes("return ('Tour: NOT VALID ' + $script:Dash + ' ' + $txt)") && P.includes('$script:Dash = [string][char]0x2014'),
    exit2: (() => { const i = main.indexOf('if (($null -ne $tour) -and (-not $tour.Valid)) {'); return i > 0 && main[i + 3] === '$exitCode = 2' && i < main.indexOf("if ($fs.Problem -eq 'differs') {"); })(),
  };
  ok(F(c).length === 0,
    '★ memtour parser (c gateTexts): the gate texts and their withholding: `s1 gate: <o> of <a> chat opens` withholds S1 and later; the S2 texts (`s2 gate: read rows 0` / `media thumbs 0` / `no page request` / `<n> of <m> viewer opens` / `the walk says <word>`, `run.json and the log disagree on <read rows | media thumbs | page requests | viewer opens>`) withhold S2 and later; read rows / thumbs = the LAST `[P1] chat read` / `[P1] chat media` line of the open pull, page requests / viewer opens = the `[P1] shell send loadmore` / `viewimage` lines of the s2 pull; a read of another pid withholds its state and later; a state needs 3 reads; a withheld row says `not valid` with `withheld: <reason>`; `Tour: VALID` / `Tour: NOT VALID — <reasons>` (U+2014 made at run time, the script stays ASCII); a NOT VALID tour sets exit 2 BEFORE the switch-state block (exit 4 stays first) — failing: ' + JSON.stringify(F(c)));

  /* ── d · the reading rules ── */
  const rtbl = P.slice(P.indexOf('$script:TourReadingRules = @('), P.indexOf('$script:Dash = '));
  const rlines = [...rtbl.matchAll(/^\s+'([^']*)',?$/gm)].map((x) => x[1]);
  const iTable = main.indexOf("[void]$md.Append('| ' + ($out.ToArray() -join ' | ') + \" |`n\")");
  const iRules = main.indexOf('[void]$md.Append("`nReading rules of the memory tour`n`n")');
  const d = {
    text: JSON.stringify(rlines) === JSON.stringify(RULES),
    underTable: iTable > 0 && iRules === iTable + 3 && main[iRules - 1] === 'if ($null -ne $tour) {' && main[iRules + 1] === 'foreach ($l in $script:TourReadingRules) { [void]$md.Append($l + "`n") }',
    hand: S('Invoke-Hand').includes('foreach ($l in $script:TourReadingRules) { [void]$md.Append($l + "`n") }'),
  };
  ok(F(d).length === 0,
    '★ memtour parser (d readingRules): the three reading rules (TOTAL PSS includes the zram swap: compare rows, not TOTAL · a difference under 30 MB (30,720 kB) counts only if all tours agree · S2 counts only with its gates) are printed right under the table of a run with a tour and in the hand summary — failing: ' + JSON.stringify(F(d)));

  /* ── e · the safe names ── */
  const sn = S('Test-SafeName');
  const altLine = sn.find((l) => l.startsWith('$tourAlt = ')) || '';
  const alt = lit(altLine) || '';
  const R = alt ? new RegExp('^(?:' + alt.slice(1) + ')$') : /(?!)/;
  const okNames = ['meminfo-tour-s0-1-app.txt', 'meminfo-tour-s4t-3-renderer.txt', 'meminfo-tour-s5-2-app.txt', 'android-walk-mem-tour-s0.txt', 'android-walk-mem-tour-s2-open.txt', 'android-walk-mem-tour-s4t.txt', 'meminfo-hand-r0a-app.txt', 'meminfo-hand-r1b-renderer.txt', 'meminfo-hand-r5-app.txt'];
  const badNames = ['meminfo-tour-s6-1-app.txt', 'meminfo-tour-s0-4-app.txt', 'meminfo-tour-s0-1-App.txt', 'meminfo-tour-s0-1-app.txt.bak', '../meminfo-tour-s0-1-app.txt', 'android-walk-mem-tour-s3-open.txt', 'android-walk-mem-tour-s0-01.txt', 'meminfo-hand-r6-app.txt', 'meminfo-hand-r0d-app.txt', 'meminfo-hand-r1-app.txt ', 'meminfo-tour-s0-1-app.png'];
  const e = {
    found: alt.length > 50,
    joined: sn.includes("$re = '^(shot-(' + $alt + ')-[0-9]{2}\\.png|android-walk-(' + $alt + ')-[0-9]{2}\\.txt|meminfo-(home|end|trim|photos)-(app|renderer)\\.txt' + $tourAlt + ')\\z'"),
    accepts: okNames.every((n) => R.test(n)),
    refuses: badNames.every((n) => !R.test(n)),
    derivedFirst: (() => { const r = S('Read-MemFile'), t = S('Read-TourLog'); const ck = "if ((-not (Test-Same $Name $Expected)) -or (-not (Test-SafeName $Expected))) {"; return r.findIndex((l) => l.startsWith(ck)) > 0 && r.findIndex((l) => l.startsWith(ck)) < r.findIndex((l) => l.startsWith('$path = Join-Path $RunPath $Expected')) && t.findIndex((l) => l.startsWith(ck)) > 0 && t.findIndex((l) => l.startsWith(ck)) < t.findIndex((l) => l.startsWith('$path = Join-Path $RunPath $Expected')); })(),
    derivedNames: tm.includes("$base = 'meminfo-tour-' + $s + '-' + $n.ToString($script:Inv)") && tm.includes("$app = Read-MemFile (Get-Prop $r 'appFile') ($base + '-app.txt') $RunPath") && tm.includes("$rend = Read-MemFile $rFile ($base + '-renderer.txt') $RunPath") && tm.includes("$expLog = 'android-walk-mem-tour-' + $s + '.txt'") && P.includes("$script:TourOpenLog = 'android-walk-mem-tour-s2-open.txt'"),
  };
  ok(F(e).length === 0,
    '★ memtour parser (e safeNames): Test-SafeName accepts the tour files of I3 (meminfo-tour-<s0..s5|s4t>-<1|2|3>-<app|renderer>.txt, android-walk-mem-tour-<state|s2-open>.txt) and the hand files (meminfo-hand-<r0a|r0b|r0c|r1|r1b|r2|r3|r4|r5>-<app|renderer>.txt) and no near miss (run in JavaScript: 9 accepted, 11 refused); the readers compare the run.json name with the DERIVED name and Test-SafeName before any path is built, so a name not accepted is never opened — failing: ' + JSON.stringify(F(e)));

  /* ── f · the params ── */
  const pb = (/\[CmdletBinding\(\)\]\nparam\(\n([\s\S]*?)\n\)\n/.exec(P) || [])[1] || '';
  const f = {
    block: pb === "    [Parameter(Mandatory = $true)]\n    [string]$RunDir,\n    [string]$Compare = '',\n    [switch]$Hand",
    usage: main.includes("if ($Hand -and ($Compare -ne '')) {") && main.includes("Write-Host 'RESULT: USAGE ERROR (exit 3)'") && main.includes('if ($Hand) { return (Invoke-Hand $runPath) }'),
    noShadow: !/\$script:(Compare|Hand)\b/i.test(P),
    handPkg: P.slice(0, P.indexOf('#>')).replace(/\s+/g, ' ').includes('the hand test reads the DEV package only: an app file whose header process is not com.ixilabs.spixi.dev is "no data" (the hand-test phone runs the dev build)') && S('Invoke-Hand').includes("elseif (-not (Test-Same $app.Proc $script:TourPkg)) { $rd.AppWhy = 'the app meminfo file ' + $appName + ' is not of the app package' }"),
  };
  ok(F(f).length === 0,
    '★ memtour parser (f params): the param block is -RunDir (mandatory, unchanged), -Compare [string] (default \'\') and -Hand [switch]; -Hand with -Compare is a usage error (exit 3, nothing written); no script-scope variable shadows a parameter — failing: ' + JSON.stringify(F(f)));

  /* ── g · the old definitions ── */
  const of = oldFnHash(P);
  const allNames = fnNames(P);
  const g = {
    defsBlock: sha(defsBlock(P)) === BASE.defsBlock,
    oldFns: of.hash === BASE.fns && of.n === BASE.fnCount,
    changedOnce: CHANGED_FNS.every((n) => allNames.filter((x) => x === n).length === 1),
    newOnce: NEW_FNS.every((n) => allNames.filter((x) => x === n).length === 1) && allNames.length === BASE.fnCount + CHANGED_FNS.length + NEW_FNS.length,
  };
  ok(F(g).length === 0,
    '★ memtour parser (g oldDefs): the old row definitions are byte-identical to the base e3d69266 (SHA-256 of the raw text from `$script:Cm = ` to the banner before "Statistics and rows": the line table, every extractor, New-Def, every def table, the step table); every base function but Test-SafeName and Invoke-Main is byte-identical (' + BASE.fnCount + ' functions, SHA-256 of their text); the ' + NEW_FNS.length + ' new functions exist once each — failing: ' + JSON.stringify(F(g)) + ' got defs=' + sha(defsBlock(P)).slice(0, 16) + ' fns=' + of.hash.slice(0, 16) + ' n=' + of.n);

  /* ── h · no raw line ── */
  const procUses = [...newSrc.matchAll(/[^\n]*\.Proc\b[^\n]*/g)].map((x) => x[0].trim());
  const msgUses = [...newSrc.matchAll(/[^\n]*\$msg\b[^\n]*/g)].map((x) => x[0].trim());
  const hh = {
    proc: procUses.length === 4 && procUses.includes("if (-not (Test-Same $app.Proc $script:TourPkg)) { $x.Why = $lab + ': the app meminfo file is not of the app package'; break }")
      && procUses.includes("elseif (-not (Test-Same $app.Proc $script:TourPkg)) { $rd.AppWhy = 'the app meminfo file ' + $appName + ' is not of the app package' }")
      && procUses.includes('if ($hm.Success) { $heads++; $o.HeadPid = [long]::Parse($hm.Groups[1].Value, $script:Inv); $o.Proc = $hm.Groups[2].Value }') && procUses.includes("if ($heads -ne 1) { $o.Why = 'no single MEMINFO header line in ' + $Expected; $o.HeadPid = $null; $o.Proc = '' }"),
    msg: msgUses.every((l) => /^foreach \(\$msg in \$Log\.Msgs\) \{$|^\$m = \$LineDef\.Rx\.Match\(\$msg\)$|^\$tm = \$script:RxTag\.Match\(\$msg\)$|^if \(\(-not \$tm\.Success\) -or \(-not \$script:RxGrammar\.IsMatch\(\$msg\.Substring\(\$tm\.Length\)\)\)\) \{ continue \}$|^\$tails\.Add\(\$msg\.Substring\(\$m\.Index \+ \$m\.Length\)\)$|^if \(-not \$script:RxMemAny\.IsMatch\(\$msg\)\) \{ continue \}$|^\$mm = \$script:RxMemLine\.Match\(\$msg\)$/.test(l)) && msgUses.length === 8,
    tailsToTok: S('Get-TourLastTok').includes('$v = Get-Tok $hits[$hits.Length - 1] $Key') && !/\.Tail\b/.test(newSrc),
    noNote: !/'note'/.test(newSrc),
    numbersOnly: S('Get-MemTbl').includes("return (New-Res 'value' ([double]$v) '')") && S('Get-MemKey').includes("return (New-Res 'value' ([double]$v) '')") && !/\$line\b[^\n]*New-Res|New-Res[^\n]*\$line\b/.test(newSrc),
    devNumbers: S('New-TourRowsOf').includes('$v = Format-Num ([double]([long]::Parse($txt, $script:Inv)))'),
  };
  ok(F(hh).length === 0,
    '★ memtour parser (h noRaw): no raw line reaches an output: a log message is only matched by the line regexes and its tail only read by Get-Tok; the process name of a meminfo header is only compared (Test-Same) with the app package; no run.json note of the tour is read; the meminfo readers return parsed numbers; a dev value is re-formatted from its parsed number — failing: ' + JSON.stringify(F(hh)) + ' ' + JSON.stringify({ procUses, msgN: msgUses.length }));

  /* ── i · PowerShell 5.1 and ASCII ── */
  const codeOnly = (l) => l.replace(/'(?:[^']|'')*'/g, "''").replace(/"(?:[^"`]|`.)*"/g, '""');
  const newCode = (newSrc + '\n' + P.slice(P.indexOf('$script:TourStep = '), P.indexOf('function Read-MemText')) + '\n' + fnText(P, 'Invoke-Main') + '\n' + fnText(P, 'Test-SafeName')).split('\n').filter((l) => !/^\s*#/.test(l)).map(codeOnly);
  const ii = {
    ascii: /^[\x09\x0a\x0d\x20-\x7e]*$/.test(P),
    noBom: P.charCodeAt(0) !== 0xfeff,
    noPs7: !newCode.some((l) => /\?\?|\?\.|&&|\|\||-AsHashtable|-Parallel|GetRelativePath|-AsByteStream|Join-String|Test-Json|utf8NoBOM|\s\?\s[^:]*\s:\s/.test(l)),
    joinPath2: newCode.filter((l) => /Join-Path /.test(l)).every((l) => [...l.matchAll(/Join-Path /g)].length === [...l.matchAll(/Join-Path \$[A-Za-z]+ (\$[A-Za-z]+|'')(\)|$)/g)].length),
    noPidVar: !/\$pid\s*=/i.test(newSrc),
    scanned: newCode.length > 600,
  };
  ok(F(ii).length === 0,
    '★ memtour parser (i ps51): the parser is ASCII only with no BOM (Windows PowerShell 5.1 reads it as the ANSI code page) and the added code uses no PowerShell 7-only syntax (?? ?. a ternary && || -AsHashtable -Parallel GetRelativePath -AsByteStream Join-String Test-Json utf8NoBOM; Join-Path with two arguments; no assignment to the read-only $PID) — failing: ' + JSON.stringify(F(ii)));

  /* ── j · the hooks in Invoke-Main ── */
  const at = (s) => main.indexOf(s);
  const j = {
    handFirst: at('if ($Hand) { return (Invoke-Hand $runPath) }') > 0 && at('if ($Hand) { return (Invoke-Hand $runPath) }') < at("$manifestPath = Join-Path $runPath 'run.json'"),
    tourStep: (() => { const i = at('if (Test-Same $step $script:TourStep) {'); return i > 0 && main[i + 1] === '$tour = Get-TourModel $m $runPath $fs $withheld' && main[i + 2] === 'foreach ($trow in $tour.Rows) { $rows.Add($trow) }' && main[i + 3] === 'continue' && main[i - 1] === 'foreach ($step in $stepList) {'; })(),
    tourNull: main.includes('$tour = $null') && main.includes("$tourObj = Get-Prop $m 'memTour'") && main.includes('if (($null -ne $tourObj) -and (-not $stepList.Contains($script:TourStep))) { $stepList.Add($script:TourStep) }'),
    guarded: main.includes('if ($null -ne $tour) {') && main.includes("if ($Compare -ne '') { [void]$md.Append((Format-TourCompare $tour (Get-TourCompare $Compare))) }") && main.includes('if ($null -ne $tour) { foreach ($tf in $tour.Files) { & $addFile $tf $tf } }')
      && main.filter((l) => /\$tour\b/.test(l) && !/^\$tour = /.test(l)).every((l) => /\$null -ne \$tour|\$tour\.(Rows|Valid|Tap|Files)|Format-TourVerdict \$tour|Format-TourCompare \$tour/.test(l)),
    flagsTour: (() => { const i = at("if (($null -ne $tourObj) -and ($fs.Mode -eq 'asked') -and ($fs.Problem -eq '')) {"); return i > 0 && main[i + 1] === '$tourDiff = Get-TourFlagsDiffer $tourObj $fs.Asked $runPath' && main[i + 2] === "if ($tourDiff -ne '') { $fs.Problem = 'differs'; $fs.Logged = $tourDiff }" && i < at("$withheld = (($fs.Mode -eq 'asked') -and ($fs.Problem -ne ''))"); })(),
    compareCsv: !S('Get-TourCompare').some((l) => /Write-Utf8|summary\.(csv|md)/.test(l)) && !S('Format-TourCompare').some((l) => /\$csv/.test(l)),
  };
  ok(F(j).length === 0,
    '★ memtour parser (j mainHooks): Invoke-Main runs -Hand before run.json is read; at the step mem-tour it adds the rows of Get-TourModel; mem-tour is added to the step list when run.json has memTour; every new output line is behind `$null -ne $tour` (or `$Compare -ne \'\'`), so a run without memTour writes what the base wrote; with -Flags a tour pull with another state line sets `differs` BEFORE the numbers are withheld; -Compare writes nothing to the other run and only summary.md gets its section — failing: ' + JSON.stringify(F(j)));
}
