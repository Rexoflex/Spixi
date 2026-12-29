# Handoff — merge train 12 (`train12`), 2026-12-29

## 0 · State
- `work/train12` = `work/train11` @ `348f143e` + seven `--no-ff` merges: `small2` @ `6c0c3ca2`, `revfix8` @ `a819a7e5`, `revfix14` @ `6edc697c`, `look1b` @ `6929f5ad`, `ag4` @ `b431dd95`, `clean1` @ `c778ec6d`, `revfix6` @ `def0f6e6` (#3371). `revfix6` stands last and not before `clean1`: it was pushed while the others were joined. Between them two commits of comments (#3372), behind them the join of two calls in `SFileOwners.cs`, the values, the records. Not in it: `commb1`, `clean4`, `avatarheal`. Nothing ran on a device. Train 11 is not walked yet; this branch goes onto `redesign/frontend` after it.
- Numbers: `smoke test CLEAN — 8781 pass` (one full run, alone, on the last code) · CSH `pass=1575 fail=0` · app C# code lines 68,627 · switches 76 · verbs 200 · the `--check` gates, `cs-syntax-check`, the bridge contract, the isolation check, size PASS, gate-diff 22 items MISSING 0 · deliberate breaks: each suite of the batches one time, each break red for its reason: `small2` 28, `revfix8` 37, `revfix14` 42, `look1b` 55, `ag4` 74, `clean1` 18, `revfix6` 72, and nine of four older suites (§ 4)
- ⚠ C# UNCOMPILED by the app's project (56 files, all under `Spixi/`):
  - root, `Data`, `Network`: `App.xaml.cs`, `App.LockGuard.cs`, `TransferManager.cs`, `StreamProcessor.cs`, `StreamProcessor.PushServer.cs`
  - `Meta`: `Node.cs`, `SAppDeclines.cs`, `SAppJoins.cs`, `SFileOwners.cs`, `SNotificationPrefs.cs`, `SPeerRows.cs`, `SThreads.cs`, `SVoicePlayed.cs`
  - `Pages`: `SingleChatPage.xaml.cs`, `.Seen.cs`, `.Threads.cs`, `.Work.cs`, `ContactDetails.xaml.cs`, `HomePage.xaml.cs`, `LaunchPage.xaml.cs`, `LaunchPage.OldAccount.cs`, `BackupPage.xaml.cs`, `SettingsPage.xaml.cs`, `SettingsPage.Forget.cs`
  - `Platforms`: Android `MainActivity.cs`, `PhoneFont.cs`, `SFileOperations.cs`, `SPlatformUtils.cs`, `SPushService.cs` · Mac `SFileOperations.cs`, `SPushService.cs` · iPhone `SFileOperations.cs`, `SPushService.cs` · Windows `SFileOperations.cs`
  - `Utils`: `AgentWorkRules.cs`, `ArrivalGuard.cs`, `CoreMessageWriter.cs`, `FileMatch.cs`, `PageFiles.cs`, `PhoneFontRules.cs`, `RestoreMoves.cs`, `S11MediaRules.cs`, `SAgentChat.cs`, `SAgentWork.cs`, `SConfirm.cs`, `SContacts.cs`, `SPayments.cs`, `SafetyRules.cs`, `SeenGate.cs`, `SpixiContentPage.cs`, `SpixiContentPage.Life.cs`, `SpixiFlags.cs`, `SwitchRowRules.cs`, `ThreadRules.cs`, `UIHelpers.cs`, `WipeRest.cs`

## 1 · Rows and tests of each batch in the joined tree
| Batch | New smoke rows | New C# tests | App C# code lines | Switches |
|---|---|---|---|---|
| train 11 | (8715) | (1521) | (68,304) | (74) |
| `small2` | 11 | 3 | +6 | 0 |
| `revfix8` | 14 | 0 | −9 | 0 |
| `revfix14` | 14 | 9 | +31 | 0 |
| `look1b` | 1 | 2 | +33 | 0 |
| `ag4` | 17 | 19 | +256 | 1 |
| `clean1` | 1 | 3 | −144 | 0 |
| `revfix6` | 8 | 18 | +150 | 1 |
| Sum | 8781 | 1575 | 68,627 | 76 |

## 2 · The joins, read
- **App files that met:** `ContactDetails.xaml.cs`, five places: the new capability word of `small2`, the owner rule of `revfix8` and the opened file of `revfix6`, in the form and the methods of `clean1`; `pins-clean1/dispatch-run.mjs` against the tree without `clean1`: bodies equal, 82,180 addresses equal. `SpixiFlags.cs`, `SwitchRowRules.cs`, `dev.html`: `seennow`, then `agentwork`. No other app file had a conflict.
- **What no conflict showed:** `revfix6` calls two functions of `SAppDeclines` that `clean1` moved to `SPeerRows` (L479). The names that one side declared and the joined tree does not have any more: seven, and no code uses one.
- **The push that wakes the app** (`Node.cs`, `StreamProcessor.cs`, `App.xaml.cs`): while the node starts, a push asks the stored mute first, so a muted chat stays silent; then the first pass of the loop gets the message, one time, and with no chat page on the screen it is counted and notified. A return under the app lock is not "seen". `revfix6` does not touch `Node.cs`.
- **A send in an agent chat:** the four sends of `SingleChatPage` ask `SAgentWork.hold` first; `small2`, `revfix14` and `revfix6` add none. The payment request keeps its own way, as before.
- **The wipe of the account:** `Chats/*.held` goes through `SThreads.forget`, `SFileOwners` and the three sets of `SPeerRows` through the local store and the memory: each new store goes with the account.
- **Notices and threads:** a chat has one notice; it goes when the sum of the unread messages over all its threads is 0.
- **Page limits:** `index.html` 730,832 of 733,184 characters (it was 227 over), `chat.html` 1,036,053 of 1,039,360.
- **Values made again, no rule changed:** the hash of `SettingsPage.xaml.cs` (two pins), of `Node.cs` (one), of `SpixiFlags.cs` (one); nineteen Developer rows in the tests of the harness and in the pins of `ag2`, `ag3`, `ag4`, `agt`, `bgpause`, `fixb7`, `honesttick`, `idlefix`, `look1`, `mediagate2`, `renewkeys`, `s1devscreen`, `walkauto`; the start lines of `coldstart1` and `defaultsb`.

## 3 · Review
Three rounds, four fresh read-only readers. No finding in app code that this train made, in any round. Round 1: (a) the joins in the app code: 0 MAJOR, 1 MINOR (older, § 4), 1 NIT; every hunk of each side is there, read for compile errors on four platforms, the four questions of § 2 read again. (b) values, records, walk, script: 3 MAJOR (all on the walk: a Save button and a "Request" looked for on a page that does not have them, a lost command on a spare card), 6 MINOR, 3 NIT; no value hides a weaker rule. Round 2, one reader, the mends: 2 MAJOR (a break of an older suite that could not turn red; a question of the page that a card did not name), 3 MINOR, 2 NIT. Round 3, the last, one reader: 0 MAJOR, 3 MINOR, 2 NIT, all on words of card INFO and on that one break. They are mended as the reader wrote; no reader saw this last form, and the break ran. No app code changed after round 1.

## 4 · For whoever comes next
- A new Developer row goes behind `agentwork` and moves the same files; `pins-ag1/undo.mjs`: the class that stands last goes out first.
- `index.html` has 2,352 characters of room, `chat.html` 3,307.
- For the main chat, not mended here (no batch of this train changes the file, and a join adds no feature): declining a call with a message in an agent chat whose agent is just stopping sends the text at once; the four sends of the chat page wait (at most 6 s). One line in `VoIPManager.cs`, for a small batch.
- Four older break runners held texts that the batches of this join moved (`pins-agt`, `pins-revfix10`, `pins-ag1/breaks-b`, `pins-revfix4`): the texts are made again, and the nine breaks ran, each red for its reason. `pins-revfix12/breaks.mjs` does not run through since `agt`.
- The handoffs of the seven batches hold, but for their numbers and their walk sheets: `docs/walk-train12.md` replaces those.

## 5 · Owed
- The compile for four targets; the walk `docs/walk-train12.md` (16 cards, about 95 minutes), after the walk of train 11. Two Apple cards later.
- The new packets of the batches (P178, P179, P180, P183 to P186) and the changed ones (P167, P168, P177, P18, P182) read by the backend engineer.
