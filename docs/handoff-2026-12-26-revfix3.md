# Handoff — revfix3, 2026-12-26

## 0 · State
- `work/revfix3` on `work/revfix2` @ `961ab2d4` (base `redesign/frontend` @ `ba5f58ea`). DECISIONS #3041–#3044 (#3045–#3050 stay empty) · L456 · packet P168. No switch, no verb, no push; seven new texts in 14 languages (a block after `intro-restore-stashbusy-text`).
- **C# UNCOMPILED by the app's project:** `LaunchPage.xaml.cs`, `LaunchPage.OldAccount.cs`, `Node.cs`, `SettingsPage.xaml.cs`, `EncryptionPassword.xaml.cs`, `BackupPage.xaml.cs`, `RestoreMoves.cs`, `WalletPassChange.cs`. All but `SettingsPage.xaml.cs` and most of `Node.cs` were compiled and RUN with the real Ixian-Core over stand-ins for MAUI. The first compile = the CI of a DRAFT pull request (not merged: the train gets ONE pull request at its end).
- Numbers: smoke 8441 rows (8430 + 11): 8440 pass and one red timing row (`pins-fixb4/a-slide4` (d), a fixed wait of 900 ms for a page), green in the run before and alone three times · CSH `pass=1372 fail=0` · app C# code lines 66,434 (+429) · switches 67 · `size-check` PASS · `gate-diff` MISSING 0 · MSBuild harness (.NET 10) held. Review: CLEAN at round 4, `docs/review-brief-revfix3.md` § 3.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| Create and Restore over an account that is not opened: the question, the old files aside, a cut-off run taken back | `LaunchPage.OldAccount.cs`, `LaunchPage.xaml.cs`, `RestoreMoves.cs`, one line of `Node.generateWallet` | #3042 |
| The password change is confirmed from the disk; a copy that a killed run left opens the account | `WalletPassChange.cs`, `EncryptionPassword.changeWalletPassword`, `SettingsPage.xaml.cs`, `LaunchPage.proceed` | #3043 |
| A backup that failed says so; the `Acc` folder is made in `goHome` | `BackupPage.xaml.cs`, `LaunchPage.goHome` | #3043 |
| Tests | `scripts/csh/RevFix3Tests.cs`, `scripts/pins-revfix3/` (`a-cs` in the smoke; `breaks.mjs` and `flow-run.mjs` by hand) | #3041 |

## 2 · For whoever comes next
- **After an edit of the launch, password or backup code run `node scripts/pins-revfix3/flow-run.mjs`** (.NET SDK 10, gcc, Ixian-Core beside the repo; 5 to 8 minutes, `--quick` about 2): the real pages with a kill, a refused call, a full disk and a held file at every file call. `--quick` = every fourth call; `--root` = another tree.
- `LaunchPage.xaml.cs` and `Node.cs` may not grow (size rule R6): code for an old account goes into `LaunchPage.OldAccount.cs`.
- Hash pins move with these files: `pins-defaultsb/a-defaults` (LaunchPage, SettingsPage), `pins-pushoff/a-cs` a9 (SettingsPage, Node). Look at the diff, then re-base.
- **For `avatarheal`:** `account.ixi` and the own avatar go into the stash with the old account; the avatar picked on the create form is written in `putInPlace` or in the ordinary create, never before the question.
- **For `revfix10`:** the preference with the date of the last backup survives a Create over an old account, so a new account can show an old date and get no reminder; on Windows a backup that could not be saved reads as a cancel, and the button still says "Backed up".

## 3 · Owed
The walk `docs/walk-revfix3.md` (5 cards, Windows, a second developer account, on the train's build; Android stands on the tests) · the first compile · questions for Damir, in the private status doc.
