# Review brief — tourfix (#2218–#2229)

File name: `docs/review-brief-tourfix.md`. Work order for the #46 adversarial loop (docs/process.md). Written BEFORE round 1.
The verdict is written back into § 5 when the loop closes (#660).

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| A.1 mechanism | The cause of the stop at the s1 log pull, measured in the cloud: bionic's regex engine (built from the AOSP sources, called as toybox grep calls it) compiles `$script:LogRe` to 5,101 states and costs about 6–7 ms per line, matched or not; the old filter's time ≈ the app's line count × 6.5 ms | `docs/contract-tourfix.md` § 0; `docs/walk-tourfix.md` "Reading the numbers"; card T-2 measures the phone | #2218 |
| A.2 the tour pull | The tour's pulls only: `Get-TourPullCmd` (three stages through phone files: `logcat -d --pid` → the fixed-string prefilter → the SAME `grep -E '<LogRe>'`; each stage under the phone's `timeout -s 9 <memTourPullSec>`; one answer line of nine whole numbers); the `p=` branch of `Test-ShellAllowed` (whole-string, ordinal); the new `rm -f` shape for the raw and candidate files; `Save-TourLog` and its fail-closed table (local limit 3 N + 20); the parts of s1 (every 8 opens) and s2 (every 4 viewer opens), each followed by `logcat -c`; run.json `partOpens`, `partViewer`, per state `parts`, `pulls`; three map keys | `scripts/device/adb-walk.ps1`, `scripts/device/a52s.json` | #2219–#2221 |
| A.3 the parser | A state's log = its parts then its own pull, read as one; the expected parts; a missing / wrong part = that state NO DATA and the tour NOT VALID; the "Log pulls" table; Test-SafeName admits the part names | `scripts/device/adb-walk-parse.ps1` | #2222 |
| A.4 / A.5 pins | New `pins-tourfix/a-pull` (smoke), `b-tour-run`, `c-parser-run` (by hand, pwsh); the fake adb learns the tour command; the old walk pins re-based; the one-line CodeQL fixes in the pin files that changed anyway | `scripts/pins-tourfix/**`, `scripts/pins-memtour/**`, `scripts/pins-walktools/**`, `scripts/pins-walktools2/**`, `scripts/pins-perfb1toggle/b-walk.mjs`, `scripts/pins-photo1a/c-walk.mjs`, `scripts/pins-fixb3/c-walk.mjs`, `scripts/pins-filewalk/b-walk-steps.mjs`, one line of `scripts/smoke-test.mjs` | #2223 |
| A.6 walk | `docs/walk-tourfix.md` = the page "Spixi walk — tourfix" (T-0 … T-5, Android only, no build) | `docs/walk-tourfix.md` | #2225 |
| B triage | One row per alert of the 79 of pull request 34, the reason texts, the three options for Damir | `docs/codeql-baseline.md` (new section at the end) | #2224 |

Not built, and why: no app line (scope); no change of `.github/**` and no dismissal (Damir's call); no change of `scripts/smoke-test.mjs` beyond one registration line (other sessions change it now); the gate-doc rows of the new adb shape are owed to the next docs batch (the gate doc is outside this batch's file areas).

## 2 · How to run
- Tree: the cloud twin of `work/tourfix` · range `origin/redesign/frontend..HEAD`. Round 1 read the branch on the base `e2cc4ca9`; from round 2 the branch holds the merge of `redesign/frontend` @ `97fd1459` (pull request 35, `freezeprep`), so the range is the batch as it will land.
- Pipeline: none (no shell, CSS, string or C# change). Smoke before the build, on `e2cc4ca9`: `BASELINE OK 7797 / the 2 KNOWN` (one load-timing row red in the full run, its module alone 7 / 7, the class of #1827 (4)) · CSH 1059 · Ixian-Core @ `097341a` present · pwsh 7.4.6 present (the by-hand runners run here).
- After the merge of `97fd1459` the smoke has no KNOWN set (#2210): a clean run prints `smoke test CLEAN — <n> pass`; expected for this branch: 7809 of `freezeprep` + 10 of `pins-tourfix/a-pull` = 7819.

## 3 · Readers (fresh, read-only, high effort; disjoint)
| Reader | Model | Scope | Focus |
|---|---|---|---|
| S | Claude Fable 5.2 | the whole diff, security only | what can leave the phone (the three stages, the prefilter can only drop lines, the raw / candidate files never pullable, removed on every path, `Restore-Phone`); the `p=` branch cannot admit any other command; the new `rm` shape; what reaches run.json, summary.md, the console and walk.log (only fixed words and whole numbers); the T-2 card's by-hand commands (what leaves the phone, what they write on the PC) |
| W | Claude Fable 5.2 | `scripts/device/adb-walk.ps1`, `a52s.json` (the log pull: the file where an error costs most) | correctness of the pull against `docs/contract-tourfix.md` § 2–5: every fail-closed path (a part or a final pull that fails ends the tour, the phone files go, the finally restores the phone), the local limit is strictly above the phone's worst case, the parts sit only at quiet points, the answer parse, Windows PowerShell 5.1 |
| P | Claude Opus | `scripts/device/adb-walk-parse.ps1` and every pin of § 1 A.4 / A.5 | the joined log counts each line once, the expected parts, NO DATA and NOT VALID on a missing part, old runs byte-identical, the VALID rules unchanged; each new pin key fails under its deliberate break; each re-based old pin admits exactly this batch's additions and every old break stays red; the X fixes keep the pattern text |
| D | Claude Opus | `docs/codeql-baseline.md` (new section), `docs/walk-tourfix.md`, `docs/contract-tourfix.md`, the record files | the triage rows against `git show e2cc4ca9:<file>` (sample at least 15 rows, all 12 shell rows, the 3 tmp / race rows; old / new by `git blame` and `git merge-base --is-ancestor`); the options' counts; the walk commands run in Windows PowerShell 5.1 as written (quoting through `adb shell`, no placeholder, the three WALK #2163 rules); the records match the tree |

A source-text pin states its limits in its first version; a gap of the stated class is a NIT, not a MAJOR (#1735, #1746).

## 4 · Non-negotiables and accepted dials
- Must hold: **the log is filtered ON THE PHONE and only the filtered file is pulled** (no raw log line leaves the phone; none in a doc, a fixture or the chat) · the allowlist stays exact (a new shell command shape = a new allowlist line with its pin and its break) · every fail-closed path of the tour stays (a pid change, a failed read, a failed gate, the restore of `stay_on_while_plugged_in` in `finally`) · no app file changed · `Tour: VALID` rules unchanged · ASCII, no BOM, the Windows PowerShell 5.1 subset.
- Accepted (do not re-open): #2164 (3) this batch · #2077 the scanners are reports, the CodeQL result check is not required · #1979 (2) the walk-debt rule. The lines a part loses (written between its read and its `logcat -c`, at a quiet point) — contract § 4.

## 5 · Verdict
**CLEAN at round 5 of 5** (code frozen after round 4; round 5 read the round-4 doc fixes). MAJOR per round: r1 4 · r2 1 · r3 4 · r4 1 · r5 0.
Readers, fresh and read-only, high effort: Claude Fable 5.2 for the security-only pass and for `scripts/device/adb-walk.ps1`
(S r1, W r1, S2, S3, S4); Claude Opus for the parser and the pins (P r1, P2, P3, P4) and for the documents (D r1, D2, D3, D4, D5).

| Round | Readers | Verdicts | MAJOR found (all fixed) |
|---|---|---|---|
| 1 | S (Fable), W (Fable), P, D | S NOT CLEAN (0 · 2 · 2), W CLEAN (0 · 1 · 6), P NOT CLEAN (1 · 2 · 3), D NOT CLEAN (2 · 5 · 5) | the toybox `timeout` race (the lead's measurement from reader S's note: 96 / 118 of 200 wrong exits, the wrapped form 0 / 200); P1-1 a failed s2 part did not withhold s3 and later; D1-1 the triage said "not applied" for X1 … X17; D1-2 the contract claimed a gate-doc record |
| 2 | S2 (Fable), P2, D2 | S2 0 · 1 · 3, P2 0 · 2 · 2, D2 1 · 6 · 6 | D2-1 card T-2 read a hang of the OLD filter as cause (c) and lost the values on Ctrl+C |
| 3 | S3 (Fable), P3, D3 | S3 CLEAN (0 · 1 · 4), P3 1 · 1 · 2, D3 3 · 2 · 4 | P3-1 no pin caught a break of the one-part path; D3-1 to D3-3 stale counts and a stale command sketch in rows #2219 / #2223 |
| 4 | S4 (Fable), P4, D4 | S4 CLEAN (0 · 0 · 3), P4 0 · 1 · 2, D4 1 · 1 · 4 | D4-1 card T-2 did not set the tour's 16 MB log buffer |
| 5 | D5 | D5 CLEAN (0 · 0 · 4; the four NITs applied in the record commit) | — |

Fixed in the loop (besides the MAJORs): `umask 077` and the EXIT / `HUP PIPE` traps for the phone files, the pre-flight rm of
the three files, the FAILED line, the consistency rule, `grep -a` on both stages and the PC-side line check (toybox's binary check
on a file, S2-1), an unreadable pulled file fails closed (S3-1), the recovery kind on every fail path, the parser's `-Flags`
reading of parts, the file list, and the pins and doc texts the readers named.

**Recorded, not changed (code frozen after round 4; each with its reason):**
- P4-1 (MINOR): a one-token break of the loop header that compares a `parts` list's FIRST name with the plan (`adb-walk-parse.ps1`
  Get-TourPartPlan) is caught by no behaviour pin (only the whole-file hashes). No number can be wrong: the parser reads the
  DERIVED names, never the run.json names; only the "not the expected parts" reason for a hand-edited list would be lost. The next
  batch that touches the parser adds a c3 variant with a wrong first name and holds the header line in a-pull p9.
- P4-2 (NIT): `OwnOk` is held where it is read, not where it is set (a false "missing" file-list line in a run with two broken
  files; no verdict or row changes). P4-3 (NIT): the s4t parts branch is not run by a pin (the walk never writes parts for s4t).
- S4-1 (NIT): `umask 077` makes 0600 only the files the command creates; a filtered log file left 0666 by an old step's pull
  keeps its mode (filtered lines only, the same class as the old pull's file, which was always 0666). S4-2 (NIT): a pulled file
  that another program holds may also not be removable (`local file not deleted`; no walk or parser path reads it). S4-3 (NIT): a
  Ctrl+C in the milliseconds between the pull and the line check leaves an unchecked file that run.json does not name.
- S3-5 (NIT): `p=0<pid>` is accepted as its own exact string (the same pid class as the old `Get-LogPullCmd` rule; the walk
  builds the command only from `pidof`). S2-3 (NIT): nothing relies on the shell's exit status after a signal (mksh exits 0).
- W1-6 (NIT): the first s2 part (the open, the swipes, 4 viewer opens) is the largest unit; `memTourPullSec` is its dial (the walk
  sheet says so). W1-7 (NIT): a wall-clock step back during a pull ends the tour (`phone clock not readable`).
- D3-7's option to measure the new filter first: done. The gate-doc section of the new adb shape and the phone files: owed to the
  next docs batch (handoff § 4).
