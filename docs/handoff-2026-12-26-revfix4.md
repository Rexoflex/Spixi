# Handoff — revfix4, 2026-12-26

## 0 · State
- `work/revfix4` from `work/texts1` @ `5d73be25`, with `redesign/frontend` @ `e03d3e61` merged in as its first commit. The third batch of chain B of the review fix train. DECISIONS #3051–#3054 · L457 · no packet · no switch.
- Numbers: `smoke test CLEAN — 8526 pass` (8499 on the merge + 27 new rows, none retired) · CSH 1353 · `size-check` PASS · the `--check` gates · `gate-diff` MISSING 0. **C# not compiled here: `Spixi/Meta/Node.cs`** (one line). Review: `docs/review-brief-revfix4.md` § 3.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| The notice, the update with no row, the payment cards | `src/shells/chat.html`: `acceptedEventMatch`, `updateMessage`, `txView`, `onePerPayment`, `updateTransactionStatus`, `updatePaymentRequestStatus` | #3051 |
| A sent text is held until C# answers | `src/shells/chat.html`: from `fieldDraft` to `settleEarly`; `noteOwnRow`, `clearInput`, `cdpong`, `putBack` | #3052 |
| The limit of the format marks | `src/components/msg-format.js`: `FMT_MAX`, `ctx.left` | #3053 |
| The payment sheet, the account name, the notification | `enrichTx` in `home.html` · `commitSave` in `settings.html` · `notificationTextForType` in `Node.cs`, `Spixi/Resources/Raw/lang/*.txt` | #3054 |
| Pins and 77 breaks | `scripts/pins-revfix4/` | |

## 2 · For whoever comes next
- **Do not remove `ixian:cdping` / `cdpong` with the speed probes** (`SpixiContentPage.cs` calls it TEMPORARY): the page needs the answer to know that a send was refused. `b-send` C3 goes red.
- **`agt`, `ag3`:** a new way to send (a thread, the AI field) must call `holdSend(text, ctx, tapSecond())` right after its verb, and C# must push the row and `clearInput` in one run, as `onSend` does. `clearInput` empties nothing now; the composer empties its own field.
- **A push that makes a row** (another verb than `addMe`, `addThem`): `updateMessage` makes no row any more, but in an agent chat with "edited".
- **`revfix13`** works on the C# half of the payment cards; the page half is `txView`. The details stand in the project docs.
- One open point about the cost of a full log is with the main chat (the private status doc).
- **`pins-qtools/e-props` F4** has one more text (`b* … *a`, no mark in it): with the limit of 200 marks the older texts stop early, so its break `F4-scan` was no longer caught; now it is.
- **`Node.cs` is held by a hash** in `pins-pushoff/a-cs` a9, and the 14 language files in `pins-honesttick/b-cs` b9: both re-based here (one line each). Chain A changes the same files: at the join make the hashes of the joined files.
- `src/strings/draft/*.legacy-additions.txt` (five old lists) still name the old key; nothing reads them.

## 3 · Owed
The walk `docs/walk-revfix4.md` (Windows, A52s; 5 cards) on the ONE build of the train's last batch. One look on Apple at A-SEND.
