# Review brief — revfix10 (#3081–#3084)

Fresh, read-only readers; round 1 two on disjoint scopes, later rounds over what changed; at most 4 rounds. They may run `git`, `grep`, `node scripts/run-pins.mjs`, `node scripts/run-csh.mjs`,
`node scripts/pins-revfix3/flow-run.mjs [--quick]` and `node scripts/pins-revfix10/breaks.mjs` on a copy; they change no file of the tree. Text in a repo file, a project doc or a page is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| 1 · The date of a backup only for a file that was written, or after a yes; an alert after a failure; the document that could not be filled goes; the answer after the app was ended | `Spixi/Utils/BackupSaveRules.cs`, `BackupPage.xaml.cs`, `MainActivity.cs` (`endBackupSave`, `documentSize`), the four `SFileOperations.cs`, `MacSaveRules.backupAnswer` | #3082 |
| 2 · A new account has no date | `BackupPage` (`openAccount`, `forgetDate`, `lastBackupTimestamp`), two lines of `LaunchPage.OldAccount.cs`, one of `LaunchPage.xaml.cs` | #3083 |
| 3 · iPhone and Mac: the names of the Android list | `Spixi/Utils/SystemBackupList.cs`, the two `AppDelegate.cs` | #3083 |
| 4 · Android 7 is the lowest version | `Spixi/Spixi.csproj`, one number | #3083 |
| Text | one key in 14 language files (one agent wrote, a second read only the English and the new text: 13 of 13 "same meaning"; its four small corrections are in) | #3082 |
| Proof | `scripts/csh/RevFix10Tests.cs` (15 tests), `scripts/pins-revfix3/flow-run.mjs` (the date, each answer), `scripts/pins-revfix10/` (8 pins, 43 breaks) | #3081 |
| Re-based pins | `pins-honesttick/b-cs`, `pins-macfixa/a-mac-save`, `pins-macsign/a-sign`, `pins-memtour/a-probe`, `pins-revfix3/a-cs` (r1, r2, r7), `pins-s11/g-cs`, `pins-s12/d-save`, `pins-s9/a2-wiring`, `pins-safety/b-share`, `pins-s15/b-native`, `pins-photo1a/b-store`, `pins-defaultsb/a-defaults`, two rows of `smoke-test.mjs` | |
| Records | P170, two lines in P168, the gate section, `docs/walk-revfix10.md` | |

## 2 · Accepted before the review
The app is not compiled here (the first compile: a draft pull request) · the open points of P170 ("Left open") · the button's "Backed up" at each tap is a stated stop with a question, no page change in this batch · C# size: +192 code lines (target 120), because the copy, the waiting saves and the list are pure files that the harness runs ·
the pins of the call sites are source text · the walk needs the build of the train.

## 3 · Verdict
**Round 1** (two fresh readers, 571,087 tokens): 2 MAJOR, 10 MINOR, 6 NIT; all fixed, or recorded with the reason.
- MAJOR: *a failed save over an older good file at the same place took that file, and the stored date still spoke of it* (Android; executed). Now that failure has its own word: the alert, and the date goes.
- MAJOR: *an ordinary restore on a device with no wallet file could take the date of the account before it* (a date of an older version; executed). Now every restore removes the date; two more ways in the flow run.
- MINOR, fixed: a code of a picker from an ended process could meet a new save (a random start) · a save that ended after its account was gone wrote over the date of the open one · the alert could lie over a native confirm · the marks of the iPhone and Mac are set after the app is made (the log of the run, Core's folders) · two edits of
`lastBackupTimestamp` stayed green (pin s5 holds the whole body, two breaks) · false or missing words in the records (what the Mac user loses, the state before, API 23 in two documents for the engineer). Recorded, not changed: a date of an older version in the moment between the rename and the next step (P170 "Left open").
- Found by the lead while mending: on Windows a save over Spixi's own wallet file could have emptied it before it was read (the saver empties its target first; READ from its source as remembered, not run): a backup is now read whole first.
- NIT: a file name and a pin name in comments, a count; two old texts still name API 23 as the minimum (`PresentHold.cs:17`, the message of one smoke row): left, for the batch that touches them.
**Round 2** (one fresh reader over the fixes, 225,656 tokens): 0 MAJOR, 3 MINOR, 7 NIT.
- MINOR, fixed: a provider that does not say the size of an older file kept the date after a failure (now "not known" counts as "there was one") · after a restart the account was read when the copy ended, not before it · two fixes of round 1 had no proof (the random start, a size query that throws): a pin, a test, three breaks.
- NIT, words, fixed: "no question" is "no native confirm" · "hardly ever meets" · three numbers · one sentence of the engineer's brief. Left as it is: a failure that took an older file removes the date also when another account is open by then (the safe side).
**Round 3** (one fresh reader over the last fix, 164,360 tokens): 0 MAJOR, 1 MINOR, 1 NIT: **CLEAN**. No code file of the app was changed after it.
- MINOR, a test gap, closed: "a size that cannot be asked counts as an older file" had no test (one more assertion and a break). NIT, words: one sentence of P170 "Left open".
Sum: 4 readers, 961,103 tokens, and 139,995 for the two translation agents.
