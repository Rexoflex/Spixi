# Handoff 2026-11-29 s1leanmedia — the lean media store rules: `ChatMediaStoreRules.cs` 1,746 → 1,032 code lines, the same behaviour

File name: `docs/handoff-2026-11-29-s1leanmedia.md`. Read this FIRST, then DECISIONS #2240–#2245. Number block of this
session: #2240–#2249 (used: #2240–#2245; #2246–#2249 stay empty) · lessons L361–L362 (used: both) · no packet. The main
chat writes the next prompt.

## 0 · State
- Branch: `work/s1leanmedia` @ "s1leanmedia: the record - DECISIONS 2240 to 2245, the walk sheet, the handoff" · base:
  `redesign/frontend` @ "Merge pull request #34 from Rexoflex/work/train3" (`e2cc4ca9`); the base moved during the session to
  "Merge pull request #35 from Rexoflex/work/freezeprep" (`97fd1459`) and is merged into the branch by ONE merge commit
  (`dc13ee5d`, no conflict: freeze prep touched no file of this batch) · push: made AFTER this commit, each
  commit read back through the GitHub API (#1546 (3)) · pull request: Damir opens it with
  https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/s1leanmedia?expand=1 (the title and the description
  are in `claude/session-s1leanmedia-status.md`; the session does not open it, #1546) — or merge train 4 carries the branch
  (addendum item 4) · merge = Damir (a merge commit, #1505).
- CI (`redesign-ci`): not run at the time of this commit — it runs on the pull request (or the train's).
- Smoke: `BASELINE OK — 7797 pass / the 2 KNOWN` on `9fb44ed4` (delta 0: no new pin key) and `smoke test CLEAN — 7809 pass`
  on the merged tree with this record (= 7809 of freeze prep + 0; freeze prep emptied the KNOWN list) · environment: the cloud twin
  + `../Ixian-Core` @ `097341a`, `npm ci` (jsdom 29.1.1), .NET SDK 10.0.115, `TZ=America/Los_Angeles`, `node
  --max-old-space-size=4608` · CSH **1059** (`scripts/csh` byte-identical).
- Checks: `build-shells --check` ✓ · `build-locales --check` ✓ · `cs-syntax-check` 307 clean · `size-check --base e2cc4ca9`
  PASS (R2 0 · R5 0 · R6 0) · `size-count`: app C# code −714, store −700 · the nine pin modules 294 / 294 · the
  differential test 0 differences (#2241). Not run: pipeline (no shell or bundle changed).
- Review: **CLEAN at round 3** (MAJOR 0 · 0 · 0; the round-3 comment findings recorded for `s1words`, contract § 13) · brief `docs/review-brief-s1leanmedia.md` · models: lead Claude Opus 5.5; builders Claude Opus ×2;
  readers Claude Fable 5.2 (the file, every round; security) and Claude Opus (table / records; break-my-verdict).
- ⚠ C# UNCOMPILED on Android: `Spixi/Utils/ChatMediaStoreRules.cs` (the harness compiles it in the cloud with and without
  `SPIXI_CSH`; the Android build of the walk is its first Android compile; CI's Windows job compiles it too).
- New files: `docs/contract-s1leanmedia.md`, `docs/review-brief-s1leanmedia.md`, `docs/walk-s1leanmedia.md`, this handoff.
- Definition of done: `docs/release-readiness.md` row **WK-S1LEANMEDIA** added (OPEN, walk owed).
- Still owed: the Android walk (train 4) · #2242 (Damir: a fix batch or a gate line).

## 1 · What this session did
| Item | Result | Evidence | DoD row |
|---|---|---|---|
| 1 the member table | 145 members, 14 groups, before / after, kinds (c) = 0 | `docs/contract-s1leanmedia.md` § 8 | — |
| 2 the rewrite | code 1,746 → 1,032, tokens −12.4 %, catches without a reason 40 → 0, R2 0 | commits 1–2; #2240 | WK-S1LEANMEDIA |
| 3 the differential test | 0 differences in 152,831 + 30,567 operations; two breaks caught | #2241; `Claude outputs\_transfer\s1leanmedia-difftest.tgz` | — |
| b12 | anchors held; `dropFile(` added to the first-IO list, the limit written; break red for `discardFirst` | contract § 11 | — |
| 4 the walk sheet | Android, 9 cards; the wipe and the bound are not walk rows | `docs/walk-s1leanmedia.md`; #2244 | WK-S1LEANMEDIA |

## 2 · Walk
Sheet: `docs/walk-s1leanmedia.md` = the page "Spixi walk — s1leanmedia" (https://claude.ai/artifact/FERDsZDkBXREN2Ut6uYb2d; 9 cards, Android only). Result: owed (train 4).

## 3 · Proposed next steps (the main chat decides)
1. Train 4 merges `work/s1leanmedia` with the other batches of the train; the train's walk runs the Android cards.
2. Damir rules #2242 (a small fix batch before the handoff, or a gate line that accepts it).
3. `s1leanvoice` keeps its b9 variant (this batch did not touch b9).

## 4 · Open questions and dials
| For | Question (with its options) | Blocks |
|---|---|---|
| Damir | #2242: the store's link checks hold at the time of the check only (inherited from `photo1a`). (a) a small fix batch before the handoff: re-check after the listing, skip a non-regular file before the open, with harness tests · (b) a line in the gate doc's "ours" list that accepts it (a process with the app's own user id is needed) · (c) v1.0.x | nothing of this batch |

## 5 · Recorded, not changed
- The four "not made" items of the size check § A (they drop a check or a ruling).
- #2242 I-1 … I-5 (inherited; the same-behaviour bar).
- `ChatMediaStore.cs` (the glue) still carries history markers in its comments (out of scope; `s1words`).
- The differential test is not in the repo (#2241).

## 6 · Lessons (also appended to docs/lessons.md)
- L361 (#2241): a rewrite of a file-system class is proved by running the old and the new class side by side over the
  same random operations, a fresh AssemblyLoadContext per seed (the statics start at zero) and the WHOLE temp tree
  compared after every operation; the same run shows the inherited races as "both sides alike".
- L362 (#2240): a code-line target can be met by layout alone (one-statement bodies on one line): give a token bar
  beside the line bar and report both — here lines −41 %, tokens −12.4 %.

## 7 · Repo commands for Damir (PowerShell, one line at a time, no `&&`)
How to check out and build the branch (the walk sheet's L-BUILD has the full lines):
```
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/s1leanmedia
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
```
- Android: wipe the Android build folders and `Spixi\obj`, then the dev Release build (`-p:SpixiDevCoexist=true`), then
  `adb -d install -r` (#320, #449). Windows, iPhone and Mac: nothing to walk (no store there).
- The BUILD row of the walk sheet proves the build by the branch head and the install time (no screen shows the change).

Normal path (#1546): the session pushed `work/s1leanmedia`; Damir opens the compare link of § 0 (or train 4 carries it),
checks "base repository: Rexoflex/Spixi · base: redesign/frontend" and clicks "Create pull request" with the pasted title
and description.
