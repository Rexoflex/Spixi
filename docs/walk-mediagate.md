# Walk — mediagate (C# gives "Load pictures and GIFs" to the chat page)

The same cards are the page "Spixi walk — mediagate" (one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

Batch `mediagate` (branch `work/mediagate`; switch `MediaAutoFlags.AutoWord`, preference `flagMediaAutoWord`, absent = ON). It rides merge train 4 with `winstore` (ruling 1979 (2)): the train session folds the set-up cards S-1 … S-3 and A-0 / A-BUILD into the train's own set-up and keeps the W- and A- rows whole. What the rows prove: with "Load pictures and GIFs" Off in Spixi's settings and an EMPTY page store, a chat shows a GIF from tenor or giphy as a tile that waits for a tap — it does not load the GIF by itself.

★ L149 — your test account and its data stay. Copy the data folder first (S-1). **Never** Delete account, never `adb uninstall`, never `pm clear`; every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. ★ Windows = Ctrl+F5 (#1844 (1)), never `dotnet build` (#663). `adb install` does not start the app: open Spixi on the phone by hand. A log extract goes to a FILE in `Claude outputs\_transfer\`; the card asks only for the count it prints.

Two limits by design (no row tests them; do not log them as fails): a switch change made while a chat is OPEN reaches that chat only when it is opened again (an On) or at its next redraw for GIFs not loaded yet (an Off) — every row below closes Spixi or re-opens the chat after a change.

⚠ Known gap (not this batch; a question for Damir in the status doc): while the page store is EMPTY, Account › Privacy shows "Load pictures and GIFs" as **On** even when Spixi keeps Off. Between W-2 and W-5, do **not** touch Account › Privacy (neither that switch nor "Download photos automatically").

## 0 · Set-up

### S-0 — A chat with a GIF (once, before S-1)  (`mediagate` · switch: none)

The rows need ONE chat between the phone and the Windows test account that holds a GIF from the keyboard (tenor or giphy).

1. Look for such a chat on Windows.
   You should see: A chat with a GIF picture in it. There is one: write its contact name in the note and go to S-1.
2. There is none: on the phone, open the chat with the Windows test account. Tap the keyboard's GIF button. Pick any GIF. Send it.
   You should see: The GIF shows in the chat on the phone. Within a minute it shows on Windows too.

Result: Pass / Fail / N/A · note:

### S-1 — Copy the data folder FIRST (Windows)  (`mediagate set-up` · switch: none)

1. Close Spixi. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-mediagate-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-mediagate-…** is in Documents.

Result: Pass / Fail / N/A · note:

### S-2 — Get the branch work/mediagate  (`mediagate set-up` · switch: none)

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

C# and the chat html changed: wipe, then Ctrl+F5. Never dotnet build for Windows (#663).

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

1. Press **Ctrl+F5**. Go to Account › Privacy. Note how "Load pictures and GIFs" is now (On or Off) in the note. Set it **Off**.
   You should see: The switch shows Off.
2. Open the chat of S-0.
   You should see: The GIF shows as a tile with a play button. It does not move.
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### W-2 — Empty the page store (copy it first)  (`mediagate` · switch: AutoWord)

The page store is where the page keeps pins, drafts and its copy of "Load pictures and GIFs". These lines copy it, then remove it. The two places: beside `Spixi.exe` (the build folder) and `%LOCALAPPDATA%\Spixi\WebView2` (with the batch `winstore` in the build). The lines take whichever exists.

1. Spixi is closed. Run this line (the copy).
   ```
   $old = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"; $new = "$env:LOCALAPPDATA\Spixi\WebView2"; $bk = "$env:USERPROFILE\Documents\Spixi-webview-copy-mediagate"; Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $bk; New-Item -ItemType Directory -Force $bk | Out-Null; if (Test-Path $old) { Copy-Item -Recurse $old "$bk\old" }; if (Test-Path $new) { Copy-Item -Recurse $new "$bk\new" }; Get-ChildItem $bk | Select-Object -ExpandProperty Name
   ```
   You should see: It prints **old**, or **new**, or both.
2. Run this line (the remove).
   ```
   $old = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"; $new = "$env:LOCALAPPDATA\Spixi\WebView2"; Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $old, $new; Test-Path $old, $new
   ```
   You should see: **False** and **False**.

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

This build has no Developer row for `flagMediaAutoWord` on Windows or Android (like the switches of `imgurl`), so the walk cannot turn it off. The pins hold the OFF path: `scripts/pins-mediagate/a-shell.mjs` (a `setCaps` with neither word: the key alone decides, both key states) and the C# harness `MediaAutoTests` (switch OFF → no word). Mark **N/A**.

Result: Pass / Fail / N/A · note:

### W-END — Put the page store back  (`mediagate` · switch: none)

Your pins, drafts and other page settings come back from the copy of W-2.

1. Close Spixi. Run this line.
   ```
   $old = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"; $new = "$env:LOCALAPPDATA\Spixi\WebView2"; $bk = "$env:USERPROFILE\Documents\Spixi-webview-copy-mediagate"; if (Test-Path "$bk\old") { Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $old; Copy-Item -Recurse "$bk\old" $old }; if (Test-Path "$bk\new") { Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $new; New-Item -ItemType Directory -Force (Split-Path $new) | Out-Null; Copy-Item -Recurse "$bk\new" $new }; Test-Path $old, $new
   ```
   You should see: **True** for each place that W-2 step 1 printed (old → the first, new → the second).
2. Press **Ctrl+F5**. Look at the chat list.
   You should see: The pins you had at W-2 are back.
3. Go to Account › Privacy. Set "Load pictures and GIFs" as W-1 noted it (if it already shows that value, tap it twice, so Spixi's own copy matches it too).
   You should see: The switch is as you had it before W-1.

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

1. Account › Privacy. Note how "Load pictures and GIFs" is now (On or Off). Set it **Off**.
   You should see: The switch shows Off.
2. Open the chat of S-0.
   You should see: The GIF shows as a tile with a play button. It does not load or move by itself.
3. Tap the play button.
   You should see: That GIF loads and plays.
4. Account › Privacy. Set "Load pictures and GIFs" as step 1 noted it.
   You should see: The switch is as you had it.

Result: Pass / Fail / N/A · note:

### A-2 — The switch OFF (the old path)  (`mediagate` · switch: AutoWord)

No Developer row for `flagMediaAutoWord` on Android (see W-6). The pins hold the OFF path. Mark **N/A**.

Result: Pass / Fail / N/A · note:

## 3 · Apple

### I-1 — iPhone and Mac: later  (`mediagate` · switch: AutoWord)

The Apple rows come with the next Apple walk: the iPhone dev build and the Mac build of a tree with this batch; then W-1, W-3 (on the iPhone and the Mac the page store is emptied only by a new install or "Delete all data" in a second account, so I-1 checks W-1 and the tap of W-4), W-4. Mark **N/A** today.

Result: Pass / Fail / N/A · note:
