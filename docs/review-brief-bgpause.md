# Review brief — bgpause (#2361–#2375)

Work order for the #46 adversarial loop (`docs/process.md`). Written BEFORE round 1. The verdict goes into § 5.

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| 1 — the network pause (the ONE risky thing, #1972 (3)) | Android only, behind its own switch `NetPauseFlags.Pause` (`flagNetPause`, **default OFF**, ON only by its Developer row with Developer mode on). 10 s (`NetPauseRules.WaitMs`) after the activity's `OnPause` — or after a process start with no activity (a push) — with no call set up or active and no file transfer active: both presence-request gates of `CoreConfig` saved and set to `int.MaxValue`, then `NetworkClientManager.pause()` and `StreamClientManager.pause()`. Each 10 s while paused: a socket that came back is paused again (the sweep); a call or a transfer found while paused undoes the pause. `OnResume`: FIRST the thaw rule (due but not run → pause, then undo), THEN the undo (both managers, both gates, each step in its own try), then the old calls in their old order. Not `NetworkUtils.isolate()`, no processor stop, the bodies of `Node.pause/resume/stop` unchanged, no Core line. | NEW `Spixi/Utils/NetPauseRules.cs` (the rules + the driver over `INetPauseEffects`, pure), NEW `Spixi/Platforms/Android/NetPauseAndroid.cs` (the effects: `SystemClock.ElapsedRealtime`, ONE `System.Threading.Timer`, the VoIP read, the transfer read, the four Core calls, the two gates, the dev log), `Spixi/MauiProgram.cs` (four guarded lines: `OnCreate`, `OnResume`, `OnPause`, a new `OnApplicationCreate`), `Spixi/Data/TransferManager.cs` (one field, one stamp in `sendFileData`, `lastTransferActivity()`), `Spixi/Utils/SpixiFlags.cs` (block `NetPauseFlags`) | #2361, #2363, #2364 |
| 1 — its Developer row | Row `netpause` in `SwitchRowRules.Rows`; `DevPage` reads the positions with `Get(k, NetPauseFlags.rowAbsent(k))` (our key absent = 0: the default is OFF); `dev.html` takes the second argument of `setFlagsDevSafety` only with exactly `SWITCH_ROWS.length` values (it took exactly six) | `Spixi/Utils/SwitchRowRules.cs`, `Spixi/Pages/Dev/DevPage.xaml.cs` (`:429` in place, two comments), `src/shells/dev.html` + built | #2362 |
| 2 — the honest note for push off (no switch) | On Android the "off" note of "Instant delivery via OneSignal" is the `notifPushProviderOffIos` text ("… New messages appear when you open Spixi. …"); the key `notifPushProviderOffAndroid` retires (sources, built locales, 13 drafts by hand: `build-locales` never prunes a draft) | `src/components/settings-screens.js`, `src/strings/**`, `src/demo/**`, the built bundle and shells; three inline rows of `scripts/smoke-test.mjs` (#708 / #712) re-based | #2365 |
| tests | pins `scripts/pins-bgpause/a-cs` (source text of the hooks, the switch-OFF path by hash, the forbidden calls, the compile guard, the dev fence, the transfer read, the switch block, the Developer row), `b-note` (the BUILT settings shell); csh `NetPauseTests` (18) + `SwitchRowTests` (re-based to seven rows); break runners `pins-bgpause/breaks-a.mjs` (with a `csh` kind for the driver), `breaks-b.mjs`; the re-based pins of § 2 | `scripts/pins-bgpause/**`, `scripts/csh/**` | #2366 |

Not built, and why: lever 7 (one sector-node request per resume, #2341 (3): counted by the walk), the keyless send loop (#2341 (4): v1.0.x), any Core change (the three asks go into P140 / `core-asks.md`), a foreground service / wake lock / permission (out of scope), iOS / Mac / Windows behaviour (Android only, #2337 (4)).

## 2 · How to run
- Tree: `/home/claude/spixi` = `work/bgpause` on base `redesign/frontend` @ `5b12266b` (= the merge of pull request 40) · range `5b12266b..HEAD` (round 1: the committed tree named in § 5).
- Ixian-Core (read-only, for the reader of the pause code): `/home/claude/Ixian-Core` @ `097341a`.
- Pipeline: FULL; both `--check` gates ✓.
- Pins: `node scripts/run-pins.mjs pins-bgpause/a-cs pins-bgpause/b-note` + the re-based modules (§ 5 lists them); the breaks by hand: `node scripts/pins-bgpause/breaks-a.mjs`, `node scripts/pins-bgpause/breaks-b.mjs`; csh `node scripts/run-csh.mjs`.
- Known failures: none (`smoke test CLEAN`, #2192).
- The contract: `docs/contract-bgpause.md` (§ 0 the verified mechanism incl. the MAUI order of `App.OnResume` vs. the activity handler; § 3 the interfaces I-1 … I-7).
- The design source: option B of `claude/samsung-background-research-2026-12-06.md` (a project doc; its findings M1–M4 are in the contract § 0 and the packet P140).

## 3 · Readers (fresh, read-only; by #1606 and the prompt)
| Reader | Model | Scope (files) | Focus |
|---|---|---|---|
| S — security-only pass | Claude Fable 5.2 | the whole diff | the gate lens: no new fetch, sink, verb name, push name, `spixi.*` key, WebView setting; the log lines (dev fence, fixed words, no address / message data); the Developer row (stored only in dev mode; a store build cannot turn the pause ON without Developer mode); the note text (claims rules; does it promise what the code does not do?); anything that could leak, drop or expose a message |
| E — the pause code and its resume path (where an error costs most: a pause that nothing resumes = "no network", #545; a message lost at the pause) | Claude Fable 5.2 | `NetPauseRules.cs`, `NetPauseAndroid.cs`, the `MauiProgram.cs` hooks, `TransferManager.lastTransferActivity` + the stamp, `NetPauseFlags`; Core read-only (`NetworkClientManagerBase.cs`, `StreamClientManager.cs`, `NetworkClientManager.cs`, `CoreConfig.cs`, `CoreStreamProcessor.cs` `fetchFriendsPresence`, `PendingMessageProcessor.cs`); the MAUI order (contract § 0) | can any sequence of lifecycle events, timer fires, throws, a frozen process, a push start, an activity destroyed / recreated, `App.Shutdown` / `EnsureNodeRunning` / `connectToNetwork` leave the managers paused or a gate at `int.MaxValue` while the app is in front? the thread safety (ONE lock; Core calls under it; the timer thread vs. the main thread); the clock; a message queued at the pause, a receipt of a push fetch, a call ring, a transfer — dropped or only delayed? the switch-OFF path word for word; ⚠ UNCOMPILED APIs (`OnApplicationCreate`, `Timer`, `SystemClock`, LINQ / `Interlocked.Read` in `TransferManager`) |
| P — the proofs | Claude Opus | `scripts/pins-bgpause/**`, `scripts/csh/NetPauseTests.cs`, `scripts/csh/SwitchRowTests.cs`, every re-based pin and breaks runner, the three re-based inline rows of `scripts/smoke-test.mjs` | does each pin / test fail when the behaviour breaks (each break red for exactly its reason)? are the re-bases honest (the rule unchanged, each hash after a look at the diff)? the stated limits of the source-text rows (#1735) |
| N — item 2 and the Developer row | Claude Opus | `src/components/settings-screens.js`, the strings and drafts, `src/shells/dev.html`, `DevPage.xaml.cs`, `SwitchRowRules.cs`, the built shells / bundle | the note on every platform, the retired key gone from every built and generated file; the row, its label, its polarity and default, the length-checked parse (an older exe's six values, a newer exe's eight); stale comments |
| D — records | Claude Opus | `docs/contract-bgpause.md`, P140, `core-asks.md` row, the gate section, DECISIONS #2361–#2368, lessons L384–L386, `docs/walk-bgpause.md`, the handoff, the status-log entry, `CLAUDE.md` "Where we are now" | the docs say what the code does (file:line); no claim the pins do not prove; the walk cards against the final code (log words, `am kill` not force-stop for BG-10, `adb -d`, Ctrl+F5, "wait 5 seconds", the 4-minute log buffer, no placeholder, no install on the Motorola) |

## 4 · Non-negotiables and accepted dials
- Must hold: the PARAMOUNT isolation invariant · C# touches no risky parts · no new verb name, push name or `spixi.*` key ·
  own switch, old path = the fallback (#1312 / #1478) · R6: `Node.cs` and `App.xaml.cs` get no line · no Core line · no
  `NetworkUtils.isolate()`, no processor stop · the log lines in the dev fence.
- Accepted (do not re-open): #2335 (3) build it before the launch · #2337 (4) Android only, the default OFF until a measure ·
  #2341 (1) N = 10 s · (2) the pause for every user + the iPhone text on Android · (3) lever 7 not in the batch · (4) the keyless send
  loop is v1.0.x · option B of the research (two client managers, the gates held, the sweep, the thaw rule, the push-started node,
  two holds).

## 5 · Verdict
**Smoke before round 1:** the committed tree `58234ce2` — `smoke test CLEAN — 8194 pass` (= 8181 + 13; observed 2026-12-07 20:12 UTC,
cloud twin, `npm ci` → jsdom 29.1.1, `../Ixian-Core` @ `097341a`, .NET SDK 10.0.115, `TZ=America/Los_Angeles`, `--max-old-space-size=4608`);
CSH `pass=1160 fail=0`; both `--check` gates ✓; `size-check` PASS.

**Round 1** (`58234ce2`; five fresh read-only readers at high effort):

| Reader | Model | MAJOR · MINOR · NIT | Verdict |
|---|---|---|---|
| S security-only | Claude Fable 5.2 | 1 · 1 · 3 | FINDINGS |
| E the pause code and its resume path | Claude Fable 5.2 | 1 · 3 · 2 | FINDINGS |
| P the proofs | Claude Opus | 2 · 1 · 4 | FINDINGS |
| N item 2 and the Developer row | Claude Opus | 0 · 0 · 5 | FINDINGS (NIT only) |
| D records | Claude Opus | 0 · 4 · 6 | FINDINGS |

Dispositions of round 1:
- E MAJOR (the thaw rule ran during a hold: a return during a call or a transfer isolated every socket) → FIXED (#2370 (1)):
  `thaw` needs no hold and a late timer (`ThawSlackMs`); csh tests + breaks.
- S MAJOR (a payment confirmed in the first seconds after a return can be built with no relay and is sent to nobody; inherited
  missing guard, made common by the pause) → RECORDED as a provisional row, not built here (payment code is outside the lead and
  the file areas): #2369 — the switch stays OFF by default until a fail-closed guard exists (its own batch, Claude Fable 5.2 lead);
  Core ask NETPAUSE-4; P140, the gate row and the BE addendum say so; card A-BG-1 measures the window (`firstconnect`); a question
  for Damir (status doc, Mission Control).
- P MAJOR 1 (no pin held the Android effects' mapping to Core) → FIXED: row a9 of `a-cs` + one break per member; the LIMITS line
  corrected. P MAJOR 2 (only the first background entry was tested to arm the full N) → FIXED: a test of a second entry + a break.
- E MINOR (`onActivityCreate` cancelled any entry) → FIXED (#2370 (2)). E MINOR (split-screen / picture in picture) → FIXED
  (#2370 (3)). E MINOR / D MINOR (P140 said a message for a contact shown online waits for the reopen; Core's pending loop calls
  `connectTo(relay)` directly, `PendingMessageProcessor.cs:459`) → FIXED in P140, #2361, NETPAUSE-1, the walk text.
- P MINOR (a gate restore that threw cleared `held`, so the next pause saved `int.MaxValue`) → FIXED (the gate stays held; no
  `int.MaxValue` is ever saved) + test + break.
- S MINOR (the push-off note's first sentence vs. pushes seen with push Off) → RECORDED: the sentence is in both texts at the
  baseline (inherited); the gate row names the open Check item; card A-BG-7 reports a notification instead of passing it.
- D MINOR (`sectornodes` counted a word no info line holds) → FIXED: the card counts Core's duplicate warn line
  `(code: getSectorNodes)` and calls it a lower bound. D MINOR (A-BG-9 expected no time-out also in the frozen-first branch) →
  FIXED (judged by `thaw`). D MINOR (A-BG-4 expected exactly one pause) → FIXED (one or more).
- NITs: the stale comments (SwitchRowRules `positionsArg`, `csh.csproj`, `DevPage.xaml.cs` wrap, `settings-screens.js` "nothing
  arrives") → FIXED; the comments that still name the platform cost in `src/shells/settings.html:1638`, `:1810` → RECORDED (that shell is
  outside the file areas; `platform` stays a passed, unused argument); the stored 1 that survives leaving Developer mode → RECORDED in
  P140 (the class of P137); a wipe acts at the next start → RECORDED in P140; the in-flight `reconnect()` that can outlive `isolate()` →
  RECORDED (P140 limits, NETPAUSE-1); the transfer stamp outside the switch → RECORDED (#2361, #2364, P140); #2366 / #2367 / lessons /
  gate wording → FIXED; the Developer row of a default-OFF switch shows ON on a throwing store → RECORDED (a comment in
  `SwitchRowTests.cs`; dev-only display); b-page label, a8c / d5 waits → FIXED.

**Smoke before round 2:** the committed tree `5b632f19` — 8195 rows (= 8181 + 14): 8194 ✓ and ONE ✗, `pins-fixb1/f-scrollbar`
row 1c (`threw W.executeUiCommand is not a function`: the shell had not booted inside the module's fixed 900 ms wait), the known
late-run timing row (#2226, #2313); the module alone `RESULT pass=7 fail=0` two times of two on `5b632f19` (the lead) and two of two
on `5b632f19` and on the base `5b12266b` (reader P2); the batch does not change that module or `settings.html` (byte-identical to the
base). CSH `pass=1170 fail=0`; both `--check` gates ✓; `size-check` PASS; R1 +139.

**Round 2** (`5b632f19`; four fresh read-only readers at high effort; the row N items read by D2):

| Reader | Model | MAJOR · MINOR · NIT | Verdict |
|---|---|---|---|
| S2 security-only (and the disposition of #2369) | Claude Fable 5.2 | 1 · 5 · 3 | FINDINGS |
| E2 the pause code and the round-1 fixes | Claude Fable 5.2 | 0 · 2 · 4 | FINDINGS |
| P2 the proofs | Claude Opus | 0 · 1 · 2 | FINDINGS |
| D2 records + row N | Claude Opus | 0 · 7 · 7 | FINDINGS |

Dispositions of round 2:
- S2 MAJOR (the handoff and the walk end card said the default waits only for the measure; #2369 says it also needs the payment
  guard) → FIXED in every record: the handoff (numbers, still owed, next steps, Q-1), the walk (head and A-BG-END), `CLAUDE.md`, the
  status log, `release-readiness.md` (new row G-NETPAUSE), the index, P140, `core-asks.md`, the BE addendum, the gate row (the handover
  choice).
- S2 / D2 MINOR (records omitted #2369 / #2370; the ranges #2361–#2368; "three asks") → FIXED. S2 MINOR (the payment confirm's own
  credential screen can be the background stay) → RECORDED in #2369, P140, G-NETPAUSE (the guard batch must cover it). S2 MINOR
  (Developer mode is reachable in any build; a stored 1 survives leaving it; the perfb1 precedent removes opt-in keys at
  `disableDevMode`) → RECORDED in #2369 and P140 as a task of the guard batch (`HomePage.xaml.cs` is outside the file areas). S2 MINOR
  (the walk did not say "no IXI while the row is ON"; A-BG-END had no restart) → FIXED. S2 / D2 MINOR (the smoke record claimed a CLEAN
  line that no run printed after the fixes) → FIXED (this section; the records say 8195 rows with the known row).
- D2 MINOR: the handoff number block → FIXED; #2367 R1 → FIXED; P140 table row of the gates → FIXED (the presence path only; the
  direct relay connects named); A-BG-9 judged also by `bg=` → FIXED; `firstconnect` now to the first "Received Hello" and called a lower
  bound → FIXED.
- E2 MINOR (an overdue start entry cancelled by an activity's `OnCreate`) → FIXED (#2371). E2 MINOR (the split-screen rule cannot tell
  "visible" from "left the screen in multi-window mode") → RECORDED (P140 limits, #2370: then the old path). E2 NITs (no late sweep at
  the return; the hold read on every quick return; a restore that threw is retried only at the next return) → RECORDED (P140; equal to
  the switch-OFF behaviour or not reachable with the Android effects). E2 / S2 NIT (`MauiProgram.cs:74` comment) → FIXED.
- P2 MINOR (`pins-mediagate2/breaks-b.mjs` s1 / s3 planned sets stale after the stricter d5) → FIXED (24 / 24). P2 NIT (a9 did not reject
  an explicit interface member) → FIXED (a key + a break). P2 NIT (a registration comment "six") → FIXED. D2 NITs (contract § 3 / § 7,
  L386's example, `SwitchRowRules.cs:5`, A-BG-1's intro, the two `_transfer` folders named) → FIXED.

**Smoke before round 3:** the committed tree `139bd566` — `smoke test CLEAN — 8195 pass` (= 8181 + 14; observed 2026-12-08, the same
setup as above); CSH `pass=1171 fail=0`; both `--check` gates ✓; `size-check` PASS; R1 +139.

**Round 3** (`139bd566`; four fresh read-only readers at high effort):

| Reader | Model | MAJOR | Verdict |
|---|---|---|---|
| S3 security-only | Claude Fable 5.2 | 0 | FINDINGS (MINOR / NIT only) |
| E3 the pause code and the round-2 fixes | Claude Fable 5.2 | 0 | FINDINGS (MINOR / NIT only) |
| P3 the proofs | Claude Opus | 1 | FINDINGS |
| D3 records | Claude Opus | 0 | FINDINGS (MINOR / NIT only) |

MAJOR per round: 4 · 1 · 1. The code under `Spixi/` is unchanged by the round-3 fixes (tests, pins and records only).

Dispositions of round 3:
- P3 MAJOR (the age rule of `onActivityCreate` was tested only at 0 and 3,600,000 ms; the mutants `< 1` and `< 60_000` stayed green)
  → FIXED: csh boundary tests at `WaitMs − 1`, `WaitMs` and 30,000 ms + two csh breaks k21 / k22 (`NetPauseTests` 32, `CSH pass=1174 fail=0`; `breaks-a` 73 / 73: 51 pin breaks, 22 csh mutations).
- P3 NIT (a test comment did not name `!paused`) → FIXED. P3 NIT (a6 held only part of `lastTransferActivity()`) → FIXED: a6 holds the
  whole comment-stripped body + a `Math.Min` break t5.
- The records (MINOR / NIT of S3, E3, D3) → FIXED: P140 and #2361 state the age rule (only a `start` entry younger than `WaitMs` and not
  paused is cancelled); #2366 / #2367 carry the CSH number and the test count in plain words; `CLAUDE.md`, the status log, the handoff and
  #2367 carry the observed `smoke test CLEAN — 8195 pass`; the handoff's definition-of-done line names both new rows (WK-BGPAUSE,
  G-NETPAUSE); the mirror case of #2369 (no relay when the confirm computes the fee, relays at the send: the wallet pays more than it
  showed, `SPayments.cs:332` / `:357`) in #2369, G-NETPAUSE, P140 and the handoff Q-1; the handover choice of the gate row in Q-1 and
  G-NETPAUSE; contract § 6 names the guard as a precondition of the default ON; P140 limits name the manager resume that throws (not
  retried; not reachable with the Android effects) and the trampoline activity that cancels a young start entry; the BE addendum, the
  pack README and the gate row name the socket Core reopens (closed by the sweep within 10 s); card A-BG-7 and P140 say "new messages
  appear when Spixi is opened" (the page republished).
- NIT (`NetPauseRules.DefaultOn` is a pointer only: `NetPauseFlags` reads it through `effective`) → RECORDED: the constant is the one
  place a later batch changes; no second copy exists.

**Before round 4:** the committed tree `77399039` (the round-3 fixes: tests, pins and records; no file under `Spixi/` changed) — CSH
`pass=1174 fail=0`; `pins-bgpause/a-cs` + `b-note` `RESULT pass=14 fail=0`; `breaks-a` 73 / 73; `size-check` PASS. The full smoke runs
once after the last fix (#1503): below.

**Round 4** (`77399039`; two fresh read-only readers at high effort: the app code is unchanged since round 3, which the two Claude
Fable 5.2 readers passed with 0 MAJOR):

| Reader | Model | MAJOR · MINOR · NIT | Verdict |
|---|---|---|---|
| P4 the proofs | Claude Opus | 0 · 1 · 2 | FINDINGS |
| D4 records | Claude Opus | 0 · 1 · 5 | FINDINGS |

MAJOR per round: 4 · 1 · 1 · 0.

Dispositions of round 4:
- P4 MINOR (the age of the start entry could be read from the last timer run: the mutant `ago(lastRun)` stayed green; after a hold run
  an activity create would cancel an old entry) → FIXED: csh test `activity_create_after_a_hold_run_keeps_the_start_entry` + break k24.
- P4 NIT (the `!paused` term of `onActivityCreate` was not held; stated in the test comment) → FIXED: csh test
  `activity_create_with_a_clock_that_throws_keeps_a_paused_start_entry` + break k25. P4 NIT (no `<= WaitMs` break; the a6 limit did not
  name the base writers it does not read) → FIXED: break k23; the a6 head names `lastTimeStamp`, `completed`, `fileStream` as base code
  the row does not read (the walk is the proof).
- D4 MINOR (`docs/decisions-index.md` #2366 still said csh +29, breaks 70 / 3) → FIXED. D4 NITs → FIXED: #2369 `:357` and
  `handleSignSend`; contract I-3 (`held` stays true when a restore threw); P140 trampoline limit ("until a Spixi activity later leaves
  the screen"); NETPAUSE-4 keeps only the Core half (Core has no `prepareTransactionFrom`: the null return is the app-side guard of
  #2369) in `core-asks.md`, P140 and #2369; the smoke line names the tree it was observed on (the final run below).
- Numbers after the fixes: `NetPauseTests` 34, `CSH pass=1176 fail=0` (= 1142 + 34); `breaks-a` 76 / 76 (51 pin breaks, 25 csh
  mutations).

**Round 5 — the last permitted round** (`3d2d019a`; one fresh read-only reader at high effort, on the round-4 fixes and every place
they touch):

| Reader | Model | MAJOR · MINOR · NIT | Verdict |
|---|---|---|---|
| P5 the proofs and the records of the round-4 fixes | Claude Opus | 0 · 0 · 2 | **CLEAN** |

MAJOR per round: 4 · 1 · 1 · 0 · 0. The reader ran `breaks-a.mjs k1 k2 k4 k15 k20 k22 k23 k24 k25` → 9 / 9, the pins 14 / 14, CSH 1176;
it counted 34 tests and 76 breaks (51 + 25) and found the numbers equal in every record.

Dispositions of round 5 (no code or test file changed after this round; only the doc correction below):
- NIT (`NetPauseRules.cs:123`: no test holds the 0 that `ago` returns when the clock throws; the mutant `return long.MaxValue` stays
  green — with it a clock that throws after the entry would pause at once) → RECORDED: no record claims that value as proven, and the
  Android clock (`SystemClock.ElapsedRealtime`, row a9) does not throw; the fix direction for a later batch: one assert that a clock
  which throws during a timer run does not pause. The comment "(ago = 0)" of the clock-throw test describes the k25 mutant (on HEAD
  `!paused` short-circuits and the clock is not read at the create) — RECORDED with the same NIT.
- NIT (`docs/contract-bgpause.md` § 7, the round-4 row said "the reader verified both tests" before any reader had) → FIXED (the
  round-5 reader verified them: k23–k25 red alone).
- Not a finding (the reader's note): the mutant `!paused` → `!held` differs only when the clock read AND a gate read throw; not
  reachable with the Android effects.

**Verdict: CLEAN at round 5.** The code and test files are byte-identical to the reader's copy at `3d2d019a` (SHA-256, first 12):
`NetPauseRules.cs` `2b56a7245217` · `NetPauseAndroid.cs` `eeae3ebf6b04` · `MauiProgram.cs` `025c51f78a10` · `TransferManager.cs`
`d9397abd0e5b` · `SpixiFlags.cs` `086efd8394ab` · `NetPauseTests.cs` `64fe4d98a2a2` · `a-cs.mjs` `f12ba0847d1d` · `breaks-a.mjs`
`a823ecfd5636`.

**The final smoke (#1503, once after the last fix):** the committed tree `93fa968f` (2026-12-08 13:23–14:24 UTC, the setup above) —
8195 rows: 8194 ✓ and ONE ✗, `pins-fixb1/f-scrollbar` row 1c (`threw W.executeUiCommand is not a function`), the known late-run
timing row (#2226, #2313); the module alone `RESULT pass=7 fail=0` two times of two on `93fa968f`. The batch does not change that
module or `settings.html`. Since the last CLEAN line (`smoke test CLEAN — 8195 pass` on `139bd566`) the smoke modules changed only in
`pins-bgpause/a-cs.mjs` (row a6, the same row count; `a-cs` + `b-note` alone `RESULT pass=14 fail=0`). Both `--check` gates ✓;
`size-check` PASS; CSH `pass=1176 fail=0`.
