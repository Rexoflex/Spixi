# Review brief — walkauto (#2376–#2385)

Work order for the #46 adversarial loop. Written before round 1; the verdict goes into § 5 when the loop closes (#660).
Session prompt: project doc `claude/session-walkauto-prompt.md` (rulings #2343, #2345 (3), #2346 — quoted there, not in the repo).
Contract: `docs/contract-walkauto.md`.

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| 1 | The walk script finds a Developer row of the card "Release flags (a change acts after a restart)" by its NAME in a screen read (`uiautomator dump`), sets it, restarts Spixi and proves the state by the app's own state line; a screenshot per card | `scripts/device/adb-walk.ps1` (the "batch walkauto" section, the allow-list, the head comment) | #2376–#2378 |
| 2 | ONE command (`-Plan <file>`) runs the automatic cards of a walk in order and writes ONE results file (`results.md` + the copy `_transfer\<batch>-auto-results.md`), stopping at the first fault; the built-in `-SelfTest` | the same file | #2379 |
| 3 | The walk-sheet template: the card kind "AUTO" and what may go into a plan; the count line of a compare card (A-CMP) searches the part before the sign (WALK #2344) | `docs/templates/walk-sheet.md` | #2380 |
| pins | the in-smoke source pin `a-auto` (13 keys) and the by-hand executing twin `b-auto-run` (62 cases, needs pwsh) on a fake adb that replays the two real screen reads of 2026-12-07 (the log box text replaced) | `scripts/pins-walkauto/**` | #2381 |
| re-base | the old walk pins that hold the script by hash or text | `scripts/pins-*/…` (list: contract § 2, row builder-d; DECISIONS #2382) | #2382 |

Not built, and why: no app file (the prompt: R1 app C# 0, `src/**` 0); no row of Account › Privacy and no send (ruling #2346 (1)); no `a52s.json` key (the flow uses only existing taps, swipes and timings).

## 2 · How to run
- Tree: the container twin of `work/walkauto` on `5b12266b` (working tree) · pipeline: none (no shell, no bundle) · smoke before: `smoke test CLEAN — 8181 pass` · CSH 1142 · Ixian-Core @097341a present · pwsh 7.4.6 at `/usr/local/bin/pwsh`.
- The pins: `node scripts/run-pins.mjs pins-walkauto/a-auto` · `node scripts/pins-walkauto/b-auto-run.mjs --pwsh pwsh` (about 15 minutes).
- Known failures: none.

## 3 · Auditor scopes (disjoint)
| Reader | Model | Scope | Focus |
|---|---|---|---|
| S | Claude Fable 5.2 | security only: the allow-list change (`Initialize-Allowlist`, `Test-ShellAllowed`, `Assert-AdbCommand`, `Test-UiPullTarget`, `Get-AutoPullCmd`, `$script:AutoRe`), the focus rule of the new screen read, what a screen read and a pulled log line can carry off the phone, where every file ends (phone, run folder, `_transfer`), the plan file as input (what a wrong or hostile plan can do), the model / package pins | exposure, a wider shape than intended, a path where a foreign window gets input or is read, a file that leaves the PC |
| C | Claude Opus | the auto mode's correctness: `adb-walk.ps1` "batch walkauto" section and the main block | the card mechanism, stop paths, the changed-rows report, exit codes, PowerShell 5.1 compatibility, the plan reader |
| P | Claude Opus | `scripts/pins-walkauto/**`, the re-based pins, `docs/templates/walk-sheet.md`, the records | does each pin fail when the behaviour breaks; fake adb fidelity to the real reads; the privacy of the fixtures; the template text |

## 4 · Non-negotiables and accepted dials
- Must hold: the standing safety rules of the script (one pinned package, the model check, the allow-list, no `input text`, no uninstall, no `pm clear`, no `run-as`, input and screen reads only with our activity in front, phone files only `/data/local/tmp/adbwalk-*`, the log pull filtered ON THE PHONE) · no new door into the app · no app file · no real log text committed.
- Accepted (do not re-open): scope = Developer rows + proof, no Privacy rows, no sends (#2346 (1)); one command for all automatic cards (#2346 (2)); no build waits for this batch (#2346 (3)).

## 5 · Verdict
**CLEAN at round 5** (the last permitted round): MAJOR per round **2 · 1 · 0 · 0 · 0**. Readers fresh and read-only at high effort,
three per round: S = Claude Fable 5.2 (security only), C = Claude Opus (correctness), P = Claude Opus (pins and records).

| Round | S | C | P | Fixed (fix lists in the session's scratch, summarised in `docs/contract-walkauto.md` § 6a) |
|---|---|---|---|---|
| 1 | 1 MAJOR · 4 MINOR · 11 NIT | 1 MAJOR · 4 MINOR · 4 NIT | 0 · 6 · 9 | the screen read's phone file world-readable (umask 0) → `umask 077; rm -f; uiautomator dump`; the hub marker never matched the real leaf Button (label + sub-line) → prefix; DND fail-closed; the tap band; safety WARNING; the row marked before the tap; the swipe x; the old transfer copy; pins for the transfer, the finally path, the box, no screen text |
| 2 | 0 · 2 · 5 | 1 MAJOR (conditional) · 4 · 6 | 0 · 4 · 6 | Ctrl+C of the piped command could kill the run before results.md → provisional results after every tap and pull, results before the restore; the still-swipe rule; the hub prefix without a space; DND per card; the screenshot rm; the swipe y check; the old-reads sweep |
| 3 | 0 · 2 · 4 | 0 · 2 · 6 | 0 · 2 · 5 | the provisional write moved before the focus check (tap at once after it); RESTORE FAILED line; the sweep skips links; the screenshot's focus check before the pull; temp + move writes; WebView scope |
| 4 | 0 · 1 (cond.) · 2 | 0 · 1 · 5 | 0 · 2 · 4 | hub markers / card titles in two WebViews = ambiguous; the entry only a clickable Button; a row tap needs both results files; retries; exit 1 with no final text; the `.tmp` leaf |
| 5 | 0 · 1 (cond.) · 4 | 0 · 0 · 5 | 0 · 1 · 6 | none in code (the last round): recorded below; doc corrections only (the template, this brief) |

**Recorded, not changed** (round 5; the code is committed exactly as the round-5 readers read it: `scripts/device/adb-walk.ps1`
sha256 `746429f0c822ba0894bdd0fb40fb5b27f7c24c5342a8032740af955e5f34e056`, `scripts/pins-walkauto/b-auto-run.mjs` `5325ee28…`; all 72
changed files of the tree match `r5` byte for byte except `docs/templates/walk-sheet.md` and this brief (doc corrections)):
- **S5-1 MINOR (conditional)** — a page of our own app drawn ABOVE the scoped WebView in the same read (e.g. an incoming call's ring page)
  is not seen by the in-view test, and the focus rule cannot see it (same package): an entry or row tap could land on it. Needs a call
  from a contact of the test account during the hub step AND a read that lists the covered WebView (not known: the only real read holds
  one WebView). Direction: refuse a tap point held by a later node outside the scoped WebView; log the count of top-level WebViews per
  read. Mitigation now: the template's "Before AUTO" says no contact of the test account calls during the run.
- **P5-1 MINOR** — no pin fails when the fail-closed `catch { $ok = $false; … }` of `Write-AutoProvisional` (`adb-walk.ps1:5799`) loses
  its `$ok = $false` (a reviewer's case with `_transfer` as a FILE proves the code is right today). Direction: hold the catch line in
  a-auto w13 `provGate` and add that twin case.
- NITs: S5-2 a one-time sheet on the hub (template now says open Account once); S5-3 the kept screenshot is not tied to the Developer
  page after a stray tap; S5-4 `Write-AutoFile` follows a link at `<name>.tmp`; S5-5 / C5 NIT-4 / P5 "outside scope": the head comment
  at `adb-walk.ps1:285-287` and the `Invoke-AutoTap` head (`:5462-5465`) still carry the older entry rule / gate text (the code is the
  stricter one); C5 NIT-1 the covered-by-scroller test scans every WebView's scrollers (fails closed); C5 NIT-2 a failed final copy
  leaves the provisional copy (FAIL side); C5 NIT-3 a re-run of a batch overwrites the console file and deletes an old provisional copy;
  C5 NIT-5 the STOP line could also name "the row is not a button"; P5 NIT-1 / NIT-2 two pin gaps of the stated source-text class;
  P5 NIT-3 / NIT-4 / NIT-5 stale pin notes.

Full smoke on the final tree: `smoke test CLEAN — 8194 pass` (= 8181 + 13; the run before it on the same code had one timing miss, `pins-fixb1/f-scrollbar`, green alone 2 / 2). By hand on the final tree: `b-auto-run: 62 / 62 ok` (reader P5);
the 13 in-smoke walk modules `RESULT pass=151 fail=0`.

## 5a · A change after CLEAN (#2385)
Pull request 41 (head `54810a65`): CodeQL found three new high alerts in this batch's test scripts — `scripts/pins-walkauto/a-auto.mjs:241`
(twice: the two replace calls escaped `[` and `]` but not a backslash) and `scripts/pins-walkauto/b-auto-run.mjs:809` (`/^am |uiautomator/`,
misleading precedence). Fixed in commit `68623e3`, nothing dismissed, `.github` untouched: one escape class `[\\[\]]` in a-auto and in
`fixtures/contract.mjs`; c37 = `startsWith('am ') || includes('uiautomator')` (a command that only contains uiautomator still counts).
`adb-walk.ps1` unchanged (`746429f0…`). Evidence: old = new on every sample and all 11 shapes; break (`]` out of the class) → a-auto w3 / w4
red; a-auto 13 / 13; `b-auto-run: 62 / 62 ok`; fresh read-only Claude Opus reader on `68623e3`: **CLEAN** (0 MAJOR · 0 MINOR · 2 NITs, no
change: the comments still say "[ and ] escaped"; a backslash dropped from the class leaves the pins green, as no shape holds one);
full smoke `smoke test CLEAN — 8194 pass`.
