# Handoff 2026-11-29 tourfix — the memory tour's log pull in parts; the triage of the 79 CodeQL alerts (WALK-READY)

File name: `docs/handoff-2026-11-29-tourfix.md`. Read this FIRST, then DECISIONS #2218–#2228. Number block of this session:
#2218–#2229 (used: #2218–#2228; #2229 stays empty) · lessons L357–L358 (used: both) · no packet. The main chat gives the next
block; it writes the next prompt.

## 0 · State
- Branch: `work/tourfix` @ the record commit (this file) · base: `redesign/frontend` @ `97fd1459` ("Merge pull request 35 from
  Rexoflex/work/freezeprep"), merged into the branch by one merge commit (`22af8a88`; the one conflict: the smoke registration
  line, both kept, freezeprep first) · push: made AFTER this commit, each commit read back through the GitHub API (#1546 (3)) ·
  pull request: Damir opens it with the compare link
  `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/tourfix?expand=1` (the title and the description to paste
  are in `claude/session-tourfix-status.md`; the session does not open it, #1546) · merge = Damir (a merge commit, #1505).
- CI (`redesign-ci`): not run at the time of this commit — it runs on the pull request that Damir opens; the main chat reads it.
- Smoke (cloud twin, Ixian-Core @ `097341a`, `npm ci` jsdom 29.1.1, .NET SDK 10.0.115, Node 22.23.5, pwsh 7.4.6,
  `TZ=America/Los_Angeles`, `--max-old-space-size=4608`): `smoke test CLEAN — 7819 pass` (0 failures) on the final code tree
  (= 7809 of `freezeprep` + 10 of `pins-tourfix/a-pull`; twice, after the round-2 and the round-3 fixes) · CSH `pass=1059 fail=0` (no C#) · both `--check` gates ✓ ·
  `size-check` PASS (app C# ±0, `src/**` ±0; R2 0, R5 0, R6 0).
- Baseline before the build (same twin, on `e2cc4ca9`): 7797 rows = 7796 pass + ONE load-timing row (`pins-fixb1/f-scrollbar`
  1c, "executeUiCommand is not a function"; that module alone 7 / 7 twice, the class of #1827 (4)) / the 2 KNOWN · CSH 1059.
  One run on the merged tree before the round-2 fixes had ONE timing row red (`pins-s4/chat` `#1147 (5)`, a 600 ms window
  probed at 615 ms; that module alone 15 / 15 twice); the final run had none.
- By-hand pins (pwsh 7.4.6, not in the smoke), on the final tree: `pins-tourfix/b-tour-run` 17 / 17 · `pins-tourfix/c-parser-run`
  10 / 10 · `pins-memtour/b-walk-run` 31 / 31 · `pins-memtour/c-parser-run` 60 / 60 · `pins-walktools/c-parser-run` 15 / 15 ·
  `pins-walktools/b-screens-run` ALL PASS · `pins-walktools2/b-coldwatch-run` 26 / 26.
- Review: #46 CLEAN at round 5 of 5 (MAJOR per round 4 · 1 · 4 · 1 · 0; code frozen after round 4) · brief
  `docs/review-brief-tourfix.md` § 5 (#2227) · models: lead Claude Opus; builders Claude Opus (the walk tool, the parser, the
  triage, the pins and re-base, three fix rounds); readers fresh and read-only at high effort: Claude Fable 5.2 (security only and
  `adb-walk.ps1`), Claude Opus (the parser and the pins; the documents).
- ⚠ C# UNCOMPILED: none (no C# file changed).
- Windows PowerShell 5.1: both scripts are ASCII, LF, no BOM; nothing ran on 5.1 in the cloud — walk card T-1 parses both.
- Definition of done: `docs/release-readiness.md` WK-MEMTOUR (OPEN — the walk is owed: `docs/walk-tourfix.md` T-3 / T-4).
- Still owed: the walk (Android only, no build); the answer to the CodeQL question (#2224); the gate-doc rows of § 4.

## 1 · What this session did
| Item | Result | Evidence | DoD row |
|---|---|---|---|
| A.1 mechanism | bionic's regex engine (built here from the AOSP sources, driven as toybox grep drives it): `$script:LogRe` = 5,101 states, about 6.5 ms per line matched or not; the old filter's time ≈ the app's line count × 6.5 ms | #2218; contract § 0; `/home/claude/scratch/tourfix/measure/` (not in the repo) | WK-MEMTOUR |
| A.2 the pull | the tour-only three-stage command (logcat to a 0600 phone file, `grep -a -F` of six literals, the same `grep -a -E` filter), each stage under the phone's `timeout -s 9 memTourPullSec` behind a `sh -c 'sleep 0.05; exec'` start (toybox's race); traps; the pre-flight rm; the fail-closed table, the FAILED line, the PC-side line check; parts every 8 opens (s1) and every 4 viewer opens (s2) | #2219–#2221; `scripts/device/adb-walk.ps1`, `a52s.json` | WK-MEMTOUR |
| A.3 the parser | parts read as one log; expected parts; a missing part = NO DATA and NOT VALID (an s2 part also withholds s3 and later); "Log pulls" table | #2222; `scripts/device/adb-walk-parse.ps1` | WK-MEMTOUR |
| A.4 / A.5 pins | new `pins-tourfix/a-pull` (smoke, 10 rows), `b-tour-run`, `c-parser-run`; the fake adb; ten old walk pins re-based; X1 … X17 applied | #2223 | — |
| A.6 walk | `docs/walk-tourfix.md` = the page "Spixi walk — tourfix" | #2225 | WK-MEMTOUR |
| B triage | 79 rows, 2 T · 72 R · 5 F, 69 old · 10 new; three options for Damir | #2224; `docs/codeql-baseline.md` | — |

## 2 · Walk
Sheet: `docs/walk-tourfix.md` = the page "Spixi walk — tourfix" (https://claude.ai/artifact/NZrGE4VPFpnr8pjd8b9e4y; 6 cards,
Android only, no build): T-0 the branch · T-1 the 5.1 parse · T-2 MEASURE (ten numbers to `_transfer\tourfix-measure.txt`) ·
T-3 the tour (the console to `tourfix-tour-console.txt`) · T-4 is it VALID (`tourfix-summary.md`) · T-5 the files. Result: owed.

## 3 · Proposed next steps (the main chat decides)
Outcome: one tour VALID on the A52s; the main chat reads T-2's numbers (which cause it was) and the per-pull rows.
1. The walk of this batch; with T-3 VALID, item `n-20261128-mem-tour-walk-step` can close by its rule.
2. Then the `imgurl` A / B (three tours per switch state, `-Compare`) and `memlean`.
3. Damir's answer to #2224; the dismissals or the fixes follow in a later batch (no `.github/**` change here).

## 4 · Open questions and owed rows
| For | Question / row | Blocks |
|---|---|---|
| Damir | #2224: the CodeQL options (1) fix (T), dismiss the rest (60) · (2) fix (T) and (R) (51 lines in 9 files) · (3) `paths-ignore` for the test scripts | the item `n-20261129-codeql-79-test-script-alerts` |
| next docs batch | `docs/security-handover-gate.md`: one section "Tour fix" — the new adb shape (the tour pull, whole-string match), the new rm shape, the two phone files (unfiltered lines on the phone only, 0600, a few seconds per pull, removed by the command, its traps, every fail path, the pre-flight and Restore-Phone; a lost link can leave them until the next run), the outputs (run.json `parts` / `pulls`, the "Log pulls" table: whole numbers and derived names only). Baseline: **no** (`adb-walk.ps1` does not exist at `0e85a4b8`) | nothing |

## 5 · Recorded, not changed
See `docs/review-brief-tourfix.md` § 5: P4-1 (MINOR, a pin gap on the first-name compare of a parts list; no number can be
wrong), and the NITs P4-2, P4-3, S4-1 to S4-3, S3-5, S2-3, W1-6, W1-7. The next batch that touches the parser adds the c3
variant of P4-1.

## 6 · Lessons (also in docs/lessons.md)
- L357 — a long ERE in the phone's toybox grep costs every state per byte: a fixed-string prefilter first, and bounded pulls.
- L358 — toybox `timeout` loses a fast child's exit code (start it as `sh -c 'sleep 0.05; exec …'`); a killed stage in a pipe is a silent cut (stages through files).

## 7 · Repo commands for Damir (PowerShell, one line at a time)
```
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/tourfix
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
```
No build: the walk uses the dev build of train 3 that is on the phone. Normal path (#1546): open the compare link of § 0, check
"base repository: Rexoflex/Spixi · base: redesign/frontend", and click "Create pull request" with the pasted title and description.
