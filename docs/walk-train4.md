# Walk — merge train 4 (s1devfiles, s1leanmedia, memlean, winstore, mediagate)

The same cards are the page "Spixi walk — train 4" (https://claude.ai/artifact/4SYUkqadHcGVPhsoHdAcHf; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

Merge train 4 (`work/train4`): the batches s1devfiles, s1leanmedia, memlean, winstore and mediagate in one branch on `redesign/frontend` @ `135f2127`, with tourfix as its first merge (tourfix has its own pull request 37 and is walked, WALK #2171: no tourfix card here); one build per platform, one walk sitting. Each card names its batch and its switch, so a failed card can be answered by "switch off". The batches of one train may be unwalked together (ruling 1979 (2)). Time: set-up about 20 minutes, Windows about 70, the Android build about 20, the Android rows about 75 — about 3 hours in all (the Apple part is later).

★ L149 — your test account and its data stay. Copy the data folder first (T4-COPY). **Never** Delete account on the test account, never `adb uninstall`, never `pm clear`; every install is `adb -d install -r` of `com.ixilabs.spixi.dev`; the store-flag APK of s1devfiles A-3 is built and read, NEVER installed. The walk sends no IXI. ★ Windows = Ctrl+F5 (#1844 (1)), never `dotnet build` for a run (#663; the one Windows `dotnet build` of s1devfiles W-1 is a compile proof, never started). `adb install` does not start the app: open Spixi on the phone by hand. Every log read reads the WHOLE log of its run; an extract goes only to a file in `Claude outputs\_transfer\`, and the card asks only for the count it prints (never the clipboard, never the note). Press the seed button ONCE at most (T4-SEED).

In the rows: "S-1" = T4-COPY with T4-OFF (its note) · "S-2" = T4-BRANCH · "S-3" = T4-WIN · "card M-2" and the tourfix scripts = T4-BRANCH step 6 (this branch holds tourfix) · "A-0" / "L-0" / "M-0" = T4-A0 · "L-SEED" / "A-SEED" = T4-SEED.

Made only from the rows of docs/walk-s1devfiles.md, docs/walk-s1leanmedia.md, docs/walk-memlean.md, docs/walk-winstore.md and docs/walk-mediagate.md, each row copied whole with its id (not docs/walk-tourfix.md: WALK #2171). The changes: (1) the set-up and build rows of the five sheets are ONE set-up of the train: T4-COPY = s1devfiles S-1 + mediagate S-1 step 3 + winstore S-1 steps 2–5 (the copies FIRST; the data-folder, WebView2 and old-store copies are named train4) · T4-OFF = mediagate S-1 steps 1–2 + winstore S-1 step 1 · T4-BRANCH = s1devfiles S-2 + mediagate S-2 + winstore S-2 + memlean M-1 + M-2 (step 1 only: this branch holds tourfix) + s1leanmedia L-BUILD steps 1–4 · T4-WIN = mediagate S-3 + winstore S-3 steps 1, 2, 4 + memlean W-BUILD step 1 · T4-A0 = s1leanmedia L-0 + mediagate A-0 + memlean M-0 · T4-ABUILD = s1devfiles A-1 steps 1–3 (its build file is named train4-android-dev-build.txt) + s1leanmedia L-BUILD steps 5–9 + mediagate A-BUILD steps 1–3 + memlean A-BUILD steps 1–3 · T4-SEED = s1leanmedia L-SEED + memlean A-SEED; the rest of memlean A-BUILD, s1devfiles A-1, mediagate A-BUILD and memlean W-BUILD stays on their cards, with one "Train 4:" line that names the fold. (2) winstore S-3 step 3 (open Account › Privacy and set "Load pictures and GIFs") is not in T4-WIN: mediagate forbids Account › Privacy until its W-3; mediagate W-END sets the switch back. (3) The order: mediagate sets Off in T4-OFF, in the build you have now, BEFORE the first start of the train build (T4-WIN), which gives the empty page store of winstore's first start; the Windows cards that come before mediagate (s1devfiles W-1, winstore WS-BUILD and W-1) open no chat and not Account › Privacy; s1devfiles W-2 (opens a chat) and W-3 (sets the switch) come after mediagate W-END. mediagate S-0 (the GIF chat) comes after the copies. (4) memlean's tour lines (A-TOUR-OFF steps 2–3, A-TOUR-ON steps 2–3, A-CMP step 1) use the folder `Spixi` in place of `Spixi-tourfix`; no other text of a row changed. (5) One "Train 4:" line on s1devfiles W-3 (the Release run shares the page store) and on mediagate W-BUILD (open Visual Studio again after s1devfiles W-1); T4-COPY and T4-WIN carry the re-walk sentences of winstore S-1 and mediagate S-3. (6) memlean A-BUILD comes right after T4-ABUILD (its count reads one process). The same id in two batches (W-1, W-2, W-3, A-1, A-2, W-BUILD, A-BUILD) is told apart by the batch on the card and in the results.

## 0 · Set-up (Windows)

About 20 minutes.

### T4-COPY — Copy the data folder and the page stores FIRST (Spixi closed)  (`train4 set-up` · switch: none)

L149: your test account and its data stay. The copies hold your wallet and your page data: they stay on this PC. Never Delete account on the test account (winstore W-12 runs ONLY in the second data folder SpixiWalkWinstore); the walk sends no IXI. The copies come FIRST, before T4-OFF changes a setting. A walk run again: first run winstore W-13 step 5 (the old second data folder and its store must be gone), and unpin the chat of winstore W-2. A run that STOPPED between winstore W-3 and W-13: first W-5 step 7 (if W-5 step 2 ran) and W-13 steps 1–2, so that this card copies the real settings. If step 3 prints copied (a store of an earlier winstore build is there), write in the note of mediagate W-3 that W-3 proves only the Off. Folds: s1devfiles S-1 · mediagate S-1 step 3 · winstore S-1 steps 2–5.

1. Close Spixi.
   You should see: Spixi is closed.
2. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-train4-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-train4-…** is in Documents. It carries the id file of winstore W-1 later: never point ixian.cfg at a copy (it would share the test account's page store).
3. Run this line. It copies the new page-store folder if one is there (none before a build that holds winstore).
   ```
   $s = "$env:LOCALAPPDATA\Spixi\WebView2"; if (Test-Path $s) { Copy-Item -Recurse $s ("$env:USERPROFILE\Documents\Spixi-webview2-copy-train4-" + (Get-Date -Format yyyyMMdd-HHmm)); 'copied' } else { 'none yet' }
   ```
   You should see: It prints **none yet** (or **copied** when an earlier run of this build made the folder). No error.
4. Run this line. It copies the OLD page store beside Spixi.exe (your pins and drafts of today), if it is there. The wipe of T4-WIN deletes it and the build of winstore does not move it (ruling 1969 option B): this copy is for the record only, no card puts it back.
   ```
   $o = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"; if (Test-Path $o) { Copy-Item -Recurse $o ("$env:USERPROFILE\Documents\Spixi-oldstore-copy-train4-" + (Get-Date -Format yyyyMMdd-HHmm)); 'copied' } else { 'none' }
   ```
   You should see: It prints **copied** or **none**. No error.
5. Run this line. It copies the native settings file of Spixi (App lock, Developer mode, the switches …; one file for every data folder; found by the keys lockenabled / devMode that your test account has) and keeps its path in a text file. W-13 puts it back after W-3 and W-12 changed it. (The stored password is in another shared store: after W-3 and W-12 Spixi asks for it once.)
   ```
   $all = @(Get-ChildItem "$env:LOCALAPPDATA" -Filter preferences.dat -File -Recurse -Depth 3 -ErrorAction SilentlyContinue | Where-Object { try { [IO.File]::ReadAllText($_.FullName) -cmatch '"(lockenabled|devMode)"' } catch { $false } }); if ($all.Count -ne 1) { throw ("found " + $all.Count + " settings files, not 1: stop and ask in the main chat") }; $p = $all[0].FullName; if ([IO.File]::ReadAllText($p) -cmatch '"flagWinStoreFolder"') { throw 'an earlier run left the switch in the file: run W-5 step 7 first, then this line again' }; Copy-Item $p "$env:USERPROFILE\Documents\Spixi-prefs-copy-winstore-S1.dat" -Force; Set-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-winstore.txt" $p; $p
   ```
   You should see: It prints the path of ONE **preferences.dat**. An error "found … settings files, not 1": STOP the walk and ask in the main chat (W-3 and W-12 must not run without this copy).

Result: Pass / Fail / N/A · note:

### S-0 — A chat with a GIF (once, before S-1)  (`mediagate` · switch: none)

The rows need ONE chat between the phone and the Windows test account that holds a GIF as a picture TILE (a GIPHY link, or a direct `media.tenor.com` / `i.giphy.com` link). The keyboard's GIF button sends a Tenor PAGE link (`tenor.com/view/…`): Spixi shows it as a blue link, never as a tile, so it does not count.

1. Look for such a chat on Windows.
   You should see: A chat with a GIF (not a still picture, not a blue link) that shows as a GIF tile or plays. There is one: write its contact name in the note and go to S-1.
2. There is none: on the phone, open giphy.com in the browser (not the GIPHY app: it can copy a short `gph.is` link). Open any GIF. Tap Share, then Copy link (it starts with `https://giphy.com/gifs/`).
   You should see: The link is copied.
3. Open the chat with the Windows test account in Spixi on the phone. Paste the link as the WHOLE message. Send it.
   You should see: The message shows as a GIF tile or picture on the phone (not a blue link). Within a minute it shows on Windows too. A blue link = not a GIPHY link: do step 2 again.

Result: Pass / Fail / N/A · note:

### T4-OFF — Note three settings, then set "Load pictures and GIFs" Off (the build you have now)  (`train4 set-up` · switch: none)

mediagate needs Spixi's own copy of "Load pictures and GIFs" Off BEFORE the first start of the train build: that first start (T4-WIN) gives an empty page store (winstore), and mediagate W-3 tests exactly that. Folds: mediagate S-1 steps 1–2 · winstore S-1 step 1.

1. Start the Spixi you have now (any build of November 2026 or newer; Ctrl+F5 in Visual Studio, no wipe). Go to Account › Privacy. Write in the note how "Load pictures and GIFs" is (On or Off), whether App lock is On or Off, and whether Developer mode is ON. mediagate W-END sets "Load pictures and GIFs" back to this value; winstore W-13 checks all three against this note ("the S-1 note" in their cards).
   You should see: The three values are in the note.
2. Set "Load pictures and GIFs" **Off**. If it already shows Off, tap it twice (On, then Off), so Spixi's own copy is Off too.
   You should see: The switch shows Off.
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### T4-BRANCH — Get the branch work/train4  (`train4 set-up` · switch: none)

Your fork clone switches to work/train4 (tourfix, s1devfiles, s1leanmedia, memlean, winstore and mediagate in one branch). Folds: s1devfiles S-2 · mediagate S-2 · winstore S-2 · memlean M-1, M-2 · s1leanmedia L-BUILD steps 1–4.

1. Run the first line (no changed file may show; else save it first).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: **##** and the current branch, with no changed file listed.
2. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
   ```
   You should see: It ends without an error.
3. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/train4
   ```
   You should see: **Switched to branch 'work/train4'** (or a new branch set up to track origin/work/train4).
4. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/train4
   ```
   You should see: The two hashes are **equal** (the build is the pushed head of work/train4).
6. Run this line (memlean M-2 step 1). It prints True when your branch holds tourfix.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git merge-base --is-ancestor b6fbc07647fbb8dfa198de249fecfdcdc28346f4 HEAD; $?
   ```
   You should see: **True**: the tour cards of memlean run the scripts of this branch (folder `Spixi`); no second folder `Spixi-tourfix` is needed.

Result: Pass / Fail / N/A · note:

### T4-WIN — The Windows build (wipe, then Ctrl+F5): the FIRST start of the train build  (`train4 set-up` · switch: none)

C# and the chat html changed: wipe, then Ctrl+F5. Never dotnet build for Windows (#663). With winstore in the build, this first start uses a new, empty page store in %LOCALAPPDATA%\Spixi\WebView2 (the old store beside Spixi.exe is not moved, ruling 1969 option B). mediagate W-3 needs this empty store: until mediagate W-BUILD, do not open a chat and do not open Account › Privacy. Only the FIRST start of a winstore build with this data folder gives an empty store: on a re-walk the store keeps the earlier Off and mediagate W-3 proves only the Off — write that in the W-3 note. Folds: mediagate S-3 · winstore S-3 steps 1, 2 and 4 (its step 3, "set Load pictures and GIFs as S-1 noted", is done by mediagate W-END: Account › Privacy may not be opened before mediagate W-3) · memlean W-BUILD step 1.

1. Close Visual Studio and Spixi. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; if (Test-Path Spixi\bin) { Remove-Item -Recurse -Force Spixi\bin }; if (Test-Path Spixi\obj) { Remove-Item -Recurse -Force Spixi\obj }; 'wiped'
   ```
   You should see: It prints **wiped** (no error, also when a folder was not there).
2. Open SPIXI.sln, select the **Debug** configuration and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your test account. A build error: paste it in the main chat (the first Windows compile on the PC of the C# of winstore — WindowsWebViewHandler.cs, WebViewStoreFolder.cs, SFileOperations.cs, SettingsPage.xaml.cs, WebViewStoreRules.cs, the WinStoreFlags block of SpixiFlags.cs —, of mediagate — the MediaAutoFlags block, the changed line of SingleChatPage.xaml.cs —, of memlean — SharedItems.cs, SingleChatPage.Trim.cs, Utils.cs, NetworkProtocol.cs, the MemoryFlags block — and of s1devfiles — PushFetchProbe.cs, SLockDiag.cs, AppNewPage.xaml.cs; redesign-ci compiles them first on the pull request).
3. Do not open a chat. Do not open Account › Privacy. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

## 1 · Windows

About 70 minutes (winstore about 30, mediagate 10, s1devfiles 20 with two builds, memlean 5).

### W-1 — The store-flag compile (O-35) and the Spixi.dll text  (`s1devfiles item 2` · switch: none)

The first STORE compile of the two stubbed files (CI compiles only the developer side: its Windows build is Debug). A compile proof only: this output is not started (#663). It writes only into `Spixi\bin\x64\Release` and `Spixi\obj`; your Debug build folder and its page store stay.

1. Close Visual Studio. Run this line (it removes the old x64 Release output; it prints **wiped**, also when the folder is absent, and a red error only if a file is locked).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; if (Test-Path Spixi\bin\x64\Release) { Remove-Item -Recurse -Force Spixi\bin\x64\Release }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes. The build text goes into a file in the transfer folder; the line prints three values.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\s1devfiles-win-store-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-windows10.0.19041.0 -c Release -p:Platform=x64 -p:SpixiStoreRelease=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "o35=" + (Select-String -Path $f -SimpleMatch "store-release gate (O-35): passed").Count; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0**, **o35=** a number of 1 or more, **csErrors=0**. If exit is not 0: a `CS` error in `PushFetchProbe.cs`, `SLockDiag.cs` or one of their Windows callers (`App.xaml.cs`, `LockPage.xaml.cs`, `SpixiContentPage.cs`, `Node.cs`, `StreamProcessor.cs`) is this batch's bug; any other error is a Release-build fault to report in the main chat. The file `s1devfiles-win-store-build.txt` holds the text; say which in the note.
3. Run this line. It reads the built x64 Release `Spixi.dll` as text and counts the two probe texts.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $n = 0; $m = 0; $k = 0; foreach ($d in (Get-ChildItem -Recurse -Filter Spixi.dll Spixi\bin\x64\Release -ErrorAction SilentlyContinue)) { $k++; $b = [IO.File]::ReadAllBytes($d.FullName); foreach ($s in @([Text.Encoding]::Unicode.GetString($b), [Text.Encoding]::Unicode.GetString($b, 1, $b.Length - 1))) { $n += ([regex]::Matches($s, [regex]::Escape('[LOCKDIAG]'))).Count; $m += ([regex]::Matches($s, [regex]::Escape('push fetch got='))).Count } }; "dlls=$k lockdiag=$n pushfetch=$m"
   ```
   You should see: **dlls=** 1 or more, **lockdiag=0 pushfetch=0**.
4. Run the same count on your Debug build (the method check: a developer build holds both texts).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $n = 0; $m = 0; $k = 0; foreach ($d in (Get-ChildItem -Recurse -Filter Spixi.dll Spixi\bin\x64\Debug -ErrorAction SilentlyContinue)) { $k++; $b = [IO.File]::ReadAllBytes($d.FullName); foreach ($s in @([Text.Encoding]::Unicode.GetString($b), [Text.Encoding]::Unicode.GetString($b, 1, $b.Length - 1))) { $n += ([regex]::Matches($s, [regex]::Escape('[LOCKDIAG]'))).Count; $m += ([regex]::Matches($s, [regex]::Escape('push fetch got='))).Count } }; "dlls=$k lockdiag=$n pushfetch=$m"
   ```
   You should see: **dlls=** 1 or more, **lockdiag=** 1 or more, **pushfetch=** 1 or more. (dlls=0: there is no Debug build on this PC yet; do W-2 first, then run this step again.)

Result: Pass / Fail / N/A · note:

### WS-BUILD — Is this the new build?  (`winstore` · switch: WinStoreFolder)

Only this build writes the two lines below. The log of a run is complete when Spixi is closed; the line copies the WHOLE log of that run into a file.

1. S-2 printed two hashes. Check them.
   You should see: The two hashes are **equal**.
2. Spixi is closed (S-3). Run this line. It prints a number.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\winstore-build-flags.log"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[FLAGS] winstore folder=1").Count
   ```
   You should see: **1** or more (the line **[FLAGS] winstore folder=1**).
3. Run this line. It prints a number.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\winstore-build-store.log"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[WVSTORE] folder=new").Count
   ```
   You should see: **1** or more (the line **[WVSTORE] folder=new**).

Result: Pass / Fail / N/A · note:

### W-1 — The store is under local app data, not beside Spixi.exe  (`winstore` · switch: WinStoreFolder)

After the wipe and the first start (S-3), Spixi is closed.

1. Run this line.
   ```
   Test-Path "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"
   ```
   You should see: **False** (no Spixi.exe.WebView2 beside Spixi.exe).
2. Run this line. It prints the id file of your data folder.
   ```
   Get-Content "$env:USERPROFILE\Documents\Spixi\webview-store.id"
   ```
   You should see: **32** letters and digits (0–9, a–f).
3. Run this line. It tests the store folder named by that id.
   ```
   $a = (Get-Content "$env:USERPROFILE\Documents\Spixi\webview-store.id" -Raw).Trim(); Test-Path "$env:LOCALAPPDATA\Spixi\WebView2\$a"
   ```
   You should see: **True**.

Result: Pass / Fail / N/A · note:

### W-BUILD — Is this the new build?  (`mediagate` · switch: AutoWord)

Only this build writes the `[FLAGS] mediagate` line. The line goes into a file; you give only the count.

Train 4: s1devfiles W-1 closed Visual Studio: open SPIXI.sln and select **Debug** and the Windows target first. Do not open Account › Privacy before W-3.

1. Press **Ctrl+F5** in Visual Studio. Open the chat of S-0. Look at the GIF for 10 seconds (W-3 asks about it). Close Spixi.
   You should see: Spixi started and showed the chat. Write in the note what the GIF did: a tile with a play button that did not move, or it played.
2. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\mediagate-win-flags.txt"; Select-String -Path "$env:USERPROFILE\Documents\Spixi\ixian.log" -SimpleMatch "[FLAGS] mediagate autoword=1" | Out-File $f; (Get-Content $f | Where-Object { $_ -match 'FLAGS' }).Count
   ```
   You should see: A number of **1 or more** (the line `[FLAGS] mediagate autoword=1`). 0 = the old build: do S-3 again.

Result: Pass / Fail / N/A · note:

### W-3 — The empty store: the GIF waits for a tap  (`mediagate` · switch: AutoWord)

The proof of the batch: "Load pictures and GIFs" is Off in Spixi's own copy (S-1) and the page store is empty (S-3). Do NOT open Account › Privacy in this card (the known gap above).

1. Read your note of W-BUILD step 1.
   You should see: The GIF was a tile with a play button and did not move.
2. Press **Ctrl+F5**. Open the chat of S-0. Wait 10 seconds.
   You should see: The GIF shows as a tile with a play button. It does **not** load or move by itself. (Before this batch it loaded and played.)
3. Scroll the chat up and down once.
   You should see: The tile still waits; no GIF plays.

Result: Pass / Fail / N/A · note:

### W-4 — A tap loads that one GIF only  (`mediagate` · switch: AutoWord)

1. In the same chat, tap the play button of ONE GIF tile.
   You should see: That GIF loads and plays. If the chat holds more GIFs, each other one still shows its play button.

Result: Pass / Fail / N/A · note:

### W-5 — Set it On again: the GIF loads by itself  (`mediagate` · switch: AutoWord)

1. Go to Account › Privacy. Tap "Load pictures and GIFs" until it shows **On** (it may already show On — the known gap: then tap it twice, so Spixi's own copy is On too).
   You should see: The switch shows On.
2. Close Spixi. Press **Ctrl+F5**. Open the chat of S-0.
   You should see: The GIF loads and plays by itself, with no tap.

Result: Pass / Fail / N/A · note:

### W-6 — The switch OFF (the old path)  (`mediagate` · switch: AutoWord)

This build has no Developer row for `flagMediaAutoWord` on Windows or Android (like the switches of `imgurl`), so the walk cannot turn it off. The pins hold the OFF path: `scripts/pins-mediagate/a-shell.mjs` (a `setCaps` with neither word: the key alone decides, both key states) and the C# harness `MediaAutoTests` (switch OFF → no word). Do NOT use the Developer row named `mediagate` (`ixian:devflash:mediagate`): it is an older, different security switch (`MediaInputGate`, the microphone and the clipboard). Mark **N/A**.

Result: Pass / Fail / N/A · note:

### W-END — The switch as before  (`mediagate` · switch: none)

1. Go to Account › Privacy. Set "Load pictures and GIFs" as S-1 noted it (if it already shows that value, tap it twice, so Spixi's own copy matches it too).
   You should see: The switch is as S-1 noted.
2. Close Spixi.
   You should see: Spixi is closed. (With or without `winstore`, the pins and drafts of the page store beside Spixi.exe were reset by S-3's wipe, as in every walk with a wipe; the account and its chats are in the data folder and its copy of S-1.)

Result: Pass / Fail / N/A · note:

### W-2 — The developer build writes [LOCKDIAG] as before (the method check of W-3)  (`s1devfiles item 2` · switch: none)

1. Open SPIXI.sln. Select the **Debug** configuration (your normal walk build) and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your test account. A build error: paste it in the main chat.
2. Open one chat. Minimize Spixi. Restore it from the task bar.
   You should see: The chat shows as always.
3. Close Spixi. Run this line. It counts in the whole log of that run.
   ```
   $L = "$env:USERPROFILE\Documents\Spixi\ixian.log"; "written=" + (Get-Item $L).LastWriteTime.ToString("HH:mm"); "lines=" + (Get-Content $L).Count; "lockdiag=" + (Select-String -Path $L -SimpleMatch "[LOCKDIAG]").Count
   ```
   You should see: **written=** the time you closed Spixi, **lines=** more than 0 and **lockdiag=** 1 or more (for example the resume line `resume/entered` of the restore). lockdiag=0 here: write it in the note; then W-3 cannot tell the builds apart (N/A for W-3).

Result: Pass / Fail / N/A · note:

### W-3 — A Release run writes no [LOCKDIAG] line  (`s1devfiles item 2` · switch: none)

A Release build compiles the same code as the store build (no `SPIXI_DEV_COEXIST`; the store flag adds only the O-35 check). It runs with your real data folder (S-1 must be Pass) from its OWN build folder `Spixi\bin\Release\net10.0-windows10.0.19041.0\win-x64` (Visual Studio builds Release as "Any CPU"): that folder has its own, empty page store, so pins, drafts and "Load pictures and GIFs" show their defaults in this run only. Your Debug build and its page store do not change.

Train 4: with winstore in the build, this Release run uses the SAME page store as the Debug build (the store follows the data folder, not the build folder): pins and the switch show as in Debug, and step 2 changes nothing.

1. In Visual Studio select the **Release** configuration. Press **Ctrl+F5**.
   You should see: Spixi starts with your test account. (If App lock is on, unlock it: the lock path writes no [LOCKDIAG] line either.) A build error: paste it in the main chat.
2. Before you open a chat, go to Account › Privacy and set "Load pictures and GIFs" as you have it in your Debug build.
   You should see: The switch is as you have it.
3. Open one chat with text only (no photos). Minimize Spixi. Restore it from the task bar. Go back to the chats list.
   You should see: The chat and the list show.
4. Close Spixi. Run this line. It counts in the whole log of that run.
   ```
   $L = "$env:USERPROFILE\Documents\Spixi\ixian.log"; "written=" + (Get-Item $L).LastWriteTime.ToString("HH:mm"); "lines=" + (Get-Content $L).Count; "lockdiag=" + (Select-String -Path $L -SimpleMatch "[LOCKDIAG]").Count; "pushfetch=" + (Select-String -Path $L -SimpleMatch "push fetch got=").Count
   ```
   You should see: **written=** the time you closed Spixi, **lines=** more than 0, **lockdiag=0**. (pushfetch is information only: a Release build of the base wrote no push fetch line either.)
5. In Visual Studio select the **Debug** configuration again.
   You should see: The configuration box shows Debug.

Result: Pass / Fail / N/A · note:

### W-2 — A wipe of Spixi\bin keeps a pinned contact  (`winstore` · switch: WinStoreFolder)

The old builds lost pins at every wipe (WALK #1835). This one must not.

1. Start Spixi with **Ctrl+F5**. In the chats list, right-click a chat › **Pin**. Note its name.
   You should see: The chat is pinned at the top.
2. Close Spixi and Visual Studio. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; if (Test-Path Spixi\bin) { Remove-Item -Recurse -Force Spixi\bin }; if (Test-Path Spixi\obj) { Remove-Item -Recurse -Force Spixi\obj }; 'wiped'
   ```
   You should see: It prints **wiped**.
3. Open SPIXI.sln (Debug, Windows). Press **Ctrl+F5**. Open the chats list.
   You should see: The chat of step 1 is **still pinned**.
4. Close Spixi. Run this line.
   ```
   Test-Path "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"
   ```
   You should see: **False**.

Result: Pass / Fail / N/A · note:

### W-3 — A second data folder gets its own empty store  (`winstore` · switch: WinStoreFolder)

A new account is made ONLY in the second data folder SpixiWalkWinstore (never Delete account on the test account). The native settings are ONE file for every data folder: creating this account turns App lock On for the test account too (W-13 puts the S-1 copy back), and the stored password is shared too (the test account asks for it once later). From now on App lock may show at a start: type the password of the account that opens.

1. Spixi is closed. Run cfgNew.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkWinstore"); Get-Content $cfg
   ```
   You should see: It prints the file with the line **spixiUserFolder = SpixiWalkWinstore**.
2. Start Spixi with **Ctrl+F5**. Create a new account (any name; a password you note). Open the chats list.
   You should see: The new account opens. No chat is pinned (an empty store).
3. Close Spixi. Run this line. It tests the store folder of each data folder (by its id file).
   ```
   $a = (Get-Content "$env:USERPROFILE\Documents\Spixi\webview-store.id" -Raw).Trim(); $b = (Get-Content "$env:USERPROFILE\Documents\SpixiWalkWinstore\webview-store.id" -Raw).Trim(); "$(Test-Path "$env:LOCALAPPDATA\Spixi\WebView2\$a") $(Test-Path "$env:LOCALAPPDATA\Spixi\WebView2\$b")"
   ```
   You should see: **True True** (each data folder has its own store folder).
4. Run this line. It prints the two id files.
   ```
   Get-Content "$env:USERPROFILE\Documents\Spixi\webview-store.id"; Get-Content "$env:USERPROFILE\Documents\SpixiWalkWinstore\webview-store.id"
   ```
   You should see: Two lines of 32 characters, and they are **different**.

Result: Pass / Fail / N/A · note:

### W-4 — Back to the test account: the pins are intact  (`winstore` · switch: WinStoreFolder)

Spixi is closed.

1. Run cfgOff.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }); if ($old.Count) { Set-Content $cfg $old } else { Remove-Item $cfg } }; Test-Path $cfg
   ```
   You should see: **False** when the file is gone, **True** when other lines stay.
2. Start Spixi with **Ctrl+F5**. If it asks the password: the TEST account's password. Open the chats list.
   You should see: Your test account. The chat of W-2 is **still pinned**.
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### W-5 — The switch OFF uses the old store beside Spixi.exe  (`winstore` · switch: WinStoreFolder (this card turns it OFF and back ON))

The switch is a developer preference: a stored 0 acts only with Developer mode ON. The line edits the preferences file of Spixi (a copy is made first) and step 7 puts the copy back.

1. Start Spixi with **Ctrl+F5**. Turn **Developer mode ON** (as in earlier walks). Note whether it was ON before. Close Spixi.
   You should see: Spixi is closed; Developer mode is ON.
2. Run this line (Spixi closed). It copies the preferences file to Documents, then sets the switch to 0.
   ```
   $p = (Get-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-winstore.txt" -ErrorAction Stop | Select-Object -First 1); if (-not (Test-Path $p)) { throw 'the preferences file of S-1 is not there' }; if ([IO.File]::ReadAllText($p) -notmatch '"devMode":"True"') { throw 'Developer mode is not on' }; Copy-Item $p "$env:USERPROFILE\Documents\Spixi-prefs-copy-winstore.dat" -Force; $t = [IO.File]::ReadAllText($p); $t = $t -replace ',"flagWinStoreFolder":"[01]"', '' -replace '"flagWinStoreFolder":"[01]",', ''; $t = $t -replace '"devMode":"True"', '"devMode":"True","flagWinStoreFolder":"0"'; [IO.File]::WriteAllText($p, $t); ([regex]::Matches($t, '"flagWinStoreFolder":"0"')).Count
   ```
   You should see: It prints **1**.
3. Start Spixi with **Ctrl+F5** (no wipe). Open the chats list.
   You should see: Your test account; the chat of W-2 is **not** pinned (the old store is empty).
4. The control for W-10 (switch OFF): press **F12** (DevTools of the page) › Console. Run this line (if DevTools refuses the paste, type **allow pasting**, press Enter and paste again). Then close the prompt or the mail window without sending, and close DevTools.
   ```
   var f = document.createElement('iframe'); f.src = 'mailto:walk@example.invalid'; document.body.appendChild(f)
   ```
   You should see: An **"Open …?"** prompt of WebView2 or the mail app appears (with the switch OFF the runtime still launches external links).
5. Close Spixi. Run this line. It prints a number.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\winstore-off-store.log"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[WVSTORE] folder=old").Count
   ```
   You should see: **1** or more (the line **[WVSTORE] folder=old**).
6. Run this line.
   ```
   Test-Path "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"
   ```
   You should see: **True** (the old store is beside Spixi.exe again).
7. Run this line (Spixi closed). It puts the copy of the preferences file back.
   ```
   $p = (Get-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-winstore.txt" -ErrorAction Stop | Select-Object -First 1); if (-not (Test-Path $p)) { throw 'the preferences file of S-1 is not there' }; if ([IO.File]::ReadAllText($p) -notmatch '"devMode":"True"') { throw 'Developer mode is not on' }; $c = "$env:USERPROFILE\Documents\Spixi-prefs-copy-winstore.dat"; if (-not (Test-Path $c)) { throw 'no copy of the preferences file' }; Copy-Item $c $p -Force; ([regex]::Matches([IO.File]::ReadAllText($p), 'flagWinStoreFolder')).Count
   ```
   You should see: It prints **0**.
8. Start Spixi with **Ctrl+F5**. Open the chats list. Close Spixi.
   You should see: The chat of W-2 is **pinned** again.

Result: Pass / Fail / N/A · note:

### W-6 — Process Explorer: Spixi has the variable (the control)  (`winstore` · switch: WinStoreFolder)

The control for W-7 to W-10: it proves that Process Explorer shows the variable when it is there.

1. Start Spixi with **Ctrl+F5**. Open Process Explorer (Microsoft Sysinternals; run it NOT as administrator, or as administrator: both work). In its tree, Spixi.exe › right-click › Properties › tab **Environment**.
   You should see: A line **WEBVIEW2_USER_DATA_FOLDER** whose value ends with **\Spixi\WebView2\** and the 32 characters of W-1.
2. Keep Spixi and Process Explorer open for W-7 to W-10.
   You should see: Both are open.

Result: Pass / Fail / N/A · note:

### W-7 — A file that Spixi opens does not get the variable  (`winstore` · switch: WinStoreFolder (launch route: open a file))

Route SFileOperations.open (ShellExecute). Any file you received in a chat or that is in Downloads.

1. In Spixi, open a chat with a file (or Account › Downloads) and click the file to open it.
   You should see: The file opens in its app.
2. In Process Explorer find the process that started at your click (a green row). Right-click › Properties › tab **Environment** — in every case, also when it is not under Spixi.exe in the tree (note its parent).
   You should see: **No WEBVIEW2_USER_DATA_FOLDER** line in its Environment tab.

Result: Pass / Fail / N/A · note:

### W-8 — A web link does not hand the variable on  (`winstore` · switch: WinStoreFolder (launch route: web link))

Route Utils.openExternal, web (Windows Launcher). This build does NOT remove the variable on this route (the external-open method is frozen); this card decides whether it must. Close every browser window first, so the click starts the browser. Edge "Startup boost" keeps Edge running with no window: in Task Manager end every Microsoft Edge process first, or note N/A.

1. Close every browser window. In Spixi: Account › About › Links › **Website**.
   You should see: The browser opens spixi.io.
2. In Process Explorer find the process that started at your click (a green row). Right-click › Properties › tab **Environment** — in every case, also when it is not under Spixi.exe in the tree (note its parent).
   You should see: **No WEBVIEW2_USER_DATA_FOLDER** line in its Environment tab. No new process started (the browser was already running): N/A with that note.

Result: Pass / Fail / N/A · note:

### W-9 — A mail link does not hand the variable on  (`winstore` · switch: WinStoreFolder (launch route: mail link))

Route Utils.openExternal, mail (Windows Launcher). This build does NOT remove the variable on this route; this card decides whether it must. If no mail app is set up, Windows asks for one: N/A with that note.

1. In Spixi: Account › Language › **Report a translation problem**.
   You should see: The mail app opens with a new mail (do not send it).
2. In Process Explorer find the process that started at your click (a green row). Right-click › Properties › tab **Environment** — in every case, also when it is not under Spixi.exe in the tree (note its parent).
   You should see: **No WEBVIEW2_USER_DATA_FOLDER** line in its Environment tab. Close the mail without sending.

Result: Pass / Fail / N/A · note:

### W-10 — A page cannot start an external app  (`winstore` · switch: WinStoreFolder (launch route: an external link inside a page))

Route: the WebView2 runtime's own launch of an external link in a frame (it would pass the variable of its browser process; a top-frame link is already stopped by the page's navigation handler). With the switch ON Spixi cancels it. W-5 step 4 was the control (OFF: the prompt appeared).

1. In Spixi, open the chats list. Press **F12** (DevTools of the page) › Console. Run this line (if DevTools refuses the paste, type **allow pasting**, press Enter and paste again).
   ```
   var f = document.createElement('iframe'); f.src = 'mailto:walk@example.invalid'; document.body.appendChild(f)
   ```
   You should see: Nothing opens: **no** "Open …?" prompt and no mail app (W-5 step 4 showed one with the switch OFF).
2. Close DevTools. Close Spixi and Process Explorer.
   You should see: Both are closed.

Result: Pass / Fail / N/A · note:

### W-11 — A Program Files install starts its pages (standard user)  (`winstore` · switch: WinStoreFolder)

The old builds could not start WebView2 under Program Files (the store beside Spixi.exe is not writable there). It uses your test account read-only (no change in this card).

1. Spixi is closed. Open PowerShell **as administrator**. Run this line.
   ```
   $src = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64"; $dst = "C:\Program Files\SpixiWalkWinstore"; if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }; Copy-Item -Recurse $src $dst; if (Test-Path "$dst\Spixi.exe.WebView2") { Remove-Item -Recurse -Force "$dst\Spixi.exe.WebView2" }; if (Test-Path "$dst\ixian.cfg") { Remove-Item "$dst\ixian.cfg" }; Test-Path "$dst\Spixi.exe"
   ```
   You should see: **True**.
2. In File Explorer open **C:\Program Files\SpixiWalkWinstore** and double-click **Spixi.exe** (NOT "Run as administrator").
   You should see: Spixi opens your test account and its pages render (the chats list shows; the chat of W-2 is pinned).
3. Close Spixi. In the normal (not administrator) PowerShell run this line.
   ```
   Test-Path "C:\Program Files\SpixiWalkWinstore\Spixi.exe.WebView2"
   ```
   You should see: **False** (nothing was written beside that Spixi.exe).
4. In the administrator PowerShell run this line.
   ```
   $dst = "C:\Program Files\SpixiWalkWinstore"; if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }; 'removed'
   ```
   You should see: It prints **removed**.

Result: Pass / Fail / N/A · note:

### W-12 — "Delete account" (all data) in the SECOND data folder  (`winstore` · switch: WinStoreFolder)

ONLY in SpixiWalkWinstore, the account of W-3. Never in the test account. The store IN USE stays (its WebViews hold it open); its spixi keys are cleared as before. The store NOT in use (here the old one beside Spixi.exe from W-5) is deleted. Delete account also clears EVERY native setting of the app (App lock, Developer mode, the switches … of the test account too) and the stored password: W-13 puts the S-1 copy back and the test account asks for its password once.

1. Spixi is closed. Run this line.
   ```
   Test-Path "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"
   ```
   You should see: **True** (the old store of W-5 is there; False: run W-5 first).
2. Run cfgNew.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkWinstore"); Get-Content $cfg
   ```
   You should see: It prints the file with **spixiUserFolder = SpixiWalkWinstore**.
3. Start Spixi with **Ctrl+F5**. If it asks the password: the password of W-3. Check the name: it is the account of W-3. Account › Delete data… › **Delete account**, confirm.
   You should see: The welcome screen shows.
4. Close Spixi. Run this line.
   ```
   Test-Path "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"
   ```
   You should see: **False** (the old store is gone).
5. Run this line. It tests the store folder of each data folder.
   ```
   $a = (Get-Content "$env:USERPROFILE\Documents\Spixi\webview-store.id" -Raw).Trim(); $b = (Get-Content "$env:USERPROFILE\Documents\SpixiWalkWinstore\webview-store.id" -Raw).Trim(); "$(Test-Path "$env:LOCALAPPDATA\Spixi\WebView2\$a") $(Test-Path "$env:LOCALAPPDATA\Spixi\WebView2\$b")"
   ```
   You should see: **True True** (your test account's folder, and the second folder's own, in use at the delete, stays).

Result: Pass / Fail / N/A · note:

### W-13 — Back to the test account; clean-up  (`winstore` · switch: none)

Spixi is closed.

1. Run cfgOff.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }); if ($old.Count) { Set-Content $cfg $old } else { Remove-Item $cfg } }; Test-Path $cfg
   ```
   You should see: **False** or **True** (no error).
2. Run this line (Spixi closed). It puts back the native settings file that S-1 copied (W-3 and W-12 changed it).
   ```
   $c = "$env:USERPROFILE\Documents\Spixi-prefs-copy-winstore-S1.dat"; if (-not (Test-Path $c)) { throw 'no S-1 copy of the preferences file' }; $p = (Get-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-winstore.txt" -ErrorAction Stop | Select-Object -First 1); if (-not (Test-Path $p)) { throw 'the preferences file of S-1 is not there' }; Copy-Item $c $p -Force; 'put back'
   ```
   You should see: It prints **put back**.
3. Start Spixi with **Ctrl+F5**. If it asks the password: the TEST account's password. Open the chats list.
   You should see: Your test account; the chat of W-2 is **pinned**.
4. Check Developer mode, App lock and "Load pictures and GIFs" against the S-1 note. Close Spixi.
   You should see: They are as S-1 noted; Spixi is closed.
5. Optional clean-up: run this line. It removes the second data folder and ITS store folder only.
   ```
   $f = "$env:USERPROFILE\Documents\SpixiWalkWinstore"; if (Test-Path "$f\webview-store.id") { $id = (Get-Content "$f\webview-store.id" -Raw).Trim(); if ($id -match '^[0-9a-f]{32}$') { $w = "$env:LOCALAPPDATA\Spixi\WebView2\$id"; if (Test-Path $w) { Remove-Item -Recurse -Force $w } } }; if (Test-Path $f) { Remove-Item -Recurse -Force $f }; 'done'
   ```
   You should see: It prints **done**.

Result: Pass / Fail / N/A · note:

### W-GATE — For the gate (batch mediagate): the empty-store routes  (`winstore` · switch: none (information))

The routes of this build that give a page store with no spixi keys (each can read "Load pictures and GIFs" as ON until batch mediagate seeds it from C#): (1) the FIRST start with the switch ON — every existing user once (S-3); (2) a failed set-up ([WVSTORE] folder=failed (Type)) — the old store beside Spixi.exe, empty after a wipe of Spixi\bin or in a new install folder; (3) an id file that is lost or holds something that is not an id — a NEW id and an empty folder (the old folder stays under WebView2, out of reach; an id file that cannot be READ is route 2 for that run and keeps its id); (4) a second data folder (W-3), or a data folder copied to another PC — its own store; (5) the switch turned OFF (W-5: the old store) or back ON; (6) "Delete account" — the store in use loses its spixi keys (as before), the next account in that folder starts with none; (7) a Program Files install (a folder that is not writable) with the switch OFF, or with a failed set-up — WebView2 does not start there at all (no store, no page); (8) not proven reachable: a WebView whose WebView2 environment starts while Spixi starts another program (the default store beside Spixi.exe for that WebView). Not a route any more: a wipe of Spixi\bin (W-2).

1. Read the list above. Walk the gate of batch mediagate on the routes that its sheet names.
   You should see: P when read.

Result: Pass / Fail / N/A · note:

### W-BUILD — Is this the new build?  (`memlean` · switch: CacheTrim)

The Windows build is a Debug build (a dev build): it writes the state line of the three switches to ixian.log. The cap of L2 (chat info keeps no previews after its push) is on every platform.

Train 4: step 1 (the wipe) is in T4-WIN; there is no new wipe here.

1. Open SPIXI.sln, select **Debug** and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your test account. A build error: paste it in the main chat.
2. Open a chat with photos, then its chat info. Wait 1 minute. Run this line (the whole log of this run into a file, then the count).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\memlean-win-log.txt"; Get-Content "$env:USERPROFILE\Documents\Spixi\ixian.log" | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[P1] flags memlean memcollect=1 cachetrim=1 invskipblock=1").Count
   ```
   You should see: **1 or more**.

Result: Pass / Fail / N/A · note:

### W-1 — Shared items and avatars with the cap  (`memlean` · switch: CacheTrim)

1. Open a chat with photos and files. Open its chat info.
   You should see: The shared photos show their pictures; the files are listed.
2. Tap a shared photo; close it. Tap a shared file's row (Open or Show in folder, as the row offers).
   You should see: The photo opens; the file action works.
3. Close chat info and open it again. Tap the same photo.
   You should see: The tiles show again; the photo opens.
4. Look at Chats and Contacts.
   You should see: Every avatar shows its picture.

Result: Pass / Fail / N/A · note:

## 2 · Android: the train build

About 20 minutes.

### T4-A0 — Save the backup, App lock Off, Developer mode On  (`train4 set-up` · switch: none)

L149: never Delete account, never adb uninstall, never pm clear. Folds: s1leanmedia L-0 · mediagate A-0 · memlean M-0.

1. On the phone: Account › Backup › save the backup file.
   You should see: The backup file is saved.
2. Account › Privacy: App lock Off.
   You should see: App lock is Off (the adb walk needs it).
3. Look for Account › Developer. If it is not there, turn Developer mode on the way you always do (the 10 taps).
   You should see: Account › Developer is there (a stored switch 0 acts only in Developer mode).

Result: Pass / Fail / N/A · note:

### T4-ABUILD — The dev Release build of work/train4 on the phone  (`train4 set-up` · switch: none)

The data stays (adb -d install -r). This is the FIRST Android compile of the C# of memlean (BackgroundMemory.cs, MemoryFlagsLine.cs, MemCollectRules.cs, CacheTrimRules.cs, InvSkipRules.cs, SpixiContentPage.Life.cs, SingleChatPage.Trim.cs, SharedItems.cs, Utils.cs, NetworkProtocol.cs, MauiProgram.cs, MainApplication.cs, SpixiFlags.cs), of s1leanmedia (ChatMediaStoreRules.cs), of s1devfiles (PushFetchProbe.cs, SLockDiag.cs and their callers) and of mediagate (SpixiFlags.cs, SingleChatPage.xaml.cs): a build error is this train's bug. T4-BRANCH must be Pass (the branch work/train4). Do not wipe Spixi\bin\x64 (the Windows build). Folds: s1devfiles A-1 steps 1–3 · s1leanmedia L-BUILD steps 5–9 · mediagate A-BUILD steps 1–3 · memlean A-BUILD steps 1–3.

1. Close Visual Studio. Run this line (it wipes ONLY the Android build folder and `Spixi\obj`; it prints **wiped**, also when they are absent, and a red error only if a file is locked).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes. The build text goes into a file in the transfer folder.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\train4-android-dev-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**. If not: the file train4-android-dev-build.txt holds the text; write in the note which file the `CS` error names.
3. Run this line. It makes the log buffer 16 MB and empties it, then installs.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d logcat -G 16M; adb -d logcat -c; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.
4. Run this line. It prints when the app on the phone was last installed.
   ```
   adb -d shell dumpsys package com.ixilabs.spixi.dev | findstr lastUpdateTime
   ```
   You should see: **lastUpdateTime=** with today's date and a time of the last minutes (the install of step 3).
5. Open Spixi on the phone by hand (adb install does not start it). Unlock it if it asks.
   You should see: Spixi opens with your test account.

Result: Pass / Fail / N/A · note:

### A-BUILD — The dev Release build of work/memlean on the phone  (`memlean` · switch: MemCollect, CacheTrim, InvSkipBlock)

The data stays (adb -d install -r). This is the FIRST compile of the Android C# of this batch (BackgroundMemory.cs, MemoryFlagsLine.cs, MemCollectRules.cs, CacheTrimRules.cs, InvSkipRules.cs, SpixiContentPage.Life.cs, SingleChatPage.Trim.cs, SharedItems.cs, Utils.cs, NetworkProtocol.cs, MauiProgram.cs, MainApplication.cs, SpixiFlags.cs): a build error is this batch's bug — paste it. Do not wipe Spixi\bin\x64 (the Windows build and its page store).

Train 4: steps 1–3 (the wipe, the build, the install with the 16 MB log buffer) are in T4-ABUILD. Do this card right after T4-ABUILD (its count reads the one process of that install).

1. Open Spixi on the phone by hand (adb install does not start it). Open a chat with photos, then its chat info (the name at the top). Go back to Chats. Press Home, wait 5 seconds, open Spixi again. Wait 1 minute.
   You should see: Chats is in front. (Chat info and the trip to the background make the app read its switches.)
2. Run this line. It writes the WHOLE log of this run into a file and counts the state line of the three switches (only this build logs it).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\memlean-build-log.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[P1] flags memlean memcollect=1 cachetrim=1 invskipblock=1").Count
   ```
   You should see: **1** (the line is written once per process, at the first use of a switch). 0: wait 1 more minute and run the line again; still 0 → Fail, with the count.

Result: Pass / Fail / N/A · note:

### A-1 — The developer build on the phone  (`s1devfiles` · switch: none)

The first Android compile of this branch (no CI job compiles Android). The data stays (`adb -d install -r`). Do not wipe `Spixi\bin\x64` (the Windows builds).

Train 4: steps 1–3 (the wipe, the build, the install) are in T4-ABUILD.

1. Open Spixi on the phone by hand (adb install does not start it). Unlock it if it asks. Put it in the background with the Home button and open it again. Go to Account › Developer › the log. Search for **LOCKDIAG**.
   You should see: The log has **[LOCKDIAG]** lines (for example `resume/entered`).
2. Run this line (the method check of A-3 on this developer build).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $n = 0; $m = 0; $k = 0; foreach ($d in (Get-ChildItem -Recurse -Filter Spixi.dll Spixi\bin\Release\net10.0-android -ErrorAction SilentlyContinue)) { $k++; $b = [IO.File]::ReadAllBytes($d.FullName); foreach ($s in @([Text.Encoding]::Unicode.GetString($b), [Text.Encoding]::Unicode.GetString($b, 1, $b.Length - 1))) { $n += ([regex]::Matches($s, [regex]::Escape('[LOCKDIAG]'))).Count; $m += ([regex]::Matches($s, [regex]::Escape('push fetch got='))).Count } }; "dlls=$k lockdiag=$n pushfetch=$m"
   ```
   You should see: **dlls=** 1 or more, **lockdiag=** 1 or more, **pushfetch=** 1 or more.

Result: Pass / Fail / N/A · note:

### A-BUILD — The dev Release build of work/mediagate on the phone  (`mediagate set-up` · switch: AutoWord)

The data stays (adb -d install -r). Do not wipe Spixi\bin\x64 (the Windows build and its page store).

Train 4: steps 1–3 (the wipe, the build, the install) are in T4-ABUILD.

1. Open Spixi on the phone by hand (adb install does not start it). Unlock it if it asks. Open the chat of S-0. Account › Developer › the log. Search for [FLAGS] mediagate.
   You should see: The log has the line **[FLAGS] mediagate autoword=1**.

Result: Pass / Fail / N/A · note:

### T4-SEED — The seed chats are on the phone (no new seed)  (`train4 set-up` · switch: none)

The cards use Seed 51 … Seed 56 (s1leanmedia) and Seed 56 with its photos (the tour of memlean). Press the seed button ONCE at most: a second press starts a second run. Folds: s1leanmedia L-SEED · memlean A-SEED.

1. On the chat list, look for the chats Seed 51 and Seed 56. Open the chat "Seed 56 Maja Debeljak".
   You should see: Both are in the list and Seed 56 shows photos (thumbnails, not empty boxes). Then mark this card Pass after step 3 and skip step 2 (do not seed again).
2. Only if they are NOT in the list, or Seed 56 shows no photos: Account › About › the dev card › tap "Seed 50 · heavy" ONE time. Do not tap it again. Wait until it reports that the seed chats are made (minutes on the phone).
   You should see: It reports that the seed chats are made, and Seed 51 … Seed 56 are in the chat list.
3. Go back to Chats.
   You should see: Chats is in front.

Result: Pass / Fail / N/A · note:

## 3 · Android rows

About 75 minutes (memlean LAST: its two tours take about 17 minutes each).

### A-2 — One adb run on the developer build  (`s1devfiles` · switch: none)

The phone stays on USB, unlocked, screen on, App lock off (as for every adb walk). Do not touch the phone while it runs.

1. Run this line. It takes about two minutes.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk.ps1" -Steps coldstart -Repeats 1
   ```
   You should see: The last line is **RESULT: OK**. Write the run folder name (`Claude outputs\adbwalk\…`) in the note.

Result: Pass / Fail / N/A · note:

### A-3 — The STORE-flag APK: built and read, NEVER installed (Q13)  (`s1devfiles item 2` · switch: none)

A static proof (ruling 1979, Q13 (a)): the APK has the store id `com.ixilabs.spixi`, so it does NOT go on the phone. A-1 must be Pass first (its method check). ★ Do not run `adb install` in this card. ★ Run step 6 at the end in every case, also when an earlier step fails.

1. Close Visual Studio. Run this line (it wipes ONLY the Android build folder and `Spixi\obj`; the developer build stays on the phone).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes. The build text goes into a file in the transfer folder; the line prints three values.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\s1devfiles-android-store-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiStoreRelease=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "o35=" + (Select-String -Path $f -SimpleMatch "store-release gate (O-35): passed").Count; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0**, **o35=** a number of 1 or more, **csErrors=0**. If not: a `CS` error in `PushFetchProbe.cs`, `SLockDiag.cs` or one of their Android callers (`App.xaml.cs`, `LockPage.xaml.cs`, `SpixiContentPage.cs`, `Node.cs`, `StreamProcessor.cs`, `MainActivity.cs`, the Android `SPushService.cs`) is this batch's bug; any other error is a Release-build fault to report in the main chat. The file `s1devfiles-android-store-build.txt` holds the text; say which in the note.
3. Run this line. It reads the package id of the built manifest and looks for the APK file.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; (Get-ChildItem -Recurse -Filter AndroidManifest.xml Spixi\obj\Release\net10.0-android -ErrorAction SilentlyContinue | Select-String -Pattern 'package="com\.ixilabs\.spixi(\.dev)?"' | ForEach-Object { $_.Matches[0].Value } | Sort-Object -Unique) -join " "; "storeApk=" + (Test-Path Spixi\bin\Release\net10.0-android\com.ixilabs.spixi-Signed.apk)
   ```
   You should see: **package="com.ixilabs.spixi"** (and NOT `com.ixilabs.spixi.dev`), and **storeApk=True**.
4. Run this line. It counts the two probe texts in the store `Spixi.dll`.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $n = 0; $m = 0; $k = 0; foreach ($d in (Get-ChildItem -Recurse -Filter Spixi.dll Spixi\bin\Release\net10.0-android -ErrorAction SilentlyContinue)) { $k++; $b = [IO.File]::ReadAllBytes($d.FullName); foreach ($s in @([Text.Encoding]::Unicode.GetString($b), [Text.Encoding]::Unicode.GetString($b, 1, $b.Length - 1))) { $n += ([regex]::Matches($s, [regex]::Escape('[LOCKDIAG]'))).Count; $m += ([regex]::Matches($s, [regex]::Escape('push fetch got='))).Count } }; "dlls=$k lockdiag=$n pushfetch=$m"
   ```
   You should see: **dlls=** 1 or more, **lockdiag=0 pushfetch=0**.
5. Write the values that steps 2–4 printed in the note.
   You should see: The note holds them.
6. Run this line. It removes the store APK and its build folders, so that no later install can take it.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text. The next Android walk build starts with its own wipe and build.

Result: Pass / Fail / N/A · note:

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

### L-END — As before  (`s1leanmedia` · switch: none)

1. Account › Privacy: "Show photo previews in chats" is as it was at L-5 step 1.
   You should see: It is as before.

Result: Pass / Fail / N/A · note:

### A-1 — Off: the GIF waits for a tap  (`mediagate` · switch: AutoWord)

1. Account › Privacy. Note how "Load pictures and GIFs" is now (On or Off). Set it **Off**. If it already shows Off, tap it twice (On, then Off), so Spixi's own copy is Off too.
   You should see: The switch shows Off.
2. Open the chat of S-0.
   You should see: The GIF shows as a tile with a play button. It does not load or move by itself.
3. Tap the play button.
   You should see: That GIF loads and plays.
4. Account › Privacy. Set "Load pictures and GIFs" as step 1 noted it.
   You should see: The switch is as you had it.

Result: Pass / Fail / N/A · note:

### A-2 — The switch OFF (the old path)  (`mediagate` · switch: AutoWord)

No Developer row for `flagMediaAutoWord` on Android (see W-6). The pins hold the OFF path. Do NOT use the Developer row named `mediagate` (`ixian:devflash:mediagate`): it is an older, different security switch (`MediaInputGate`, the microphone and the clipboard). Mark **N/A**.

Result: Pass / Fail / N/A · note:

### A-SW — The switch door: all three OFF, then back ON  (`memlean` · switch: MemCollect, CacheTrim, InvSkipBlock)

The script runs as the app and changes only the three switch lines of the app's preference file. The app must be stopped; the switches act at the next start.

1. Run this line. It lists the app's preference files (the script changes only com.ixilabs.spixi.dev_preferences.xml).
   ```
   adb -d shell run-as com.ixilabs.spixi.dev ls shared_prefs
   ```
   You should see: The list holds **com.ixilabs.spixi.dev_preferences.xml**. Not there, or "run-as: package not debuggable": Fail — write the line into the note and stop this card (the main chat gives the other way for the tour).
2. Run this line. It copies the script to the phone.
   ```
   adb -d push "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\pins-memlean\walk-switches.sh" /data/local/tmp/memlean-switches.sh
   ```
   You should see: **1 file pushed**.
3. Run this line. It stops the app and sets the three switches OFF.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d shell "run-as com.ixilabs.spixi.dev sh -s 0 < /data/local/tmp/memlean-switches.sh"
   ```
   You should see: **memlean-switches: OK set=0 count=3**. "run-as: package not debuggable" or another error: Fail — write the line into the note and stop this card (the main chat gives the other way for the tour).
4. Run this line. It makes the log buffer 16 MB (a small buffer can lose the line) and empties it.
   ```
   adb -d logcat -G 16M; adb -d logcat -c
   ```
   You should see: It ends without an error.
5. Open Spixi on the phone by hand. Open a chat with photos, then its chat info (the name at the top). Go back to Chats. Press Home, wait 5 seconds, open Spixi again. Wait 1 minute. Run this line (the whole log into a file, then the count).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\memlean-sw-off-log.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[P1] flags memlean memcollect=0 cachetrim=0 invskipblock=0").Count
   ```
   You should see: **1**.
6. Run this line. It stops the app and sets the three switches ON again.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d shell "run-as com.ixilabs.spixi.dev sh -s 1 < /data/local/tmp/memlean-switches.sh"
   ```
   You should see: **memlean-switches: OK set=1 count=3**.
7. Open Spixi on the phone by hand. Go to Chats.
   You should see: Spixi works as before.

Result: Pass / Fail / N/A · note:

### A-TOUR-OFF — The memory tour with the three switches OFF  (`memlean` · switch: MemCollect, CacheTrim, InvSkipBlock = OFF)

About 17 minutes. The phone stays on USB with the screen on. Do not touch the phone while it runs. Do A-TOUR-ON right after this card, in the same sitting, on the same build.

1. Run this line. It stops the app and sets the three switches OFF.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d shell "run-as com.ixilabs.spixi.dev sh -s 0 < /data/local/tmp/memlean-switches.sh"
   ```
   You should see: **memlean-switches: OK set=0 count=3**.
2. Run the tour line (the tourfix scripts of card M-2). The console also goes into a file.
   ```
   New-Item -ItemType Directory -Force "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer" | Out-Null; powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk.ps1" -Steps mem-tour 2>&1 | Tee-Object -FilePath "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\memlean-tour-off-console.txt"
   ```
   You should see: Lines **[mem-tour s0] ok, 3 reads** … **[mem-tour s5] ok, 3 reads**, then **[mem-tour] ok**, and the parser's line that names summary.md. A stop line: write its first words in the note.
3. Run this line. It names the run folder, copies its summary to the transfer folder as memlean-off-summary.md, and prints the verdict and the switch state that the run's own logs hold.
   ```
   $run = (Get-ChildItem "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\adbwalk" -Directory | Where-Object { $_.Name -match '^[0-9]{8}-[0-9]{4}' } | Sort-Object Name | Select-Object -Last 1).FullName; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; Copy-Item (Join-Path $run 'summary.md') (Join-Path $T 'memlean-off-summary.md'); Set-Content (Join-Path $T 'memlean-off-run.txt') $run; $run; Select-String -Path (Join-Path $run 'summary.md') -Pattern '^Tour:' | ForEach-Object { $_.Line }; (Get-ChildItem $run -Filter 'android-walk-mem-tour-*.txt' | Select-String -SimpleMatch 'flags memlean memcollect=0 cachetrim=0 invskipblock=0').Count
   ```
   You should see: The run folder, **Tour: VALID**, and a number of **1 or more** (the OFF state in the tour's own log). Write the folder name and the number into the note. NOT VALID: copy the Tour line into the note.

Result: Pass / Fail / N/A · note:

### A-TOUR-ON — The memory tour with the three switches ON  (`memlean` · switch: MemCollect, CacheTrim, InvSkipBlock = ON)

About 17 minutes, right after A-TOUR-OFF, same build.

1. Run this line. It stops the app and sets the three switches ON.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d shell "run-as com.ixilabs.spixi.dev sh -s 1 < /data/local/tmp/memlean-switches.sh"
   ```
   You should see: **memlean-switches: OK set=1 count=3**.
2. Run the tour line. The console also goes into a file.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk.ps1" -Steps mem-tour 2>&1 | Tee-Object -FilePath "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\memlean-tour-on-console.txt"
   ```
   You should see: **[mem-tour] ok** and the parser's line that names summary.md.
3. Run this line. It copies the summary as memlean-on-summary.md and prints the verdict, the ON state and the count of collections that L1 ran during the tour (the dev line `[P1] memgc`).
   ```
   $run = (Get-ChildItem "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\adbwalk" -Directory | Where-Object { $_.Name -match '^[0-9]{8}-[0-9]{4}' } | Sort-Object Name | Select-Object -Last 1).FullName; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; Copy-Item (Join-Path $run 'summary.md') (Join-Path $T 'memlean-on-summary.md'); Set-Content (Join-Path $T 'memlean-on-run.txt') $run; $run; Select-String -Path (Join-Path $run 'summary.md') -Pattern '^Tour:' | ForEach-Object { $_.Line }; (Get-ChildItem $run -Filter 'android-walk-mem-tour-*.txt' | Select-String -SimpleMatch 'flags memlean memcollect=1 cachetrim=1 invskipblock=1').Count; (Get-ChildItem $run -Filter 'android-walk-mem-tour-*.txt' | Select-String -SimpleMatch '[P1] memgc why=').Count; (Get-ChildItem $run -Filter 'android-walk-mem-tour-*.txt' | Select-String -SimpleMatch '[P1] cachetrim level=').Count
   ```
   You should see: The run folder, **Tour: VALID**, a number of **1 or more** (the ON state), the count of `memgc` lines (1 or more: the tour's s4 sends the app to the background for 60 s) and the count of `cachetrim` lines (0 or more: Android may send its own BACKGROUND trim during s4). Write the folder name and the three numbers into the note.

Result: Pass / Fail / N/A · note:

### A-CMP — Compare ON with OFF  (`memlean` · switch: MemCollect, CacheTrim, InvSkipBlock)

The parser reads both runs with the same rules and adds the section "Difference (this run - the other run)". The tour never sends BACKGROUND and never opens chat info, so CacheTrim (L2) acts in the ON tour only when Android itself sends BACKGROUND during s4 (the third number of A-TOUR-ON step 3 above 0); else the difference measures L1 (and L5), and L2 is checked by A-PIC and W-1. The main chat reads the numbers and judges (a difference under 30 MB counts only when three tours per switch state agree: then it asks for the cards A-MORE).

1. Run this line. It compares the ON run with the OFF run and copies the result to the transfer folder as memlean-compare-summary.md.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $on = (Get-Content (Join-Path $T 'memlean-on-run.txt')).Trim(); $off = (Get-Content (Join-Path $T 'memlean-off-run.txt')).Trim(); powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk-parse.ps1" -RunDir $on -Compare $off; Copy-Item (Join-Path $on 'summary.md') (Join-Path $T 'memlean-compare-summary.md'); (Select-String -Path (Join-Path $T 'memlean-compare-summary.md') -SimpleMatch 'Difference (this run - the other run)').Count
   ```
   You should see: A number of **1** (the difference section is there). Tell the main chat that memlean-on-summary.md, memlean-off-summary.md and memlean-compare-summary.md are in _transfer.

Result: Pass / Fail / N/A · note:

### A-INV — The block headers still come with InvSkipBlock ON  (`memlean` · switch: InvSkipBlock)

L5 changes how an announced block is handled. The app gets its block headers as before: this card counts the header lines of 3 minutes in front, with the three switches ON (as A-TOUR-ON left them). Limit: TIV's own 30 s poll also writes both lines, so this card shows that headers still arrive; it cannot tell the inventory-driven request from the poll. The proof of the unchanged request is the code read (P131) and the csh grid.

1. Run this line. It makes the log buffer 16 MB (a small buffer can lose the line) and empties it.
   ```
   adb -d logcat -G 16M; adb -d logcat -c
   ```
   You should see: It ends without an error.
2. Open Spixi and stay on Chats for 3 minutes (the screen on). Then run this line (the whole log into a file, then two counts).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\memlean-inv-log.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch 'Requesting block headers from').Count; (Select-String -Path $f -Pattern 'Processed [1-9][0-9]* block headers').Count
   ```
   You should see: Two numbers, each **1 or more** (the app asked for headers and received some in these 3 minutes). Write both into the note.

Result: Pass / Fail / N/A · note:

### A-PIC — No picture missing after a background trim  (`memlean` · switch: CacheTrim, MemCollect)

The trim empties the preview, avatar and document caches; each refills on demand. Nothing may be missing after it.

1. Run this line. It makes the log buffer 16 MB (a small buffer can lose the line) and empties it.
   ```
   adb -d logcat -G 16M; adb -d logcat -c
   ```
   You should see: It ends without an error.
2. Open Spixi. Open Seed 56 and scroll up through 20 photos. Open its chat info (the name at the top): look at the shared photos. Go back to Chats.
   You should see: Every tile shows its picture.
3. Press Home on the phone. Wait 10 seconds. Run this line (the app is in the background now).
   ```
   adb -d shell am send-trim-memory com.ixilabs.spixi.dev BACKGROUND
   ```
   You should see: It ends without an error.
4. Wait 10 seconds. Run this line (the whole log into a file, then the count of the trim line of this batch).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\memlean-pic-log.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -Pattern '\[P1\] cachetrim level=40 drops=[1-9]').Count
   ```
   You should see: **1 or more**.
5. Open Spixi from the app list. Open Seed 56 and scroll through the same photos.
   You should see: Every tile shows its picture (a short re-load is fine; no broken-picture icon; no tile stays empty).
6. Open its chat info. Tap a shared photo. Close it. Tap "Show in chat" on a shared photo (if your chat info offers it).
   You should see: The shared tiles show their pictures; the photo opens; Show in chat jumps to it. No "no such item" or empty answer.
7. Go to Chats, then Contacts. Open one contact with a photo.
   You should see: The avatars in Chats and Contacts and on the contact page show their pictures.

Result: Pass / Fail / N/A · note:

### A-STALL — No stall at the return: ten background and return cycles  (`memlean` · switch: MemCollect)

Five quick returns (inside 3 s: no collection runs) and five slow ones (after 5 s: one collection each, in the background).

1. Run this line. It makes the log buffer 16 MB (a small buffer can lose the line) and empties it.
   ```
   adb -d logcat -G 16M; adb -d logcat -c
   ```
   You should see: It ends without an error.
2. Chats in front. Five times: press Home, then within 2 seconds tap Spixi in Recents (or its icon).
   You should see: Each time Chats shows at once and scrolls at once (no freeze, no black screen).
3. Five times: press Home, count 5 seconds, tap Spixi again.
   You should see: Each time Chats shows at once and scrolls at once.
4. Run this line (the whole log into a file, then the count of collections).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\memlean-stall-log.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch '[P1] memgc why=').Count; (Select-String -Path $f -SimpleMatch '[P1] memgc why=trim').Count
   ```
   You should see: Two numbers. The first is **5** (one collection per slow return, by the timer or by a trim that Android sent first; none for the quick ones); 4 or 6 is a Pass when one return was close to 3 s: say so. The second (the trim ones) is information. Write both numbers into the note.

Result: Pass / Fail / N/A · note:

### A-MORE — Two more OFF / ON pairs (ONLY if the main chat asks)  (`memlean` · switch: MemCollect, CacheTrim, InvSkipBlock)

N/A unless the main chat asks: by the research a difference under 30 MB counts only when three tours per switch state agree.

1. Do A-TOUR-OFF, A-TOUR-ON and A-CMP again, two times, in one sitting. Before each copy step, rename the files of the earlier pair in _transfer (add -2 or -3 to their names), so nothing is overwritten.
   You should see: Two more pairs, each Tour: VALID.

Result: Pass / Fail / N/A · note:

### A-END — App lock and Developer mode as before  (`memlean` · switch: none)

1. Run this line. It removes the script from the phone and a temporary copy the script may have left (no error when they are absent).
   ```
   adb -d shell rm -f /data/local/tmp/memlean-switches.sh; adb -d shell run-as com.ixilabs.spixi.dev rm -f /data/data/com.ixilabs.spixi.dev/shared_prefs/com.ixilabs.spixi.dev_preferences.xml.memlean
   ```
   You should see: It ends without an error. (If A-SW failed with "run-as: package not debuggable", the second command prints that same line here: that is fine.)
2. On the phone: Account › Privacy: App lock as before. Developer mode as before.
   You should see: The settings are as before the walk. The three switches are ON (A-TOUR-ON set them).

Result: Pass / Fail / N/A · note:

## 4 · Apple walk (later)

Not today.

### I-1 — iPhone and Mac: later  (`mediagate` · switch: AutoWord)

The Apple rows come with the next Apple walk, on the iPhone dev build and the Mac build of a tree with this batch. On the iPhone and the Mac the page store is emptied only by a new install or by "Delete all data" in a second account, so the Apple walk does the steps of A-1 there (Off: the GIF waits for a tap; a tap loads that one GIF). Mark **N/A** today.

Result: Pass / Fail / N/A · note:

### AP-1 — Apple later  (`memlean` · switch: CacheTrim, InvSkipBlock)

CI compiles Windows only; the Apple sitting compiles the batch first (MemoryFlags, SharedItems.cs, CacheTrimRules.cs, InvSkipRules.cs, NetworkProtocol.cs; BackgroundMemory.cs and the trim are Android only).

1. iPhone and Mac: open a chat with photos, then its chat info. Tap a shared photo; Show in chat.
   You should see: The tiles show their pictures; the photo opens; Show in chat jumps to it.
2. Mac: the dev log (ixian.log) holds **[P1] flags memlean memcollect=1 cachetrim=1 invskipblock=1** once.
   You should see: The line is there.

Result: Pass / Fail / N/A · note:
