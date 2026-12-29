# P174 · SAVE ALL AND SHARE FOR THE PHOTOS OF A CHAT; THE FIRST PUSH OF A PHOTO NAMES ITS ALBUM (batch bub2)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (copies of received photos leave the app: into the gallery, a folder, the share window; Delete from the photo in full screen) | none | **2 new verbs** `ixian:savePhotos:<id>,…` and `ixian:sharePhotos:<id>[,<id>…]`; **1 new push** `photosDone("save" or "share", done, failed)`; caps `savePhotos`, `sharePhotos`, `albumGeo`; the cap `savePhoto` is not sent on iPhone, and on the Mac only with `MacSaveToFolder` | the album: `flagD2AlbumGeo` (ON; OFF = the pushes of before). The two verbs: none, an old page does not send them, and a new page asks the caps | 5 min |

**Look here first:** `Spixi/Pages/Chat/SingleChatPage.Photos.cs` (new, whole) · `SFileOperations.toGallery` (Android) · `S11MediaRules.parsePhotoIds`, `copyInto` · `SPhotoGroups.staged` with its one caller, `StreamProcessor.handleFileHeader`.

## 1 · What the page can ask, and what C# decides
The page sends message ids, nothing else: 1 to 10 different hex ids, else the whole request is refused and the page is told (`photosDone`, 0, 1). C# looks for each id in the channel that is shown, takes only an image file that is on this device, and gets the path from its own rule
(`SharedItems.localPathOf`). It is the lookup of the viewer and of the one Save that was there (P-list row of `savePhoto`), moved into one function (`photoFile`). No value of the page names a file or a folder; the log has fixed words and the type of an exception.

| Platform | Save (one) | Save all | Share |
|---|---|---|---|
| Android 10 and later | into the gallery, `Pictures/Spixi`, no window, no new permission (MediaStore, `is_pending` until the bytes are there; a copy that fails is taken back) | the same, one after the other | `ACTION_SEND` or `ACTION_SEND_MULTIPLE` with copies in `share/` through the FileProvider (`stageForShare`, P34); copies, own-intent stamp and start in one turn of the UI thread, as `shareFile` |
| Android 9 and older | "Save as" of the system, as before | not offered; the page offers "Share all" (we have no such phone: not walked) | the same |
| Windows | "Save as", as before | one folder window, then `copyInto`: `CreateNew`, a taken name gets " (2)" | the MAUI share window with the files |
| Mac | the choice that was there (Save File, Add to Photos, Share) | one save panel for all | the share menu |
| iPhone | not offered | not offered | the share sheet ("Save Image" is in it) |

| What could go wrong | What stops it | Proof |
|---|---|---|
| The app lock is skipped at the return from the share window of another moment | the stamp stands only in the turn that starts the window | read |
| The page asks for a file that is no photo, or for one of another chat | `photoFile`: shown channel, file message, here, image name | csh `only_a_photo_of_the_shown_channel…` |
| The file name of a sender leads out of the folder | `PhotoRules.SafeFileName` before the name is used | csh `a_copy_never_writes_over_a_file` |
| A file of the user is written over, or a half photo stays | `CreateNew` and the next free name; a copy that breaks is deleted; the gallery gives its own name, and a failed entry is taken back | the same test |
| Many windows or copies by quick taps | the page: the same request goes out one time in a second; C#: at most 10 ids | pin V8, csh `ids_only…` |
| A failure is silent | one answer with the number that did not work; silent only after a cancel | csh `all_photos_get_one_answer…`, `share_speaks_only…` |

A photo in the gallery can be read by other apps with the right to see photos, and by a cloud backup of the phone. That is the wish of the user who taps Save; nothing is copied without a tap.

## 2 · Delete and React in full screen
No new verb: the view calls the two functions of the message menu with the id of the photo on the screen, after the question of the chat. Delete is offered by the same rule as in the menu (a bot room: own messages, or an admin).

## 3 · The album in the first push
Core pushes a new row to the open chat from inside `addMessageWithType`, and the album of a photo was recorded only after that call, so the page drew the photo alone and then again in its album. Now the call runs inside `SPhotoGroups.staged`: `get` answers for that ONE row
on that ONE thread while the call runs. What is recorded, when, and by whom did not change (after Core's word, only for an incoming row, the first writer wins). If Core refuses the row, nothing is recorded. The row is pushed again only when what was drawn is not what is recorded.
Nothing new is read from the packet, and nothing new is sent. csh: `the_first_push_of_a_photo_names_its_album`, `the_switch_and_its_row`.

**C# is UNCOMPILED by us for the platforms** (no workload in the cloud): the four `SFileOperations.cs` and `SingleChatPage.xaml.cs`. `SingleChatPage.Photos.cs`, `S11MediaRules.cs`, `SPhotoGroups.cs` and `AlbumGeoFlags.cs` compile and run in `scripts/csh`.
