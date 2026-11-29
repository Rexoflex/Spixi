/* census — a read-only report of the probe counts of the endgame plan § 1b, per file.
 * Run by hand; it changes nothing, writes nothing, and has no pin (not part of the smoke).
 *
 *   node scripts/pins-freezeprep/census.mjs [--rev <rev>] [--repo <dir>] [--top <n>] [--json]
 *     --rev   the revision whose git tree is read (default HEAD); no work-tree file is read
 *     --repo  the repository (default: the current directory)
 *     --top   rows of the long tables (the R5 table, the P1Perf table), default 15; --json always holds every row
 *     --json  after the markdown tables, print one JSON block (``` fenced) with every number
 *
 * WHAT IT COUNTS (each table names its plan number in a "plan" column where the plan gives one)
 *   1  [CDPERF] code lines that write the tag (the tag in the line's code text, comments blanked, strings kept),
 *      unfenced (store build) vs fenced; the `cdperf(` helper CALLS and the helper DEFINITIONS. A definition is a
 *      code line where `cdperf(` follows a return type (`void cdperf(`, `static string cdperf(`); every other
 *      `cdperf(` is a call (a line with two calls counts once).
 *   2  [P1] literal code lines (the `[P1]` text in the code text), unfenced vs fenced.
 *   3  `P1Perf.` call lines: code lines where P1Perf is a member access (`P1Perf.x`, `SPIXI.P1Perf.x`; string
 *      literals blanked first, so a "P1Perf." inside a string is not a call), store build, per file; next to it
 *      the code lines that NAME P1Perf at all (also its `class P1Perf` line); and the raw
 *      `git grep -c P1Perf -- 'Spixi/*.cs'` (comments, strings, fenced lines, vendored folder included).
 *   4  every R5 probe line: a code line, store-compiled, with probeHits(codeText[i]).length > 0.
 *   5  the whole-file probes PushFetchProbe.cs, SLockDiag.cs, P1Perf.cs (found by file name): lines, code lines,
 *      fenced code lines, store code lines; and the caller lines in OTHER app C# files: code lines that name the class (member
 *      access, `new`, using, a type: any `\bName\b` outside strings and comments), store or all, plus the raw grep.
 *   6  page script: lines holding `[CDPERF]` / `[P1]` (comments included, as `git grep -c` counts) in the
 *      hand-written src (isSrcHandWritten of size-lib), and `git grep -c` over `src` for comparison (it also
 *      reads the generated bundles and every file type).
 *
 * METHOD
 *   App C# = the files isAppCs of scripts/size-lib.mjs accepts (Spixi/**.cs without RocksDbSharp), read from the
 *   git tree at --rev with gitFiles; classifyCs gives kinds[] (code | comment | blank), store[] (false inside
 *   #if DEBUG / SPIXI_DEV_COEXIST / SPIXI_CSH, the store-false symbols) and codeText[]. Only CODE lines count.
 *   "Fenced" = store[i] false. A column "plan" holds the number of the endgame plan at b3e20d04 (a dash: none given).
 *
 * LIMITS
 *   A tree-sitter classifier, not the compiler: a line it reads as code may be a comment to the compiler and the
 *   other way round (size-lib lists the known shapes: `suspect`; this report prints their count per file, it does
 *   not correct for them). The probe patterns are those of scripts/size-check.mjs R5, not a list of the plan's.
 *   R5 itself also reads the vendored RocksDbSharp folder; this report does not (isAppCs), and prints that folder's
 *   count in a note line. The classifier code is the one in the work tree, not the one of --rev: the same method on
 *   every revision. The `git grep` counts need git; the tree is read-only throughout. */
import { spawnSync } from 'node:child_process';
import * as lib from '../size-lib.mjs';
import { probeHits, splitCsStrings } from '../size-check.mjs';

// ───────────────────────────── the plan's numbers (b3e20d04) ─────────────────────────────

const PLAN = {
  cdperfUnfenced: { total: 15, 'Spixi/Utils/SpixiContentPage.cs': 7, 'Spixi/Pages/Chat/SingleChatPage.xaml.cs': 3,
    'Spixi/Pages/Home/HomePage.xaml.cs': 3, 'Spixi/Pages/MiniApps/AppNewPage.xaml.cs': 2 },
  cdperfFenced: { total: 0 },
  cdperfCalls: { total: 12 },
  cdperfCallsAndDefs: { total: 14 },
  p1LiteralUnfenced: { total: 0 },
  p1LiteralFenced: { total: 3, 'Spixi/Utils/P1Perf.cs': 3 },
  p1PerfCalls: { total: 194, files: 16, 'Spixi/Utils/SpixiContentPage.cs': 65, 'Spixi/Pages/Chat/SingleChatPage.xaml.cs': 37,
    'Spixi/Pages/Home/HomePage.xaml.cs': 34, 'Spixi/App.xaml.cs': 13, 'Spixi/Platforms/Android/MainActivity.cs': 11 },
  p1PerfRaw: { total: 211, files: 21 },
  r5: { total: 380, files: 40, 'Spixi/Utils/SpixiContentPage.cs': 92, 'Spixi/Pages/Chat/SingleChatPage.xaml.cs': 49,
    'Spixi/Pages/Home/HomePage.xaml.cs': 48, 'Spixi/App.xaml.cs': 36, 'Spixi/Pages/Launch/LockPage.xaml.cs': 16 },
  whole: { PushFetchProbe: { code: 215 }, SLockDiag: { code: 80 }, P1Perf: { fenced: 316, code: 413 } },
  callers: { PushFetchProbe: { lines: 11, files: 4 }, SLockDiag: { lines: 45, files: 4 }, P1Perf: { lines: 211, files: 21 } },
  pageCdperf: { 'src/shells/chat.html': 24, 'src/shells/settings.html': 5, 'src/shells/home.html': 1,
    'src/components/settings-app.js': 1 },
  pageP1: { files: 10, 'src/components/overlay.js': 5, 'src/shells/chat.html': 5, 'src/components/shared-items.js': 4,
    'src/components/media-bubble.js': 3, 'src/components/p1.js': 3, 'src/components/subscreen-slide.js': 3,
    'src/bridge/native.js': 2, 'src/components/bottomnav.js': 2, 'src/components/chat-info.js': 2,
    'src/components/v1-flags.js': 1 },
};

const WHOLE_FILES = ['PushFetchProbe', 'SLockDiag', 'P1Perf'];

// ───────────────────────────────────── helpers ─────────────────────────────────────

function parseArgs(argv) {
  const o = { rev: 'HEAD', repo: '.', top: 15, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') o.json = true;
    else if (a === '--rev' || a === '--repo' || a === '--top') {
      const v = argv[++i];
      if (v === undefined) throw new Error(`${a} needs a value`);
      if (a === '--top') {
        o.top = Number(v);
        if (!Number.isInteger(o.top) || o.top < 1) throw new Error('--top needs a positive integer');
      } else o[a.slice(2)] = v;
    } else throw new Error(`unknown argument: ${a}`);
  }
  return o;
}

function gitGrepCount(repo, commit, pattern, pathspec) {
  const r = spawnSync('git', ['-C', repo, 'grep', '-c', '-e', pattern, commit, '--', pathspec], {
    encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, LC_ALL: 'C' },
  });
  if (r.error) throw r.error;
  if (r.status !== 0 && r.status !== 1) throw new Error(`git grep: exit ${r.status}: ${String(r.stderr).split('\n')[0]}`);
  const out = new Map();
  for (const ln of r.stdout.split('\n')) {
    if (!ln) continue;
    const m = /^[0-9a-f]{40}:(.*):(\d+)$/.exec(ln);
    if (m) out.set(m[1], Number(m[2]));
  }
  return out;
}

const sum = (m) => [...m.values()].reduce((a, b) => a + b, 0);
const bump = (m, k, n = 1) => m.set(k, (m.get(k) || 0) + n);
const short = (p) => p.replace(/^Spixi\//, '');
const byDesc = (a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1);

function table(head, rows) {
  const out = [`| ${head.join(' | ')} |`, `|${head.map((_, i) => (i === 0 ? '---' : '---:')).join('|')}|`];
  for (const r of rows) out.push(`| ${r.map((c) => (c === undefined || c === null ? '' : String(c))).join(' | ')} |`);
  return out.join('\n');
}

const planOf = (obj, key) => (obj && obj[key] !== undefined ? obj[key] : '-');

// ───────────────────────────────────── the census ─────────────────────────────────────

export function census({ repo = '.', rev = 'HEAD' } = {}) {
  const commit = lib.gitResolve(repo, rev);
  const files = lib.gitFiles(repo, commit, lib.isAppCs);
  const cs = [];
  const unreadable = [];
  for (const f of files) {
    if (f.unreadable) { unreadable.push({ path: f.path, why: f.unreadable }); continue; }
    if (!lib.isAppCs(f.path)) continue;
    cs.push({ path: f.path, text: f.text, r: lib.classifyCs(f.text) });
  }

  const cdUn = new Map(); const cdFe = new Map(); const cdCalls = new Map(); const cdDefs = new Map();
  const p1Un = new Map(); const p1Fe = new Map();
  const p1Calls = new Map(); const p1CallsFenced = new Map(); const p1Name = new Map();
  const r5 = new Map(); const r5Fenced = new Map();
  const suspectFiles = []; const parseErrFiles = [];
  const names = Object.fromEntries(WHOLE_FILES.map((n) => [n, { defPaths: [], callers: new Map(), callersAll: new Map() }]));
  const nameRe = Object.fromEntries(WHOLE_FILES.map((n) => [n, new RegExp(`\\b${n}\\b`)]));
  const fileLines = new Map();

  for (const { path, r } of cs) {
    fileLines.set(path, r.kinds.length);
    if (r.suspect.length) suspectFiles.push({ path, n: r.suspect.length });
    if (r.parseErrors) parseErrFiles.push({ path, n: r.parseErrors });
    const base = path.slice(path.lastIndexOf('/') + 1).replace(/\.cs$/, '');
    if (names[base]) names[base].defPaths.push(path);
    for (let i = 0; i < r.kinds.length; i++) {
      if (r.kinds[i] !== 'code') continue;
      const store = r.store[i];
      const ct = r.codeText[i];
      const noStr = splitCsStrings(ct).code;
      if (ct.includes('[CDPERF]')) bump(store ? cdUn : cdFe, path);
      if (/\bcdperf\s*\(/.test(noStr)) {
        if (/\b(?:void|bool|int|long|string|Task)\s+cdperf\s*\(/.test(noStr)) bump(cdDefs, path);
        else bump(cdCalls, path);
      }
      if (ct.includes('[P1]')) bump(store ? p1Un : p1Fe, path);
      if (/\bP1Perf\s*\.\s*[A-Za-z_]/.test(noStr)) bump(store ? p1Calls : p1CallsFenced, path);
      if (store && /\bP1Perf\b/.test(noStr)) bump(p1Name, path);
      if (store) {
        if (probeHits(ct).length > 0) bump(r5, path);
      } else if (probeHits(ct).length > 0) bump(r5Fenced, path);
      for (const n of WHOLE_FILES) {
        if (nameRe[n].test(noStr)) {
          bump(names[n].callersAll, path);
          if (store) bump(names[n].callers, path);
        }
      }
    }
  }

  // whole-file probes
  const whole = {};
  for (const n of WHOLE_FILES) {
    const defs = names[n].defPaths;
    const entry = { found: defs, files: [] };
    for (const p of defs) {
      const c = cs.find((x) => x.path === p).r;
      let code = 0; let storeCode = 0;
      for (let i = 0; i < c.kinds.length; i++) if (c.kinds[i] === 'code') { code++; if (c.store[i]) storeCode++; }
      entry.files.push({ path: p, lines: c.kinds.length, code, storeCode });
    }
    // callers in OTHER files, from the same per-line scan (own file left out)
    const own = new Set(defs);
    const other = (m) => new Map([...m].filter(([p]) => !own.has(p)));
    entry.callersStore = other(names[n].callers);
    entry.callersAll = other(names[n].callersAll);
    whole[n] = entry;
  }

  // raw git grep, app C# and src
  const rawP1Perf = gitGrepCount(repo, commit, 'P1Perf', 'Spixi/*.cs');
  const rawCallers = Object.fromEntries(WHOLE_FILES.map((n) => [n, gitGrepCount(repo, commit, n, 'Spixi/*.cs')]));

  // page script
  const srcAll = lib.gitFiles(repo, commit, (p) => lib.isSrcWeb(p));
  const generated = lib.gitGenerated(repo, commit, srcAll.map((f) => f.path));
  const pageCd = new Map(); const pageP1 = new Map();
  const srcUnreadable = [];
  for (const f of srcAll) {
    if (!lib.isSrcHandWritten(f.path, generated)) continue;
    if (f.unreadable) { srcUnreadable.push({ path: f.path, why: f.unreadable }); continue; }
    let cd = 0; let p1 = 0;
    for (const ln of f.text.split('\n')) {
      if (ln.includes('[CDPERF]')) cd++;
      if (ln.includes('[P1]')) p1++;
    }
    if (cd) pageCd.set(f.path, cd);
    if (p1) pageP1.set(f.path, p1);
  }
  const grepCd = gitGrepCount(repo, commit, '\\[CDPERF\\]', 'src');
  const grepP1 = gitGrepCount(repo, commit, '\\[P1\\]', 'src');

  // R5 also reads the vendored folder: one note number
  let rocksR5 = 0;
  for (const f of lib.gitFiles(repo, commit, (p) => /^Spixi\/Platforms\/MacCatalyst\/RocksDbSharp\/.*\.cs$/i.test(p))) {
    if (f.unreadable) continue;
    const r = lib.classifyCs(f.text);
    for (let i = 0; i < r.kinds.length; i++) if (r.kinds[i] === 'code' && r.store[i] && probeHits(r.codeText[i]).length) rocksR5++;
  }

  return {
    rev, commit, appCsFiles: cs.length, unreadable, srcUnreadable, suspectFiles, parseErrFiles,
    cdperf: { unfenced: cdUn, fenced: cdFe, calls: cdCalls, defs: cdDefs },
    p1Literal: { unfenced: p1Un, fenced: p1Fe },
    p1Perf: { storeCalls: p1Calls, fencedCalls: p1CallsFenced, nameStore: p1Name, raw: rawP1Perf },
    r5: { store: r5, fenced: r5Fenced, rocksDbSharpStore: rocksR5 },
    whole, rawCallers,
    page: { cdperf: pageCd, p1: pageP1, grepCdperf: grepCd, grepP1 },
  };
}

// ───────────────────────────────────── the output ─────────────────────────────────────

function union(...maps) {
  return [...new Set(maps.flatMap((m) => [...m.keys()]))];
}

export function markdown(c, top) {
  const out = [];
  out.push(`# Probe census — rev \`${c.rev}\` (${c.commit.slice(0, 8)}), ${c.appCsFiles} app C# files`);
  out.push('');
  out.push('Plan column = the endgame plan § 1b at `b3e20d04` (`-` = the plan gives none for that row).');
  if (c.unreadable.length) out.push(`\nUnreadable app C# (skipped): ${c.unreadable.map((u) => `${u.path} (${u.why})`).join(', ')}`);
  if (c.suspectFiles.length) out.push(`\nClassifier \`suspect\` shapes in ${c.suspectFiles.length} file(s): ${c.suspectFiles.map((s) => `${short(s.path)} ${s.n}`).join(', ')}`);
  if (c.parseErrFiles.length) out.push(`\nParse errors in ${c.parseErrFiles.length} file(s): ${c.parseErrFiles.map((s) => `${short(s.path)} ${s.n}`).join(', ')}`);

  // 1
  out.push('\n## 1. [CDPERF] in app C#');
  const cdFiles = union(c.cdperf.unfenced, c.cdperf.fenced, c.cdperf.calls, c.cdperf.defs)
    .sort((a, b) => (c.cdperf.unfenced.get(b) || 0) - (c.cdperf.unfenced.get(a) || 0) || (a < b ? -1 : 1));
  const g = (m, k) => m.get(k) || 0;
  out.push(table(['file', 'writes unfenced', 'plan', 'writes fenced', 'cdperf( calls', 'cdperf defs'],
    [...cdFiles.map((p) => [short(p), g(c.cdperf.unfenced, p), planOf(PLAN.cdperfUnfenced, p), g(c.cdperf.fenced, p), g(c.cdperf.calls, p), g(c.cdperf.defs, p)]),
      ['**total**', sum(c.cdperf.unfenced), PLAN.cdperfUnfenced.total, sum(c.cdperf.fenced), sum(c.cdperf.calls), sum(c.cdperf.defs)],
      ['plan total', PLAN.cdperfUnfenced.total, '', PLAN.cdperfFenced.total, PLAN.cdperfCalls.total, `2 (calls+defs = ${PLAN.cdperfCallsAndDefs.total} lines)`]]));
  out.push(`\ncalls + definitions = ${sum(c.cdperf.calls) + sum(c.cdperf.defs)} lines (plan 14).`);

  // 2
  out.push('\n## 2. [P1] literal in app C# code lines');
  const p1Files = union(c.p1Literal.unfenced, c.p1Literal.fenced).sort();
  out.push(table(['file', 'unfenced', 'fenced', 'plan fenced'],
    [...p1Files.map((p) => [short(p), g(c.p1Literal.unfenced, p), g(c.p1Literal.fenced, p), planOf(PLAN.p1LiteralFenced, p)]),
      ['**total**', sum(c.p1Literal.unfenced), sum(c.p1Literal.fenced), PLAN.p1LiteralFenced.total],
      ['plan total (unfenced)', PLAN.p1LiteralUnfenced.total, '', '']]));

  // 3
  out.push('\n## 3. `P1Perf.` call lines (code lines, member access)');
  const callFiles = union(c.p1Perf.storeCalls, c.p1Perf.fencedCalls, c.p1Perf.nameStore, c.p1Perf.raw)
    .sort((a, b) => (c.p1Perf.storeCalls.get(b) || 0) - (c.p1Perf.storeCalls.get(a) || 0) || (c.p1Perf.raw.get(b) || 0) - (c.p1Perf.raw.get(a) || 0) || (a < b ? -1 : 1));
  const callRows = callFiles.map((p) => [short(p), g(c.p1Perf.storeCalls, p), planOf(PLAN.p1PerfCalls, p), g(c.p1Perf.nameStore, p), g(c.p1Perf.fencedCalls, p), g(c.p1Perf.raw, p)]);
  out.push(table(['file', 'store code call lines (P1Perf.x)', 'plan', 'store code lines naming P1Perf', 'fenced code call lines', 'raw git grep -c'], callRows.slice(0, top)));
  if (callRows.length > top) out.push(`\n(${callRows.length - top} more files; --json has all)`);
  out.push(`\n**total**: store code call lines ${sum(c.p1Perf.storeCalls)} in ${c.p1Perf.storeCalls.size} files; store code lines naming P1Perf ${sum(c.p1Perf.nameStore)} in ${c.p1Perf.nameStore.size} files (the plan's 194 in 16 = this one, class declaration line of P1Perf.cs included; plan ${PLAN.p1PerfCalls.total} in ${PLAN.p1PerfCalls.files}); `
    + `fenced code call lines ${sum(c.p1Perf.fencedCalls)}; raw grep ${sum(c.p1Perf.raw)} lines in ${c.p1Perf.raw.size} files; without the class's own file ${sum(c.p1Perf.raw) - g(c.p1Perf.raw, 'Spixi/Utils/P1Perf.cs')} in ${c.p1Perf.raw.size - (c.p1Perf.raw.has('Spixi/Utils/P1Perf.cs') ? 1 : 0)} files (plan ${PLAN.p1PerfRaw.total} in ${PLAN.p1PerfRaw.files}).`);

  // 4
  out.push('\n## 4. R5 probe lines (store-compiled code lines with probeHits > 0)');
  const r5Rows = [...c.r5.store].sort(byDesc).map(([p, n]) => [short(p), n, planOf(PLAN.r5, p), g(c.r5.fenced, p)]);
  out.push(table(['file', 'store probe lines', 'plan', 'fenced probe lines (not R5)'], r5Rows.slice(0, top)));
  if (r5Rows.length > top) out.push(`\n(${r5Rows.length - top} more files; --json has all)`);
  out.push(`\n**total**: ${sum(c.r5.store)} lines in ${c.r5.store.size} files (plan ${PLAN.r5.total} in ${PLAN.r5.files}); fenced probe lines ${sum(c.r5.fenced)}. `
    + `Note: R5 also reads the vendored RocksDbSharp folder, which holds ${c.r5.rocksDbSharpStore} store probe lines (not in the total).`);

  // 5
  out.push('\n## 5. Whole-file probes');
  const wRows = [];
  for (const n of WHOLE_FILES) {
    const w = c.whole[n];
    if (w.files.length === 0) wRows.push([n, 'NOT FOUND', '', '', '', '', '']);
    for (const f of w.files) wRows.push([f.path, f.lines, f.code, f.code - f.storeCode, f.storeCode, planOf(PLAN.whole[n], 'code'), planOf(PLAN.whole[n], 'fenced')]);
    if (w.files.length > 1) wRows.push([`${n}: more than one file found`, '', '', '', '', '', '']);
  }
  out.push(table(['file (real path)', 'lines', 'code lines', 'fenced code lines', 'store code lines', 'plan code', 'plan fenced'], wRows));
  out.push('\nCallers in OTHER app C# files (code lines that name the class; strings and comments blanked) vs the raw grep:');
  const cRows = [];
  for (const n of WHOLE_FILES) {
    const w = c.whole[n];
    const own = new Set(w.files.map((f) => f.path));
    const raw = new Map([...c.rawCallers[n]].filter(([p]) => !own.has(p)));
    cRows.push([`**${n}**`, `store code ${sum(w.callersStore)} / all code ${sum(w.callersAll)} in ${w.callersAll.size} files`,
      `raw grep ${sum(raw)} in ${raw.size} files`, `plan ${PLAN.callers[n].lines} in ${PLAN.callers[n].files} files`]);
    for (const p of union(w.callersAll, raw).sort((a, b) => (w.callersAll.get(b) || 0) - (w.callersAll.get(a) || 0) || (a < b ? -1 : 1))) {
      cRows.push([`&nbsp;&nbsp;${short(p)}`, `${g(w.callersStore, p)} / ${g(w.callersAll, p)}`, g(raw, p), '']);
    }
  }
  out.push(table(['class / file', 'store code / all code', 'raw grep lines', 'plan'], cRows));
  out.push('\n(Raw grep here = lines naming the class in the OTHER files, `git grep -c`, comments included; the class\'s own file is left out. The plan\'s "P1Perf 211 lines in 21 files" matches that.)');

  // 6
  out.push('\n## 6. Page script (hand-written src; lines holding the tag, comments included)');
  const pageFiles = (a, b) => union(a, b).sort((x, y) => (a.get(y) || 0) - (a.get(x) || 0) || (b.get(y) || 0) - (b.get(x) || 0) || (x < y ? -1 : 1));
  out.push('[CDPERF]:');
  out.push(table(['file', 'hand-written lines', 'plan', 'git grep -c src'],
    [...pageFiles(c.page.cdperf, c.page.grepCdperf).map((p) => [p, g(c.page.cdperf, p), planOf(PLAN.pageCdperf, p), g(c.page.grepCdperf, p)]),
      ['**total**', sum(c.page.cdperf), 31, sum(c.page.grepCdperf)]]));
  out.push('\n[P1]:');
  out.push(table(['file', 'hand-written lines', 'plan', 'git grep -c src'],
    [...pageFiles(c.page.p1, c.page.grepP1).map((p) => [p, g(c.page.p1, p), planOf(PLAN.pageP1, p), g(c.page.grepP1, p)]),
      ['**total**', sum(c.page.p1), '-', sum(c.page.grepP1)],
      ['files', c.page.p1.size, PLAN.pageP1.files, c.page.grepP1.size]]));
  out.push('\n(Plan total for [CDPERF] page script: 24 + 5 + 1 + 1 = 31.)');
  return out.join('\n');
}

const plain = (m) => Object.fromEntries([...m].sort(byDesc));

export function toJson(c) {
  return {
    rev: c.rev,
    commit: c.commit,
    appCsFiles: c.appCsFiles,
    cdperf: {
      unfenced: { total: sum(c.cdperf.unfenced), perFile: plain(c.cdperf.unfenced) },
      fenced: { total: sum(c.cdperf.fenced), perFile: plain(c.cdperf.fenced) },
      calls: { total: sum(c.cdperf.calls), perFile: plain(c.cdperf.calls) },
      defs: { total: sum(c.cdperf.defs), perFile: plain(c.cdperf.defs) },
    },
    p1Literal: {
      unfenced: { total: sum(c.p1Literal.unfenced), perFile: plain(c.p1Literal.unfenced) },
      fenced: { total: sum(c.p1Literal.fenced), perFile: plain(c.p1Literal.fenced) },
    },
    p1Perf: {
      storeCalls: { total: sum(c.p1Perf.storeCalls), files: c.p1Perf.storeCalls.size, perFile: plain(c.p1Perf.storeCalls) },
      fencedCalls: { total: sum(c.p1Perf.fencedCalls), perFile: plain(c.p1Perf.fencedCalls) },
      storeCodeLinesNamingP1Perf: { total: sum(c.p1Perf.nameStore), files: c.p1Perf.nameStore.size, perFile: plain(c.p1Perf.nameStore) },
      rawGrep: { total: sum(c.p1Perf.raw), files: c.p1Perf.raw.size, perFile: plain(c.p1Perf.raw) },
    },
    r5: {
      storeProbeLines: { total: sum(c.r5.store), files: c.r5.store.size, perFile: plain(c.r5.store) },
      fencedProbeLines: { total: sum(c.r5.fenced) },
      rocksDbSharpStoreProbeLines: c.r5.rocksDbSharpStore,
    },
    wholeFile: Object.fromEntries(WHOLE_FILES.map((n) => [n, {
      files: c.whole[n].files,
      callersStoreCode: { total: sum(c.whole[n].callersStore), files: c.whole[n].callersStore.size, perFile: plain(c.whole[n].callersStore) },
      callersAllCode: { total: sum(c.whole[n].callersAll), files: c.whole[n].callersAll.size, perFile: plain(c.whole[n].callersAll) },
      rawGrepAllFiles: { total: sum(c.rawCallers[n]), files: c.rawCallers[n].size, perFile: plain(c.rawCallers[n]) },
    }])),
    pageScript: {
      cdperfHandWritten: { total: sum(c.page.cdperf), perFile: plain(c.page.cdperf) },
      cdperfGrepSrc: { total: sum(c.page.grepCdperf), perFile: plain(c.page.grepCdperf) },
      p1HandWritten: { total: sum(c.page.p1), files: c.page.p1.size, perFile: plain(c.page.p1) },
      p1GrepSrc: { total: sum(c.page.grepP1), files: c.page.grepP1.size, perFile: plain(c.page.grepP1) },
    },
    notes: { unreadable: c.unreadable, srcUnreadable: c.srcUnreadable, suspectFiles: c.suspectFiles, parseErrorFiles: c.parseErrFiles },
    plan: PLAN,
  };
}

function main(argv) {
  let o;
  try {
    o = parseArgs(argv);
  } catch (e) {
    process.stderr.write(`census: ${e.message}\nusage: node scripts/pins-freezeprep/census.mjs [--rev <rev>] [--repo <dir>] [--top <n>] [--json]\n`);
    return 2;
  }
  try {
    const c = census({ repo: o.repo, rev: o.rev });
    process.stdout.write(markdown(c, o.top) + '\n');
    if (o.json) process.stdout.write('\n## JSON\n\n```json\n' + JSON.stringify(toJson(c), null, 2) + '\n```\n');
    return 0;
  } catch (e) {
    process.stderr.write(`census: ERROR ${e && e.message ? e.message : String(e)}\n`);
    return 2;
  }
}

import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
try {
  if (realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])) process.exitCode = main(process.argv.slice(2));
} catch { /* imported */ }
