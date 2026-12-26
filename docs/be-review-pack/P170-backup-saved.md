# P170 · BACKUP: "BACKED UP" ONLY FOR A FILE THAT WAS WRITTEN; THE SYSTEM BACKUP'S LIST ON iPHONE AND MAC; ANDROID 7 IS THE LOWEST VERSION (batch revfix10)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (the record of a good backup) | the wallet file and the encrypted account backup are read and copied to the place that the user picked, as before; no key, seed, password, signing or payment code; what a backup holds is unchanged | none (no verb, no push) | none: a false statement is removed (#1321) | 6 min |

**Look here first:** `Spixi/Utils/BackupSaveRules.cs` (whole) · `BackupPage.recordBackupIfSaved` · `MainActivity.endBackupSave` · `Spixi/Utils/SystemBackupList.cs`.
**The rule over all of it:** the app stores the date of a backup only when it wrote the whole file itself, or when the user said yes because the app could not know.

## What the user sees and what is stored
| Platform · way | End | The user sees | Stored |
|---|---|---|---|
| Android · Save File | written (the document took every byte and closed) | no question; the date of today | the date |
| | the window of the phone was closed | nothing | nothing |
| | the copy failed | "Backup not made": the backup was not saved, a file from this try can be empty or incomplete | nothing; the app deletes the document that it could not fill, when the provider permits it. The user had chosen to replace an older file there and it is gone: the stored date goes too, because it can speak of that file (also when the provider does not say if there was one) |
| | the app was ended while that window was open, then a place was picked | the wallet file: it is copied now, no message (a failure: the alert). The account backup: its source is gone (`Node` deletes it at each start), so the alert, after the app is unlocked | the date only for a wallet file that was written |
| Android · Share File | any | the question "Did you save the backup?", as before | the date after Yes |
| Android · the sheet cancelled | | nothing, as before | nothing |
| Windows | written / cancelled | no question; the date / nothing, as before | the date / nothing |
| | failed | the same alert, in the user's language (before: an English toast, and it read as a cancel) | nothing |
| Mac | Cancel in the chooser or in the save panel | nothing (before: the question) | nothing |
| | a failure | the alert (before: the question) | nothing |
| | the panel took a place, or the share menu closed | the question, as before (the panel names a place, not a file that was seen whole) | the date after Yes |
| iPhone | any end of the share sheet | the question, as before | the date after Yes |
| all | an exception, a password that does not open the wallet | "Backup not made", as before (P168) | nothing |

## What else
1. **The date belongs to an account.** The preference `lastBackupTimestamp` holds the seconds and the address of the account that was open at the tap; another account reads "never", and a save that ends while another account is open stores nothing. A date of an older version has no address: the first account that is open when it is read takes it. Create and every restore
   also remove the date. A replace that was cut off and taken back keeps it. After a restore the app shows "Not backed up yet" and waits 30 days with the reminder, as an ordinary restore does.
2. **iPhone and Mac leave out what Android leaves out** (`backup_rules.xml`): received files, voice clips, sent copies, scratch folders, block headers, the activity store, logs, `localonly.json`, beside `Chats` and `MsgQueue`. Before, at the start of the app: these two on the iPhone, nothing on the Mac (three more got their mark when they were written, on both: `Sent`, `restore-previous`, `localonly.json`). One list, one test that compares it with Android's.
   **What a user loses:** a Mac that is set up again from Time Machine has no chat history, received files or voice clips of Spixi (before: it had them); an iPhone restored from iCloud or Finder has no received files and voice clips (the history was left out already, #912). Contacts and the wallet come back.
   In the backup stay: `wallet.ixi` and its side copies (`.bak`, `.before-change`), `Acc`, `account.ixi`, the own picture, `peers.ixi`.
3. **Android 7 (API 24) is the lowest version** (before: 6, API 23). A phone with Android 6 keeps the app that it has and gets no update.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A failed or cancelled save stores a date | one function writes it, behind "written" or a yes; an unknown word asks | csh `RevFix10Tests`; pins s1, s2; `flow-run.mjs` (the real page with each answer) |
| A part of a file stays and looks good | the document is deleted after a failure; "wt" cuts an older, longer file | csh: a full disk at 0, 1 and 4,999 of 5,000 bytes, a close that fails, no stream, no source, a longer older file |
| An older good backup at the same place is deleted | a file that was not opened and is not empty stays; one that was opened to be replaced is lost by that act, and then the date goes | csh `a_file_from_before_that_was_not_opened_stays`, `a_failure_that_took_an_older_file_says_so` |
| On Windows the user picks the wallet file in Spixi's own folder as the target | a backup is read whole before the saver opens (empties) the target | pin s3 |
| The alert comes late and lies over the lock or a native confirm of the destructive verbs | it waits until the app is open and no native confirm stands | pin s1; `flow-run.mjs` |
| The answer of one picker is read as the answer of another | each save has its own request code; the code says wallet or account; after a restart the codes start at a random number | csh `each_save_has_its_own_code…`; pin s2 |
| A new account reads as backed up | the address beside the date; the date goes at Create and at a replace | `flow-run.mjs`: the date after a stop at each file call of Create, Restore and a bare wallet file (a date with an address); a date of an older version, also with no wallet file on the device |
| The wallet is left out of the system backup | the list is compared name by name; the kept names are asserted | csh `iphone_and_mac_leave_out…` |
| A path or a name in the log | fixed words, an exception type, a name of the list | pin s2; `SystemBackupList.applyApple` |

## As before
Save of a photo and the log export: the same calls (a photo whose copy fails shows nothing, only a log line; Windows shows its toast) · what is in a backup, its name and its encryption · the reminder's 30 days · `restore-previous` stays out of every system backup, `wallet.ixi.before-change` stays in it as the wallet file does.

## Left open
- **The button says "Backed up" for 1.4 seconds after each tap**, before anything is saved, then "Back up now" again (`settings-backup.js`: no answer comes back to the page). The line above the button tells the stored date. A change of the page: a question to Damir.
- "Written" means that the phone's file provider took every byte and closed with no error. What a cloud provider does after that is not seen.
- A provider that refuses "wt" and does not say the size of an older file gets "w" (as before): an older, longer file could keep its tail.
- The marks of the system backup are set at each start, after the app is made: a folder or a log file that is made later (the log rolls when it is full) gets its mark at the next start.
- A date of an older version that no account has read yet (an update, and since then no unlock), and a process that is ended between the rename of the new wallet file and the next step: the new account shows that date. A date of this version has its account, but for one: a wallet file that was saved after a restart of the app, before the wallet was open.
- On Windows and the Mac the app does not hear that a failed save took an older file at that place: the alert comes, the date stays.
- The preferences and the WebView storage are left out on Android only (no paths of this folder; the preferences: with the asks of X8-01).
- On Windows a file that could not be filled stays; the alert says that it can be empty.

⚠ C# UNCOMPILED here as an app: `BackupPage.xaml.cs`, `LaunchPage.OldAccount.cs`, the four `SFileOperations.cs`, `MainActivity.cs`, the two `AppDelegate.cs`, the Apple half of `SystemBackupList.cs`. `BackupPage` and `LaunchPage` were compiled and run over stand-ins for MAUI with the real Ixian-Core.
