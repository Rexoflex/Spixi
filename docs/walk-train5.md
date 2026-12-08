# Walk — train 5

The same cards are the page "Spixi walk — train 5" (one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

Merge train 5 (`work/train5` on `redesign/frontend`) joins two batches into ONE build and ONE walk: **idlefix** — item 1: the ring that shows while a chat page loads turns 8 times (about 6 seconds) and stops, and turns again when a chat is attached and its messages are not shown yet, so the hidden spare chat page behind Chats stops drawing frames (no switch); item 2: an "unobserved task exception" no longer forces a disk write (switch flagUnobservedRateLimit, a Developer row, default ON); **bgpause** — on Android, with its switch flagNetPause ON, Spixi pauses its network 10 s after it leaves the screen (and 10 s after a push starts it with no screen), never during a call or a file transfer, and connects once when it comes back (item 1); with push Off the Android note says that new messages appear when you open Spixi (item 2, no switch). The switch flagNetPause ships OFF; the walk turns it ON by its Developer row. Each card names its batch and its switch, so a failed card can be answered by "switch off". Time: set-up about 15 minutes, Windows about 30, the Android build about 25, the Android rows about 100 (idlefix about 27 with A-IDLE about 8; bgpause about 75 with A-BG-SB1 alone about 25) — about 3 hours (the Apple part is later). ★ L149 — your test account and its data stay. Copy the data folder first (S-COPY). **Never** Delete account on the test account, never `adb uninstall`, never `pm clear`, never `run-as`; every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. ★ While the netpause row is ON, send NO IXI from the test account: a payment right after a return may not be sent (#2369). The walk sends no IXI. Your daily Motorola only SENDS. ★ Windows = Ctrl+F5 (#1844 (1)), never `dotnet build` for a run (#663); after a close, wait 5 seconds before the next start. `adb install` does not start the app: open Spixi on the phone by hand. An extract goes only to a file in `Claude outputs\_transfer\`; the card asks only for the count it prints. A switch row acts at the NEXT start. One card is open at a time. Do each numbered step, compare with the blue line under it, tap the number to tick it. Then mark the card: it opens the next one. At the end press **Copy results** and paste them in the main chat.

Made from ONE row list (this page and docs/walk-train5.md), from the cards of docs/walk-idlefix.md (19) and docs/walk-bgpause.md (19): every card keeps its id and its text, but for the changes the handoff docs/handoff-2026-12-08-train5.md lists. The set-up of the train folds idlefix S-COPY, S-NOTE, S-BRANCH, S-WIN, T-A0, T-ABUILD (now on work/train5) and keeps bgpause S-BG; two put-back cards (W-T5-END, A-T5-END) end the Windows and the Android part, because Developer mode and App lock must stay as set until the bgpause cards are done. No AUTO card: the rows unobservedlimit and netpause are not in the row table of the adb walk script. A-IDLE runs the main chat's script battery-a52s-3.ps1; A-BG-SB1 needs battery-a52s-5.ps1 (the main chat makes it before the walk; S-BG step 3 checks it).

## 0 · Set-up (Windows)

About 15 minutes. The copies FIRST (L149), then the branch work/train5, the wipe and the Windows build.

### S-COPY — Copy the data folder and the page stores FIRST (Spixi closed)  (`train 5 set-up` · switch: none)

L149: your test account and its data stay. The copies stay on this PC. Never Delete account on the test account; the walk sends no IXI.

1. Close Spixi.
   You should see: Spixi is closed.
2. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-train5-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-train5-…** is in Documents.
3. Run this line. It copies the page stores (they are kept under local app data).
   ```
   $s = "$env:LOCALAPPDATA\Spixi\WebView2"; if (Test-Path $s) { Copy-Item -Recurse $s ("$env:USERPROFILE\Documents\Spixi-webview2-copy-train5-" + (Get-Date -Format yyyyMMdd-HHmm)); 'copied' } else { 'none' }
   ```
   You should see: It prints **copied** (or **none**). No error.

Result: Pass / Fail / N/A · note:

### S-NOTE — Developer mode On (note how it was)  (`train 5 set-up` · switch: none)

A stored switch value acts only in Developer mode, and both batches turn their rows by it. W-T5-END and A-T5-END set it back at the end of the Windows and the Android part.

1. Start the Spixi you have now (**Ctrl+F5**, no wipe). Look for Account › Developer. Write in the note whether Developer mode is ON.
   You should see: The value is in the note.
2. If Account › Developer is not there, turn Developer mode on the way you always do (the 10 taps).
   You should see: Account › Developer is there.
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### S-BRANCH — Get the branch work/train5  (`train 5 set-up` · switch: none)

The train's branch: idlefix, then bgpause, merged on redesign/frontend. Step 6 proves that both batch heads are in it.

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
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/train5
   ```
   You should see: **Switched to branch 'work/train5'** (or a new branch set up to track origin/work/train5).
4. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/train5
   ```
   You should see: The two hashes are **equal**.
6. Run the next line. It checks that both batch heads are in this branch.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git merge-base --is-ancestor 726247f5c55e49283bb9e9d8b0d6dcb22162a50c HEAD; $a = $LASTEXITCODE; git merge-base --is-ancestor b1afffdba6fe3db09a30a65849db8c3610f66faa HEAD; "idlefix=" + ($a -eq 0) + " bgpause=" + ($LASTEXITCODE -eq 0)
   ```
   You should see: **idlefix=True bgpause=True**.

Result: Pass / Fail / N/A · note:

### S-WIN — The Windows build (wipe, then Ctrl+F5)  (`train 5 set-up` · switch: none)

C# and the html changed: wipe, then Ctrl+F5. Never dotnet build for Windows (#663). The wipe line deletes long paths too. The page store is not in the build folder: the wipe does not touch it.

1. Close Visual Studio and Spixi. Run this line.
   ```
   $r = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { 'NOT wiped' } else { 'wiped' }
   ```
   You should see: It prints **wiped**. **NOT wiped**: close every Spixi and Visual Studio window and run it again.
2. Open SPIXI.sln, select the **Debug** configuration and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your test account. A build error: paste it in the main chat (the first compile of this C# — idlefix: the body of the unobserved-exception handler in App.xaml.cs, UnobservedLogRules.cs, the UnobservedFlags block and its call in SpixiFlags.cs; bgpause: TransferManager.cs, DevPage.xaml.cs, NetPauseRules.cs, the NetPauseFlags block; both: two rows of SwitchRowRules.cs; redesign-ci compiles the Windows side first on the pull request; the Android-only files of bgpause compile first in T-ABUILD).
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

## 1 · Windows

About 30 minutes: idlefix about 15 (W-BUILD … W-END), then bgpause about 15 (W-BG-BUILD … W-BG-ROW), then W-T5-END.

### W-BUILD — Is this the new build?  (`idlefix item 2 (the exception log)` · switch: flagUnobservedRateLimit)

Only this build shows the new Developer row and writes the [FLAGS] idlefix line at every start. The line goes into a file; you give only the count.

1. Wait 5 seconds. Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: Train 5: the second-to-last row of the card (the last row is the netpause row of bgpause, card W-BG-BUILD) is **Unobserved task exceptions: no log flush per exception; one full entry, then one count line per 10 s window — flagUnobservedRateLimit (next start)**, and it is ON.
2. Close Spixi. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\idlefix-win-build.txt"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[FLAGS] idlefix unobservedlimit=1").Count
   ```
   You should see: A number of **1 or more** (the line `[FLAGS] idlefix unobservedlimit=1`). 0 = the old build: do S-WIN again.

Result: Pass / Fail / N/A · note:

### W-SPIN — A chat opens as today: one column, then the split view  (`idlefix item 1 (the spinner)` · switch: none (item 1 has no switch))

The ring that shows while a chat loads now turns 8 times (about 6 seconds) and stops; it turns again when a chat is attached and its messages are not shown yet. A normal open looks as before: the ring (often too short to see), then the conversation.

1. Wait 5 seconds. Press **Ctrl+F5**. Make the window narrow (one column: the chats list only). Stay on Chats for 10 seconds. Open a chat with many messages.
   You should see: The chat opens as before: a TURNING ring (if you see it at all), then the conversation. Never an empty white or dark box. A ring that stops after about 6 seconds of a very slow open is expected (not a fail); write it in the note.
2. Go back to Chats. Make the window wide (the split view: the chats list and the chat side by side). Wait 10 seconds. Open another chat. Then open a third chat.
   You should see: Each chat opens in the right pane as before: a turning ring (if seen), then the conversation.
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### W-SW — The switch row OFF, then ON (the state line)  (`idlefix item 2 (the exception log)` · switch: flagUnobservedRateLimit (this card turns it OFF and back ON))

The switch is read once per start; the state line is written at every start. A stored 0 acts only in Developer mode (S-NOTE).

1. Wait 5 seconds. Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Unobserved task exceptions: no log flush per exception; one full entry, then one count line per 10 s window — flagUnobservedRateLimit** **OFF**.
   You should see: The row shows OFF.
2. Close Spixi. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Wait until Chats shows. Close Spixi. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\idlefix-win-sw-off.txt"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[FLAGS] idlefix unobservedlimit=" | Select-Object -Last 1).Line
   ```
   You should see: The line `[FLAGS] idlefix unobservedlimit=0` (the last state line of the log).
3. Wait 5 seconds. Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Unobserved task exceptions: no log flush per exception; one full entry, then one count line per 10 s window — flagUnobservedRateLimit** **ON**. Close Spixi. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Wait until Chats shows. Close Spixi. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\idlefix-win-sw-on.txt"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[FLAGS] idlefix unobservedlimit=" | Select-Object -Last 1).Line
   ```
   You should see: The line `[FLAGS] idlefix unobservedlimit=1`.

Result: Pass / Fail / N/A · note:

### W-END — As before  (`idlefix set-up` · switch: none)

1. Wait 5 seconds. Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The row **Unobserved task exceptions: no log flush per exception; one full entry, then one count line per 10 s window — flagUnobservedRateLimit** is ON.
2. Close Spixi. Train 5: Developer mode stays On for the bgpause cards; W-T5-END sets it as S-NOTE noted.
   You should see: The idlefix row is as before the walk; Developer mode is still On.

Result: Pass / Fail / N/A · note:

### W-BG-BUILD — bgpause: the new Developer row (Windows)  (`item 1` · switch: NetPauseFlags.Pause (flagNetPause), its row)

Only a build with bgpause shows this row. On Windows the row is shown (the Developer page is the same on every platform) but nothing reads the switch: the pause code is compiled for Android only.

1. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: At the end of the card a row **Android: pause the network 10 s after the app leaves the screen — flagNetPause (default OFF; next start)**, and it shows **OFF** (the default). The six rows of mediagate2 are still above it.
2. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### W-BG-1 — bgpause: no pause on Windows (2 minutes behind another window)  (`item 1` · switch: flagNetPause (OFF))

On Windows and the Mac a window in the background stays connected (ruling #2337 (4)). The proof is two log lines that the build writes only when the network is paused: our `[BGPAUSE]` line and Core's `Isolating network clients` line (every pause of a network manager writes it). Both counts must stay the same.

1. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Go to Chats. Wait until the top bar shows no "Connecting".
   You should see: Chats, connected.
2. Run this line. Write the two numbers in the note.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\bgpause-win-1a.txt"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; $s = Get-Content $f; "bgpause=" + ($s | Select-String -SimpleMatch "[BGPAUSE]").Count + " " + "isolate=" + ($s | Select-String -SimpleMatch "Isolating network clients").Count
   ```
   You should see: **bgpause=0** and a number for isolate (write it).
3. Click another window (for example File Explorer) so that it covers Spixi. Wait 2 minutes. Then click Spixi.
   You should see: Spixi shows Chats. The top bar shows no "Connecting" (or it goes within 3 seconds).
4. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\bgpause-win-1b.txt"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; $s = Get-Content $f; "bgpause=" + ($s | Select-String -SimpleMatch "[BGPAUSE]").Count + " " + "isolate=" + ($s | Select-String -SimpleMatch "Isolating network clients").Count
   ```
   You should see: **bgpause=0** and the SAME isolate number as step 2.
5. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### W-BG-ROW — bgpause: the row has no effect on Windows  (`item 1` · switch: flagNetPause (this card turns it ON and back OFF))

The row stores its value (the Developer page is the same everywhere), but on Windows no code reads the switch, so it writes no state line and nothing pauses.

1. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Android: pause the network 10 s after the app leaves the screen — flagNetPause (default OFF; next start)** **ON**.
   You should see: The row shows ON.
2. Close Spixi. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Click another window so that it covers Spixi. Wait 1 minute. Then click Spixi. Close Spixi.
   You should see: Spixi was connected after the minute.
3. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\bgpause-win-row.txt"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; $s = Get-Content $f; "bgpause=" + ($s | Select-String -SimpleMatch "[BGPAUSE]").Count + " " + "flags=" + ($s | Select-String -SimpleMatch "[FLAGS] netpause").Count
   ```
   You should see: **bgpause=0 flags=0** (nothing on Windows reads the switch).
4. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Android: pause the network 10 s after the app leaves the screen — flagNetPause (default OFF; next start)** **OFF**. Close Spixi.
   You should see: The row showed OFF.

Result: Pass / Fail / N/A · note:

### W-T5-END — Developer mode as before (the end of the Windows part)  (`train 5 set-up` · switch: none)

W-END of idlefix and W-BG-ROW of bgpause put their rows back; this card puts Developer mode back.

1. Wait 5 seconds. Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The row **Unobserved task exceptions: no log flush per exception; one full entry, then one count line per 10 s window — flagUnobservedRateLimit** is ON and the row **Android: pause the network 10 s after the app leaves the screen — flagNetPause (default OFF; next start)** is OFF.
2. Developer mode as S-NOTE noted. Close Spixi.
   You should see: The settings are as before the walk.

Result: Pass / Fail / N/A · note:

## 2 · Android: the build

About 25 minutes: T-A0, S-BG, the train build on the phone (adb -d install -r; open Spixi by hand), A-BUILD.

### T-A0 — Save the backup, App lock Off, Developer mode On  (`train 5 set-up` · switch: none)

L149: never Delete account, never adb uninstall, never pm clear, never run-as (it does not work on the walk build).

1. On the phone: Account › Backup › save the backup file.
   You should see: The backup file is saved.
2. Account › Privacy: write App lock (On or Off) in the note. Set App lock Off.
   You should see: The value is in the note; App lock is Off (the idle script and the counts need it).
3. Look for Account › Developer. If it is not there, turn Developer mode on the way you always do (the 10 taps). Write in the note whether it was on.
   You should see: Account › Developer is there.

Result: Pass / Fail / N/A · note:

### S-BG — Before the bgpause cards  (`set-up` · switch: none)

The train page builds and installs ONE build for both batches of train 5 (its set-up cards: the data folder copied first (L149), the Windows build with Ctrl+F5, the Galaxy A52s build with adb -d install -r). These cards need that build, Developer mode On, and on the A52s App lock Off (the adb steps). Only the Galaxy A52s is on the USB cable (adb -d). Your daily Motorola only SENDS messages and calls in these cards: nothing is installed on it and no command runs on it.

1. On the A52s: Account › Notifications. Write in the note the value of **Instant delivery via OneSignal**. If it is Off, turn it On.
   You should see: The row shows On. The note holds the value it had.
2. On the Motorola: open the chat with the TEST account (the A52s).
   You should see: The chat is open on the Motorola.
3. On the PC: run this line. It checks that the measure script of card A-BG-SB1 is there (the main chat makes it before the walk).
   ```
   "script=" + (Test-Path "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\battery-a52s-5.ps1")
   ```
   You should see: **script=True**. **False**: tell the main chat; do every card but A-BG-SB1.

Result: Pass / Fail / N/A · note:

### T-ABUILD — The dev Release build of work/train5 on the phone  (`train 5 set-up` · switch: none)

The data stays (adb -d install -r). The first Android compile of this C# (both batches; the Android-only files of bgpause: NetPauseAndroid.cs and four lines of MauiProgram.cs). Do not wipe Spixi\bin\x64 (the Windows build). The Galaxy A52s keeps about 4 minutes of log: each count line runs AT ONCE after its steps.

1. Close Visual Studio. Run this line (it wipes ONLY the Android build folder and `Spixi\obj`).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes. The build text goes into a file in the transfer folder.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\train5-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**. If not: the file train5-android-build.txt holds the text; write in the note which file the `CS` error names.
3. Run this line. It empties the log buffer, then installs.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d logcat -G 16M; adb -d logcat -c; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.
4. Run this line.
   ```
   adb -d shell dumpsys package com.ixilabs.spixi.dev | findstr lastUpdateTime
   ```
   You should see: **lastUpdateTime=** with today's date and a time of the last minutes.
5. Open Spixi on the phone by hand (adb install does not start it). Unlock it if it asks.
   You should see: Spixi opens with your test account.

Result: Pass / Fail / N/A · note:

### A-BUILD — Is this the new build? (phone)  (`idlefix item 2 (the exception log)` · switch: flagUnobservedRateLimit)

1. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: Train 5: the second-to-last row (the last row is the netpause row of bgpause, card A-BG-BUILD) is **Unobserved task exceptions: no log flush per exception; one full entry, then one count line per 10 s window — flagUnobservedRateLimit (next start)**, and it is ON.
2. Run this line. It stops Spixi and empties the log.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: It ends without an error.
3. Open Spixi by hand. Wait until Chats shows. Then run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\idlefix-android-build.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[FLAGS] idlefix unobservedlimit=1").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] idlefix unobservedlimit=1`).

Result: Pass / Fail / N/A · note:

## 3 · Android rows

About 100 minutes. idlefix first, about 27 minutes (A-IDLE alone about 8; do not touch the phone while it runs): every idlefix card runs with flagNetPause OFF, as shipped. Then bgpause, about 75 minutes, from A-BG-BUILD (A-BG-SB1 alone about 25). Then A-T5-END. Each count line runs AT ONCE after its steps (the A52s keeps about 4 minutes of log).

### A-SPIN-1 — A chat opens as today: a fast tap after the start, and a tap after 10 seconds  (`idlefix item 1 (the spinner)` · switch: none (item 1 has no switch))

The first tap comes before the hidden spare chat page is ready (or while it warms); the second tap takes the spare page. Both must look as before.

1. Run this line. It stops Spixi and empties the log.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: It ends without an error.
2. Open Spixi by hand. As soon as the chats list shows, tap the first chat (within about 2 seconds).
   You should see: The chat opens as before: a TURNING ring (if you see it at all), then the conversation. Never an empty box. A ring that stops after about 6 seconds of a very slow open is expected (not a fail); write it in the note.
3. Go back to Chats. Wait 10 seconds. Open the same chat again.
   You should see: The same: a turning ring (if seen), then the conversation.
4. Go back to Chats. Run this line at once. It prints the last two open lines.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\idlefix-android-spin-1.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[CDPERF] chat attach spare=" | Select-Object -Last 2 | ForEach-Object { $_.Line.Substring($_.Line.IndexOf("[CDPERF]")) })
   ```
   You should see: Two lines `[CDPERF] chat attach spare=…`. The second says **spare=1**. The first says spare=0 or spare=1 (a warming spare can take a fast tap). Write both in the note.

Result: Pass / Fail / N/A · note:

### A-SPIN-3 — A tap 3 seconds after the start opens with the spare page  (`idlefix item 1 (the spinner)` · switch: none (item 1 has no switch))

1. Run this line. It stops Spixi and empties the log.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: It ends without an error.
2. Open Spixi by hand. When the chats list shows, count to 3, then tap the first chat.
   You should see: The chat opens as before (a turning ring if seen, then the conversation).
3. Go back to Chats. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\idlefix-android-spin-3.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[CDPERF] chat attach spare=1").Count
   ```
   You should see: A number of **1 or more** (`[CDPERF] chat attach spare=1`).

Result: Pass / Fail / N/A · note:

### A-IDLE — The idle measure on Chats (the main chat's script battery-a52s-3.ps1)  (`idlefix item 1 (the spinner)` · switch: none (item 1 has no switch))

The phone is the Galaxy A52s on the cable. The script stops and starts Spixi, taps by itself and writes battery-a52s-3.txt beside it (about 8 minutes; phase 5 measures the Backup page in front (Backup is a full page, so it cannot be parked): a measure only). Pass (the main chat reads the file): in phases 1 and 3 the page `Compositor` is below 2 % and the app and page processes together are below 20 % of one core, and the log shows `chat warm start` before the phase. Before this batch: Compositor 17.9 %, app + page 62.8 %; on 2026-12-08 12:52 (battery-a52s-3.txt): Compositor 16.5 % and 17.2 %, app + page 59.1 % and 63.5 %.

1. Run this line. It keeps the result of 2026-12-06 under a new name (only the first time).
   ```
   $d = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer"; if (Test-Path "$d\battery-a52s-3-before-idlefix.txt") { 'already kept' } elseif (Test-Path "$d\battery-a52s-3.txt") { Copy-Item "$d\battery-a52s-3.txt" "$d\battery-a52s-3-before-idlefix.txt"; 'kept' } else { 'no earlier result' }
   ```
   You should see: It prints **kept**, **already kept** or **no earlier result**. The script lives in the transfer folder of the Spixi folder (the main chat's card M-1).
2. Do not touch the phone from now on. Run the script line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\battery-a52s-3.ps1"
   ```
   You should see: The phases run one after the other; at the end **END OK. Tell the main chat: done.**
3. Tell the main chat: "A-IDLE done". Mark this card with the main chat's answer.
   You should see: The main chat reads battery-a52s-3.txt and gives Pass or Fail by the rule above.

Result: Pass / Fail / N/A · note:

### B-LOG-1 — Two minutes in the background with no network: no exception floods the log  (`idlefix item 2 (the exception log)` · switch: flagUnobservedRateLimit)

With no network, the connection tries time out in the background; each abandoned try can end as an "unobserved task exception". With the switch ON the first one of 10 seconds is logged in full, the others only as one count line, and nothing forces a disk write. No exception came (full=0): mark N/A — the rule is proven by the harness tests scripts/csh/UnobservedLogTests.cs.

1. Open Spixi on the phone. Wait until Chats shows. Run this line. It empties the log.
   ```
   adb -d logcat -c
   ```
   You should see: It ends without an error.
2. Turn flight mode ON (the quick settings). Press Home. Wait 2 minutes (a timer). Do not open Spixi.
   You should see: 2 minutes have passed.
3. Run this line at once (adb works over the cable in flight mode).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\idlefix-android-blog.txt"; adb -d logcat -d -s DOTNET | Out-File -Encoding utf8 $f; $ci = [Globalization.CultureInfo]::InvariantCulture; $t = @(Select-String -Path $f -SimpleMatch "were not observed" | ForEach-Object { $m = [regex]::Match($_.Line, "(\d\d-\d\d \d\d:\d\d:\d\d\.\d{4})\|error\|"); if ($m.Success) { [datetime]::ParseExact($m.Groups[1].Value, "MM-dd HH:mm:ss.ffff", $ci) } }); $g = 999; for ($i = 1; $i -lt $t.Count; $i++) { $x = ($t[$i] - $t[$i - 1]).TotalSeconds; if ($x -lt $g) { $g = $x } }; "full=" + $t.Count + " countLines=" + (Select-String -Path $f -SimpleMatch "Unobserved task exceptions:").Count + " minGapSeconds=" + [math]::Round($g, 1)
   ```
   You should see: `full=… countLines=… minGapSeconds=…` (the times are Spixi's own log stamps, not the logcat times). Pass: **full is 0 or 1**, or **minGapSeconds is 10 or more** (no two full entries less than 10 seconds apart). full=0: N/A. Write the line in the note.
4. Turn flight mode OFF. Open Spixi.
   You should see: Spixi connects again (the title shows no "connecting" after a short time).

Result: Pass / Fail / N/A · note:

### A-SW — The switch row OFF, then ON (the state line, phone)  (`idlefix item 2 (the exception log)` · switch: flagUnobservedRateLimit (this card turns it OFF and back ON))

The switch is read once per start; the state line is written at every start. Each count line runs AT ONCE after its steps (the small log buffer).

1. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Unobserved task exceptions: no log flush per exception; one full entry, then one count line per 10 s window — flagUnobservedRateLimit** **OFF**.
   You should see: The row shows OFF.
2. Run this line. It stops Spixi and empties the log.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: It ends without an error.
3. Open Spixi by hand. Wait until Chats shows. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\idlefix-android-sw-off.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[FLAGS] idlefix unobservedlimit=0").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] idlefix unobservedlimit=0`).
4. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **ON**. Run the stop line of step 2 again. Open Spixi by hand. Wait until Chats shows. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\idlefix-android-sw-on.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[FLAGS] idlefix unobservedlimit=1").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] idlefix unobservedlimit=1`).

Result: Pass / Fail / N/A · note:

### A-END — As before  (`idlefix set-up` · switch: none)

1. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The row **Unobserved task exceptions: no log flush per exception; one full entry, then one count line per 10 s window — flagUnobservedRateLimit** is ON.
2. Train 5: App lock stays Off and Developer mode stays On for the bgpause cards; A-T5-END sets them as T-A0 noted.
   You should see: The idlefix row is as before the walk; App lock is Off and Developer mode is On.

Result: Pass / Fail / N/A · note:

### A-BG-BUILD — bgpause: the row and the state line (phone)  (`item 1` · switch: flagNetPause (OFF))

Only a build with bgpause writes the state line `[FLAGS] netpause pause=0` (once per start, Android only).

1. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: At the end of the card the row **Android: pause the network 10 s after the app leaves the screen — flagNetPause (default OFF; next start)**, OFF.
2. Run this line. It stops Spixi on the phone and empties the log. Then open Spixi on the phone by hand.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: Spixi opens with your test account.
3. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\bgpause-a-build.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $s = Get-Content $f; "off=" + ($s | Select-String -SimpleMatch "[FLAGS] netpause pause=0").Count + " " + "on=" + ($s | Select-String -SimpleMatch "[FLAGS] netpause pause=1").Count + " " + "pause=" + ($s | Select-String -SimpleMatch "[BGPAUSE] pause").Count
   ```
   You should see: **off=1** (or more), **on=0**, **pause=0**.

Result: Pass / Fail / N/A · note:

### A-BG-ON — bgpause: turn the pause ON (phone)  (`item 1` · switch: flagNetPause (this card turns it ON))

The switch acts at the next start. It stays ON for the cards up to A-BG-8.

1. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Android: pause the network 10 s after the app leaves the screen — flagNetPause (default OFF; next start)** **ON**.
   You should see: The row shows ON.
2. Run this line. It stops Spixi on the phone and empties the log. Then open Spixi on the phone by hand.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: Spixi opens with your test account.
3. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\bgpause-a-on.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $s = Get-Content $f; "on=" + ($s | Select-String -SimpleMatch "[FLAGS] netpause pause=1").Count
   ```
   You should see: **on=1** (or more).

Result: Pass / Fail / N/A · note:

### A-BG-1 — bgpause BG-1 + BG-2: Home, a message by push, then back  (`item 1` · switch: flagNetPause ON)

Push is ON (S-BG). The pause starts about 10 s after Spixi leaves the screen; while it is paused Spixi tries no connection by itself (Core can open one for a receipt or a queued message to a contact shown online; the pause closes it within 10 s); the message comes by push; back in Spixi it connects once.

1. Spixi is open on Chats and connected. Run this line (it empties the log).
   ```
   adb -d logcat -c
   ```
   You should see: It ends without an error.
2. Press Home on the A52s. Wait 30 seconds. On the Motorola: send the message "bg one" to the TEST account. Wait 30 more seconds. Do not open Spixi.
   You should see: The A52s shows a notification for "bg one" (push).
3. Run this line now (Spixi is still in the background).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\bgpause-a-bg1a.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $s = Get-Content $f; "pause=" + ($s | Select-String -SimpleMatch "[BGPAUSE] pause").Count + " " + "bg=" + (($s | Select-String -Pattern '\[BGPAUSE\] pause why=\w+ bg=(\d+)' | Select-Object -Last 1).Matches.Groups[1].Value) + " " + "isolate=" + ($s | Select-String -SimpleMatch "Isolating network clients").Count + " " + "reconnect=" + ($s | Select-String -SimpleMatch "--> Reconnecting to").Count + " " + "connect=" + ($s | Select-String -SimpleMatch "Network client connected to").Count + " " + "timeout=" + ($s | Select-String -SimpleMatch "hasn't received any data").Count + " " + "timeoutex=" + ($s | Select-String -SimpleMatch "TimeoutException").Count
   ```
   You should see: **pause=1**, **bg=** 10 to 12, **reconnect=0**, **timeout=0**, **timeoutex=0**. Write **connect** (Core opens a socket by itself for the receipt of "bg one" or a message still queued to a contact shown online, and the pause closes it within 10 s: any number is a pass; write it).
4. Open Spixi (tap the Spixi icon, not the notification). Count to 3.
   You should see: Within 3 seconds the top bar shows no "Connecting". Open the chat with the Motorola: "bg one" is there.
5. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\bgpause-a-bg1b.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $s = Get-Content $f; "resume=" + ($s | Select-String -SimpleMatch "[BGPAUSE] resume").Count + " " + "timeout=" + ($s | Select-String -SimpleMatch "hasn't received any data").Count + " " + "timeoutex=" + ($s | Select-String -SimpleMatch "TimeoutException").Count + " " + "firstconnect=" + $($r = $s | Select-String -SimpleMatch '[BGPAUSE] resume' | Select-Object -Last 1; $c = if ($r) { $s[$r.LineNumber..($s.Count - 1)] | Select-String -SimpleMatch 'Received Hello' | Select-Object -First 1 }; if ($r -and $c) { [math]::Round(([datetime]::ParseExact($c.Line.Substring(6, 12), 'HH:mm:ss.fff', $null) - [datetime]::ParseExact($r.Line.Substring(6, 12), 'HH:mm:ss.fff', $null)).TotalSeconds, 1) } else { 'none' }) + " " + "sectornodes=" + ($s | Select-String -SimpleMatch "(code: getSectorNodes)").Count
   ```
   You should see: **resume=1**, **timeout=0**, **timeoutex=0**. Write **firstconnect** (the seconds from the return to the first hello — a lower bound of the window in which a payment has no relay, #2369; the walk sends no IXI) and **sectornodes** (the DUPLICATE sector-node requests that Core logs; a lower bound of the requests per resume, ruling #2341 (3): counted, not judged) in the note.

Result: Pass / Fail / N/A · note:

### A-BG-3 — bgpause BG-3: send, then Home at once  (`item 1` · switch: flagNetPause ON)

A message that is queued at the pause is not lost: it goes by the mailbox, or at the latest after the reopen.

1. Open the chat with the Motorola. Send the message "bg three". Press Home at once.
   You should see: The A52s shows the home screen.
2. Wait 60 seconds. Look at the Motorola.
   You should see: The Motorola shows "bg three" (now or after step 3; write which).
3. Open Spixi on the A52s. Open the chat with the Motorola. Wait 30 seconds.
   You should see: "bg three" has two ticks (delivered). On the Motorola it is there.

Result: Pass / Fail / N/A · note:

### A-BG-4 — bgpause BG-4: a call while Spixi is paused  (`item 1` · switch: flagNetPause ON)

A ring while paused comes by push. When a call is set up the pause is undone (a held call never stays paused).

1. Spixi on Chats. Run this line (it empties the log). Press Home on the A52s. Wait 1 minute.
   ```
   adb -d logcat -c
   ```
   You should see: The home screen.
2. On the Motorola: call the TEST account. Wait up to 30 seconds.
   You should see: The A52s rings (or shows the incoming call). Write after how many seconds.
3. Decline the call on the A52s. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\bgpause-a-bg4.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $s = Get-Content $f; "pause=" + ($s | Select-String -SimpleMatch "[BGPAUSE] pause").Count + " " + "resumecall=" + ($s | Select-String -SimpleMatch "[BGPAUSE] resume why=call").Count + " " + "holdcall=" + ($s | Select-String -SimpleMatch "[BGPAUSE] hold why=call").Count
   ```
   You should see: **pause=** 1 or more (after the decline the next tick pauses again). Write the other numbers in the note.

Result: Pass / Fail / N/A · note:

### A-BG-5 — bgpause BG-5: a call in progress, then Home  (`item 1` · switch: flagNetPause ON)

No pause while a call is set up or active.

1. Run this line (it empties the log). From the Motorola call the TEST account. Answer it on the A52s.
   ```
   adb -d logcat -c
   ```
   You should see: The call runs; both sides hear.
2. Press Home on the A52s. Talk for 30 seconds.
   You should see: Both sides still hear each other for the 30 seconds.
3. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\bgpause-a-bg5.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $s = Get-Content $f; "pause=" + ($s | Select-String -SimpleMatch "[BGPAUSE] pause").Count + " " + "holdcall=" + ($s | Select-String -SimpleMatch "[BGPAUSE] hold why=call").Count
   ```
   You should see: **pause=0** and **holdcall=** 1 or more.
4. Keep the call on. Open Spixi (the call screen or the app). Talk for 15 seconds.
   You should see: Both sides still hear each other (a return during a call never pauses).
5. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\bgpause-a-bg5b.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $s = Get-Content $f; "pause=" + ($s | Select-String -SimpleMatch "[BGPAUSE] pause").Count + " " + "thaw=" + ($s | Select-String -SimpleMatch "[BGPAUSE] thaw").Count
   ```
   You should see: **pause=0** and **thaw=0**.
6. End the call.
   You should see: The call ended.

Result: Pass / Fail / N/A · note:

### A-BG-6 — bgpause BG-6: a file transfer, then Home  (`item 1` · switch: flagNetPause ON)

No pause while a file transfer runs. The Motorola SENDS the file; the A52s receives it.

1. On the Motorola: send a file of about 20 MB (a video) to the TEST account.
   You should see: The file offer shows in the chat on the A52s.
2. On the A52s: run this line (it empties the log). Open the chat. Tap the file to download it. When the download starts, press Home at once. Wait 2 minutes.
   ```
   adb -d logcat -c
   ```
   You should see: The home screen.
3. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\bgpause-a-bg6.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $s = Get-Content $f; "holdtransfer=" + ($s | Select-String -SimpleMatch "[BGPAUSE] hold why=transfer").Count + " " + "pause=" + ($s | Select-String -SimpleMatch "[BGPAUSE] pause").Count
   ```
   You should see: **holdtransfer=** 1 or more. Write **pause** (0 while the transfer ran; 1 after it ended is right).
4. Open Spixi. Open the chat.
   You should see: The file is complete (it opens). A transfer that is not complete: wait 1 minute in the chat; write what you see.

Result: Pass / Fail / N/A · note:

### A-BG-7 — bgpause BG-7 + item 2: push OFF — the note, then Home 2 minutes  (`item 1 + item 2` · switch: flagNetPause ON; the note has no switch)

Item 2 (ruling #2341 (2)): with push Off, the Android note now says what is true — new messages appear when Spixi is opened. Then the pause with push Off.

1. Account › Notifications. Turn **Instant delivery via OneSignal** **Off**. Read the note under it.
   You should see: The note says: "Off: nothing more is sent to OneSignal and this device is unsubscribed there. **New messages appear when you open Spixi.** The record OneSignal already holds is not deleted by this switch." It does NOT say "Spixi checks for new messages itself".
2. Go to Chats. Press Home. Wait 2 minutes. On the Motorola send "bg seven" to the TEST account. Wait 30 seconds.
   You should see: Write in the note whether a notification came. Either way this step passes; a notification with push Off is a privacy finding for the main chat (an open Check item: does the opt-out reach OneSignal?).
3. Open Spixi. Open the chat with the Motorola. Wait 30 seconds.
   You should see: "bg seven" is in the chat.
4. Account › Notifications. Turn **Instant delivery via OneSignal** back **On**. Read the note.
   You should see: The row is On; the note is the "On:" text, as before.

Result: Pass / Fail / N/A · note:

### A-BG-8 — bgpause BG-8: the switch OFF — as before  (`item 1` · switch: flagNetPause (this card turns it OFF))

With the switch OFF the app behaves as before this batch: no pause line and no isolate.

1. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Android: pause the network 10 s after the app leaves the screen — flagNetPause (default OFF; next start)** **OFF**.
   You should see: The row shows OFF.
2. Run this line. It stops Spixi on the phone and empties the log. Then open Spixi on the phone by hand.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: Spixi opens.
3. Go to Chats. Press Home. Wait 60 seconds. Run this line (Spixi still in the background).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\bgpause-a-bg8.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $s = Get-Content $f; "off=" + ($s | Select-String -SimpleMatch "[FLAGS] netpause pause=0").Count + " " + "pause=" + ($s | Select-String -SimpleMatch "[BGPAUSE] pause").Count + " " + "isolate=" + ($s | Select-String -SimpleMatch "Isolating network clients").Count
   ```
   You should see: **off=1**, **pause=0**, **isolate=0**.
4. Open Spixi. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Android: pause the network 10 s after the app leaves the screen — flagNetPause (default OFF; next start)** **ON** again. Run the stop line; open Spixi by hand.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: Spixi opens (the switch is ON for A-BG-9 and A-BG-10).

Result: Pass / Fail / N/A · note:

### A-BG-9 — bgpause BG-9: another app first (frozen before the pause)  (`item 1` · switch: flagNetPause ON)

When another app is opened after Spixi, Android can freeze Spixi about 10 s later — before or after the pause. If the pause ran first, nothing times out. If the freeze came first, Core can log time-outs at the unfreeze itself (its 10-second rule, Core ask NETPAUSE-3); the thaw rule then pauses and connects once, so there is no reconnect storm.

1. Spixi on Chats. Run this line (it empties the log). Press Home. Open another app (for example the Camera). Wait 60 seconds in it.
   ```
   adb -d logcat -c
   ```
   You should see: The other app is open.
2. Open Spixi from the app list. Count to 3. Wait 30 seconds more on Chats.
   You should see: Within 3 seconds the top bar shows no "Connecting".
3. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\bgpause-a-bg9.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $s = Get-Content $f; "pause=" + ($s | Select-String -SimpleMatch "[BGPAUSE] pause").Count + " " + "bg=" + (($s | Select-String -Pattern '\[BGPAUSE\] pause why=\w+ bg=(\d+)' | Select-Object -Last 1).Matches.Groups[1].Value) + " " + "thaw=" + ($s | Select-String -SimpleMatch "[BGPAUSE] thaw").Count + " " + "resume=" + ($s | Select-String -SimpleMatch "[BGPAUSE] resume").Count + " " + "timeout=" + ($s | Select-String -SimpleMatch "hasn't received any data").Count + " " + "timeoutex=" + ($s | Select-String -SimpleMatch "TimeoutException").Count
   ```
   You should see: **pause=1** and **resume=1**. With **bg=** 10 to 12 and **thaw=0** (the pause ran before any freeze): **timeout=0** and **timeoutex=0**. With a larger **bg** or **thaw=1** (the freeze came first; the late timer or the thaw paused): time-outs can come at the unfreeze — write the numbers; the pass is the "Connecting" bar gone within 3 seconds.

Result: Pass / Fail / N/A · note:

### A-BG-10 — bgpause BG-10: a node that a push started (no screen)  (`item 1` · switch: flagNetPause ON)

A push into a process that Android removed starts the whole node with no screen (OnPause never runs there). It pauses too, about 10 s after the start. `am kill` removes only a process in the background; it is not a force-stop (a force-stopped app gets no push).

1. Spixi on Chats. Press Home. Wait 15 seconds. Run this line. It removes the background process and empties the log.
   ```
   adb -d shell am kill com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: It ends without an error.
2. Run this line. It prints the process id of Spixi, or nothing.
   ```
   adb -d shell pidof com.ixilabs.spixi.dev
   ```
   You should see: **Nothing** (no process). A number: do step 1 again.
3. On the Motorola send "bg ten" to the TEST account. Wait 40 seconds. Do not open Spixi.
   You should see: The A52s shows a notification for "bg ten".
4. Run this line now (Spixi not opened).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\bgpause-a-bg10.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $s = Get-Content $f; "start=" + ($s | Select-String -SimpleMatch "[BGPAUSE] pause why=start").Count + " " + "bg=" + (($s | Select-String -Pattern '\[BGPAUSE\] pause why=\w+ bg=(\d+)' | Select-Object -Last 1).Matches.Groups[1].Value) + " " + "flags=" + ($s | Select-String -SimpleMatch "[FLAGS] netpause pause=1").Count
   ```
   You should see: **start=1** and **bg=** 10 to 15. (start=0 and flags=0: the push did not start the process — write it; a pass for the code is then N/A.)
5. Open Spixi. Open the chat with the Motorola.
   You should see: "bg ten" is there. The top bar shows no "Connecting" within 3 seconds.

Result: Pass / Fail / N/A · note:

### A-BG-SB1 — bgpause SB-1: the measure, switch OFF then ON (10 minutes each)  (`item 1 (the measure, ruling #2337 (4))` · switch: flagNetPause (this card turns it OFF, then ON))

The research's card SB-1 with the script battery-a52s-5.ps1 (made by the main chat from battery-a52s-4.ps1: argument off / on, 10 minutes in the background, the per-thread CPU at B0 and B3, the counts of the log). Its output is a FILE; the main chat reads it. Pass rule (the main chat judges from the files): with ON the pause line about 10 s after Spixi leaves the screen, no reconnect and no time-out line until the reopen, the background CPU at most half of OFF, the message of step 3 in the chat after the reopen, connected within 3 s after the reopen; the count of getSectorNodes per resume is written for ruling #2341 (3). The switch default changes only by a later ruling.

1. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Android: pause the network 10 s after the app leaves the screen — flagNetPause (default OFF; next start)** **OFF**. Run the stop line; open Spixi by hand; go to Chats.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: Spixi is on Chats; the row was OFF.
2. Run the script with off. Do not touch the A52s.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\battery-a52s-5.ps1" off
   ```
   You should see: **END OK** (about 12 minutes).
3. During the run, at about 3 minutes: on the Motorola send "sb off" to the TEST account.
   You should see: Sent.
4. When it ends: Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Android: pause the network 10 s after the app leaves the screen — flagNetPause (default OFF; next start)** **ON**. Run the stop line; open Spixi by hand; go to Chats.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: Spixi is on Chats; the row was ON.
5. Run the script with on. Do not touch the A52s. At about 3 minutes send "sb on" from the Motorola.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\battery-a52s-5.ps1" on
   ```
   You should see: **END OK**. Open the chat with the Motorola: "sb off" and "sb on" are there.
6. Tell the main chat: the files battery-a52s-5-off.txt and battery-a52s-5-on.txt are there (beside the script, in C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer).
   You should see: The main chat reads them and gives the verdict.

Result: Pass / Fail / N/A · note:

### A-BG-END — bgpause: as before  (`set-up` · switch: flagNetPause (back OFF))

The switch ships OFF (ruling #2337 (4)); a later default ON needs a good measure AND the payment guard of #2369. The row acts at the next start, so this card restarts Spixi.

1. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Android: pause the network 10 s after the app leaves the screen — flagNetPause (default OFF; next start)** **OFF**.
   You should see: The row shows OFF.
2. Run this line. It stops Spixi on the phone and empties the log. Then open Spixi on the phone by hand.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: Spixi opens.
3. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\bgpause-a-end.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $s = Get-Content $f; "off=" + ($s | Select-String -SimpleMatch "[FLAGS] netpause pause=0").Count + " " + "on=" + ($s | Select-String -SimpleMatch "[FLAGS] netpause pause=1").Count
   ```
   You should see: **off=1** (or more) and **on=0**.
4. Account › Notifications: **Instant delivery via OneSignal** as S-BG noted.
   You should see: As before the walk.

Result: Pass / Fail / N/A · note:

### A-T5-END — App lock and Developer mode as before (the end of the Android part)  (`train 5 set-up` · switch: none)

A-END of idlefix and A-BG-END of bgpause put their rows and the push row back; this card puts App lock and Developer mode back.

1. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The row **Unobserved task exceptions: no log flush per exception; one full entry, then one count line per 10 s window — flagUnobservedRateLimit** is ON and the row **Android: pause the network 10 s after the app leaves the screen — flagNetPause (default OFF; next start)** is OFF.
2. Account › Privacy: App lock as T-A0 noted. Developer mode as T-A0 noted.
   You should see: The settings are as before the walk.

Result: Pass / Fail / N/A · note:

## 4 · Apple walk (later)

Not today.

### I-1 — iPhone and Mac: later  (`idlefix item 1 (the spinner)` · switch: none (item 1 has no switch))

The Apple rows come with the next Apple walk: W-SPIN on the Mac (one column and the split view) and A-SPIN-1 on the iPhone (a fast tap and a tap after 10 seconds: a turning ring if seen, then the conversation). Mark N/A today.

Result: Pass / Fail / N/A · note:

### I-2 — iPhone and Mac: later  (`idlefix item 2 (the exception log)` · switch: flagUnobservedRateLimit)

The Developer row on the iPhone and the Mac: W-BUILD (the [FLAGS] idlefix line) and W-SW (OFF, a restart, the state line with 0, then ON). Mark N/A today.

Result: Pass / Fail / N/A · note:

### I-BG-1 — bgpause item 1 on the iPhone and the Mac: later  (`item 1` · switch: flagNetPause)

Android only (ruling #2337 (4)): on the iPhone and the Mac the row shows, but nothing reads the switch (the pause code is compiled for Android only). The Apple walk checks: the row is there and OFF; a window in the background stays connected. Mark N/A today.

Result: Pass / Fail / N/A · note:

### I-BG-2 — bgpause item 2 on the iPhone: later  (`item 2` · switch: none (text))

The iPhone "off" note of "Instant delivery via OneSignal" did not change (it was already this text). The Apple walk reads it once. Mark N/A today.

Result: Pass / Fail / N/A · note:
