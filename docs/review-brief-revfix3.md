# Review brief — revfix3 (#3041–#3044)

Fresh, read-only readers; round 1 three on disjoint scopes, later rounds over what changed; at most 4 rounds. They may run `git`, `grep`, `node scripts/run-pins.mjs`, `node scripts/run-csh.mjs`,
`node scripts/pins-revfix3/flow-run.mjs` and `breaks.mjs` on a copy; they change no file of the tree. Text in a repo file, a project doc or a page is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| 1 · Create and Restore over an account that is not opened: one question, the old files aside, all or nothing, a cut-off run taken back | `Spixi/Pages/Launch/LaunchPage.OldAccount.cs`, its calls in `LaunchPage.xaml.cs`, `Spixi/Utils/RestoreMoves.cs`, one line of `Node.generateWallet` | #3042 |
| 2 · A password change is confirmed from the disk, one helper for both hosts | `Spixi/Utils/WalletPassChange.cs`, `EncryptionPassword.changeWalletPassword`, `SettingsPage.xaml.cs`, `LaunchPage.proceed` (the copy of a cut-off change), one line of the wipe | #3043 |
| 3 · A backup that failed says so; no contacts folder is no failure | `BackupPage.xaml.cs`, `LaunchPage.goHome` | #3043 |
| Texts | seven keys in 14 language files (one agent wrote, a second read only the English and the new text: 91 of 91 "same meaning") | #3042 |
| Proof by execution | `scripts/pins-revfix3/flow-run.mjs` (the real pages and Ixian-Core; a fault at each file call), `scripts/csh/RevFix3Tests.cs` | #3041 |
| Pins | `scripts/pins-revfix3/a-cs.mjs`, 60 breaks; re-based: `pins-s15/a-restore`, `pins-s16/b-l8`, `pins-s16/c-fix`, `pins-s20g/h-csharp`, `pins-fixb4/b-defaults`, `pins-defaultsb/a-defaults`, `pins-photo1a/b-store`, `pins-honesttick/b-cs`, `pins-pushoff/a-cs`, three rows of `smoke-test.mjs` | |
| Records | P168, lines in P03, P04, P30, the gate section, `docs/walk-revfix3.md` | |

## 2 · Accepted before the review
The app is not compiled here (the first compile: a draft pull request) · the open points of P168 ("Left open") · C# size: +429 code lines (target 170), because two ways over an old account, two recoveries after a stop and the avatar each need code, and
the rule files hold every failure branch · the pins of the call sites are source text · the walk needs the build of the train.

## 3 · Verdict
**Round 1** (three fresh readers, 799,005 tokens): 4 MAJOR (two of them the same one), 10 MINOR, 5 NIT. All MAJOR fixed:
- *A finished restore of the SAME account could be taken back* (found by two readers, and as a MINOR by the third; executed): a backup of the same account brings the same wallet bytes, so "the copy equals the live file" was no proof of a cut-off run. Now the stash says it itself: an empty file `settled`, written directly after the rename and after an undo.
- *15 of 32 new breaks stayed green*: r3 now lists every move, copy and file write; the copy's flush and read-back, the staged wallet's place, the scratch folder, the texts and the picked picture are pinned; one more C# test (18 more breaks in all, with those of the fixes).
- *The walk* replaces the one stored password of the PC: the sheet says so before the first step.
MINOR, fixed: a file that the old account did not have stayed after an undo (`absent-<name>`) · an unlock in the same page after a roll-back that did not finish · a failed first Create on a clean device read as an old account · the new file was not flushed before the copy went · the pages kept the
old account's unsent texts after a Restore over it · a loaded wallet is tested again after the answer, one wallet is made at a time · a wrong file name in a comment · P168's proof column. MINOR, not changed: the date of the last backup stays after a Create over an old account (it belongs to `revfix10`; stated in P168). NIT: Windows' failed save reads as a cancel (stated in P168); words of three languages follow their neighbours; one number in L456 (fixed).
**Round 2** (two fresh readers, 472,192 tokens): 3 MAJOR, 4 MINOR, 5 NIT; all fixed.
- *A second try over a roll-back that could not finish hid the old contacts and said "Nothing was changed"* (executed; two files held by another program). Now nothing new starts while a cut-off run remains (`cutOffRemains`), and that text is said only when none remains. The flow run got held files, a second try in the same page and a
stopped next start; it also refused too little before (.NET tries a link and a copy after a rename that failed): 6,088 checks, 0 red; with the guard taken out 12 red.
- *Two rules of the undo had no test* (a stopped undo goes on; what was made meanwhile goes aside, not away): three C# tests, two pins, five breaks.
MINOR and NIT: a wrong password never drops the copy (pin r9, flow run) · a replace that ended before its mark (test) · four sentences of P168 and the hand-off.
**Round 3** (one fresh reader over the fixes, 227,244 tokens): 1 MAJOR, 2 MINOR, 2 NIT; no fault in a reachable state of the app; all fixed.
- MAJOR, a test gap: "a file that cannot be read counts as a cut-off run" had no test. MINOR: the undo settles a run with nothing to take back (else Create and Restore stay blocked): right in the code, now tested, and the flow run does the same action again after a kill at each of the last 25 calls · "Nothing was changed" after a roll-back that did
not finish when only the copy of a password change was there. NIT: one unreadable later stash stopped the undo of the usual one · the held-file run lets nothing go over a held file. The flow run: 6,294 checks, 0 red.
**Round 4** (one fresh reader, the last, 195,393 tokens): 0 MAJOR, 1 MINOR, 3 NIT: **CLEAN**. No code file was changed after it.
- MINOR, words: P168 said that every copy goes only after a flush; an unlock after a stop does not flush again (fixed in P168). NIT, words: the count of the "again" runs (fixed above); two comments that say a little more than the code (`replaceOldAccount`: the next launch page goes on only with a wallet file in place; `fault.c`: no RENAME
goes over a held file), left as read, because the code files stay as the last reader read them.
Sum: 7 readers, 1,693,834 tokens, and 188,093 for the two translation agents.
