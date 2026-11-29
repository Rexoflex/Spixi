/* ==== memtour · C — BY HAND: runs scripts/device/adb-walk-parse.ps1 on the synthetic run folders of scripts/pins-memtour/fixtures/c/ and compares
 * the rows of summary.csv / summary.md with the expected values. NEEDS PowerShell (`pwsh`, tested with 7.4.6 on Linux; NOT in the smoke, because
 * CI has no PowerShell step: the source pin of the same item is scripts/pins-memtour/c-parser.mjs). Never run on Windows PowerShell 5.1, never on
 * a phone.
 *
 * usage:  node scripts/pins-memtour/c-parser-run.mjs [--parser <path to adb-walk-parse.ps1>] [--base-ref <git ref>] [--pwsh <exe>] [--only <key prefix>]
 *   --parser   the parser under test (default: scripts/device/adb-walk-parse.ps1 of this tree)
 *   --base-ref the UNTOUCHED base parser (`git show <ref>:scripts/device/adb-walk-parse.ps1`, default e3d69266, the base of work/memtour); k-old
 *              compares with it. No base = exit 2.
 *   --skip-old leave out k-old (its 54 runs; for the deliberate breaks of a tour row, which cannot touch an old run: say so in the report)
 *   --only     print only the keys whose name starts with this text (every run still happens)
 * Exit 0 = every key green, 1 = a key failed, 2 = usage / pwsh or the base missing.
 *
 * The fixtures hold INVENTED numbers only (no file of a phone; date 12-01, tour pid 4242 / renderer 5151, the second tour 4343 / 5252):
 *   tour-valid    a full VALID tour: 7 states x 3 reads = 21 app + 21 renderer meminfo files, the 6 state pulls (s4t has no pull of its own: its run.json
 *                 log is the s4 pull), the s2 open pull, run.json memTour. Every number of read n of state index i (s0 = 0 ... s4t = 5, s5 = 6) is
 *                 <base> + 1000 * i + an offset that ROTATES (review round 1, P-2): even i (s0 s2 s4 s5) reads 1 / 2 / 3 = + 50 / + 10 / + 0, odd i
 *                 (s1 s3 s4t) = + 0 / + 50 / + 10. So the median = base + 1000 i + 10 is never read 1 (read 2 in the even states, read 3 in the odd
 *                 ones), never the mean (+ 20), the min = base + 1000 i, the max = base + 1000 i + 50 (the bases: the app table rows and summary of
 *                 the example of the brief, all distinct per column). WebViews: 7 / 3 / 2 (even), 2 / 7 / 3 (odd): median 3, mean 4.
 *                 s4t (P-1): its 3 app files have NO Stack, Gfx dev, EGL mtrack, GL mtrack row (Android 14 dumpsys prints an "other" row only when a
 *                 value is non-zero; the TOTAL row, Stack: and Graphics: of the App Summary are 0-consistent): those 4 rows are 0 / 0 / 0.
 *                 The real shapes (P-5): the 5-column table rows end with 27 spaces (three empty %8s heap columns), `[P1] chat read rows= passes= ms=`,
 *                 `[P1] chat media thumbs= hit= pre= voice= vpre= held= q=`, the WebView console lines end with `(file:///android_asset/html/chat.html:123)`.
 *                 Each state pull holds an EARLY valid `[P1] mem tag=<state>` line (every value + 7) and the LAST one (the values of DEV below),
 *                 and two `tag=tick` lines. CRLF line ends as adb returns them on Windows. The marker word `quokkamarker` sits in a database name
 *                 of every meminfo file and in the run.json notes; it must never reach an output (k-noraw).
 *   tour-valid-b  the same tour with every meminfo number + 512, every Objects number + 1 (WebViews 8 / 4 / 3 and 3 / 8 / 4), the dev values + 5
 *                 (k-compare: the differences -512 / -1 / -5; the four absent rows of s4t: 0).
 * Only k1 holds the literal value of a row: the other keys check that a row has a value (n = 3, a number) or hold a value RELATIVE to another
 * run of the same parser, so the break of one row's column, label or token turns exactly that row's k1 key red.
 *   hand          the hand-test folder: r0a (UTF-8, no BOM), r1 (UTF-16 LE WITH a BOM: the hand test writes with PowerShell; + a renderer file),
 *                 r5 (UTF-8 with a BOM) = the tour-valid numbers + 0 / 2000 / 5000 (no read offset); r0b, r0c, r1b, r2, r3, r4 are absent; a file
 *                 notes-quokkamarker.txt that is never read.
 * The other cases are the tour-valid folder changed in the TEMP copy before the run (run.json fields, a deleted or added log line) — the repo
 * folder is never written.
 * Keys:
 *   k1 tourValid       exit 0, RESULT: OK, `Tour: VALID`, the rows of every state in the order of the contract (18 meminfo rows, then the 9 dev rows but
 *                      for s4t, then the gate rows of s1 / s2), their units, the reading rules under the table, the Files list
 *   k1 row <name>      ONE KEY PER PARSER ROW (27): the hand-computed median / min / max (and n) of that row in every state; a one-token break of that
 *                      row's column index, label or token in a copy of the parser turns exactly that row key red (k1 tourValid stays green: the row
 *                      still has a value)
 *   k1 gates           chat opens 30, read rows 50, media thumbs 48, page requests 1, viewer opens 10 (n = 1)
 *   k1 fixture shapes  the fixtures hold the real shapes of P-5 (a self-check: a later edit of a fixture cannot drop them unseen)
 *   k-zero             P-1: the absent conditional rows of s4t = 0 / 0 / 0 with the fixed note; one read without its Stack row = 0 in the median;
 *                      no TOTAL row (a cut-off file) = "no data"; an always-printed row (Native Heap) absent = "no data"; a conditional row twice =
 *                      not readable; the hand test reads an absent Gfx dev row as 0 too; a second table TOTAL line and no Stack row = "no data"
 *                      (#46 r2 P2-2); a parser copy whose App Summary values carry a note labels none of them "row absent = 0" (the marker is
 *                      the fixed note itself, #46 r2 P2-3)
 *   k-pagewin          P-4: page requests = the loadmore lines of the s2 pull minus those of the open pull: a loadmore sent during the open is not
 *                      counted (VALID, 1); the only loadmore sent during the open = 0 (no page request); the open pull holding more = not readable
 *   k-empty            read rows 0 (log and run.json) / no media line (both absent) -> NOT VALID, S2..S5 `not valid`, S0 / S1 printed, exit 2
 *   k-nopage           no `[P1] shell send loadmore` line, pageRequests 0 -> NOT VALID, S2..S5 withheld
 *   k-viewer           9 of 10 viewer opens (log and run.json 9) -> NOT VALID, S2..S5 withheld
 *   k-disagree         run.json says 10 opens, the log has 9 -> NOT VALID `run.json and the log disagree on viewer opens`; the same for read rows
 *   k-s1               29 of 30 opens -> S1..S5 withheld, S0 printed
 *   k-pid              a read of another pid (run.json appPid; the pid of the file) -> NOT VALID, that state and the later ones withheld
 *   k-tworeads         a state with 2 reads -> its meminfo rows "no data" (the reason), NOT VALID, the other states printed
 *   k-nodev            no `[P1] mem` line at all -> the dev rows n/a, still VALID, exit 0
 *   k-baddev           malformed `[P1] mem` lines (12 tokens, a letter in a number, tag=s9) after the last valid one are ignored and counted;
 *                      wv=-1 / up=-1 = n/a
 *   k-compare          two VALID tours -> the difference rows (hand-computed: -512 / -1 / -5), summary.csv unchanged; a VALID and a NOT VALID tour
 *                      (S1 gate) -> S0 numbers, S1..S5 `not valid`; P-7: the other run's numbers withheld by -Flags (flags.asked, no flags pull)
 *                      -> every difference row `not valid`
 *   k-hand             the hand folder: the rows of r0a, r1, r5 only, the values (UTF-16 BOM and UTF-8 BOM read), renderer n/a without its file;
 *                      -Hand with -Compare = usage error (exit 3, nothing written)
 *   k-old              every parser fixture of the repo without memTour (scripts/pins-*\/fixtures/**\/run.json, this folder aside) -> summary.csv /
 *                      summary.md byte-identical to the base parser's (the `Parsed` line aside), same exit code; old steps + a tour in one run: the
 *                      old rows equal the base
 *   k-noraw            the marker word planted in the meminfo files, the run.json notes, a `[P1] mem` line, a file name and an unread file is in NO output
 *   k-flags            -Flags: the asked [FLAGS] line in the s0 pull = VALID; none = NOT VALID, every state withheld; another state in a tour pull = exit 4
 *   k-rows             a table row twice in one file / a renderer not confirmed / (P-3) a renderer file whose header names another pid than
 *                      rendererPid -> that row "no data" (the renderer rows with the note), the app rows unchanged, Tour still VALID, exit 2
 *   k-names            a meminfo or log file name that is not the derived name is never opened: the read is not usable
 *   k-status           memTour.status stopped / the walk's s2 gate word viewer or chat -> NOT VALID with the fixed word; mem-tour asked but no
 *                      memTour in run.json (the step did not run) -> ONE `mem-tour` row "no data" with the reason, exit 2
 * Deliberate breaks (#802): the builder's report, one one-token mutation per key in a full copy of the parser (--parser <mutated copy>). */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, cpSync, readFileSync, writeFileSync, existsSync, rmSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const tree = resolve(here, '..', '..');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const PWSH = opt('--pwsh', 'pwsh');
