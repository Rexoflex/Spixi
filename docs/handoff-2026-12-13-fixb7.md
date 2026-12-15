# Handoff 2026-12-13 fixb7 — the store's link re-check, the chip fade, the OneSignal row out of v1, the scanner card, one CodeQL line

Session `fixb7` (Mission Control `fixb7`; prompt `claude/session-fixb7-prompt.md` + `claude/session-fixb7-addendum.md`, the
addendum wins). Rows #2461–#2470, lessons L403–L405, packets P146–P147. Lead Claude Opus; builders Claude Opus (items 1, 3)
and Claude Sonnet (items 2, 4, 5); readers Claude Fable 5.2 (security only; the store file) and Claude Opus (the rest).

## 0 · State
- Branch `work/fixb7` from `redesign/frontend` @ `0152059d` (the merge of pull request 43, train 6). One logical unit per
  commit (the contract; item 1; item 5; item 2; item 3; item 4; the built files and the smoke line; the round-1 fixes; the
  photo1a re-base; the records). Author and committer Damir's identity, unsigned, no attribution line. Pushed once (#1546).
- Gates: CSH `pass=1300 fail=0` (= 1269 + 19 `StoreRecheckTests` + 12 `PushRowTests`) · both `--check` gates and
  `build-legal-docs --check` ✓ · `size-check` PASS (R1 app C# +54 of +60; src +44 of +50; R6: `SettingsPage.xaml.cs` 2,286
  lines before and after, the store 1,427) · smoke: the full run on `75160da` = 8,298 rows (= 8,261 + 37), 8,297 pass + 1 red
  (`pins-photo1a/b-store` b12, re-based in `246a0ff`, green alone). The full smoke of the final tree runs in `redesign-ci`.
- Baseline on `0152059d` (a clean worktree): 8,261 rows, 8,259 pass + 2 timing rows green alone twice (`pins-s4/chat`,
  `pins-leanfollow/c-plain-packaged`, #1827 (4)); CSH 1269; app C# 65,561.
- Review: CLEAN at round 2 (the code) — `docs/review-brief-fixb7.md` § 5 (#2469).
- ⚠ C# UNCOMPILED: `Spixi/Pages/Settings/SettingsPage.xaml.cs`, `Spixi/Meta/SNotificationPrefs.cs`,
  `Spixi/Platforms/Android/SPushService.cs`, `Spixi/Platforms/iOS/SPushService.cs` (the harness compiles
  `ChatMediaStoreRules.cs`, `PushRowRules.cs`, `SpixiFlags.cs`, `SwitchRowRules.cs`).

## 1 · What this session did
| Item | What | Rows |
|---|---|---|
| 1 | The media store looks again after every listing, before each write, move, rename and delete (put, the count, the prune, the scan, wipeKind, the tree delete, the sweeps, the wipe); a refused look makes the count unknown; no open of a file shorter than the header (a FIFO). No switch | #2461, P146 |
| 2 | The Chats filter chips fade at the edge where a chip is cut; scroll and keyboard reach every chip | #2462 |
| 3 | The OneSignal row out of v1: `flagPushRow` default OFF — no cap, no row, the verb refused, the preference reads On, a stored Off opted in again at the start; the tenth Developer row `pushrow` | #2463, #2464, P147 |
| 4 | The scanner opens with no "Allow camera" card when the camera was allowed before (state `starting`, 2 s → the card) | #2465 |
| 5 | The CodeQL line `scripts/pins-pushoff/a-cs.mjs:259` | #2466 |

## 2 · Owed
- Damir: #2467 (the legal texts still describe the OneSignal row: release blocker G-PRIVACY-ROW) · 🟡 #2464 (the start rule
  and the pushoff pin re-base) · 🟡 #2465 (the held latch on the fallback card).
- The walk `docs/walk-fixb7.md` = the page "Spixi walk — fixb7" (https://claude.ai/artifact/MidYKk5nBbweTTqPTDGe2u; Windows + Android; I-ROW, I-SCAN Apple later).
- The check "CodeQL" on the branch head (addendum § C): read in the status doc, or by the main chat.
- Train 7 with `honesttick`: both add the TENTH Developer row on their own branch; the train orders them (`honesttick`
  tenth, `pushrow` eleventh) — `SwitchRowRules.Rows`, `src/shells/dev.html`, `NetPauseFlags.rowAbsent`, the seven row pins
  this batch re-based (`pins-bgpause/a-cs`, `pins-renewkeys/a-card`, `pins-renewkeys/b-cs`, `pins-idlefix/b-dev`,
  `pins-mediagate2/b-cs`, `pins-mediagate2/b-dev`, `pins-mediagate/b-page`), csh `SwitchRowTests`, `AddAgainRulesTests`,
  `pins-walkauto/a-auto` `NOT_AUTO`, the `SpixiFlags.cs` blocks and the hashes of `pins-fixb1/g-sparekeep`,
  `pins-lockb/b-csharp`, `pins-histcs/a-path`.
- Recorded for a later batch (brief § 5): B2-1, B2-2 (the store's tests per leg), D-2, D-3, D-6.

## 3 · PowerShell for Damir (the branch)
```
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git switch work/fixb7; git pull --ff-only
```

## 4 · Lessons (also in docs/lessons.md)
L403 (a differential driver that injects the fixed fault) · L404 (a .NET FIFO reports length 0; only the open waits) ·
L405 (a moved held value: the pin holds the new member too; a walk card that needs Developer mode turns it on).
