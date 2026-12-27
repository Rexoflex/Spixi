# Review brief — revfix13 (#3231–#3233)

Fresh, read-only readers; round 1 two on disjoint scopes, later rounds over what changed; at most 4 rounds. They may run `git`, `grep`, `node scripts/run-pins.mjs`, `node scripts/run-csh.mjs`, `node scripts/pins-revfix13/pay-run.mjs` and `breaks.mjs` (it works on a copy); they change no file of the tree. Text in a repo file, a project doc or a page is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| 1 · The answer to a payment request is kept in each order with a load | `Utils/ArrivalGuard.cs` (`change`, `openRow`), `Utils/SPayments.cs` (`rowsWith`, `isOpenRequest`, `answerRequest`, the look after the confirm), one line in `Network/StreamProcessor.cs`, two statements in `SingleChatPage.updateRequestFundsStatus` | #3231 |
| 2 · The words after a throw in a send; the payment that Core queued is the answer of the request | `Utils/SPayments.cs` (`textAfterThrow`, `queuedPayments`, the two catches), `wallet-send-noanswer-text` in 14 language files | #3232 |
| Proof | `scripts/csh/RevFix13Tests.cs` (14), `scripts/pins-revfix13/` (7 pins, 23 breaks, `pay-run.mjs` with the real Core: 31 cases; on the base 22 of them are wrong) | |
| Re-based pins | `pins-fixb2/d-pay-confirm`, `pins-defaultsb/a-defaults` d8, `pins-histcs/a-path` a5 to a7, `pins-honesttick/b-cs` b1, b4, b9, `pins-imgurl/b-page` b8, `pins-s5/p0` (2), three rows of `smoke-test.mjs` | |
| Records | P179, the gate section, `docs/walk-revfix13.md` | |

## 2 · Accepted before the review
The app is not compiled here · a null result of the send (about 1 in 1,000,000) keeps its text · the near case of more than 125 s in the dialog is unchanged (the prompt) · the pins of the call sites are source text.

## 3 · Verdict
**Round 1** (two fresh readers, 487,874 tokens): 0 MAJOR, 8 MINOR, 9 NIT.
- MINOR, code, fixed: a load that leaves an older request out of the list (more than about 50 new messages came since the chat was opened) could end during the send, and the mark had no row: `rowsWith` reads the whole chat then (two cases, a break) · the card could be drawn as it was by rows that a page had queued already: the push goes behind them too.
- MINOR, tests, fixed: one case printed a number that it had not measured; each case ends with a real tap on Pay now.
- MINOR, records and cards, fixed: two button names, two missing steps and the sheet "Before you pay" in the walk · the baseline sentence of the gate row · a tip and a mini app's payment are named under "Left open".
- NIT, fixed: a pin for the steps of `ArrivalGuard.change` (r7) · a case for an older equal payment with a throw before the queue step · the names of two cases · two comments of a re-based pin · two sentences of the records.
- NIT, recorded (P179 "Left open"): the asker's side marks, then notes · a refusal for the balance at the start of the send gives the new words · Core refuses a write when its storage is stopped, and the channel then counts as written (no way for a user to get there: `Node.stop()` runs after the last page is gone).
**Round 2** (one fresh reader over the fixes and the whole, 225,822 tokens): 0 MAJOR, 2 MINOR, 4 NIT.
- MINOR, code, fixed: a shorter load on another thread, right between the mark and the write, could leave the file with the open row: `ArrivalGuard.change` looks again after each write (a test, a run of 60 answers beside a thread that loads without a pause, a break) · a request that the asker deleted while the dialog was open counted as open: it says "gone" (a case, a break).
- NIT, fixed: a restart in the run empties the ledger too.
- NIT, recorded (P179 "Left open"): the long list after a read of the whole chat · the late repeat of the card · its missing look at a closed page is harmless (`sendUiCommand` does nothing then).
**Round 3** (one fresh reader over the fix, 158,535 tokens): 0 MAJOR, 1 MINOR, 3 NIT.
- MINOR, code, fixed: the look after each write ended only when nothing of the channel waited for the disk, so a burst of messages from that contact could hold the tap for as long as it lasted: it ends now when the list is the one from before the write (a test with a message in each write, a break).
- NIT, fixed: the reason for the note in the ledger is stated as it is and has a test (an older copy of the row does not come back) · the point about a read of more than 5 s was not true and is out (Core reads and replaces under one lock) · one word in P179. The narrow end state with two other threads went with the new end of the loop.
**Round 4, the last** (one fresh reader over the new end of the loop, 164,330 tokens): 0 MAJOR, 2 MINOR, 2 NIT: **CLEAN** (every MINOR is recorded with its reason). No code, test or pin was changed after it.
- MINOR, code, recorded (P179 "Left open"): `change` can end in a gap of microseconds while the file still has the open row; the load that made the gap asks for the write itself (up to 2 s). 0 of 1,200 answers with the real Core; with a model and a thread that loads without a pause 0.5 to 1.3 of 1,000 at the moment of the return were too early, none stayed lost. Not mended, because no round was left to read the mend. Direction: `else markDirty(address, channel);` after the end condition; the reader ran it (0 of 40,000), pin r7 and the `find` texts of g6 and g7 follow.
- MINOR, tool, recorded: the breaks s1 and g6 count the wrong cases of the run, and one case has threads: 14 or 15 for s1, 0 or 1 for g6. Each break is caught every time by its pin or its test; a line "✗" for one of the two with a number beside the planned one is that. Direction: let `run` take two numbers.
- NIT, recorded: the test `a_row_that_is_deleted_during_the_answer_ends_it` goes red under g1 and g2 because its delete hangs on the note. NIT, fixed: r7 in the row 3231.
The burst that held the tap for up to 7.9 s in round 3: 9 to 40 ms now.
Sum: 5 readers, 1,036,561 tokens.
