# P185 · A MUTE WITHOUT THE CONTACT LIST; THE FILES OF AN ACCOUNT; A HELD TEXT AND ITS THREAD; FREE TEXT ARRIVES AS TYPED (batch revfix14)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (Delete account and the replace of an old account delete or move files beside the wallet file; the push gate of Android) | files beside the wallet file; no key, seed, signing or payment code | none (no verb, no push; three verbs carry their free text encoded, as `ixian:chat` does) | none: rules are made complete (#1321) | 5 min |

**Look here first:** `Spixi/Utils/WipeRest.cs` (`namedFiles`, `walletCopies`) and its two calls in `SettingsPage.wipeEverything` · `Spixi/Utils/RestoreMoves.cs` (`plan`, `walletCopies`) · `Spixi/Meta/SNotificationPrefs.cs` (`shouldDisplayRawPush`).

## 1 · A push in a process without the contact list (Android)
The mute of a 1:1 chat is a preference under the address. When the list was never loaded in this process (`FriendList.contactsLoaded` is false: a push started it, or the app lock was not opened), the stored mute of the sender's address decides. The price, ruled
(#3277): a push names only the sender, so a **group message of a muted person** shows no notification either, until Spixi is opened. With the list loaded nothing changed: a 1:1 mute never silences a group. No stored mute = the row shows. An empty list that was loaded (a new account) is a loaded list.
While Core fills the list (the fact is true from the first moment of the load) a push can still be judged as from a stranger: it shows.

## 2 · Which file beside the wallet file goes where
The table is about the user folder itself and the files of this packet. The other steps of Delete account (downloads, mini apps, the stores) are as before and are not in it; the folders of the chats, the voice recordings and the data of the mini apps: P187.
Ixian-Core keeps whole copies of the wallet file beside it: `wallet.ixi.<first letters of the address>.bak` (`WalletStorage.backup`).

| File in the user folder | Delete account | Create over an old account | Restore over an old account |
|---|---|---|---|
| `wallet.ixi` | gone | aside | aside |
| `wallet.ixi.<id>.bak`, each one, of each account | gone, after `wallet.ixi` | aside | aside |
| `wallet.ixi.before-change` | gone | aside | aside |
| `account.ixi`, `Acc`, the own picture | gone (Core, as before) | aside | aside |
| `spixi.account.backup.ixi` (the last account backup) | gone | stays until the next start | stays until the next start |
| `avatar.jpg` | gone | stays | stays |
| `wallet.ixi.tmp`, `wallet.ixi.tmp.zip` (what a restore stages) | gone | stays | gone (the restore ends its own staging, as before) |
| `restore-previous/…`, `tmp_restore_prev`, `tmp_zip` | gone (as before) | as before (P168) | as before (P168) |
| a name that is not in this table, and these names in another folder | not touched by these calls | the same | the same |

"Aside" = `restore-previous/<stamp>`, all or nothing, with the wallet file (P168); that folder is not in the system backup, and Delete account takes it. The new account's own copy is made by Core after the replace.

| What could go wrong | What stops it | Proof |
|---|---|---|
| A copy goes while the wallet file is still there | `walletCopies` looks for the wallet file first; its call stands directly after `deleteWallet` | csh `while_the_wallet_file_is_there_none…`; pin d2 |
| A file of somebody else goes | one folder, one pattern, no folder below | csh, the table `Table` (17 names) |
| One held file stops the wipe | each file alone | csh `a_file_that_is_held…` |
| A stop in the middle of a replace loses a copy | the same moves as for the other files: rolled back, or taken back at the next start | csh `a_replace_that_fails_or_is_cut_off_at_any_step…`; `scripts/pins-revfix3/flow-run.mjs` with the real Ixian-Core |
| A crafted backup brings such a file | the item has no source, and a name in other letters does not take the name of the old copy | csh `a_backup_that_brings_such_a_file…` |
| A path in the log | the type of the exception only | pin d2, csh |

## 3 · A sent text that waits for its answer (the chat page and the chats list)
The saved draft of a chat can hold such texts in front of the user's own words, each with the second of the tap and the number of its channel or thread, in signs without a width. The chats list shows only the user's own words. A text is answered by the rows of its own channel; on another one it
waits, unseen. When the page does not know the channel (a tap on another thread or a room that C# has not opened yet), or the mark is one of an older build, the text settles where it is looked for first, as before.

## 4 · Free text that arrives as typed
C# decodes each verb one time (`HttpUtility.UrlDecode`). A group name and an app address go out through `encodeURIComponent`, like the text of a message. C# is unchanged. The pages have three such places: the group setup, "Add app" on Home, "Add app" on its own page.

## Left open
- A mute of an account that was put aside stays stored, as with a replace of today. In a process without the contact list it silences that sender in the new account too.
- A thread that is asked for in the moment in which the page loads (a tap on a notification) can come on the page under the title of the one before for this load; a waiting text is then judged by its rows.
- "New thread" is tapped on a thread of the user's own whose name the page does not have yet (only photos in it, or the first words of the last second), and a text goes out before C# opens the new one: the mark then names the thread before.
- Other names (the own nickname, the name of a contact) go out as before.
- A text that waits for the answer of a thread that is never opened again stays in the saved draft, unseen, until the chat's history or the contact is deleted.
- With the Developer switch of the agent threads off, C# sends the words of a thread to that thread also when the contact does not know threads; the page marks the main chat. The switch is on in every build.
- A link in a message still goes out as it stands (`ixian:openLink`, the rule of `Utils.openExternal`).

⚠ C# UNCOMPILED as an app: `SNotificationPrefs.cs`, `WipeRest.cs`, `RestoreMoves.cs`, `SettingsPage.xaml.cs`, `LaunchPage.OldAccount.cs` (one sentence). The first three are compiled and run in csh; `RestoreMoves.cs` and `LaunchPage.OldAccount.cs` also with the real Ixian-Core.
