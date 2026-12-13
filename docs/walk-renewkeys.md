# Walk — renewkeys ("Add again" on the "already in your contacts" card)

The same cards are the page "Spixi walk — renewkeys" (one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

**What the batch does (branch `work/renewkeys`, ONE build).** On the Add contact screen, the card "(name) is already in your contacts." now has TWO buttons: **View contact** and **Add again**. Under them is the line "Use this when messages with (name) do not arrive." A contact with no name shows its short address (6 characters … 6 characters). **Add again** opens a NATIVE confirmation: the title "Add (name) again?", the text "The chat history with (name) on this device is deleted. Spixi then sends a new contact request.", and the buttons **Add again** and **Cancel** (on Windows, Cancel has the focus). **Cancel**: nothing changes, the card is usable again, and no error line shows. **Add again**: the chat history with that contact on THIS device is deleted. The contact comes back with the "request sent" look, and its name is its address until the other side answers. ONE contact request goes out. The other side answers by itself when it had approved us (Core). Then the name and the photo come back, and messages go both ways. A contact that is a member of a group on this device: after Add again a plain message shows, "(name) is in a group. Leave the group before you add this contact again.", and NOTHING is deleted. A received request that is not accepted, a bot and a group row get no Add again button. The switch is the Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** (Account › Developer › the card "Release flags (a change acts after a restart)", the last row). It ships ON. OFF: the card shows only View contact. The log has the state line `[FLAGS] addagain on=1` (or `on=0`) at every start. Each "yes" writes ONE line `[ADDAGAIN] sent` (or `group`, `moved`, `failed`), and the confirmation writes its own line `[CONFIRM] removecontact ok` (or `cancel`).

**Time:** set-up about 40 minutes (the copies 5, the branch 5, the Windows build 10, the second data folder 10, the pairing 10), the Android build about 25, the build checks 10, the Android rows about 60, the Windows row about 20, the switch and the put-back about 20 — about 3 hours. The Apple part is later.

★ **L149 — your test account and its data stay.** The copies come FIRST (S-COPY). **Never** Delete account on the TEST account, never `adb uninstall`, never `pm clear`, never `run-as`; every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The walk sends no IXI.

★ **Each "yes" deletes a REAL chat history on the device of the card.** On the A52s: the chat with your second account (R-YES), the chat with your daily account on the Motorola (R-LEGACY), and the chat of one contact whose request was never answered (R-PENDING; it holds only the request). On Windows (the second account): the chat with the A52s TEST account (R-HOST1). R-GROUP must delete NOTHING. The other side keeps its own copy of each chat. No other chat may go. S-NOTE asks you to agree to this list before any row.

★ **The native preferences are shared.** On Windows, App lock, Developer mode, the switches and the stored password are ONE set for every data folder (`preferences.dat` under local app data). So a restore or a start in the second data folder changes them for the Windows test account too: App lock can turn On, and the Windows test account asks for its password once after the walk. S-COPY copies that file; R-W-END puts it back.

**Which screen is which host** (each host is walked once at least; each card names its host):

| Screen | Host |
|---|---|
| A52s: Contacts › Add contact › "Enter or paste a Spixi address" (the form opens INSIDE the home screen) | host 2 |
| Windows, a WIDE window (the detail pane on the right shows): Contacts › Add contact (the separate Add contact page opens in the right column) | host 1 |
| Windows, a NARROW window (no detail pane): Contacts › Add contact (inside the home screen) | host 2 (walked on the A52s) |
| A scanned contact QR code, the mini-app pick (any platform) | host 1 (not walked here) |

**The accounts.** The **TEST account** lives on the Galaxy A52s (package `com.ixilabs.spixi.dev`): the Android rows act there. The **second account** is your second account on Windows, in its OWN data folder `Documents\SpixiWalkAddAgain` (the line `spixiUserFolder = SpixiWalkAddAgain` in `ixian.cfg`; S-ACC). The Windows test account (`Documents\Spixi`) is not used by the rows and stays as it is. The **Motorola** holds your daily account on the legacy store app: it only sends messages; NOTHING is installed or changed on it.

★ Windows = Visual Studio and **Ctrl+F5** (#1844 (1)), never `dotnet build` for a run (#663); after a close, **wait 5 seconds** before the next start. Every card works over **Wi-Fi debugging**: run `use-a52s.ps1` as you always do before the first adb line; no card needs the USB cable. `adb install` does not start the app: open Spixi on the phone by hand. An extract goes only to a file in `Claude outputs\_transfer\`; the card asks only for what it prints. A switch row acts at the NEXT start. In the native confirmation, wait 1 second before you tap **Add again** (a faster tap counts as Cancel and writes `[CONFIRM] removecontact fast`). One card is open at a time. Do each numbered step, compare with the line under it, tap the number to tick it. Then mark the card: it opens the next one. At the end press **Copy results** and paste them in the main chat.

No AUTO card: the row addagain is not in the row table of the adb walk script.

## 0 · Set-up (Windows and the phones)

About 40 minutes. The copies FIRST (L149), then the notes, the branch, the wipe and the Windows build, the second data folder, the pairing.

### S-COPY — Copy the data folders, the page stores and the native settings FIRST (Spixi closed)  (`renewkeys set-up` · host: none · switch: none)

L149: your test account and its data stay. The copies stay on this PC. Never Delete account on the TEST account; the walk sends no IXI.

1. Close Spixi on Windows.
   You should see: Spixi is closed.
2. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-renewkeys-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-renewkeys-…** is in Documents.
3. Run this line. It copies the page stores (they are kept under local app data).
   ```
   $s = "$env:LOCALAPPDATA\Spixi\WebView2"; if (Test-Path $s) { Copy-Item -Recurse $s ("$env:USERPROFILE\Documents\Spixi-webview2-copy-renewkeys-" + (Get-Date -Format yyyyMMdd-HHmm)); 'copied' } else { 'none' }
   ```
   You should see: It prints **copied** (or **none**). No error.
4. Run this line. It copies the second data folder if it is there already (S-ACC copies it again after its first start).
   ```
   $d = "$env:USERPROFILE\Documents\SpixiWalkAddAgain"; if (Test-Path $d) { Copy-Item -Recurse $d ("$env:USERPROFILE\Documents\SpixiWalkAddAgain-copy-renewkeys-" + (Get-Date -Format yyyyMMdd-HHmm)); 'copied' } else { 'none yet' }
   ```
   You should see: It prints **copied** or **none yet**. No error.
5. Run this line. It copies the native settings file of Spixi (App lock, Developer mode, the switches; ONE file for every data folder) and keeps its path in a text file. R-W-END puts it back.
   ```
   $all = @(Get-ChildItem "$env:LOCALAPPDATA" -Filter preferences.dat -File -Recurse -Depth 3 -ErrorAction SilentlyContinue | Where-Object { try { [IO.File]::ReadAllText($_.FullName) -cmatch '"(lockenabled|devMode)"' } catch { $false } }); if ($all.Count -ne 1) { throw ("found " + $all.Count + " settings files, not 1: stop and ask in the main chat") }; $p = $all[0].FullName; Copy-Item $p "$env:USERPROFILE\Documents\Spixi-prefs-copy-renewkeys.dat" -Force; Set-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-renewkeys.txt" $p; $p
   ```
   You should see: It prints the path of ONE **preferences.dat**. An error "found … settings files, not 1": STOP the walk and ask in the main chat (S-ACC must not run without this copy).
6. On the A52s: Account › Backup › save the backup file.
   You should see: The backup file is saved. It holds the account. It may not hold the chat histories: treat a history that a row deletes as gone.

Result: Pass / Fail / N/A · note:

### S-NOTE — Note the settings; agree which chat histories may go  (`renewkeys set-up` · host: none · switch: none)

A stored switch value acts only in Developer mode. R-W-END and R-A-END set the values back.

1. Start the Spixi you have now on Windows (**Ctrl+F5**, no wipe). Look for Account › Developer. Write in the note whether Developer mode is ON and whether App lock is On (Windows).
   You should see: The two Windows values are in the note.
2. If Account › Developer is not there, turn Developer mode on the way you always do (the 10 taps). Close Spixi.
   You should see: Account › Developer was there; Spixi is closed.
3. On the A52s: look for Account › Developer. Write in the note whether Developer mode is ON (A52s). If it is not there, turn it on the way you always do (the 10 taps).
   You should see: The A52s value is in the note; Account › Developer is there.
4. Read the list and agree to it. These chat histories may be deleted: on the A52s, the chat with your second account (Windows), the chat with your daily account (Motorola) and the chat of one contact whose request was never answered; on Windows (second account), the chat with the A52s TEST account. A chat on this list that holds something you want to keep: save it first (a screenshot), or mark its card N/A.
   You should see: You agree. Write "list agreed" in the note (and any card you will skip).

Result: Pass / Fail / N/A · note:

### S-BRANCH — Get the branch work/renewkeys  (`renewkeys set-up` · host: none · switch: none)

The batch's branch, on top of the merge of train 5. Step 6 proves that the base and the new file are there.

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
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/renewkeys
   ```
   You should see: **Switched to branch 'work/renewkeys'** (or a new branch set up to track origin/work/renewkeys).
4. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/renewkeys
   ```
   You should see: The two hashes are **equal**.
6. Run the next line. It checks the base (the merge of train 5) and the new file of the batch.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git merge-base --is-ancestor 279e4c0b HEAD; "train5=" + ($LASTEXITCODE -eq 0) + " addagain=" + (Test-Path "Spixi\Utils\SAddAgain.cs")
   ```
   You should see: **train5=True addagain=True**.

Result: Pass / Fail / N/A · note:

### S-WIN — The Windows build (wipe, then Ctrl+F5)  (`renewkeys set-up` · host: none · switch: none)

C# and the html changed: wipe, then Ctrl+F5. Never dotnet build for Windows (#663). The wipe line deletes long paths too. It also deletes `ixian.cfg` (S-ACC writes it again). The page store is not in the build folder: the wipe does not touch it.

1. Close Visual Studio and Spixi. Run this line.
   ```
   $r = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { 'NOT wiped' } else { 'wiped' }
   ```
   You should see: It prints **wiped**. **NOT wiped**: close every Spixi and Visual Studio window and run it again.
2. Open SPIXI.sln, select the **Debug** configuration and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your Windows test account (no `ixian.cfg` yet). A build error: paste it in the main chat (the first compile of this C#: `AddAgainRules.cs`, `SAddAgain.cs`, `ContactNewPage.xaml.cs`, one line of `HomePage.xaml.cs`, the AddAgainFlags block of `SpixiFlags.cs`, one row of `SwitchRowRules.cs`; redesign-ci compiles the Windows side first on the pull request).
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### S-ACC — The second data folder with your second account  (`renewkeys set-up` · host: none · switch: none)

From now on, every Windows start opens the folder `Documents\SpixiWalkAddAgain`, until R-W-END takes the line out. The native settings are shared (see the head): a restore here can turn App lock On for the Windows test account too, and it replaces the stored password. R-W-END puts the S-COPY copy back; the Windows test account then asks for its password once. Keep Spixi with your second account open on this PC only during the walk (close it on any other device that has it). Wait 5 seconds after every close before a start.

1. Spixi is closed. Run this line. It tells whether the second data folder is there.
   ```
   "folder=" + (Test-Path "$env:USERPROFILE\Documents\SpixiWalkAddAgain")
   ```
   You should see: **folder=True** (your second account is there already) or **folder=False** (step 3 restores it). Write it in the note.
2. Run cfgNew.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkAddAgain"); Get-Content $cfg
   ```
   You should see: It prints the file with the line **spixiUserFolder = SpixiWalkAddAgain**.
3. Wait 5 seconds. Press **Ctrl+F5**. With folder=False: the welcome screen shows; choose Restore, pick the backup file of your SECOND account, type its password. With folder=True: your second account opens (if it asks a password: the password of the second account).
   You should see: Your SECOND account opens (check its name in Account: it is not the Windows test account and not the TEST account of the A52s). Never Delete account here or anywhere in this walk.
4. Look for Account › Developer. If it is not there, turn Developer mode on the way you always do (the 10 taps). Write in the note whether a lock screen showed at the start.
   You should see: Account › Developer is there.
5. Close Spixi. Wait 5 seconds. Run this line. It copies the second data folder before any row deletes a history in it.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\SpixiWalkAddAgain" ("$env:USERPROFILE\Documents\SpixiWalkAddAgain-copy-renewkeys-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **SpixiWalkAddAgain-copy-renewkeys-…** is in Documents. No error.

Result: Pass / Fail / N/A · note:

### S-PAIR — The two accounts are contacts; a message each way  (`renewkeys set-up` · host: none · switch: none)

The A52s still runs the build you have now (S-ABUILD comes next). R-YES and R-HOST1 need two approved contacts: each side answers the new request by itself only when it had approved the other.

1. Wait 5 seconds. Press **Ctrl+F5** (your second account opens). On Windows open Contacts: is the A52s TEST account there with its name? On the A52s open Contacts: is your second account there with its name (not an address, not "request sent")?
   You should see: Both are there with their names: go to step 4. Else: step 2.
2. Only when they are not contacts: on Windows open your own Spixi address (Account; the screen with the QR code). On the A52s: Contacts › Add contact › scan the QR code on the Windows screen. Send the request.
   You should see: The A52s shows the second account as "request sent".
3. On Windows: open the request of the A52s TEST account and accept it.
   You should see: Within 2 minutes both sides show the other contact with its name.
4. On the A52s: open the chat with your second account. Send "rk pair 1".
   You should see: "rk pair 1" shows on Windows.
5. On Windows: in the chat with the A52s, send "rk pair 2".
   You should see: "rk pair 2" shows on the A52s.
6. On the Motorola: send "rk pair 3" to the TEST account. Do nothing else on the Motorola.
   You should see: "rk pair 3" shows on the A52s in the chat with your daily account (with its name).
7. On the A52s: open Contacts › your second account › its contact page. Copy its address (tap the address or its Copy button). Check that the copy works (paste it once into any field and clear it again).
   You should see: The address copies. The rows paste addresses this way. It does not copy: write it in the note; then send the address from Windows as a message and copy it from the message on the A52s (long-press › Copy).
8. Close Spixi on Windows.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

## 1 · Android: the build

About 25 minutes.

### S-ABUILD — The dev Release build of work/renewkeys on the phone  (`renewkeys set-up` · host: none · switch: none)

The data stays (adb -d install -r). The first Android compile of this C#. Do not wipe Spixi\bin\x64 (the Windows build and its `ixian.cfg`). The Galaxy A52s keeps about 4 minutes of log: each count line runs AT ONCE after its steps.

1. Close Visual Studio. Run this line (it wipes ONLY the Android build folder and `Spixi\obj`).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes. The build text goes into a file in the transfer folder.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**. If not: the file renewkeys-android-build.txt holds the text; write in the note which file the `CS` error names.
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
   You should see: Spixi opens with your TEST account.

Result: Pass / Fail / N/A · note:

## 2 · Is this the new build?

About 10 minutes.

### R-BUILD-W — Windows: the row and the state line  (`renewkeys` · host: none · switch: flagAddAgain)

Only this build shows the new Developer row and writes `[FLAGS] addagain` at every start. Windows runs your second account (S-ACC). The line goes into a file; you give only the count.

1. Open SPIXI.sln again (Debug, the Windows target). Wait 5 seconds. Press **Ctrl+F5** (S-ABUILD wiped `Spixi\obj`: the build takes a few minutes).
   You should see: Spixi starts with your SECOND account.
2. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The last row of the card is **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)**, and it is ON.
3. Run this line (Spixi may stay open). You may also read the line in Account › Developer › the log view.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-win-build.txt"; Copy-Item "$env:USERPROFILE\Documents\SpixiWalkAddAgain\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[FLAGS] addagain on=1").Count
   ```
   You should see: A number of **1 or more** (the line `[FLAGS] addagain on=1`). 0 = the old build: do S-WIN again.
4. Leave Spixi open on Windows, on Chats. The Android rows need it to answer by itself.
   You should see: Windows shows Chats of your second account.

Result: Pass / Fail / N/A · note:

### R-BUILD-A — A52s: the row and the state line  (`renewkeys` · host: none · switch: flagAddAgain)

1. On the A52s open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The last row of the card is **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)**, and it is ON.
2. Run this line. It stops Spixi and empties the log.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: It ends without an error.
3. Open Spixi by hand. Wait until Chats shows. Then run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-android-build.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[FLAGS] addagain on=1").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] addagain on=1`). 0 = the old build: do S-ABUILD again.

Result: Pass / Fail / N/A · note:

## 3 · Android rows (host 2)

About 60 minutes. Spixi stays open IN FRONT on the A52s while a card waits for an answer. Windows stays open on Chats (R-BUILD-W). Each count line runs AT ONCE after its steps (the A52s keeps about 4 minutes of log). Every card here runs with the Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** ON (R-BUILD-A).

### R-CARD-A — The card of a contact with a name: two buttons and the line  (`renewkeys` · host 2 (A52s) · switch: flagAddAgain ON)

The Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON. This card only looks: it taps no Add again.

1. On the A52s: copy the address of your second account (Contacts › your second account › its contact page › copy the address, as S-PAIR step 7).
   You should see: The address is copied.
2. Go back to Contacts. Tap Add contact › "Enter or paste a Spixi address". Paste the address.
   You should see: The form opens inside the home screen (host 2). The card says "**(the name of your second account) is already in your contacts.**", with two buttons **View contact** and **Add again**, and under them the line "**Use this when messages with (the name) do not arrive.**"
3. Tap **View contact**.
   You should see: The contact page of your second account opens. Go back to the form (or to Contacts).

Result: Pass / Fail / N/A · note:

### R-CARD-NONAME — The card of a contact with no name: the short address  (`renewkeys` · host 2 (A52s) · switch: flagAddAgain ON)

The Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON. A contact with no name shows its address as its name, for example one whose request was never answered. R-PENDING uses the same contact. The phone has none: mark N/A and write "none on the phone"; the harness proves it (`AddAgainRulesTests`, the dialogName rows) and the pin `pins-renewkeys/a-card`. This card only looks.

1. On the A52s open Contacts. Look for a contact whose name is its address (or that shows "request sent").
   You should see: There is one: write "found" in the note. None: mark N/A.
2. Open its contact page. Copy its address.
   You should see: The address is copied.
3. Contacts › Add contact › "Enter or paste a Spixi address". Paste the address.
   You should see: The card says "**(short address) is already in your contacts.**": the short address is the first 6 characters, "…", and the last 6 characters. Two buttons **View contact** and **Add again**; the line "Use this when messages with (short address) do not arrive."
4. Go back to Contacts. Do not tap Add again.
   You should see: Nothing changed.

Result: Pass / Fail / N/A · note:

### R-NO — Add again, then Cancel: nothing changes  (`renewkeys` · host 2 (A52s) · switch: flagAddAgain ON)

The Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON. Cancel must change nothing and show no error line.

1. Run this line. It empties the log.
   ```
   adb -d logcat -c
   ```
   You should see: It ends without an error.
2. On the A52s: Contacts › Add contact › "Enter or paste a Spixi address". Paste the address of your second account (copy it again as in R-CARD-A if needed). Tap **Add again**.
   You should see: A NATIVE confirmation (a system dialog, not a sheet in the page). Title "**Add (the name) again?**". Text "**The chat history with (the name) on this device is deleted. Spixi then sends a new contact request.**" Buttons **Add again** and **Cancel**.
