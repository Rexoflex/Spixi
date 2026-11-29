# Walk imgurlfix — imgurl on the new base (train 1 + train 2), with its memory before / after

Session `imgurlfix` (DECISIONS #2122–#2126; the prompt `claude/session-imgurlfix-prompt.md` and its re-run). ONE build per platform from the branch `work/imgurl`; ONE walk sitting. The same rows are on the page "Spixi walk — imgurl on the new base" (https://claude.ai/artifact/K5JW57bXjZhEkCLG8LxoMy) (one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

The rows of `docs/walk-imgurl.md`, copied whole (each Do text split into numbered steps, each Pass text kept; each card names its batch and its switch). The changes: the set-up F-0 … F-3 (the cards T-0 … T-3 of `docs/walk-train2.md` are the model; the page store is copied after the first start, so imgurl's S-2 / S-4 are gone and F-2 sets "Load pictures and GIFs" back by hand); the base build of the before-number is `e3d69266` (the base of this pull request, #2052) instead of `ae7b8303`; the seed check A-SEED (one press, #1977 (2)); every log line that the walk needs goes into a FILE in `Claude outputs\_transfer\` and the card asks for the count it prints; W-5 carries the URL by the DevTools clipboard (no command with a placeholder); the A-VIEW row is two cards (A-VIEW-1 after A-MEM-1, A-VIEW-2 after A-MEM-2); every card that installs says "open Spixi on the phone by hand".

★ L149 — your test account and its data stay. Copy the data folder first. **Never** Delete account, never `adb uninstall`, never `pm clear`. The walk sends no IXI. ★ Windows = Ctrl+F5 (#1844 (1)), never `dotnet build` (#663). A number counts only with `read rows` > 0 and `media thumbs` > 0; one sample per memory step; a change under about 30 MB is noise.

## Windows (set-up F-0 … F-3, then the rows of `docs/walk-imgurl.md` Part 1)

### F-0 — Get the branch work/imgurl  (`imgurlfix` · switch: none)

L149: your test account and its data stay. Never Delete account, never adb uninstall, never pm clear. The walk sends no IXI.

1. Run the first line. No changed file may show; else save it first.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: ## and the current branch, with no changed file listed.
2. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
   ```
   You should see: It ends without an error.
3. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/imgurl
   ```
   You should see: Switched to branch 'work/imgurl' (or: already on it).
4. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/imgurl
   ```
   You should see: The two hashes are **equal** (the build is the pushed head of work/imgurl).

Result: Pass / Fail / N/A · note:

### F-1 — Copy the data folder (before the wipe)  (`imgurlfix` · switch: none)

L149. The copy holds your wallet: it stays on this PC.

1. Close Spixi. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-imgurlfix-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder Spixi-copy-imgurlfix-… is in Documents.

Result: Pass / Fail / N/A · note:

### F-2 — The Windows build (wipe, then Ctrl+F5)  (`imgurlfix` · switch: none)

C# and the chat html changed: wipe, then Ctrl+F5. Never dotnet build for Windows (#663). The wipe empties the page store: pins, drafts and the switch "Load pictures and GIFs" show their defaults once.

1. Close Visual Studio. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; Remove-Item -Recurse -Force Spixi\bin, Spixi\obj
   ```
   You should see: It ends without an error.
2. Open SPIXI.sln, select the Debug configuration and the Windows target. Press Ctrl+F5.
   You should see: Spixi starts with your test account. A build error: paste it in the main chat (the first Windows compile on the PC of the imgurl files).
3. Go to Account › Privacy. Set "Load pictures and GIFs" as it was before the wipe.
   You should see: The switch is as you had it.
4. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### F-3 — Copy the page store (Spixi closed)  (`imgurlfix` · switch: none)

The page store of the new build, after its first start: a copy for later.

1. Run this line.
   ```
   $wv = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2\EBWebView"; $bk = "$env:USERPROFILE\Documents\Spixi-webview-copy-imgurlfix-" + (Get-Date -Format yyyyMMdd-HHmm); Copy-Item -Recurse $wv $bk -ErrorAction Stop; $bk
   ```
   You should see: It prints the path of the copy.

Result: Pass / Fail / N/A · note:

### W-BUILD — Is this the new build?  (`imgurl` · switch: MediaOrigin, MediaKeep, TrimHook)

Only this build writes the [FLAGS] imgurl line. The line goes into a file; you give only the count.

1. Start Spixi with Ctrl+F5. Open a chat with photos.
   You should see: Spixi opens with your test account.
2. Run this line. It writes the [FLAGS] imgurl lines of the log into a file in the transfer folder.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $f = "$T\imgurlfix-win-flags.txt"; Select-String -Path "$env:USERPROFILE\Documents\Spixi\ixian.log" -SimpleMatch "[FLAGS] imgurl mediaorigin=1 mediakeep=1 trimhook=1" | Out-File $f; (Get-Content $f | Select-String "mediaorigin=1").Count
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
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $f = "$T\imgurlfix-win-dns.txt"; ipconfig /displaydns | Select-String spixi-media | Out-File $f; (Get-Content $f | Select-String spixi-media).Count
   ```
   You should see: The number **0** (nothing found).

Result: Pass / Fail / N/A · note:

### W-END — Developer mode as before  (`imgurl` · switch: none)

imgurl W-END.

1. Set Developer mode as it was before W-5.
   You should see: Developer mode is as before.

Result: Pass / Fail / N/A · note:

## Android (dev Release build on the Galaxy A52s; `docs/walk-imgurl.md` Part 2)

### A-0 — Save the backup, App lock Off  (`imgurl` · switch: none)

L149: never Delete account, never adb uninstall, never pm clear. The Android rows END with App lock Off (the adb walk needs it).

1. On the phone: Account › Backup › save the backup file.
   You should see: The backup file is saved.
2. Account › Privacy: App lock Off.
   You should see: App lock is Off.

Result: Pass / Fail / N/A · note:

### A-BUILD-BASE — The base build on the phone (for the before-number)  (`imgurl` · switch: none (the old path))

The switches have no door in this build, so the before-number is taken on the build of the base: redesign/frontend @ e3d69266, the base of this pull request (#2052; docs/walk-imgurl.md named ae7b8303, the base at that time). Keep Spixi\bin\x64 (the Windows page store).

1. Run this line (it wipes ONLY the Android build folders).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; Remove-Item -Recurse -Force Spixi\bin\Release\net10.0-android, Spixi\obj
   ```
   You should see: It ends without an error.
2. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch --detach e3d69266
   ```
   You should see: HEAD is now at e3d69266 Merge pull request #32 …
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
   adb shell am force-stop com.ixilabs.spixi.dev
   ```
   You should see: It ends without an error.
2. Open Spixi on the phone by hand. Open the chat Seed 56. Tap the newest photo. Swipe through 10 photos. Close the viewer. Wait 10 seconds.
   You should see: The viewer showed each photo. There was no "This image could not be opened" toast.
3. Run this line. It writes the memory lines into a file in the transfer folder.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $f = "$T\imgurlfix-aview-1.txt"; adb shell dumpsys meminfo com.ixilabs.spixi.dev | findstr /c:"TOTAL PSS" /c:"Unknown" /c:"Native Heap" | Out-File $f; adb shell "dumpsys meminfo | grep -i sandboxed_process" | Out-File -Append $f; (Get-Content $f).Count
   ```
   You should see: A number of **4 or more**. Write the number in the note (the main chat reads the file imgurlfix-aview-1.txt).

Result: Pass / Fail / N/A · note:

### A-BUILD — This build on the phone  (`imgurl` · switch: MediaOrigin, MediaKeep, TrimHook)

The data stays (adb install -r). This is the FIRST compile of the Android C# of imgurl: a build error is this batch's bug — paste it.

1. Run this line (it wipes ONLY the Android build folders).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; Remove-Item -Recurse -Force Spixi\bin\Release\net10.0-android, Spixi\obj
   ```
   You should see: It ends without an error.
2. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/imgurl
   ```
   You should see: Switched to branch 'work/imgurl'.
3. Run the build line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true
   ```
   You should see: The end of the output says **0 Error(s)**.
4. Run the install line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.
5. Open Spixi on the phone by hand (adb install does not start it). Open a chat with photos. Account › Developer › the log. Search for [FLAGS] imgurl.
   You should see: The log has the line **[FLAGS] imgurl mediaorigin=1 mediakeep=1 trimhook=1**.

Result: Pass / Fail / N/A · note:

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
   adb shell am force-stop com.ixilabs.spixi.dev
   ```
   You should see: It ends without an error.
2. Open Spixi on the phone by hand. Open the chat Seed 56. Tap the newest photo. Swipe through 10 photos. Close the viewer. Wait 10 seconds.
   You should see: The viewer showed each photo. There was no "This image could not be opened" toast.
3. Run this line. It writes the memory lines into a file in the transfer folder.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $f = "$T\imgurlfix-aview-2.txt"; adb shell dumpsys meminfo com.ixilabs.spixi.dev | findstr /c:"TOTAL PSS" /c:"Unknown" /c:"Native Heap" | Out-File $f; adb shell "dumpsys meminfo | grep -i sandboxed_process" | Out-File -Append $f; (Get-Content $f).Count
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
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $f = "$T\imgurlfix-logcat-media.txt"; adb logcat -d | findstr spixi-media | Out-File $f; (Get-Content $f).Count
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
   adb logcat -c
   ```
   You should see: It ends without an error.
2. Open Account, go back (it parks). Press Home. Wait 1 minute. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $f = "$T\imgurlfix-trim-a4.txt"; adb logcat -d | findstr /c:"[TRIM]" | Out-File $f; (Get-Content $f | Select-String "level=40 spare=[01] parked=1").Count
   ```
   You should see: A number of **1 or more** (a line [TRIM] level=40 spare=0 or 1 parked=1). If it is 0: do step 3, then this step again.
3. Only if step 2 gave 0: run this line, then step 2 again.
   ```
   adb shell am send-trim-memory com.ixilabs.spixi.dev BACKGROUND
   ```
   You should see: It ends without an error.
4. Open Spixi again. Open Account.
   You should see: Account opens and works. Write the count of step 2 in the note.

Result: Pass / Fail / N/A · note:

### A-5 — Trim: UI_HIDDEN  (`imgurl` · switch: TrimHook)

imgurl A-5.

1. Run this line.
   ```
   adb logcat -c
   ```
   You should see: It ends without an error.
2. On the phone: go to the chats list, then press Home. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $f = "$T\imgurlfix-trim-a5.txt"; adb logcat -d | findstr /c:"[TRIM]" | Out-File $f; (Get-Content $f | Select-String "level=20 spare=0 parked=0").Count
   ```
   You should see: A number of **1 or more**; nothing else changes. Write the number in the note.

Result: Pass / Fail / N/A · note:

### A-END — App lock Off, Developer mode as before  (`imgurl` · switch: none)

imgurl A-END.

1. App lock Off; Developer mode as before.
   You should see: Both are as before.
2. Only if Spixi\bin\x64 was wiped anyway (else mark N/A): build Windows (Ctrl+F5), start once, close Spixi. Then run this line: it puts the page store copy of F-3 back.
   ```
   $wv = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2\EBWebView"; $bk = (Get-ChildItem "$env:USERPROFILE\Documents" -Directory -Filter "Spixi-webview-copy-imgurlfix-*" | Sort-Object Name | Select-Object -Last 1).FullName; if (-not $bk) { throw 'no copy of the page store' }; $bk; if (Test-Path $wv) { Remove-Item -Recurse -Force $wv -ErrorAction Stop }; Copy-Item -Recurse $bk $wv -ErrorAction Stop; Test-Path (Join-Path $wv 'Default')
   ```
   You should see: It prints the path of the copy, then **True**. If Remove-Item fails: close every msedgewebview2 process (Task Manager) and run the line again.

Result: Pass / Fail / N/A · note:

## Apple walk (later) — the Mac and iPhone rows of imgurl

### I-1 / M-1 — Pictures on the iPhone and the Mac (later)  (`imgurl` · switch: MediaOrigin)

Owed to the Apple phase (not in this walk). A wipe of obj/bin, then a plain build. The scheme handler of imgurlfix's census row is in every shell WebView there (#2122).

1. Do W-1, W-2, W-3 and W-4 on the iPhone and on the Mac.
   You should see: As on Windows; ixian.log has no "Content blocking: … did not compile" line; the scan page and a mini app work as before.

Result: Pass / Fail / N/A · note:

### I-2 / M-2 — The keeper on WebKit (later)  (`imgurl` · switch: MediaKeep)

Owed to the Apple phase.

1. During W-3's five texts, watch the tiles, the quote tile and the reply strip.
   You should see: No tile blinks empty (the keeper's proof on WebKit; the Chromium lab could not show it).

Result: Pass / Fail / N/A · note:

