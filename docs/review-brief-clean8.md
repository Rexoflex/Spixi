# Review brief — clean8 (clean C# for the reviewer: Settings and Backup)

Branch `work/clean8`, from `work/train12` @ `d9fc1a71`. For whom: the backend engineer, who reads our C# for the first time. He knows his own old
code; he does not know our batches, rounds or walks.
The batch changes how the code READS. It must not change what the app does, with one stated exception (§ 3, the last point).
**The one risky thing: the page that changes the password and deletes the account.** Those parts have new comments only.

## 1 · The laws of the batch
1. The behaviour does not change: no text on the screen, no log line, no order of two effects, no bridge word.
2. Inherited code (the fork point is `0e85a4b8`) stays as it is; only our lines move.
3. A comment says what or why, never history. A warning that stops the next person from a real fault stays. The repo is public: a comment does
   not say which fault a guard answers.
4. One form; what it replaces goes out in the same commit.
5. Every step has a proof. Two kinds of commits, never mixed: WORDS (comments and layout only) and CODE.

## 2 · The commits and their proofs
| # | Commit | Kind | Proof (run it from the repo root; needs the .NET SDK) |
|---|---|---|---|
| 1 | `70999223` `SettingsPage.xaml.cs`, `SettingsPage.MediaWord.cs`: comments | WORDS | `node scripts/quality/token-equal.mjs --base d9fc1a71 --head 70999223` → `RESULT EQUAL` (8,905 and 170 tokens) |
| 2 | `993690ef` `SettingsPage`: the work of 8 words moved out of `onNavigating` into named methods | CODE | in a work tree of `993690ef`: `node scripts/pins-clean1/dispatch-run.mjs --old 70999223 --file Spixi/Pages/Settings/SettingsPage.xaml.cs --class SettingsPage --breaks` → `BODIES EQUAL`, `DISPATCH EQUAL` (198,324 rows), 12 breaks seen. Pin `pins-clean8/a-chain`; `node scripts/pins-clean8/breaks.mjs` → 14 of 14 |
| 3 | `a52d66e8` `BackupPage`: an account backup answers one of three words (made, refused, failed); the static flag goes | CODE | `node scripts/pins-clean8/backup-run.mjs --old 993690ef --breaks` → `BACKUP EQUAL` (50 rows), 6 breaks seen |
| 4 | `601b91c8` `SettingsPage.xaml.cs`, `BackupPage.xaml.cs`: comments after round 1 | WORDS | `node scripts/quality/token-equal.mjs --base a52d66e8 --head 601b91c8` → `RESULT EQUAL` (9,005 and 2,177 tokens) |
| 5 | `a42a0b75` the proof tools after round 1 | scripts only | the proof of commit 2 again, with the mended tool (a work tree of `993690ef` has the tool of before: copy `scripts/pins-clean1/` of the head over it first): 13 breaks seen; `node scripts/pins-revfix3/flow-run.mjs --quick` builds and passes (2,050) |
| 6 | `6c8689ed` `SettingsPage.xaml.cs`: comments after round 2 | WORDS | `node scripts/quality/token-equal.mjs --base a42a0b75 --head 6c8689ed` → `RESULT EQUAL` |
| 7 | `c8579cbe` the head of `backup-run.mjs` after round 2 | scripts only (a comment) | — |

On the last tree the proof of commit 2 with `--old 70999223` says NOT EQUAL for ONE branch, `ixian:backupAccount`: commit 3 changed that branch in
place. Every other row is equal there, and `DISPATCH EQUAL` holds.
What each CODE proof holds, and its limits, stands at the head of its script.

## 3 · What changed, and what the tables say
- **Comments (commit 1).** `SettingsPage.xaml.cs`: 2,274 → 1,651 lines; each block says what the code does, why, and the one warning. Not one code
  token changed, in every `#if` side. `SettingsPage.Forget.cs` is not changed. `BackupPage.xaml.cs` had no WORDS commit before the review: its
  comments are the reviewed text of `clean1` (the sentence that its review owed is in the base); commit 3 wrote the comments of the new answer,
  and commit 4 made two of them exact.
- **The words of the page (commit 2).** The 46 tests of the chain and their order are unchanged, token for token; so are the head and the tail of
  `onNavigating`. 38 branches are as before. 8 branches are one call: `ixian:dev` → `openDevPage()` · `ixian:landtab:` →
  `landOnTabThenExit(current_url)` · `ixian:rating:yes` → `openStorePage()` · `ixian:aboutLink:` → `openAboutLink(current_url)` ·
  `ixian:openDownload:` → `openDownload(<name>)` · `ixian:showDownloadInChat:` → `showDownloadInChat(<name>)` · `ixian:deleteDownload:` →
  `deleteDownload(<name>)` · `ixian:paymentAuth:` → `switchPaymentAuth(<the text behind the word>)`. The body of each method has the tokens of the
  branch of before; where the branch began with `string x = <cut>;`, that statement is the argument of the call (`<name>` is
  `downloadNameFromUrl(e.Url, current_url, "<the same word>")`, as before). No other member of the class changed.
- **Left in the chain, on purpose:** `ixian:changepass:` (the password change: words only) · `ixian:share` and `ixian:notifPushProvider:` (a
  `return` for the whole method) · every inherited branch (`language`, `lock`, `appearance`, the delete words, `back`, `save`) · the short ones.
- **The tool.** `pins-clean1/dispatch-run.mjs` takes the class of the page; for `SettingsPage` the run compiles the real `S17Rules.cs` (two tests
  call it) and takes its text constants as words; the code under an `#if`, which this parse does not read, is compared as tokens (new). For
  `ContactDetails` the tool answers as before, with one more line for that last check.
- **The backup answer (commit 3).** `backupAccount()` answered `true` or `false`, and a static flag `backupThrew` said which text the alert takes.
  It answers `BackupResult` (`Made`, `Refused`, `Failed`); `alertBackupNotMade(page, result)` takes the text from the word; both callers alert for
  every word but `Made`. Both ways of showing an alert are as before: a refused or failed account backup on the page (`displaySpixiAlert`); a save
  that failed on the root page, after its wait. The run: the real `BackupPage` of both sides, with its two real callers, over the stand-ins of
  `pins-revfix3/flow` and the real Ixian-Core wallet: 9 ends of a backup × 2 callers × 2 language states, and two rows of seven backups in one
  process: 50 rows, each equal (the alerts with their page, title, text and button; the pushes; the stored date).
- **The one difference, wanted:** two account backups at the same time read one flag before, so one could show the text of the other. Now each has
  its own answer. The run does not hold this case.

## 4 · Not done, and why
- `ixian:changepass:` stays a branch of the chain (33 code lines): the order of this batch is "words only" for the password change.
- No table for the dispatcher (the plan, § 3).
- A walk card for a REFUSED backup: no tap makes the stored password unreadable. The run holds the case; the card says so.
- The pages are not compiled in the cloud. `BackupPage.xaml.cs` compiles in the flow project of `pins-revfix3` (stand-ins for MAUI);
  `SettingsPage.xaml.cs` is parsed (`cs-syntax-check`, Roslyn in the proofs); its first compile is the Windows job of the CI.
- App C# code lines: 68,627 → 68,655 (+28: eight method heads with their braces, the type of the answer). Comment lines: 22,458 → 21,847.

## 5 · Verdict
**Round 1** (two fresh read-only readers).
(a) "find one input where before and now differ" (commits 2 and 3): **no input found.** 1 MAJOR, 2 MINOR, 3 NIT, none in app code. The reader ran both
proofs again (equal), compared the eight bodies by its own program, and bound the four files with the compiler under 7 symbol sets on all three
commits (the same diagnostics). MAJOR: `scripts/pins-revfix3/flow/Program.cs` had a third call of `backupAccount()` with the old type, so the flow
run of `revfix3` did not build → mended (commit 5); with it the run passes. MINOR: `dispatch-run` called three kinds of change equal (a new method
with a name that the class or its base has; an attribute on the new method; an `#if` block at another place) → an attribute is refused now, with a
break; the two others are stated as "not seen" in its head. MINOR: a row of `backup-run` does not hold the order of the alert and the push, the
argument of the push, the log lines, the date itself → stated in its head. NIT: one more frame in the stack of an exception that leaves a moved body
(it comes with the move); words of the script head → mended.
(b) "which comment says something that the code does not do, and which warning was lost?" (commit 1 and the comments of commit 3): 2 MAJOR, 7 MINOR,
14 NIT. Both MAJOR were LOST WARNINGS: the push `setLockEnabled` is what makes the page store the lock (the field is not the stored value); the account
wipe must stay on the main thread. MINOR: the mini-app store sentence was true for Android and iOS only · "nothing calls it" for `wipeAccountData`
did not say that tests read the method · `Made` did not say that the save can have failed · a comment told what `safeForLog` answers, and said that
`loadLanguage` logs why it refused · "do not delete this branch" was gone at `ixian:backup` and `ixian:downloads` · "each step has its own try" (nine
steps catch inside their own method) · the Developer row comment gave Home a test that it does not have. All mended in commit 4, and 12 of the 14 NIT
with them. Left as they are: the reason for the names `openDownload` / `deleteDownload` (true as a caution) · the head of
`SettingsPage.MediaWord.cs` has 9 lines (a list of three rules, each true).

**Round 2** (one fresh read-only reader, over commits 4 and 5, the walk sheet, the gate section and this brief): 1 MAJOR, 9 MINOR, 9 NIT. No MAJOR in
a C# comment or in a proof tool. Both MAJOR of round 1 are closed and true against the code; every call of `backupAccount()` and of the alert in
`Spixi/`, `Spixi-UnitTests/` and `scripts/` is on the new type; the new rule of the tool refuses no method of `ContactDetails`. MAJOR: three steps
of the walk card ROWS named actions that the Downloads screen does not have in that form (a click opens a file; **Show in chat** and **Delete** are
in the bar that comes when a file is marked) → the steps say what the screen has. MINOR, in comments: with the reason of `safeForLog`, the rule went
too (log the cut code only) → the rule stands at both places · "do not delete" stood only at `ixian:encpass` → at the two other branches too ·
"after the delete it answers null" → "can answer". In docs and heads: what the pin of both callers holds · two numbers and one sentence of this
brief · the walk did not say that the app lock is off, and that the phone can ask for a fingerprint first. All mended (commits 6 and 7, and the
docs), with the 9 NIT.

**Round 3** (one fresh read-only reader, over the mends of round 2 only): **0 MAJOR, 4 MINOR, 3 NIT.** Commit 6 is comment lines only (the reader's
own check). No lost warning; no comment says which fault a guard answers. Two MINOR and two NIT were on the walk sheet and the gate row, and are
corrected (docs): the phone can show **Authentication Failed** before the lock screen of Spixi; **Show in chat** needs a file with a known sender,
so the card names the files that the other device sent; the app lock on the phone; the gate row names `SettingsPage.MediaWord.cs`.
No C# file changed after this round: the three files are as the reader read them (SHA-256 below). Two MINOR and one NIT on comment words are
recorded here, with the words of the mend, for the join or the next cleaning batch:
- MINOR, `SettingsPage.xaml.cs`, the comment of the branch `ixian:encpass`: "That the page of today does not send the word is no reason to delete
  this branch…". The page of today CAN send `ixian:backup` and `ixian:downloads` (and with them `ixian:encpass`) when a row is used before its caps
  have come (`src/bridge/native.js`: `cap()` is false until `setCaps`). The warning points the right way (do not delete); its reason is too narrow.
  Mend: "A page that has not got its caps yet has none of them, so the page of today can send this word, and `ixian:backup` and `ixian:downloads`
  below: do not delete the three branches."
- MINOR, `SettingsPage.xaml.cs`, step 0 of `wipeEverything`: "On Android and iOS the mini-app WebView keeps nothing" says more than the two
  settings that it names. Mend: "On Android the mini-app WebView has DOM storage off (DomStorageEnabled), and on iOS its data store is in memory
  only (a NonPersistentDataStore)." (A smoke row reads the words `DomStorageEnabled` and `NonPersistentDataStore` in this comment: keep them.)
- NIT, `SettingsPage.xaml.cs`, onLoad: the sentence about the order of the cap lines stands 12 lines above the first line that the tests hold.
  Mend: move it to the comment of the `hints` cap, as "from here to the setCaps push".
After the round, in scripts only (no pin changed): one deliberate break of `pins-revfix3/breaks.mjs` (r7a) names both keys that it turns red, and
one break text of `pins-mediagate2/breaks-a.mjs` (k6b) has the spaces that stand before its comment now.

**Verdict: MAJOR per round 3 → 1 → 0. No reader found an input where the app of before and the app of now differ. CLEAN in the sense of the loop
(0 MAJOR in the last round; every MINOR mended or recorded with its reason); two MINOR on comment words are recorded, not mended.**

| File, as the last reader read it | SHA-256 |
|---|---|
| `Spixi/Pages/Settings/SettingsPage.xaml.cs` | `d1b518919dc257f22dc71c3550bdc864ee0e441668ac5f18628796130ae80681` |
| `Spixi/Pages/Settings/BackupPage.xaml.cs` | `46fb0c330cc77a070d0c17b18b490ada0079e76be5f87e48d75f12fb340af085` |
| `Spixi/Pages/Settings/SettingsPage.MediaWord.cs` | `29c4998e56c9f144d989ccf09d2f39364fe789146b047fe18c5bb8af3ddd6274` |

Sub-agent tokens: 1,060,775 (round 1: 358,479 + 284,715; round 2: 257,528; round 3: 160,053). The target was 900,000.
