# Walk — idlefix

The same cards are the page "Spixi walk — idlefix" (one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

The batch `idlefix` (`work/idlefix` on `redesign/frontend`; it rides merge train 5): item 1 — the ring that shows while a chat page loads turns 8 times (about 6 seconds) and stops, and turns again when a chat is attached and its messages are not shown yet, so the hidden spare chat page behind Chats stops drawing frames (no switch); item 2 — an "unobserved task exception" no longer forces a disk write: the first of 10 seconds is logged in full, the others as one count line (switch flagUnobservedRateLimit, a Developer row). Each card names its item and its switch. Time: set-up about 15 minutes, Windows about 15, the Android build about 20, the Android rows about 25 — about 75 minutes (the Apple part is later). ★ L149 — your test account and its data stay. Copy the data folder first (S-COPY). **Never** Delete account on the test account, never `adb uninstall`, never `pm clear`, never `run-as`; every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The walk sends no IXI. ★ Windows = Ctrl+F5 (#1844 (1)), never `dotnet build` for a run (#663); after a close, wait 5 seconds before the next start. `adb install` does not start the app: open Spixi on the phone by hand. An extract goes only to a file in `Claude outputs\_transfer\`; the card asks only for the count it prints. On the phone each count line runs at once after its steps (the log buffer holds about 4 minutes). A switch row acts at the NEXT start. One card is open at a time. Do each numbered step, compare with the blue line under it, tap the number to tick it. Then mark the card: it opens the next one. At the end press **Copy results** and paste them in the main chat.

Made from ONE row list (this page and docs/walk-idlefix.md). A-IDLE runs the main chat's script battery-a52s-3.ps1 (card M-1 of the battery research); the main chat reads its file and applies the pass rule. Each card can stand in the joined page of merge train 5: it names its batch, its item and its switch, and no card needs a build of its own.

## 0 · Set-up (Windows)

About 15 minutes. In the joined page of merge train 5, the train's set-up replaces this section.

### S-COPY — Copy the data folder and the page stores FIRST (Spixi closed)  (`set-up` · switch: none)

L149: your test account and its data stay. The copies stay on this PC. Never Delete account on the test account; the walk sends no IXI. In the joined page of merge train 5 the set-up cards of the train replace this section.

1. Close Spixi.
   You should see: Spixi is closed.
2. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-idlefix-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-idlefix-…** is in Documents.
3. Run this line. It copies the page stores (they are kept under local app data).
   ```
   $s = "$env:LOCALAPPDATA\Spixi\WebView2"; if (Test-Path $s) { Copy-Item -Recurse $s ("$env:USERPROFILE\Documents\Spixi-webview2-copy-idlefix-" + (Get-Date -Format yyyyMMdd-HHmm)); 'copied' } else { 'none' }
   ```
   You should see: It prints **copied** (or **none**). No error.

Result: Pass / Fail / N/A · note:

### S-NOTE — Developer mode On (note how it was)  (`set-up` · switch: none)

A stored switch 0 acts only in Developer mode. W-END and A-END set it back.

1. Start the Spixi you have now (**Ctrl+F5**, no wipe). Look for Account › Developer. Write in the note whether Developer mode is ON.
   You should see: The value is in the note.
2. If Account › Developer is not there, turn Developer mode on the way you always do (the 10 taps).
   You should see: Account › Developer is there.
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### S-BRANCH — Get the branch work/idlefix  (`set-up` · switch: none)

Walked alone, this card gets work/idlefix. In the joined page of merge train 5 the train's branch replaces it (it holds idlefix).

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
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/idlefix
   ```
   You should see: **Switched to branch 'work/idlefix'** (or a new branch set up to track origin/work/idlefix).
4. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/idlefix
   ```
   You should see: The two hashes are **equal**.

Result: Pass / Fail / N/A · note:

### S-WIN — The Windows build (wipe, then Ctrl+F5)  (`set-up` · switch: none)

C# and the html changed: wipe, then Ctrl+F5. Never dotnet build for Windows (#663). The wipe line deletes long paths too. The page store is not in the build folder: the wipe does not touch it.

1. Close Visual Studio and Spixi. Run this line.
   ```
   $r = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { 'NOT wiped' } else { 'wiped' }
   ```
   You should see: It prints **wiped**. **NOT wiped**: close every Spixi and Visual Studio window and run it again.
2. Open SPIXI.sln, select the **Debug** configuration and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your test account. A build error: paste it in the main chat (the first compile of this C#: UnobservedLogRules.cs, the UnobservedFlags block and its call in SpixiFlags.cs, the body of the unobserved-exception handler in App.xaml.cs, one row of SwitchRowRules.cs; redesign-ci compiles them first on the pull request).
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

## 1 · Windows

About 15 minutes.

### W-BUILD — Is this the new build?  (`idlefix item 2 (the exception log)` · switch: flagUnobservedRateLimit)

Only this build shows the new Developer row and writes the [FLAGS] idlefix line at every start. The line goes into a file; you give only the count.

1. Wait 5 seconds. Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The last row of the card is **Unobserved task exceptions: no log flush per exception; one full entry, then one count line per 10 s window — flagUnobservedRateLimit (next start)**, and it is ON.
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

### W-END — As before  (`set-up` · switch: none)

1. Wait 5 seconds. Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The row **Unobserved task exceptions: no log flush per exception; one full entry, then one count line per 10 s window — flagUnobservedRateLimit** is ON.
2. Developer mode as S-NOTE noted. Close Spixi.
   You should see: The settings are as before the walk.

Result: Pass / Fail / N/A · note:

## 2 · Android: the build

About 20 minutes. In the joined page of merge train 5, the train's build replaces T-ABUILD.

### T-A0 — Save the backup, App lock Off, Developer mode On  (`set-up` · switch: none)

L149: never Delete account, never adb uninstall, never pm clear, never run-as (it does not work on the walk build).

1. On the phone: Account › Backup › save the backup file.
   You should see: The backup file is saved.
2. Account › Privacy: write App lock (On or Off) in the note. Set App lock Off.
   You should see: The value is in the note; App lock is Off (the idle script and the counts need it).
3. Look for Account › Developer. If it is not there, turn Developer mode on the way you always do (the 10 taps). Write in the note whether it was on.
   You should see: Account › Developer is there.

Result: Pass / Fail / N/A · note:

### T-ABUILD — The dev Release build of work/idlefix on the phone  (`set-up` · switch: none)

The data stays (adb -d install -r). In the joined page of merge train 5 the train's build replaces this card. The first Android compile of this C#. Do not wipe Spixi\bin\x64 (the Windows build). The Galaxy A52s keeps about 4 minutes of log: each count line runs AT ONCE after its steps.

1. Close Visual Studio. Run this line (it wipes ONLY the Android build folder and `Spixi\obj`).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes. The build text goes into a file in the transfer folder.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\idlefix-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**. If not: the file idlefix-android-build.txt holds the text; write in the note which file the `CS` error names.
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
   You should see: The last row is **Unobserved task exceptions: no log flush per exception; one full entry, then one count line per 10 s window — flagUnobservedRateLimit (next start)**, and it is ON.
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

About 25 minutes (A-IDLE alone takes about 6 minutes; do not touch the phone while it runs).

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

The phone is the Galaxy A52s on the cable. The script stops and starts Spixi, taps by itself and writes battery-a52s-3.txt beside it (about 6 minutes; the main chat adds the phase "Account parked on Backup" before the walk: that phase is a measure only). Pass (the main chat reads the file): in phases 1 and 3 the page `Compositor` is below 2 % and the app and page processes together are below 20 % of one core, and the log shows `chat warm start` before the phase. Before this batch: Compositor 17.9 %, app + page 62.8 %.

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

### A-END — As before  (`set-up` · switch: none)

1. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The row **Unobserved task exceptions: no log flush per exception; one full entry, then one count line per 10 s window — flagUnobservedRateLimit** is ON.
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
