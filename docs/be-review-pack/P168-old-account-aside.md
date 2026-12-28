# P168 · RESTORE: AN OLD ACCOUNT ON THE DEVICE IS NEVER REPLACED WITHOUT A QUESTION; A PASSWORD CHANGE IS CONFIRMED FROM THE DISK (batch revfix3)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| HIGH (the wallet file is moved, and rewritten under a new password) | yes: the wallet file; no key, seed, signing or payment code | none (no verb, no push) | none: it closes a hole (#1321) | 9 min |

**Look here first:** `Spixi/Utils/RestoreMoves.cs` (`apply`: the item with `swap`; `undoInterrupted`) · `Spixi/Utils/WalletPassChange.cs` (whole) · `Spixi/Pages/Launch/LaunchPage.OldAccount.cs` (`askThenReplace`, `putInPlace`).
**The rule over all of it:** nothing here deletes the wallet file of an account, and wherever the process stops a whole copy of it is on the disk (a finished change or replace flushes the new file before the copy goes; an unlock after a stop does not flush again; the durability of a rename in a power cut is the file system's).

## What and why
1. **Create and Restore over an account that is not opened** (a phone after a transfer, a lost stored password: "Unlock your wallet" → Back). Create tested only a LOADED wallet, and Core writes with `FileMode.Create`; Restore refused with a way out that a
   locked account does not have. Now both ask once ("An account is already on this device"). Restore asks only after the backup has opened with its password. After a yes the old wallet file with Core's copies of it (`wallet.ixi.<id>.bak`, P185), `Acc`, `account.ixi`, the own avatar and a side file (2) are put
   aside in `restore-previous/<stamp>` (P30). No screen opens them; Delete account removes them.
2. **The password change.** Core's `writeWallet` sets its password in memory first, then truncates and writes the file; `isValidPassword` looks at the memory only, so the test after the write was always true. Now one helper serves both hosts: a whole copy
   of the file (`wallet.ixi.before-change`), the write (its result is read), then a NEW `WalletStorage` opens the file on the disk with the new password. Only then, with the new file flushed to the disk, the copy goes and the stored password moves. Else the copy goes back and the memory has the old password.
3. **The backup.** A missing `Acc` folder (after Delete account in the same run) is an empty contact list, and the folder is made on the one way to Home. An exception in a backup says "Backup not made".

## A stop at step N leaves this on the disk (a killed process, a full disk, a held file)
| The stop | On the disk | The next start |
|---|---|---|
| Create / Restore: while the new files are made in `tmp_zip` | every old file in its place | "Unlock your wallet", the old account whole |
| while the old wallet file is copied into the stash | the same, and a part of a copy | the same |
| while `Acc`, `account.ixi`, the avatar, the side file are moved | `wallet.ixi` = the OLD file; a whole copy and some old files in `tmp_restore_prev`; an empty `absent-<name>` for what the old account did not have | `undoInterrupted` puts them back before the page shows, and moves what the old account did not have aside; one time (an empty file `settled`) |
| after the one rename of the new `wallet.ixi` | the new account; the old one whole in `tmp_restore_prev` or `restore-previous/` | "Unlock your wallet": the NEW password (its nickname can be missing after Create). A backup of the SAME account brings the same wallet bytes: a kill between the rename and the file `settled` (the next call) is taken back as the row above, whole |
| Password: while the copy is made | `wallet.ixi` = old, a part of a copy | opens as before |
| while Core writes | `wallet.ixi` cut short; the copy whole | "Unlock your wallet": the OLD password opens; the copy is the wallet file again |
| after the write, before the store | `wallet.ixi` = new (flushed at the end of the change); perhaps the copy | "Unlock your wallet": the new password opens (then the copy goes); while the copy is there the old one opens too, and then the copy is the wallet file again: from there the old password counts |

A failure that is no kill is rolled back at once; a roll-back that a held file stops is finished before anything else starts (the next try, the unlock, the next launch page), and until then no other replace begins: "Nothing was changed. …" is said only when every old file is in its place.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| The old wallet file is lost | copied whole (flushed, read back) before the first move; replaced by ONE rename as the last step; `Node.generateWallet` refuses over a file | csh `RevFix3Tests`; pins r3 (every move, copy and write; the flush; the read-back), r4, r10; `flow-run.mjs` (the real pages and the real Ixian-Core: a kill, one refused call, a full disk, a held folder at EACH file call, then a start) |
| A finished restore is taken back, or contacts added later go aside | the file `settled` in the stash, written directly after the rename and after an undo | csh `a_backup_of_the_same_account…`, `what_the_old_account_did_not_have…`; `flow-run.mjs` |
| The old account's unsent texts show in the new one | `wipeLocalState` (the push of today) also after a Restore over an old account | pin r2 |
| The user is locked out by the change | the old account opens after every stop before the rename; no stop leaves a wallet file that no password opens without a whole copy beside it that one opens | `flow-run.mjs`; csh `a_run_that_was_cut_off_at_each_step…` |
| A yes to another question permits it | its own flag for the staged backup file; the contacts question is not asked beside it | pin r2; csh `what_counts_as_an_old_account…` |
| A crafted backup brings a side file | the side item has no source | csh `the_side_file_of_a_password_change_goes_with_its_account` |
| A second tap or a wallet that was loaded while the question stood | the loaded wallet is tested again after the answer; one wallet is made at a time | pin r1; `flow-run.mjs` |
| "Password changed" after a failed write | the bool AND the file on the disk | csh `a_write_that_failed_is_not_a_change`; pins r5, r6 |
| A password or a path in the log | fixed words, a step word, an exception type | pin r5 |

## As before
A caller that did not ask gets the conflict of #1297, nothing touched · no file there: Create and Restore as they were, no question · the contacts question of P30 · the 10-character rule, the exact split, the store rules of P24 · a LOADED account: the two refusals with their texts.

## Left open
- **What else of the old account stays, as with a restore of today:** the message files in `Chats` (they show again if the same contact is added), the send queue (Core drops it for contacts that are not there), the payment database, the installed mini apps, `Downloads`,
  native settings. One of them matters: the date of the last backup. After Create over an old account the new one shows it, and the reminder to back up can wait up to 30 days (mended by P170).
- When a stop before the rename is followed by a start whose stored password opens the old account at once, no launch page runs: the account shows what the stop left (perhaps the contacts of the backup), and its own ones stay in the stash. The next launch page puts them back and
  puts the contacts made meanwhile aside (`new-Acc`); after a password change in between nothing goes back by itself. The usual case has no stored password; for a typed one the unlock takes the run back first, and only a file that another program still holds leaves this state.
- A first Create on a clean device whose write fails puts its torn file aside. Where that fails too (a disk with no room for a folder), the next try asks about an old account that never was; a yes goes on.
- A copy that could not be deleted after a good password change (a held file) opens the account with the old password at the unlock page (and then it is the wallet file again: the new password no longer opens), until the file itself is opened there or the password is changed again.
- On Windows a backup whose file could not be written reads as a cancel, as before (`SFileOperations.saveAs`; mended by P170).
- The Account pane shows "That password can't be used. Pick a different one." when the write failed (the answer "2", as before): not "wrong password", but not the reason.
- **Core's write is not atomic** (`WalletStorage.writeWallet_v5`: truncate, then write; a failed write returns with the file handle open). An ask: a temporary file and a rename.

⚠ C# UNCOMPILED here as an app: `LaunchPage.xaml.cs`, `LaunchPage.OldAccount.cs`, `Node.cs`, `SettingsPage.xaml.cs`, `EncryptionPassword.xaml.cs`, `BackupPage.xaml.cs`. All but `SettingsPage.xaml.cs` and the rest of `Node.cs` were compiled and run over stand-ins for MAUI (`flow-run.mjs`).