3. Tap **Cancel**.
   You should see: The dialog closes. The card is still there and usable (both buttons). No error line shows.
4. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-a-no.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $m = @(Select-String -Path $f -Pattern '\[(CONFIRM\] removecontact|ADDAGAIN\])' | ForEach-Object { [regex]::Match($_.Line, '\[(CONFIRM|ADDAGAIN)\].*').Value }); "lines=" + $m.Count; $m
   ```
   You should see: **lines=1** and the line `[CONFIRM] removecontact cancel`. NO `[ADDAGAIN]` line.
5. Go back. Open the chat with your second account. Open Contacts.
   You should see: The chat holds its messages as before ("rk pair 1", "rk pair 2"). The contact keeps its name.

Result: Pass / Fail / N/A · note:

### R-YES — Add again, then Add again: the history goes, ONE request, the other side answers  (`renewkeys` · host 2 (A52s) · switch: flagAddAgain ON)

The Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON. ★ This card DELETES the chat with your second account on the A52s (S-NOTE list). Windows keeps its own copy. Windows is open on Chats (R-BUILD-W).

1. Run this line. It empties the log.
   ```
   adb -d logcat -c
   ```
   You should see: It ends without an error.
2. On the A52s: Contacts › Add contact › "Enter or paste a Spixi address". Paste the address of your second account. Tap **Add again**.
   You should see: The native confirmation of R-NO step 2.
3. Wait 1 second. Tap **Add again** in the dialog.
   You should see: The form closes (or shows that the request is sent). In Contacts your second account shows its address as its name and the "request sent" look. Its chat is empty but for the "request sent" note.
4. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-a-yes.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $m = @(Select-String -Path $f -Pattern '\[(CONFIRM\] removecontact|ADDAGAIN\])' | ForEach-Object { [regex]::Match($_.Line, '\[(CONFIRM|ADDAGAIN)\].*').Value }); "lines=" + $m.Count; $m
   ```
   You should see: **lines=2**: `[CONFIRM] removecontact ok` and `[ADDAGAIN] sent` (ONE request went out). `[CONFIRM] removecontact fast`: the tap was too quick; do steps 2 and 3 again.
5. Look at Windows. Do not touch it. Wait up to 2 minutes.
   You should see: Windows asks NOTHING (no request question, no new request row): it answers by itself. Its chat with the A52s still holds its messages.
6. On the A52s keep Spixi open in front. Wait up to 2 minutes.
   You should see: Your second account gets its name and its photo back. The "request sent" look goes.
7. On the A52s: open the chat with your second account. Send "rk yes 1".
   You should see: "rk yes 1" shows on Windows.
8. On Windows: send "rk yes 2" to the A52s.
   You should see: "rk yes 2" shows on the A52s.

Result: Pass / Fail / N/A · note:

### R-LEGACY — Add again against the daily account on the Motorola (the legacy app)  (`renewkeys` · host 2 (A52s) · switch: flagAddAgain ON)

The Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON. ★ This card DELETES the chat with your daily account on the A52s (S-NOTE list). On the Motorola you only send a message back: nothing else is done there (no tap on a request, no setting, no install). The Motorola waits on battery, maybe with Spixi in the background: a phone can freeze a background app (Samsung sooner than others). If the answer comes only after you open Spixi on the Motorola, write that in the note.

1. On the A52s: copy the address of your daily account (Contacts › your daily account › its contact page › copy the address). Run this line. It empties the log.
   ```
   adb -d logcat -c
   ```
   You should see: The address is copied; the line ends without an error.
