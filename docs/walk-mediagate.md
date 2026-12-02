# Walk — mediagate (C# gives "Load pictures and GIFs" to the chat page)

The same cards are the page "Spixi walk — mediagate" (https://claude.ai/artifact/3tJBCbYvu8GaHydPUZyc6T, built from this file by one script: the commands and the "You should see" lines are compared one to one; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

Batch `mediagate` (branch `work/mediagate`; switch `MediaAutoFlags.AutoWord`, preference `flagMediaAutoWord`, absent = ON). It rides merge train 4 with `winstore` (ruling 1979 (2)): the train session folds the set-up cards S-1 … S-3 and A-0 / A-BUILD into the train's own set-up and keeps the W- and A- rows whole. What the rows prove: with "Load pictures and GIFs" Off in Spixi's settings and an EMPTY page store, a chat shows a GIF from tenor or giphy as a tile that waits for a tap — it does not load the GIF by itself.

★ L149 — your test account and its data stay. Copy the data folder first (S-1). **Never** Delete account, never `adb uninstall`, never `pm clear`; every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. ★ Windows = Ctrl+F5 (#1844 (1)), never `dotnet build` (#663). `adb install` does not start the app: open Spixi on the phone by hand. A log extract goes to a FILE in `Claude outputs\_transfer\`; the card asks only for the count it prints.

Two limits by design (no row tests them; do not log them as fails): a switch change made while a chat is OPEN reaches that chat only when it is opened again (an On) or at its next redraw for GIFs not loaded yet (an Off) — every row below closes Spixi or re-opens the chat after a change.

⚠ Known gap (not this batch; a question for Damir in the status doc): while the page store is EMPTY, Account › Privacy shows "Load pictures and GIFs" as **On** even when Spixi keeps Off. From S-3 until W-5, do **not** open Account › Privacy (neither that switch nor "Download photos automatically").

No card of this sheet copies, removes or puts back a page store: the empty store comes from the standard wipe of S-3 (or, with `winstore` in the build, from its FIRST start with this data folder — see S-3), as in every walk with a wipe (WALK #1835). The earlier cards W-1 (Off) and W-2 (copy and remove the store) are gone: their copy-and-restore lines drew a new data-risk finding in each of three review rounds (rule 9, DECISIONS 2292); "Off" is now set in S-1, before the wipe.

## 0 · Set-up

### S-0 — A chat with a GIF (once, before S-1)  (`mediagate` · switch: none)

The rows need ONE chat between the phone and the Windows test account that holds a GIF as a picture TILE (a GIPHY link, or a direct `media.tenor.com` / `i.giphy.com` link). The keyboard's GIF button sends a Tenor PAGE link (`tenor.com/view/…`): Spixi shows it as a blue link, never as a tile, so it does not count.

1. Look for such a chat on Windows.
   You should see: A chat with a GIF (not a still picture, not a blue link) that shows as a GIF tile or plays. There is one: write its contact name in the note and go to S-1.
2. There is none: on the phone, open giphy.com in the browser (not the GIPHY app: it can copy a short `gph.is` link). Open any GIF. Tap Share, then Copy link (it starts with `https://giphy.com/gifs/`).
   You should see: The link is copied.
3. Open the chat with the Windows test account in Spixi on the phone. Paste the link as the WHOLE message. Send it.
   You should see: The message shows as a GIF tile or picture on the phone (not a blue link). Within a minute it shows on Windows too. A blue link = not a GIPHY link: do step 2 again.

Result: Pass / Fail / N/A · note:

### S-1 — Set Off, then copy the data folder FIRST (Windows)  (`mediagate set-up` · switch: none)

Spixi keeps its own copy of "Load pictures and GIFs" outside the page store; this card sets it Off before the wipe of S-3 empties the page store.

1. Start the Spixi you have now (any build of November 2026 or newer). Go to Account › Privacy. Write in the note how "Load pictures and GIFs" is (On or Off). W-END sets it back to this value.
   You should see: The switch shows your value.
2. Set "Load pictures and GIFs" **Off**. If it already shows Off, tap it twice (On, then Off), so Spixi's own copy is Off too.
   You should see: The switch shows Off.
3. Close Spixi. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-mediagate-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-mediagate-…** is in Documents, and no red error.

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

C# and the chat html changed: wipe, then Ctrl+F5. Never dotnet build for Windows (#663). Without the batch `winstore` in the build, the wipe also empties the page store (it lives beside Spixi.exe): pins, drafts and the switch "Load pictures and GIFs" show their defaults once (WALK #1835). With `winstore` in the build, its first start uses a new, empty page store in `%LOCALAPPDATA%\Spixi\WebView2` (in train 4 this card comes before the `winstore` cards). Only the FIRST start of a `winstore` build with this data folder gives an empty store: on a re-walk, or when S-1 ran in a `winstore` build, the store keeps S-1's Off and W-3 proves only the Off — write that in the W-3 note. W-3 needs the empty store: until W-BUILD, do not open a chat and do not open Account › Privacy.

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

The Apple rows come with the next Apple walk, on the iPhone dev build and the Mac build of a tree with this batch. On the iPhone and the Mac the page store is emptied only by a new install or by "Delete all data" in a second account, so the Apple walk does the steps of A-1 there (Off: the GIF waits for a tap; a tap loads that one GIF). Mark **N/A** today.

Result: Pass / Fail / N/A · note:
