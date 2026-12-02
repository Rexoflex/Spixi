# Contract — batch `tourfix` (the memory tour's log pull; the CodeQL triage report)

Batch `tourfix` · branch `work/tourfix` from `redesign/frontend` @ `e2cc4ca9` · DECISIONS #2218–#2229 · lessons L357–L358 · no
packet. Lead Claude Opus. Builders Claude Opus at high effort. Readers (#46) fresh and read-only: Claude Fable 5.2 for the
security-only pass and for `scripts/device/adb-walk.ps1` (the log pull: what leaves the phone), Claude Opus for every other
reader. Agents run only their own pin modules and never the full smoke; they never commit.

## 0 · The finding and the mechanism (item A.1; the numbers: this section and `docs/walk-tourfix.md` "Reading the numbers")
Damir's run `20261129-1141` (WALK #2163): s1 did 30 chat opens and 3 reads; then `Save-Log` ran
`logcat -d --pid=<pid> -v threadtime -s DOTNET:I | grep -E '<$script:LogRe>' > /data/local/tmp/adbwalk-log.txt` through
`Invoke-Shell` with its default 60 s and hit `TIMEOUT after 60 s` (s0: 2,656 ms). The phone's `grep` is toybox; it calls
`regexec(..., 1, &m, ...)` (one match slot, no back-reference), so bionic's NetBSD engine (`engine.c` `fast()` / `slow()`)
walks the WHOLE compiled program for every input byte, matched or not. `$script:LogRe` has nested bounded repeats
(`{1,40}( [a-z0-9_.=-]{1,40}){0,15}`), so the program is large. **Measured in the cloud** (bionic's regex sources built
unchanged, toybox's call shape, a SYNTHETIC 40,000-line log): the program has **5,101 states**; the engine takes about
**6.1 ms for a line that does not match and 7.4 ms for a line that matches** (29.6 µs per byte over the whole log); the
old filter took 248 s for 8.4 MB where GNU grep takes 0.024 s; toybox's fixed-string scan takes 0.9 µs per line. So the
filter's time ≈ the app's line count × about 6.5 ms (on this x86 core): 60 s ≈ 9,000 lines. The prefilter of I1 cuts the
lines that reach the engine to the candidates (16 % of this synthetic log; the share on the phone is measured by T-2 and by
each tour pull); with `-a` on both greps the pulled file is byte-identical to the old pipe's (`cmp`, § 2: also for a NUL or a bad UTF-8
byte in the first 256 bytes of the raw or the candidate file). The candidates still cost about 7 ms each, so the parts (I3) stay
needed. What this does NOT prove: the phone's absolute speed (another CPU, the Samsung build of toybox and bionic), the
real line count of 30 chat opens, and whether `logcat -d` itself ended — card T-2 and the numbers of every tour pull
(I2) measure those.

## 1 · What changes (file ownership)
| Owner | Files | Item |
|---|---|---|
| Builder W (Opus) | `scripts/device/adb-walk.ps1`, `scripts/device/a52s.json` | A.2 |
| Builder P (Opus) | `scripts/device/adb-walk-parse.ps1` | A.3 |
| Builder T (Opus), after W and P | `scripts/pins-tourfix/**` (new), `scripts/pins-memtour/**`, the re-based old walk pins (named in § 7), ONE registration line in `scripts/smoke-test.mjs` | A.4, A.5 |
| Builder B (Opus) | `docs/codeql-baseline.md` (a new section only) | B |
| Lead | `docs/contract-tourfix.md`, `docs/walk-tourfix.md`, `docs/review-brief-tourfix.md`, the record files | A.1, A.6, export |

Not touched: every app file (`Spixi/**`, `src/**`, the built shells), the rest of `scripts/smoke-test.mjs`,
`scripts/pins-freezeprep/**`, `scripts/pins-perflean/d-package.mjs`, `scripts/smoke-packaged.mjs`, `scripts/quality/**`,
`scripts/pins-s1proof/**`, `.github/**`.

## 2 · I1 — the tour pull command (adb-walk.ps1)
The tour's pulls (every `Invoke-MemTourPull`) use a NEW tour-only command; `Save-Log`, `Get-LogPullCmd`, `$script:LogRe`,
`$script:LogPullPrefix` / `Suffix` and every old step stay byte-identical. One line, built by `Get-TourPullCmd([string]$ProcId)`
from constants, the validated pid and `$script:Tm['memTourPullSec']` (= N):

```
p=<pid>; umask 077; trap 'rm -f /data/local/tmp/adbwalk-raw.txt /data/local/tmp/adbwalk-cand.txt' EXIT; trap 'exit 129' HUP PIPE; t0=$(date +%s%N); timeout -s 9 <N> sh -c 'sleep 0.05; exec "$0" "$@"' logcat -d --pid=$p -v threadtime -s DOTNET:I > /data/local/tmp/adbwalk-raw.txt; a=$?; t1=$(date +%s%N); timeout -s 9 <N> sh -c 'sleep 0.05; exec "$0" "$@"' grep -a -F -e '[P1]' -e '[CDPERF]' -e 'Starting Spixi ' -e 'Network client connected to ' -e 'Received Hello: Node version ' -e '[FLAGS] warmidle=' /data/local/tmp/adbwalk-raw.txt > /data/local/tmp/adbwalk-cand.txt; b=$?; t2=$(date +%s%N); timeout -s 9 <N> sh -c 'sleep 0.05; exec "$0" "$@"' grep -a -E '<$script:LogRe>' /data/local/tmp/adbwalk-cand.txt > /data/local/tmp/adbwalk-log.txt; c=$?; t3=$(date +%s%N); r=$(wc -l < /data/local/tmp/adbwalk-raw.txt); k=$(wc -l < /data/local/tmp/adbwalk-cand.txt); rm -f /data/local/tmp/adbwalk-raw.txt /data/local/tmp/adbwalk-cand.txt; echo tourpull $a $b $c $r $k $t0 $t1 $t2 $t3
```
(`<pid>` and `<N>` are the two values; everything else is literal, the `$script:LogRe` text inserted unchanged; the stage wrap is
`$script:TourStageWrap`.)
- **Why each stage runs as `sh -c 'sleep 0.05; exec "$0" "$@"' <command> <args>` (the race):** toybox `timeout` (0.8.9,
  `toys/other/timeout.c`) gives a wrong exit code when its child ends before its SIGCHLD handler is set (`handler` →
  `siglongjmp`). Measured in the cloud (toybox 0.8.9, mksh): plain `timeout` lost the exit code in 70 to 150 of 200 runs, by load
  (`timeout -s 9 45 true`, `timeout -s 9 45 grep -F -e '[P1]' <2-line file>`; the numbers differ between runs); the wrapped form in 0
  of 200. The short sleep lets the handler be set first; `exec`
  keeps the pid, so the kill of a stage still reaches the command itself (137). The whole command: 0 wrong of 450 runs on tiny
  inputs (a match; no candidate; a candidate with no match); a stage that runs longer than N gives 137 for that stage in 60 of 60.
- **Why `umask 077`:** adbd starts the shell with umask 0, so a redirect makes a 0666 file in `/data/local/tmp`, readable by any app
  that knows the name. With the umask the raw, candidate and log files are 0600 (measured: 600).
- **Why the two traps:** adbd sends SIGHUP to the shell when the link ends; then the command's own `rm -f` never runs. The HUP / PIPE trap
  exits (SIGPIPE too: a shell whose output pipe is gone), and the EXIT trap removes the raw and candidate files (measured with mksh: SIGHUP
  to the shell or to its process group during stage 1, 10 of 10 runs: both files gone, no answer line; without the traps the raw file
  stays, 3 of 3; SIGPIPE to the shell during stage 1: 5 of 5 both files gone with `HUP PIPE`, 0 of 5 with `HUP` alone). The shell runs the
  trap when the running stage has ended (a SIGHUP to the shell alone: about 2.4 s later, when the 3 s stage 1 of the test ended; at most N
  s). The answer line of a normal run is unchanged (the trap writes nothing). Nothing relies on the shell's exit status after a signal
  (mksh with the EXIT trap exits 0 after `exit 129`, measured); the walk sees only that no answer line came (`answer not readable` or the
  local timeout).
- **What leaves the phone is unchanged, on two conditions:** (1) `-a` on both greps. Toybox `grep` (`toys/posix/grep.c`) checks the
  first 256 bytes of an input it can seek (a FILE, not the old pull's pipe); a NUL or a bad UTF-8 byte there turns each matching line into
  `Binary file <name> matches`. With `-a` there is no such check, so the last stage is the old filter on a SUBSET of the app's lines and
  writes only lines that the old filter passes; a toybox without `-a` exits 2 (`prefilter exit 2`, fail closed). Measured in the cloud
  (toybox 0.8.9, mksh; logcat replaced by `cat` of the input): for a valid input, a bad byte or a NUL in the first 256 bytes of the raw
  file, and a bad byte or a NUL in the first candidate line, the pulled file equals the old pipe's (`cmp`, 5 of 5); without `-a` the
  raw cases gave `tourpull 0 0 1 …` with 0 lines pulled and the candidate cases 51 `Binary file …-cand.txt matches` lines. (2) The
  PC-side line check (§ 3): every pulled line must pass `$script:LogRe` as a .NET regex, else the tour ends. The prefilter can only DROP
  lines: every branch of `$script:LogRe` requires one of the six literals in the message (`[P1] ` / `[CDPERF] ` via
  `\[(P1|CDPERF)\]`, `Starting Spixi `, `Network client connected to `, `Received Hello: Node version `, `[FLAGS] warmidle=`), so no
  line that the old filter passes is dropped. The raw and candidate files hold unfiltered lines on the phone only, mode 0600, for the time of
  the command: removed inside it, by its EXIT trap (also after a SIGHUP), on every fail path, in the pre-flight and in Restore-Phone;
  they are never in `$script:PhoneFiles` (never pullable). `/data/local/tmp` belongs to the shell user; the raw lines are the app's own
  lines that are in the phone's log buffer already.
- **Why three stages through files and not one pipe:** each stage's own exit code is seen (`a`, `b`, `c`); in a pipe a stage
  that `timeout` killed leaves the next stage a short input and an exit of 0 (a silent cut). `timeout -s 9 N` kills a stage
  that runs longer than N s ON THE PHONE (toybox `timeout`: exit 137 for signal 9, 124 otherwise, 125 / 126 / 127 for its own
  errors / a missing command).
- **The answer:** stdout is exactly one line `tourpull a b c r k t0 t1 t2 t3` (nine whole numbers). The walk keeps only these
  numbers (r = the app's lines on the phone, k = the candidates; t = nanoseconds of the phone clock).
- **Allowlist (Test-ShellAllowed):** a new branch BEFORE the `|` rule: a command that starts with `p=` must match
  `^p=([0-9]{1,9}); ` and be ordinal-equal to `Get-TourPullCmd $Matches[1]`; anything else that starts with `p=` is refused.
  `Get-TourPullCmd` returns '' (never equal) when `memTourPullSec` is not a whole number in its range.
- **New allowlist line (cleanup):** `'^rm -f /data/local/tmp/adbwalk-(raw|cand)\.txt\z'`. Restore-Phone gets one more
  `try { [void](Invoke-Shell ('rm -f ' + $script:PhoneRaw)) } catch { }` and the same for `$script:PhoneCand`; Invoke-Preflight sends
  the `rm -f` of `$script:PhoneLog` and the same two lines right after `Invoke-PendingRestore` (every run, once the phone is known;
  the result is not read): files that a run left when its link ended before the trap ran (the filtered log too).

## 3 · I2 — `Save-TourLog` (adb-walk.ps1, new; `Invoke-MemTourPull` calls it in place of `Save-Log`)
Same start as `Save-Log` (local file must not exist; `pidof` → exactly one pid, else an empty local file and the note;
`$script:LastPullPid`). Then `Invoke-Shell (Get-TourPullCmd $pid) <L>` with L = 3 × N + 20 (strictly longer than the phone's
worst case 3 × N, so at a local timeout every stage on the phone has ended by its own `timeout`).
Fail closed, in this order, each = Stop-TourLog: ONE console + walk.log line (Write-TourFail, fixed words and whole numbers only)
`  mem-tour <state> <part>: FAILED (<reason>)`, plus, once the answer is parsed, `; exits <a> <b> <c>, <r> lines on the phone, <k>
candidates` and, when the phone clock rose, `, logcat <ms> ms, prefilter <ms> ms, filter <ms> ms`; then remove the three phone files
(`rm -f` log; `rm -f` raw; `rm -f` cand), then throw `ADBWALK-REP: <state> <part>: the filtered log write failed (<reason>): the tour
ends`. (The FAILED line reaches the console and walk.log also when an earlier note of the state fills the 120 characters of its note.)
| Case | reason |
|---|---|
| no command (the pid or N not accepted by `Get-TourPullCmd`; the first Stop-TourLog) | `no pull command` |
| local timeout | `no answer in <L> s` |
| adb's own exit ≠ 0, or stdout not exactly one line matching `^tourpull ([0-9]{1,3}) ([0-9]{1,3}) ([0-9]{1,3}) ([0-9]{1,9}) ([0-9]{1,9}) ([0-9]{1,20}) ([0-9]{1,20}) ([0-9]{1,20}) ([0-9]{1,20})\z` | `answer not readable` |
| a = 127 | `the phone has no timeout command` |
| a = 124 or 137 | `logcat did not end in <N> s` |
| a ≠ 0 | `logcat exit <a>` |
| b or c = 124 or 137 | `the prefilter did not end in <N> s` / `the filter did not end in <N> s` |
| b ∉ {0,1} / c ∉ {0,1} | `prefilter exit <b>` / `filter exit <c>` |
| b = 1 and c = 0 | `filter matched with no candidate` |
| t not rising (t0 ≤ t1 ≤ t2 ≤ t3) | `phone clock not readable` |
| k > r, or b = 0 not exactly when k ≥ 1 | `answer not consistent` |
| after the pull: the pulled line count > k, or c = 0 not exactly when it is ≥ 1 (the local file is removed first) | `answer not consistent[, local file not deleted]` |
| after the pull, the PC-side line check: a pulled line (the text before its LF) that `[regex]::IsMatch(<line>, $script:LogRe)` refuses (for example `Binary file … matches`), or a last line without its LF (the same `if` as the row above; the local file is removed first) | `answer not consistent[, local file not deleted]` |
| after the pull: the pulled file cannot be read on the PC (an exception of the read or of the line check, for example a sharing violation on Windows: the `try` around both counts it as one refused line; the same `if`, the local file is removed first) | `answer not consistent[, local file not deleted]` |
`<part>` = `part <k>` for a part, `open pull` for `android-walk-mem-tour-s2-open.txt`, `final pull` for the state's last pull.
Then the existing pull (`adb pull` of `$script:PhoneLog`, 120 s) and `rm -f` of it, as `Save-Log` does. A failed pull = the local file
removed, the FAILED line with the reason `log pull failed[ timeout][, local file not deleted]`, then the throw `ADBWALK-REP: <state>
<part>: log pull failed[ timeout][, local file not deleted]: the tour ends`. After a failed tour pull the walk only brings the app to the front (recovery
`front`), except for the s2 pulls in the photo chat (the open pull and the parts: recovery `ui`, one bounded BACK). Write-TourFail
sets the kind BEFORE it writes the FAILED line, so a failed log write cannot leave a stale kind.
The two throws on the part path that are not a Stop-TourLog set the recovery kind by the same rule first: the `exists already` throw
of Save-TourLog, and a failed `logcat -c` after a part (Invoke-MemTourPart; after a good `logcat -c` the kind of the state is back).
On success: one entry in the state's `pulls` list (I4) and one console + walk-log line
`  mem-tour <state> <part>: <r> lines on the phone, <k> candidates, <n> pulled; logcat <ms> ms, prefilter <ms> ms, filter <ms> ms`.

## 4 · I3 — the parts (adb-walk.ps1)
A part = `Save-TourLog` of `android-walk-mem-tour-<state>-p<k>.txt`, then `logcat -c` (Invoke-ShellReq). Only at a quiet
point (no input is in flight; the last BACK settled):
- s1: after open k when `k % memTourPartOpens -eq 0` and `k -lt asked` (after `backSettleMs`, or after the recovery of a failed
  check). 30 opens, 8 per part → parts after opens 8, 16, 24, then the final pull.
- s2: in `Invoke-MemTourViewer`, after viewer open i succeeded (the close line seen, BACK settled), when
  `i % memTourPartViewer -eq 0` and `i -lt asked`. 10 opens, 4 per part → parts after opens 4 and 8. The open pull stays a
  pull WITHOUT `logcat -c` (so the parser's page-request rule is unchanged: loadmore of all s2 logs − loadmore of the open pull).
  No part inside `Invoke-MemTourTop` (its counts need an uncleared log).
- s0, s3, s4, s5: no part (short states).
- A failed part = the throw of I2 (the state is an error, the tour ends, the `finally` restores the phone).
Lines that the app writes between the snapshot of a part and its `logcat -c` are lost (seconds at a quiet point; the dev
line and every gate line are written outside that window). Recorded in the walk sheet; the gate-doc row is owed to the next docs batch (review brief § 1).

## 5 · I4 — run.json and a52s.json
- `memTour` gets `partOpens` and `partViewer` (the two keys used; whole numbers) after `tap`.
- A state gets `parts` (the part file names in order; written only when ≥ 1) and `pulls` (one object per tour pull of that
  state, in order: `file`, `phoneLines` = r, `candidates` = k, `lines` (the pulled file's line count), `logcatMs`,
  `prefilterMs`, `filterMs` (whole ms from the phone clock)).
- `a52s.json` timing: `memTourPullSec` 45 (range 5..300), `memTourPartOpens` 8 (1..50), `memTourPartViewer` 4 (1..20); all three
  in `$script:MemTourKeys` (absent = the step is a gap; outside the range = a usage error when mem-tour is named).
- `Get-MemTourEstimateSec` adds the parts (about 5 s each).

## 6 · I5 — the parser (adb-walk-parse.ps1)
- A state's log = its parts in order, then its own pull, read as ONE log (each `Read-TourLog`, the `Msgs` joined). Each line
  counts once: a part is followed by `logcat -c`, so two files never hold the same line.
- Expected parts: s1 = `floor((s1.asked − 1) / partOpens)`; s2 = `floor(min(s2.viewerOpened, s2.viewerAsked − 1) / partViewer)`;
  every other state 0. A run.json without `partOpens` / `partViewer` (a run of the memtour build) expects 0 parts everywhere
  (the old runs parse byte for byte as before).
- `parts` must equal exactly the list `android-walk-mem-tour-<state>-p1.txt … -p<n>.txt` of the expected n; else, or when a part
  file is missing / too large / unreadable: that state is NO DATA (its metric rows "no data", the reason `<state>: log part
  <k> missing` / `<state>: the log parts are not the expected parts (<got> of <n>)`) and the tour NOT VALID (the reason is in
  the reasons list). `Tour: VALID` rules otherwise unchanged. A part failure of s2 also leaves gate S2 not proven: s3 and every later
  state are withheld (their metric rows "not valid") with that reason.
- The file list of summary.md names a state's part files only when all its parts were read.
- `-Flags`: `Get-TourFlagsDiffer` reads the part files of the derived names (`Get-TourPartPlan`), also when the run.json parts list is
  wrong, before the state's own pull; a differing `[FLAGS]` line in a part = exit 4. Limit: with part keys that are not readable
  (`partOpens` / `partViewer` absent alone or not a whole number ≥ 1) the plan has no names, so `-Flags` reads no part file; the tour is
  NOT VALID then anyway, and the walk always writes both keys.
- `Test-SafeName` / the file list admit `android-walk-mem-tour-(s1|s2)-p[1-9][0-9]?\.txt`.
- summary.md: under the tour table, a table "Log pulls" (state, file, lines on the phone, candidates, pulled lines, logcat ms,
  prefilter ms, filter ms) from `pulls` (whole numbers only; a value that is not a whole number 0..1e12 = "not readable").
  summary.csv unchanged.

## 7 · Pins (A.4) — every new path with a deliberate break that goes red for exactly its reason (#802)
`scripts/pins-tourfix/a-pull.mjs` (smoke): the exact text of `Get-TourPullCmd` for a fixed pid and N (whole string: the umask,
the two traps, the wrap of each stage); the allowlist branch accepts it and refuses near misses (another pid in the body, another
N, a `p=` command with a tail, `p=1; rm -rf /`, a changed RE, the umask or a trap dropped or changed, a stage not wrapped);
`$script:LogRe` and the old pull byte-identical; the six literals cover every branch of `$script:LogRe` (a structural check of the
required literal run of each branch, and a JS property test over generated lines of every branch) and the raw / cand paths are not
pullable; the new rm line accepts exactly the two names; the pre-flight rm; the FAILED line; the fail table with the consistency
rule. `scripts/pins-tourfix/b-tour-run.mjs` (by hand, pwsh + the memtour fake adb taught the new command): a VALID tour with 3 + 2
parts; a part that times out on the phone (a = 137) ends the tour in s1 with a note that names the part, the FAILED line, the three
phone files removed, `stay_on_while_plugged_in` restored; a = 127; an unreadable answer; b = 1 and c = 0; a local timeout; a failed
adb pull; k > r; c = 0 with an empty pulled log; a = 137 after an earlier note of the state (the FAILED line in the console and in
walk.log); the PC-side line check (a pulled line that `$script:LogRe` refuses, and a binary-check answer `Binary file … matches`:
`answer not consistent`, the local file removed, the tour ends); a toybox without `-a` (`prefilter exit 2`); NUL lines with `-a` (VALID); a pulled file that cannot be read on the PC. `scripts/pins-tourfix/c-parser-run.mjs` (by hand, pwsh): parts counted once (viewer opens over parts); a missing part
file, or one over 4 MB → that state NO DATA, NOT VALID; a missing s2 part → s3 and later withheld; a wrong parts list → NO DATA; an old run without
parts → byte-identical; a differing `[FLAGS]` line in a part → exit 4 (also with a wrong parts list); `-Compare` of two split runs
= of the two unsplit runs; one part key alone or a key not a whole number ≥ 1 → `memTour part keys not readable`; the `− 1` of
each formula; one expected part.
Re-based (every old break stays red; exactly the files this batch changes): `pins-memtour/b-walk.mjs`, `b-walk-run.mjs`,
`c-parser.mjs`, `fixtures/b/fake-adb.mjs` (and its new `scenario-tour-*.json`), `pins-walktools/b-screens.mjs`,
`pins-walktools/c-parser.mjs`, `pins-walktools2/b-coldwatch.mjs`, `pins-walktools2/c-home-sets.mjs`,
`pins-perfb1toggle/b-walk.mjs`, `pins-photo1a/c-walk.mjs`, `pins-fixb3/c-walk.mjs`, `pins-filewalk/b-walk-steps.mjs`.

## 8 · Stage 2 (R4)
Nothing of this batch is deleted in stage 2: it is developer tooling under `scripts/` (no app line).
