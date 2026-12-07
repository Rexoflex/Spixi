# Handoff 2026-12-06 — mediagate2: the Settings row shows C#'s copy, C# sends the word again, six Developer rows (WALK-READY)

File name: `docs/handoff-2026-12-06-mediagate2.md`. Read this FIRST, then DECISIONS #2316–#2324. Number block of this session:
#2316–#2330 (used: #2316–#2324; #2325–#2330 stay empty) · lessons L379–L381 (used: all three) · packets P135–P138 (used:
P135–P137; P138 stays empty). The main chat gives the next block; it writes the next prompt.

## 0 · State
- Branch: `work/mediagate2` · base: `redesign/frontend` @ "Merge pull request #39 from Rexoflex/work/codeqlfix" (`a3d501cb`, merged into the branch; the batch started on `a522c5c6`) ·
  push: made AFTER the last commit, each commit read back through the GitHub API (#1546 (3)) · pull request: Damir opens it with
  the compare link `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/mediagate2?expand=1` (the title and the
  description to paste are in `claude/session-mediagate2-status.md` and in Mission Control) · merge = Damir (a merge commit, #1505).
- CI (`redesign-ci`): not run at the time of this commit — it runs on the pull request that Damir opens.
- Smoke: the final tree (the merged tree) — **`smoke test CLEAN — 8181 pass`** (= 8145 of the base + 36; try 2 of 2, observed 2026-12-07; try 1 ran on `d1f171c9` with 8176 = 8145 + 31 by the split proof of #2179 (2)): `docs/review-brief-mediagate2.md` § 5 (the integrated tree before review, on `a522c5c6`: `smoke test CLEAN — 8144
  pass` = 8113 + 31) · cloud twin, `npm ci` → jsdom 29.1.1, `../Ixian-Core` @ `097341a`, .NET SDK 10.0.115,
  `TZ=America/Los_Angeles` · CSH **1142** (= 1115 + 27).
- Checks: `build-shells --check` ✓ · `build-locales --check` ✓ · `cs-syntax-check` ✓ (the Fable builder) · `size-check` PASS.
- Review: CLEAN at round 5 (MAJOR per round 0 · 0 · 0 · 0 · 0), `docs/review-brief-mediagate2.md` § 5 · models: lead Claude Opus; builders Claude Opus (item 0, item B, the rest of
  item A's tests, the pin re-bases, the pins of review rounds 2 to 4) and Claude Fable 5.2 (item A's code, first run, and its three review fixes); readers Claude Fable 5.2
  (security-only, the settings privacy row, the C# sender) and Claude Opus (pins, Developer rows, the fixes, records); five rounds.
- ⚠ C# UNCOMPILED: `Spixi/Pages/Settings/SettingsPage.MediaWord.cs`, `Spixi/Pages/Chat/SingleChatPage.MediaWord.cs`,
  `Spixi/Pages/Settings/SettingsPage.xaml.cs` (three lines edited in place, `:316`, `:1132`, `:1458`, and a comment), `Spixi/Meta/SAutoDownload.cs` (one reader),
  `Spixi/Pages/Dev/DevPage.xaml.cs` (csh compiles `SpixiFlags.cs` and `SwitchRowRules.cs`). CI compiles Windows; the walk's
  Android build is the first Android compile.
- Definition of done: no row of `docs/release-readiness.md` changed.
- Still owed: the walk (Windows + Android, with the memlean OFF / ON tour pair); the Apple rows later; the questions of § 4.

## 1 · What this session did
| Item | Result | Evidence | DoD row |
|---|---|---|---|
| A1 the Settings word | the row "Load pictures and GIFs" shows C#'s copy (Off before the first list, Off when C# cannot read it; sent again each time a parked Account page is shown again, review round 2); a pick sends it back; only the user's flip changes it | `src/shells/settings.html:763-764`, `:1692-1694`, `:1834`, `:1850`, `:2551-2557`; `SettingsPage.xaml.cs:316`, `:1458`; `SettingsPage.MediaWord.cs`; pins `a-settings`, `a-cs`; csh `MediaWordTests`; #2316; P135 | — |
| A2 the re-send | the Settings verb's write tells every open chat page the ONE fail-closed word | `SettingsPage.MediaWord.cs` `writeLoadPictures`; `SingleChatPage.MediaWord.cs`; pin `a-chat`; #2317; P136 | — |
| B the Developer rows | six rows, the switch door of the walks; `walk-switches.sh` kept as Debug-only | `SwitchRowRules.cs`; `DevPage.xaml.cs:278-286`, `:427-442`; `src/shells/dev.html`; pins `b-dev`, `b-cs`; csh `SwitchRowTests`; #2318, #2319; P137 | — |
| 0 the crashing pin | condition waits; no throw leaves the module | `scripts/pins-mediagate/a-shell.mjs`; #2320 | — |

## 2 · Walk
Sheet: `docs/walk-mediagate2.md` = the page "Spixi walk — mediagate2" (30 cards: set-up 5, Windows 12, Android build 3, Android 8,
Apple 2). Result: owed. It holds the memlean OFF / ON tour pair (A-TOUR-OFF, A-TOUR-ON, A-CMP, by the Developer rows, no
`run-as`), the avatar part of card A-PIC (A-AVATAR), the card W-6 of mediagate that was N/A (W-AUTOOFF), and the empty-store
route (3) of W-GATE by a rename of the id file (W-EMPTY, W-BACK).

## 3 · Proposed next steps (the main chat decides)
Outcome: a user who set "Load pictures and GIFs" Off sees Off in Settings on an empty page store, and no pick turns it On.
1. Damir opens the pull request; the main chat reads `redesign-ci`.
2. The walk of `docs/walk-mediagate2.md` (Windows + Android); the memlean pair closes `n-20261128-mem-levers-l1-l2-l5` (the
   main chat).
3. A later item: `SpixiFlags.leaveDevMode()` removes the keys of the Developer rows (P137); the 39 pin modules and 18 inline
   blocks with a fixed boot wait (`n-20261204-pin-fixed-boot-waits`, #2320).

## 4 · Open questions and dials
| For | Question (with its options) | Blocks |
|---|---|---|
| Damir | Route R4 (key `'off'`, C#'s copy On — an Off set under an older exe, or an Off whose write to C# failed): the row shows On, and a pick keeps C#'s copy On where the base lowered it (C#'s auto-download and offer previews follow the row). (a) keep A1 as ruled (Recommended: Settings shows C#'s value; the user's next flip fixes it) · (b) A2 in a later batch: the row and the pick = the stricter of word and key | nothing |

## 5 · Recorded, not changed
- A stored 0 of the six rows survives leaving Developer mode (P137; outside the file areas).
- The flip is not confirmed by C# (no word back after the write); a failed write leaves the row on the user's choice (P135).
- In the default configuration (S20G ON) the re-send reaches no page; an Off → On re-send does not replay skipped offer
  previews; `SingleChatPage.onLoad` builds its own word from the getter that is On on a failed read (P136; P134 route 4).
- The comment of `src/components/settings-screens.js:966-987` still calls the media row frontend-only (outside the file areas).
- R1 +94 against +70 (#2322: the review fixes, counted without packing).
- The re-present word: C# hands the word to the WebView before the reveal; the stage is input-live from the reveal, so the
  guard is script-before-input order in the WebView (for the BE review); an input that came first would meet the old word (a flip there is moved back by the older word: row On, C#'s copy Off, key
  `'off'`, and the next pick sends `:1`); no walk card makes a parked re-present with a changed copy (pins s12–s14 and k6 hold it; P135).
- Inherited, outside the file areas: while a phone Account page is parked, `setCapDev` cannot rebuild the hub (`scheduleRebuild`
  stops on `exiting`) and `onRepresented` keeps a mounted hub, so a dev cap revoked while parked can leave the Developer row until
  the next rebuild.

## 6 · Lessons (also appended to docs/lessons.md)
- L379 — a jsdom pin waits for the shell's ready signal and keeps every throw inside the module (#2320).
- L380 — a word that replaces a page's own store fails CLOSED where C# cannot read its copy (#2316).
- L381 — save interrupted work as patches with blob ids; list dependent tests exactly in an older break runner (#2320, #2324).

## 7 · Repo commands for Damir (PowerShell, one line at a time, no `&&`)
How to check out and build the branch:
```
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/mediagate2
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
```
- Windows: wipe `Spixi\obj` + `Spixi\bin` (C# changed; the walk's S-WIN line deletes long paths too), build in Visual Studio,
  start with **Ctrl+F5** (#1844 (1)), **never `dotnet build`** for a run (#663).
- Android: the walk's T-ABUILD (the dev Release build, `adb -d install -r`).
- The BUILD rows name what only this build shows (the six Developer rows; `[FLAGS] mediaword settings=1 resend=1`).

Normal path (#1546): the session pushed `work/mediagate2`; Damir opens the compare link of § 0, checks "base repository:
Rexoflex/Spixi · base: redesign/frontend" and clicks "Create pull request" with the pasted title and description. Do NOT use
the link that `git push` prints (`…/pull/new/…`): on a fork it opens the pull request against `ixian-platform/Spixi`.
After the walk: paste the results in the main chat; Damir merges with "Create a merge commit" (#1505).
