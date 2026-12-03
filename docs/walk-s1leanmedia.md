# Walk — s1leanmedia (the lean media store rules) — Android

The same cards are the page "Spixi walk — s1leanmedia" (https://claude.ai/artifact/FERDsZDkBXREN2Ut6uYb2d; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

The batch `s1leanmedia` rewrote ONE file, `Spixi/Utils/ChatMediaStoreRules.cs` (the engine that keeps chat thumbnails and voice waveforms on disk), to fewer lines with the same behaviour. Nothing on screen is new: every card checks that the kept pictures and waveforms still come back, and that the delete paths still delete. The store runs on **Android only** (`ChatMediaStore.platformOn` is true only under `#if ANDROID`): Windows, iPhone and Mac have no rows. No switch: the old file is the fallback only by a revert. It rides merge train 4 (ruling 1979 (2)): the train session merges the branch, then the train's walk runs these cards.

★ L149 — your test account and its data stay. Save the backup first (L-0). **Never** Delete account, never `adb uninstall`, never `pm clear`; the install is `adb -d install -r` of `com.ixilabs.spixi.dev`. `adb install` does not start the app: open Spixi on the phone by hand. Every card that deletes something does it only in a chat of the dev seed (Seed 51 … Seed 56). Press the seed button at most ONCE (L-SEED). No card needs the clipboard; no card reads a part of a log.

**Not walk rows (proved in the cloud, said here so that nobody tries them on the phone):**
- **The account wipe** (Delete account, delete all histories, a restore) — it would delete the test account (L149). Its path (`wipe`) is proved by the C# harness (`ChatMediaStoreTests`, unchanged, `CSH pass=1059 fail=0`) and by the differential test (the old and the new class over the same random operations on temp folders: the same results and the same files left, 0 differences).
- **The 4096-file / 64 MB bound** — the dev seed makes about 170 media rows, far below the bound. The prune is proved by the harness's small-bound tests and by the differential test (most of its seeds run with small bounds, so the prune runs often).

## 0 · Set-up

### L-0 — Save the backup  (`s1leanmedia` · switch: none)

L149: your test account and its data stay.

1. On the phone: Account › Backup › save the backup file.
   You should see: The backup file is saved.

Result: Pass / Fail / N/A · note:

### L-BUILD — The dev Release build of work/s1leanmedia on the phone  (`s1leanmedia` · switch: none)

The data stays (`adb -d install -r`). Only `ChatMediaStoreRules.cs` changed in app code: no screen shows it, so this card proves the build by the branch head and the install time. A build error is this batch's bug: paste it in the main chat (the cloud compiles this file in the C# harness; this is its first Android compile). Do not wipe `Spixi\bin\x64` (the Windows build and its page store).

1. Run this line. No changed file may show; else save it first.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: **##** and the current branch, with no changed file listed.
2. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
   ```
   You should see: It ends without an error.
3. Run the next line. (When train 4 carries the batch, use the train's branch in steps 3 and 4 instead, as the train's sheet says.)
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/s1leanmedia; git pull --ff-only
   ```
   You should see: **Switched to branch 'work/s1leanmedia'** (or a new branch set up to track origin/work/s1leanmedia), and no error.
4. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/s1leanmedia
   ```
   You should see: The two hashes are **equal**.
5. Run this line. It wipes ONLY the Android build folders.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; Remove-Item -Recurse -Force -ErrorAction SilentlyContinue Spixi\bin\Release\net10.0-android, Spixi\obj; "wiped"
   ```
   You should see: **wiped** (no error, also when a folder was not there).
6. Run the build line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true
   ```
   You should see: The end of the output says **0 Error(s)**.
7. Run the install line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.
8. Run this line. It prints when the app on the phone was last installed.
   ```
   adb -d shell dumpsys package com.ixilabs.spixi.dev | findstr lastUpdateTime
   ```
   You should see: **lastUpdateTime=** with today's date and a time of the last minutes (the install of step 7).
9. Open Spixi on the phone by hand (adb install does not start it). Unlock it if it asks.
   You should see: Spixi opens with your test account.

Result: Pass / Fail / N/A · note:

### L-SEED — The seed chats are on the phone  (`s1leanmedia` · switch: none)

The cards use the dev-seed chats Seed 51, 52, 53 (photos), Seed 55 (voice) and Seed 56 (many photos). Press the seed button ONCE at most: a second press starts a second run.

1. On the chat list, look for the chats Seed 51 and Seed 56.
   You should see: Both are in the list. Then mark this card Pass and go to L-1 (do not seed again).
2. Only if they are NOT in the list: Account › About › the dev card › tap "Seed 50 · heavy" ONE time. Do not tap it again. Wait until it reports that the seed chats are made (minutes on the phone).
   You should see: It reports that the seed chats are made, and Seed 51 … Seed 56 are in the chat list.

Result: Pass / Fail / N/A · note:

## 1 · The kept pictures and waveforms come back

### L-1 — Photos: the thumbnails come back from the disk store  (`s1leanmedia` · switch: none (PhotoThumbStore, on by default))

A force-stop empties the memory cache; a thumbnail that shows at once after it comes from the store on disk (the engine this batch rewrote). The dev build writes one line per chat open: `[P1] chat media thumbs=<n> hit=<k>` (k = thumbnails that came from a cache).

1. Open the chat Seed 51. Scroll to its top and back to the bottom. Go back to the chat list.
   You should see: Every photo tile shows its picture; no broken-picture icon.
2. Run this line. It stops Spixi (the memory cache goes; the disk store stays).
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev
   ```
   You should see: It ends without an error.
3. Open Spixi on the phone by hand. Unlock it if it asks. Open the chat Seed 51.
   You should see: The photo tiles show their pictures at once (no tile waits empty, no broken-picture icon).
4. Account › Developer › the log. Search for **chat media thumbs**. Look at the LAST such line.
   You should see: **hit=** is greater than 0. Write the line's `thumbs=` and `hit=` numbers in the note.

Result: Pass / Fail / N/A · note:

### L-2 — Voice: the waveforms come back  (`s1leanmedia` · switch: none (VoicePeaksStore, on by default))

1. Open the chat Seed 55 (the voice chat). Scroll through it. Go back to the chat list.
   You should see: Every voice row shows its waveform and its length.
2. Run this line.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev
   ```
   You should see: It ends without an error.
3. Open Spixi on the phone by hand. Unlock it if it asks. Open the chat Seed 55. Scroll through it.
   You should see: Every voice row shows its waveform and its length, as in step 1 (no row stays a flat line or shows an error).
4. Play one voice row.
   You should see: It plays.

Result: Pass / Fail / N/A · note:

## 2 · The delete paths (only in seed chats)

### L-3 — Delete one photo message  (`s1leanmedia` · switch: none)

1. Open the chat Seed 52. Long-press one photo that is NOT part of the album › Delete (Delete for me, if it asks).
   You should see: The photo row is gone; the other photos still show.
2. Run this line.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev
   ```
   You should see: It ends without an error.
3. Open Spixi on the phone by hand. Unlock it if it asks. Open the chat Seed 52.
   You should see: The deleted photo does not come back; every other photo tile (the album too) shows its picture.

Result: Pass / Fail / N/A · note:

### L-4 — Delete a chat's history (its kept pictures go)  (`s1leanmedia` · switch: none)

Only the seed chat Seed 53. The history delete removes the chat's folder in the store. A Release build cannot list the app's cache folder, so step 1 and step 4 read the size of the app's cache in the phone's settings (other caches are in it too: a drop is expected, not an exact number).

1. On the phone: Settings › Apps › Spixi Dev › Storage. Read **Cache**.
   You should see: A size. Write it in the note.
2. In Spixi: open the chat Seed 53 › its chat info › **Delete chat history** › confirm.
   You should see: The chat has no messages.
3. Open the chat Seed 51.
   You should see: Its photo tiles still show their pictures (the delete took only Seed 53).
4. Settings › Apps › Spixi Dev › Storage. Read **Cache** again.
   You should see: The size is SMALLER than in step 1 (or equal, if Android had not counted it yet: then write "equal" in the note and mark Pass on steps 2 and 3).

Result: Pass / Fail / N/A · note:

### L-5 — Photo previews Off, then On (every kept thumbnail goes, then comes back)  (`s1leanmedia` · switch: none)

Switching "Show photo previews in chats" Off deletes every kept thumbnail of the store (`wipeKind`); On makes them again on the next open. The card ends with the switch On, as before.

1. Account › Privacy › "Show photo previews in chats": note how it is now. If it is Off, mark this card N/A (it was Off before the walk).
   You should see: It is On.
2. Switch it Off. Open the chat Seed 51.
   You should see: The photos show as file cards (no picture).
3. Account › Privacy › switch "Show photo previews in chats" On again. Run this line.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev
   ```
   You should see: The switch was On; the line ends without an error.
4. Open Spixi by hand. Unlock it if it asks. Open the chat Seed 51. Account › Developer › the log. Search for **chat media thumbs**. Look at the LAST such line.
   You should see: The photo tiles show their pictures; the last line says **hit=0** (the Off deleted the kept thumbnails, so they were made again). Write `thumbs=` and `hit=` in the note.
5. Go back. Run the force-stop line of step 3 again. Open Spixi by hand, open the chat Seed 51, and read the LAST **chat media thumbs** line again.
   You should see: **hit=** is greater than 0 (the thumbnails were kept again). Write the numbers in the note.

Result: Pass / Fail / N/A · note:

## 3 · End

### L-END — As before  (`s1leanmedia` · switch: none)

1. Account › Privacy: "Show photo previews in chats" is as it was at L-5 step 1.
   You should see: It is as before.

Result: Pass / Fail / N/A · note:
