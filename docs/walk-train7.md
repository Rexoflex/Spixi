# Walk — train 7 (honesttick, fixb7)

The same cards are the page "Spixi walk — train 7" (one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

Merge train 7 (`work/train7` on `redesign/frontend` @ `0152059d`) joins two batches into ONE build and ONE walk. **honesttick** — when Spixi gets a message that it cannot decrypt (the keys of the two sides are out of step), it stores nothing for it and sends no receipt; in the chat with that contact ONE row shows, in the middle, with a small lock: **A message could not be opened.**, with a notification and an unread mark; more such messages in a row add no second row; switch: the Developer row flagOpenFail (the tenth row, after the Add again row; ships ON); the log has `[FLAGS] openfail on=1` at every start and one `[OPENFAIL] a message was not decrypted: …` line per such message. **fixb7** — (1) the chat media store checks the link again after its listing (no change on screen; the photo card checks that previews still come and still go); (2) the Chats filter chips fade at the edge where a chip is cut, and the row still scrolls; (3) the row **Instant delivery via OneSignal** is OUT of this build: its own switch flagPushRow (the eleventh and last Developer row) is OFF, Account › Notifications has no such row, and every account uses OneSignal (a phone whose stored value was Off gets push again, with no question); (4) the scanner opens with NO "Allow camera" card on a phone that allowed the camera before; a fifth item changes one line of a test script (no card). Each card names its batch and its switch, so a failed card can be answered by "switch off" (fixb7 items 1, 2 and 4 have no switch).

**Time:** set-up about 20 minutes, A-PRE about 5, Windows about 40, the Android build about 25, the fixb7 Android rows about 50, the honesttick fault and rows about 70, the put-back about 15 — about 3 hours 45 minutes. The Apple part is later.

Made from ONE row list (this file and the page "Spixi walk — train 7"), from the cards of `docs/walk-honesttick.md` (19 cards and its harness-proof list) and `docs/walk-fixb7.md` (18 cards), copied by a script: every card keeps its id and its text, but for the changes that `docs/handoff-2026-12-14-train7.md` § 3 lists. The set-up of the train folds honesttick S-COPY, S-NOTE, S-BRANCH, S-WIN, S-ABUILD and fixb7 S-COPY, S-NOTE, S-BRANCH, S-WIN, T-ABUILD into ONE set-up on `work/train7` (S-COPY, S-NOTE, S-BRANCH, S-WIN, T-ABUILD; honesttick S-ABUILD is folded into T-ABUILD and A-BUILD). 32 cards.

★ **L149 — your test accounts and their data stay.** The copies come FIRST (S-COPY), before A-PRE and before any build. **Never** Delete account on a TEST account, never `adb uninstall`, never `pm clear`, never `run-as`; every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The walk sends no IXI. The photo card deletes only in chats of the dev seed (Seed 51 … Seed 56).

★ **One account, two folders — never both at once (honesttick).** The receiver is a NEW account "OF Walk" in a SECOND Windows data folder `Documents\SpixiWalkOpenFail`. Its backup is restored into a THIRD, empty data folder `Documents\SpixiWalkOpenFailB` (OF-RESTORE). From OF-RESTORE on, **never start the second folder again**. The Windows test account (`Documents\Spixi`) is used by S-NOTE, S-WIN, W-BUILD and W-CHIPS, before OF-NEW, and again after OF-W-END.

★ **The native preferences are shared.** On Windows, App lock, Developer mode, the switches and the stored password are ONE set for every data folder (`preferences.dat` under local app data). A new account or a restore in another data folder changes them for the Windows test account too. S-COPY copies that file; OF-W-END puts it back; the Windows test account then asks for its password once.

**The order holds these dependencies.** (a) A-PRE runs on the OLD build that is on the A52s now (it sets the OneSignal row Off), BEFORE the install of the train (T-ABUILD); S-NOTE step 3 reads that row on the OLD build too; S-BRANCH says "do NOT install yet". (b) The data copies come FIRST (S-COPY, L149). (c) fixb7 W-BUILD and W-CHIPS run on the Windows test account right after S-WIN, BEFORE OF-NEW points every Windows start at the new folder. (d) On Android the fixb7 cards stand BEFORE the honesttick cards: A-PUSH sends a message from the Motorola to the TEST account, and honesttick adds the contact "OF Walk" to that account (OF-PAIR) and removes it again (OF-A-END). (e) A-BUILD is the first start after the install (T-ABUILD does not open Spixi): it also counts the honesttick state line.

**The accounts.** The **TEST account** on the Galaxy A52s (package `com.ixilabs.spixi.dev`): the fixb7 Android rows act there, and it is the SENDER of the honesttick rows (it adds "OF Walk" and sends). The receiver "OF Walk" lives on Windows (above). The **Motorola** holds your daily account on the legacy store app: it only sends the message of A-PUSH; NOTHING is installed or changed on it.

★ Windows = Visual Studio and **Ctrl+F5** (#1844 (1)), never `dotnet build` for a Windows run (#663); after a close, **wait 5 seconds** before the next start. Run `use-a52s.ps1` as you always do before the first adb line; every line keeps `adb -d`; T-ABUILD needs the USB cable (the install). `adb install` does not start the app: open Spixi on the phone by hand (A-BUILD step 1). An extract goes only to a file in `Claude outputs\_transfer\`; the card asks only for what it prints. A switch row acts at the NEXT start. One card is open at a time. Do each numbered step, compare with the line under it, tap the number to tick it. Then mark the card: it opens the next one. At the end press **Copy results** and paste them in the main chat.

No AUTO card and no plan file: the rows openfail and pushrow are in the closed list `NOT_AUTO` (they are not in the row table of the adb walk script).

The script of T-ABUILD step 3, A-BUILD and A-PUSH is the main chat's `pushoff-2.ps1` (in `Spixi\Claude outputs\_transfer\`; it ran in the walk of train 6). The pass mark of A-PUSH is `push=1` in `pushoff-2-aon-result.txt`. It is not changed.

## 0 · Set-up

About 20 minutes. The copies FIRST (L149), then the notes (the A52s still runs its OLD build), then the branch work/train7. Do NOT build and do NOT install yet.

### S-COPY — Copy the data folder, the page stores and the native settings FIRST (Spixi closed)  (`train 7 set-up` · switch: none)

L149: your test account and its data stay. The copies stay on this PC.

1. Close Spixi on Windows.
   You should see: Spixi is closed.
2. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-honesttick-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-honesttick-…** is in Documents.
3. Run this line. It copies the page stores (kept under local app data).
   ```
   $s = "$env:LOCALAPPDATA\Spixi\WebView2"; if (Test-Path $s) { Copy-Item -Recurse $s ("$env:USERPROFILE\Documents\Spixi-webview2-copy-honesttick-" + (Get-Date -Format yyyyMMdd-HHmm)); 'copied' } else { 'none' }
   ```
   You should see: It prints **copied** (or **none**). No error.
4. Run this line. It copies the native settings file of Spixi (ONE file for every data folder) and keeps its path in a text file. OF-W-END puts it back.
   ```
   $all = @(Get-ChildItem "$env:LOCALAPPDATA" -Filter preferences.dat -File -Recurse -Depth 3 -ErrorAction SilentlyContinue | Where-Object { try { [IO.File]::ReadAllText($_.FullName) -cmatch '"(lockenabled|devMode)"' } catch { $false } }); if ($all.Count -ne 1) { throw ("found " + $all.Count + " settings files, not 1: stop and ask in the main chat") }; $p = $all[0].FullName; Copy-Item $p "$env:USERPROFILE\Documents\Spixi-prefs-copy-honesttick.dat" -Force; Set-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-honesttick.txt" $p; $p
   ```
   You should see: It prints the path of ONE **preferences.dat**. An error "found … settings files, not 1": STOP the walk and ask in the main chat.
5. Run this line. The two new data folders must not exist yet.
   ```
   "second=" + (Test-Path "$env:USERPROFILE\Documents\SpixiWalkOpenFail") + " third=" + (Test-Path "$env:USERPROFILE\Documents\SpixiWalkOpenFailB")
   ```
   You should see: **second=False third=False**. True: a folder of an earlier try is there; STOP and ask in the main chat (never delete it yourself).
6. On the A52s: Account › Backup › save the backup file.
   You should see: The backup file is saved.

Result: Pass / Fail / N/A · note:

### S-NOTE — Note the settings  (`train 7 set-up` · switch: none)

1. Start the Spixi you have now on Windows (**Ctrl+F5**, no wipe). Write in the note whether Developer mode is ON (Account › Developer is there) and whether App lock is On (Windows). Close Spixi.
   You should see: The two Windows values are in the note; Spixi is closed.
2. On the A52s: write in the note whether Developer mode is ON (A52s). If Account › Developer is not there, turn it on the way you always do (the 10 taps).
   You should see: The A52s value is in the note; Account › Developer is there.
3. On the A52s (the OLD build): Account › Notifications. Look at the row **Instant delivery via OneSignal**.
   You should see: It shows On or Off. Write it in the note.
4. On each device where Account › Developer is NOT there: turn Developer mode on the way you always do (the 10 taps on the Chats title). The cards W-BUILD, A-NOROW, A-MEDIA, A-ROWON and R-END need it. On Windows: start Spixi (**Ctrl+F5**, no wipe) for it, then close Spixi.
   You should see: Account › Developer is there on Windows and on the A52s.

Result: Pass / Fail / N/A · note:

### S-BRANCH — Get the branch work/train7  (`train 7 set-up` · switch: none)

The train's branch: honesttick, then fixb7, merged on the merge of train 6. Steps 5 and 6 prove that the base, both batch heads, the new file of each batch and the script of A-PUSH are there. Do NOT build and do NOT install yet: card A-PRE needs the build that is on the phone now.

1. Run this line (no changed file may show; else save it first).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: **##** and the current branch, with no changed file listed.
2. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
   ```
   You should see: It ends without an error.
3. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/train7
   ```
   You should see: **Switched to branch 'work/train7'** (or a new branch set up to track origin/work/train7).
4. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run this line. It checks the base (the merge of train 6) and the two batch heads.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git merge-base --is-ancestor 0152059d HEAD; $b = $LASTEXITCODE; git merge-base --is-ancestor 1311d8ef492de7ca263ad543349eb8503fe4c4f1 HEAD; $h = $LASTEXITCODE; git merge-base --is-ancestor a8f41f456b1f9a5798e827114e1a250dffb084fb HEAD; $f = $LASTEXITCODE; "train6=" + ($b -eq 0) + " honesttick=" + ($h -eq 0) + " fixb7=" + ($f -eq 0) + " same=" + ((git rev-parse HEAD) -eq (git rev-parse origin/work/train7))
   ```
   You should see: **train6=True honesttick=True fixb7=True same=True**.
6. Run this line. It checks the new file of each batch and the script of T-ABUILD, A-BUILD and A-PUSH.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; "openfail=" + (Test-Path "Spixi\Utils\OpenFail.cs") + " pushrow=" + (Test-Path "Spixi\Utils\PushRowRules.cs") + " script=" + (Test-Path "Claude outputs\_transfer\pushoff-2.ps1")
   ```
   You should see: **openfail=True pushrow=True script=True**. `script=False`: tell the main chat (T-ABUILD step 3, A-BUILD and A-PUSH run it); go on with A-PRE and the Windows cards.

Result: Pass / Fail / N/A · note:

## 1 · Android: the OLD build

About 5 minutes. A-PRE runs on the build that is on the phone now, BEFORE the Android install of the train.

### A-PRE — With the OLD build: the row Off  (`fixb7 item 3` · switch: none)

This makes the state "a phone whose stored value is Off" (a tester) before the new build comes. The new build must give this phone push again with no question.

1. On the A52s (the OLD build): Account › Notifications. Set **Instant delivery via OneSignal** to **Off** (if it is On). Stay on the page for 30 seconds.
   You should see: The row shows Off.

Result: Pass / Fail / N/A · note:

## 2 · Windows

About 40 minutes: the wipe and the Windows build (S-WIN), then fixb7 W-BUILD and W-CHIPS on the Windows test account, then honesttick OF-NEW (the second data folder; from here every Windows start opens it until OF-W-END) and OF-BUILD.

### S-WIN — The Windows build (wipe, then Ctrl+F5)  (`train 7 set-up` · switch: none)

C# and the html changed: wipe, then Ctrl+F5. The wipe line deletes long paths too. The wipe also deletes `ixian.cfg` (OF-NEW writes it again).

1. Close Visual Studio and Spixi. Run this line.
   ```
   $r = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { 'NOT wiped' } else { 'wiped' }
   ```
   You should see: It prints **wiped**. **NOT wiped**: close every Spixi and Visual Studio window and run it again.
2. Open SPIXI.sln, select the **Debug** configuration and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your Windows test account. A build error: paste it in the main chat (the first compile of this C# — honesttick: `Spixi\Utils\OpenFail.cs`, `OpenFailRules.cs`, one line of `StreamProcessor.cs` and of `SingleChatPage.xaml.cs`, `SystemLineRules.cs`, the OpenFailFlags block of `SpixiFlags.cs`, one row of `SwitchRowRules.cs`; fixb7: `PushRowRules.cs`, `SNotificationPrefs.cs`, `SettingsPage.xaml.cs`, the `PushRowFlags` block of `SpixiFlags.cs`, one row of `SwitchRowRules.cs`, `ChatMediaStoreRules.cs`).

Result: Pass / Fail / N/A · note:

### W-BUILD — Windows: the eleventh Developer row is there and OFF  (`fixb7 item 3` · switch: flagPushRow)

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

### OF-NEW — The new receiver account "OF Walk" in the second data folder  (`honesttick set-up` · switch: none)

From now on, every Windows start opens the folder named in `ixian.cfg`, until OF-W-END takes the line out.

1. Close Spixi on Windows. Wait 5 seconds. Run cfgNew.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkOpenFail"); Get-Content $cfg
   ```
   You should see: It prints the file with the line **spixiUserFolder = SpixiWalkOpenFail**.
2. Open SPIXI.sln (Debug, the Windows target). Wait 5 seconds. Press **Ctrl+F5**.
   You should see: The welcome screen (a new, empty data folder).
3. Create a NEW account. Name it **OF Walk**. Set a password you write down for this walk only.
   You should see: The new account opens on Chats (empty).
4. Look for Account › Developer (the setting is shared, so it is usually there). If it is not there, turn Developer mode on the way you always do (the 10 taps).
   You should see: Account › Developer is there.

Result: Pass / Fail / N/A · note:

### OF-BUILD — Windows: the tenth row and the state line  (`honesttick` · switch: flagOpenFail)

Only this build shows the new Developer row and writes `[FLAGS] openfail` at every start. The line goes into a file; you give only the count.

1. On Windows ("OF Walk"): open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The tenth row of the card is **Chat: a message that cannot be decrypted stores no empty row and sends no receipt; one row "A message could not be opened." — flagOpenFail (next start)**, right after the Add again row (the last row is the flagPushRow row of fixb7), and it is ON.
2. Run this line (Spixi may stay open).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\honesttick-win-build.txt"; Copy-Item "$env:USERPROFILE\Documents\SpixiWalkOpenFail\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[FLAGS] openfail on=1").Count
   ```
   You should see: A number of **1 or more** (the line `[FLAGS] openfail on=1`). 0 = the old build: do S-WIN again.

Result: Pass / Fail / N/A · note:

## 3 · Android: the build

About 25 minutes. The A52s on the USB cable (the install). Do NOT open Spixi in this card: A-BUILD opens it after the install (its first start is the one to count).

### T-ABUILD — The dev Release build of work/train7 on the phone (USB cable)  (`train 7 set-up` · switch: none)

The data stays (`adb -d install -r`). The first Android compile of this C# — honesttick: `OpenFail.cs`, `OpenFailRules.cs`, one line of `StreamProcessor.cs` and of `SingleChatPage.xaml.cs`, `SystemLineRules.cs`, the OpenFailFlags block; fixb7: `SPushService.cs` (Android), `SNotificationPrefs.cs`, `SettingsPage.xaml.cs`, `PushRowRules.cs`, `ChatMediaStoreRules.cs`. Do not wipe `Spixi\bin\x64`. Do NOT open Spixi in this card: A-BUILD opens it (its first start is the one to count).

1. Close Visual Studio. Run this line (it wipes ONLY the Android build folder and `Spixi\obj`).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes. The build text goes into a file in the transfer folder.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\train7-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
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

## 4 · Android rows: fixb7

About 50 minutes. fixb7 first: A-PUSH sends a message from the Motorola to the TEST account, and A-MEDIA deletes a seed chat history; the honesttick cards later add and remove the contact "OF Walk" on the TEST account. Do the cards in this order.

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
4. Run this line. It counts the state line of honesttick in the same log file (honesttick S-ABUILD step 4, folded in).
   ```
   (Select-String -Path "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2-aon-count.txt" -SimpleMatch "[FLAGS] openfail on=1").Count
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

## 5 · honesttick: the fault and the rows

About 70 minutes (the fault about 30, the rows about 40). Windows runs "OF Walk"; the A52s TEST account is the sender. From OF-REKEY on never start the folder SpixiWalkOpenFail again.

### OF-PAIR — The A52s adds "OF Walk"; a message each way  (`honesttick set-up` · switch: none)

1. On Windows ("OF Walk"): open your own Spixi address (Account; the screen with the QR code). On the A52s: Contacts › Add contact › scan the QR code on the Windows screen. Send the request.
   You should see: The A52s shows "OF Walk" as "request sent".
2. On Windows: open the request of the A52s TEST account and accept it.
   You should see: Within 2 minutes both sides show the other contact with its name, and the line "You are now connected …".
3. On the A52s: open the chat with "OF Walk". Send "of pair 1".
   You should see: "of pair 1" shows on Windows.
4. On Windows: in the chat with the A52s, send "of pair 2".
   You should see: "of pair 2" shows on the A52s.

Result: Pass / Fail / N/A · note:

### OF-B1 — Backup B1 of "OF Walk"  (`honesttick set-up` · switch: none)

1. On Windows ("OF Walk"): Account › Backup. Save the account backup in Documents with the name **openfail-B1**.
   You should see: The backup file is saved (write its file name in the note).

Result: Pass / Fail / N/A · note:

### OF-REKEY — The keys change after B1 (Add again on "OF Walk")  (`honesttick set-up` · switch: none)

"Add again" deletes the chat with the A52s in "OF Walk" (a test chat) and sends a new request; the A52s answers by itself with new keys.

1. On Windows ("OF Walk"): Contacts › the A52s TEST account › its contact page › copy its address.
   You should see: The address is copied.
2. Contacts › Add contact. Paste the address.
   You should see: The card "(name) is already in your contacts." with **View contact** and **Add again**.
3. Tap **Add again**. Wait 1 second. Tap **Add again** in the native dialog.
   You should see: The contact comes back with the "request sent" look. If Add again is not there: Contacts › the A52s contact › Remove, then Add contact › paste › Send request.
4. Wait up to 2 minutes (keep Spixi open in front on both).
   You should see: The A52s asks NOTHING; on Windows the contact gets its name back.
5. On the A52s: send "of after rekey".
   You should see: "of after rekey" shows on Windows (the new keys work).
6. Close Spixi on Windows. Wait 5 seconds.
   You should see: Spixi is closed. **From now on never start the folder SpixiWalkOpenFail again.**

Result: Pass / Fail / N/A · note:

### OF-RESTORE — Restore B1 into the third, empty data folder (the receiver now has OLD keys)  (`honesttick set-up` · switch: none)

A restore refuses when the folder already holds a wallet, so B1 goes into a NEW folder. The A52s keeps the NEW keys.

1. Spixi is closed. Run cfgNew (the third folder).
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkOpenFailB"); Get-Content $cfg
   ```
   You should see: It prints the file with the line **spixiUserFolder = SpixiWalkOpenFailB**.
2. Wait 5 seconds. Press **Ctrl+F5**.
   You should see: The welcome screen.
3. Choose Restore. Pick the file **openfail-B1** (OF-B1). Type the password of "OF Walk".
   You should see: "OF Walk" opens. In Contacts: the A52s TEST account with its name. The chats are empty (a backup holds no chat history).
4. Look for Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The row **Chat: a message that cannot be decrypted stores no empty row and sends no receipt; one row "A message could not be opened." — flagOpenFail (next start)** is ON.

Result: Pass / Fail / N/A · note:

### W-FAULT — Two unreadable messages: ONE row, a notification, an unread mark  (`honesttick` · switch: flagOpenFail ON)

Windows runs the RESTORED "OF Walk" (OF-RESTORE). Do not open the chat with the A52s on Windows before step 5.

1. On Windows: stay on Chats. Then minimise the Spixi window (it must not be in front, so that a notification can show).
   You should see: Spixi is minimised.
2. On the A52s: open the chat with "OF Walk". Send "of fault 1". Wait 10 seconds. Send "of fault 2".
   You should see: Both are sent on the A52s.
3. Wait up to 1 minute. Look at the Windows notification area.
   You should see: A Windows notification of Spixi (the text "New Message", maybe with the name). If none shows within 1 minute, write it in the note.
4. Bring Spixi back on Windows (Chats).
   You should see: The chat with the A52s has an unread mark (a count of **1**) and its last line reads **A message could not be opened.**
5. Run this line (Spixi may stay open).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $f = "$T\honesttick-w-fault.txt"; Copy-Item "$env:USERPROFILE\Documents\SpixiWalkOpenFailB\ixian.log" $f -Force; "chacha=" + (Select-String -Path $f -SimpleMatch "Error in chacha decryption").Count + " openfail=" + (Select-String -Path $f -SimpleMatch "[OPENFAIL] a message was not decrypted").Count + " notice1=" + (Select-String -Path $f -SimpleMatch "notice=1").Count + " empty=" + (Select-String -Path $f -SimpleMatch "EMPTY standard row").Count
   ```
   You should see: **chacha=** 1 or more, **openfail=** 2 or more (the A52s may send each message again), **notice1=1** (ONE row for the two), **empty=0**. Write the four numbers in the note.

Result: Pass / Fail / N/A · note:

### W-OPEN — The row in the chat: the words, the lock, no second row  (`honesttick` · switch: flagOpenFail ON)

1. On Windows: open the chat with the A52s.
   You should see: ONE row in the middle with a small lock and the words **A message could not be opened.** No empty bubble. No "of fault 1" or "of fault 2" text.
2. Switch the theme to the other one (light ↔ dark) in Account, the way you always do. Go back to the chat.
   You should see: The row is readable in both themes (the same look as the "You are now connected …" line).
3. Keep the chat open, Spixi in front. On the A52s: send "of fault 3".
   You should see: On Windows NO second row comes (the newest row is still the notice).
4. On Windows: in the chat, send "from restored".
   You should see: Your message shows on Windows. It does not arrive as text on the A52s (the keys differ; expected): the A52s runs this build too, so its chat with "OF Walk" may show the row **A message could not be opened.** — the same rule on the other side. Write in the note what the A52s shows.
5. On the A52s: send "of fault 4".
   You should see: On Windows a SECOND row **A message could not be opened.** shows, under "from restored" (a new run of failures).

Result: Pass / Fail / N/A · note:

### A-TICK — The sender's ticks: never "delivered" or "read" because of our app  (`honesttick` · switch: flagOpenFail ON)

What the code predicts: the restored record of the A52s in "OF Walk" is at handshake status 3 (from B1), so any receipt Windows could send would use the OLD keys and the A52s cannot read it. Our app sends no receipt at all now. Core itself still sends a receipt for about half of such messages (`core-receipt=1` in the log; known for v1, only the backend can stop it); with status 3 that receipt is unreadable on the A52s too.

1. On the A52s: open the chat with "OF Walk". Look at the ticks under "of fault 1" … "of fault 4".
   You should see: A clock or ONE grey tick under each. NO two grey ticks and NO two green ticks. If one shows two grey or two green: write which one in the note, and run step 2.
2. Only after a two-tick message: run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $f = "$T\honesttick-a-tick.txt"; Copy-Item "$env:USERPROFILE\Documents\SpixiWalkOpenFailB\ixian.log" $f -Force; "core1=" + (Select-String -Path $f -SimpleMatch "core-receipt=1").Count
   ```
   You should see: The number. The main chat reads the file.

Result: Pass / Fail / N/A · note:

### W-OFF — The switch OFF: the old behaviour (no row)  (`honesttick` · switch: flagOpenFail OFF, then ON again)

1. On Windows: Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Chat: a message that cannot be decrypted stores no empty row and sends no receipt; one row "A message could not be opened." — flagOpenFail (next start)** OFF. Close Spixi. Wait 5 seconds. Press **Ctrl+F5**.
   You should see: "OF Walk" opens (the restored folder).
2. Open the chat with the A52s. Keep it open, Spixi in front. On the A52s: send "of off 1".
   You should see: On Windows nothing new shows in the chat (no row, no bubble).
3. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $f = "$T\honesttick-w-off.txt"; Copy-Item "$env:USERPROFILE\Documents\SpixiWalkOpenFailB\ixian.log" $f -Force; $t = Get-Content $f; $i = ($t | Select-String -SimpleMatch "[FLAGS] openfail on=" | Select-Object -Last 1).LineNumber; $after = $t[$i..($t.Count - 1)]; "off=" + ($t[$i - 1] -match "on=0") + " empty=" + @($after | Select-String -SimpleMatch "EMPTY standard row").Count + " openfail=" + @($after | Select-String -SimpleMatch "[OPENFAIL]").Count
   ```
   You should see: **off=True**, **empty=** 1 or more (the old empty row, not drawn), **openfail=0**.
4. Turn the row ON again. Close Spixi. Wait 5 seconds. Press **Ctrl+F5**.
   You should see: "OF Walk" opens; the row is ON.

Result: Pass / Fail / N/A · note:

### W-AFTER — After Add again on the receiver, a new message is readable  (`honesttick` · switch: flagOpenFail ON)

1. On Windows ("OF Walk", restored): Contacts › the A52s contact › copy its address. Contacts › Add contact › paste. Tap **Add again**. Wait 1 second. Tap **Add again** in the native dialog.
   You should see: The contact comes back with the "request sent" look; the chat is empty but for the "request sent" note. (Without Add again: Remove the contact, then Add contact › Send request.)
2. Keep Spixi open in front on both. Wait up to 2 minutes.
   You should see: The A52s asks NOTHING; on Windows the contact gets its name back.
3. On the A52s: send "of after repair".
   You should see: "of after repair" shows on Windows as a normal message. Older messages ("of fault …") may show too: the A52s sends its queued copies again with the new keys — that is the readable copy that the old build could block. Write in the note which ones showed.

Result: Pass / Fail / N/A · note:

## 6 · Put back

About 15 minutes. The two Windows data folders of honesttick and the file openfail-B1 stay.

### OF-W-END — Windows as before: the data folder line out, the native settings back  (`honesttick set-up` · switch: flagOpenFail (check ON))

The folders `SpixiWalkOpenFail`, `SpixiWalkOpenFailB` and the file `openfail-B1` STAY (a test account; the main chat says later when they may go). Only the `ixian.cfg` line goes, and the S-COPY copy of the native settings comes back.

1. Close Spixi. Wait 5 seconds. Run cfgOff.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }); if ($old.Count) { Set-Content $cfg $old } else { Remove-Item $cfg } }; Test-Path $cfg
   ```
   You should see: **False** when the file is gone, **True** when other lines stay (no error).
2. Run this line (Spixi closed). It puts back the native settings file that S-COPY copied.
   ```
   $c = "$env:USERPROFILE\Documents\Spixi-prefs-copy-honesttick.dat"; if (-not (Test-Path $c)) { throw 'no S-COPY copy of the preferences file' }; $p = (Get-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-honesttick.txt" -ErrorAction Stop | Select-Object -First 1); if (-not (Test-Path $p)) { throw 'the preferences file of S-COPY is not there' }; Copy-Item $c $p -Force; 'put back'
   ```
   You should see: It prints **put back**.
3. Wait 5 seconds. Press **Ctrl+F5**. If it asks a password: the password of the Windows TEST account (once).
   You should see: Your Windows test account opens with its chats.
4. Check App lock and Developer mode against the S-NOTE note (Windows). With Developer mode On: Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: Both as S-NOTE noted; the row **Chat: a message that cannot be decrypted stores no empty row and sends no receipt; one row "A message could not be opened." — flagOpenFail (next start)** is ON.
5. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### OF-A-END — A52s as before  (`honesttick set-up` · switch: flagOpenFail (check ON))

1. On the A52s: Contacts › "OF Walk" › its contact page › Remove contact (only the contact; never Delete account). Confirm.
   You should see: "OF Walk" is gone from Contacts and Chats.
2. Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The row **Chat: a message that cannot be decrypted stores no empty row and sends no receipt; one row "A message could not be opened." — flagOpenFail (next start)** is ON.

Result: Pass / Fail / N/A · note:

### R-END — A52s and Windows as before  (`fixb7 set-up` · switch: flagPushRow (check OFF))

1. On the A52s: Account › Developer › "Release flags".
   You should see: The flagPushRow row is OFF.
2. Developer mode as S-NOTE noted (A52s and Windows): where it was Off, turn it off the way you always do.
   You should see: The settings are as before the walk.
3. Windows: the language as you use it; the window as you like it.
   You should see: Spixi on Windows as before.

Result: Pass / Fail / N/A · note:

## 7 · Apple walk (later)

Not today.

### I-OF-1 — iPhone / Mac: the state line and the row  (`honesttick` · Apple later · switch: flagOpenFail)

N/A now. Later, on the Apple walk: the build writes `[FLAGS] openfail on=1`; with a restored older backup on one side (as above), the receiver shows ONE row "A message could not be opened." with an unread mark for two unreadable messages. The rule is the same C# for every platform (the harness proves it: `OpenFailRulesTests`; the shell: `pins-honesttick/a-shell`).

Result: Pass / Fail / N/A · note:

### I-ROW — iPhone: no OneSignal row, push arrives  (`fixb7 item 3` · switch: flagPushRow OFF)

The Apple walk checks: Account › Notifications has no row "Instant delivery via OneSignal"; with Spixi swiped away a message from another phone gives a notification within 60 seconds. Apple later: mark N/A today.

Result: Pass / Fail / N/A · note:

### I-SCAN — iPhone and Mac: the scanner opens with no card, the chips fade  (`fixb7 items 2 and 4` · switch: none)

The Apple walk checks the scanner (no "Allow camera" card on a phone that allowed the camera before) and the chip fade in a long language (iPhone; Mac narrow list pane). Apple later: mark N/A today.

Result: Pass / Fail / N/A · note:

## 8 · Harness proof (not a card; from the honesttick sheet, word for word)

### N/A on a real device (harness proof) — honesttick

- **The receipt that is not sent:** no device line can show that a receipt was NOT sent; A-TICK shows its effect. Proof: `pins-honesttick/b-cs` (nothing in `OpenFail.cs` sends; the branch returns before `sendReceivedConfirmation`) and csh `OpenFailRulesTests`.
- **A readable copy of the SAME id after an unreadable one:** W-AFTER may show it; the order of a re-send cannot be forced. Proof: csh `a_readable_copy_after_a_failed_one_is_stored_and_shown`.
- **A stranger, a request, a bot, a group get no row:** needs forged packets. Proof: csh (the sender rows).
