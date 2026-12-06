/* ==== s1devfiles · A — the store stubs of the two dev probes, and the deletions of the batch (docs/contract-s1devfiles.md I1 / I2).
 * Spixi/Utils/PushFetchProbe.cs and Spixi/Meta/SLockDiag.cs are dev-only probes. A store build compiles only their MEMBER HEADS
 * (the callers outside the files keep compiling) with the store answers, no body; every body, field and helper lies inside
 * `#if SPIXI_DEV_COEXIST`. The same shape as Spixi/Utils/P1Perf.cs. This pin holds that shape and the old bodies.
 *   a1 store text  — for each file, size-lib classifyCs reads it with parseErrors 0 and an empty `suspect`; the STORE TEXT (the
 *                    code part of every line of kind 'code' whose store flag is true, comments removed, directive lines dropped,
 *                    white space collapsed) EQUALS an exact string written below: the usings, the namespace, the class head and
 *                    the member heads with empty bodies; PushFetchProbe also `internal const int ClsOff = 0;` (callers read it),
 *                    `return ClsOff;` (note) and `get { return false; }` (touched), the two I2 answers.
 *   a2 no probe    — neither store text holds a string literal (the one default value `detail = ""` of SLockDiag.mark's head is
 *                    taken out first: the head stays as the callers know it), nor Logging, P1Perf, lock, Stopwatch, SHA256,
 *                    HashSet, Queue, Console.
 *   a3 dev bodies  — the DEV TEXT (every directive line removed, the lines of every `#else` branch removed, i.e. the file as a
 *                    SPIXI_DEV_COEXIST build compiles it; comments stripped by stripCode; the line `internal const int ClsOff = 0;`
 *                    removed, as it moved out of the fence; white space collapsed) has the SHA-256 of the same normalization of
 *                    the file before the batch (BASE_PF / BASE_SL below). So the dev bodies are the old bodies, member for member.
 *                    The directive evaluator is size-lib's evalCondition with SPIXI_DEV_COEXIST = true (every other symbol
 *                    unknown); an `#if` that does not come out 1 / 0, an `#elif`, or any directive other than #if / #else / #endif
 *                    turns a3 red (unreadable).
 *   a4 callers     — every `PushFetchProbe.<name>` / `SLockDiag.<name>` (also with the SPIXI. / SPIXI.Meta. prefix) in the
 *                    comment-stripped Spixi/**\/*.cs outside the two files names a member whose head is in that file's store
 *                    text; the names and files found are printed.
 *   a5 counts      — store-compiled code lines (kind 'code' and store flag true, directive lines included: the size rule's own
 *                    count) of each file are at most 50 (47 and 39 at the first version).
 *   a6 deletions   — the S20 format-rules file and its csh test file do not exist; csh.csproj (XML comments stripped) compiles
 *                    PushFetchProbe.cs exactly once, defines SPIXI_DEV_COEXIST and names no S20Format; no file under Spixi/, src/
 *                    or scripts/ holds the whole word of the two deleted names or of the deleted wrapper (the `git grep -w` of
 *                    the contract: raw text, comments included); AppNewPage.xaml.cs still declares fetchAppCoreWithReason( once
 *                    and HomePage.xaml.cs still calls it. (The three names are built from pieces below, so that this file
 *                    does not hold them itself.)
 * SOURCE PIN (#1735) — LIMITS: source text and the size-lib classifier, not the compiler. A shadow type of the same name, a
 * `using` alias or a `using static` of the class (a bare member name), a call by reflection, a `#define` in a file this pin does not read are not seen. The store text is what size-lib's
 * #if evaluator keeps with DEBUG / SPIXI_DEV_COEXIST / SPIXI_CSH false (every other symbol unknown, an unknown branch is kept); a
 * csproj that defines SPIXI_DEV_COEXIST in a store build is held by the O-35 gate of Spixi.csproj, not here. a3 holds the bodies
 * by hash: ANY edit of a body (a fix too) turns it red and needs a re-base of the two constants after a look at the diff. a4 is by
 * name, not by type or argument (the store compile of the session, contract I3, and the walk's store-flag build are the type
 * proof). a6's word scan reads text (a name inside a string or comment counts), and reads files up to 5 MB that hold no NUL (a symlink or a larger file is not read; a read error is a hit). The
 * walk of a4 skips only the project-level Spixi/bin and Spixi/obj; a6 skips every node_modules folder and a bin / obj folder
 * only where its parent folder holds a project file (Spixi/, scripts/csh/, …: the folders MSBuild writes); a4 reads the files size-lib
 * isAppCs accepts (no vendored RocksDbSharp folder).
 * Not duplicated here: the guard `S8 P1 probe log rule` of pins-s8/cs-wiring holds PushFetchProbe's per-member fence by regex;
 * this pin holds the whole store text by equality and covers SLockDiag.
 * DELIBERATE BREAKS (#802; one token or one line in a full copy, `node scripts/run-pins.mjs --root <copy> pins-s1devfiles/a-stubs`;
 * the red keys are the ones observed at the first version):
 *   fence    PushFetchProbe.begin: its first body line `if (!P1Perf.enabled)` (and its block) moved above `#if SPIXI_DEV_COEXIST` -> a1, a2 (P1Perf), a5 (51 lines);
 *   symbol   SLockDiag.startCycle: its `#if SPIXI_DEV_COEXIST` -> `#if SPIXI_DEV_COEXISTS` -> a1, a2 (string, Logging, lock), a3 (the #if is unreadable);
 *   answer   PushFetchProbe.note: the store answer `return ClsOff;` -> `return 1;` -> a1;
 *   body     PushFetchProbe dev body: `nNew++;` -> `nNew += 2;` -> a3 (pf hash differs, sl same);
 *   head     SLockDiag.mark: `string detail = ""` -> `string detail = null` -> a1, a3 (the head is in the dev text too);
 *   caller   a line `SPIXI.PushFetchProbe.resetForTest();` in the Node() constructor of Spixi/Meta/Node.cs -> a4 (notInHeads);
 *   restore  the deleted S20 format-rules file copied back into Spixi/Utils -> a6 (filesExist.rules);
 *   word     (extra) a text file src/zz-test.txt holding `fetchApp` + `Core(` as a whole word -> a6 (wordHits). */
import { createHash } from 'node:crypto';
import { statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { stripXmlComments } from '../lib/strip-xml-comments.mjs';

const PF = 'Spixi/Utils/PushFetchProbe.cs', SL = 'Spixi/Meta/SLockDiag.cs';
/* SHA-256 of the dev text (see a3) of the two files as they were before the batch (item 2); the normalization below applied to
 * the base files by the same function. */
const BASE_PF = 'fe0c0038b401421d4fccf14d228f923daa04bed490525c8ad0d8d8083a195338';
const BASE_SL = '065e9f59cfb6842e4bac75eedec535e7c559e982a07b915c00443476e9f7d92f';
const STORE_PF = 'using System; using System.Collections.Generic; using System.Security.Cryptography; using IXICore; '
  + 'namespace SPIXI { internal static class PushFetchProbe { internal const int ClsOff = 0; '
  + 'internal static void begin() { } internal static int note(byte[]? bytes) { return ClsOff; } '
  + 'internal static void noteCode(int cls, int code) { } internal static bool touched { get { return false; } } '
  + 'internal static void line(string where, bool ran, ulong got) { } } }';
const STORE_SL = 'using IXICore.Meta; using System; using System.Diagnostics; namespace SPIXI.Meta { public static class SLockDiag { '
  + 'public static void startCycle(string reason) { } public static void mark(string phase, string detail = "") { } '
  + 'public static void authGates(string where, bool uiReady, bool pageVisible, bool authAttempted, bool authDeferred, string branch) { } '
  + 'public static void barsRepainted(string pageKind, string bottom, string top) { } public static void barsNotRepainted(string where) { } } }';
const DENY = ['"', 'Logging', 'P1Perf', 'lock', 'Stopwatch', 'SHA256', 'HashSet', 'Queue', 'Console'];
const MAX_STORE_LINES = 50;
const W_RULES = 'S20Format' + 'Rules', W_TESTS = 'S20Format' + 'Tests', W_CORE = 'fetchApp' + 'Core', W_FMT = 'S20' + 'Format';

export default async function ({ ok, root, stripCode, readFileSync, readdirSync, existsSync, join }) {
  const lib = await import(pathToFileURL(join(root, 'scripts', 'size-lib.mjs')).href);
  const sha = (t) => createHash('sha256').update(t, 'utf8').digest('hex');
  const collapse = (t) => t.replace(/\s+/g, ' ').trim();
  const rd = (p) => lib.normalizeText(readFileSync(join(root, p), 'utf8'));
  const isDirLine = (l) => /^[ \t]*#/.test(l);

  /* the store text of a file (a1) and its store-compiled code line count (a5) */
  const storeOf = (path) => {
    const t = rd(path), c = lib.classifyCs(t);
    const parts = [];
    let n = 0;
    c.kinds.forEach((k, i) => {
      if (k !== 'code' || !c.store[i]) return;
      n++;
      if (!isDirLine(c.codeText[i])) parts.push(c.codeText[i]);
    });
    return { text: collapse(parts.join(' ')), lines: n, parseErrors: c.parseErrors, suspect: c.suspect };
  };

  /* the dev text of a file (a3): SPIXI_DEV_COEXIST true, #else branches and directive lines out, comments stripped */
  const devHash = (raw) => {
    const t = lib.normalizeText(raw), c = lib.classifyCs(t);
    if (c.parseErrors !== 0 || c.suspect.length) return { error: 'classifier: parseErrors ' + c.parseErrors + ', suspect ' + JSON.stringify(c.suspect) };
    const dirs = new Set(c.directives);
    const frames = [];
    const kept = [];
    const lines = t.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (dirs.has(i + 1)) {
        const m = /^[ \t]*#[ \t]*([A-Za-z]+)(.*)$/.exec(lines[i]);
        const kw = m ? m[1] : '';
        if (kw === 'if') {
          const v = lib.evalCondition(m[2], { SPIXI_DEV_COEXIST: 1 });
          if (v !== 0 && v !== 1) return { error: 'line ' + (i + 1) + ': #if not 1 / 0: ' + lines[i].trim() };
          frames.push({ on: v === 1, taken: v === 1 });
        } else if (kw === 'else' && frames.length) {
          const f = frames[frames.length - 1];
          f.on = !f.taken; f.taken = true;
        } else if (kw === 'endif' && frames.length) {
          frames.pop();
        } else {
          return { error: 'line ' + (i + 1) + ': directive not read: ' + lines[i].trim() };
        }
        continue;
      }
      if (frames.every((f) => f.on)) kept.push(lines[i]);
    }
    if (frames.length) return { error: 'unclosed #if' };
    const text = stripCode(kept.join('\n')).split('\n').filter((l) => l.trim() !== 'internal const int ClsOff = 0;').join('\n');
    return { hash: sha(collapse(text)) };
  };

  const pf = storeOf(PF), sl = storeOf(SL);

  /* ---- a1 ---- */
  const clean = (s) => s.parseErrors === 0 && s.suspect.length === 0;
  ok(clean(pf) && clean(sl) && pf.text === STORE_PF && sl.text === STORE_SL,
    's1devfiles A (a1 store text): the store build of PushFetchProbe.cs and SLockDiag.cs compiles the usings, the namespace, the class head and the member heads with empty bodies, and the two answers ClsOff / false (nothing else) '
    + JSON.stringify({ pf: { parseErrors: pf.parseErrors, suspect: pf.suspect, ok: pf.text === STORE_PF, got: pf.text === STORE_PF ? undefined : pf.text }, sl: { parseErrors: sl.parseErrors, suspect: sl.suspect, ok: sl.text === STORE_SL, got: sl.text === STORE_SL ? undefined : sl.text } }));

  /* ---- a2 ---- */
  const denied = (s) => DENY.filter((w) => s.text.replace('detail = ""', 'detail = null').includes(w));
  ok(denied(pf).length === 0 && denied(sl).length === 0,
    's1devfiles A (a2 no probe in the store text): no string literal (but the default value of mark), no Logging / P1Perf / lock / Stopwatch / SHA256 / HashSet / Queue / Console '
    + JSON.stringify({ pf: denied(pf), sl: denied(sl) }));

  /* ---- a3 ---- */
  const dPf = devHash(rd(PF)), dSl = devHash(rd(SL));
  ok(dPf.hash === BASE_PF && dSl.hash === BASE_SL,
    's1devfiles A (a3 dev bodies): the dev text of both files (SPIXI_DEV_COEXIST true, comments out, ClsOff line out) has the SHA-256 of the files before the batch — a body is changed: look at the diff, then re-base the constant '
    + JSON.stringify({ pf: dPf.error || (dPf.hash === BASE_PF ? 'same' : dPf.hash), sl: dSl.error || (dSl.hash === BASE_SL ? 'same' : dSl.hash) }));

  /* ---- a4 ---- */
  const headNames = (text, cls) => {
    const names = new Set();
    const re = /\b(?:internal|public)\s+(?:static\s+|const\s+)*[\w.<>\[\]?]+\s+(\w+)\s*(?=[({=;])/g;
    let m;
    while ((m = re.exec(text))) if (m[1] !== cls) names.add(m[1]);
    return names;
  };
  const heads = { PushFetchProbe: headNames(pf.text, 'PushFetchProbe'), SLockDiag: headNames(sl.text, 'SLockDiag') };
  const walk = (dir, out) => {
    for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
      const low = e.name.toLowerCase();
      if (e.isDirectory()) { if (!(dir === 'Spixi' && (low === 'bin' || low === 'obj'))) walk(dir + '/' + e.name, out); }
      else if (/\.cs$/i.test(e.name) && lib.isAppCs(dir + '/' + e.name)) out.push(dir + '/' + e.name);
    }
    return out;
  };
  const found = { PushFetchProbe: {}, SLockDiag: {} };
  const bad = [];
  for (const f of walk('Spixi', [])) {
    if (f === PF || f === SL) continue;
    const t = stripCode(rd(f));
    for (const cls of Object.keys(found)) {
      const re = new RegExp('(?<![\\w])' + cls + '\\s*\\.\\s*(\\w+)', 'g');
      let m;
      while ((m = re.exec(t))) {
        (found[cls][m[1]] = found[cls][m[1]] || new Set()).add(f);
        if (!heads[cls].has(m[1])) bad.push(cls + '.' + m[1] + ' in ' + f);
      }
    }
  }
  const listing = {};
  for (const cls of Object.keys(found)) listing[cls] = Object.fromEntries(Object.entries(found[cls]).map(([k, v]) => [k, [...v].map((p) => p.replace(/^Spixi\//, ''))]));
  ok(bad.length === 0 && Object.values(found).every((o) => Object.keys(o).length > 0) && heads.PushFetchProbe.size > 0 && heads.SLockDiag.size > 0,
    's1devfiles A (a4 callers): every member of PushFetchProbe / SLockDiag that Spixi/** uses outside the two files has its head in the store text '
    + JSON.stringify({ heads: { PushFetchProbe: [...heads.PushFetchProbe], SLockDiag: [...heads.SLockDiag] }, notInHeads: bad, callers: listing }));

  /* ---- a5 ---- */
  ok(pf.lines <= MAX_STORE_LINES && sl.lines <= MAX_STORE_LINES,
    's1devfiles A (a5 counts): store-compiled code lines (directive lines included) of each probe are at most ' + MAX_STORE_LINES + ' ' + JSON.stringify({ PushFetchProbe: pf.lines, SLockDiag: sl.lines }));

  /* ---- a6 ---- */
  const csproj = existsSync(join(root, 'scripts/csh/csh.csproj')) ? stripXmlComments(readFileSync(join(root, 'scripts/csh/csh.csproj'), 'utf8')) : '';
  const count = (t, s) => t.split(s).length - 1;
  const defines = (csproj.match(/<DefineConstants>[^<]*<\/DefineConstants>/g) || []).filter((d) => /\bSPIXI_DEV_COEXIST\b/.test(d)).length;
  const files = { rules: existsSync(join(root, 'Spixi/Utils/' + W_RULES + '.cs')), tests: existsSync(join(root, 'scripts/csh/' + W_TESTS + '.cs')) };
  const csprojState = { compilesProbe: count(csproj, '../../Spixi/Utils/PushFetchProbe.cs'), defines, namesFormat: csproj.includes(W_FMT) };
  const wordRe = new RegExp('\\b(?:' + [W_RULES, W_TESTS, W_CORE].join('|') + ')\\b');
  const hits = [];
  /* a bin / obj folder is skipped only beside a project file (the folders MSBuild writes and leaves out); a nested one is read */
  const projectDir = (dir) => readdirSync(join(root, dir)).some((n) => /\.(cs|fs|vb)proj$/i.test(n));
  const scan = (dir) => {
    for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
      const low = e.name.toLowerCase(), p = dir + '/' + e.name;
      if (e.isDirectory()) { if (low !== 'node_modules' && !((low === 'bin' || low === 'obj') && projectDir(dir))) scan(p); continue; }
      if (!e.isFile()) continue;
      let buf;
      try { if (statSync(join(root, p)).size > 5 * 1024 * 1024) continue; buf = readFileSync(join(root, p)); } catch (err) { hits.push(p + ' (unreadable)'); continue; }
      const s = typeof buf === 'string' ? buf : buf.toString('latin1');
      if (s.slice(0, 8000).includes('\0')) continue;
      if (wordRe.test(s)) hits.push(p);
    }
  };
  for (const d of ['Spixi', 'src', 'scripts']) scan(d);
  const anc = existsSync(join(root, 'Spixi/Pages/MiniApps/AppNewPage.xaml.cs')) ? stripCode(rd('Spixi/Pages/MiniApps/AppNewPage.xaml.cs')) : '';
  const hom = existsSync(join(root, 'Spixi/Pages/Home/HomePage.xaml.cs')) ? stripCode(rd('Spixi/Pages/Home/HomePage.xaml.cs')) : '';
  const declares = (anc.match(new RegExp('static\\s+async[^\\n]*\\b' + W_CORE + 'WithReason\\('), 'g') || []).length, calls = hom.includes('AppNewPage.' + W_CORE + 'WithReason(');
  ok(!files.rules && !files.tests && csprojState.compilesProbe === 1 && csprojState.defines >= 1 && !csprojState.namesFormat && hits.length === 0 && declares === 1 && calls,
    's1devfiles A (a6 deletions): the dead S20 format-rules file and its csh tests are gone, csh.csproj compiles PushFetchProbe.cs once with SPIXI_DEV_COEXIST and names no S20 format file, no file holds the deleted names as a whole word, and the live wrapper (' + W_CORE + 'WithReason) stays declared and called '
    + JSON.stringify({ filesExist: files, csproj: csprojState, wordHits: hits, wrapperDeclared: declares, wrapperCalledByHome: calls }));
}
