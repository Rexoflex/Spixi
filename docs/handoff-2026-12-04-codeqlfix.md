# Handoff 2026-12-04 codeqlfix — the CodeQL alerts of the test scripts: 104 rows fixed, 13 (F) to dismiss, 18 outside rows asked

Read this FIRST, then DECISIONS #2306–#2315. Number block of this session: #2306–#2315 (all used) · lessons L377–L378 (both used). No packet. The main chat gives the next block; it writes the next prompt.

## 0 · State
- Branch: `work/codeqlfix` (three commits; author and committer Damir's identity, unsigned, no attribution line) · base:
  `redesign/frontend` @ `a522c5c6` "Merge pull request #38 from Rexoflex/work/train4" · push: ONE push after CLEAN, each
  commit read back through the GitHub API (#1546 (3)) · pull request: Damir opens it with
  https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/codeqlfix?expand=1 (title and description:
  `claude/session-codeqlfix-status.md`) · merge = Damir (a merge commit, #1505).
- CI (`redesign-ci`, `codeql`): not run at the time of this commit; they run on the pull request. The CodeQL check of that
  pull request is the proof in GitHub: the 104 alerts close; the 13 (F) stay open until Damir dismisses them.
- Smoke: `smoke test CLEAN — 8145 pass` (= 8113 + 32; the run of the final tree, #2313) · CSH `pass=1115 fail=0` · cloud twin, `npm ci` (jsdom 29.1.1), `../Ixian-Core` @ `097341a`, .NET SDK
  10.0.115 (the Ubuntu package), `TZ=America/Los_Angeles`, `--max-old-space-size=4608`.
- Checks: `build-shells --check`, `build-locales --check` · `size-check` PASS (R1 app C# 0, `src/**` 0) · pin-sweep
  `--working` read (43 changed files, 0 read sites) · CodeQL 2.27.6 twin scan of the final tree: JS 32, C# 0.
- Review: CLEAN at round 3 (rounds 1–3: MAJOR 0 each; the one MINOR of round 3 recorded, #2314; `docs/review-brief-codeqlfix.md` § 5).
- ⚠ C# UNCOMPILED: none (no C# file changed).
- Definition of done: no row of `docs/release-readiness.md` changed (V-19 stays as it is: the scanners are reports).
- Still owed: Damir dismisses 13 alerts (the list and texts: `docs/codeql-baseline.md` § "Batch codeqlfix"); question #2312.

## 1 · What this session did
| Item | Result | Evidence | DoD row |
|---|---|---|---|
| The work list | a twin scan of the base, not the 79 alerts of pull request 34: 136 JS rows, 116 in the file areas | `docs/codeql-baseline.md` § "Batch codeqlfix"; #2308 | — |
| The helper | `scripts/lib/strip-xml-comments.mjs`, a strip to a fixed point, proved against the query on one call site first | #2307 | — |
| The fixes | 104 rows in 41 files by pattern; every changed expression proved equal on the real inputs (the instrumented base run: 69 expressions, 881 values, 0 differ) | #2308, `docs/review-brief-codeqlfix.md` § 2 | — |
| T1 | the two (T) rows: a private `mkdtemp` folder, removed at the end; the runner 49 / 49 as planned | #2309 | — |
| The pin | `scripts/pins-codeqlfix/` (32 rows, 8 breaks) | #2310 | — |
| The record | 136 → 32 rows; 13 to dismiss with their texts; 18 outside rows with texts | #2311, #2312 | — |

## 2 · Walk
None: tooling only (no app file). The proof in GitHub is the CodeQL check of the pull request.

## 3 · Proposed next steps (the main chat decides)
Outcome: the CodeQL check of a pull request shows only the alerts the doc names as false.
1. Damir opens the pull request, reads the `codeql` and `redesign-ci` checks, dismisses the 13 (F) alerts, merges.
2. Question #2312 (the 18 outside rows): dismiss with O1 … O8 or a later tooling batch.
3. A later batch (Damir's ruling, #2313: not edited here): the fixed waits of `pins-mediagate/a-shell.mjs` (`sleep(1600)` before
   `W.executeUiCommand`; crashed 2 of the 7 full runs that reached it; alone 9 / 9, twice) and `pins-fixb4/a-slide4.mjs` (d)
   (900 ms; red once; alone 6 / 6); also seen once each: `pins-fixb1/f-scrollbar` (alone 7 / 7) and the inline `7b NO JUMP` row.
4. The round-3 MINOR (#2314): the comment at `scripts/pins-imgurl/a-handler-breaks.mjs:15` about a SIGTERM; and the round-3 NITs
   (brief § 5) — one small tooling batch can take them with item 3.

## 4 · Open questions and dials
| For | Question (with its options) | Blocks |
|---|---|---|
| Damir | #2312: the 18 (R) rows outside the file areas (build generators and tools) and `src/components/wallet-shell.js:284`: (a) dismiss with the texts O1 … O8 and W1 · (b) a later tooling batch (a byte-equal build of every shell for the generators) | the "only false alerts" goal for those files |

## 5 · Recorded, not changed
- Two edges no pin sees in the by-hand servers `lab-media` and `harness-seed57` (#2308).
- The strip is not a parser: CDATA and some html comment spellings can hide live text from a negative check; stated in the
  helper's head and in "For a new pin" (round 1, reader A).
- The round-3 NITs (brief § 5), not changed: the code is committed exactly as the last readers read it.
- `scripts/quality/gate-diff.mjs` counts `scripts/lib/**` as a check path: its report (CI, report only) will name
  `scripts/lib/strip-xml-comments.mjs` (round 1, reader B).
