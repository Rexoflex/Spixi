# Handoff 2026-12-07 — idlefix: the chat page's boot spinner stops; no forced log flush per unobserved task exception (WALK-READY, rides merge train 5)

File name: `docs/handoff-2026-12-07-idlefix.md`. Read this FIRST, then DECISIONS #2351–#2356. Number block of this session:
#2351–#2360 (used: #2351–#2356; #2357–#2360 stay empty) · lessons L382–L383 (used: both) · packet P139 (used). The main
chat gives the next block; it writes the next prompt.

## 0 · State
- Branch: `work/idlefix` · base: `redesign/frontend` @ `5b12266b` (the merge of pull request 40, `work/mediagate2`) · push:
  made ONCE after the last commit, each commit read back through the GitHub API (#1546 (3)) · pull request: **none of its
  own** — the batch rides merge train 5 with `bgpause` (ruling #2345 (2); the addendum of 2026-12-07 § 4); the compare link
  for reading: `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/idlefix?expand=1`.
- CI (`redesign-ci`): runs on the train's pull request (the batch's "2 CI runs" are the train's).
- Smoke: **`smoke test CLEAN — 8196 pass`** (= 8181 of the base + 15 of `pins-idlefix`) on `939d6103` and on `d13a3202` (the code of the final tree); on the final tree (records only after it) 8195 green + the known timing row `pins-fixb1/f-scrollbar` 1c, green alone 2 / 2 · cloud twin
  (2 cores), `npm ci` → jsdom 29.1.1, `../Ixian-Core` @ `097341a`, .NET SDK 10.0.115, `TZ=America/Los_Angeles` · CSH
  **1156** (= 1142 + 14). The first final run was red on ONE row, the size ceiling of the built `chat.html` (L382, #2354).
- Checks: `build-shells --check` ✓ · `build-locales --check` ✓ · `size-check` PASS (R2 0, R5 0, R6 0) · R1 +28 (budget +30) ·
  `src/**` +6 (budget +15).
- Review: CLEAN at round 2 (0 MAJOR in both rounds; six readers) · brief `docs/review-brief-idlefix.md` § 5 · models: lead Claude Opus; builders Claude Opus (both items);
  readers Claude Fable 5.2 (security-only; the boot and first-paint path of `chat.html`) and Claude Opus (the C# rule and the
  switch; the pins and the records).
- ⚠ C# UNCOMPILED: `Spixi/App.xaml.cs` (the body of `TaskSchedulerOnUnobservedTaskException`). The harness compiles
  `UnobservedLogRules.cs`, `SpixiFlags.cs` and `SwitchRowRules.cs`. The train's CI compiles Windows; the walk's Android build
  is the first Android compile.
- Definition of done: no row of `docs/release-readiness.md` changed (the item is Mission Control
  `n-20261206-battery-idle-cpu`; its `done_when` is the walk card A-IDLE).
- Still owed: the walk (Windows + Android, with the idle measure; Apple later); merge train 5.

## 1 · What this session did
| Item | Result | Evidence | DoD row |
|---|---|---|---|
| 1 the boot spinner | 8 turns (6.4 s) and stop; a fresh copy of the node turns again at `onChatScreenReady` with a peer before the first render; the look of a normal open is unchanged (render pair pixel-equal, light and dark) | `src/shells/chat.html:333-340`, `:6338-6342`, `:7583`; pin `pins-idlefix/a-spin`; `breaks-a.mjs` 16 / 16; #2351 | — |
| 2 the exception log | switch `UnobservedFlags.RateLimit` ON: no flush; one full entry per 10 s window; one count line by the next exception after the window; OFF = the old two calls; a seventh Developer row | `Spixi/App.xaml.cs:1598`; `Spixi/Utils/UnobservedLogRules.cs`; `Spixi/Utils/SpixiFlags.cs:298`, `:1209-1226`; `SwitchRowRules.cs:16`; `src/shells/dev.html:277`, `:443-445`; csh `UnobservedLogTests`, `SwitchRowTests`; pins `b-cs`, `b-dev`; `breaks-b.mjs` 31 / 31; #2352; P139 | — |

## 2 · Walk
Sheet: `docs/walk-idlefix.md` = the page "Spixi walk — idlefix" (19 cards: set-up 4, Windows 4, Android build 3, Android 6,
Apple 2). Result: owed. Each card names its batch, its item and its switch, so merge train 5 can join it with the sheet of
`bgpause`. A-IDLE runs the main chat's script `battery-a52s-3.ps1` (the main chat adds the phase "Account parked on Backup"
first; pass: phases 1 and 3 page `Compositor` below 2 % and app + page below 20 % of one core, `chat warm start` in the log).

## 3 · Proposed next steps (the main chat decides)
Outcome: every Spixi user on Chats stops paying about 45 points of one core for a hidden page; the BE engineer reviews one
small change per item.
1. Merge train 5: join `work/idlefix` and `work/bgpause` (the shared lines and re-based values: `claude/session-idlefix-status.md`).
2. The walk of the train, with A-IDLE.

## 4 · Open questions and dials
| For | Question (with its options) | Blocks |
|---|---|---|
| Damir | The pin `pins-idlefix/a-spin` has two recorded gaps (review round 2, reader X): an in-place restart of the spinner (a class or style toggle) and `-webkit-animation … !important` in the spinner rule. Options: (a) add the two checks as a small pin item in merge train 5 (Recommended: two lines and two breaks, tested by the reader); (b) in a later batch; (c) keep them as stated limits. | nothing (the code has neither form) |

## 5 · Recorded, not changed
- Comments in files of earlier batches still say "six" rows (`SwitchRowRules.cs` head, `DevPage.xaml.cs:280`, `:427`,
  `scripts/csh/csh.csproj`): left as they are to keep the shared lines of the train small; a later docs batch can word them
  without a count.
- A spare that warms right after a chat closes spins 6.4 s each time (accepted by the prompt).
- An open that takes longer than 6.4 s after its last attach shows a still ring (visible, never an empty box; accepted).
- A count of unobserved exceptions that no later exception follows is never written (no timer, by design; P139).
- The parked Account page that may animate while hidden: measure only (#2338 (4)); A-IDLE's extra phase measures it.

## 6 · Lessons (also appended to docs/lessons.md)
- L382 — the size ceiling of the built `chat.html`: comments are shipped bytes; read the headroom first (#2354).
- L383 — a new call on a line of its own keeps an inline pin that holds the old line green (#2351).

## 7 · Repo commands for Damir (PowerShell, one line at a time, no `&&`)
The batch is walked as part of merge train 5; the train's page gives the branch and the build. To look at this branch alone:
```
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/idlefix
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
```
