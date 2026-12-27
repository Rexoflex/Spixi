# Handoff — revfix10, 2026-12-26

## 0 · State
- `work/revfix10` on `work/revfix3` @ `6a5da47d` (base `redesign/frontend` @ `ba5f58ea`; it moved to `7fca0591`, the merge of `work/ag1`, while the batch ran; `work/revfix2` got one more commit, `0295ca87`, a compile fix for iPhone and Mac: this branch does not have it, it comes with the train). DECISIONS #3081–#3084 (#3085–#3090 stay empty) · L458 · packet P170. No switch, no verb, no push; one new text in 14 languages (`settings-backup-notsaved-text`, before `settings-backup-refused-title`).
- **C# UNCOMPILED by the app's project:** `BackupPage.xaml.cs`, `LaunchPage.OldAccount.cs`, `LaunchPage.xaml.cs` (one line), `MainActivity.cs`, the four `SFileOperations.cs`, the two `AppDelegate.cs`, `BackupSaveRules.cs`, `SystemBackupList.cs`, `MacSaveRules.cs`. The two pages were compiled and RUN with the real Ixian-Core over stand-ins for MAUI, the three rule files in the C# harness. The first compile = the CI of a DRAFT pull request (not merged: the train gets ONE pull request at its end).
- Numbers: `smoke test CLEAN — 8449 pass` (8441 + 8) · CSH `pass=1387 fail=0` · app C# code lines 66,626 (+192; target 120: the copy, the waiting saves and the list are pure files that the harness runs) · switches 67 · `size-check` PASS · `gate-diff` MISSING 0 · MSBuild harness (.NET 10) held · flow run 6,871 checks, 0 red. Review: CLEAN at round 3, `docs/review-brief-revfix10.md` § 3.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| The date of a backup only for a file that was written, or after a yes; the alert; Android's Save waits for its own copy, also after a restart | `BackupSaveRules.cs`, `BackupPage.recordBackupIfSaved`, `MainActivity.endBackupSave`, `SFileOperations.shareBackup` on each platform | #3082 |
| An account that comes onto the device has no date; the date carries its account | `BackupPage.forgetDate`, `lastBackupTimestamp`; `LaunchPage.OldAccount.cs` | #3083 |
| iPhone and Mac: the file names of Android's list stay out of the system backup | `SystemBackupList.cs`, `AppDelegate.FinishedLaunching` | #3083 |
| Android 7 is the lowest version | `Spixi.csproj`, one number | #3083 |
| Tests | `scripts/csh/RevFix10Tests.cs`, `scripts/pins-revfix10/` (`a-cs` in the smoke; `breaks.mjs` by hand), `scripts/pins-revfix3/flow-run.mjs` (the date, each answer) | #3081 |

## 2 · For whoever comes next
- **STOPPED at one point, with a question:** the button of the Backup screen says "Backed up" for 1.4 s after each tap, before anything is saved (`settings-backup.js`, `ctrl.done()` in `settings.html` and `settings_backup.html`). C# cannot change it; the line above the button is right.
- After an edit of the backup code: `node scripts/pins-revfix3/flow-run.mjs`. A new name in `backup_rules.xml` needs the same name in `SystemBackupList.LeftOut` (a test compares them).
- Hash pins that moved: `pins-memtour/a-probe` (MainActivity), `pins-defaultsb/a-defaults` (LaunchPage), `pins-macsign/a-sign` (the project), `pins-honesttick/b-cs` (the language files). Look at the diff, then re-base.
- **Dead since Android 7, listed, not removed:** the tests for Lollipop, M, N or API 24 in `MainActivity.OnPause`, `NetPauseAndroid.cs:26`, `MemProbe.cs:88`, `SPushService.cs:446`, `SAudioPlayer.cs:353`, `:405`, `:419`, `:432`, `SPowerManager.cs:35`; the early return of `P1Perf.cs:208`. Two old texts still say "API 23 = our minimum": `PresentHold.cs:17` and the message of a smoke row.
- Save of a photo whose copy fails shows nothing on Android, only a log line (as before; not this batch).

## 3 · Owed
The walk `docs/walk-revfix10.md` (4 cards, one Apple card for later, on the train's build) · the first compile · one line in the release notes and the store text: Android 7 or newer · the question of § 2.
