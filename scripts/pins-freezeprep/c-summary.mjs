/* freezeprep c — the summary tail of scripts/smoke-test.mjs, EXECUTED (not read as text), and judged by the real judgeLean.
 *
 * What it proves: the code from `const KNOWN_PREEXISTERS = [` to the end of the real smoke-test.mjs, run in strict mode (as the
 * ES module it is) with synthetic `failures` / `passes` and a stub console / process, (c1) with no failure prints
 * `smoke test CLEAN — <passes> pass` as its last stdout line, exits 0 and prints nothing on stderr (so the real KNOWN list is empty
 * too); (c2) with one failure prints the FAILED: block with that failure on stderr, exits 1 and prints no CLEAN line; (c3) the output
 * of c1 and of c2, put behind matching synthetic ✓ / ✗ rows, is read by the real judgeLean of scripts/smoke-packaged.mjs as the
 * summary 'clean' (ok, known 0) and 'failed' (the red row is recognised in the FAILED block, not taken for a crash); (c4) with ONE
 * synthetic KNOWN entry injected into the list, the tail's two KNOWN branches work: that entry failing alone ends stdout on
 * `BASELINE OK — <passes> pass / the 1 KNOWN pre-exister(s): <entry>` and exits 0; that entry absent from the failures prints the
 * `KNOWN pre-exister(s) ABSENT` block naming it on stderr and exits 1.
 *
 * LIMITS: the tail runs alone, so what is NOT proved here is that the suite reaches it (that is the whole smoke run), that
 * `failures` / `passes` are filled by `ok` (the helpers at the head of the file), or that a real process exits with the
 * recorded code. The pass count is synthetic: this module does not know how many rows the suite has. judgeLean is cut
 * out of the source text of smoke-packaged.mjs (that file runs on import) and built over a scope that records every free
 * name; one outside name fails c3. */
