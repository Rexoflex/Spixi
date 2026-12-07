# Handoff 2026-12-07 — bgpause: the network pause in the background on Android, the honest note for push off (WALK-READY, merge train 5)

File name: `docs/handoff-2026-12-07-bgpause.md`. Read this FIRST, then DECISIONS #2361–#2368. Number block of this session:
#2361–#2375 (used: #2361–#2368; #2369–#2375 stay empty) · lessons L384–L386 (used: all three) · packets P140–P141 (used: P140;
P141 stays empty). The main chat gives the next block; it writes the next prompt.

## 0 · State
- Branch: `work/bgpause` · base: `redesign/frontend` @ "Merge pull request #40 from Rexoflex/work/mediagate2" (`5b12266b`) · push:
  ONE push after the last commit, each commit read back through the GitHub API (#1546 (3)) · **no pull request of its own**: the
  batch rides merge train 5 with `idlefix` (ruling #2345 (2)); the compare link for reading:
  `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/bgpause?expand=1`.
- CI (`redesign-ci`): runs on the train's pull request.
- Smoke: the committed tree — `smoke test CLEAN — 8195 pass` (= 8181 + 14; the observed run: `docs/review-brief-bgpause.md` § 5) ·
  cloud twin, `npm ci` → jsdom 29.1.1, `../Ixian-Core` @ `097341a`, .NET SDK 10.0.115, `TZ=America/Los_Angeles` · CSH **1170**
  (= 1142 + 28).
- Checks: `build-shells --check` ✓ · `build-locales --check` ✓ · `size-check` PASS (R2 0 · R5 0 · R6 0); R1 app C# +139 (budget +120, #2367).
- Review: `docs/review-brief-bgpause.md` § 5 · models: lead Claude Opus; builders Claude Opus (item 1 code + csh) and Claude Sonnet
  (item 2; item 1's pins and re-bases); readers Claude Fable 5.2 (security-only; the pause code and its resume path) and Claude Opus
  (the proofs; item 2 and the Developer row; the records).
- ⚠ C# UNCOMPILED: `Spixi/Platforms/Android/NetPauseAndroid.cs` (Android only — the first compile is Damir's Android walk build; the
  Windows compile of the CI skips it), `Spixi/MauiProgram.cs` (four lines inside `#if ANDROID`: Android build only too),
  `Spixi/Data/TransferManager.cs` (one field, one stamp, one read), `Spixi/Pages/Dev/DevPage.xaml.cs` (`:429` and two comments).
  csh compiles `NetPauseRules.cs`, `SpixiFlags.cs`, `SwitchRowRules.cs`.
- Definition of done: one new row, `WK-BGPAUSE` (`docs/release-readiness.md`, OPEN: the walk is owed).
- Still owed: the walk (Windows + Android, with the measure card SB-1 and the script `battery-a52s-5.ps1` that the main chat makes);
  the Apple rows later; the default of the switch (a later ruling after the measure, its own one-line change: `NetPauseRules.DefaultOn`).

## 1 · What this session did
| Item | Result | Evidence | DoD row |
|---|---|---|---|
| 1 the pause | Android, switch `NetPauseFlags.Pause` (default OFF): 10 s after `OnPause` or a push start, no call, no transfer → the gates held, both client managers paused; the sweep; a hold while paused undoes; `OnResume`: thaw rule, undo, the old calls | `Spixi/Utils/NetPauseRules.cs`, `Spixi/Platforms/Android/NetPauseAndroid.cs`, `Spixi/MauiProgram.cs`, `Spixi/Data/TransferManager.cs`, `SpixiFlags.cs` `NetPauseFlags`; csh `NetPauseTests`; pin `pins-bgpause/a-cs`; #2361, #2363, #2364; P140 | WK-BGPAUSE |
| 1 the Developer row | `netpause`; the reader with absent = OFF; the shell takes as many positions as rows | `SwitchRowRules.cs`, `DevPage.xaml.cs:429`, `src/shells/dev.html`; #2362 | — |
| 2 the note | Android's push-off note = the iPhone text; the key retired | `src/components/settings-screens.js`; pin `pins-bgpause/b-note`; #2365 | — |

## 2 · Walk
Sheet: `docs/walk-bgpause.md` = the page "Spixi walk — bgpause" (19 cards: set-up 1, Windows 3, Android 13, Apple 2). Result: owed.
Each card names its batch and its switch, so the train joins it with the `idlefix` cards into ONE page; no card needs a build of its
own (the train's build). The measure card A-BG-SB1 needs `battery-a52s-5.ps1` (the main chat makes it from `battery-a52s-4.ps1`:
argument off / on, 10 minutes, the per-thread CPU at B0 and B3, the log counts of research card SB-1 + `getSectorNodes` per resume).

## 3 · Proposed next steps (the main chat decides)
Outcome: an Android phone that keeps Spixi alive in the background holds no socket 10 s after Spixi leaves the screen, connects once
when it comes back, and loses no message.
1. Merge train 5 joins `work/idlefix` and `work/bgpause` (the shared places: `claude/session-bgpause-status.md`).
2. The walk; then the ruling on the default (`NetPauseRules.DefaultOn`).
3. Later batch: the two stale C# comments of #2365 (`SNotificationPrefs.cs:155-162`, `SPushService.cs:184-186`).

## 4 · Questions for Damir
None that stop this batch. Recorded for the walk: the measure decides the default (#2337 (4)); lever 7 is counted
(`sectornodes=` of card A-BG-1, #2341 (3)).

## 5 · PowerShell (Damir's PC) — read the branch
```
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git log --oneline -5 origin/work/bgpause
```
