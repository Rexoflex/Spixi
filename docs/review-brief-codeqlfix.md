# Review brief — codeqlfix (#2306–#2315)

Work order for the #46 adversarial loop (`docs/process.md`). Written before round 1. The verdict goes into § 5.

## 1 · What the batch is
Ruling #2169 (4), option 2: every (T) and (R) CodeQL row of the test scripts is fixed in the scripts; Damir dismisses only
the (F) rows. Tooling only: no file under `Spixi/**`, `src/**`, `.github/**`; no dismissal, no ignore rule.

| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| H | the shared comment strip `stripXmlComments` (a loop to a fixed point) | `scripts/lib/strip-xml-comments.mjs` (new) | #2307 |
| S | 45 rows (39 sites) of the smoke: 13 strips, 7 full escapes, 6 no-op replaces deleted, 6 `execSync` → `execFileSync` (no shell), 3 tag patterns, 2 ReDoS patterns, 2 ranges; one registration line | `scripts/smoke-test.mjs` | #2308 |
| P | 59 rows (58 sites) in 40 pin files and tools: 29 strips, 15 escapes, 3 no-op replaces, 2 ReDoS, 1 tag pattern, 3 precedence splits (one dead constant deleted), 4 races, T1 (2 rows) | `scripts/pins-*/**` (list: `git diff --stat`) | #2308, #2309 |
| Q | the pin of the batch: the helper, the full escape, a sweep; eight deliberate breaks | `scripts/pins-codeqlfix/**` (new) | #2310 |
| D | the scan before and after, the fixed rows, the rows left with their reading and reason text, the list to dismiss, "For a new pin" | `docs/codeql-baseline.md` § "Batch codeqlfix" | #2311 |

Not built, and why: the 18 (R) rows in `scripts/build-shells.mjs`, `build-test-shells.mjs`, `extract-strings.mjs`,
`i18n-overflow-audit.mjs`, `lib/inline.mjs`, `lib/lean-strip.mjs`, `smoke-packaged.mjs`, `pixel-gate.mjs` — outside the
prompt's file areas (a question for Damir, #2312); `src/components/wallet-shell.js:284` — app code.

## 2 · How to run, and the proofs
- Tree: the cloud twin; `work/codeqlfix` on `redesign/frontend` @ `a522c5c6` · pipeline: none (no `src/` change; `build-shells
  --check` and `build-locales --check` green) · smoke before: `smoke test CLEAN — 8113 pass` (run 2; run 1 stopped on a
  timing miss of `pins-mediagate/a-shell`, green alone, #2306) · CSH 1115 · Ixian-Core @ `097341a` present · CodeQL 2.27.6.
- Known failures: none — 0 failures.
- The twin scan (`docs/codeql-baseline.md` "Commands (the twin)"): before JS 136 · C# 0; after JS 32 · C# 0. Under
  `scripts/smoke-test.mjs` and `scripts/pins-*/**` only the 12 (F) rows are left; no row under `Spixi/**` or `src/**` that
  the base did not list.
- **The differential proof (#802):** every changed expression is an entry of a diff-spec (`kind` escape / value /
  structural / manual; the old text of the base, the new text of the final tree). The base tree was instrumented at each
  `capture` and run as a full smoke; every recorded value was fed to the old and the new expression:
  **97 entries: 69 proved on every recorded value (881 values, 0 differ) · 27 structural or manual (below) · 1 with no
  input anywhere in the project** (`pins-perflean/d-package.mjs:1174` strips a `Directory.Build.*` file in a folder ABOVE the
  repository; none exists on the twin or in CI; where one exists, `stripXmlComments` equals one pass unless one pass leaves a
  comment, row 1a of `pins-codeqlfix`). Two values were fed by hand because their runners are not in the smoke: the
  `HomePage.xaml` of the base (`pins-fixb2/b-hairline-sweep`) and the package constant `com.ixilabs.spixi.dev`
  (`pins-walktools2/b-coldwatch-run`). The capture run itself showed one red row of its own (`#1147 (5) photo fade`, a timing
  row of the instrumented copy); recording is not affected by a row's verdict.
- Per pattern (the builders' own checks): the no-op replaces — the two characters are the same code point (U+003A, U+0020,
  U+005E); the ranges — old and new class agree on all 65,536 code units; the ReDoS patterns — the same language (smoke:
  the `\r?` that a `\s*` or `[^\n]*` before it can also take; `d-package`: ε | ws Q (ws (, ws)? Q)* ws ,?), 200,000 random
  strings each and every line of the real inputs equal; the six shell calls — old command string and new `execFileSync`
  run on the base tree: stdout, exit status and verdict equal for all six (25918 red on both: the base is not a packaged
  tree); the races and T1 — the touched modules equal on base and branch, the by-hand runners `harness-seed57` and
  `lab-media` run once each (exit 0), `a-handler-breaks` once by the lead (`BREAKS run=49 asPlanned=49 notAsPlanned=0`, no
  temp folder left); `b-coldwatch-run` needs pwsh 7 (not here): its two sites are an escape of a constant and a split.
- Every touched pin module gives the same `RESULT` on the base and on the branch (the builders' tables). The full smoke
  on the code of round 1: `smoke test CLEAN — 8145 pass` (= 8113 + 32); CSH `pass=1115 fail=0`.
- **The full smoke of the final tree** (the code the round-3 readers read; Damir's ruling for this batch, #2313): run C of the
  round-3 tree reached its end — `smoke test CLEAN — 8145 pass` (= 8113 + 32), 0 red rows, no crash. So (a) a full run on
  the final tree reached its end, (b) no row was not green (no timing miss to excuse), (c) 8145 = 8113 + 32, (d) no red row
  and no crash in a changed file. Runs A and B of that tree were cut by two restarts of the cloud environment (A at row
  6247, B at row 5651). The earlier runs of earlier code and their timing misses: § 5 and `claude/session-codeqlfix-status.md`.

## 3 · Auditor scopes (disjoint)
| Auditor | Model | Scope (files) | Focus |
|---|---|---|---|
| A | Claude Fable 5.2 | the whole diff, security only | no new input from outside the repo reaches a script; the no-shell calls keep env, cwd and output handling; T1 and the races do not open a new temp or symlink path; the helper cannot loop for ever; no file under `Spixi/**`, `src/**`, `.github/**`; no pin that guards a security behaviour got weaker |
| B | Claude Fable 5.2 | `scripts/smoke-test.mjs` (every changed line, the registration line) | can any changed check now pass where it had to fail (or fail where it passed)? the order of each strip chain, the escape inside its pattern, the flags, the exec error paths, the readers of the smoke's own text |
| C | Claude Opus | the pin files and tools under `scripts/pins-*/**` except `pins-codeqlfix` | the same verdict on the real inputs; the precedence splits; the races and T1 keep messages, codes and the `IMGURL_MUT` path; nothing else changed |
| D | Claude Opus | `scripts/lib/strip-xml-comments.mjs`, `scripts/pins-codeqlfix/**`, `docs/codeql-baseline.md` § "Batch codeqlfix", this brief | does each row of the new pin fail for exactly its reason; the limits in its head; the counts, the dismiss list (file:line of the final tree) and the texts (under 250 characters, no hash sign before a number) |

## 4 · Non-negotiables and accepted dials
- Must hold: no app file · no `.github/**`, no dismissal, no ignore rule (ruling #2169 (4)) · `scripts/pins-mediagate/**` and
  `scripts/pins-memlean/**` untouched (session `mediagate2`) · the verdict of every changed check equal on the base inputs
  and red under its break · no history in a comment (R2).
- Accepted (do not re-open): the option "fix all" (#2169 (4)); the (F) readings are dismissed by Damir, not bent.

## 5 · Verdict
**CLEAN at round 3** (0 MAJOR in every round; every MINOR fixed, the one MINOR of round 3 recorded below with its reason).

| Round | Readers (fresh, read-only, high effort) | MAJOR | MINOR | NIT | Fixed in |
|---|---|---:|---:|---:|---|
| 1 | A Claude Fable 5.2 (security) · B Claude Fable 5.2 (`smoke-test.mjs`) · C Claude Opus (pins) · D Claude Opus (helper, pin, record) | 0 | 6 | 13 | round-2 tree |
| 2 | A Claude Fable 5.2 (security + smoke) · D Claude Opus (pin + record) | 0 | 5 | 5 | round-3 tree |
| 3 | A Claude Fable 5.2 (security + smoke) · D Claude Opus (pin + record) | 0 | 1 | 8 | recorded (no code change after the last round) |

Round 1: the two loopback servers opened a file before the served-folder check, and a FIFO could block them (now: realpath
first, `O_NONBLOCK`); the helper's limit (not a parser) stated; row 1b widened to every file of the stripped kinds; the copy
rewrite of the pin's break runner removed (it hid a planted strip); breaks for rows 1c and 2c; reason text D14; O2 widened;
counts as rows and sites; the end tag made exact (`<\/script(?:[\t\n\f\r /][^>]*)?>` after round 2). Round 2: the signal line
of the T1 runner held the run instead of stopping it (now: a pin run stopped by a signal ends the runner); the record of the
race edges and of the tag pattern; the break count; break q8.

**Round 3, recorded (not changed: the code is committed exactly as the round-3 readers read it; the code files hash to
`5590ede37d2c2851…` together, `smoke-test.mjs` `51037a5631122469…`, the helper `c49dae78bab4b768…`, SHA-256 prefixes):**
- MINOR (r3-A 1) `scripts/pins-imgurl/a-handler-breaks.mjs:15`: the comment says a SIGTERM sent to the runner alone ends it after
  the running break. It does not: the runner is synchronous, so the handler never runs; the run goes on to its end and the
  copy is removed there (measured: exit 0 after 32.6 s, nothing left). No verdict and no file is at risk (a by-hand tool; Ctrl+C
  to the group stops it in 0.07 s, nothing left). Direction: the reader's text — "a SIGTERM sent to this process alone does not
  stop it: the run goes on to its end and the copy is removed there".
- NIT: a pin run that dies by any signal (an out-of-memory kill, a restart) ends both break runners with exit 130 and no line
  saying why (print `r.signal`) · a Ctrl+C during a copy of `pins-codeqlfix/breaks.mjs` is not seen (an async `cp`) · c-sweep
  does not see a strip whose flags stand in another order (`/ig`) — a gap of its stated class · the flag `i` of the three tag
  patterns also takes an upper-case `<SCRIPT TYPE="text/plain">` block (no real input has one; the base class in lower case) ·
  row 1b compares the raw file, not the block-stripped text that three smoke sites strip (0 of 289 files differ either way).
- Doc corrections after round 3 (allowed): "(F), in this batch's file areas (12)"; the final smoke named above.