export default async function ({ ok, root, readFileSync, join }) {
  const T = 'freezeprep ';
  const smokeSrc = readFileSync(join(root, 'scripts/smoke-test.mjs'), 'utf8');
  const pkgSrc = readFileSync(join(root, 'scripts/smoke-packaged.mjs'), 'utf8');

  /* ---- the tail of the real smoke-test.mjs ---- */
  const START = 'const KNOWN_PREEXISTERS = [';
  const at = smokeSrc.indexOf(START);
  if (at < 0 || smokeSrc.lastIndexOf(START) !== at) {
    ok(false, T + 'c-summary: the summary tail cannot be cut: "' + START + '" must occur exactly once in scripts/smoke-test.mjs (found at ' + at + ')');
    return;
  }
  const tail = smokeSrc.slice(at);
  const SYNTH = 'synthetic known row';
  const tailKnown = tail.replace(START, START + "\n  '" + SYNTH + "',");
  const EXIT = { sentinel: true };

  /* run a tail once, in strict mode; → { out[], err[], codes[], crash } (a thrown error that is not the exit sentinel is `crash`) */
  const runTail = (failures, passes, src = tail) => {
    const out = [], err = [], codes = [];
    const stub = {
      console: { log: (...a) => { out.push(a.join(' ')); }, error: (...a) => { err.push(a.join(' ')); } },
      process: { exit: (c) => { codes.push(c); throw EXIT; } },
    };
    let crash = null;
    try { new Function('failures', 'passes', 'console', 'process', "'use strict';\n" + src)(failures, passes, stub.console, stub.process); }
    catch (e) { if (e !== EXIT) crash = e && e.message ? e.message : String(e); }
    return { out, err, codes, crash };
  };
  const lastLine = (out) => { const l = out.join('\n').split('\n').filter((x) => x.trim() !== ''); return l.length ? l[l.length - 1] : ''; };

  /* ---- c1: no failure ---- */
  const r1 = runTail([], 5);
  const e1 = 'smoke test CLEAN — 5 pass';
  ok(!r1.crash && lastLine(r1.out) === e1 && r1.codes.length === 1 && r1.codes[0] === 0 && r1.err.length === 0,
    T + 'c1 the real summary tail with 0 failures and 5 passes ends stdout on exactly "' + e1 + '", exits 0 once and prints nothing on stderr (so no KNOWN entry is left in the real list) — got last line ' + JSON.stringify(lastLine(r1.out)) + ', exit ' + JSON.stringify(r1.codes) + ', stderr ' + JSON.stringify(r1.err).slice(0, 160) + (r1.crash ? ', crash ' + r1.crash : ''));

  /* ---- c2: one failure ---- */
  const FAIL = 'synthetic failing row';
  const r2 = runTail([FAIL], 4);
  const errText = r2.err.join('\n'), outText = r2.out.join('\n');
  ok(!r2.crash && errText.split('\n').includes('FAILED:') && errText.split('\n').includes(FAIL)
    && r2.codes.length === 1 && r2.codes[0] === 1 && !/smoke test CLEAN/.test(outText + '\n' + errText) && !/BASELINE OK/.test(outText),
    T + 'c2 the real summary tail with one failure prints "FAILED:" and that failure line on stderr, exits 1 once, and prints no CLEAN and no BASELINE OK line — exit ' + JSON.stringify(r2.codes) + ', stderr ' + JSON.stringify(errText).slice(0, 160) + ', stdout ' + JSON.stringify(outText).slice(0, 100) + (r2.crash ? ', crash ' + r2.crash : ''));

  /* ---- c4: the KNOWN branches, with one synthetic entry in the list ---- */
  const knownFail = SYNTH + ' — tail';
  const r4a = runTail([knownFail], 5, tailKnown);
  const e4 = 'BASELINE OK — 5 pass / the 1 KNOWN pre-exister(s): ' + SYNTH;
  const r4b = runTail([], 5, tailKnown);
  const err4b = r4b.err.join('\n');
  const c4a = !r4a.crash && lastLine(r4a.out) === e4 && r4a.codes.length === 1 && r4a.codes[0] === 0 && r4a.err.length === 0;
  const c4b = !r4b.crash && /KNOWN pre-exister\(s\) ABSENT/.test(err4b) && err4b.split('\n').includes('  ~ ' + SYNTH)
    && r4b.codes.length === 1 && r4b.codes[0] === 1 && !/smoke test CLEAN|BASELINE OK/.test(r4b.out.join('\n'));
  ok(tailKnown !== tail && c4a && c4b,
    T + 'c4 the real summary tail with ONE synthetic KNOWN entry: that entry failing alone ends stdout on exactly "' + e4 + '", exits 0 and prints nothing on stderr; no failure at all prints the "KNOWN pre-exister(s) ABSENT" block naming the entry on stderr and exits 1 with no CLEAN and no BASELINE OK line — failing: last line ' + JSON.stringify(lastLine(r4a.out)) + ', exit ' + JSON.stringify(r4a.codes) + ', stderr ' + JSON.stringify(r4a.err).slice(0, 100) + (r4a.crash ? ', crash ' + r4a.crash : '') + '; absent: exit ' + JSON.stringify(r4b.codes) + ', stderr ' + JSON.stringify(err4b).slice(0, 160) + ', stdout ' + JSON.stringify(r4b.out.join('\n')).slice(0, 60) + (r4b.crash ? ', crash ' + r4b.crash : ''));

  /* ---- c3: the real judgeLean reads both outputs ---- */
  const cutFn = (src, head) => {
    const a = src.indexOf(head);
    if (a < 0 || (a > 0 && src[a - 1] !== '\n')) throw new Error('"' + head + '" not found at column 0 of scripts/smoke-packaged.mjs');
    const m = /\n\}(?=\n|$)/.exec(src.slice(a));
    if (!m) throw new Error('the closing brace (column 0) of "' + head + '" not found');
    return src.slice(a, a + m.index + 2);
  };
  const free = new Set();
  let JL;
  try {
    const sandbox = new Proxy({}, { has: (t, k) => { if (typeof k === 'string') free.add(k); return false; } });
    ({ judgeLean: JL } = new Function('__sb', 'with (__sb) {\n' + cutFn(pkgSrc, 'function judgeLean(') + '\nreturn { judgeLean: judgeLean };\n}')(sandbox));
    free.delete('judgeLean');
  } catch (e) {
    ok(false, T + 'c-summary: judgeLean cannot be extracted from scripts/smoke-packaged.mjs — ' + e.message);
    return;
  }
  const outer = [...free].filter((n) => !/^(String|Error|Array|Object|JSON|Set|Map|RegExp|Number|Math|Boolean|undefined)$/.test(n));
  const E0 = { copy: [], css: [], js: [] };
  const rows = (n, reds) => Array.from({ length: n }, (_, i) => '  ✓ synthetic pass row ' + i).concat(reds.map((r) => '  ✗ ' + r));
  const judge = (stdout, stderr) => { try { return JL({ stdout, stderr, known: [], expected: E0, flags: [] }); } catch (e) { return { ok: 'THROW ' + e.message, lines: [], summary: undefined, known: -1, passes: -1, byDesign: -1 }; } };
  const j1 = judge(rows(5, []).concat(r1.out).join('\n') + '\n', r1.err.join('\n'));
  const j2 = judge(rows(4, [FAIL]).concat(r2.out).join('\n') + '\n', r2.err.join('\n') + '\n');
  const c1ok = j1.ok === true && j1.summary === 'clean' && j1.known === 0 && j1.passes === 5;
  const c2ok = j2.summary === 'failed' && j2.known === 0 && j2.passes === 4 && j2.lines.some((l) => l.startsWith('UNEXPECTED red (1):')) && !j2.lines.some((l) => /did not reach|does not list|two summaries/.test(l));
  ok(outer.length === 0 && c1ok && c2ok,
    T + 'c3 the real judgeLean reads the output of c1 behind 5 ✓ rows as the summary "clean" (ok, known 0) and the output of c2 behind 4 ✓ rows and the failing ✗ row as "failed" (known 0, the red row found in the FAILED block, not a crash) — clean: ok=' + j1.ok + ' summary=' + j1.summary + ' known=' + j1.known + ' passes=' + j1.passes + ' ' + j1.lines.slice(0, 2).join(' / ').slice(0, 140) + '; failed: summary=' + j2.summary + ' known=' + j2.known + ' ' + j2.lines.slice(0, 3).join(' / ').slice(0, 160) + (outer.length ? '; judgeLean uses outside names: ' + outer.join(', ') : ''));
}
