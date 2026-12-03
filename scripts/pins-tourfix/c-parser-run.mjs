#!/usr/bin/env node
/* ==== tourfix · C (BY HAND) — runs the REAL scripts/device/adb-walk-parse.ps1 on PowerShell 7 over run folders built at run time from the
 * memtour fixture scripts/pins-memtour/fixtures/c/tour-valid (its s1 / s2 logs split into part files, run.json given the part keys), and
 * prints ok / FAIL per case (contract docs/contract-tourfix.md I5).
 *
 *   node scripts/pins-tourfix/c-parser-run.mjs [--pwsh pwsh] [--parser <adb-walk-parse.ps1>] [--base-ref e2cc4ca9] [--only c1,c5]
 *
 * NEEDS pwsh (PowerShell 7, tested with 7.4.6 on Linux) and git (the base parser). NOT in the smoke (CI has no PowerShell step): the in-smoke
 * pin is a-pull.mjs p9 (source text). Exit 0 = every case ok, 1 = a FAIL, 2 = no pwsh / no base. Every folder is made with mkdtemp; the repo is
 * never written. The fixture is SYNTHETIC (pid 4242, invented numbers). LIMITS: the split is of the fixture's own lines (every line in exactly
 * one file, in order), so it proves that the parser reads the parts and the own pull as ONE log; it does not prove the walk wrote them so
 * (scripts/pins-tourfix/b-tour-run.mjs t1). Nothing here ran on Windows PowerShell 5.1.
 *   c1 counted once — run.json partOpens 8, partViewer 4; s1 = p1 p2 p3 + its pull, s2 = p1 p2 + its pull (the 28 lines split 12 / 8 / 8; the
 *                    last s2 dev line sits in the own pull, so a wrong join order changes the dev rows): every row (step, metric, n, median, min,
 *                    max, unit, note) equals the unsplit run; s2 viewer opens 10 (over the parts), page requests 1; the five part files are in the
 *                    file list of summary.md (once each; summary.csv has no part name: it is unchanged); Tour: VALID; with a `pulls` list per state summary.md has the table "Log pulls (the tour)"
 *                    whose 10 rows equal the expected list (s0; s1 p1 p2 p3 + its pull; s2 the open pull, p1 p2 + its pull; s3), a non-whole
 *                    number and a file that is not a derived name print "not readable"
 *   c2 missingPart  — s1 part 2 deleted: every s1 metric row "no data" with `s1: log part 2 missing`; Tour: NOT VALID naming it; s0 / s3 rows
 *                    unchanged; the file list of summary.md names no s1 part file (not every part was read), still the s1 own pull (it was
 *                    read) and still the s2 parts; (round 3) s1 part 2 over 4 MB: the same with `s1: log part 2 too large`
 *   c3 wrongList    — s2 parts = [p1] only (2 expected): the s2 rows "no data" with `s2: the log parts are not the expected parts (1 of 2)`;
 *                    Tour: NOT VALID; and a list in another order (p2, p1) = the same reason (2 of 2)
 *   c4 oneKey       — only partOpens in run.json: `memTour part keys not readable` for s1 and s2 (once in the reasons), Tour: NOT VALID;
 *                    the same reason and exit 2 for partOpens 0 and for partViewer 8.5 (a key that is not a whole number >= 1); (round 3)
 *                    only partOpens AND no parts list in s1 / s2: the same reason for s1 and s2 (s1 and s2 take parts by their names)
 *   c6 plan         — s1 asked = opened = 32 (31 / 8 -> 3 parts: no reason for s1) and s2 viewerAsked = viewerOpened = 8 (min(8, 7) / 4 -> 1 part)
 *                    with p1 p2 given: `s2: the log parts are not the expected parts (2 of 1)` (the two formulas, the "- 1" of each)
 *   c5 oldRun       — the original fixture (no part keys, no parts, no pulls): summary.csv and summary.md byte-identical to the base parser's
 *                    (git <base-ref>; the "Parsed (PC time)" line taken out), the same exit code
 *   c7 flagsInPart  - -Flags (run.json flags.asked, the flags pull and the s0 pull hold the asked state): the split run = exit 0, Tour: VALID;
 *                    a [FLAGS] line of another state in s1 part 2 = exit 4, "SWITCH STATE DIFFERS", every tour row "no data"; the same with a
 *                    WRONG s1 parts list (p1 p3): the derived part names are read all the same = exit 4. LIMIT: with part keys that are not
 *                    readable (absent alone, 0, not whole) the plan has no names, so -Flags reads no part file; the tour is NOT VALID then
 *                    anyway (c4) and the walk always writes both keys; not a case here
 *   c8 compareSplit - -Compare of two split runs (the fixture and tour-valid-b, each split the same way) = -Compare of the two unsplit runs:
 *                    summary.csv byte-identical, summary.md identical outside the file list (the part names) and the "Parsed" line
 *   c9 s2PartWithholds - s2 part 1 deleted: the s2 metric rows "no data" with `s2: log part 1 missing`; gate S2 not proven: every metric row
 *                    of s3, s4, s4t and s5 "not valid" (withheld) with that reason; s0 / s1 printed as the unsplit run
 *   c10 onePart     - (round 3) partOpens 15, partViewer 50 (s1 asked 30 -> floor(29 / 15) = 1 part; s2 10 of 10 -> 0 parts): s1 = p1 (its lines
 *                    1-3) + its own pull (line 4), s2 unsplit, s1 parts [p1]: every row equals the unsplit run, Tour: VALID, p1 in the file list
 * Deliberate breaks (#802): the builder's report (--parser <mutated copy> --only <case>). */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, cpSync, readFileSync, writeFileSync, existsSync, rmSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const tree = resolve(here, '..', '..');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const PWSH = opt('--pwsh', 'pwsh');
