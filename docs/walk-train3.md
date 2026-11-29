# Walk — merge train 3 (imgurl, fixb6, memtour)

The same cards are the page "Spixi walk — train 3" (https://claude.ai/artifact/5FKSiJToRRtWfk2bnFrBF8; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"; the QR codes of fixb6 are drawn on the page from the address of card F-4). This file and the page are made from ONE row list.

Merge train 3 (`work/train3`): the batches `imgurl` (with its `imgurlfix` part), `fixb6` and `memtour` in one branch on `redesign/frontend` @ `b812b7a2`; one build per platform, one walk sitting. Each card names its batch and its switch, so a failed card can be answered by "switch off". The batches of one train may be unwalked together (ruling 1979 (2)).

★ L149 — your test account and its data stay. Copy the data folder first (S-1). **Never** Delete account, never `adb uninstall`, never `pm clear`; every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The walk sends no IXI (every fixb6 send ends at Cancel on the confirm). ★ Windows = Ctrl+F5 (#1844 (1)), never `dotnet build` (#663). `adb install` does not start the app: open Spixi on the phone by hand. Every log extract goes to a FILE in `Claude outputs\_transfer\` and the card asks only for the count it prints (never the clipboard, never the note). Press the seed button ONCE (A-SEED); the one exception is fixb6 W-3, which tests the seed gate of this build.

Made only from the rows of `docs/walk-imgurlfix.md` (it replaces `docs/walk-imgurl.md`), `docs/walk-fixb6.md` and `docs/walk-memtour.md`, each row copied whole with its id, plus the set-up and the two rows of item `m013`. The changes: (1) the set-up and build rows of the three sheets are ONE set-up of the train: S-1 = imgurlfix F-1 + fixb6 F-1 · S-2 = imgurlfix F-0 + fixb6 F-0 + memtour MT-0 (branch `work/train3`) · S-3 = imgurlfix F-2 + fixb6 F-2 · S-4 = imgurlfix F-3 + fixb6 F-3 · A-0 (imgurlfix) also holds the backup of fixb6 A-0 step 1 and memtour MT-1 step 1 · T3-BUILD = imgurlfix A-BUILD + fixb6 A-0 steps 2–4 + memtour MT-1 steps 2–5 (one Android wipe of the Android build folders only, one build, one install); (2) the base build of A-BUILD-BASE is `b812b7a2` (the same app code as `e3d69266`; the difference is documents); (3) every adb command carries `-d`; (4) fixb6 W-BUILD points at S-2; (5) MT-2 does not press the seed button again (A-SEED seeded the phone); (6) MT-3 writes its console output into a file too (`memtour-console.txt`), so a stop line is not copied into the note; (7) MT-H's two-command steps are split into one command per step; (8) A-END comes after the memtour and m013 cards; (9) the rows V-0 (one card per run, five runs) and V-0-NEW of item `m013` (Android) are copied from `docs/walk-artifact-session5b-win-android.html`; their "paste any [P0] lines" is a file (V-0 run 5, last step). (10) the log-to-file lines of imgurl W-BUILD, W-6, A-VIEW-1, A-VIEW-2, A-6, A-4 and A-5 first make the transfer folder (`New-Item -ItemType Directory -Force`), as fixb6's lines do; (11) the V-0 cards say "do not close it" (the row: the phone in the background). Imgurl W-5 keeps its DevTools `copy()` (the one clipboard use of the page, as in the imgurlfix sheet). The same id in two batches (W-BUILD, W-1 … W-5, A-1 … A-4) is told apart by the batch on the card and in the results. How to read the memory numbers: `docs/walk-memtour.md`, section "Reading the numbers".

## 0 · Set-up

### S-1 — Copy the data folder FIRST (Windows, before anything else)  (`train3 set-up` · switch: none)

Folds: imgurlfix F-1 · fixb6 F-1.

L149: your test account and its data stay. The copy holds your wallet: it stays on this PC. Never Delete account, never adb uninstall, never pm clear. The walk sends no IXI.

1. Close Spixi. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-train3-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-train3-…** is in Documents.

Result: Pass / Fail / N/A · note:

### S-2 — Get the branch work/train3  (`train3 set-up` · switch: none)

Folds: imgurlfix F-0 · fixb6 F-0 · memtour MT-0.

Your fork clone switches to work/train3 (imgurl, fixb6 and memtour in one branch).

1. Run the first line (no changed file may show; else save it first).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: **## **and the current branch, with no changed file listed.
2. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
   ```
   You should see: It ends without an error.
3. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/train3
   ```
   You should see: **Switched to branch 'work/train3'** (or a new branch set up to track origin/work/train3).
4. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/train3
   ```
   You should see: The two hashes are **equal** (the build is the pushed head of work/train3).

Result: Pass / Fail / N/A · note:

### S-3 — The Windows build (wipe, then Ctrl+F5)  (`train3 set-up` · switch: none)

Folds: imgurlfix F-2 · fixb6 F-2.

C# and the chat html changed: wipe, then Ctrl+F5. Never dotnet build for Windows (#663). The wipe empties the page store: pins, drafts and the switch "Load pictures and GIFs" show their defaults once.

1. Close Visual Studio. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; Remove-Item -Recurse -Force Spixi\bin, Spixi\obj
   ```
   You should see: It ends without an error.
2. Open SPIXI.sln, select the **Debug** configuration and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your test account. A build error: paste it in the main chat (the first Windows compile on the PC of the files of imgurl, of fixb6 — HomePage.xaml.cs, ContactNewPage.xaml.cs, SettingsPage.xaml.cs, Fixb6Flags.cs, QrAmountRule.cs, SDevSeedGuard.cs — and of memtour; redesign-ci compiles them first on the pull request).
3. Do not open a chat. Go to Account › Privacy. Set "Load pictures and GIFs" as it was before the wipe.
   You should see: The switch is as you had it.
4. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### S-4 — Copy the page store (Spixi closed)  (`train3 set-up` · switch: none)

Folds: imgurlfix F-3 · fixb6 F-3.

The page store of the new build, after its first start: a copy for later (A-END puts it back only if Spixi\bin\x64 was wiped).

1. Run this line.
   ```
   $wv = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2\EBWebView"; $bk = "$env:USERPROFILE\Documents\Spixi-webview-copy-train3-" + (Get-Date -Format yyyyMMdd-HHmm); Copy-Item -Recurse $wv $bk -ErrorAction Stop; $bk
   ```
   You should see: It prints the path of the copy.

Result: Pass / Fail / N/A · note:

## 1 · Windows

### W-BUILD — Is this the new build?  (`imgurl` · switch: MediaOrigin, MediaKeep, TrimHook)

Only this build writes the [FLAGS] imgurl line. The line goes into a file; you give only the count.

1. Start Spixi with Ctrl+F5. Open a chat with photos.
   You should see: Spixi opens with your test account.
2. Run this line. It writes the [FLAGS] imgurl lines of the log into a file in the transfer folder.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\imgurlfix-win-flags.txt"; Select-String -Path "$env:USERPROFILE\Documents\Spixi\ixian.log" -SimpleMatch "[FLAGS] imgurl mediaorigin=1 mediakeep=1 trimhook=1" | Out-File $f; (Get-Content $f | Select-String "mediaorigin=1").Count
   ```
   You should see: A number of **1 or more**. Write the number in the note.

Result: Pass / Fail / N/A · note:

### W-1 — Pictures in the chat  (`imgurl` · switch: MediaOrigin)

imgurl W-1.

1. Open a chat with 10 or more local photos (sent or downloaded), or Seed 56. Scroll through them.
   You should see: Every tile shows its picture; no broken-picture icon; no tile stays empty.

Result: Pass / Fail / N/A · note:

### W-2 — The viewer  (`imgurl` · switch: MediaOrigin)

imgurl W-2.

1. Tap a photo; swipe to the next photo of an album and back; tap Save.
   You should see: The full picture shows; the page back shows the thumbnail, then the picture; no "This image could not be opened" toast; Save works.

Result: Pass / Fail / N/A · note:

### W-3 — Live texts over pictures  (`imgurl` · switch: MediaKeep)

imgurl W-3.

1. With the photos on screen, let the contact send 5 texts.
   You should see: No tile blinks or fades again.

Result: Pass / Fail / N/A · note:

### W-4 — A reply to a photo  (`imgurl` · switch: MediaOrigin)

imgurl W-4.

1. Reply to a photo (long press › Reply); look at the reply strip; send; look at the quote in the bubble.
   You should see: The strip and the quote show the photo's picture (no broken icon).

Result: Pass / Fail / N/A · note:

### W-5 — Isolation (optional, DevTools)  (`imgurl` · switch: MediaOrigin)

imgurl W-5: a grant of one WebView does not answer in another. The URL goes by the DevTools clipboard (no command with a placeholder).

1. Turn Developer mode ON. Open a chat with photos. Press F12 › Console. Run this line.
   ```
   copy(document.querySelector('img[src^="https://spixi-media.invalid/m/"]').src)
   ```
   You should see: It prints undefined. The URL of one picture is on the clipboard.
2. In the same Console type  var u = '  then press Ctrl+V, then type  ';  and press Enter.
   You should see: It prints undefined.
3. Run this line in the same Console.
   ```
   var i=new Image(); i.onload=()=>console.log('LOADED'); i.onerror=()=>console.log('REFUSED'); i.src=u
   ```
   You should see: The console prints **LOADED** (the chat serves its own picture).
4. Open ANOTHER chat. Press F12 › Console. Type  var u = '  then press Ctrl+V, then type  ';  and press Enter.
   You should see: It prints undefined.
5. Run this line in that Console.
   ```
   var i=new Image(); i.onload=()=>console.log('LOADED'); i.onerror=()=>console.log('REFUSED'); i.src=u
   ```
   You should see: The console prints **REFUSED** (the other WebView has no grant for it).

Result: Pass / Fail / N/A · note:

### W-6 — No network for the media host  (`imgurl` · switch: MediaOrigin)

imgurl W-6, after W-1.

1. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\imgurlfix-win-dns.txt"; ipconfig /displaydns | Select-String spixi-media | Out-File $f; (Get-Content $f | Select-String spixi-media).Count
   ```
   You should see: The number **0** (nothing found).

Result: Pass / Fail / N/A · note:

### W-END — Developer mode as before  (`imgurl` · switch: none)

imgurl W-END.

1. Set Developer mode as it was before W-5.
   You should see: Developer mode is as before.

Result: Pass / Fail / N/A · note:

### F-4 — The address for the test QR codes (once)  (`fixb6` · switch: none)

The QR codes of the Android rows carry the address of your WINDOWS test account (the phone sends to it, and every send ends at Cancel). The page keeps it in this browser.

1. Start Spixi on Windows (Ctrl+F5). Open **My address** and copy the address. Paste it into the field **Address for the QR codes** at the top of this page.
   You should see: The field shows the address, and the QR codes on the Android cards are drawn.
2. Close Spixi on Windows.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### W-BUILD — Is this the new build?  (`fixb6` · switch: none)

The build is the pushed head of work/train3 (S-2). Start with Ctrl+F5 (#1844 (1)).

1. S-2's last line printed two hashes. Check them.
   You should see: The two hashes are **equal**.
2. Start Spixi with **Ctrl+F5**. Wait until the chats list shows. Close Spixi.
   You should see: The title bar did **NOT** say "(Debugging)".
3. Run this line. It writes the switch line of this build to a file and prints the count of lines.
   ```
   New-Item -ItemType Directory -Force "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer" | Out-Null; $f = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\fixb6-flags.txt"; Get-ChildItem -Path (Join-Path ([Environment]::GetFolderPath('MyDocuments')) "Spixi") -Filter "ixian*.log" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime | Select-Object -Last 1 | Select-String -Pattern "\[FLAGS\] fixb6" | ForEach-Object { $_.Line -replace "'.*'", "'(path)'" } | Set-Content -Encoding utf8 $f; (Get-Content $f).Count
   ```
   You should see: It prints **1** (or more). The file **fixb6-flags.txt** holds **[FLAGS] fixb6 qramount=1 knownphoto=1** (only this build writes it). Write the count in the note.

Result: Pass / Fail / N/A · note:

### W-1 — Known contact WITH a photo → the card shows the photo  (`fixb6 item 2` · switch: KnownContactPhoto)

The seed contacts have NO photo. Use a real contact that shows a photo in your contacts list (for example your phone account).

1. Start Spixi (Ctrl+F5). Open **Contacts**. Open a contact whose row shows a **photo**. Copy its address (the address card of the contact).
   You should see: The address is on the clipboard. No photo on any contact: mark **N/A** and write that in the note.
2. Go back. **Add contact** › **Enter address**. Paste the address.
   You should see: The card **Already in your contacts** shows that contact's **photo** (not two letters).

Result: Pass / Fail / N/A · note:

### W-2 — Known contact with NO photo → initials  (`fixb6 item 2` · switch: KnownContactPhoto)

1. Open **Contacts** › **Seed 01 …** and copy its address. Go back, **Add contact** › **Enter address**, paste.
   You should see: The card **Already in your contacts** shows the **initials** of Seed 01 (no photo, no broken image).
2. Close the Add contact screen. Close Spixi.
   You should see: Nothing was added; Spixi is closed.

Result: Pass / Fail / N/A · note:

### W-3 — Seed 50 · heavy pressed twice → ONE run  (`fixb6 item 3` · switch: none (developer build))

Stay on the About page until the result sentence shows. A run takes several minutes on the PC. This card is the ONE exception to "press the seed button once": it tests the seed gate of this build (fixb6 item 3).

1. Spixi is closed. Run this line: it notes where the log ends now (the seed lines of earlier runs today are before it).
   ```
   New-Item -ItemType Directory -Force "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer" | Out-Null; $log = (Get-ChildItem -Path (Join-Path ([Environment]::GetFolderPath('MyDocuments')) "Spixi") -Filter "ixian*.log" | Sort-Object LastWriteTime | Select-Object -Last 1).FullName; (Get-Content $log).Count | Set-Content "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\fixb6-logmark.txt"; "mark=" + (Get-Content "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\fixb6-logmark.txt")
   ```
   You should see: It prints **mark=** and a number.
2. Start Spixi (Ctrl+F5). Account › **About** › the dev card. Press **Remove seeded contacts**.
   You should see: The card says **Removing…**, then **Removed …**.
3. Press **Seed 50 · heavy** TWICE, fast (and once more while it shows Seeding…). Note the clock time.
   You should see: The card says **Seeding…** at once and stays on it.
4. Wait on the About page.
   You should see: After some minutes the card shows ONE sentence **Seeded heavy: …** (it ends with the quote chat line).

Result: Pass / Fail / N/A · note:

### W-4 — The log: ONE seed run  (`fixb6 item 3` · switch: none (developer build))

1. Close Spixi. Run this line. It writes the seed lines after the mark to a file and prints two counts.
   ```
   $log = (Get-ChildItem -Path (Join-Path ([Environment]::GetFolderPath('MyDocuments')) "Spixi") -Filter "ixian*.log" | Sort-Object LastWriteTime | Select-Object -Last 1).FullName; $m = [int](Get-Content "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\fixb6-logmark.txt"); $f = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\fixb6-seed.txt"; Get-Content $log | Select-Object -Skip $m | Select-String -Pattern "Seeded heavy|a run is in progress" | ForEach-Object { $_.Line -replace "'.*'", "'(path)'" } | Set-Content -Encoding utf8 $f; "heavy=" + (Get-Content $f | Select-String "Seeded heavy").Count + " ignored=" + (Get-Content $f | Select-String "a run is in progress").Count
   ```
   You should see: It prints **heavy=1** and **ignored=** the number of extra presses (2 if you pressed three times). Write the line in the note.

Result: Pass / Fail / N/A · note:

### W-5 — Seed 57 is whole: deep=1000  (`fixb6 item 3` · switch: none (developer build))

1. Start Spixi (Ctrl+F5). Open **Seed 57 Mojca Vrabec**. Scroll up three pages, to "REPLY C — nine is fine for the green door." Click its quote box once.
   You should see: It jumps to "QUOTE TARGET C — the green door opens at nine." and pulses.
2. Close Spixi. Run this line. It writes the [QB2] lines after the mark to a file and prints two counts.
   ```
   $log = (Get-ChildItem -Path (Join-Path ([Environment]::GetFolderPath('MyDocuments')) "Spixi") -Filter "ixian*.log" | Sort-Object LastWriteTime | Select-Object -Last 1).FullName; $m = [int](Get-Content "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\fixb6-logmark.txt"); $f = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\fixb6-qb2.txt"; Get-Content $log | Select-Object -Skip $m | Select-String -Pattern "\[QB2\]" | ForEach-Object { $_.Line -replace "'.*'", "'(path)'" } | Set-Content -Encoding utf8 $f; "all=" + (Get-Content $f).Count + " deep1000=" + (Get-Content $f | Select-String "deep=1000").Count
   ```
   You should see: It prints **all=n deep1000=m** with m ≥ 1, and no line says deep=951 (the file **fixb6-qb2.txt**). Write the line in the note.

Result: Pass / Fail / N/A · note:

## 2 · Android: base build

> If the 10-minute memory test of the main chat is not done yet, do it before this part: this part installs new builds.

### A-0 — Save the backup, App lock Off  (`imgurl` · switch: none)

Folds: fixb6 A-0 step 1 · memtour MT-1 step 1 (the backup).

L149: never Delete account, never adb uninstall, never pm clear. The Android rows END with App lock Off (the adb walk needs it).

1. On the phone: Account › Backup › save the backup file.
   You should see: The backup file is saved.
2. Account › Privacy: App lock Off.
   You should see: App lock is Off.

Result: Pass / Fail / N/A · note:

### A-BUILD-BASE — The base build on the phone (for the before-number)  (`imgurl` · switch: none (the old path))

The switches have no door in this build, so the before-number is taken on the build of the base: redesign/frontend @ b812b7a2, the base of this pull request. It has the same app code as e3d69266 (the base the imgurlfix sheet named): the difference is documents and one docs script (docs batch 3). Keep Spixi\bin\x64 (the Windows page store).

1. Run this line (it wipes ONLY the Android build folders).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; Remove-Item -Recurse -Force Spixi\bin\Release\net10.0-android, Spixi\obj
   ```
   You should see: It ends without an error.
2. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch --detach b812b7a2
   ```
   You should see: HEAD is now at b812b7a2 Merge pull request #33 from Rexoflex/work/docsb3
3. Connect the phone by USB. Run the build line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true
   ```
   You should see: The end of the output says **0 Error(s)**. An error: paste it in the main chat.
4. Run the install line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.
5. Open Spixi on the phone by hand (adb install does not start it). Account › Developer › the log. Search for [FLAGS] imgurl.
   You should see: Spixi opens with your test account. The log has **no** [FLAGS] imgurl line (the base build).

Result: Pass / Fail / N/A · note:

### A-SEED — The seed check  (`imgurl` · switch: none)

The memory numbers count only with full seed chats. Press the seed button ONCE: a second press starts a second run (#1977 (2)).

1. On the phone: Account › About › the dev card › tap "Seed 50 · heavy" ONE time. Do not tap it again. Wait until it reports that the seed chats are made (on the phone this takes minutes).
   You should see: It reports that the seed chats are made.
2. Open the chat Seed 56.
   You should see: It shows its photos (about 96). If it shows none: stop and tell the main chat.

Result: Pass / Fail / N/A · note:

### A-MEM-1 — The before-number (the base build)  (`imgurl` · switch: none (the old path))

imgurl A-MEM-1. No viewer step (it fails on the phone): A-VIEW-1 is the viewer by hand. One sample per memory step; a change under about 30 MB is noise.

1. Run this line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; powershell -ExecutionPolicy Bypass -File scripts\device\adb-walk.ps1 -Steps mem-home,mem-end,scroll-photos,open-seed,mem-photos -SeedIndex 50,51,52,55 -Repeats 5
   ```
   You should see: It ends with a RESULT line and prints the path of its summary.md (a folder under Claude outputs\adbwalk).
2. Open that summary.md.
   You should see: **read rows** > 0 and **media thumbs** > 0 for k=55 (Seed 56). Else the number does not count: do A-SEED again and repeat. Write the folder name (for example 20261129-1015) in the note.

Result: Pass / Fail / N/A · note:

### A-VIEW-1 — The viewer by hand, then the memory lines (base build)  (`imgurl` · switch: none (the old path))

imgurl A-VIEW, by hand (the adb walk has no viewer step that works on the phone). The four numbers go into a file; you give only the count.

1. Force-stop Spixi with this line.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev
   ```
   You should see: It ends without an error.
2. Open Spixi on the phone by hand. Open the chat Seed 56. Tap the newest photo. Swipe through 10 photos. Close the viewer. Wait 10 seconds.
   You should see: The viewer showed each photo. There was no "This image could not be opened" toast.
3. Run this line. It writes the memory lines into a file in the transfer folder.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\imgurlfix-aview-1.txt"; adb -d shell dumpsys meminfo com.ixilabs.spixi.dev | findstr /c:"TOTAL PSS" /c:"Unknown" /c:"Native Heap" | Out-File $f; adb -d shell "dumpsys meminfo | grep -i sandboxed_process" | Out-File -Append $f; (Get-Content $f).Count
   ```
   You should see: A number of **4 or more**. Write the number in the note (the main chat reads the file imgurlfix-aview-1.txt).

Result: Pass / Fail / N/A · note:

## 3 · Android: train build

### T3-BUILD — The dev Release build of work/train3 on the phone  (`train3 set-up` · switch: MediaOrigin, MediaKeep, TrimHook (imgurl); QrAmountStrict, KnownContactPhoto (fixb6))

Folds: imgurlfix A-BUILD · fixb6 A-0 steps 2–4 · memtour MT-1 steps 2–5 (one Android wipe, build and install for the three batches).

The data stays (adb -d install -r). This is the FIRST compile of the Android C# of imgurl and of memtour (the Android half of MemProbe.cs, the OnNewIntent line): a build error is this train's bug — paste it. Do not wipe Spixi\bin\x64 (the Windows build and its page store).

1. Run this line (it wipes ONLY the Android build folders).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; Remove-Item -Recurse -Force Spixi\bin\Release\net10.0-android, Spixi\obj
   ```
   You should see: It ends without an error.
2. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/train3
   ```
   You should see: Switched to branch 'work/train3'.
3. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/train3
   ```
   You should see: The two hashes are **equal**.
4. Run the build line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true
   ```
   You should see: The end of the output says **0 Error(s)**.
5. Run the install line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.
6. Open Spixi on the phone by hand (adb install does not start it). Unlock it if it asks. Open a chat with photos. Account › Developer › the log. Search for [FLAGS] imgurl.
   You should see: The log has the line **[FLAGS] imgurl mediaorigin=1 mediakeep=1 trimhook=1**.

Result: Pass / Fail / N/A · note:

## 4 · Android rows

### A-MEM-2 — The after-number (this build)  (`imgurl` · switch: MediaOrigin, MediaKeep)

imgurl A-MEM-2: the same adb line as A-MEM-1.

1. Run this line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; powershell -ExecutionPolicy Bypass -File scripts\device\adb-walk.ps1 -Steps mem-home,mem-end,scroll-photos,open-seed,mem-photos -SeedIndex 50,51,52,55 -Repeats 5
   ```
   You should see: It ends with a RESULT line and prints the path of its summary.md.
2. Open that summary.md.
   You should see: **read rows** > 0 and **media thumbs** > 0 for k=55, else repeat. Write the folder name in the note.

Result: Pass / Fail / N/A · note:

### A-VIEW-2 — The viewer by hand, then the memory lines (this build)  (`imgurl` · switch: MediaOrigin, MediaKeep)

imgurl A-VIEW, by hand (the adb walk has no viewer step that works on the phone). The four numbers go into a file; you give only the count.

1. Force-stop Spixi with this line.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev
   ```
   You should see: It ends without an error.
2. Open Spixi on the phone by hand. Open the chat Seed 56. Tap the newest photo. Swipe through 10 photos. Close the viewer. Wait 10 seconds.
   You should see: The viewer showed each photo. There was no "This image could not be opened" toast.
3. Run this line. It writes the memory lines into a file in the transfer folder.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\imgurlfix-aview-2.txt"; adb -d shell dumpsys meminfo com.ixilabs.spixi.dev | findstr /c:"TOTAL PSS" /c:"Unknown" /c:"Native Heap" | Out-File $f; adb -d shell "dumpsys meminfo | grep -i sandboxed_process" | Out-File -Append $f; (Get-Content $f).Count
   ```
   You should see: A number of **4 or more**. Write the number in the note (the main chat reads the file imgurlfix-aview-2.txt).

Result: Pass / Fail / N/A · note:

### A-1 — Pictures, viewer, albums  (`imgurl` · switch: MediaOrigin, MediaKeep)

imgurl A-1: W-1, W-2, W-4 on the phone.

1. Open a chat with 10 or more local photos (sent or downloaded), or Seed 56. Scroll through them.
   You should see: Every tile shows its picture; no broken-picture icon; no tile stays empty.
2. Tap a photo; swipe to the next photo of an album and back; tap Save.
   You should see: The full picture shows; the page back shows the thumbnail, then the picture; no "This image could not be opened" toast; Save works.
3. Reply to a photo (long press › Reply); look at the reply strip; send; look at the quote in the bubble.
   You should see: The strip and the quote show the photo's picture (no broken icon).

Result: Pass / Fail / N/A · note:

### A-6 — Media links in the system log (optional)  (`imgurl` · switch: MediaOrigin)

imgurl A-6 (#46 r6 NIT). Chromium may log a failed subresource with its URL; a token there is already revoked and works in one WebView only.

1. After A-1, before A-4 (A-4 empties the log buffer), run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\imgurlfix-logcat-media.txt"; adb -d logcat -d | findstr spixi-media | Out-File $f; (Get-Content $f).Count
   ```
   You should see: A number. Write it in the note.

Result: Pass / Fail / N/A · note:

### A-2 — Send and receive  (`imgurl` · switch: MediaOrigin)

imgurl A-2.

1. Send 2 photos; let the contact send 2 photos (an album).
   You should see: Each shows its picture as it lands; the album keeps its shape.

Result: Pass / Fail / N/A · note:

### A-3 — Delete and offline  (`imgurl` · switch: MediaOrigin)

imgurl A-3.

1. Delete one photo message (Delete for me).
   You should see: The deleted row is gone.
2. Turn airplane mode on. Open the chat again. Open the viewer on a photo. Turn airplane mode off.
   You should see: Offline, the pictures and the viewer still show (they are local); no broken icon.

Result: Pass / Fail / N/A · note:

### A-4 — Trim: BACKGROUND  (`imgurl` · switch: TrimHook)

imgurl A-4. The [TRIM] lines go into a file; you give only the count.

1. Run this line first: it empties the log buffer, so an older trim line cannot count.
   ```
   adb -d logcat -c
   ```
   You should see: It ends without an error.
2. Open Account, go back (it parks). Press Home. Wait 1 minute. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\imgurlfix-trim-a4.txt"; adb -d logcat -d | findstr /c:"[TRIM]" | Out-File $f; (Get-Content $f | Select-String "level=40 spare=[01] parked=1").Count
   ```
   You should see: A number of **1 or more** (a line [TRIM] level=40 spare=0 or 1 parked=1). If it is 0: do step 3, then this step again.
3. Only if step 2 gave 0: run this line, then step 2 again.
   ```
   adb -d shell am send-trim-memory com.ixilabs.spixi.dev BACKGROUND
   ```
   You should see: It ends without an error.
4. Open Spixi again. Open Account.
   You should see: Account opens and works. Write the count of step 2 in the note.

Result: Pass / Fail / N/A · note:

### A-5 — Trim: UI_HIDDEN  (`imgurl` · switch: TrimHook)

imgurl A-5.

1. Run this line.
   ```
   adb -d logcat -c
   ```
   You should see: It ends without an error.
2. On the phone: go to the chats list, then press Home. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\imgurlfix-trim-a5.txt"; adb -d logcat -d | findstr /c:"[TRIM]" | Out-File $f; (Get-Content $f | Select-String "level=20 spare=0 parked=0").Count
   ```
   You should see: A number of **1 or more**; nothing else changes. Write the number in the note.

Result: Pass / Fail / N/A · note:

### A-BUILD — Is this the new build? (QR 2: 1e5)  (`fixb6 item 1` · switch: QrAmountStrict)

This QR holds the amount text 1e5. Only this build says the sentence. The QR codes need the address of card F-4 (Windows part).

1. On the phone: Home › the **scan** button. Scan **QR 2** below from this screen.
   QR: `(address):send:1e5`
   You should see: The send page opens with your Windows account as the recipient, the keypad shows **no amount**, and under it: **This QR code’s amount could not be read. Enter the amount yourself.**
2. Close the send page (back).
   You should see: Nothing was sent.

Result: Pass / Fail / N/A · note:

### A-1 — A plain amount: 12.5 fills 12.5, and the confirm shows 12.5  (`fixb6 item 1` · switch: QrAmountStrict)

The walk sends NO IXI: end at Cancel on the confirm.

1. Home › scan. Scan **QR 1**.
   QR: `(address):send:12.5`
   You should see: The send page shows **12.5** on the keypad and no sentence.
2. Tap **Review**.
   You should see: The review sheet shows **12.5 IXI**.
3. Tap **Send**.
   You should see: The phone's own confirm (with the password or the fingerprint) shows **12.5 IXI**. Tap **Cancel**.
4. Back out of the send page.
   You should see: Nothing was sent (the wallet balance is the same).

Result: Pass / Fail / N/A · note:

### A-2 — The same from the send page’s own scanner  (`fixb6 item 1` · switch: QrAmountStrict)

The other scan path (Wallet › Send › scan).

1. Wallet › **Send** › the scan button of the address field. Scan **QR 1** again.
   QR: `(address):send:12.5`
   You should see: The keypad shows **12.5**.
2. Scan **QR 3** with the same scanner (Send › scan).
   QR: `(address):send:-5`
   You should see: The keypad shows **no amount** and the sentence. Back out; nothing was sent.

Result: Pass / Fail / N/A · note:

### A-3 — Texts that are not a plain amount → no amount and the sentence  (`fixb6 item 1` · switch: QrAmountStrict)

Scan each from Home › scan; back out after each.

1. Scan **QR 4** (the text "5 IXI").
   QR: `(address):send:5 IXI`
   You should see: No amount; the sentence.
2. Scan **QR 5** (an empty amount).
   QR: `(address):send:`
   You should see: No amount; the sentence.
3. Scan **QR 6** (a 30-digit amount).
   QR: `(address):send:123456789012345678901234567890`
   You should see: No amount; the sentence.
4. Scan **QR 3** (the text "-5") from Home › scan.
   QR: `(address):send:-5`
   You should see: No amount; the sentence.

Result: Pass / Fail / N/A · note:

### A-4 — Known contact from a scanned contact QR → the photo  (`fixb6 item 2` · switch: KnownContactPhoto)

Only if your Windows account is a contact on the phone and shows a photo there; else N/A.

1. Home › scan. Scan **QR 7** (your Windows address, no amount).
   QR: `(address)`
   You should see: The Add contact page opens with the card **Already in your contacts** and the **photo** of that contact (the same as its row in Contacts). Not a contact or no photo: **N/A**, with a note.
2. Back.
   You should see: Nothing was added.

Result: Pass / Fail / N/A · note:

### MT-2 — The seed: Seed 56 has its photos  (`memtour` · switch: none)

The run of 2026-11-26 had empty seed chats. A-SEED of this walk seeded the phone ONCE (the seed button once, #1977 (2)): do not press it again here; only look.

1. Only if A-SEED was NOT done in this walk: on the phone, Account › About › the dev card › press "Seed 50 · heavy" ONCE and wait until the card sentence changes. Else skip this step.
   You should see: The card sentence names the seeded chats (for example "… added, …"), or you skipped the step because A-SEED seeded the phone.
2. Go back to Chats. Open "Seed 56 Maja Debeljak".
   You should see: The chat shows photos (thumbnails, not empty boxes).
3. Go back to Chats.
   You should see: Chats is in front.

Result: Pass / Fail / N/A · note:

### MT-3 — The tour, once, no switches  (`memtour` · switch: none)

About 16 minutes. The phone stays on USB with the screen on. Do not touch the phone or the PC mouse on the phone window while it runs. The script opens 30 seed chats, the photo chat (10 photo opens), sends the app to the background for about 1.5 minutes, and brings it back. The console output also goes into a file (memtour-console.txt in the transfer folder).

1. Run the tour line.
   ```
   New-Item -ItemType Directory -Force "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer" | Out-Null; powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk.ps1" -Steps mem-tour 2>&1 | Tee-Object -FilePath "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\memtour-console.txt"
   ```
   You should see: Lines **[mem-tour s0] ok, 3 reads** … **[mem-tour s5] ok, 3 reads**, then **[mem-tour] ok**, and at the end the parser's line that names summary.md. A stop line: write its first words in the note (the whole output is in memtour-console.txt).

Result: Pass / Fail / N/A · note:

### MT-4 — Is the tour VALID?  (`memtour` · switch: none)

1. Run this line. It prints the verdict and the gate rows of the newest walk run.
   ```
   $run = (Get-ChildItem "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\adbwalk" -Directory | Where-Object { $_.Name -match '^[0-9]{8}-[0-9]{4}' } | Sort-Object Name | Select-Object -Last 1).FullName; $run; Select-String -Path (Join-Path $run 'summary.md') -Pattern '^RESULT','^Tour:','chat opens','read rows','media thumbs','page requests','viewer opens' | ForEach-Object { $_.Line }
   ```
   You should see: **Tour: VALID**, and the rows **chat opens** 30, **read rows** above 0, **media thumbs** above 0, **page requests** 1 or more, **viewer opens** 10. **Tour: NOT VALID — …**: copy the line into the note (it names the reason; "viewer" → card MT-5).

Result: Pass / Fail / N/A · note:

### MT-5 — Only if MT-4 named the viewer: a tap point for the photo  (`memtour` · switch: none)

N/A when MT-4 passed. The tour taps the photo at the point taps.photoTile of the device map (calibrated on the image chats). If that point is not on a photo of Seed 56 at its top, the viewer does not open and the tour is NOT VALID. The map then needs its own point taps.memPhotoTile.

1. On the phone: Settings › Developer options › turn on "Pointer location".
   You should see: A line of numbers at the top of the screen.
2. Open Seed 56. Fling up until the oldest message shows (the top). Put a finger on a photo near the middle of the screen. Write down X and Y from the top line. Lift the finger WITHOUT a tap (slide off the photo).
   You should see: Two numbers X and Y in your note.
3. Turn "Pointer location" off. Go back to Chats.
   You should see: The top line is gone.
4. Open the device map in Notepad. After the line **"photoTile": { "x": 450, "y": 1560 },** add the line **"memPhotoTile": { "x": 450, "y": 1560 },** with YOUR two numbers in place of 450 and 1560. Save.
   ```
   notepad "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\a52s.json"
   ```
   You should see: The file is saved. (This is a local change: tell the main chat the two numbers.)
5. Do MT-3 and MT-4 again.
   You should see: MT-4 says **Tour: VALID**.

Result: Pass / Fail / N/A · note:

### MT-6 — Where the files are  (`memtour` · switch: none)

1. Run this line. It copies the two summaries of the newest walk run to the transfer folder.
   ```
   $run = (Get-ChildItem "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\adbwalk" -Directory | Where-Object { $_.Name -match '^[0-9]{8}-[0-9]{4}' } | Sort-Object Name | Select-Object -Last 1).FullName; $t = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $t | Out-Null; Copy-Item (Join-Path $run 'summary.md') (Join-Path $t 'memtour-summary.md'); Copy-Item (Join-Path $run 'summary.csv') (Join-Path $t 'memtour-summary.csv'); $run
   ```
   You should see: It prints the run folder. _transfer holds **memtour-summary.md** and **memtour-summary.csv**. Write the run folder name into the note.

Result: Pass / Fail / N/A · note:

### MT-H — The 10-minute hand test (optional; any build; an app that has run for hours)  (`memtour` · switch: none)

The test of claude/memory-research-2026-11-28.md § 3 (H2 → H1 → H4 → H3) with the SAME reads and the SAME parser as the tour, so today's numbers can be compared with a tour later. Do it on an AGED process (the app ran ≥ 3 h in normal use), Chats in front, the camera permission granted. Keep ONE PowerShell window open from step 1 to the end ($p and $d live in it). The "GC door": on the CURRENT build (no [P1] mem line) = on the phone Contacts → Add → Scan, wait 3 s, BACK, wait 15 s; on the build of this batch = step 2's door line.

1. Run the set-up line. It makes the hand folder and prints the app pid, its age and the count of stream connections (a count only).
   ```
   $p = (adb -d shell pidof com.ixilabs.spixi.dev).Trim(); $d = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\adbwalk\hand-" + (Get-Date -Format yyyyMMdd-HHmm); New-Item -ItemType Directory -Force $d | Out-Null; function R($n) { adb -d shell dumpsys meminfo $p | Out-File -Encoding utf8 (Join-Path $d ("meminfo-hand-" + $n + "-app.txt")) }; $p; adb -d shell ps -o ETIME -p $p; (adb -d logcat -d | Select-String -SimpleMatch "Attempting to add new stream node").Count
   ```
   You should see: A pid, an age (ELAPSED), and a number. Write the age and the number into the note.
2. Do NOT run this line now. It is the GC door of the build of this batch: copy it each time a later step says "Do the GC door" (on the current build use the Scan door by hand instead).
   ```
   adb -d shell am start -n com.ixilabs.spixi.dev/crc64e0b33a801f5f9986.MainActivity --es memtag s5 --es gc 1; Start-Sleep 15
   ```
   You should see: (when you run it at a door) the app stays on Chats; the line returns after 15 s.
3. Three reads 30 s apart (R0). Run this line.
   ```
   R r0a; Start-Sleep 30; R r0b; Start-Sleep 30; R r0c
   ```
   You should see: The line returns after about 1 minute. Now do the GC door (step 2's line, or the Scan door by hand).
4. A read (R1), 5 minutes, a read (R1b). Run this line.
   ```
   R r1; Start-Sleep 300; R r1b
   ```
   You should see: The line returns after about 5 minutes.
5. Wi-Fi off 30 s, on 60 s. Run this line.
   ```
   adb -d shell svc wifi disable; Start-Sleep 30; adb -d shell svc wifi enable; Start-Sleep 60
   ```
   You should see: Wi-Fi is on again. Do the GC door.
6. A read (R2). Run this line.
   ```
   R r2
   ```
   You should see: The line returns.
7. The trim in the foreground, a read (R3). Run this line.
   ```
   adb -d shell am send-trim-memory com.ixilabs.spixi.dev RUNNING_LOW; Start-Sleep 10; R r3
   ```
   You should see: The line returns. Do the GC door.
8. A read (R4). Run this line.
   ```
   R r4
   ```
   You should see: The line returns.
9. A fresh start, 60 s. Run this line.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d shell am start -W -n com.ixilabs.spixi.dev/crc64e0b33a801f5f9986.MainActivity; Start-Sleep 60; $p = (adb -d shell pidof com.ixilabs.spixi.dev).Trim(); $p
   ```
   You should see: A NEW pid. Unlock the app if it asks; Chats in front. Do the GC door.
10. A read (R5). Run this line.
    ```
    R r5
    ```
    You should see: The line returns.
11. The parser (the same rows as the tour, one per read), then the copy to the transfer folder. Run this line.
    ```
    powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk-parse.ps1" -RunDir $d -Hand; $t = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $t | Out-Null; Copy-Item (Join-Path $d 'summary.md') (Join-Path $t 'memhand-summary.md'); $d
    ```
    You should see: _transfer holds **memhand-summary.md** with rows mem-hand r0a … mem-hand r5. If R1 shows no drop of Unknown Pss against R0, the door did not fire: write that into the note.

Result: Pass / Fail / N/A · note:

### V-0 run 1 — P0 #1160: no message lost (run 1 of 5)  (`m013` · switch: none)

Item m013 "P0 fix: message loss on chat open" (#1160; its device proof is still owed). The row V-0 of docs/walk-artifact-session5b-win-android.html (Android receiver), one card per run (docs/office-walk-sheet-v1.md has the iPhone-receiver form of the same row). The sender is the legacy-iOS peer (your iPhone with the store app). The receiver is this phone with the train build.

1. Put Spixi on the phone in the background (press Home). Do not close it.
   You should see: The home screen of the phone shows; Spixi still runs in the background.
2. On the legacy-iOS peer (the old app), send two messages to your phone account quickly, one after the other: **test 1** and **test 2**.
   You should see: Both notifications arrive on the phone.
3. Tap the SECOND notification. Look at the chat.
   You should see: **Both** messages show in the chat.
4. Go back to Chats. Open the chat again.
   You should see: Both messages are shown, also after the reopen.

Result: Pass / Fail / N/A · note:

### V-0 run 2 — P0 #1160: no message lost (run 2 of 5)  (`m013` · switch: none)

Item m013 "P0 fix: message loss on chat open" (#1160; its device proof is still owed). The row V-0 of docs/walk-artifact-session5b-win-android.html (Android receiver), one card per run (docs/office-walk-sheet-v1.md has the iPhone-receiver form of the same row). The sender is the legacy-iOS peer (your iPhone with the store app). The receiver is this phone with the train build.

1. Put Spixi on the phone in the background (press Home). Do not close it.
   You should see: The home screen of the phone shows; Spixi still runs in the background.
2. On the legacy-iOS peer (the old app), send two messages to your phone account quickly, one after the other: **test 3** and **test 4**.
   You should see: Both notifications arrive on the phone.
3. Tap the SECOND notification. Look at the chat.
   You should see: **Both** messages show in the chat.
4. Go back to Chats. Open the chat again.
   You should see: Both messages are shown, also after the reopen.

Result: Pass / Fail / N/A · note:

### V-0 run 3 — P0 #1160: no message lost (run 3 of 5)  (`m013` · switch: none)

Item m013 "P0 fix: message loss on chat open" (#1160; its device proof is still owed). The row V-0 of docs/walk-artifact-session5b-win-android.html (Android receiver), one card per run (docs/office-walk-sheet-v1.md has the iPhone-receiver form of the same row). The sender is the legacy-iOS peer (your iPhone with the store app). The receiver is this phone with the train build.

1. Put Spixi on the phone in the background (press Home). Do not close it.
   You should see: The home screen of the phone shows; Spixi still runs in the background.
2. On the legacy-iOS peer (the old app), send two messages to your phone account quickly, one after the other: **test 5** and **test 6**.
   You should see: Both notifications arrive on the phone.
3. Tap the SECOND notification. Look at the chat.
   You should see: **Both** messages show in the chat.
4. Go back to Chats. Open the chat again.
   You should see: Both messages are shown, also after the reopen.

Result: Pass / Fail / N/A · note:

### V-0 run 4 — P0 #1160: no message lost (run 4 of 5)  (`m013` · switch: none)

Item m013 "P0 fix: message loss on chat open" (#1160; its device proof is still owed). The row V-0 of docs/walk-artifact-session5b-win-android.html (Android receiver), one card per run (docs/office-walk-sheet-v1.md has the iPhone-receiver form of the same row). The sender is the legacy-iOS peer (your iPhone with the store app). The receiver is this phone with the train build.

1. Put Spixi on the phone in the background (press Home). Do not close it.
   You should see: The home screen of the phone shows; Spixi still runs in the background.
2. On the legacy-iOS peer (the old app), send two messages to your phone account quickly, one after the other: **test 7** and **test 8**.
   You should see: Both notifications arrive on the phone.
3. Tap the SECOND notification. Look at the chat.
   You should see: **Both** messages show in the chat.
4. Go back to Chats. Open the chat again.
   You should see: Both messages are shown, also after the reopen.

Result: Pass / Fail / N/A · note:

### V-0 run 5 — P0 #1160: no message lost (run 5 of 5)  (`m013` · switch: none)

Item m013 "P0 fix: message loss on chat open" (#1160; its device proof is still owed). The row V-0 of docs/walk-artifact-session5b-win-android.html (Android receiver), one card per run (docs/office-walk-sheet-v1.md has the iPhone-receiver form of the same row). The sender is the legacy-iOS peer (your iPhone with the store app). The receiver is this phone with the train build.

1. Put Spixi on the phone in the background (press Home). Do not close it.
   You should see: The home screen of the phone shows; Spixi still runs in the background.
2. On the legacy-iOS peer (the old app), send two messages to your phone account quickly, one after the other: **test 9** and **test 10**.
   You should see: Both notifications arrive on the phone.
3. Tap the SECOND notification. Look at the chat.
   You should see: **Both** messages show in the chat.
4. Go back to Chats. Open the chat again.
   You should see: Both messages are shown, also after the reopen.
5. Run this line. It writes any [P0] lines of the phone log into a file (the row asks for them; never paste log lines into the note).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\m013-v0-p0.txt"; adb -d logcat -d | findstr /c:"[P0]" | Out-File $f; (Get-Content $f).Count
   ```
   You should see: A number (0 is information, not a fail). Write it in the note; the main chat reads the file m013-v0-p0.txt.

Result: Pass / Fail / N/A · note:

### V-0-NEW — P0 with a new-app sender (× 1)  (`m013` · switch: none)

Item m013, the row V-0-NEW: the same, the sender is the new app (Spixi on Windows, the train build of S-3).

1. Put Spixi on the phone in the background (press Home). Do not close it.
   You should see: The home screen of the phone shows; Spixi still runs in the background.
2. On Windows (Ctrl+F5), open the chat with your phone account and send two messages quickly: **test 11** and **test 12**.
   You should see: Both notifications arrive on the phone.
3. Tap the SECOND notification. Look at the chat.
   You should see: **Both** messages show.
4. Go back to Chats. Open the chat again.
   You should see: Both messages are shown, also after the reopen.

Result: Pass / Fail / N/A · note:

### A-END — App lock Off, Developer mode as before  (`imgurl` · switch: none)

imgurl A-END (the last Android card: after the memtour and m013 cards).

1. App lock Off; Developer mode as before.
   You should see: Both are as before.
2. Only if Spixi\bin\x64 was wiped anyway (else mark N/A): build Windows (Ctrl+F5), start once, close Spixi. Then run this line: it puts the page store copy of S-4 back.
   ```
   $wv = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2\EBWebView"; $bk = (Get-ChildItem "$env:USERPROFILE\Documents" -Directory -Filter "Spixi-webview-copy-train3-*" | Sort-Object Name | Select-Object -Last 1).FullName; if (-not $bk) { throw 'no copy of the page store' }; $bk; if (Test-Path $wv) { Remove-Item -Recurse -Force $wv -ErrorAction Stop }; Copy-Item -Recurse $bk $wv -ErrorAction Stop; Test-Path (Join-Path $wv 'Default')
   ```
   You should see: It prints the path of the copy, then **True**. If Remove-Item fails: close every msedgewebview2 process (Task Manager) and run the line again.

Result: Pass / Fail / N/A · note:

## 5 · Apple (later)

### I-1 / M-1 — Pictures on the iPhone and the Mac (later)  (`imgurl` · switch: MediaOrigin)

Owed to the Apple phase (not in this walk). A wipe of obj/bin, then a plain build. The scheme handler of imgurlfix's census row is in every shell WebView there (#2122).

1. Do W-1, W-2, W-3 and W-4 (imgurl) on the iPhone and on the Mac.
   You should see: As on Windows; ixian.log has no "Content blocking: … did not compile" line; the scan page and a mini app work as before.

Result: Pass / Fail / N/A · note:

### I-2 / M-2 — The keeper on WebKit (later)  (`imgurl` · switch: MediaKeep)

Owed to the Apple phase.

1. During W-3's five texts, watch the tiles, the quote tile and the reply strip.
   You should see: No tile blinks empty (the keeper's proof on WebKit; the Chromium lab could not show it).

Result: Pass / Fail / N/A · note:

### Mac (fixb6) — The Mac rows of fixb6 (later)  (`fixb6 items 1, 2` · switch: QrAmountStrict, KnownContactPhoto)

The "Apple walk (later)" list of docs/walk-fixb6.md, the Mac line.

1. Mac (Catalyst): fixb6 item 1 — Home › scan of QR 1 (if the Mac has a camera).
   QR: `(address):send:12.5`
   You should see: As on Android (fixb6 A-1): 12.5.
2. Then QR 2.
   QR: `(address):send:1e5`
   You should see: As on Android (fixb6 A-BUILD): no amount and the sentence.
3. Item 2 — Add contact › Enter address of a contact with a photo (the desktop pane form).
   You should see: The photo; a Seed contact → initials.

Result: Pass / Fail / N/A · note:

### iPhone (fixb6) — The iPhone rows of fixb6 (later)  (`fixb6 items 1, 2` · switch: QrAmountStrict, KnownContactPhoto)

The "Apple walk (later)" list of docs/walk-fixb6.md, the iPhone line.

1. iPhone: item 1 — QR 1 (12.5 → confirm 12.5 → Cancel).
   QR: `(address):send:12.5`
   You should see: The confirm shows 12.5 IXI; Cancel; nothing was sent.
2. QR 2 … QR 6 (the codes on the fixb6 Android cards A-BUILD, A-2, A-3).
   You should see: No amount, the sentence; VoiceOver reads the sentence.
3. Item 2 — QR 7.
   QR: `(address)`
   You should see: The card shows the photo.

Result: Pass / Fail / N/A · note:
