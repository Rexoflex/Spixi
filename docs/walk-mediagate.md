# Walk — mediagate (C# gives "Load pictures and GIFs" to the chat page)

The same cards are the page "Spixi walk — mediagate" (https://claude.ai/artifact/3tJBCbYvu8GaHydPUZyc6T, version `1796236180-6ca7`, built from this file by one script: the commands and the "You should see" lines are compared one to one; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

Batch `mediagate` (branch `work/mediagate`; switch `MediaAutoFlags.AutoWord`, preference `flagMediaAutoWord`, absent = ON). It rides merge train 4 with `winstore` (ruling 1979 (2)): the train session folds the set-up cards S-1 … S-3 and A-0 / A-BUILD into the train's own set-up and keeps the W- and A- rows whole. What the rows prove: with "Load pictures and GIFs" Off in Spixi's settings and an EMPTY page store, a chat shows a GIF from tenor or giphy as a tile that waits for a tap — it does not load the GIF by itself.

★ L149 — your test account and its data stay. Copy the data folder first (S-1). **Never** Delete account, never `adb uninstall`, never `pm clear`; every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. ★ Windows = Ctrl+F5 (#1844 (1)), never `dotnet build` (#663). `adb install` does not start the app: open Spixi on the phone by hand. A log extract goes to a FILE in `Claude outputs\_transfer\`; the card asks only for the count it prints.

Two limits by design (no row tests them; do not log them as fails): a switch change made while a chat is OPEN reaches that chat only when it is opened again (an On) or at its next redraw for GIFs not loaded yet (an Off) — every row below closes Spixi or re-opens the chat after a change.

⚠ Known gap (not this batch; a question for Damir in the status doc): while the page store is EMPTY, Account › Privacy shows "Load pictures and GIFs" as **On** even when Spixi keeps Off. Between W-2 and W-5, do **not** touch Account › Privacy (neither that switch nor "Download photos automatically").

## 0 · Set-up

### S-0 — A chat with a GIF (once, before S-1)  (`mediagate` · switch: none)

The rows need ONE chat between the phone and the Windows test account that holds a GIF as a picture TILE (a GIPHY link, or a direct `media.tenor.com` / `i.giphy.com` link). The keyboard's GIF button sends a Tenor PAGE link (`tenor.com/view/…`): Spixi shows it as a blue link, never as a tile, so it does not count.

1. Look for such a chat on Windows.
   You should see: A chat with a GIF that shows as a GIF tile or picture (not a blue link). There is one: write its contact name in the note and go to S-1.
2. There is none: on the phone, open giphy.com in the browser (not the GIPHY app: it can copy a short `gph.is` link). Open any GIF. Tap Share, then Copy link (it starts with `https://giphy.com/gifs/`).
   You should see: The link is copied.
3. Open the chat with the Windows test account in Spixi on the phone. Paste the link as the WHOLE message. Send it.
   You should see: The message shows as a GIF tile or picture on the phone (not a blue link). Within a minute it shows on Windows too. A blue link = not a GIPHY link: do step 2 again.

Result: Pass / Fail / N/A · note:

### S-1 — Copy the data folder FIRST (Windows)  (`mediagate set-up` · switch: none)

1. Start the Spixi you have now. Go to Account › Privacy. Write in the note how "Load pictures and GIFs" is (On or Off). W-END sets it back to this value.
   You should see: The switch shows your value.
2. Close Spixi. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-mediagate-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-mediagate-…** is in Documents.
3. Run this line too. It keeps a spare copy of the page store beside Spixi.exe (S-3's wipe empties that place); it prints False when there is none.
   ```
   $old = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"; if (Test-Path $old) { Copy-Item -Recurse $old ("$env:USERPROFILE\Documents\Spixi-webview-before-mediagate-" + (Get-Date -Format yyyyMMdd-HHmm)) -ErrorAction Stop }; Test-Path $old
   ```
   You should see: **True** (a folder **Spixi-webview-before-mediagate-…** is in Documents) or **False** (no store there).

Result: Pass / Fail / N/A · note:

### S-2 — Get the branch work/mediagate  (`mediagate set-up` · switch: none)

1. Run the first line (no changed file may show; else save it first).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: A line that starts with **##** and names the current branch, with no changed file listed.
2. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
   ```
   You should see: It ends without an error.
3. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/mediagate
   ```
   You should see: **Switched to branch 'work/mediagate'** (or a new branch set up to track origin/work/mediagate).
4. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/mediagate
   ```
   You should see: The two hashes are **equal**.

Result: Pass / Fail / N/A · note:

### S-3 — The Windows build (wipe, then Ctrl+F5)  (`mediagate set-up` · switch: none)

C# and the chat html changed: wipe, then Ctrl+F5. Never dotnet build for Windows (#663). Without the batch `winstore` in the build, the wipe also empties the page store (it lives beside Spixi.exe): pins, drafts and the switch "Load pictures and GIFs" show their defaults once (WALK #1835). With `winstore` the page store stays in `%LOCALAPPDATA%\Spixi\WebView2`.

1. Close Visual Studio. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; Remove-Item -Recurse -Force -ErrorAction SilentlyContinue Spixi\bin, Spixi\obj; Test-Path Spixi\bin, Spixi\obj
   ```
   You should see: **False** and **False**.
2. Open SPIXI.sln, select the **Debug** configuration and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your test account. A build error: paste it in the main chat (the first Windows compile on the PC of `SpixiFlags.cs` and of the changed line of `SingleChatPage.xaml.cs`; redesign-ci compiles them first on the pull request).
3. Do not open a chat. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

## 1 · Windows

### W-BUILD — Is this the new build?  (`mediagate` · switch: AutoWord)

Only this build writes the `[FLAGS] mediagate` line. The line goes into a file; you give only the count.

1. Press **Ctrl+F5** in Visual Studio. Open the chat of S-0. Close Spixi.
   You should see: Spixi started and showed the chat.
2. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\mediagate-win-flags.txt"; Select-String -Path "$env:USERPROFILE\Documents\Spixi\ixian.log" -SimpleMatch "[FLAGS] mediagate autoword=1" | Out-File $f; (Get-Content $f | Where-Object { $_ -match 'FLAGS' }).Count
   ```
   You should see: A number of **1 or more** (the line `[FLAGS] mediagate autoword=1`). 0 = the old build: do S-3 again.

Result: Pass / Fail / N/A · note:

### W-1 — Set "Load pictures and GIFs" Off  (`mediagate` · switch: AutoWord)

This writes the page's key AND Spixi's own copy of the setting.

1. Press **Ctrl+F5**. Go to Account › Privacy. Set "Load pictures and GIFs" **Off**. If it already shows Off, tap it twice (On, then Off), so Spixi's own copy is Off too.
   You should see: The switch shows Off.
2. Open the chat of S-0.
   You should see: The GIF shows as a tile with a play button. It does not move.
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### W-2 — Empty the page store (copy it first)  (`mediagate` · switch: AutoWord)

The page store is where the page keeps pins, drafts and its copy of "Load pictures and GIFs". These lines copy it, then remove it. The two places: beside `Spixi.exe` (the build folder) and `%LOCALAPPDATA%\Spixi\WebView2` (with the batch `winstore` in the build). The lines take whichever exists.

1. Close Spixi. Close every msedgewebview2 process (Task Manager). Run this line (the copy). Each place is copied into a folder that ends in `.part` and gets its final name only when the copy is whole. It stops if an older copy folder is there.
   ```
   $old = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"; $new = "$env:LOCALAPPDATA\Spixi\WebView2"; $bk = "$env:USERPROFILE\Documents\Spixi-webview-copy-mediagate"; if (Test-Path $bk) { throw "A copy folder is already there: rename the folder Spixi-webview-copy-mediagate in Documents, then run this line again" }; New-Item -ItemType Directory $bk | Out-Null; if (Test-Path $old) { Copy-Item -Recurse $old "$bk\old.part" -ErrorAction Stop; Rename-Item "$bk\old.part" "old" -ErrorAction Stop }; if (Test-Path $new) { Copy-Item -Recurse $new "$bk\new.part" -ErrorAction Stop; Rename-Item "$bk\new.part" "new" -ErrorAction Stop }; Get-ChildItem $bk | Select-Object -ExpandProperty Name
   ```
   You should see: It prints **old**, or **new**, or both — never a name that ends in `.part`. Nothing printed: the page store is in neither place — stop, mark Fail, write "no store found", and run the clean-up line of step 2. A red error: the store is not touched; close every msedgewebview2 process, run the clean-up line of step 2, then this line again.
2. Only after a red error or "nothing printed" in step 1: run this clean-up line, then go back to step 1 (or stop after "nothing printed"). After a good step 1, skip this step. It refuses when a copied store place is already gone, because its copy is then the only one.
   ```
   $old = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"; $new = "$env:LOCALAPPDATA\Spixi\WebView2"; $bk = "$env:USERPROFILE\Documents\Spixi-webview-copy-mediagate"; if (((Test-Path "$bk\old") -and -not (Test-Path $old)) -or ((Test-Path "$bk\new") -and -not (Test-Path $new))) { throw "A store place is gone and its copy is here: the copy is the only one. Do not remove it; write this in the note" }; Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $bk; Test-Path $bk
   ```
   You should see: **False**.
3. Run this line (the remove). It removes a place only when its copy is there.
   ```
   $old = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"; $new = "$env:LOCALAPPDATA\Spixi\WebView2"; $bk = "$env:USERPROFILE\Documents\Spixi-webview-copy-mediagate"; if ((Test-Path $old) -and -not (Test-Path "$bk\old")) { throw "No copy of the store beside Spixi.exe: do step 1" }; if ((Test-Path $new) -and -not (Test-Path "$bk\new")) { throw "No copy of the store in LOCALAPPDATA: do step 1" }; if (Test-Path $old) { Remove-Item -Recurse -Force $old }; if (Test-Path $new) { Remove-Item -Recurse -Force $new }; Test-Path $old, $new
   ```
   You should see: **False** and **False**. True or a red error: close every msedgewebview2 process (Task Manager) and run the line again.

Result: Pass / Fail / N/A · note:

### W-3 — The empty store: the GIF waits for a tap  (`mediagate` · switch: AutoWord)

The proof of the batch. Do NOT open Account › Privacy in this card (the known gap above).

1. Press **Ctrl+F5**. Open the chat of S-0. Wait 10 seconds.
   You should see: The GIF shows as a tile with a play button. It does **not** load or move by itself. (Before this batch it loaded and played.)
2. Scroll the chat up and down once.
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

### W-END — Put the page store back  (`mediagate` · switch: none)

Your pins, drafts and other page settings come back from the copy of W-2. (Without `winstore`, S-3's wipe had already reset them once: the copy holds what the page had at W-2.)

1. Close Spixi. Run this line (the put-back). It stops before it removes anything when the copy is not there.
   ```
   $old = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"; $new = "$env:LOCALAPPDATA\Spixi\WebView2"; $bk = "$env:USERPROFILE\Documents\Spixi-webview-copy-mediagate"; if (-not (Test-Path $bk)) { throw "No copy: W-2 did not run" }; if ((Test-Path "$bk\old.part") -or (Test-Path "$bk\new.part")) { throw "An unfinished copy is there: do not put it back; write this in the note" }; if (Test-Path "$bk\old") { if (Test-Path $old) { Remove-Item -Recurse -Force $old -ErrorAction Stop }; Copy-Item -Recurse "$bk\old" $old -ErrorAction Stop }; if (Test-Path "$bk\new") { if (Test-Path $new) { Remove-Item -Recurse -Force $new -ErrorAction Stop }; New-Item -ItemType Directory -Force (Split-Path $new) | Out-Null; Copy-Item -Recurse "$bk\new" $new -ErrorAction Stop }; Test-Path $old, $new
   ```
   You should see: **True** for each place that W-2 step 1 printed (old → the first, new → the second). A red error: close every msedgewebview2 process (Task Manager) and run the line again.
2. Press **Ctrl+F5**. Look at the chat list.
   You should see: The pins you had at W-2 are back.
3. Go to Account › Privacy. Set "Load pictures and GIFs" as S-1 noted it (if it already shows that value, tap it twice, so Spixi's own copy matches it too).
   You should see: The switch is as S-1 noted.
4. Only when step 2 passed: run this line (it removes the copy of W-2, so a later walk can make a new one).
   ```
   Remove-Item -Recurse -Force -ErrorAction SilentlyContinue "$env:USERPROFILE\Documents\Spixi-webview-copy-mediagate"; Test-Path "$env:USERPROFILE\Documents\Spixi-webview-copy-mediagate"
   ```
   You should see: **False**.

Result: Pass / Fail / N/A · note:

## 2 · Android

### A-0 — Save the backup  (`mediagate set-up` · switch: none)

1. On the phone: Account › Backup. Save a backup.
   You should see: The backup is saved.

Result: Pass / Fail / N/A · note:

### A-BUILD — The dev Release build of work/mediagate on the phone  (`mediagate set-up` · switch: AutoWord)

The data stays (adb -d install -r). Do not wipe Spixi\bin\x64 (the Windows build and its page store).

1. Run this line (it wipes ONLY the Android build folders).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; Remove-Item -Recurse -Force -ErrorAction SilentlyContinue Spixi\bin\Release\net10.0-android, Spixi\obj; Test-Path Spixi\bin\Release\net10.0-android, Spixi\obj
   ```
   You should see: **False** and **False**.
2. Run the build line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true
   ```
   You should see: The end of the output says **0 Error(s)**.
3. Run the install line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.
4. Open Spixi on the phone by hand (adb install does not start it). Unlock it if it asks. Open the chat of S-0. Account › Developer › the log. Search for [FLAGS] mediagate.
   You should see: The log has the line **[FLAGS] mediagate autoword=1**.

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

## 3 · Apple

### I-1 — iPhone and Mac: later  (`mediagate` · switch: AutoWord)

The Apple rows come with the next Apple walk, on the iPhone dev build and the Mac build of a tree with this batch. On the iPhone and the Mac the page store is emptied only by a new install or by "Delete all data" in a second account, so the Apple walk does W-1 (Off: the GIF waits for a tap) and W-4 (a tap loads that one GIF). Mark **N/A** today.

Result: Pass / Fail / N/A · note:
