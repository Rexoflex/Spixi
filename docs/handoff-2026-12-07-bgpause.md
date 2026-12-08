# Handoff 2026-12-07 — bgpause: the network pause in the background on Android, the honest note for push off (WALK-READY, merge train 5)

File name: `docs/handoff-2026-12-07-bgpause.md`. Read this FIRST, then DECISIONS #2361–#2371 (#2369: the payment window — the switch stays OFF until a guard exists). Number block of this session:
#2361–#2375 (used: #2361–#2371; #2372–#2375 stay empty) · lessons L384–L386 (used: all three) · packets P140–P141 (used: P140;
P141 stays empty). The main chat gives the next block; it writes the next prompt.

## 0 · State
- Branch: `work/bgpause` · base: `redesign/frontend` @ "Merge pull request #40 from Rexoflex/work/mediagate2" (`5b12266b`) · push:
  ONE push after the last commit, each commit read back through the GitHub API (#1546 (3)) · **no pull request of its own**: the
  batch rides merge train 5 with `idlefix` (ruling #2345 (2)); the compare link for reading:
  `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/bgpause?expand=1`.
- CI (`redesign-ci`): runs on the train's pull request.
- Smoke: 8195 rows (= 8181 + 14) — `smoke test CLEAN — 8195 pass` on `139bd566`; on the final tree `93fa968f` 8194 ✓ + the known
  late-run timing row `pins-fixb1/f-scrollbar` (the module alone `RESULT pass=7 fail=0` 2 / 2, #2313; `docs/review-brief-bgpause.md` § 5) ·
  cloud twin, `npm ci` → jsdom 29.1.1, `../Ixian-Core` @ `097341a`, .NET SDK 10.0.115, `TZ=America/Los_Angeles` · CSH **1176**
  (= 1142 + 34).
- Checks: `build-shells --check` ✓ · `build-locales --check` ✓ · `size-check` PASS (R2 0 · R5 0 · R6 0); R1 app C# +139 (budget +120, #2367).
- Review: `docs/review-brief-bgpause.md` § 5 · models: lead Claude Opus; builders Claude Opus (item 1 code + csh) and Claude Sonnet
  (item 2; item 1's pins and re-bases); readers Claude Fable 5.2 (security-only; the pause code and its resume path) and Claude Opus
  (the proofs; item 2 and the Developer row; the records).
- ⚠ C# UNCOMPILED: `Spixi/Platforms/Android/NetPauseAndroid.cs` (Android only — the first compile is Damir's Android walk build; the
  Windows compile of the CI skips it), `Spixi/MauiProgram.cs` (four lines inside `#if ANDROID`: Android build only too),
  `Spixi/Data/TransferManager.cs` (one field, one stamp, one read), `Spixi/Pages/Dev/DevPage.xaml.cs` (`:429` and two comments).
  csh compiles `NetPauseRules.cs`, `SpixiFlags.cs`, `SwitchRowRules.cs`.
- Definition of done: two new rows in `docs/release-readiness.md`: `WK-BGPAUSE` (OPEN: the walk is owed) and `G-NETPAUSE` (OPEN: the
  payment guard before the default turns ON, #2369).
- Still owed: the walk (Windows + Android, with the measure card SB-1 and the script `battery-a52s-5.ps1` that the main chat makes);
  the Apple rows later; the default of the switch: the default ON needs BOTH a good measure AND the zero-relay payment guard of #2369 (its own batch); then a ruling and its own one-line change (`NetPauseRules.DefaultOn`).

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
2. The walk. 3. The zero-relay payment guard (#2369, its own batch, a Claude Fable 5.2 lead; also: remove `flagNetPause` at `ixian:disableDevMode` as the perfb1 keys are, `HomePage.xaml.cs:1909-1916`). Only then the ruling on the default (`NetPauseRules.DefaultOn`).
4. Later batch: the two stale C# comments of #2365 (`SNotificationPrefs.cs:155-162`, `SPushService.cs:184-186`).

## 4 · Questions for Damir
Q-1 (#2369, does not stop this batch — the switch ships OFF): a payment confirmed in the first seconds after a return (also right
after the device-credential screen of the payment confirm) can be built with no relay and is sent to nobody while the page says sent.
Its mirror case: no relay at the confirm's fee, relays at the send → the wallet pays more than it showed. Options: (a) a small guard
batch (Claude Fable 5.2 lead) before the default turns ON — recommended; (b) the switch stays OFF for v1; (c) only the Core ask
NETPAUSE-4. And for the BE handover (the gate row): the guard exists, or Damir accepts the Developer row (ten taps in any build) as the
residue, or the row acts only in a developer build. Recorded for the walk: the measure is half of the default (#2337 (4)); lever 7 is counted as a lower
bound (`sectornodes=` of card A-BG-1, Core's duplicate warn line, #2341 (3)).

## 5 · PowerShell (Damir's PC) — read the branch
```
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git log --oneline -5 origin/work/bgpause
```