const PARSER = resolve(opt('--parser', join(tree, 'scripts/device/adb-walk-parse.ps1')));
const BASE_REF = opt('--base-ref', 'e3d69266');
const ONLY = opt('--only', '');
const SKIP_OLD = argv.includes('--skip-old');
const FIX = join(here, 'fixtures', 'c');
const probe = spawnSync(PWSH, ['-NoProfile', '-NonInteractive', '-Command', '$PSVersionTable.PSVersion.ToString()'], { encoding: 'utf8' });
if (probe.error || probe.status !== 0) { console.error('c-parser-run: PowerShell (' + PWSH + ') is not available: this pin needs pwsh'); process.exit(2); }
console.log('pwsh ' + probe.stdout.trim() + ' · parser ' + PARSER);
const work = mkdtempSync(join(tmpdir(), 'memtour-parse-'));
process.on('exit', () => { try { rmSync(work, { recursive: true, force: true }); } catch { /* best effort */ } });
const g = spawnSync('git', ['-C', tree, 'show', BASE_REF + ':scripts/device/adb-walk-parse.ps1'], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
if (g.status !== 0 || g.stdout.length < 1000) { console.error('c-parser-run: cannot read the base parser (git show ' + BASE_REF + ')'); process.exit(2); }
const BASE = join(work, 'base-adb-walk-parse.ps1');
writeFileSync(BASE, g.stdout);

let nRun = 0;
const cache = new Map();
const outputs = [];   // every csv / md written by the parser under test (k-noraw)
function runParser(parser, fixture, opts = {}) {   // { code, out, csv, md, rows, dir }
  const k = parser + '|' + fixture + '|' + (opts.key || '');
  if (cache.has(k)) return cache.get(k);
  const dst = join(work, 'run-' + (nRun++));
  mkdirSync(dst, { recursive: true });
  cpSync(fixture.startsWith('/') ? fixture : join(FIX, fixture), dst, { recursive: true });
  for (const f of ['summary.csv', 'summary.md']) { if (existsSync(join(dst, f))) unlinkSync(join(dst, f)); }
  if (opts.mutate) opts.mutate(dst);
  const args = ['-NoProfile', '-NonInteractive', '-File', parser, '-RunDir', dst].concat(opts.args ? opts.args(dst) : []);
  const r = spawnSync(PWSH, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const csv = existsSync(join(dst, 'summary.csv')) ? readFileSync(join(dst, 'summary.csv'), 'utf8') : '';
  const md = existsSync(join(dst, 'summary.md')) ? readFileSync(join(dst, 'summary.md'), 'utf8') : '';
  const res = { code: r.status, out: (r.stdout || '') + (r.stderr || ''), csv, md, rows: parseCsv(csv), dir: dst };
  if (parser === PARSER) outputs.push(csv, md, res.out);
  cache.set(k, res);
  return res;
}
function parseCsv(text) {   // RFC-4180 enough for these files: quoted cells with "" escapes
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  return rows.slice(1).map((r) => ({ step: r[0], metric: r[1], n: r[2], median: r[3], min: r[4], max: r[5], unit: r[6], note: r[7], files: r[8] }));
}
const rowOf = (res, step, metric) => res.rows.find((r) => r.step === step && r.metric === metric) || { median: '<row missing>', min: '', max: '', n: '', note: '<row missing>', unit: '' };
const normMd = (md) => md.split('\n').filter((l) => !l.startsWith('- Parsed (PC time):')).join('\n');
const resultLine = (md) => (md.split('\n').find((l) => l.startsWith('RESULT: ')) || '');
const tourLine = (md) => (md.split('\n').find((l) => l.startsWith('Tour: ')) || '');
const results = [];
const ok = (name, cond, detail) => { if (ONLY && !name.startsWith(ONLY)) return; results.push([name, !!cond]); console.log((cond ? '  ok   ' : '  FAIL ') + name + (cond ? '' : ' — ' + String(detail).slice(0, 900))); };
const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
const J = (d, f) => JSON.parse(readFileSync(join(d, f), 'utf8'));
const W = (d, f, o) => writeFileSync(join(d, f), JSON.stringify(o, null, 2));
const editRun = (fn) => (d) => { const j = J(d, 'run.json'); fn(j); W(d, 'run.json', j); };
const editText = (f, fn) => (d) => { const p = join(d, f); writeFileSync(p, fn(readFileSync(p, 'utf8'))); };
const both = (...fns) => (d) => fns.forEach((f) => f(d));
const st = (j, s) => j.memTour.states.find((x) => x.state === s);

const STATES = ['s0', 's1', 's2', 's3', 's4', 's4t', 's5'];
const DEV_STATES = ['s0', 's1', 's2', 's3', 's4', 's5'];
const MEM_ROWS = ['Unknown Pss', 'Unknown Private Dirty', 'Unknown SwapPss', 'Native Heap Pss', 'Native Heap SwapPss', 'Native Heap Alloc', 'Dalvik Heap Pss', 'Stack Pss', 'EGL mtrack Pss', 'GL mtrack Pss', 'Gfx dev Pss', 'Code Pss', 'TOTAL PSS', 'TOTAL SWAP PSS', 'TOTAL RSS', 'WebViews', 'renderer TOTAL PSS', 'renderer Unknown Pss'];
const MEM_UNITS = ['kB', 'kB', 'kB', 'kB', 'kB', 'kB', 'kB', 'kB', 'kB', 'kB', 'kB', 'kB', 'kB', 'kB', 'kB', 'count', 'kB', 'kB'];
const DEV_ROWS = ['dev up', 'dev gc0', 'dev gc1', 'dev heapkb', 'dev allockb', 'dev commitkb', 'dev fragkb', 'dev jheapkb', 'dev wv'];
const DEV_UNITS = ['s', 'count', 'count', 'kB', 'kB', 'kB', 'kB', 'kB', 'count'];
const METRICS = MEM_ROWS.concat(DEV_ROWS);
const ZERO_ROWS = ['Stack Pss', 'Gfx dev Pss', 'EGL mtrack Pss', 'GL mtrack Pss'];   // Android 14 prints these "other" rows only when non-zero (P-1)
const ZERO_NOTE = 'row absent = 0: dumpsys omits a zero row';

// ── the hand-computed values of tour-valid: 'median/min/max' per state s0 s1 s2 s3 s4 s4t s5 (n = 3) ──
const EXP = {
  'Unknown Pss': ['300010/300000/300050', '301010/301000/301050', '302010/302000/302050', '303010/303000/303050', '304010/304000/304050', '305010/305000/305050', '306010/306000/306050'],
  'Unknown Private Dirty': ['298010/298000/298050', '299010/299000/299050', '300010/300000/300050', '301010/301000/301050', '302010/302000/302050', '303010/303000/303050', '304010/304000/304050'],
  'Unknown SwapPss': ['30010/30000/30050', '31010/31000/31050', '32010/32000/32050', '33010/33000/33050', '34010/34000/34050', '35010/35000/35050', '36010/36000/36050'],
  'Native Heap Pss': ['60010/60000/60050', '61010/61000/61050', '62010/62000/62050', '63010/63000/63050', '64010/64000/64050', '65010/65000/65050', '66010/66000/66050'],
  'Native Heap SwapPss': ['20010/20000/20050', '21010/21000/21050', '22010/22000/22050', '23010/23000/23050', '24010/24000/24050', '25010/25000/25050', '26010/26000/26050'],
  'Native Heap Alloc': ['90010/90000/90050', '91010/91000/91050', '92010/92000/92050', '93010/93000/93050', '94010/94000/94050', '95010/95000/95050', '96010/96000/96050'],
  'Dalvik Heap Pss': ['6010/6000/6050', '7010/7000/7050', '8010/8000/8050', '9010/9000/9050', '10010/10000/10050', '11010/11000/11050', '12010/12000/12050'],
  'Stack Pss': ['2810/2800/2850', '3810/3800/3850', '4810/4800/4850', '5810/5800/5850', '6810/6800/6850', '0/0/0', '8810/8800/8850'],
  'EGL mtrack Pss': ['41010/41000/41050', '42010/42000/42050', '43010/43000/43050', '44010/44000/44050', '45010/45000/45050', '0/0/0', '47010/47000/47050'],
  'GL mtrack Pss': ['5910/5900/5950', '6910/6900/6950', '7910/7900/7950', '8910/8900/8950', '9910/9900/9950', '0/0/0', '11910/11900/11950'],
  'Gfx dev Pss': ['8010/8000/8050', '9010/9000/9050', '10010/10000/10050', '11010/11000/11050', '12010/12000/12050', '0/0/0', '14010/14000/14050'],
  'Code Pss': ['37010/37000/37050', '38010/38000/38050', '39010/39000/39050', '40010/40000/40050', '41010/41000/41050', '42010/42000/42050', '43010/43000/43050'],
  'TOTAL PSS': ['560010/560000/560050', '561010/561000/561050', '562010/562000/562050', '563010/563000/563050', '564010/564000/564050', '565010/565000/565050', '566010/566000/566050'],
  'TOTAL SWAP PSS': ['70010/70000/70050', '71010/71000/71050', '72010/72000/72050', '73010/73000/73050', '74010/74000/74050', '75010/75000/75050', '76010/76000/76050'],
  'TOTAL RSS': ['600010/600000/600050', '601010/601000/601050', '602010/602000/602050', '603010/603000/603050', '604010/604000/604050', '605010/605000/605050', '606010/606000/606050'],
  'WebViews': ['3/2/7', '3/2/7', '3/2/7', '3/2/7', '3/2/7', '3/2/7', '3/2/7'],
  'renderer TOTAL PSS': ['150010/150000/150050', '151010/151000/151050', '152010/152000/152050', '153010/153000/153050', '154010/154000/154050', '155010/155000/155050', '156010/156000/156050'],
  'renderer Unknown Pss': ['90010/90000/90050', '91010/91000/91050', '92010/92000/92050', '93010/93000/93050', '94010/94000/94050', '95010/95000/95050', '96010/96000/96050'],
};
// the dev values of the LAST valid line per state s0 s1 s2 s3 s4 s5 (n = 1; median = min = max)
const DEV = {
  'dev up': ['100', '160', '220', '280', '340', '460'],
  'dev gc0': ['10', '11', '12', '13', '14', '16'],
  'dev gc1': ['2', '3', '4', '5', '6', '8'],
  'dev heapkb': ['20000', '20100', '20200', '20300', '20400', '20600'],
  'dev allockb': ['500000', '510000', '520000', '530000', '540000', '560000'],
  'dev commitkb': ['40000', '40100', '40200', '40300', '40400', '40600'],
  'dev fragkb': ['3000', '3010', '3020', '3030', '3040', '3060'],
  'dev jheapkb': ['9000', '9010', '9020', '9030', '9040', '9060'],
  'dev wv': ['1', '1', '1', '1', '1', '1'],
};
const tri = (r) => r.median + '/' + r.min + '/' + r.max;
const stepOf = (s) => 'mem-tour ' + s;
const stateRows = (R, s) => R.rows.filter((r) => r.step === stepOf(s));
const isNotValid = (R, s) => METRICS.filter((m) => !(s === 's4t' && m.startsWith('dev '))).every((m) => { const r = rowOf(R, stepOf(s), m); return r.median === 'not valid' && r.min === 'not valid' && r.max === 'not valid' && r.note.startsWith('withheld: '); });
const num = (r) => /^-?[0-9]+$/.test(r.median) && r.median === r.median.trim();
const isPrinted = (R, s) => MEM_ROWS.every((m) => { const r = rowOf(R, stepOf(s), m); return r.n === '3' && num(r) && num({ median: r.min }) && num({ median: r.max }); });
const mdTable = (md) => md.split('\n').filter((l) => /^\| `mem-tour /.test(l)).length;

/* ── k1 ── */
const V = runParser(PARSER, 'tour-valid');
{
  const order = STATES.every((s) => {
    const got = stateRows(V, s).map((r) => r.metric + ':' + r.unit).join('|');
    let want = MEM_ROWS.map((m, i) => m + ':' + MEM_UNITS[i]);
    if (s !== 's4t') want = want.concat(DEV_ROWS.map((m, i) => m + ':' + DEV_UNITS[i]));
    if (s === 's1') want.push('chat opens:count');
    if (s === 's2') want.push('read rows:count', 'media thumbs:count', 'page requests:count', 'viewer opens:count');
    return got === want.join('|');
  });
  const tableEnd = V.md.indexOf('\nReading rules of the memory tour\n\n- TOTAL PSS includes the zram swap: compare rows, not TOTAL.\n- A difference under 30 MB (30,720 kB) counts only if all tours agree.\n- S2 counts only with its gates.\n');
  const lastRow = V.md.lastIndexOf('\n| `mem-tour ');
  const files = V.md.split('\nFiles\n\n')[1] || '';
  const t = {
    exit0: V.code === 0,
    result: resultLine(V.md) === 'RESULT: OK',
    valid: tourLine(V.md) === 'Tour: VALID',
    allSteps: V.rows.every((r) => /^mem-tour s(0|1|2|3|4|4t|5)$/.test(r.step)) && V.rows.length === 7 * 18 + 6 * 9 + 5,
    order,
    readingRules: tableEnd > lastRow && lastRow > 0,
    legend: V.md.includes('- mem-tour <state> (s0 fresh start'),
    noNoData: V.rows.every((r) => r.median !== 'no data' && r.median !== 'not valid' && r.median !== 'n/a'),
    filesList: (files.match(/^- `meminfo-tour-s[0-9t]+-[123]-(app|renderer)\.txt`$/gm) || []).length === 42 && /^- `android-walk-mem-tour-s2-open\.txt`$/m.test(files) && ['s0', 's1', 's2', 's3', 's4', 's5'].every((s) => files.includes('- `android-walk-mem-tour-' + s + '.txt`')),
    tap: V.md.includes('Photo tap of the tour: `memPhotoTile`'),
  };
  ok('k1 tourValid', F(t).length === 0, JSON.stringify(F(t)) + '\n' + V.out);
  for (const m of MEM_ROWS) {
    const bad = STATES.map((s, i) => { const r = rowOf(V, stepOf(s), m); return (tri(r) === EXP[m][i] && r.n === '3') ? '' : s + '=' + tri(r) + ' n=' + r.n + ' ' + r.note; }).filter(Boolean);
    ok('k1 row ' + m, bad.length === 0, JSON.stringify(bad));
  }
  for (const m of DEV_ROWS) {
    const bad = DEV_STATES.map((s, i) => { const r = rowOf(V, stepOf(s), m); const v = DEV[m][i]; return (tri(r) === v + '/' + v + '/' + v && r.n === '1' && r.note === 'the last of 2 valid line(s) with this tag') ? '' : s + '=' + tri(r) + ' n=' + r.n + ' ' + r.note; }).filter(Boolean);
    ok('k1 row ' + m, bad.length === 0, JSON.stringify(bad));
  }
  const gv = (s, m, v) => { const r = rowOf(V, stepOf(s), m); return tri(r) === v + '/' + v + '/' + v && r.n === '1'; };
  const tg = { opens: gv('s1', 'chat opens', '30'), rows: gv('s2', 'read rows', '50'), thumbs: gv('s2', 'media thumbs', '48'), pages: gv('s2', 'page requests', '1'), viewer: gv('s2', 'viewer opens', '10') };
  ok('k1 gates', F(tg).length === 0, JSON.stringify(F(tg)));
  // P-5: the fixtures hold the real shapes (the reader of the app's line layout must meet the layout the phone writes)
  const tv = join(FIX, 'tour-valid');
  const memFiles = readdirSync(tv).filter((f) => /^meminfo-tour-.*\.txt$/.test(f)).concat(['tour-valid-b', 'hand'].flatMap((d) => readdirSync(join(FIX, d)).filter((f) => /^meminfo-/.test(f)).map((f) => join('..', d, f))));
  const text = (f) => { const b = readFileSync(join(tv, f)); return b[0] === 0xff ? b.subarray(2).toString('utf16le') : b.toString('utf8'); };
  const five = memFiles.flatMap((f) => text(f).split('\r\n').filter((l) => /^ *[A-Za-z.][A-Za-z. ]*?(?: +[0-9]+){5} *$/.test(l) && !/^ +TOTAL /.test(l)));
  const openTxt = readFileSync(join(tv, 'android-walk-mem-tour-s2-open.txt'), 'utf8');
  const s2Txt = readFileSync(join(tv, 'android-walk-mem-tour-s2.txt'), 'utf8');
  const fs5 = {
    pad27: five.length > 500 && five.every((l) => / {27}$/.test(l) && !/ {28}$/.test(l)),
    chatRead: /\|info\|1: \[P1\] chat read rows=50 passes=1 ms=12\r\n/.test(openTxt),
    chatMedia: /\|info\|1: \[P1\] chat media thumbs=48 hit=0 pre=48 voice=0 vpre=0 held=0 q=0\r\n/.test(openTxt),
    webview: (s2Txt.match(/\|info\|1: \[WEBVIEW\] WARNING \[P1\] shell send viewimage dt=[0-9]+ \(file:\/\/\/android_asset\/html\/chat\.html:123\)\r\n/g) || []).length === 10,
    s4tZero: [1, 2, 3].every((n) => !/^ +(Stack|Gfx dev|EGL mtrack|GL mtrack) /m.test(readFileSync(join(tv, 'meminfo-tour-s4t-' + n + '-app.txt'), 'utf8'))),
  };
  ok('k1 fixture shapes', F(fs5).length === 0, JSON.stringify(F(fs5)) + ' five=' + five.length);
}

/* ── the gates ── */
function gateCase(name, R, fromIdx, reasonPart) {
  const t = {
    exit2: R.code === 2,
    notValid: tourLine(R.md).startsWith('Tour: NOT VALID — ') && tourLine(R.md).includes(reasonPart),
    resultSays: /TOUR NOT VALID|the memory tour is NOT VALID/.test(resultLine(R.md)),
    printedBefore: STATES.slice(0, fromIdx).every((s) => isPrinted(R, s)),
    withheldFrom: STATES.slice(fromIdx).every((s) => isNotValid(R, s)),
    withheldWhy: rowOf(R, stepOf(STATES[fromIdx]), 'Unknown Pss').note.includes(reasonPart) || rowOf(R, stepOf(STATES[fromIdx]), 'Unknown Pss').note.startsWith('withheld: '),
  };
  ok(name, F(t).length === 0, JSON.stringify(F(t)) + ' ' + tourLine(R.md) + ' | ' + resultLine(R.md));
  return R;
}
{
  const E1 = runParser(PARSER, 'tour-valid', { key: 'empty-rows', mutate: both(editText('android-walk-mem-tour-s2-open.txt', (x) => x.replace('rows=50', 'rows=0')), editRun((j) => { j.memTour.s2.readRows = 0; j.memTour.s2.gate = 'empty'; })) });
  gateCase('k-empty (read rows 0)', E1, 2, 's2 gate: read rows 0');
  const E2 = runParser(PARSER, 'tour-valid', { key: 'empty-media', mutate: both(editText('android-walk-mem-tour-s2-open.txt', (x) => x.split('\r\n').filter((l) => !l.includes('[P1] chat media')).join('\r\n')), editRun((j) => { delete j.memTour.s2.mediaThumbs; j.memTour.s2.gate = 'empty'; })) });
  gateCase('k-empty (no media line)', E2, 2, 's2 gate: no media thumbs');
  ok('k-empty gate rows', rowOf(E1, 'mem-tour s2', 'read rows').median === '0' && rowOf(E2, 'mem-tour s2', 'media thumbs').median === 'no data' && rowOf(E2, 'mem-tour s1', 'chat opens').median === '30', tri(rowOf(E1, 'mem-tour s2', 'read rows')) + ' ' + tri(rowOf(E2, 'mem-tour s2', 'media thumbs')));
  const NP = runParser(PARSER, 'tour-valid', { key: 'nopage', mutate: both(editText('android-walk-mem-tour-s2.txt', (x) => x.split('\r\n').filter((l) => !l.includes('shell send loadmore')).join('\r\n')), editRun((j) => { j.memTour.s2.pageRequests = 0; j.memTour.s2.gate = 'nopage'; })) });
  gateCase('k-nopage', NP, 2, 's2 gate: no page request');
  const dropView = editText('android-walk-mem-tour-s2.txt', (x) => { let done = false; return x.split('\r\n').filter((l) => { if (!done && l.includes('shell send viewimage dt=39')) { done = true; return false; } return true; }).join('\r\n'); });
  const VW = runParser(PARSER, 'tour-valid', { key: 'viewer', mutate: both(dropView, editRun((j) => { j.memTour.s2.viewerOpened = 9; j.memTour.s2.gate = 'viewer'; })) });
  gateCase('k-viewer', VW, 2, 's2 gate: 9 of 10 viewer opens');
  ok('k-viewer gate row', rowOf(VW, 'mem-tour s2', 'viewer opens').median === '9', tri(rowOf(VW, 'mem-tour s2', 'viewer opens')));
  const DG = runParser(PARSER, 'tour-valid', { key: 'disagree', mutate: dropView });
  gateCase('k-disagree (viewer opens)', DG, 2, 'run.json and the log disagree on viewer opens');
  const DR = runParser(PARSER, 'tour-valid', { key: 'disagree-rows', mutate: editRun((j) => { j.memTour.s2.readRows = 49; }) });
  gateCase('k-disagree (read rows)', DR, 2, 'run.json and the log disagree on read rows');
  const DP = runParser(PARSER, 'tour-valid', { key: 'disagree-pages', mutate: editRun((j) => { j.memTour.s2.pageRequests = 2; }) });
  gateCase('k-disagree (page requests)', DP, 2, 'run.json and the log disagree on page requests');
  const S1 = runParser(PARSER, 'tour-valid', { key: 's1', mutate: editRun((j) => { j.memTour.s1.opened = 29; }) });
  gateCase('k-s1', S1, 1, 's1 gate: 29 of 30 chat opens');
  ok('k-s1 gate row', rowOf(S1, 'mem-tour s1', 'chat opens').median === '29' && rowOf(S1, 'mem-tour s1', 'chat opens').note === 'of 30 asked (run.json)', tri(rowOf(S1, 'mem-tour s1', 'chat opens')));
  const P1 = runParser(PARSER, 'tour-valid', { key: 'pid', mutate: editRun((j) => { st(j, 's3').reads[1].appPid = 9999; }) });
  gateCase('k-pid (run.json appPid)', P1, 3, 's3 read 2: a read of another pid than the tour pid');
  const P2 = runParser(PARSER, 'tour-valid', { key: 'pid-file', mutate: editText('meminfo-tour-s4-3-app.txt', (x) => x.replace('MEMINFO in pid 4242 ', 'MEMINFO in pid 4243 ')) });
  gateCase('k-pid (the pid of the file)', P2, 4, 's4 read 3: a read of another pid than the tour pid (the file)');
}
/* ── k-tworeads ── */
{
  const R = runParser(PARSER, 'tour-valid', { key: 'tworeads', mutate: editRun((j) => { st(j, 's3').reads.pop(); }) });
  const t = {
    exit2: R.code === 2,
    notValid: tourLine(R.md).includes('s3: 2 reads in run.json (needs 3)'),
    noData: MEM_ROWS.every((m) => { const r = rowOf(R, 'mem-tour s3', m); return r.median === 'no data' && r.note === 's3: 2 reads in run.json (needs 3)'; }),
    devStill: DEV_ROWS.every((m) => tri(rowOf(R, 'mem-tour s3', m)) === tri(rowOf(V, 'mem-tour s3', m)) && rowOf(R, 'mem-tour s3', m).n === '1'),
    othersPrinted: ['s0', 's1', 's2', 's4', 's4t', 's5'].every((s) => isPrinted(R, s)),
  };
  ok('k-tworeads', F(t).length === 0, JSON.stringify(F(t)) + ' ' + tourLine(R.md));
}
/* ── k-nodev / k-baddev ── */
{
  const strip = (d) => { for (const s of DEV_STATES) editText('android-walk-mem-tour-' + s + '.txt', (x) => x.split('\r\n').filter((l) => !l.includes('[P1] mem ')).join('\r\n'))(d); };
  const R = runParser(PARSER, 'tour-valid', { key: 'nodev', mutate: strip });
  const t = {
    exit0: R.code === 0,
    valid: tourLine(R.md) === 'Tour: VALID',
    allNa: DEV_STATES.every((s) => DEV_ROWS.every((m) => { const r = rowOf(R, stepOf(s), m); return r.median === 'n/a' && r.n === '' && r.note === 'no valid [P1] mem line with this tag in android-walk-mem-tour-' + s + '.txt'; })),
    memStill: STATES.every((s) => isPrinted(R, s)),
    resultOk: resultLine(R.md) === 'RESULT: OK',
  };
  ok('k-nodev', F(t).length === 0, JSON.stringify(F(t)));
  const L = (s, msg) => '12-01 10:00:59.000 4242 4260 I DOTNET  : 12-01 10:00:59.0000|info|1: ' + msg;
  const bad = editText('android-walk-mem-tour-s0.txt', (x) => x + [
    L('s0', '[P1] mem tag=s0 up=1 gc0=1 gc1=1 heapkb=1 allockb=1 commitkb=1 fragkb=1 wv=1 jheapkb=1 extra=1'),
    L('s0', '[P1] mem tag=s0 up=1 gc0=1a gc1=1 heapkb=1 allockb=1 commitkb=1 fragkb=1 wv=1 jheapkb=1'),
    L('s0', '[P1] mem tag=s9 up=1 gc0=1 gc1=1 heapkb=1 allockb=1 commitkb=1 fragkb=1 wv=1 jheapkb=1'),
    L('s0', '[P1] mem tag=s0 up=1 gc0=1 gc1=1 heapkb=1 allockb=1 commitkb=1 fragkb=1 wv=1 jheapkb=1 quokkamarker=1'),
    L('s0', '[P1] mem tag=s0 up=1 gc0=-1 gc1=1 heapkb=1 allockb=1 commitkb=1 fragkb=1 wv=1 jheapkb=1'),
  ].join('\r\n') + '\r\n');
  const neg = editText('android-walk-mem-tour-s1.txt', (x) => x + L('s1', '[P1] mem tag=s1 up=-1 gc0=77 gc1=77 heapkb=77 allockb=77 commitkb=77 fragkb=77 wv=-1 jheapkb=-1') + '\r\n');
  const B = runParser(PARSER, 'tour-valid', { key: 'baddev', mutate: both(bad, neg) });
  const t2 = {
    exit0: B.code === 0,
    s0Same: DEV_ROWS.every((m) => tri(rowOf(B, 'mem-tour s0', m)) === tri(rowOf(V, 'mem-tour s0', m)) && num(rowOf(B, 'mem-tour s0', m))),
    s0Counted: rowOf(B, 'mem-tour s0', 'dev up').note === 'the last of 2 valid line(s) with this tag; 5 [P1] mem line(s) not in the I1 shape ignored',
    minusOneNa: ['dev up', 'dev wv', 'dev jheapkb'].every((m) => { const r = rowOf(B, 'mem-tour s1', m); return r.median === 'n/a' && r.note.includes('=-1 (could not be read) in android-walk-mem-tour-s1.txt'); }),
    lastWins: ['dev gc0', 'dev gc1', 'dev heapkb', 'dev allockb', 'dev commitkb', 'dev fragkb'].every((m) => tri(rowOf(B, 'mem-tour s1', m)) === '77/77/77') && rowOf(B, 'mem-tour s1', 'dev gc0').note === 'the last of 3 valid line(s) with this tag',
  };
  ok('k-baddev', F(t2).length === 0, JSON.stringify(F(t2)) + ' ' + rowOf(B, 'mem-tour s0', 'dev up').note + ' | ' + rowOf(B, 'mem-tour s1', 'dev up').note);
}
/* ── k-compare ── */
{
  const C = runParser(PARSER, 'tour-valid', { key: 'compare', mutate: (d) => cpSync(join(FIX, 'tour-valid-b'), join(d, 'other'), { recursive: true }), args: (d) => ['-Compare', join(d, 'other')] });
  const sec = C.md.split('\nDifference (this run − the other run)\n\n')[1] || '';
  const diffRows = sec.split('\n').filter((l) => l.startsWith('| `mem-tour '));
  const d = (s, m) => { const l = diffRows.find((x) => x.startsWith('| `mem-tour ' + s + '` | ' + m + ' | ')); return l ? l.split(' | ')[4] : '<none>'; };
  const t = {
    exit0: C.code === 0,
    section: sec.startsWith('- Other run: `tour-valid-b` (Tour: VALID)\n'),
    count: diffRows.length === 7 * 18 + 6 * 9,
    kb: STATES.every((s) => MEM_ROWS.filter((m) => m !== 'WebViews').every((m) => d(s, m) === ((s === 's4t' && ZERO_ROWS.includes(m)) ? '0' : '-512'))),
    webviews: STATES.every((s) => d(s, 'WebViews') === '-1'),
    dev: DEV_STATES.every((s) => DEV_ROWS.every((m) => d(s, m) === '-5')),
    columns: diffRows.every((l) => { const c = l.split(' | '); const r = rowOf(V, c[0].slice(3, -1), c[1]); return c[2] === r.median && c.length === 6; }),
    csvUnchanged: C.csv === V.csv,
    otherNotWritten: !existsSync(join(C.dir, 'other', 'summary.md')) && !existsSync(join(C.dir, 'other', 'summary.csv')),
  };
  ok('k-compare (two VALID tours)', F(t).length === 0, JSON.stringify(F(t)) + '\n' + sec.slice(0, 400));
  const N = runParser(PARSER, 'tour-valid', { key: 'compare-nv', mutate: (dd) => { cpSync(join(FIX, 'tour-valid-b'), join(dd, 'other'), { recursive: true }); editRun((j) => { j.memTour.s1.opened = 29; })(join(dd, 'other')); }, args: (dd) => ['-Compare', join(dd, 'other')] });
  const sec2 = N.md.split('\nDifference (this run − the other run)\n\n')[1] || '';
  const rows2 = sec2.split('\n').filter((l) => l.startsWith('| `mem-tour '));
  const d2 = (s, m) => { const l = rows2.find((x) => x.startsWith('| `mem-tour ' + s + '` | ' + m + ' | ')); return l ? l.split(' | ')[4] : '<none>'; };
  const t2 = {
    exit0: N.code === 0,
    otherNotValid: sec2.startsWith('- Other run: `tour-valid-b` (Tour: NOT VALID — s1 gate: 29 of 30 chat opens)'),
    s0Numbers: METRICS.every((m) => d2('s0', m) === (m.startsWith('dev ') ? '-5' : (m === 'WebViews' ? '-1' : '-512'))),
    laterNotValid: STATES.slice(1).every((s) => METRICS.filter((m) => !(s === 's4t' && m.startsWith('dev '))).every((m) => d2(s, m) === 'not valid')),
  };
  ok('k-compare (VALID vs NOT VALID)', F(t2).length === 0, JSON.stringify(F(t2)) + '\n' + sec2.slice(0, 300));
  // P-7: the other run asked a switch state with -Flags and has no flags pull: its numbers are withheld -> every difference row `not valid`
  const Wh = runParser(PARSER, 'tour-valid', { key: 'compare-withheld', mutate: (dd) => { cpSync(join(FIX, 'tour-valid-b'), join(dd, 'other'), { recursive: true }); editRun((j) => { j.flags = { asked: 'warmidle=1,sparerearm=0,sparekeep=1,noemptydetail=0', logged: 'not read', ok: false }; })(join(dd, 'other')); }, args: (dd) => ['-Compare', join(dd, 'other')] });
  const sec3 = Wh.md.split('\nDifference (this run \u2212 the other run)\n\n')[1] || '';
  const rows3 = sec3.split('\n').filter((l) => l.startsWith('| `mem-tour '));
  const t3 = {
    exit0: Wh.code === 0,
    otherWithheld: sec3.startsWith('- Other run: `tour-valid-b` (Tour: NOT VALID \u2014 the switch state asked with -Flags is not proven or differs)'),
    count: rows3.length === 7 * 18 + 6 * 9,
    allNotValid: rows3.every((l) => l.split(' | ')[4] === 'not valid'),
    otherNoNumber: rows3.every((l) => l.split(' | ')[3] === 'no data'),
    thisNumbers: rows3.every((l) => { const c = l.split(' | '); return c[2] === rowOf(V, c[0].slice(3, -1), c[1]).median; }),
  };
  ok('k-compare (the other run withheld by -Flags)', F(t3).length === 0, JSON.stringify(F(t3)) + '\n' + sec3.slice(0, 300));
}
/* ── k-hand ── */
{
  const H = runParser(PARSER, 'hand', { args: () => ['-Hand'] });
  const steps = [...new Set(H.rows.map((r) => r.step))];
  const hv = (rd, m) => { const r = rowOf(H, 'mem-hand ' + rd, m); return r.n === '1' ? r.median : '<' + r.median + '>'; };
  const t = {
    exit0: H.code === 0,
    readsOnly: steps.join('|') === 'mem-hand r0a|mem-hand r1|mem-hand r5',
    rowsEach: steps.every((s) => H.rows.filter((r) => r.step === s).map((r) => r.metric).join('|') === MEM_ROWS.join('|')),
    // the hand files hold the tour-valid numbers with NO read offset + 0 / 2000 / 5000: every app kB row of r1 (UTF-16 LE with a BOM) is the row of
    // r0a + 2000, of r5 (UTF-8 with a BOM) + 5000 (relative: the value itself is k1's); every row has a number (n = 1)
    allNumbers: ['r0a', 'r1', 'r5'].every((rd) => MEM_ROWS.filter((m) => !m.startsWith('renderer ') || rd === 'r1').every((m) => /^[0-9]+$/.test(hv(rd, m)))),
    r1Utf16: MEM_ROWS.filter((m) => m !== 'WebViews' && !m.startsWith('renderer ')).every((m) => Number(hv('r1', m)) - Number(hv('r0a', m)) === 2000),
    r5Utf8Bom: MEM_ROWS.filter((m) => m !== 'WebViews' && !m.startsWith('renderer ')).every((m) => Number(hv('r5', m)) - Number(hv('r0a', m)) === 5000),
    rendNa: ['r0a', 'r5'].every((rd) => rowOf(H, 'mem-hand ' + rd, 'renderer TOTAL PSS').median === 'n/a' && rowOf(H, 'mem-hand ' + rd, 'renderer Unknown Pss').note === 'no renderer file for this read'),
    header: H.md.startsWith('# Hand memory test summary\n') && H.md.includes('- Reads found: 3 of 9') && resultLine(H.md) === 'RESULT: OK',
  };
  ok('k-hand', F(t).length === 0, JSON.stringify(F(t)) + '\n' + H.csv.slice(0, 300));
  const U = runParser(PARSER, 'hand', { key: 'hand-compare', args: (d) => ['-Hand', '-Compare', d] });
  ok('k-hand (-Hand with -Compare = usage error)', U.code === 3 && U.md === '' && U.csv === '' && U.out.includes('RESULT: USAGE ERROR (exit 3)'), U.code + ' ' + U.out);
}
/* ── k-old ── */
if (SKIP_OLD) console.log('  skip k-old (--skip-old)');
else {
  const found = [];
  const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (n === 'run.json') found.push(d); } };
  for (const n of readdirSync(join(tree, 'scripts'))) { const fx = join(tree, 'scripts', n, 'fixtures'); if (n.startsWith('pins-') && existsSync(fx)) walk(fx); }
  const old = found.filter((d) => !d.startsWith(FIX) && !readFileSync(join(d, 'run.json'), 'utf8').includes('"memTour"'));
  const bad = [];
  for (const f of old) {
    const B = runParser(BASE, f), N = runParser(PARSER, f);
    if (!(B.csv.length > 0 && N.csv === B.csv && normMd(N.md) === normMd(B.md) && N.code === B.code)) bad.push(f.slice(tree.length + 1));
  }
  ok('k-old (' + old.length + ' old run folders byte-identical to the base ' + BASE_REF + ')', bad.length === 0 && old.length >= 26, JSON.stringify(bad) + ' n=' + old.length);
  const mix = (d) => {
    cpSync(join(tree, 'scripts/pins-walktools2/fixtures/b/old-other-steps'), d, { recursive: true });
    const a = J(d, 'run.json'), t = J(join(FIX, 'tour-valid'), 'run.json');
    a.stepsRequested.push('mem-tour'); a.memTour = t.memTour; W(d, 'run.json', a);
  };
  const MB = runParser(BASE, 'tour-valid', { key: 'mix', mutate: mix }), MN = runParser(PARSER, 'tour-valid', { key: 'mix', mutate: mix });
  const drop = (csv) => csv.split('\n').filter((l) => !l.startsWith('mem-tour')).join('\n');
  const t = { baseUnknown: MB.csv.includes('mem-tour,unknown step,'), oldSame: drop(MN.csv) === drop(MB.csv), tourValid: tourLine(MN.md) === 'Tour: VALID' && MN.rows.filter((r) => r.step.startsWith('mem-tour')).length === V.rows.length };
  ok('k-old (old steps + a tour in one run: the old rows equal the base)', F(t).length === 0, JSON.stringify(F(t)));
}
/* ── k-flags ── */
{
  const ASK = 'warmidle=1,sparerearm=0,sparekeep=1,noemptydetail=0';
  const FL = (state) => '12-01 10:00:00.500 4242 4260 I DOTNET  : 12-01 10:00:00.5000|info|1: [FLAGS] ' + state;
  const STATE = 'warmidle=1 sparerearm=0 sparekeep=1 noemptydetail=0';
  const base = (d) => { editRun((j) => { j.flags = { asked: ASK, logged: STATE, ok: true }; })(d); writeFileSync(join(d, 'android-walk-flags-00.txt'), FL(STATE) + '\r\n'); };
  const s0 = (txt) => editText('android-walk-mem-tour-s0.txt', (x) => FL(txt) + '\r\n' + x);
  const A = runParser(PARSER, 'tour-valid', { key: 'flags-ok', mutate: both(base, s0(STATE)) });
  const Bn = runParser(PARSER, 'tour-valid', { key: 'flags-none', mutate: base });
  const D = runParser(PARSER, 'tour-valid', { key: 'flags-differs', mutate: both(base, s0(STATE), editText('android-walk-mem-tour-s3.txt', (x) => FL('warmidle=0 sparerearm=0 sparekeep=1 noemptydetail=0') + '\r\n' + x)) });
  const t = {
    provenValid: A.code === 0 && tourLine(A.md) === 'Tour: VALID' && isPrinted(A, 's5'),
    noneNotValid: Bn.code === 2 && tourLine(Bn.md).includes('the switch state of the tour process is not proven') && STATES.every((s) => isNotValid(Bn, s)) && rowOf(Bn, 'mem-tour s1', 'chat opens').median === 'not valid',
    differsExit4: D.code === 4 && resultLine(D.md).includes('SWITCH STATE DIFFERS') && D.rows.filter((r) => r.step.startsWith('mem-tour')).every((r) => r.median === 'no data'),
  };
  ok('k-flags', F(t).length === 0, JSON.stringify(F(t)) + ' ' + A.code + '/' + Bn.code + '/' + D.code + ' ' + tourLine(Bn.md));
}
/* ── k-rows: a label twice, a renderer not confirmed ── */
{
  const R = runParser(PARSER, 'tour-valid', { key: 'twice', mutate: editText('meminfo-tour-s1-2-app.txt', (x) => x.replace('      Unknown ', '      Unknown   111111\r\n      Unknown ')) });
  const N = runParser(PARSER, 'tour-valid', { key: 'norend', mutate: editRun((j) => { delete st(j, 's5').reads[0].rendererPid; }) });
  const RP = runParser(PARSER, 'tour-valid', { key: 'rendpid', mutate: editText('meminfo-tour-s5-2-renderer.txt', (x) => x.replace('MEMINFO in pid 5151 ', 'MEMINFO in pid 5152 ')) });
  const t = {
    twiceNoData: ['Unknown Pss', 'Unknown Private Dirty', 'Unknown SwapPss'].every((m) => { const r = rowOf(R, 'mem-tour s1', m); return r.median === 'no data' && r.note === 'read 2: the Unknown row appears 2 times in meminfo-tour-s1-2-app.txt (not readable)'; }),
    twiceOthers: MEM_ROWS.filter((m) => !m.startsWith('Unknown ')).every((m) => tri(rowOf(R, 'mem-tour s1', m)) === tri(rowOf(V, 'mem-tour s1', m))),
    twiceStillValid: R.code === 2 && tourLine(R.md) === 'Tour: VALID' && resultLine(R.md) === 'RESULT: NO DATA in 3 rows',
    rendPid: RP.code === 2 && tourLine(RP.md) === 'Tour: VALID' && resultLine(RP.md) === 'RESULT: NO DATA in 2 rows' && ['renderer TOTAL PSS', 'renderer Unknown Pss'].every((m) => rowOf(RP, 'mem-tour s5', m).median === 'no data' && rowOf(RP, 'mem-tour s5', m).note === 'read 2: the renderer meminfo file is of another pid than rendererPid')
      && MEM_ROWS.filter((m) => !m.startsWith('renderer ')).every((m) => tri(rowOf(RP, 'mem-tour s5', m)) === tri(rowOf(V, 'mem-tour s5', m)) && rowOf(RP, 'mem-tour s5', m).n === '3'),
    norend: N.code === 2 && tourLine(N.md) === 'Tour: VALID' && ['renderer TOTAL PSS', 'renderer Unknown Pss'].every((m) => rowOf(N, 'mem-tour s5', m).median === 'no data' && rowOf(N, 'mem-tour s5', m).note === 'read 1: no confirmed renderer in run.json') && tri(rowOf(N, 'mem-tour s5', 'TOTAL PSS')) === tri(rowOf(V, 'mem-tour s5', 'TOTAL PSS')),
  };
  ok('k-rows', F(t).length === 0, JSON.stringify(F(t)) + ' ' + rowOf(R, 'mem-tour s1', 'Unknown Pss').note + ' | ' + rowOf(RP, 'mem-tour s5', 'renderer TOTAL PSS').note + ' ' + resultLine(RP.md));
}
/* ── k-zero (P-1): an absent conditional row of the Android 14 table = 0, only in a whole file ── */
{
  const dropRow = (f, label) => editText(f, (x) => x.split('\r\n').filter((l) => !new RegExp('^ +' + label + ' +[0-9]').test(l)).join('\r\n'));
  const one = runParser(PARSER, 'tour-valid', { key: 'zero-one', mutate: dropRow('meminfo-tour-s3-2-app.txt', 'Stack') });
  const cut = runParser(PARSER, 'tour-valid', { key: 'zero-cut', mutate: both(dropRow('meminfo-tour-s3-2-app.txt', 'Stack'), dropRow('meminfo-tour-s3-2-app.txt', 'TOTAL')) });
  const nat = runParser(PARSER, 'tour-valid', { key: 'zero-native', mutate: dropRow('meminfo-tour-s3-2-app.txt', 'Native Heap') });
  const twice = runParser(PARSER, 'tour-valid', { key: 'zero-twice', mutate: editText('meminfo-tour-s3-2-app.txt', (x) => x.replace('        Stack ', '        Stack     1     1     1     1     1\r\n        Stack ')) });
  const H = runParser(PARSER, 'hand', { key: 'zero-hand', mutate: dropRow('meminfo-hand-r0a-app.txt', 'Gfx dev'), args: () => ['-Hand'] });
  const H0 = runParser(PARSER, 'hand', { args: () => ['-Hand'] });
  // #46 r2 P2-2: a SECOND table TOTAL line (and no Stack row) is not a whole table either: Stack = "no data" (the rule is `$totals -ne 1`).
  const two = runParser(PARSER, 'tour-valid', { key: 'zero-twototal', mutate: both(dropRow('meminfo-tour-s3-2-app.txt', 'Stack'), editText('meminfo-tour-s3-2-app.txt', (x) => x.replace(/^( +TOTAL +[0-9][^\r\n]*)\r\n/m, '$1\r\n$1\r\n'))) });
  // #46 r2 P2-3: the zero-read marker is the fixed note itself, not "any note": a copy of the parser whose App Summary values carry a note
  // (a break that gives another value a note) must not label those rows "row absent = 0".
  const NOTED = join(work, 'parser-noted-value.ps1');
  {
    const pt = readFileSync(PARSER, 'utf8');
    const VAL = "    if ($v -gt 1000000000) { return (New-Res 'missing' $null ($Key + ': in ' + $F.Name + ' is not a readable number')) }\n    return (New-Res 'value' ([double]$v) '')\n";   // Get-MemKey's value
    writeFileSync(NOTED, pt.split(VAL).length === 2 ? pt.replace(VAL, VAL.replace("([double]$v) '')", "([double]$v) 'a noted value')")) : '#NO-SUCH-LINE\n' + pt);
  }
  const noted = runParser(NOTED, 'tour-valid', { key: 'zero-noted' });
  const KEY_ROWS = ['Code Pss', 'TOTAL PSS', 'TOTAL SWAP PSS', 'TOTAL RSS', 'WebViews'];   // the App Summary / Objects values (Get-MemKey)
  const same = (R, s, except) => MEM_ROWS.filter((m) => !except.includes(m)).every((m) => tri(rowOf(R, stepOf(s), m)) === tri(rowOf(V, stepOf(s), m)));
  const t = {
    s4tZero: ZERO_ROWS.every((m) => { const r = rowOf(V, 'mem-tour s4t', m); return tri(r) === '0/0/0' && r.n === '3' && r.note === ZERO_NOTE; }),
    otherNotes: STATES.every((s) => MEM_ROWS.every((m) => rowOf(V, stepOf(s), m).note === ((s === 's4t' && ZERO_ROWS.includes(m)) ? ZERO_NOTE : ''))),
    s4tValid: V.code === 0 && tourLine(V.md) === 'Tour: VALID',
    oneRead: one.code === 0 && tourLine(one.md) === 'Tour: VALID' && tri(rowOf(one, 'mem-tour s3', 'Stack Pss')) === '5800/0/5810' && rowOf(one, 'mem-tour s3', 'Stack Pss').n === '3' && rowOf(one, 'mem-tour s3', 'Stack Pss').note === ZERO_NOTE + ' (read 2)' && same(one, 's3', ['Stack Pss']),
    cutOff: cut.code === 2 && tourLine(cut.md) === 'Tour: VALID' && resultLine(cut.md) === 'RESULT: NO DATA in 1 rows' && rowOf(cut, 'mem-tour s3', 'Stack Pss').median === 'no data' && rowOf(cut, 'mem-tour s3', 'Stack Pss').note === 'read 2: no Stack row in meminfo-tour-s3-2-app.txt (no single TOTAL row: the table may be cut off)' && same(cut, 's3', ['Stack Pss']),
    alwaysRow: nat.code === 2 && ['Native Heap Pss', 'Native Heap SwapPss', 'Native Heap Alloc'].every((m) => rowOf(nat, 'mem-tour s3', m).median === 'no data' && rowOf(nat, 'mem-tour s3', m).note === 'read 2: no Native Heap row in meminfo-tour-s3-2-app.txt') && same(nat, 's3', ['Native Heap Pss', 'Native Heap SwapPss', 'Native Heap Alloc']),
    twice: twice.code === 2 && rowOf(twice, 'mem-tour s3', 'Stack Pss').median === 'no data' && rowOf(twice, 'mem-tour s3', 'Stack Pss').note === 'read 2: the Stack row appears 2 times in meminfo-tour-s3-2-app.txt (not readable)',
    twoTotals: two.code === 2 && tourLine(two.md) === 'Tour: VALID' && resultLine(two.md) === 'RESULT: NO DATA in 1 rows' && rowOf(two, 'mem-tour s3', 'Stack Pss').median === 'no data' && rowOf(two, 'mem-tour s3', 'Stack Pss').note === 'read 2: no Stack row in meminfo-tour-s3-2-app.txt (no single TOTAL row: the table may be cut off)' && same(two, 's3', ['Stack Pss']),
    zeroNoteOnly: !readFileSync(NOTED, 'utf8').startsWith('#NO-SUCH-LINE') && noted.code === 0 && tourLine(noted.md) === 'Tour: VALID' && STATES.every((s) => KEY_ROWS.every((m) => rowOf(noted, stepOf(s), m).note === '' && tri(rowOf(noted, stepOf(s), m)) === tri(rowOf(V, stepOf(s), m))))
      && noted.rows.filter((r) => r.note.startsWith(ZERO_NOTE)).length === V.rows.filter((r) => r.note.startsWith(ZERO_NOTE)).length,
    hand: H.code === 0 && rowOf(H, 'mem-hand r0a', 'Gfx dev Pss').median === '0' && rowOf(H, 'mem-hand r0a', 'Gfx dev Pss').n === '1' && rowOf(H, 'mem-hand r0a', 'Gfx dev Pss').note === ZERO_NOTE && /^[1-9][0-9]*$/.test(rowOf(H0, 'mem-hand r0a', 'Gfx dev Pss').median) && rowOf(H0, 'mem-hand r0a', 'Gfx dev Pss').note === '',
  };
  ok('k-zero', F(t).length === 0, JSON.stringify(F(t)) + ' s4t=' + tri(rowOf(V, 'mem-tour s4t', 'Stack Pss')) + ' ' + rowOf(V, 'mem-tour s4t', 'Stack Pss').note + ' | one=' + tri(rowOf(one, 'mem-tour s3', 'Stack Pss')) + ' ' + rowOf(one, 'mem-tour s3', 'Stack Pss').note + ' | cut=' + rowOf(cut, 'mem-tour s3', 'Stack Pss').note + ' | two=' + rowOf(two, 'mem-tour s3', 'Stack Pss').note + ' | noted TOTAL PSS s0=' + rowOf(noted, 'mem-tour s0', 'TOTAL PSS').note + ' (exit ' + noted.code + ')');
}
/* ── k-pagewin (P-4): page requests count only the loadmore lines AFTER the open pull ── */
{
  const LM = '12-01 10:02:02.500 4242 4260 I DOTNET  : 12-01 10:02:02.5000|info|1: [WEBVIEW] WARNING [P1] shell send loadmore dt=9 (file:///android_asset/html/chat.html:123)';
  const addOpen = (k) => editText('android-walk-mem-tour-s2-open.txt', (x) => Array(k).fill(LM).join('\r\n') + '\r\n' + x);
  const addS2 = editText('android-walk-mem-tour-s2.txt', (x) => x.replace(/(\r\n)(?=[^\r\n]*\[P1\] chat read )/, '$1' + LM + '$1'));
  const dropLater = editText('android-walk-mem-tour-s2.txt', (x) => x.split('\r\n').filter((l) => !l.includes('shell send loadmore dt=14')).join('\r\n'));
  const W1 = runParser(PARSER, 'tour-valid', { key: 'win-open', mutate: both(addOpen(1), addS2) });
  const W0 = runParser(PARSER, 'tour-valid', { key: 'win-only', mutate: both(addOpen(1), addS2, dropLater, editRun((j) => { j.memTour.s2.pageRequests = 0; j.memTour.s2.gate = 'nopage'; })) });
  const WN = runParser(PARSER, 'tour-valid', { key: 'win-neg', mutate: addOpen(2) });
  const pr = (R) => rowOf(R, 'mem-tour s2', 'page requests');
  const t = {
    validNote: pr(V).note === 'the [P1] shell send loadmore lines of the s2 pull after the open (s2 pull minus open pull)' && pr(V).files === 'android-walk-mem-tour-s2.txt android-walk-mem-tour-s2-open.txt',
    duringOpen: W1.code === 0 && tourLine(W1.md) === 'Tour: VALID' && tri(pr(W1)) === '1/1/1' && W1.rows.length === V.rows.length,
    onlyDuringOpen: W0.code === 2 && tourLine(W0.md) === 'Tour: NOT VALID \u2014 s2 gate: no page request; s2 gate: the walk says nopage' && tri(pr(W0)) === '0/0/0' && isNotValid(W0, 's2') && isPrinted(W0, 's1'),
    moreInOpen: WN.code === 2 && tourLine(WN.md) === 'Tour: NOT VALID \u2014 s2 gate: page requests not readable (the open pull holds more [P1] shell send loadmore lines than the s2 pull)' && pr(WN).median === 'no data' && isNotValid(WN, 's2'),
  };
  ok('k-pagewin', F(t).length === 0, JSON.stringify(F(t)) + ' | ' + tourLine(W1.md) + ' ' + tri(pr(W1)) + ' | ' + tourLine(W0.md) + ' | ' + tourLine(WN.md) + ' | ' + pr(V).note);
}
/* ── k-names ── */
{
  const A = runParser(PARSER, 'tour-valid', { key: 'names-app', mutate: (d) => {
    writeFileSync(join(d, 'evil-quokkamarker.txt'), readFileSync(join(d, 'meminfo-tour-s3-1-app.txt')));
    editRun((j) => { st(j, 's3').reads[0].appFile = 'evil-quokkamarker.txt'; })(d);
  } });
  const L = runParser(PARSER, 'tour-valid', { key: 'names-log', mutate: editRun((j) => { st(j, 's5').log = '../android-walk-mem-tour-s5.txt'; }) });
  const O = runParser(PARSER, 'tour-valid', { key: 'names-open', mutate: editRun((j) => { j.memTour.s2.openLog = 'android-walk-mem-tour-s2-open.txt '; }) });
  const t = {
    appRefused: rowOf(A, 'mem-tour s3', 'TOTAL PSS').median === 'no data' && rowOf(A, 'mem-tour s3', 'TOTAL PSS').note === 's3 read 1: meminfo file name not accepted' && tourLine(A.md) === 'Tour: NOT VALID \u2014 s3 read 1: meminfo file name not accepted' && isPrinted(A, 's4'),
    logRefused: L.code === 0 && tourLine(L.md) === 'Tour: VALID' && rowOf(L, 'mem-tour s5', 'dev up').median === 'n/a' && rowOf(L, 'mem-tour s5', 'dev up').note === 's5: log file name not accepted',
    openRefused: O.code === 2 && tourLine(O.md) === 'Tour: NOT VALID \u2014 s2: the open pull: log file name not accepted' && isNotValid(O, 's2') && rowOf(O, 'mem-tour s2', 'read rows').median === 'no data',
    notListed: [A, L, O].every((R) => !R.md.includes('evil') && !R.csv.includes('evil') && !R.md.includes('../')),
  };
  ok('k-names', F(t).length === 0, JSON.stringify(F(t)) + ' ' + tourLine(A.md) + ' | ' + tourLine(L.md) + ' | ' + tourLine(O.md));
}
/* ── k-status ── */
{
  const S = runParser(PARSER, 'tour-valid', { key: 'stopped', mutate: editRun((j) => { j.memTour.status = 'stopped'; }) });
  const Gw = runParser(PARSER, 'tour-valid', { key: 'gateword', mutate: editRun((j) => { j.memTour.s2.gate = 'viewer'; }) });
  const Gc = runParser(PARSER, 'tour-valid', { key: 'gatechat', mutate: editRun((j) => { j.memTour.s2.gate = 'chat'; }) });
  const Nt = runParser(PARSER, 'tour-valid', { key: 'notour', mutate: editRun((j) => { delete j.memTour; }) });
  const Sx = runParser(PARSER, 'tour-valid', { key: 'statex', mutate: editRun((j) => { j.memTour.status = 'quokkamarker'; st(j, 's4').status = 'error'; }) });
  const t = {
    stopped: S.code === 2 && tourLine(S.md) === 'Tour: NOT VALID — memTour status stopped' && STATES.every((s) => isPrinted(S, s)),
    gateWord: Gw.code === 2 && tourLine(Gw.md) === 'Tour: NOT VALID — s2 gate: the walk says viewer' && isNotValid(Gw, 's2') && isPrinted(Gw, 's1')
      && tourLine(Gc.md) === 'Tour: NOT VALID \u2014 s2 gate: the walk says chat' && isNotValid(Gc, 's2'),
    noTour: Nt.code === 2 && Nt.rows.length === 1 && tri(Nt.rows[0]) === 'no data/no data/no data' && Nt.rows[0].step === 'mem-tour' && Nt.rows[0].metric === 'tour' && Nt.rows[0].note === 'no memTour in run.json' && tourLine(Nt.md) === 'Tour: NOT VALID \u2014 the tour did not run (no memTour in run.json)',
    fixedWords: tourLine(Sx.md) === 'Tour: NOT VALID — memTour status not readable; s4: status error' && rowOf(Sx, 'mem-tour s4', 'TOTAL PSS').note === 's4: status error' && isPrinted(Sx, 's5'),
  };
  ok('k-status', F(t).length === 0, JSON.stringify(F(t)) + ' ' + tourLine(S.md) + ' | ' + tourLine(Gw.md) + ' | ' + tourLine(Sx.md));
}
/* ── k-noraw (last: every output of the parser under test) ── */
{
  const hits = outputs.filter((o) => o.includes('quokkamarker'));
  ok('k-noraw (' + outputs.length / 3 + ' runs: the marker word of the fixtures is in no summary.csv, summary.md or console line)', hits.length === 0 && outputs.length > 60, hits.map((h) => h.slice(h.indexOf('quokkamarker') - 80, h.indexOf('quokkamarker') + 20)).join(' || '));
}
const failed = results.filter((r) => !r[1]);
console.log('\nRESULT pass=' + (results.length - failed.length) + ' fail=' + failed.length);
process.exit(failed.length ? 1 : 0);
