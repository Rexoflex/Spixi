# Handoff — merge train 14 (`train14`), 2026-12-31

## 0 · State
- `work/train14` = `redesign/frontend` @ `a1bc6b2c` (train 13, merged: 64) + eight `--no-ff` merges, in the order in which they came: `walkfix13` @ `16d777eb`, `revfix15` @ `bb8d7548`, `lean5` @ `c0124085`, `clean11` @ `84cde4ed`, `cleancss` @ `22916f10`, `lean2` @ `b9924b15`, `clean13` @ `70245636`, `scanfix` @ `84b9013c` (#3561). Between and behind them the small commits of #3562 and #3563. No feature.
- Numbers: smoke `CLEAN`, 8870 pass (one full run, alone, on the last tree) · CSH `pass=1617 fail=0` · app C# code lines 68,479 · switches 78 · verbs 202 · the `--check` gates, `cs-syntax-check`, the bridge contract, the isolation check, size PASS, gate-diff 7 items MISSING 0 · MSBuild harness `--fake` 127 and `--real` 118 runs, every scenario held · deliberate breaks: `lean2` 18 of 18, `walkfix13` 24 of 24, `revfix15` 58 of 58, `scanfix` 48 of 48, the name rule 8 of 8, `revfix2` 45 of 45 (§ 3).
- ⚠ C# UNCOMPILED on the joined tree. With code: `App.xaml.cs`, `SpixiContentPage.cs`, `SpixiContentPage.KeyCover.cs`, `LockPage.xaml.cs`, `LockGuardRules.cs`, `LaunchPage.xaml.cs`, `SettingsPage.xaml.cs`, `HomePage.xaml.cs`, `SingleChatPage.xaml.cs`, `SingleChatPage.MediaOrigin.cs`, `MiniAppPage.xaml.cs`, `AppNewPage.xaml.cs`, `Node.cs`, `SNotificationPrefs.cs`, `SeenGate.cs`, `SAppDeclines.cs`, `MiniAppStorage.cs`, `SMemberName.cs`, `MemberNameRule.cs`, `WipeRest.cs`, `ViewerImage.cs`, `ChatHeal.cs`, `S10FixRules.cs`, `S11ChatRules.cs`, `AuditRules.cs`, `AddAgainRules.cs`, `GroupAvatarRule.cs`, `DownloadsIndex.cs`, `SConfirm.cs`, `SPayments.cs`, `VoIPManager.cs`, both Apple `SPushService.cs`, `Spixi.csproj` with the three iPhone files that the Mac compiles. The other changed files: comments only. Alone, `walkfix13`, `revfix15` and `lean5` compiled green on five targets (30 December).

## 1 · Rows and tests of each batch in the joined tree
| Batch | New smoke rows | New C# tests | App C# code lines | Switches |
|---|---|---|---|---|
| train 13 | (8843) | (1604) | (69,057) | (78) |
| `walkfix13` | 8 | 1 | +1 | 0 |
| `revfix15` | 8 | 8 | +54 | 0 |
| `scanfix` | 11 | 4 | +11 | 0 |
| `lean2` | 0 | 0 | −164 | 0 |
| `lean5` | 0 | 0 | −478 | 0 |
| `clean11`, `clean13`, `cleancss` | 0 | 0 | 0 | 0 |
| the join (#3562) | 0 | 0 | −2 | 0 |
| Sum | 8870 | 1617 | 68,479 | 78 |

## 2 · The joins, read
- **A function that one branch took out and another one calls:** none. `lean2` took out the short forms of `chatThumbFor` and `voiceInfoFor`, `ViewerImage.dataUriOf` and one `deleteLeftLast`; no file of any platform names them. The Windows C# type-checks; the other platforms were searched.
- **The name of a contact:** two rules met, and they are one now (#3562).
- **A new or restored account:** the wipe is over before the welcome screen; a restore reads the whole file, moves the folders, sets the preferences, then the page defaults go out with the automatic download off. No line of the three batches depends on the order of another one.
- **The project file:** the one of `lean5`, byte for byte.
- **The word batches:** `RESULT EQUAL` for each merge. The comment of `Node.connectToNetwork` is the one of `revfix15`, which says what the wipe does now.
- **Hand-run tools (L489):** two were red with every pin green: `pins-revfix2/keycover-run` counted 32 rows of 34, and `pins-revfix3/flow-run` did not know a class. Both mended.
- **Page limits:** `chat.html` and `index.html` are smaller than on the base. No limit is raised.

## 3 · Review
- Two rounds (#3565): MAJOR 2, MINOR 8, NIT 9; then MAJOR 0, MINOR 1, NIT 0. The two sentences of the last mend (`docs/walk-train14.md`, S-AND) had no reader; no code changed after round 1.
- Deliberate breaks: three were red in one more row than planned while other work ran beside them (a test with a clock, a page test); each was red for exactly its reason when it ran alone. `pins-revfix12/breaks.mjs` has 36 of 50 as planned: 8 of its texts were gone on the base already, and in 6 a later test is red too. Its list wants a new pass in a later batch.

## 4 · For whoever comes next
- A new place in C# that shows the name of a contact asks `MemberNameRule.shown`; in the pages `realNick`.
- The dead style rules that `cleancss` names stay for their own batch.
- The handoffs of the batches hold, but for their numbers and their walk sheets: `docs/walk-train14.md` replaces those.

## 5 · Owed
- The compile for four targets; the walk `docs/walk-train14.md` (12 cards, about 65 minutes). Two Apple cards later.
- The packet P187 (`revfix15`) read by the backend engineer.
