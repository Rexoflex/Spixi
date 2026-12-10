# Walk — pushoff

The same cards are the page "Spixi walk — pushoff" (one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

The batch `pushoff` (`work/pushoff`): on Android, when you turn "Instant delivery via OneSignal" Off, Spixi now sends ONE unsubscribe call to OneSignal itself and keeps the proof (item 1, no switch of its own). A phone that was Off before this build is repaired at its first start. Item 2 (the group avatar value) is a test only: it has no walk card. ★ L149 — your test account and its data stay: this walk changes one settings switch and no account data. **Never** Delete account on the test account, never `adb uninstall`, never `pm clear`; the install is `adb -d install -r` of `com.ixilabs.spixi.dev`. ★ Windows = Ctrl+F5, never `dotnet build` for a run; after a close, wait 5 seconds. `adb install` does not start the app: open Spixi by hand. A log extract goes only to a file in `Claude outputs\_transfer\`; a card asks only for the line that the script prints. Your daily Motorola only SENDS messages: nothing is installed or changed on it.

**The cable:** the cards T-ABUILD and A-OFFLINE need the Galaxy A52s on the USB cable (the install line uses `adb -d`; flight mode cuts adb over Wi-Fi). Every other Android card runs the main chat's script, which finds the phone by cable or by Wi-Fi debugging.

**For the main chat, before the walk — the script `pushoff-2.ps1`** (in `Spixi\Claude outputs\_transfer\`, beside `pushoff-1.ps1`; made from it). It takes `-Card` (a name: `apre`, `abuild`, `arepair`, `aon`, `aoff`, `aoffline`) and `-Step`:
- `-Step clear`: find the A52s as `pushoff-1.ps1` does, `logcat -G 16M`, `logcat -c`, print `cleared`.
- `-Step count`: pull the log to `pushoff-2-CARD-count.txt` (CARD = the card name) and print ONE line: `unsub=` (lines with `push unsubscribe answer=`), `unsub2xx=` (lines with `push unsubscribe answer=2`), `answers=` (the numbers after `answer=`, in order, in square brackets), `unsubfail=` (lines with `push unsubscribe failed`), `owed=` (lines with `push unsubscribe owed, not sent`), `off=`, `offAtStart=`, `on=`, `applyfail=` (the four counts of `pushoff-1.ps1`). It does not clear the log.
- `-Step run`: the run of `pushoff-1.ps1` WITHOUT its step 1, its step 3 and its `logcat -c`: "Press Enter when Spixi is in the background" → 60 s → `am kill` of the background process (not a force-stop) → "send the message from the Motorola, then Enter" → 60 s → "Did a notification come? y / n" → the log to `pushoff-2-CARD.txt`, every line of it that holds `OneSignal` to `pushoff-2-CARD-onesignal.txt`, and ONE count line to `pushoff-2-CARD-result.txt`: the counts of `-Step count` plus `push=` (lines with `where=push`), `row=` (`push posted as a Spixi row`), `pause=`, `seen=`, `pidAfterKill=`, `pidAtEnd=`, `onesignal=` (the line count of the OneSignal file).

## 0 · Set-up

About 10 minutes.

### S-BRANCH — Get the branch work/pushoff  (`set-up` · switch: none)

Do NOT build yet: the card A-PRE needs the build that is on the phone now.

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
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/pushoff
   ```
   You should see: **Switched to branch 'work/pushoff'** (or a new branch set up to track origin/work/pushoff).
4. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/pushoff
   ```
   You should see: The two hashes are **equal**.
6. Run the next line. It checks that the script of the Android cards is there (the main chat makes it before the walk).
   ```
   "script=" + (Test-Path "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1")
   ```
   You should see: **script=True**. **False**: tell the main chat; do only the Windows card.

Result: Pass / Fail / N/A · note:

## 1 · Windows

About 5 minutes.

### W-BUILD — The Windows build; the Notifications page is as before  (`item 1` · switch: none)

On Windows nothing of this batch runs (Windows has no push provider), but two of its files are compiled on every platform (the rule file and the stored marker): this card is their first Windows compile by hand. `redesign-ci` compiles them first on the pull request.

1. Close Spixi. Open the solution in Visual Studio. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**.
   You should see: The build ends with no error and Spixi starts with your test account.
2. Open Account › Notifications.
   You should see: The page is as before. It has NO row "Instant delivery via OneSignal" (Windows never had it). The other rows show the values they had.
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

## 2 · Android (Galaxy A52s)

About 45 minutes. Only the A52s is changed. Do the cards in this order: each card needs the state that the card before it left.

### A-PRE — With the OLD build: the switch On, then Off  (`item 1` · switch: none)

This makes the state that the repair must fix: the build that is on the phone now (before this batch) turns the switch Off but its unsubscribe does not reach OneSignal. Do this BEFORE the new build is installed.

1. On the A52s: open Spixi (the build that is on the phone now). Account › Notifications. Write in the note the value of **Instant delivery via OneSignal** (On or Off).
   You should see: The note holds the value it had.
2. If the row is Off, turn it **On**. Stay on the page for 60 seconds.
   You should see: The row shows On.
3. Turn the row **Off**. Stay on the page for 30 seconds. Then go to Chats.
   You should see: The row shows Off. Under it the note starts "Off: nothing more is sent to OneSignal and this device is unsubscribed there."
4. Close Spixi: open the list of recent apps and swipe Spixi away.
   You should see: Spixi is not in the list of recent apps.

Result: Pass / Fail / N/A · note:

### T-ABUILD — The dev Release build of work/pushoff on the phone (USB cable)  (`set-up` · switch: none)

The data stays (`adb -d install -r`). The first Android compile of this C#: `Spixi/Platforms/Android/SPushService.cs` (Android only), `Spixi/Meta/SNotificationPrefs.cs`, `Spixi/Utils/PushUnsubRules.cs`. Do not wipe `Spixi\bin\x64` (the Windows build). Connect the A52s by the USB cable. Do NOT open Spixi on the phone in this card.

1. Close Visual Studio. Run this line (it wipes ONLY the Android build folder and `Spixi\obj`).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes. The build text goes into a file in the transfer folder.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\pushoff-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**. If not: the file pushoff-android-build.txt holds the text; write in the note which file the `CS` error names (a build error here is this batch's bug: stop the Android cards and tell the main chat).
3. Run this line. It empties the log of the phone.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card abuild -Step clear
   ```
   You should see: **cleared**.
4. Run this line. It installs the build; it does not start it.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.
5. Run this line.
   ```
   adb -d shell dumpsys package com.ixilabs.spixi.dev | findstr lastUpdateTime
   ```
   You should see: **lastUpdateTime=** with today's date and a time of the last minutes.

Result: Pass / Fail / N/A · note:

### A-BUILD — Is this the new build? The repair sends ONE unsubscribe at the first start  (`item 1` · switch: none)

Only this build writes the line `push unsubscribe answer=` (a developer build writes it; card T-ABUILD makes one). The phone is Off from card A-PRE and holds no proof yet, so the first start sends the one call. The number after `answer=` is the answer of OneSignal's server (200 to 299 = the proof).

1. The phone is online (Wi-Fi or mobile data). Open Spixi on the phone by hand. Unlock it if it asks. Stay on Chats for 30 seconds.
   You should see: Spixi opens with your test account.
2. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card abuild -Step count
   ```
   You should see: **unsub=1 unsub2xx=1**, **offAtStart=1** (or more: a push that came between the install and your opening can have started Spixi once before), **unsubfail=0** and **applyfail=0**. Write the whole line in the note. If `unsub=0`: wait 30 seconds and run the line again one time; `owed=1` with `unsub=0` means that Spixi found the unsubscribe owed but could not send it (the phone was offline, or the OneSignal SDK holds no subscription id): Fail, write the line. If `unsub2xx=0` with `unsub=1`: write the line; `answers=[404]` or `[410]` means that OneSignal has no such subscription (Spixi stores that as the proof too): mark this card Pass with the line in the note and go on, card A-REPAIR decides; any other number: Fail.
3. On the A52s: Account › Notifications.
   You should see: The row **Instant delivery via OneSignal** shows Off, with the same note as before.

Result: Pass / Fail / N/A · note:

### A-REPAIR — The phone that was Off before the new build gets no push  (`item 1` · switch: none)

The proof run of 2026-12-09 again, on the repaired phone. With no process of Spixi only a OneSignal push can show a notification, so `push=0` and no notification = OneSignal no longer addresses this phone.

1. Run this line. Follow its steps: press Home on the A52s when it asks; send the message **push off two** from the Motorola to the TEST account when it asks; do NOT open Spixi on the A52s; answer its question.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card arepair -Step run
   ```
   You should see: No notification comes on the A52s in the 60 seconds. The count line shows **push=0** and **row=0**, `seen=n`, and `pidAfterKill=[]`. Write the whole line in the note. (`unsub=1` from card A-BUILD may still show: the log was not emptied.)
2. Open Spixi on the A52s.
   You should see: The message "push off two" is in the chat (it came when you opened Spixi).

Result: Pass / Fail / N/A · note:

### A-ON — On again: a push arrives  (`item 1` · switch: none)

Turning the switch On gives the consent back and subscribes again. The proof is a push that starts Spixi when it has no process.

1. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aon -Step clear
   ```
   You should see: **cleared**.
2. On the A52s: Account › Notifications. Turn **Instant delivery via OneSignal** **On**. Stay on the page for 60 seconds (the OneSignal SDK sends its change some seconds after the switch). Then go to Chats.
   You should see: The row shows On.
3. Run this line. Follow its steps (Home; the message **push on one** from the Motorola; do not open Spixi; answer the question).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aon -Step run
   ```
   You should see: A notification of Spixi comes on the A52s within the 60 seconds. The count line shows **on=1**, **push=1** (or more), `seen=y`, **unsub=0**. Write the whole line in the note. If no push came: wait 2 minutes, do step 3 one more time with a new message, and write both lines.

Result: Pass / Fail / N/A · note:

### A-OFF — Off: the one unsubscribe, then no push  (`item 1` · switch: none)

The main card. The switch goes Off at run time; Spixi sends the one unsubscribe; then a message with no process of Spixi gives no push. The run also saves every OneSignal line of the log from the switch to the end, so that the main chat can read what the SDK did.

1. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aoff -Step clear
   ```
   You should see: **cleared**.
2. On the A52s: open Spixi. Account › Notifications. The row shows On (card A-ON). Turn **Instant delivery via OneSignal** **Off**. Stay on the page for 30 seconds. Then go to Chats.
   You should see: The row shows Off, with the note "Off: nothing more is sent to OneSignal and this device is unsubscribed there. New messages appear when you open Spixi. …".
3. Run this line. Follow its steps (Home; the message **push off three** from the Motorola; do not open Spixi; answer the question).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aoff -Step run
   ```
   You should see: No notification comes. The count line shows **off=1**, **unsub=1 unsub2xx=1**, **push=0**, **row=0**, `seen=n`, `unsubfail=0`, `applyfail=0`, and a number for `onesignal=`. Write the whole line in the note. Tell the main chat that `pushoff-2-aoff-onesignal.txt` is in _transfer.
4. Open Spixi on the A52s.
   You should see: The message "push off three" is in the chat.

Result: Pass / Fail / N/A · note:

### A-OFFLINE — Off in flight mode: the unsubscribe goes out when the phone is online again (USB cable)  (`item 1` · switch: none)

Connect the A52s by the USB cable for this card (flight mode cuts adb over Wi-Fi). While the phone is offline Spixi sends nothing and keeps the unsubscribe owed; it goes out when the phone is online again and Spixi runs.

1. On the A52s: Account › Notifications. Turn **Instant delivery via OneSignal** **On**. Stay on the page for 60 seconds.
   You should see: The row shows On.
2. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aoffline -Step clear
   ```
   You should see: **cleared**.
3. On the A52s: turn **flight mode On** (Wi-Fi must be off too). In Spixi turn **Instant delivery via OneSignal** **Off**. Wait 10 seconds. Then close Spixi: open the list of recent apps and swipe Spixi away.
   You should see: The row showed Off at once, with no error. Spixi is not in the list of recent apps.
4. Run this line (the phone is still in flight mode).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aoffline -Step count
   ```
   You should see: **off=1**, **owed=1** and **unsub=0** (owed, and nothing was sent while offline), `applyfail=0`. Write the line in the note.
5. Turn **flight mode Off**. Wait until the phone shows Wi-Fi or mobile data. Open Spixi. Stay on Chats for 30 seconds.
   You should see: Spixi opens with your test account.
6. Run this line. Follow its steps (Home; the message **push off four** from the Motorola; do not open Spixi; answer the question).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aoffline -Step run
   ```
   You should see: No notification comes. The count line shows **unsub2xx=1**, **push=0**, **row=0**, `seen=n`. (`unsub=` can be above 1 only if a try got no answer or an answer that is no proof; write the line.) Write the whole line in the note.

Result: Pass / Fail / N/A · note:

### A-END — The switch as it was before the walk  (`set-up` · switch: none)

1. On the A52s: open Spixi. Account › Notifications. Set **Instant delivery via OneSignal** to the value that the note of card A-PRE holds (On or Off).
   You should see: The row shows the value from before the walk.
2. If you set it On: stay on the page for 60 seconds.
   You should see: The row shows On.

Result: Pass / Fail / N/A · note:

## 3 · Apple (later)

### I-1 — iPhone: the same Off run, later  (`item 1` · switch: none)

No code of this batch runs on the iPhone and its push code is not changed (`Spixi/Platforms/iOS/SPushService.cs`: Off calls `OptOut()` on a live SDK and withdraws no consent). The Apple walk does the run of card A-OFF on the iPhone once: the switch Off, Spixi swiped away, a message from another phone, 60 seconds → no notification. If a notification comes, the iPhone needs its own fix.

1. Not now: mark this card N/A with the note "Apple later".
   You should see: —

Result: Pass / Fail / N/A · note:
