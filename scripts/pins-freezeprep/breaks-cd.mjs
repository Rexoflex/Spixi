/* freezeprep — the deliberate breaks of item c (the summary tail, pins-freezeprep/c-summary).
 * One entry = ONE edit of ONE file in a fresh copy of the tree; `find` occurs exactly once in `file`. `pins` are the run-pins modules to run
 * on the broken copy; `expectRed` are the label PREFIXES of the rows that must go red — and no other row of those modules may.
 * `rebuild: null` = the edit needs no bundle / shell rebuild (scripts only). */
export const BREAKS_CD = [
  {
    id: 'c-bare',
    file: 'scripts/smoke-test.mjs',
    find: "console.log('\\nsmoke test CLEAN — ' + passes + ' pass');",
    replace: "console.log('\\nsmoke test CLEAN');",
    rebuild: null,
    pins: ['pins-freezeprep/c-summary'],
    // the real tail prints the bare line: c1 (the exact last line) goes red
    expectRed: ['freezeprep c1 '],
  },
  {
    id: 'c-stale',
    file: 'scripts/smoke-test.mjs',
    find: 'const KNOWN_PREEXISTERS = [\n  /* ★ EMPTY:',
    replace: "const KNOWN_PREEXISTERS = [\n  'a stale known row',\n  /* ★ EMPTY:",
    rebuild: null,
    pins: ['pins-freezeprep/c-summary'],
    // a string entry with no failing row: the tail prints the ABSENT block and exits 1 (c1); c4 injects its entry into a list that must be empty, so its BASELINE line now names two entries
    expectRed: ['freezeprep c1 ', 'freezeprep c4 '],
  },
  {
    id: 'c-undecl',
    file: 'scripts/smoke-test.mjs',
    find: "console.log('\\nsmoke test CLEAN — ' + passes + ' pass');",
    replace: "cleanLine = '\\nsmoke test CLEAN — ' + passes + ' pass'; console.log(cleanLine);",
    rebuild: null,
    pins: ['pins-freezeprep/c-summary'],
    // an assignment to an undeclared name is a ReferenceError in the module (strict) and in the tail run in strict mode: c1 (no last line) goes red
    expectRed: ['freezeprep c1 '],
  },
  {
    id: 'c-base',
    file: 'scripts/smoke-test.mjs',
    find: "console.log('\\nBASELINE OK — ' + passes + ' pass / the '",
    replace: "console.log('\\nBASELINE OK — ' + (passes - 1) + ' pass / the '",
    rebuild: null,
    pins: ['pins-freezeprep/c-summary'],
    // the BASELINE OK line miscounts the passes: only c4 (a KNOWN entry failing alone) reaches that line
    expectRed: ['freezeprep c4 '],
  },
];
