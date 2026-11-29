/* freezeprep — the deliberate breaks of items c (the summary tail, pins-freezeprep/c-summary) and d (the judge, pins-perflean/d-package).
 * One entry = ONE edit of ONE file in a fresh copy of the tree; `find` occurs exactly once in `file`. `pins` are the run-pins modules to run
 * on the broken copy; `expectRed` are the label PREFIXES of the rows that must go red — and no other row of those modules may.
 * `rebuild: null` = the edit needs no bundle / shell rebuild (scripts only). */
const D = '★ perflean D lean judge ';
export const BREAKS_CD = [
  {
    id: 'c-bare',
    file: 'scripts/smoke-test.mjs',
    find: "console.log('\\nsmoke test CLEAN — ' + passes + ' pass');",
    replace: "console.log('\\nsmoke test CLEAN');",
    rebuild: null,
    pins: ['pins-freezeprep/c-summary', 'pins-perflean/d-package'],
    // the real tail prints the bare line: c1 (the exact last line) and c3 (judgeLean finds no summary) go red; no d-package row reads the real line
    expectRed: ['freezeprep c1 ', 'freezeprep c3 '],
  },
  {
    id: 'c-stale',
    file: 'scripts/smoke-test.mjs',
    find: 'const KNOWN_PREEXISTERS = [\n  /* ★ EMPTY:',
    replace: "const KNOWN_PREEXISTERS = [\n  'a stale known row',\n  /* ★ EMPTY:",
    rebuild: null,
    pins: ['pins-freezeprep/c-summary', 'pins-perflean/d-package'],
    // a string entry with no failing row: the tail prints the ABSENT block and exits 1 (c1, and c3 which judges that output); c4 injects its entry into a list that must be empty, so its BASELINE line now names two entries; and the real list is no longer empty (row 20)
    expectRed: ['freezeprep c1 ', 'freezeprep c3 ', 'freezeprep c4 ', D + '(20) '],
  },
  {
    id: 'c-undecl',
    file: 'scripts/smoke-test.mjs',
    find: "console.log('\\nsmoke test CLEAN — ' + passes + ' pass');",
    replace: "cleanLine = '\\nsmoke test CLEAN — ' + passes + ' pass'; console.log(cleanLine);",
    rebuild: null,
    pins: ['pins-freezeprep/c-summary', 'pins-perflean/d-package'],
    // an assignment to an undeclared name is a ReferenceError in the module (strict) and in the tail run in strict mode: c1 (no last line) and c3 (judged output) go red
    expectRed: ['freezeprep c1 ', 'freezeprep c3 '],
  },
  {
    id: 'c-base',
    file: 'scripts/smoke-test.mjs',
    find: "console.log('\\nBASELINE OK — ' + passes + ' pass / the '",
    replace: "console.log('\\nBASELINE OK — ' + (passes - 1) + ' pass / the '",
    rebuild: null,
    pins: ['pins-freezeprep/c-summary', 'pins-perflean/d-package'],
    // the BASELINE OK line miscounts the passes: only c4 (a KNOWN entry failing alone) reaches that line
    expectRed: ['freezeprep c4 '],
  },
  {
    id: 'd-count',
    file: 'scripts/smoke-packaged.mjs',
    find: "if (summary === 'clean' && (Number(cm[1]) !== passes || reds.length))",
    replace: "if (summary === 'clean' && (reds.length))",
    rebuild: null,
    pins: ['pins-freezeprep/c-summary', 'pins-perflean/d-package'],
    // judgeLean no longer compares the CLEAN count with the ✓ rows: only the d-package row with the wrong-count control (17) goes red; c3 uses matching counts and stays green
    expectRed: [D + '(17) '],
  },
  {
    id: 'd-sep',
    file: 'scripts/smoke-packaged.mjs',
    find: "const cm = /^smoke test CLEAN — (\\d+) pass$/",
    replace: "const cm = /^smoke test CLEAN\\W+(\\d+) pass$/",
    rebuild: null,
    pins: ['pins-freezeprep/c-summary', 'pins-perflean/d-package'],
    // judgeLean takes any separator: the hyphen and the double-space controls of d-package row 17 go red; c3 reads the real line and stays green
    expectRed: [D + '(17) '],
  },
];