2. On the A52s: Contacts › Add contact › "Enter or paste a Spixi address". Paste the address.
   You should see: The card "(the name of your daily account) is already in your contacts." with **View contact** and **Add again** and the line under them.
3. Tap **Add again**. Wait 1 second. Tap **Add again** in the dialog.
   You should see: The dialog named your daily account. Then the form closes; the contact shows its address as its name and the "request sent" look; its chat is empty but for the "request sent" note.
4. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-a-legacy.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $m = @(Select-String -Path $f -Pattern '\[(CONFIRM\] removecontact|ADDAGAIN\])' | ForEach-Object { [regex]::Match($_.Line, '\[(CONFIRM|ADDAGAIN)\].*').Value }); "lines=" + $m.Count; $m
   ```
   You should see: **lines=2**: `[CONFIRM] removecontact ok` and `[ADDAGAIN] sent`.
5. On the A52s keep Spixi open in front. Wait up to 3 minutes. If nothing comes: open Spixi on the Motorola (only open it) and wait 1 more minute.
   You should see: The contact gets its name and photo back. The Motorola shows NO request question. If the Motorola shows a request question: do NOT tap it; write it in the note; mark Fail; tell the main chat.
6. On the A52s: send "rk legacy 1" to your daily account.
   You should see: "rk legacy 1" shows on the Motorola.
7. On the Motorola: send "rk legacy 2" back. Nothing else.
   You should see: "rk legacy 2" shows on the A52s.

Result: Pass / Fail / N/A · note:

### R-PENDING — A contact whose request was never accepted: Add again sends ONE new request  (`renewkeys` · host 2 (A52s) · switch: flagAddAgain ON)

The Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON. The contact of R-CARD-NONAME (a request we sent, never answered). ★ Its chat (only the request) is deleted (S-NOTE list). No such contact: mark N/A; the harness proves the row (`AddAgainRulesTests`: a sent request that is not answered is offered; a received request is not) and the pin `pins-renewkeys/a-card`.

1. Run this line. It empties the log.
   ```
   adb -d logcat -c
   ```
   You should see: It ends without an error.
2. On the A52s: copy the address of that contact (its contact page). Contacts › Add contact › "Enter or paste a Spixi address". Paste it.
   You should see: The card with **View contact** and **Add again** (the button shows for this contact too).
3. Tap **Add again**. Wait 1 second. Tap **Add again** in the dialog.
   You should see: The dialog named the short address (6 … 6). Then the form closes. The contact is there again with the "request sent" look.
4. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-a-pending.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $m = @(Select-String -Path $f -Pattern '\[(CONFIRM\] removecontact|ADDAGAIN\])' | ForEach-Object { [regex]::Match($_.Line, '\[(CONFIRM|ADDAGAIN)\].*').Value }); "lines=" + $m.Count; $m
   ```
   You should see: **lines=2**: `[CONFIRM] removecontact ok` and `[ADDAGAIN] sent` (ONE new request).
5. Open Contacts.
   You should see: The contact shows ONCE (no second row).

Result: Pass / Fail / N/A · note:

### R-GROUP — A contact in a group: the plain message, and NOTHING is deleted  (`renewkeys` · host 2 (A52s) · switch: flagAddAgain ON)

The Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON. A test group with your second account as its member. Core refuses to remove a member of a group, so nothing may change. A Fail here can delete the chat with your second account (it is on the S-NOTE list): write what you see.