const PARSER = resolve(opt('--parser', join(tree, 'scripts/device/adb-walk-parse.ps1')));
const BASE_REF = opt('--base-ref', 'e2cc4ca9');
const ONLY = opt('--only', '').split(',').filter(Boolean);
const want = (k) => ONLY.length === 0 || ONLY.includes(k);
const FIX = join(tree, 'scripts', 'pins-memtour', 'fixtures', 'c', 'tour-valid');
const probe = spawnSync(PWSH, ['-NoProfile', '-NonInteractive', '-Command', '$PSVersionTable.PSVersion.ToString()'], { encoding: 'utf8' });
if (probe.error || probe.status !== 0) { console.error('c-parser-run: PowerShell (' + PWSH + ') is not available: this pin needs pwsh'); process.exit(2); }
console.log('pwsh ' + probe.stdout.trim() + ' · parser ' + PARSER + ' · base ' + BASE_REF);
const work = mkdtempSync(join(tmpdir(), 'tourfix-parse-'));
process.on('exit', () => { try { rmSync(work, { recursive: true, force: true }); } catch { /* best effort */ } });
const g = spawnSync('git', ['-C', tree, 'show', BASE_REF + ':scripts/device/adb-walk-parse.ps1'], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
if (g.status !== 0 || g.stdout.length < 1000) { console.error('c-parser-run: cannot read the base parser (git show ' + BASE_REF + ')'); process.exit(2); }
const BASE = join(work, 'base-adb-walk-parse.ps1');
writeFileSync(BASE, g.stdout);

let nRun = 0;
function runParser(parser, mutate, args) {
  const dst = mkdtempSync(join(work, 'run-' + (nRun++) + '-'));
  cpSync(FIX, dst, { recursive: true });
  for (const f of ['summary.csv', 'summary.md']) { if (existsSync(join(dst, f))) unlinkSync(join(dst, f)); }
  if (mutate) mutate(dst);
  const r = spawnSync(PWSH, ['-NoProfile', '-NonInteractive', '-File', parser, '-RunDir', dst, ...(args ? args(dst) : [])], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const csv = existsSync(join(dst, 'summary.csv')) ? readFileSync(join(dst, 'summary.csv'), 'utf8') : '';
  const md = existsSync(join(dst, 'summary.md')) ? readFileSync(join(dst, 'summary.md'), 'utf8') : '';
  return { code: r.status, out: (r.stdout || '') + (r.stderr || ''), csv, md, rows: parseCsv(csv), dir: dst };
}
function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  return rows.slice(1).map((r) => ({ step: r[0], metric: r[1], n: r[2], median: r[3], min: r[4], max: r[5], unit: r[6], note: r[7], files: r[8] || '' }));
}
const results = [];
const ok = (name, cond, detail) => { results.push([name, !!cond]); console.log((cond ? '  ok   ' : '  FAIL ') + name + (cond ? '' : ' — ' + String(detail).slice(0, 1500))); };
const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
const J = (d) => JSON.parse(readFileSync(join(d, 'run.json'), 'utf8'));
const W = (d, o) => writeFileSync(join(d, 'run.json'), JSON.stringify(o, null, 2));
const st = (j, s) => j.memTour.states.find((x) => x.state === s);
const rowOf = (res, step, metric) => res.rows.find((r) => r.step === step && r.metric === metric) || { median: '<row missing>', note: '<row missing>', files: '' };
const tourLine = (md) => (md.split('\n').find((l) => l.startsWith('Tour: ')) || '');
const noFiles = (rows) => rows.map((r) => [r.step, r.metric, r.n, r.median, r.min, r.max, r.unit, r.note].join('|'));
const P = (s, k) => 'android-walk-mem-tour-' + s + '-p' + k + '.txt';

// The split of tour-valid: s1 (4 lines) = p1 [1], p2 [2], p3 [3], own [4]; s2 (28 lines) = p1 [1..12], p2 [13..20], own [21..28].
const SPLIT = { s1: [[0, 1], [1, 2], [2, 3], [3, 4]], s2: [[0, 12], [12, 20], [20, 28]] };
function split(d, { pulls = false } = {}) {
  for (const [s, cuts] of Object.entries(SPLIT)) {
    const own = join(d, 'android-walk-mem-tour-' + s + '.txt');
    const ls = readFileSync(own, 'latin1').split('\n').filter((l, i, a) => i < a.length - 1 || l !== '');
    if (ls.length !== cuts[cuts.length - 1][1]) throw new Error(s + ' has ' + ls.length + ' lines, the split expects ' + cuts[cuts.length - 1][1]);
    cuts.forEach(([a, b], k) => writeFileSync(k === cuts.length - 1 ? own : join(d, P(s, k + 1)), ls.slice(a, b).map((l) => l + '\n').join(''), 'latin1'));
  }
  const j = J(d);
  j.memTour.partOpens = 8; j.memTour.partViewer = 4;
  st(j, 's1').parts = [P('s1', 1), P('s1', 2), P('s1', 3)];
  st(j, 's2').parts = [P('s2', 1), P('s2', 2)];
  if (pulls) {
    const e = (file, n) => ({ file, phoneLines: 100 + n, candidates: 10 + n, lines: n, logcatMs: 12, prefilterMs: 3, filterMs: 40 });
    st(j, 's0').pulls = [e('android-walk-mem-tour-s0.txt', 4)];
    st(j, 's1').pulls = [e(P('s1', 1), 1), e(P('s1', 2), 1), e(P('s1', 3), 1), e('android-walk-mem-tour-s1.txt', 1)];
    st(j, 's2').pulls = [e('android-walk-mem-tour-s2-open.txt', 2), e(P('s2', 1), 12), e(P('s2', 2), 8), e('android-walk-mem-tour-s2.txt', 8)];
    st(j, 's3').pulls = [{ file: '../android-walk-mem-tour-s3.txt', phoneLines: 1.5, candidates: -1, lines: '4', logcatMs: 1e13, prefilterMs: 0, filterMs: 0 }];
  }
  W(d, j);
}
const META = ['Unknown Pss', 'TOTAL PSS', 'Native Heap Alloc', 'WebViews', 'dev up', 'dev gc0', 'dev heapkb', 'dev wv'];

const U = runParser(PARSER);                         // the unsplit fixture, the parser under test

// The expected rows of "Log pulls (the tour)" for split(d, { pulls: true }), in order.
const R_ = (s, f, n) => '| `' + s + '` | `' + f + '` | ' + (100 + n) + ' | ' + (10 + n) + ' | ' + n + ' | 12 | 3 | 40 |';
const TABLE = [R_('s0', 'android-walk-mem-tour-s0.txt', 4), R_('s1', P('s1', 1), 1), R_('s1', P('s1', 2), 1), R_('s1', P('s1', 3), 1), R_('s1', 'android-walk-mem-tour-s1.txt', 1),
  R_('s2', 'android-walk-mem-tour-s2-open.txt', 2), R_('s2', P('s2', 1), 12), R_('s2', P('s2', 2), 8), R_('s2', 'android-walk-mem-tour-s2.txt', 8),
  '| `s3` | not readable | not readable | not readable | not readable | not readable | 0 | 0 |'];

/* ── c1 · every line counted once ── */
if (want('c1')) {
  const S = runParser(PARSER, (d) => split(d));
  const T = runParser(PARSER, (d) => split(d, { pulls: true }));
  const md = T.md.split('\n'), it = md.indexOf('### Log pulls (the tour)');
  const rows = it < 0 ? [] : md.slice(it + 4).filter((l) => l.startsWith('| '));
  const t = {
    unsplitValid: /^Tour: VALID\s*$/m.test(U.md) && U.rows.length > 100,
    sameRows: JSON.stringify(noFiles(S.rows)) === JSON.stringify(noFiles(U.rows)),
    viewerOverParts: rowOf(S, 'mem-tour s2', 'viewer opens').median === '10' && rowOf(S, 'mem-tour s2', 'page requests').median === '1',
    devFromOwnPull: ['dev up', 'dev gc0', 'dev heapkb'].every((m) => rowOf(S, 'mem-tour s2', m).median === rowOf(U, 'mem-tour s2', m).median && rowOf(S, 'mem-tour s2', m).median !== 'n/a'),
    partFilesListed: [P('s1', 1), P('s1', 2), P('s1', 3), P('s2', 1), P('s2', 2)].every((f) => S.md.split('\n').filter((l) => l === '- `' + f + '`').length === 1) && !/-p[0-9]\.txt/.test(U.md) && !/-p[0-9]\.txt/.test(S.csv),
    valid: /^Tour: VALID\s*$/m.test(S.md) && S.code === U.code,
    sameRowsWithPulls: JSON.stringify(noFiles(T.rows)) === JSON.stringify(noFiles(U.rows)) && T.csv === S.csv,
    table: it > 0 && md[it + 2] === '| state | file | lines on the phone | candidates | pulled lines | logcat ms | prefilter ms | filter ms |' && JSON.stringify(rows) === JSON.stringify(TABLE),
    noTableWithoutPulls: !S.md.includes('### Log pulls (the tour)'),
  };
  ok('c1 countedOnce (s1 p1..p3 + own, s2 p1 p2 + own: every row = the unsplit run, viewer opens 10 over the parts, the dev rows from the last line, Tour: VALID, the Log pulls table)', F(t).length === 0,
    JSON.stringify(F(t)) + ' viewer=' + rowOf(S, 'mem-tour s2', 'viewer opens').median + ' ' + tourLine(S.md) + '\n' + JSON.stringify(noFiles(S.rows).filter((x, i) => x !== noFiles(U.rows)[i]).slice(0, 4)) + '\n' + rows.join('\n') + '\n' + S.out.slice(-600));
}

/* ── c2 · a missing part file ── */
if (want('c2')) {
  const X = runParser(PARSER, (d) => { split(d); rmSync(join(d, P('s1', 2))); });
  // round 3 (P3-3): part 2 over the 4 MB limit of Read-TourLog (its own line, then spaces up to 4194305 bytes and a LF).
  const L = runParser(PARSER, (d) => { split(d); const f = join(d, P('s1', 2)), b = readFileSync(f); writeFileSync(f, Buffer.concat([b, Buffer.alloc(4194305 - b.length, 0x20), Buffer.from('\n')])); });
  const whyL = 's1: log part 2 too large';
  const why = 's1: log part 2 missing';
  const t = {
    s1NoData: META.filter((m) => !m.startsWith('dev ')).every((m) => rowOf(X, 'mem-tour s1', m).median === 'no data' && rowOf(X, 'mem-tour s1', m).note.includes(why)),
    notValid: tourLine(X.md).startsWith('Tour: NOT VALID') && tourLine(X.md).includes(why) && X.code === 2,
    othersKept: ['mem-tour s0', 'mem-tour s3'].every((s) => META.every((m) => rowOf(X, s, m).median === rowOf(U, s, m).median)),
    noPartFilesListed: [P('s1', 1), P('s1', 3)].every((f) => !X.md.split('\n').includes('- `' + f + '`')) && X.md.split('\n').includes('- `' + P('s2', 1) + '`'),
    ownPullListed: X.md.split('\n').filter((l) => l === '- `android-walk-mem-tour-s1.txt`').length === 1,
    tooLarge: META.filter((m) => !m.startsWith('dev ')).every((m) => rowOf(L, 'mem-tour s1', m).median === 'no data' && rowOf(L, 'mem-tour s1', m).note.includes(whyL))
      && tourLine(L.md).startsWith('Tour: NOT VALID') && tourLine(L.md).includes(whyL) && L.code === 2,
  };
  ok('c2 missingPart (s1 part 2 deleted: s1 NO DATA "' + why + '", Tour: NOT VALID, s0 / s3 unchanged; part 2 over 4 MB: "' + whyL + '")', F(t).length === 0, JSON.stringify(F(t)) + ' ' + tourLine(X.md) + ' | ' + JSON.stringify(rowOf(X, 'mem-tour s1', 'Unknown Pss')) + ' | ' + tourLine(L.md));
}

/* ── c3 · a parts list that is not the expected one ── */
if (want('c3')) {
  const X = runParser(PARSER, (d) => { split(d); const j = J(d); st(j, 's2').parts = [P('s2', 1)]; W(d, j); });
  const Y = runParser(PARSER, (d) => { split(d); const j = J(d); st(j, 's2').parts = [P('s2', 2), P('s2', 1)]; W(d, j); });
  const why1 = 's2: the log parts are not the expected parts (1 of 2)', why2 = 's2: the log parts are not the expected parts (2 of 2)';
  const t = {
    s2NoData: ['Unknown Pss', 'TOTAL PSS', 'WebViews'].every((m) => rowOf(X, 'mem-tour s2', m).median === 'no data' && rowOf(X, 'mem-tour s2', m).note.includes(why1)),
    notValid: tourLine(X.md).startsWith('Tour: NOT VALID') && tourLine(X.md).includes(why1),
    order: ['Unknown Pss', 'TOTAL PSS'].every((m) => rowOf(Y, 'mem-tour s2', m).median === 'no data' && rowOf(Y, 'mem-tour s2', m).note.includes(why2)) && tourLine(Y.md).includes(why2),
    s1Kept: META.every((m) => rowOf(X, 'mem-tour s1', m).median === rowOf(U, 'mem-tour s1', m).median),
  };
  ok('c3 wrongList (s2 parts [p1] of 2, [p2, p1]: s2 NO DATA with the reason, Tour: NOT VALID, s1 unchanged)', F(t).length === 0, JSON.stringify(F(t)) + ' ' + tourLine(X.md) + ' | ' + tourLine(Y.md) + ' | ' + JSON.stringify(rowOf(X, 'mem-tour s2', 'Unknown Pss')));
}

/* ── c4 · only one part key ── */
if (want('c4')) {
  const X = runParser(PARSER, (d) => { split(d); const j = J(d); delete j.memTour.partViewer; W(d, j); });
  const Z = runParser(PARSER, (d) => { split(d); const j = J(d); j.memTour.partOpens = 0; W(d, j); });
  const H = runParser(PARSER, (d) => { split(d); const j = J(d); j.memTour.partViewer = 8.5; W(d, j); });
  // round 3 (P3-2): one key alone and no parts list in s1 / s2: the reason comes from the state names alone.
  const N = runParser(PARSER, (d) => { split(d); const j = J(d); delete j.memTour.partViewer; delete st(j, 's1').parts; delete st(j, 's2').parts; W(d, j); });
  const why = 'memTour part keys not readable';
  const tl = tourLine(X.md);
  const bad = (R) => R.code === 2 && tourLine(R.md).startsWith('Tour: NOT VALID') && tourLine(R.md).split(why).length === 2
    && ['mem-tour s1', 'mem-tour s2'].every((s) => rowOf(R, s, 'Unknown Pss').median === 'no data' && rowOf(R, s, 'Unknown Pss').note.includes(why));
  const t = {
    s1s2NoData: ['mem-tour s1', 'mem-tour s2'].every((s) => rowOf(X, s, 'Unknown Pss').median === 'no data' && rowOf(X, s, 'Unknown Pss').note.includes(why)),
    onceInReasons: tl.startsWith('Tour: NOT VALID') && tl.split(why).length === 2,
    s0Kept: META.every((m) => rowOf(X, 'mem-tour s0', m).median === rowOf(U, 'mem-tour s0', m).median),
    partOpens0: bad(Z),
    partViewerHalf: bad(H),
    noListsByName: bad(N),
  };
  ok('c4 oneKey (partOpens without partViewer, partOpens 0, partViewer 8.5: "' + why + '" for s1 and s2, once in the reasons, Tour: NOT VALID, exit 2)', F(t).length === 0, JSON.stringify(F(t)) + ' ' + tl + ' | ' + Z.code + ' ' + tourLine(Z.md) + ' | ' + H.code + ' ' + tourLine(H.md) + ' | ' + N.code + ' ' + tourLine(N.md));
}

/* ── c5 · an old run parses byte for byte as before ── */
if (want('c5')) {
  const B = runParser(BASE);
  const norm = (md) => md.split('\n').filter((l) => !l.startsWith('- Parsed (PC time):')).join('\n').split(B.dir).join('<DIR>');
  const normN = (md, dir) => md.split('\n').filter((l) => !l.startsWith('- Parsed (PC time):')).join('\n').split(dir).join('<DIR>');
  const t = {
    csvSame: U.csv.length > 1000 && U.csv === B.csv,
    mdSame: normN(U.md, U.dir) === norm(B.md),
    exitSame: U.code === B.code,
  };
  ok('c5 oldRun (the fixture without part keys: summary.csv and summary.md byte-identical to the base parser ' + BASE_REF + ', the same exit)', F(t).length === 0, JSON.stringify(F(t)) + ' exit ' + U.code + ' vs ' + B.code);
}

/* ── c6 · the expected count follows asked / viewer opens (the two formulas) ── */
if (want('c6')) {
  // s1 asked = opened = 32: floor(31 / 8) = 3 parts (p1..p3 given: no parts reason); s2 viewerAsked = viewerOpened = 8: floor(min(8, 7) / 4) = 1
  // part, but p1 p2 are given: `s2: the log parts are not the expected parts (2 of 1)`.
  const X = runParser(PARSER, (d) => { split(d); const j = J(d); j.memTour.s1 = { asked: 32, opened: 32 }; j.memTour.s2.viewerAsked = 8; j.memTour.s2.viewerOpened = 8; W(d, j); });
  const tl = tourLine(X.md);
  const t = {
    s2Reason: tl.startsWith('Tour: NOT VALID') && tl.includes('s2: the log parts are not the expected parts (2 of 1)'),
    noS1Reason: !tl.includes('s1: the log parts') && !tl.includes('s1: log part'),
    s1Rows: rowOf(X, 'mem-tour s1', 'Unknown Pss').median === rowOf(U, 'mem-tour s1', 'Unknown Pss').median,
  };
  ok('c6 plan (s1 asked 32 -> 3 parts, s2 8 of 8 viewer opens -> 1 part: p1 p2 = "2 of 1")', F(t).length === 0, JSON.stringify(F(t)) + ' ' + tl);
}

/* -- c7 - -Flags: a [FLAGS] line of another state in a part -- */
const ASK = 'warmidle=1,sparerearm=0,sparekeep=1,noemptydetail=0', STATE = 'warmidle=1 sparerearm=0 sparekeep=1 noemptydetail=0', OTHER = 'warmidle=0 sparerearm=0 sparekeep=1 noemptydetail=0';
const FL = (state) => '12-01 10:00:00.500 4242 4260 I DOTNET  : 12-01 10:00:00.5000|info|1: [FLAGS] ' + state;
const prepend = (d, f, line) => writeFileSync(join(d, f), line + '\n' + readFileSync(join(d, f), 'latin1'), 'latin1');
const flagsRun = (d) => { const j = J(d); j.flags = { asked: ASK, logged: STATE, ok: true }; W(d, j); writeFileSync(join(d, 'android-walk-flags-00.txt'), FL(STATE) + '\r\n'); prepend(d, 'android-walk-mem-tour-s0.txt', FL(STATE)); };
const resultLine = (md) => (md.split('\n').find((l) => l.startsWith('RESULT: ')) || '');
if (want('c7')) {
  const A = runParser(PARSER, (d) => { split(d); flagsRun(d); });
  const D = runParser(PARSER, (d) => { split(d); flagsRun(d); prepend(d, P('s1', 2), FL(OTHER)); });
  const Dw = runParser(PARSER, (d) => { split(d); flagsRun(d); prepend(d, P('s1', 2), FL(OTHER)); const j = J(d); st(j, 's1').parts = [P('s1', 1), P('s1', 3)]; W(d, j); });
  const allNoData = (R) => R.rows.filter((r) => r.step.startsWith('mem-tour')).length > 50 && R.rows.filter((r) => r.step.startsWith('mem-tour')).every((r) => r.median === 'no data');
  const t = {
    provenSplitValid: A.code === 0 && /^Tour: VALID\s*$/m.test(A.md),
    differsInPart: D.code === 4 && resultLine(D.md).includes('SWITCH STATE DIFFERS') && allNoData(D),
    differsWrongList: Dw.code === 4 && resultLine(Dw.md).includes('SWITCH STATE DIFFERS') && allNoData(Dw),
  };
  ok('c7 flagsInPart (-Flags: the asked state proven in s0; another [FLAGS] state in s1 part 2 -> exit 4, also with a wrong parts list)', F(t).length === 0,
    JSON.stringify(F(t)) + ' exits ' + A.code + '/' + D.code + '/' + Dw.code + ' | ' + resultLine(D.md) + ' | ' + resultLine(Dw.md) + ' | ' + tourLine(A.md));
}

/* -- c8 - -Compare of two split runs = of the two unsplit runs -- */
if (want('c8')) {
  const OTHERFIX = join(tree, 'scripts', 'pins-memtour', 'fixtures', 'c', 'tour-valid-b');
  const other = (d, doSplit) => { const o = join(d, 'other'); cpSync(OTHERFIX, o, { recursive: true }); for (const f of ['summary.csv', 'summary.md']) { if (existsSync(join(o, f))) unlinkSync(join(o, f)); } if (doSplit) split(o); };
  const arg = (d) => ['-Compare', join(d, 'other')];
  const Uc = runParser(PARSER, (d) => other(d, false), arg);
  const Sc = runParser(PARSER, (d) => { split(d); other(d, true); }, arg);
  const norm = (R) => R.md.split('\n').filter((l) => !l.startsWith('- Parsed (PC time):') && !/^- `android-walk-mem-tour-s[12]-p[0-9]+\.txt`$/.test(l)).join('\n').split(R.dir).join('<DIR>');
  const t = {
    compareRan: Uc.md.includes('- Other run: `tour-valid-b` (Tour: VALID)') && Sc.md.includes('- Other run: `tour-valid-b` (Tour: VALID)'),
    csvSame: Uc.csv.length > 1000 && Uc.csv === Sc.csv,
    mdSame: norm(Uc) === norm(Sc) && Uc.md !== Sc.md,
    exitSame: Uc.code === Sc.code,
  };
  const a = norm(Uc).split('\n'), b = norm(Sc).split('\n'), i = a.findIndex((l, k) => l !== b[k]);
  ok('c8 compareSplit (-Compare of two split runs = -Compare of the two unsplit runs, outside the file list)', F(t).length === 0, JSON.stringify(F(t)) + ' first diff at ' + i + ': ' + JSON.stringify(a[i]) + ' vs ' + JSON.stringify(b[i]));
}

/* -- c9 - a missing s2 part withholds s3 and later -- */
if (want('c9')) {
  const X = runParser(PARSER, (d) => { split(d); rmSync(join(d, P('s2', 1))); });
  const why = 's2: log part 1 missing';
  const LATE = ['mem-tour s3', 'mem-tour s4', 'mem-tour s5'];
  const nv = (r) => r.median === 'not valid' && r.min === 'not valid' && r.max === 'not valid' && r.note === 'withheld: ' + why;
  const t = {
    s2NoData: META.filter((m) => !m.startsWith('dev ')).every((m) => rowOf(X, 'mem-tour s2', m).median === 'no data' && rowOf(X, 'mem-tour s2', m).note.includes(why)),
    laterWithheld: LATE.every((s) => META.every((m) => nv(rowOf(X, s, m)))) && ['Unknown Pss', 'TOTAL PSS', 'WebViews'].every((m) => nv(rowOf(X, 'mem-tour s4t', m))),
    earlierKept: ['mem-tour s0', 'mem-tour s1'].every((s) => META.every((m) => rowOf(X, s, m).median === rowOf(U, s, m).median)),
    notValid: tourLine(X.md).startsWith('Tour: NOT VALID') && tourLine(X.md).includes(why) && X.code === 2,
  };
  ok('c9 s2PartWithholds (s2 part 1 deleted: s2 NO DATA, s3 .. s5 and s4t "not valid" with "' + why + '", s0 / s1 unchanged)', F(t).length === 0,
    JSON.stringify(F(t)) + ' ' + tourLine(X.md) + ' | ' + JSON.stringify(rowOf(X, 'mem-tour s3', 'Unknown Pss')) + ' | ' + JSON.stringify(rowOf(X, 'mem-tour s4t', 'Unknown Pss')));
}

/* -- c10 - exactly one expected part (round 3, P3-1) -- */
if (want('c10')) {
  const X = runParser(PARSER, (d) => {
    const own = join(d, 'android-walk-mem-tour-s1.txt');
    const ls = readFileSync(own, 'latin1').split('\n').filter((l, i, a) => i < a.length - 1 || l !== '');
    if (ls.length !== 4) throw new Error('s1 has ' + ls.length + ' lines, c10 expects 4');
    writeFileSync(join(d, P('s1', 1)), ls.slice(0, 3).map((l) => l + '\n').join(''), 'latin1');
    writeFileSync(own, ls[3] + '\n', 'latin1');
    const j = J(d); j.memTour.partOpens = 15; j.memTour.partViewer = 50; st(j, 's1').parts = [P('s1', 1)]; W(d, j);
  });
  const t = {
    sameRows: JSON.stringify(noFiles(X.rows)) === JSON.stringify(noFiles(U.rows)) && X.rows.length === U.rows.length,
    valid: /^Tour: VALID\s*$/m.test(X.md) && X.code === U.code,
    partListed: X.md.split('\n').filter((l) => l === '- `' + P('s1', 1) + '`').length === 1 && !X.md.includes(P('s2', 1)),
  };
  ok('c10 onePart (partOpens 15, partViewer 50: s1 = p1 (lines 1-3) + its pull (line 4), s1 parts [p1]: every row = the unsplit run, Tour: VALID, p1 listed)', F(t).length === 0,
    JSON.stringify(F(t)) + ' ' + tourLine(X.md) + '\n' + JSON.stringify(noFiles(X.rows).filter((x, i) => x !== noFiles(U.rows)[i]).slice(0, 4)));
}

const fails = results.filter(([, v]) => !v).length;
console.log('\nc-parser-run (tourfix): ' + (results.length - fails) + ' / ' + results.length + ' ok' + (fails ? ' — ' + fails + ' FAIL' : ''));
process.exit(fails ? 1 : 0);
