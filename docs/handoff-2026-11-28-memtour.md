# Handoff 2026-11-28 memtour — the adb walk step `mem-tour` and the developer-build line `[P1] mem` (WALK-READY)

File name: `docs/handoff-2026-11-28-memtour.md`. Read this FIRST, then DECISIONS #2150–#2159. Number block of this
session: #2150–#2159 (used: all ten) · lessons L347–L348 (used: both) · no packet. The main chat gives the next block; it
writes the next prompt.

## 0 · State
- Branch: `work/memtour` @ the record commit (this file) · base: `redesign/frontend` @ `e3d69266` ("Merge pull request 32
  from Rexoflex/work/train2") · push: made AFTER this commit, each commit read back through the GitHub API (#1546 (3)) ·
  pull request: Damir opens it with the compare link
  `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/memtour?expand=1` (the title and the description to
  paste are in `claude/session-memtour-status.md` and in Mission Control; the session does not open it, #1546) · merge = Damir.
- CI (`redesign-ci`): not run at the time of this commit — it runs on the pull request that Damir opens; the main chat reads it.
- Smoke (cloud twin, Ixian-Core @ `097341a`, `npm ci` jsdom 29.1.1, .NET SDK 10.0.115, Node 22.23.5, pwsh 7.4.6,
  `TZ=America/Los_Angeles`): `BASELINE OK — 7682 pass / the 2 KNOWN` (= 7657 + 25: `pins-memtour/a-probe` 5, `b-walk` 10, `c-parser` 10) · CSH `pass=980 fail=0` (= 967 + 13 `MemProbeTests`) · cs-syntax-check 297 files · both `--check` gates ✓ · the quality step
  locally: isolation check OK, bridge contract `OK — 197 verbs` (unchanged) · `size-check --base origin/redesign/frontend
  --head HEAD`: PASS (app C# +55 code lines = the R1 budget, +4 store lines = the four directive lines; R2 0, R5 0, R6 0; `src/**` +0; tooling lines in #2158).
- Baseline before the build (same twin): smoke 7657 rows = 7656 pass + ONE timing row red (`pins-fixb4/a-slide4` 1 (d), a
  fixed 900 ms jsdom wait; that module alone 6 / 6, the class of #1827 (4)) / the 2 KNOWN · CSH 967 · cs-syntax 296.
- By-hand pins (pwsh 7.4.6, not in the smoke): `pins-memtour/b-walk-run` 31 / 31 · `pins-memtour/c-parser-run` 60 / 60 ·
  `pins-walktools/c-parser-run` 15 / 15 · `pins-walktools/b-screens-run` ALL PASS · `pins-walktools2/b-coldwatch-run` 26 / 26.
- Review: #46 CLEAN at round 3 of 4 (MAJOR 1 · 0 · 0); the round-2 security reader stopped at the account's Fable 5.2 limit (17:25–23:00, no fallback) and the round-3 security reader read every fix since round 1 · brief `docs/review-brief-memtour.md` § 5 · models: lead Claude Opus; builders Claude Opus (items A,
  B, C, the two fix rounds) and Claude Sonnet (item E, the re-base); readers fresh and read-only at high effort: Claude Fable
  5.2 (security only) and Claude Opus (tool, parser).
- ⚠ C# UNCOMPILED: the Android half of `Spixi/Utils/MemProbe.cs` (its `#if ANDROID` block) and the one line of
  `Spixi/Platforms/Android/MainActivity.cs` (`OnNewIntent`). The pure half compiles and runs in the csh harness. CI's Windows
  job does not compile the Android target; the first compile is Damir's dev Release build (walk card MT-1).
- Windows PowerShell 5.1: the walk and the parser run there on Damir's PC; every added line was checked as text (no 7-only
  syntax, ASCII, no BOM) — nothing ran on 5.1 in the cloud.
- Definition of done: `docs/release-readiness.md` new row WK-MEMTOUR (OPEN — the walk is owed).
- Still owed: the walk (Android only, `docs/walk-memtour.md`); the first compile of the Android half.

## 1 · What this session did
| Item | Result | Evidence | DoD row |
|---|---|---|---|
| A · the dev line | `[P1] mem tag=… up=… gc0=… gc1=… heapkb=… allockb=… commitkb=… fragkb=… wv=… jheapkb=…`; the door `memtag` s0 … s5 + `gc 1` on `OnNewIntent`; a gated forced collection (≤ 1 per 5 s, pool thread); the 60 s tick from the first accepted intent; 55 app C# code lines, all in the dev fence | `Spixi/Utils/MemProbe.cs`; `MainActivity.cs` one line; csh `MemProbeTests` (13); pin `pins-memtour/a-probe` (a1–a5) | WK-MEMTOUR |
| B · the walk step | `-Steps mem-tour`: S0 … S5 + `s4t`, 3 reads per state, Gate 1 (an empty photo chat: no tap), Gate 2 (the first failed viewer open stops the taps), HIDDEN only on a positive focus proof, -Flags re-proof at S0, fail closed on a pid change / failed read / restart; 2 allowlist shapes; 7 timing keys | `scripts/device/adb-walk.ps1` (+702 / −5), `a52s.json`; pins `pins-memtour/b-walk` (smoke), `b-walk-run` (by hand) | WK-MEMTOUR |
| C · the parser | 18 meminfo rows + 9 dev rows per state, the gate rows, VALID / NOT VALID with withholding, `-Compare`, `-Hand`; absent zero rows read as 0 | `scripts/device/adb-walk-parse.ps1` (+852 / −7); pins `pins-memtour/c-parser` (smoke), `c-parser-run` (by hand) | WK-MEMTOUR |
| E · re-base | the old walk pins admit exactly this batch's additions | #2157 | — |
| Why the viewer did not open (2026-11-26) | the image chat was empty (the page); the tour's gates now refuse that case | #2154 | — |
| The hand test | a command list + `-Hand` | `docs/walk-memtour.md` MT-H, #2156 | — |

## 2 · Walk
Sheet: `docs/walk-memtour.md` = the page "Spixi walk — memtour" (https://claude.ai/artifact/Y9axb9t7GXioM7cvGdzw8V; 8 cards: MT-0 … MT-6 Android, MT-H the
optional hand test). Result: owed.

## 3 · Proposed next steps (the main chat decides)
Outcome: Damir has a tour folder whose `summary.md` says `Tour: VALID`, and the main chat can compare tours row by row.
1. The walk of this batch (MT-0 … MT-6; MT-H on an aged process if Damir runs the 10-minute test today).
2. Then the `imgurl` A / B: three tours with its switches OFF, three ON, same build, one sitting; compare with `-Compare`.
3. The levers L1 / L2 / L5 (`memlean`) read the same rows.

## 4 · Open questions and dials
| For | Question (with its options) | Blocks |
|---|---|---|
| Damir (main chat) | None of this batch. (A walk result "viewer" in MT-4 → the calibration card MT-5, no ruling.) | — |

## 5 · Recorded, not changed
- r1 S-2 (NIT): the `[P1] mem` line has no rate limit of its own (a flood of intents logs one line each; Core's log rotation bounds it).
- r1 S-3 (NIT): a foreign `gc 1` intent within 5 s before the walk's door removes the walk's collection; a foreign `memtag` adds a mistimed line — the walk sheet's reading rules name it.
- r1 S-4 (NIT): `GC.WaitForPendingFinalizers()` is unbounded (a hung finalizer thread blocks one more pool thread per 5 s).
- r3 R3-1 (MINOR): a failed S1 open's note is 78 characters; the state note is cut at 120, so a second failed open of the same state is not named in run.json (the count `s1.opened` stays right). Direction: a short per-open note, or the failed open numbers in `memTour.s1`.
- r3 R3-2 (NIT): no fake focus answer puts a null line before a good line or between a foreign line and ours, and none times out — the source pin `b-walk` b2 holds those lines (a gap of the stated class).
- r3 R3-4 (NIT): the comment "as Test-AppFront skips it" at `Get-MemTourFocus` — Test-AppFront skips by prefix and reads only the first non-null line; the new function is stricter (the safe side).
- r3 S3-1 (NIT): HIDDEN rests on a focus proof, not a hidden-UI proof (split screen, a resolver, a second display); Android refuses the trim for a visible process (then `s4t` is an error) — the gate doc says so; the script header sentence "RUNNING_LOW stays the only trim sent in the foreground" is not changed (code frozen after round 3).
- r3 R3-5 (NIT): the walk's page-request base is read at the start of `Invoke-MemTourTop` (after the run.json save), so the parser's window starts about, not exactly, where the walk's does (a line in between = NOT VALID, never silent).
- r2 T2-4 (NIT): the "brought to the front" note is applied at every door (it occurs only at the S4 return in practice).
- The old `viewer` step is unchanged: it needs the seed check (MT-2) before a run, as the tour does by its gates.

## 6 · Lessons (also in docs/lessons.md)
- L347 — a chrome-only screen check passes on an empty chat: gate an input that needs content on the app's own content line (#2154).
- L348 — `dumpsys meminfo` omits a zero row: read an absent conditional row as 0 inside a whole table (#2155).

## 7 · Repo commands for Damir (PowerShell, one line at a time, no `&&`)
How to check out and build the branch:
```
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/memtour
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
```
- Android: C# changed → wipe `Spixi\obj` + `Spixi\bin`, then the dev Release build of walk card MT-1 (#320, #449).
- The walk has no Windows, iPhone or Mac row (the step and the door are Android-only; on another platform a developer build compiles only the pure half of `MemProbe.cs`, which nothing calls).

Normal path (#1546): the session pushed `work/memtour`; Damir opens the compare link of § 0, checks "base repository:
Rexoflex/Spixi · base: redesign/frontend" and clicks "Create pull request" with the pasted title and description.