1. On the A52s: Chats › the new-chat button › **Create group**. Select your second account. Tap the ✓ in the top bar. Name the group "rk group test". Create it.
   You should see: The group "rk group test" shows in Chats. On Windows an invite or the group may show: do nothing there yet.
2. Run this line. It empties the log.
   ```
   adb -d logcat -c
   ```
   You should see: It ends without an error.
3. Contacts › Add contact › "Enter or paste a Spixi address". Paste the address of your second account. Tap **Add again**. Wait 1 second. Tap **Add again** in the dialog.
   You should see: A plain message: "**(the name) is in a group. Leave the group before you add this contact again.**" with OK. Tap OK. Under the address the same sentence shows as a red line; the row "(the name) is already in your contacts." stays; the Add again row is gone; **Send request** stays grey (it cannot be tapped).
4. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-a-group.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $m = @(Select-String -Path $f -Pattern '\[(CONFIRM\] removecontact|ADDAGAIN\])' | ForEach-Object { [regex]::Match($_.Line, '\[(CONFIRM|ADDAGAIN)\].*').Value }); "lines=" + $m.Count; $m
   ```
   You should see: **lines=2**: `[CONFIRM] removecontact ok` and `[ADDAGAIN] group`. NO `[ADDAGAIN] sent`.
5. Go back. Open the chat with your second account. Open Contacts.
   You should see: The chat still holds "rk yes 1" and "rk yes 2". The contact keeps its name (no "request sent").
6. Open the group "rk group test" › its info › **Leave group** (or Delete). Confirm.
   You should see: The group is gone from Chats.
7. On Windows: if the group or its invite shows, leave the group there too (its info › Leave group), or decline the invite.
   You should see: No test group is left on either side.

Result: Pass / Fail / N/A · note:

## 4 · Windows row (host 1)

About 20 minutes. Windows runs your second account.

### R-HOST1 — Windows, wide window: the Add contact page in the right column  (`renewkeys` · host 1 (Windows, wide) · switch: flagAddAgain ON)

The Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON (R-BUILD-W). ★ This card DELETES the chat with the A52s TEST account in your second account on Windows (S-NOTE list). The A52s keeps its copy. Keep Spixi open IN FRONT on the A52s: it answers by itself. If you let the A52s go to the background on battery and the answer comes only after you open Spixi there, write that in the note (Samsung can freeze a background app sooner).

1. On Windows (Spixi open; else wait 5 seconds and press **Ctrl+F5**): Contacts › the A52s TEST account › its contact page. Copy its address.
   You should see: The address is copied. (It does not copy: on the A52s send your own address as a message to the second account, and copy it from the message on Windows.)
2. Make the window WIDE (the detail pane on the right shows). Chats › open the chat with the A52s TEST account: it shows in the RIGHT column with its messages. Then press the new-chat button (**+**) › **Add contact**.
   You should see: The separate Add contact page opens in the RIGHT column over the chat (host 1), not inside the contacts list.
3. Paste the address.
   You should see: The card "(the name of the A52s TEST account) is already in your contacts." with **View contact** and **Add again**, and the line "Use this when messages with (the name) do not arrive."
4. Click **Add again**.
   You should see: The NATIVE confirmation: "Add (the name) again?", the text about the deleted history, the buttons **Add again** and **Cancel**. **Cancel has the focus** (its ring or accent).
5. Click **Cancel**.
   You should see: The dialog closes. The page and the card stay, usable. No error line.
6. Run this line (Spixi stays open).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-win-host1-no.txt"; Copy-Item "$env:USERPROFILE\Documents\SpixiWalkAddAgain\ixian.log" $f -Force; $m = @(Select-String -Path $f -Pattern '\[(CONFIRM\] removecontact|ADDAGAIN\])' | ForEach-Object { [regex]::Match($_.Line, '\[(CONFIRM|ADDAGAIN)\].*').Value }); "lines=" + $m.Count; $m | Select-Object -Last 3
   ```
   You should see: The LAST line is `[CONFIRM] removecontact cancel`, and no `[ADDAGAIN]` line is listed. Write the **lines=** number.
7. Click **Add again**. Wait 1 second. Click **Add again** in the dialog.
   You should see: The page closes. The right column does NOT show the old conversation with its messages (it is empty, or it shows the new chat with only the "request sent" note). In Contacts the A52s account shows its address as its name and the "request sent" look. Its chat on Windows is empty but for the "request sent" note.
8. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-win-host1-yes.txt"; Copy-Item "$env:USERPROFILE\Documents\SpixiWalkAddAgain\ixian.log" $f -Force; $m = @(Select-String -Path $f -Pattern '\[(CONFIRM\] removecontact|ADDAGAIN\])' | ForEach-Object { [regex]::Match($_.Line, '\[(CONFIRM|ADDAGAIN)\].*').Value }); "lines=" + $m.Count; $m | Select-Object -Last 3
   ```
   You should see: **lines=** the number of step 6 plus 2. The last two lines are `[CONFIRM] removecontact ok` and `[ADDAGAIN] sent`.
9. Look at the A52s (Spixi in front). Do not touch it. Wait up to 2 minutes.
   You should see: The A52s asks NOTHING: it answers by itself. On Windows the A52s account gets its name and its photo back.
10. On Windows: send "rk host1 1" to the A52s. On the A52s: send "rk host1 2" back.
    You should see: Each message shows on the other side.
11. Close Spixi on Windows.
    You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

## 5 · The switch (Android)

About 10 minutes.

### R-OFF — The row OFF: the card shows only View contact; then ON again  (`renewkeys` · host 2 (A52s) · switch: flagAddAgain (this card turns it OFF and back ON))

The switch is read once per start; the state line is written at every start. A stored 0 acts only in Developer mode (S-NOTE). Each count line runs AT ONCE after its steps.

1. On the A52s open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** **OFF**.
   You should see: The row shows OFF.
2. Run this line. It stops Spixi and empties the log. Then open Spixi by hand and wait until Chats shows.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: Spixi opens on Chats.
3. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-android-off.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[FLAGS] addagain on=0").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] addagain on=0`).
4. Contacts › Add contact › "Enter or paste a Spixi address". Paste the address of your second account.
   You should see: The card "(the name) is already in your contacts." with ONLY **View contact**. No Add again button and no line "Use this when…".
5. Go back. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** **ON**. Run this line. Then open Spixi by hand and wait until Chats shows.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: The row showed ON; Spixi opens on Chats.
6. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-android-on.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[FLAGS] addagain on=1").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] addagain on=1`).

Result: Pass / Fail / N/A · note:

## 6 · Put back

About 10 minutes.

### R-W-END — Windows as before: the second data folder line out, the native settings back  (`renewkeys set-up` · host: none · switch: flagAddAgain (check ON))

The folder `Documents\SpixiWalkAddAgain` and its copies STAY (your second account). Only the `ixian.cfg` line goes, and the S-COPY copy of the native settings comes back.

1. Spixi is closed. Run cfgOff.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }); if ($old.Count) { Set-Content $cfg $old } else { Remove-Item $cfg } }; Test-Path $cfg
   ```
   You should see: **False** when the file is gone, **True** when other lines stay (no error).
2. Run this line (Spixi closed). It puts back the native settings file that S-COPY copied.
   ```
   $c = "$env:USERPROFILE\Documents\Spixi-prefs-copy-renewkeys.dat"; if (-not (Test-Path $c)) { throw 'no S-COPY copy of the preferences file' }; $p = (Get-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-renewkeys.txt" -ErrorAction Stop | Select-Object -First 1); if (-not (Test-Path $p)) { throw 'the preferences file of S-COPY is not there' }; Copy-Item $c $p -Force; 'put back'
   ```
   You should see: It prints **put back**.
3. Wait 5 seconds. Press **Ctrl+F5**. If it asks a password: the password of the Windows TEST account (it asks once, because the stored password is shared).
   You should see: Your Windows test account opens with its chats.
4. Check App lock and Developer mode against the S-NOTE note (Windows). If Developer mode is On: Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: Both as S-NOTE noted. With Developer mode On: the row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON.
5. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### R-A-END — A52s as before: the row ON, Developer mode as noted  (`renewkeys set-up` · host: none · switch: flagAddAgain (check ON))

1. On the A52s open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON.
2. Developer mode as S-NOTE noted (A52s): if it was Off, turn it off the way you always do.
   You should see: The settings are as before the walk.

Result: Pass / Fail / N/A · note:

## 7 · Apple walk (later)

Not today.

### R-APPLE — iPhone and Mac: later  (`renewkeys` · host 1 and host 2 · switch: flagAddAgain)

The Apple walk checks: the card with both buttons and the line (iPhone: host 2; Mac wide window: host 1), the native confirmation (Cancel changes nothing), one "yes" against a contact on the S-NOTE kind of list, and the row OFF / ON with `[FLAGS] addagain on=0` / `on=1`. Apple later: mark N/A today.

Result: Pass / Fail / N/A · note:
