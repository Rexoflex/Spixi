# Handoff — merge train 10 (`train10`), 2026-12-27

## 0 · State
- `work/train10` = `work/train9` @ `c4899e13` + three `--no-ff` merges: `work/small1` @ `cc614d1b`, `work/revfix13` @ `11733fc1`, `work/pushfix` @ `4506aeb0` (#3281), then one commit of records with the walk sheet. Nothing is merged into `redesign/frontend`; nothing ran on a device.
- Numbers: `smoke test CLEAN — 8656 pass` (8636 + 4 `small1` + 7 `revfix13` + 9 `pushfix`), one run · CSH `pass=1482 fail=0` · the `--check` gates · the bridge contract · `cs-syntax-check` · size PASS (app C# code lines 67,529, switches 71) · gate-diff MISSING 0 · isolation check OK · with the real Ixian-Core `097341a`: `pins-revfix13/pay-run` 31 of 31, `pins-small1/run proof` and `theme` green · deliberate breaks: `small1` 16 of 16 and `revfix13` 23 of 23 (before the merge of `pushfix`, which changes none of their files), `pushfix` 46 of 46 and `syncfix` 42 of 42 on the joined tree · the real push code over the stand-in SDK: 105 and 47 checks, 0 red. The suites of `ag3` and `bub1` did not run again: no file that they break differs from the tree of their last run.
- ⚠ C# UNCOMPILED: `SpixiFlags.cs`, `SAgentChat.cs`, `AgentChatRules.cs`, `SwitchRowRules.cs` (train 9) · `MainActivity.cs`, `NetworkProtocol.cs`, `ProofStart.cs` (`small1`) · `SPayments.cs`, `ArrivalGuard.cs`, `StreamProcessor.cs`, `SingleChatPage.xaml.cs` (`revfix13`) · `SPushService.cs` (Android, iPhone, Mac, Windows), `SNotificationServiceExtension.cs`, `SPushPrefsShare.cs`, `NotificationService.cs`, `SpixiPushGate.cs`, `SNotificationPrefs.cs`, `PushSignOffRules.cs`, `Node.cs`, `LaunchPage.OldAccount.cs`, `SettingsPage.xaml.cs` and the package OneSignal .NET 6.2.3 in two projects (`pushfix`).

## 1 · Rows and tests of each batch in the joined tree
| Batch | New smoke rows | New C# tests | App C# code lines | Switches |
|---|---|---|---|---|
| `small1` | 4 | 1 | +19 | 0 |
| `revfix13` | 7 | 14 | +57 | 0 |
| `pushfix` | 9 | 8 | +98 | 0 |
| Sum (with train 9: 8636 · 1459 · 67,355 · 71) | 20 → 8656 | 23 → 1482 | 67,529 | 71 |

No pin value was made again: no two of the four sides change the same app source file. `pins-honesttick/b-cs`, `pins-defaultsb/a-defaults` and `pins-fixb7/c-cs` were joined by git; all sides are whole.

## 2 · For whoever comes next
- **`ArrivalGuard.change` still owes its one statement.** The plain form (`else markDirty(address, channel);`) is wrong for the list of a load that has not run `trimSameSecondHead` yet. The form that passed in the reader's copy: keep the noted row (`noted = row` beside `changed = true`), end also when `!ReferenceEquals(row, noted)`, else mark the channel. With it follow pin r7, the breaks g4, g6 and g7, and one test (a list in which the noted row stands and whose channel is not marked yet).
- **The late second answer of a request** (`updateRequestFundsStatus` behind a page of older rows): at the next change of `chat.html`, a "pending" for the same transaction must not change a card that is done; at the next change of `SingleChatPage.xaml.cs`, put the state into the queue and not the text of the language.
- `docs/walk-train9.md`, card CARDS step 4, says that Spixi asks before Decline: it does not. That sheet is replaced by `docs/walk-train10.md`.
- The parts "For the next sessions" of `docs/handoff-2026-12-27-train9.md` § 3 and "For whoever comes next" of the handoffs of `small1`, `revfix13` and `pushfix` hold unchanged.

## 3 · Review
All readers: fresh, read-only. Round 1, two readers. (a) the joins without `pushfix`, and the one statement: 0 MAJOR, 1 MINOR (the statement: taken out, #3282), 3 NIT (two of them stand in P179 "Left open"). (b) the records, the walk, the script on the PC: 1 MAJOR (steps that an older sheet keeps out of the repo stood in the new sheet; they are out, and the maker of the sheet stops when they come back), 3 MINOR (a claim on a break suite, a false sum of the fees, a card that could pass with nothing tested), 8 NIT, mended. Round 2, one reader, over the join of `pushfix`, the new cards and the mends: 1 MAJOR (a step of the script on the PC could stop with an error in Windows PowerShell 5.1), 1 MINOR (another step said "done" after an error), 3 NIT, mended; nothing in app code. Round 3, the last, one reader over the mends of round 2: nothing in the repo; 1 MINOR (a third step of that script could say "killed" when the phone was lost) and 2 NIT (words of two spare cards), mended in the reader's words and tested with a stand-in phone; no reader has read that last mend of the script.

## 4 · Owed
- The compile for four targets, then the walk `docs/walk-train10.md` (14 cards, about 89 minutes). The three iPhone cards later.
- Of the walk of train 8 (17 cards passed, merged): A-LOCK, W-NEW and W-PASS; they stand in the part "If you have time" of the new sheet.
- P176 (with its question), P177 and P179 read by the backend engineer. A lawyer for sections 7 and 10 of the privacy policy; its last words and the date line are Damir's (card WORDS).
