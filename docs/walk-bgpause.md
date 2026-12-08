# Walk — bgpause

The same cards are the page "Spixi walk — bgpause" (one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list. The train (merge train 5) joins these cards with the cards of `idlefix` into ONE page; each card names its batch and its switch, and no card needs a build of its own.

The batch `bgpause` (`work/bgpause`, rides merge train 5): on Android, with its switch flagNetPause ON, Spixi pauses its network 10 s after it leaves the screen (and 10 s after a push starts it with no screen), never during a call or a file transfer, and connects once when it comes back (item 1); and with push Off the Android note says that new messages appear when you open Spixi (item 2, no switch). The switch ships OFF; the walk turns it ON by its Developer row. ★ While the row is ON, send NO IXI from the test account: a payment right after a return may not be sent (#2369). Each card names its item and its switch. ★ L149 — your test account and its data stay. **Never** Delete account on the test account, never `adb uninstall`, never `pm clear`; every install is `adb -d install -r` of `com.ixilabs.spixi.dev` (on the train page). ★ Windows = Ctrl+F5, never `dotnet build` for a run; after a close, wait 5 seconds. `adb install` does not start the app: open Spixi by hand. A log extract goes only to a file in `Claude outputs\_transfer\`; the card asks only for the numbers it prints. A switch row acts at the NEXT start. Your daily Motorola only SENDS. At the end press **Copy results** and paste them in the main chat.

Made from ONE row list (this page and docs/walk-bgpause.md). The Android rows BG-1 … BG-10 and the measure card SB-1 are the walk rows and the card of option B of the research claude/samsung-background-research-2026-12-06.md, with the log words of this build; BG-10 uses am kill (a force-stopped app gets no push).

## 0 · Set-up

About 5 minutes, after the set-up cards of the train page.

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

## 1 · Windows

About 15 minutes.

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

## 2 · Android (Galaxy A52s)

About 75 minutes (A-BG-SB1 alone about 30). Each count line runs AT ONCE after its steps: the A52s keeps about 4 minutes of log.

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

## 3 · Apple (later)

Not today.

### I-BG-1 — bgpause item 1 on the iPhone and the Mac: later  (`item 1` · switch: flagNetPause)

Android only (ruling #2337 (4)): on the iPhone and the Mac the row shows, but nothing reads the switch (the pause code is compiled for Android only). The Apple walk checks: the row is there and OFF; a window in the background stays connected. Mark N/A today.


Result: Pass / Fail / N/A · note:

### I-BG-2 — bgpause item 2 on the iPhone: later  (`item 2` · switch: none (text))

The iPhone "off" note of "Instant delivery via OneSignal" did not change (it was already this text). The Apple walk reads it once. Mark N/A today.


Result: Pass / Fail / N/A · note:
