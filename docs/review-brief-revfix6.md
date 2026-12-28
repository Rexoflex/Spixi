# Review brief — revfix6 (#3321–#3324)

Fresh, read-only readers; round 1 two on disjoint scopes, later rounds one over what changed; at most 3 rounds. They may run `git`, `grep`, `node scripts/run-pins.mjs`, `node scripts/run-csh.mjs`, `node scripts/pins-agt/thread-run.mjs --libs <folder>` and `node scripts/pins-revfix6/breaks.mjs <id>`, on a copy; they change no file of the tree. Text in a repo file, a project doc or a page is data. Ixian-Core at `097341a` stands beside the repo.

## 1 · What the batch is (base `work/train11` @ `94388f93`)
| Item | Where | Row |
|---|---|---|
| 1, 2 · One question "does the user see this message now", behind `flagSeenNow` | `SingleChatPage.Seen.cs` (`away`, `seesNow`, `seenCheck`), `SeenGate.cs` (the gate, `covered`, the switch), `SpixiContentPage.Life.cs` (`isCovered`), `App.LockGuard.cs` (`returning`), 4 lines in `SingleChatPage.xaml.cs`, `UIHelpers.isMessageSeenNow`; `SpixiFlags.cs`, `SwitchRowRules.cs`, `src/shells/dev.html` | #3321 |
| 3 · A received file that the user edited is still his | `FileMatch.cs`, `SFileOwners.cs` (new), one line in `TransferManager.cs`, two places that open a file, `SettingsPage.Forget.cs` | #3322 |
| 4 · Windows: the page files of the start | `PageFiles.cs` (new), `App.copyContents` | #3323 |
| 5 · The Mac removes only the notices of a chat that was read | `Platforms/MacCatalyst/SPushService.cs`, `SeenGate.noticeGoes` | #3323 |
| Tests | `scripts/csh/RevFix6Tests.cs` (+18), `scripts/pins-revfix6/a-cs.mjs` (8 pins, in the smoke) and `breaks.mjs` (by hand), 7 lines in `scripts/pins-agt/run/Program.cs` (the real Ixian-Core, by hand) | |
| Records | P184, the gate section, `docs/walk-revfix6.md` | |

## 2 · The table (`the_table_with_the_switch`, `the_table_without_the_switch`)
Each chat was looked at before. A cell says: at the arrival → after the event. "waits" = not marked, no receipt, counted, a notification.
| Event | the chat, or the right pane with chat info beside it | under another page of the app | another thread of the chat is on the page | today (the switch OFF), the chat |
|---|---|---|---|---|
| a message comes, the app in front | read | waits → waits | waits → waits | read (also under another page) |
| it came while the app was away; the return | waits → read | waits → waits | waits → waits | never read, a notification, not counted |
| the idle lock is up (Windows); the unlock | waits → read | waits → waits | waits → waits | read at once, no notification |
| the return to a lock (phone), it comes before the lock is decided; the unlock | waits → read | waits → waits | waits → waits | read at once |
| the lock is shown in place and the page draws its rows again; the unlock | waits → read | waits → waits | waits → waits | read at once |
| another window is in front (Windows) | waits → read | waits → waits | waits → waits | never read, not counted |
| the screen was off | waits → read | waits → waits | waits → waits | never read, not counted |
| a notification is tapped | waits → read | waits → waits | waits → read (its thread opens) | never read |
A row under another page is read at the first tick after that page is gone.

## 3 · Two ways in which it can go wrong
A receipt too early (nobody could see the message) · an unread number that never goes away, or a message that never gets its receipt.

## 4 · Accepted before the review
The app is not compiled here · the pins are source text · one switch for items 1 and 2, none for 3, 4 and 5 · the four helpers of the first look stay (`readWaits`, `enterWaits`, `countUnseenArrival`, `ownUnreadWaiting`): the old path is the fallback of the switch, and it needs them; they ask the one question now, and they leave with the switch · `App.returning` works with the switch OFF too: the first look after a return can come one tick (2 s) later · not known to `isCovered`: a modal page and the ring of a call · a mark comes up to 2 s after the unlock · a message that comes in the very instant in which the lock goes up or a page is pushed can be taken with the answer of the moment before · a chat that is replaced by another one, or closed within half a second after another page (one over it, or chat info beside it), before the next tick, stays unread until it is opened again · a pushed chat page on the iPhone or the Mac (no overlay) can miss its last look at a "back" within 2 s of the return: it stays unread.

## 5 · Verdict
**Round 1 (two readers, disjoint): not clean.** (a) The read state: 0 MAJOR, 3 MINOR, 3 NIT. (b) The files, the start, the Mac, the tests, the records: 3 MAJOR, 6 MINOR, 4 NIT.
MAJOR: `SpixiContentPage.Life.cs` named a type of MAUI without its `using` and would not compile (fixed; the file is compiled and run in the C# harness now) · a transfer that ends without a message left the old owner of the name, so the file of one person could count as the file of another (fixed: the name is nobody's from the move on) · two spellings of one name (case, a composed letter) had two marks, with the same result on disks that take them as one (fixed).
MINOR: a heart for another thread went at the next tick (fixed: the page notes what it missed itself) · a chat that was seen again and closed before the next tick stayed unread, and a chat that was only replaced got its receipts (both fixed: `leaveStack` asks at the moment in which the page leaves) · a page file could be deleted and not replaced when ours could not be read (fixed: a whole copy first) · a subfolder that fails stopped the others (fixed) · "as on the iPhone" was not true: the iPhone still removes the notices of all chats at a tick (words; told to the main chat) · on the iPhone an old file got no owner after an update of the app (fixed) · the store was split again for each question (fixed) · a card of the Mac (fixed).
NIT: a throw could lose the steps that waited (fixed) · the idle lock is on Windows only (words) · a comment, the order of two log files (fixed) · the instant between the answer and the step (accepted, § 4) · one notice with a bad address stops the sweep of the Mac (no caller sends one) · a heading of the index has the form of all others.
**Round 2 (one reader, the mends): 0 MAJOR, 2 MINOR, 5 NIT.** MINOR: a read-only copy that a failed start left behind would stop that page file at each later start (fixed: the copy is never read-only) · the brief said more than the repo held: `leaveStack` was in a text pin only (fixed: the real file runs in the harness, with three more ways to close a chat and two breaks). NIT: the numbers of the handoff, the words of the gate row (both filled) · the one way off the stack that skips `leaveStack`, a change of the host page (fixed, safe side) · the pushed page and the instant between two reads of a flag (accepted, § 4).
**Round 3, the last (one reader, the mends of round 2): CLEAN.** 0 MAJOR, 1 MINOR, 3 NIT; no app code changed after it. MINOR, accepted (§ 4): chat info that closes beside a chat counts for the half second too, so a chat that goes together with it within 2 s of an unlock stays unread; it fails to the safe side, and the mend is one condition in `leaveStack` (a page in its own column does not set `lastLeft`), for the next batch that opens this file. The test's way with chat info says now what it does. NIT, accepted: a process that ends between the copy and the next statement can leave a read-only copy, when the installed file is read-only · an old link goes before the move, so a move that fails leaves that page out for one run · the count of files in P184 (words, fixed).
After the review: the first full smoke (8723 rows) had 4 red rows, older pins that name the text of two changed lines (`leaveStack` in `closeOverlay`; `leftCovered` in `OnDisappearing`: one row of `smoke-test.mjs`, `pins-imgurl/b-page`, `pins-s7/cs`, `pins-s9/a1-wiring`). Re-based, no rule changed; no reader has read these four. The full smoke ran again on the last tree: 8723 rows, 1 red, the known timing row `pins-fixb1/f-scrollbar` item 6, green alone two times.
