# P172 · A CHAT COUNTS AS READ WHEN IT WAS ON THE SCREEN; WHAT GOES WITH A CHAT OR AN ACCOUNT; FIVE SMALL ONES (batch revfix12)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (a receipt could be lost; one new delete) | none | none (no verb, no push) | none: holes are closed (#1321) | 6 min |

**Look here first:** `Spixi/Utils/SeenGate.cs` and `Spixi/Pages/Chat/SingleChatPage.Seen.cs` (whole, both short) · `Spixi/Utils/WipeRest.cs` (whole, the delete) · the lines with `entersLater`, `readWaits` and `cameOnScreen` in `SingleChatPage.xaml.cs`.
**The rule over all of it:** a message that the user did see still becomes read, and its receipt still goes out when he has receipts on.

## 1 · When a chat counts as read
The redesign loads a chat page hidden and shows it when its first rows are painted ("load, then present"). The read mark of a row, its receipt (`msgRead`), the unread count, the reaction heart and the notifications of the chat belong to the look, not to the load. They wait in `SeenGate` now. The gate opens one time, when all three are true: the page was presented · the app is in front · no app lock is up. Then the steps run in the old order on a worker, one receipt for a row, also when the app goes away meanwhile; from then on the code is as before. The 2 s tick of an open chat asks again, for a page that came up under a lock or while the app was away, and the close of the page asks a last time (`onTornDown`). A page that was never on the screen did nothing.

| Way to open a chat | Read when |
|---|---|
| A row of the chats list, a search result, a contact or a new group, a contact's page, a shared group, the downloads | the page is presented (`onPreloadPresented`) |
| A warm page that waited for its chat (Android) | the same: it is presented with its chat, its own load is after that |
| The second pane (Windows, Mac, a wide window) | the pane is presented |
| A page that is pushed and not laid over (another page is on top, or no home page) | `OnAppearing` |
| A notification, app open | the same as a row of the list; with another page on top: `OnAppearing` |
| A notification, an app lock up | the page is made only after the unlock (Android: `MainActivity` goes on with its tries while the lock is up; iPhone: the tick of the home page; on Windows and the Mac no tap opens a chat) |
| The page comes up and a lock comes at the same moment, or the app goes away | at the first tick after the unlock or the return, or at the close of the chat if that comes first |
| A room that waits for the room's information (5 s at most) | when its rows are loaded, if the page is on the screen; closed in that time: never |
| A chat that was seen before, and the app comes back | as before this batch |

- **The unread line** stays where it was: the page takes it from the rows of the first load, and they still say "unread" because the mark comes later.
- **A message for a page that is still hidden:** Core's side of the app takes the chat for an open one and does not count it; the page counts it itself, by the same rule (`UnreadRule`). A missed call or a reaction in that part of a second is not counted when the page is then thrown away.
- **The dot "unread elsewhere"** leaves this chat's own count out while it waits.
- The receipt names the channel of its message, not the channel that is chosen at the moment of sending.

## 2 · What goes
| What | Goes with |
|---|---|
| Prepared files of photos that were not sent | the chat page, each kind (before: only a pushed one) |
| A kept voice recording (memory) | the contact, the left group, the history of the chat, all histories, the account; one that runs or is stopping leaves no clip; an open chat is told |
| The lists of shared files, their previews, the senders of the downloads, the avatars (memory) | all histories, the account |
| Android: `<cache>/share` and `<cache>/2203693cc04e0be7f4f024d5f9499e13` | the account (Delete account only) |

**The delete.** The second name is the folder of MAUI's file picker (`EssentialsFolderHash`, read in `FileSystemUtils.android.cs` of dotnet/maui 10.0.71; a new MAUI version: look again, pin r7 holds the version). The picker takes the external cache folder of the app while the manifest has `WRITE_EXTERNAL_STORAGE`, Share takes the internal one: both are looked at. The base folder is what Android's `Context` gives; the two names are constants; a relative or an empty base deletes nothing; a link in the place of a folder stays, one inside goes as a link. A failure is logged by its type and stops nothing. **One thing stays for an hour: a backup (`*.ixi`) that was just shared.** The app that takes it can read it late, and after Delete account it can be the only one; `sweepShareFolder` takes it at a later start of the app, by the hour that it had before.
**The other three platforms** make no copy in the cache folder: the pickers of files give the file itself, and Share gives our own file (the avatar picker of the iPhone uses a copy that iOS makes in its own temporary folder and cleans). On the Mac the cache folder can belong to the user and not to the app, so there is no code for it.

## 3 · Five small ones
- **Log lines:** 81 lines that came with the redesign held the text of an exception or a full path; they hold the type, or a file name of ours. Lines of the baseline, of payments, of passwords and of push are not changed, and some lines about the screens, the lock and a call still hold the text of an exception (some of them with long tokens taken out); the session's own list has them.
- **The cover over a paused app** stays while the app is away. The timer of 8 s looks again and again; `OnResume` hides the cover or raises it for a lock, and when a return did neither, the next look in the foreground takes it away. So it cannot stay for good.
- **Names in native questions** (`SafetyRules.cleanDialogText`): a name that draws nothing gives the address.
- **The camera** (iPhone; the Mac shares the file, but its scanner is a native view): `ScanPage.isScanWebView` before the test of the document, as on Android. The scan page registers its WebView before it loads.
- **A preview** (iPhone, Mac): `PhotoRules.pixelsOk` on the header before the decode; a refused one shows the file with no preview.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A seen message stays unread | the gate opens at the presentation, and the tick asks again every 2 s | csh `a_hidden_page_marks_nothing_and_the_presented_one_marks_all`, `under_a_lock…`, `an_app_that_goes_away…`, `a_chat_that_is_closed_before_the_tick…`; pin r2 |
| A receipt goes two times, or none | a step has a key; it is held or it runs, never both and never none (8 threads) | csh `a_second_load_while_hidden…`, `a_step_is_held_or_runs…` |
| The delete reaches a file that is not ours | two constants below the folder of the system; no link | csh, on real folders: `delete_account_takes_the_two_cache_folders_and_nothing_beside_them`, `a_link…`, `no_cache_folder…`; pin r7 |
| The only backup is deleted while another app still reads it | a shared backup stays for an hour | csh `a_backup_that_was_just_shared_stays…` |
| A photo that is being sent is lost | a send takes its photos out of the batch before the page can close | csh `the_teardown_drops_the_photos_and_the_grants`; read in `onMediaSend` |
| The scanner gets no camera | the scan page registers its own view, the one that asks | read; walk card on the iPhone |

## Left open
- "On the screen" means presented: a page that comes over the chat in that same moment (a call) is not asked for.
- A group that goes inside Core (its owner leaves) has no hook in the app: a kept recording for it stays in memory until the app ends.
- A scan of a chat's shared files that runs at the very moment of a wipe can put one list back into memory until the app ends.
- A walk card for Delete account does not exist (test accounts are kept): part 2 stands on the tests.

⚠ C# UNCOMPILED here as an app (32 files): `SeenGate`, `SingleChatPage.Seen`, `WipeRest`, `VoiceClips` and `SafetyRules` were compiled and run in the test harness over stand-ins.
