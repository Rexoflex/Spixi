# Handoff — revfix15, 2026-12-30

## 0 · State
- `work/revfix15` on `work/train13` @ `209d6fa5`: the app's code in one commit for each part, the tests, the records. DECISIONS #3491–#3494 (#3495–#3500 stay empty) · L491 · packet P187. No verb, no push, no switch, no page, no build script; nothing under `src/`. No change in Ixian-Core.
- **C# UNCOMPILED by the app's project:** `App.xaml.cs`, `SpixiContentPage.cs`, `SpixiContentPage.KeyCover.cs`, `LockPage.xaml.cs`, `SettingsPage.xaml.cs`, `MiniAppStorage.cs`, `WipeRest.cs`, `LockGuardRules.cs`, `Node.cs`, `SNotificationPrefs.cs`, `SeenGate.cs`, `SAppDeclines.cs`, `SPeerRows.cs` (a comment), `SMemberName.cs`, `MemberNameRule.cs`, `HomePage.xaml.cs`, `VoIPManager.cs`, `Platforms/iOS/SPushService.cs`, `Platforms/MacCatalyst/SPushService.cs`. The whole Windows C# was type-checked against the libraries; the two Apple files were not.
- Numbers: @@NUMBERS@@

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| Windows: who has the keys under a lock | `SpixiContentPage.KeyCover.cs`, `pagesOnScreen`, two events in `CreateWindow`, one line in `LockPage` | #3491 |
| Delete account: three folders, the storage in memory, the network step | `WipeRest`, `MiniAppStorage`, `wipeEverything` | #3492 |
| One rule for a notice (iPhone, Mac) | `SNotificationPrefs.rowGoes`, `SeenGate.noticeGoes`, both `SPushService.cs`, one field that the loop of `Node.cs` writes | #3493 |
| Names in every private group; declined invites local only; the message that declines a call | `SMemberName`, `MemberNameRule` and three callers, `SAppDeclines`, `VoIPManager` | #3494 |

## 2 · For the join
- **`SettingsPage.xaml.cs` has 1,700 lines, as on the base:** the size rule lets no file over 1,500 lines grow, so four comments of `wipeEverything` stand in fewer lines. A branch that changes the same comments meets them.
- `WipeRest.empty` is one method for the cache folders and the account folders; `cacheCopies` calls it.
- `App.sweepStrandedCover` does not ask for the keys at its end any more; the event of the window does.
- `SNotificationPrefs.cs` has a `using System.Linq;`, `MiniAppStorage.cs` too.
- Stored hashes in `pins-defaultsb`, `pins-pushoff`, `pins-lockb` and `pins-revfix2` are of this branch: make them again on the joined tree.
- `scripts/pins-small2/leave-run.mjs`, `pins-avatarheal/run.mjs`, `pins-clean1/storetrace-run.mjs` compile app files that changed here: @@HANDRUNS@@
- The walk sheet names `train14.ps1`: the join puts its script there (the sheet says which steps).
- `scripts/device/account-files.ps1` counts three kinds more. It ran under PowerShell 7 against a stand-in for `adb`, not on a phone.

## 3 · Owed
The first compile on five targets · the walk `docs/walk-revfix15.md` (5 cards, about 31 minutes; one is for the Apple day) · P187 read by the backend engineer.
