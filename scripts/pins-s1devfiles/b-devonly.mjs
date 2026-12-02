/* ==== s1devfiles · B — the dev-only list of the review scope (docs/contract-s1devfiles.md I4; docs/review-scope-dev-only.md).
 * A DEV-ONLY app C# file is one whose every store-compiled code line is a directive line: the store flag of size-lib classifyCs
 * (DEBUG / SPIXI_DEV_COEXIST / SPIXI_CSH false, every other symbol unknown; Spixi.csproj O-35 keeps SPIXI_DEV_COEXIST out of a
 * store build). The review lists such a file and does not read it in the store review. This module walks Spixi/**\/*.cs from the
 * root (not the project-level Spixi/bin and Spixi/obj; size-lib isAppCs on the relative path, which leaves out RocksDbSharp), classifies each file and holds the doc's table
 * equal to the tree, so neither a new dev-only file nor a file that lost its fence goes unseen. A file counts when it has at
 * least one code line, parseErrors 0, `suspect` empty, and no store-true code line that is not a directive line (text after
 * white space starts with `#`).
 *   b1 the set     — the doc's rows (a row starts with `| \`Spixi/`) name exactly the tree's dev-only files, each once; both differences and a doubled row printed.
 *   b2 the numbers — every listed row's code-line count and store-line count equal the measured ones (a stale row turns red).
 *   b3 the command — the doc names the proof command `node scripts/run-pins.mjs pins-s1devfiles/b-devonly`.
 * SOURCE PIN (#1735) — LIMITS: the size-lib classifier on source text, not the compiler. A file that the compiler does not
 * compile at all (not in Spixi.csproj) is still listed when it lies in Spixi/. A file with a `suspect` shape is never listed
 * (its store flags are not a proof), so it also drops out of the tree's set: the doc then turns red until it is fixed. A file
 * whose only store lines are directives but which a store build still needs is not a case this pin can see (it would not
 * compile in a store build, which the walk's store-flag build shows).
 * DELIBERATE BREAKS (#802; one change in a full copy, `node scripts/run-pins.mjs --root <copy> pins-s1devfiles/b-devonly`; the red
 * keys are the ones observed at the first version):
 *   fence    one code line (`using System;`) put above the first `#if` of Spixi/Utils/ColdStartRules.cs -> b1 (inDocNotInTree: that file);
 *   row      the row of SDevSeedGuard.cs deleted from the doc -> b1 (inTreeNotInDoc: that file);
 *   number   the code-line count of the MemProbe.cs row 54 -> 55 -> b2 (drift);
 *   twice    the row of MemProbe.cs written twice in the doc -> b1 (listedTwice). */
import { pathToFileURL } from 'node:url';

const DOC = 'docs/review-scope-dev-only.md';
const CMD = 'node scripts/run-pins.mjs pins-s1devfiles/b-devonly';

export default async function ({ ok, root, readFileSync, readdirSync, existsSync, join }) {
  const lib = await import(pathToFileURL(join(root, 'scripts', 'size-lib.mjs')).href);
  const walk = (dir, out) => {
    for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
      const low = e.name.toLowerCase();
      if (e.isDirectory()) { if (!(dir === 'Spixi' && (low === 'bin' || low === 'obj'))) walk(dir + '/' + e.name, out); }
      else if (/\.cs$/i.test(e.name) && lib.isAppCs(dir + '/' + e.name)) out.push(dir + '/' + e.name);
    }
    return out;
  };
  const measured = {};
  for (const f of walk('Spixi', []).sort()) {
    const c = lib.classifyCs(lib.normalizeText(readFileSync(join(root, f), 'utf8')));
    let code = 0, store = 0, other = 0;
    c.kinds.forEach((k, i) => {
      if (k !== 'code') return;
      code++;
      if (!c.store[i]) return;
      store++;
      if (!/^[ \t]*#/.test(c.codeText[i])) other++;
    });
    if (code > 0 && other === 0 && c.parseErrors === 0 && c.suspect.length === 0) measured[f] = { code, store };
  }
  const doc = existsSync(join(root, DOC)) ? readFileSync(join(root, DOC), 'utf8') : '';
  const listed = {};
  const twice = [];
  for (const row of doc.split('\n')) {
    const m = /^\|\s*`(Spixi\/[^`]+)`\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|/.exec(row);
    if (m) { if (m[1] in listed) twice.push(m[1]); listed[m[1]] = { code: Number(m[2]), store: Number(m[3]) }; }
  }
  const L = Object.keys(listed), M = Object.keys(measured);
  const missing = M.filter((f) => !(f in listed)), extra = L.filter((f) => !(f in measured));
  ok(doc !== '' && L.length > 0 && missing.length === 0 && extra.length === 0 && twice.length === 0,
    's1devfiles B (b1 the set): the files in the table of ' + DOC + ' are exactly the dev-only files of Spixi/** (every store-compiled code line is a directive line) — update the table of the doc from the numbers below '
    + JSON.stringify({ inTreeNotInDoc: missing.map((f) => f + ' ' + measured[f].code + ' / ' + measured[f].store), inDocNotInTree: extra, listedTwice: twice, doc: L.length, tree: M.length }));
  const drift = L.filter((f) => f in measured && (listed[f].code !== measured[f].code || listed[f].store !== measured[f].store))
    .map((f) => f + ' doc ' + listed[f].code + ' / ' + listed[f].store + ' now ' + measured[f].code + ' / ' + measured[f].store);
  ok(drift.length === 0 && L.length > 0,
    's1devfiles B (b2 the numbers): each listed row has the measured code and store line counts of its file ' + JSON.stringify({ drift }));
  ok(doc.includes(CMD), 's1devfiles B (b3 the command): ' + DOC + ' names the proof command `' + CMD + '`');
}
