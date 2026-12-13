# Walk — fixb7 (the store link re-check, the chip fade, the OneSignal row out of v1, the scanner card)

The same cards are the page "Spixi walk — fixb7" (https://claude.ai/artifact/MidYKk5nBbweTTqPTDGe2u; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

Batch `fixb7` (`work/fixb7` on `redesign/frontend` @ `0152059d`) holds four things you can see or check: (1) the chat media store checks the link again after its listing (no change on screen; the photo cards check that previews still come and still go); (2) the Chats filter chips fade at the edge where a chip is cut, and the row still scrolls; (3) the row **Instant delivery via OneSignal** is OUT of this build — its own switch `flagPushRow` is OFF, Account › Notifications has no such row, and every account uses OneSignal (a phone whose stored value was Off gets push again, with no question); (4) the scanner opens with NO "Allow camera" card on a phone that allowed the camera before. A fifth item changes one line of a test script (no card).

★ **L149 — your test account and its data stay.** The copy comes FIRST (S-COPY). **Never** Delete account on the TEST account, never `adb uninstall`, never `pm clear`; every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The walk sends no IXI. The photo cards delete only in chats of the dev seed (Seed 51 … Seed 56).

★ **The order holds one dependency:** card A-PRE runs on the OLD build that is on the A52s now (it sets the row Off), BEFORE the install of this build (T-ABUILD). So S-BRANCH says "do NOT install yet".

★ Windows = Visual Studio and **Ctrl+F5** (#1844 (1)), never `dotnet build` for a run (#663); after a close, **wait 5 seconds** before the next start. `adb install` does not start the app: open Spixi on the phone by hand. A log extract goes only to a file in `Claude outputs\_transfer\`; the card asks only for what it prints. A switch row acts at the NEXT start. Run `use-a52s.ps1` as you always do before the first adb line; T-ABUILD needs the USB cable.

No AUTO card and no plan file: the new row `pushrow` is in the closed list `NOT_AUTO` (it is not in the row table of the adb walk script).

The script of card A-PUSH is the main chat's `pushoff-2.ps1` (in `Spixi\Claude outputs\_transfer\`; it ran in the walk of train 6). Its pass mark is `push=1` in `pushoff-2-aon-result.txt`. It is not changed.

## 0 · Set-up

### S-COPY — Copy the Windows data folder FIRST (Spixi closed)  (`fixb7 set-up` · switch: none)

1. Close Spixi on Windows.
   You should see: Spixi is closed.
2. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-fixb7-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-fixb7-…** is in Documents.

Result: Pass / Fail / N/A · note:

### S-NOTE — Note the A52s settings  (`fixb7 set-up` · switch: none)

1. On the A52s (the OLD build): Account › Notifications. Look at the row **Instant delivery via OneSignal**.
   You should see: It shows On or Off. Write it in the note.
2. Note whether Developer mode is On on the A52s and on Windows (Account › Developer is there = On).
   You should see: Write both values in the note. R-END puts them back.
3. On each device where Account › Developer is NOT there: turn Developer mode on the way you always do (the 10 taps on the Chats title). The cards W-BUILD, A-NOROW, A-MEDIA, A-ROWON and R-END need it.
   You should see: Account › Developer is there on Windows and on the A52s.

Result: Pass / Fail / N/A · note:

### S-BRANCH — Get the branch work/fixb7  (`fixb7 set-up` · switch: none)

Do NOT build and do NOT install yet: card A-PRE needs the build that is on the phone now.

1. Run the first line (no changed file may show; else save it first).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: **##** and the current branch, with no changed file listed.
2. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git switch work/fixb7; git pull --ff-only
   ```
   You should see: **Switched to branch 'work/fixb7'** (or a new branch set up to track origin/work/fixb7), and no error.
3. Run the next line. It checks the base (the merge of train 6) and the new files.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git merge-base --is-ancestor 0152059d HEAD; "train6=" + ($LASTEXITCODE -eq 0) + " pushrow=" + (Test-Path "Spixi\Utils\PushRowRules.cs") + " script=" + (Test-Path "Claude outputs\_transfer\pushoff-2.ps1")
   ```
   You should see: **train6=True pushrow=True script=True**. `script=False`: tell the main chat (A-PUSH needs it).

Result: Pass / Fail / N/A · note:

## 1 · Android: the OLD build

### A-PRE — With the OLD build: the row Off  (`fixb7 item 3` · switch: none)

This makes the state "a phone whose stored value is Off" (a tester) before the new build comes. The new build must give this phone push again with no question.

1. On the A52s (the OLD build): Account › Notifications. Set **Instant delivery via OneSignal** to **Off** (if it is On). Stay on the page for 30 seconds.
   You should see: The row shows Off.

Result: Pass / Fail / N/A · note:

## 2 · Windows

### S-WIN — The Windows build (wipe, then Ctrl+F5)  (`fixb7 set-up` · switch: none)

C# and the html changed: wipe, then Ctrl+F5. The wipe line deletes long paths too.

1. Close Visual Studio and Spixi. Run this line.
   ```
   $r = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { 'NOT wiped' } else { 'wiped' }
   ```
   You should see: It prints **wiped**. **NOT wiped**: close every Spixi and Visual Studio window and run it again.
2. Open SPIXI.sln, select the **Debug** configuration and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your Windows test account. A build error: paste it in the main chat (the first compile of `PushRowRules.cs`, `SNotificationPrefs.cs`, `SettingsPage.xaml.cs`, the `PushRowFlags` block of `SpixiFlags.cs`, one row of `SwitchRowRules.cs`, `ChatMediaStoreRules.cs`).

Result: Pass / Fail / N/A · note:

### W-BUILD — Windows: the tenth Developer row is there and OFF  (`fixb7 item 3` · switch: flagPushRow)

1. In Spixi: Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The LAST row is **Settings: the "Instant delivery via OneSignal" row; off = no row, push always on — flagPushRow (default OFF; next start)**, and it is OFF. Only this build has that row.
2. Account › Notifications.
   You should see: The page is as before. It has NO row "Instant delivery via OneSignal" (Windows never had it).

Result: Pass / Fail / N/A · note:

### W-CHIPS — Windows narrow pane: the chip fade in a long language  (`fixb7 item 2` · switch: none)

1. Account › **Language** (the row beside Theme) › set the Spixi language to **Slovenščina** (or Deutsch). Go to Chats. Make the Spixi window narrow (drag its right edge to the left until the chat list is about as wide as a phone).
   You should see: The filter chips under the search field end in a soft fade at the RIGHT edge where a chip is cut. No arrow, no second line, no "More" chip.
2. With the mouse, scroll the chip row sideways (Shift + mouse wheel, or the touchpad).
   You should see: The hidden chips come in. When the row is away from its start, a fade shows at the LEFT edge too; at the end of the row the right fade goes.
3. Click in the search field, then press **Tab** until the focus is on the chips; press Tab through every chip.
   You should see: Each chip that gets the focus comes fully into view (not under the fade).
4. If a contact request waits (the chip **Requests** shows), note "request: yes"; else note "request: no". Make the window wide again.
   You should see: With all chips visible, no fade shows. Set the language back to the one you use.

Result: Pass / Fail / N/A · note:

## 3 · Android: the build

### T-ABUILD — The dev Release build of work/fixb7 on the phone (USB cable)  (`fixb7 set-up` · switch: none)

The data stays (`adb -d install -r`). The first Android compile of `SPushService.cs` (Android), `SNotificationPrefs.cs`, `SettingsPage.xaml.cs`, `PushRowRules.cs`, `ChatMediaStoreRules.cs`. Do not wipe `Spixi\bin\x64`. Do NOT open Spixi in this card: A-BUILD opens it (its first start is the one to count).

1. Close Visual Studio. Run this line (it wipes ONLY the Android build folder and `Spixi\obj`).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes. The build text goes into a file in the transfer folder.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\fixb7-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**. If not: write in the note which file the `CS` error names, stop the Android cards and tell the main chat.
3. Run this line. It empties the log of the phone.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aon -Step clear
   ```
   You should see: **cleared**.
4. Run this line. It installs the build; it does not start it.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.

Result: Pass / Fail / N/A · note:

## 4 · Android rows

### A-BUILD — Is this the new build? The stored Off is opted in again at the first start  (`fixb7 item 3` · switch: flagPushRow OFF)

Only this build writes `[FLAGS] pushrow on=0`. The phone's stored value is Off (A-PRE), so the first start runs the On path once: the log shows `push provider ON (P2)` once and no unsubscribe.

1. The phone is online. Open Spixi on the phone by hand. Unlock it if it asks. Stay on Chats for 30 seconds.
   You should see: Spixi opens with your test account.
2. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aon -Step count
   ```
   You should see: **on=1**, **offAtStart=0**, **owed=0**, **unsub=0**, **applyfail=0**. Write the whole line in the note. (`on=2` or more: a push may have started Spixi once before you opened it; write it.)
3. Run this line. It counts the state line of this build in the log file of the count step.
   ```
   (Select-String -Path "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2-aon-count.txt" -SimpleMatch "[FLAGS] pushrow on=0").Count
   ```
   You should see: **1** or more. **0** = the old build: do T-ABUILD again.

Result: Pass / Fail / N/A · note:

### A-NOROW — Account › Notifications has no OneSignal row  (`fixb7 item 3` · switch: flagPushRow OFF)

1. On the A52s: Account › Notifications.
   You should see: There is NO row **Instant delivery via OneSignal** and no note under it about OneSignal. The other rows show the values they had.
2. Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The LAST row is the flagPushRow row, and it is OFF.

Result: Pass / Fail / N/A · note:

### A-PUSH — With Spixi's process ended, a message gives a push (the phone was Off before the install)  (`fixb7 item 3` · switch: flagPushRow OFF)

With no process of Spixi only a OneSignal push can show a notification. The stored value of this phone is still Off (A-PRE); the build reads it as On. This card checks the OUTCOME only: on this phone a push also came on the old build with the row Off (the walk of train 6), so `push=1` alone does not tell this build from the old one — the proof of the build is A-BUILD's line (`on=1`, `offAtStart=0`, `[FLAGS] pushrow on=0`).

1. On the A52s go to Chats. Run this line. Follow its steps: press Home on the A52s when it asks; send the message **fixb7 push one** from the Motorola to the TEST account when it asks; do NOT open Spixi on the A52s; answer its question.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aon -Step run
   ```
   You should see: A notification of Spixi comes on the A52s within the 60 seconds. The count line (also in `pushoff-2-aon-result.txt`) shows **push=1** (or more), `seen=y`, **unsub=0**, **owed=0**. Write the whole line in the note. If no push came: wait 2 minutes, run the line one more time with the message **fixb7 push two**, and write both lines.
2. Open Spixi on the A52s.
   You should see: The message is in the chat.

Result: Pass / Fail / N/A · note:

### A-CHIPS — A52s: the chip fade in a long language  (`fixb7 item 2` · switch: none)

1. Account › **Language** (the row beside Theme) › set the Spixi language to **Русский** (or Deutsch). Go to Chats.
   You should see: The filter chips end in a soft fade at the RIGHT edge where a chip is cut. No arrow, no second line, no "More" chip. The list under the chips does not move down (no extra height).
2. Swipe the chip row to the left, to its middle, then to its end.
   You should see: In the middle a fade shows at BOTH edges; at the end only the LEFT fade shows. Each chip can be reached and tapped.
3. If a contact request waits, note "request: yes"; else "request: no". Set the language back to the one you use.
   You should see: The chips show in your language again.

Result: Pass / Fail / N/A · note:

### A-SCAN — The scanner opens with no "Allow camera" card  (`fixb7 item 4` · switch: none)

On a phone where Spixi had the camera before, the scanner used to show the "Allow camera" card for a moment before the camera ran.

1. On the A52s: open the QR scanner (Contacts › Add contact › Scan, or the scan button you use).
   You should see: The screen shows only the top bar on a dark ground, then the camera picture and the scan frame. The card **Scan a QR code** with **Allow camera** does NOT show, not even for a moment. If the card DOES show on this first open (the scanner never started on this phone's data before): tap **Allow camera**, wait for the camera, go back, and judge from step 2.
2. Go back. Open the scanner again two times.
   You should see: The same each time: no card. If the card shows after about 2 seconds and then the camera comes, write "late camera" in the note (the camera took more than 2 s to start; the view falls back to the card then).

Result: Pass / Fail / N/A · note:

### A-MEDIA — Photos: previews come back, a deleted chat's previews go  (`fixb7 item 1` · switch: none)

The store's re-checks change nothing on screen when no folder is a link. Use the dev-seed chats only. If Seed 51 … Seed 56 are not in the list, tap "Seed 50 · heavy" (Account › About › the dev card) ONE time and wait until it reports that the chats are made.

1. Open the chat Seed 51. Scroll to its top and back. Go back. Run this line (the memory cache goes; the disk store stays).
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev
   ```
   You should see: It ends without an error.
2. Open Spixi by hand. Open the chat Seed 51.
   You should see: The photo tiles show their pictures at once (no tile waits empty, no broken-picture icon).
3. Open the chat Seed 56. Long-press one photo › Delete (Delete for me, if it asks). Run the force-stop line of step 1 again, open Spixi, open Seed 56.
   You should see: The deleted photo does not come back; the other photos show.
4. Phone Settings › Apps › Spixi Dev › Storage: read **Cache** and write it. In Spixi open a seed chat that still has photos and is not Seed 51 (Seed 52 or Seed 56) › its chat info › **Delete chat history** › confirm. Read **Cache** again.
   You should see: The chat has no messages; Seed 51's photos still show; the cache is SMALLER (or equal if Android has not counted it yet: write "equal").

Result: Pass / Fail / N/A · note:

### A-ROWON — The switch ON in Developer mode: the row is back as before  (`fixb7 item 3` · switch: flagPushRow (this card turns it ON and back OFF))

This checks the old path (the fallback) and puts the stored value back.

1. Account › Developer › "Release flags": turn the flagPushRow row **ON**. Run this line, then open Spixi by hand.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev
   ```
   You should see: Spixi opens.
2. Account › Notifications.
   You should see: The row **Instant delivery via OneSignal** is back and shows **Off** (the stored value of A-PRE), with its note.
3. Set the row to the value that S-NOTE noted (On or Off). Stay 30 seconds.
   You should see: The row shows that value.
4. Account › Developer › "Release flags": turn the flagPushRow row **OFF**. Run the force-stop line of step 1 again and open Spixi.
   You should see: Account › Notifications has no OneSignal row again.

Result: Pass / Fail / N/A · note:

## 5 · Put back

### R-END — A52s and Windows as before  (`fixb7 set-up` · switch: flagPushRow (check OFF))

1. On the A52s: Account › Developer › "Release flags".
   You should see: The flagPushRow row is OFF.
2. Developer mode as S-NOTE noted (A52s and Windows): where it was Off, turn it off the way you always do.
   You should see: The settings are as before the walk.
3. Windows: the language as you use it; the window as you like it.
   You should see: Spixi on Windows as before.

Result: Pass / Fail / N/A · note:

## 6 · Apple walk (later)

### I-ROW — iPhone: no OneSignal row, push arrives  (`fixb7 item 3` · switch: flagPushRow OFF)

The Apple walk checks: Account › Notifications has no row "Instant delivery via OneSignal"; with Spixi swiped away a message from another phone gives a notification within 60 seconds. Apple later: mark N/A today.

Result: Pass / Fail / N/A · note:

### I-SCAN — iPhone and Mac: the scanner opens with no card, the chips fade  (`fixb7 items 2 and 4` · switch: none)

The Apple walk checks the scanner (no "Allow camera" card on a phone that allowed the camera before) and the chip fade in a long language (iPhone; Mac narrow list pane). Apple later: mark N/A today.

Result: Pass / Fail / N/A · note:
