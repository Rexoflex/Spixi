# Walk — firstrow (a new contact does not start with "A message could not be opened.")

The same cards are the page "Spixi walk — firstrow" (https://claude.ai/artifact/6NpH1ci5qVQEson1j7kfKk; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

The branch is **`work/firstrow`**. It holds the train `work/fixb9` too (the art train and `fixb9`), so **ONE build of this branch serves both walks**: this sheet and `docs/walk-fixb9.md` ("Spixi walk — fixb9"). In its S-BUILD and A-BUILD use this branch's build. New here is one rule in C#: when the nickname of a new contact arrives before the keys, the chat gets no row "A message could not be opened.". No page, no bridge change, no new switch, no new text. The rule is behind the switch **flagOpenFail** (ON).

Your test accounts stay (L149): **never** Delete account, never `adb uninstall`, never `pm clear`; on the A52s every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The cards use a NEW account "FR Walk" on Windows in its own data folder, so no chat of your test accounts is emptied. Do W-NEW, A-NEW and W-FAULT in this order. **If you stop before the end, do step 5 of W-FAULT** (it puts Windows back).

★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. After a close, **wait 5 seconds** before the next start. The label texts are the English ones.

★ "Add again" alone does not show the fault: there the accepting side never asks for the nickname (that is why the run of 2026-12-20 did not show it). So these cards make a real new contact, and the asking side is offline while you accept.

Do each numbered step and compare it with the line "You should see". Then mark the card. At the end press **Copy results** and paste them in the main chat.

## Cards

### S-BUILD — The branch work/firstrow on Windows and on the A52s  (`set-up` · switch: none)

This is the first build of this C#. A build error is an error of this batch.

1. Close Visual Studio and Spixi. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: **##** and a branch (work/artbatch3 or later), with no changed file listed. A changed file: stop and tell the main chat.
2. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git switch work/firstrow; git pull --ff-only; "same=" + ((git rev-parse HEAD) -eq (git rev-parse origin/work/firstrow)) + " fix=" + [bool](Select-String -Path "Spixi\Utils\OpenFail.cs" -SimpleMatch "OpenFailRules.coreOwnId(rdr.streamMessage.id)" -Quiet)
   ```
   You should see: **same=True fix=True** in the last line.
3. Run this line. It wipes the two build folders.
   ```
   $r = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { "NOT wiped" } else { "wiped" }
   ```
   You should see: **wiped**. NOT wiped: close every Spixi and Visual Studio window and run it again.
4. Open SPIXI.sln, the **Debug** configuration, the Windows target. Press **Ctrl+F5**. Then close Spixi and Visual Studio.
   You should see: Spixi starts with your Windows test account.
5. Connect the A52s by USB and unlock it. Run this line. It takes some minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\firstrow-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**.
6. Run this line. Then open Spixi on the phone by hand.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: **Success**, and Spixi opens with your phone test account.

Result: Pass / Fail / N/A · note:

### W-NEW — Windows accepts a new contact: no failure row  (`firstrow` · switch: flagOpenFail ON)

1. Close Spixi. Wait 5 seconds. Run this line. It copies the native settings file (App lock, Developer mode, the switches: one file for all data folders) and sets the new data folder. The stored password is not in that file: "FR Walk" replaces it, so have the password of your Windows test account ready for the end (W-FAULT step 5).
   ```
   $d = "$env:USERPROFILE\Documents"; if ((Test-Path "$d\Spixi-prefs-copy-firstrow.dat") -or (Test-Path "$d\SpixiWalkFirstRow") -or (Test-Path "$d\SpixiWalkFirstRowB")) { throw "this card was started before: stop here and tell the main chat" }; $all = @(Get-ChildItem "$env:LOCALAPPDATA" -Filter preferences.dat -File -Recurse -Depth 3 -ErrorAction SilentlyContinue | Where-Object { try { [IO.File]::ReadAllText($_.FullName) -cmatch '"(lockenabled|devMode)"' } catch { $false } }); if ($all.Count -ne 1) { throw ("found " + $all.Count + " settings files, not 1: stop and tell the main chat") }; Copy-Item $all[0].FullName "$d\Spixi-prefs-copy-firstrow.dat" -ErrorAction Stop; Set-Content "$d\Spixi-prefs-path-firstrow.txt" $all[0].FullName; $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkFirstRow"); Get-Content $cfg
   ```
   You should see: The line **spixiUserFolder = SpixiWalkFirstRow**, and no red text.
2. Open SPIXI.sln (**Debug**, the Windows target) and press **Ctrl+F5**. Create a NEW account with the name **FR Walk** and a password that you write down for this walk only.
   You should see: The new account opens with no chats.
3. On the A52s: Contacts › **Add contact** › scan the QR code of "FR Walk" (Windows: Account, the screen with the QR code) › **Send request**.
   You should see: A contact request of the A52s account on Windows. Do not accept it yet.
4. On the A52s turn **Airplane mode ON**. Then: Account › the pencil beside your name, add the number 2 at the end, press Enter (Done) on the keyboard. (So the name packet waits in the phone: this is the case of the fault. The contacts of this test account get the new name; step 7 puts it back. Do that also when a step fails.)
   You should see: The A52s is offline, and its new name shows on Account.
5. On Windows open the request and click **Accept**. Wait 10 seconds. On the A52s turn **Airplane mode OFF** and keep Spixi in front.
   You should see: Within 2 minutes the chat on Windows has the line "You are now connected with …". The contact shows a name. It can also be its address or the name without the 2: a known fault of the packet order; then the name comes with step 7.
6. On Windows look at the rows right under "You are now connected with …".
   You should see: There is NO row **A message could not be opened.**
7. On the A52s send "firstrow 1" to "FR Walk". Then put your old name back in the same way as in step 4.
   You should see: "firstrow 1" and then the old name on Windows.
8. Run this line (Spixi may stay open). It reads the log file of this start.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\firstrow-w-new.txt"; Copy-Item "$env:USERPROFILE\Documents\SpixiWalkFirstRow\ixian.log" $f -Force; "switch=" + (Select-String -Path $f -SimpleMatch "[FLAGS] openfail on=1").Count + " keys=" + (Select-String -Path $f -SimpleMatch "In received keys2").Count + " early=" + (Select-String -Path $f -SimpleMatch "notice=0 core-receipt").Count + " row=" + (Select-String -Path $f -SimpleMatch "notice=1 core-receipt").Count
   ```
   You should see: **switch=1**, **keys=1** or more and **row=0**. **early=1** or more: a packet came before the keys (most likely the nickname) and the new rule worked. **early=0**: the packets came in the right order this time (it depends on some seconds); steps 6 and 7 count. Write the four numbers in the note.
9. On Windows: Account › **Backup**. Save the backup in Documents with the name **firstrow-B1**.
   You should see: The backup is saved. W-FAULT needs it.

Result: Pass / Fail / N/A · note:

### A-NEW — The A52s accepts a new contact: no failure row  (`firstrow` · switch: flagOpenFail ON)

1. On Windows ("FR Walk"): the A52s contact › its contact page › copy its address, then **Remove contact**. On the A52s: "FR Walk" › its contact page › **Remove contact**. Confirm both.
   You should see: Each contact is gone.
2. Run this line. It stops Spixi on the A52s and empties the log buffer of the phone; no data is lost. Then open Spixi on the A52s.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c; "cleared"
   ```
   You should see: **cleared**, and Spixi opens on the A52s.
3. On Windows: Contacts › **Add contact** › paste the address › **Send request**.
   You should see: A contact request of "FR Walk" on the A52s. Do not accept it yet.
4. Close Spixi on Windows. Wait 10 seconds. On the A52s open the request and tap **Accept**. Wait 10 seconds. On Windows press **Ctrl+F5**.
   You should see: Within 2 minutes the chat on the A52s has the line "You are now connected with …", and the contact shows a name (or its address: write it in the note).
5. On the A52s look at the rows right under "You are now connected with …".
   You should see: There is NO row **A message could not be opened.**
6. On Windows send "firstrow 2". Then run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $f = "$T\firstrow-a-new.txt"; adb -d logcat -d -v threadtime | Out-File -FilePath $f -Encoding utf8; "switch=" + (Select-String -Path $f -SimpleMatch "[FLAGS] openfail on=1").Count + " keys=" + (Select-String -Path $f -SimpleMatch "In received keys2").Count + " early=" + (Select-String -Path $f -SimpleMatch "notice=0 core-receipt").Count + " row=" + (Select-String -Path $f -SimpleMatch "notice=1 core-receipt").Count
   ```
   You should see: "firstrow 2" on the A52s. The line says **switch=1**, **row=0** and **keys=1** or more. **early=** is often 0 here (no name change in this card). Write the four numbers in the note.

Result: Pass / Fail / N/A · note:

### W-FAULT — A real failure still gives its ONE row  (`firstrow` · switch: flagOpenFail ON)

A-NEW made new keys. The backup of W-NEW holds the OLD keys, so a restored "FR Walk" cannot open what the A52s sends. (This is the card W-FAULT of train 7, shorter.) W-NEW or A-NEW was not done: do only step 5 and mark N/A.

1. Close Spixi on Windows. Wait 5 seconds. Run this line. It sets a third, empty data folder.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkFirstRowB"); Get-Content $cfg
   ```
   You should see: The line **spixiUserFolder = SpixiWalkFirstRowB**.
2. Press **Ctrl+F5**. Choose **Restore existing account**, pick the file **firstrow-B1**, type the password of "FR Walk". Stay on Chats.
   You should see: "FR Walk" opens, with the A52s account in Contacts.
3. On the A52s open the chat with "FR Walk". Send "of fault 1". Wait 10 seconds. Send "of fault 2". Wait up to 1 minute.
   You should see: On Windows the chat with the A52s account has an unread mark, and its last line reads **A message could not be opened.**
4. Open that chat on Windows. Then run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $f = "$T\firstrow-w-fault.txt"; Copy-Item "$env:USERPROFILE\Documents\SpixiWalkFirstRowB\ixian.log" $f -Force; "openfail=" + (Select-String -Path $f -SimpleMatch "[OPENFAIL] a message was not decrypted").Count + " row=" + (Select-String -Path $f -SimpleMatch "notice=1 core-receipt").Count
   ```
   You should see: ONE row **A message could not be opened.** in the chat, and **openfail=2** or more, **row=1**.
5. Put back: on the A52s remove the contact "FR Walk" (only the contact). Close Spixi on Windows. Wait 5 seconds. Run this line, then press **Ctrl+F5**. The two data folders of "FR Walk" and the file firstrow-B1 stay.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }); if ($old.Count) { Set-Content $cfg $old } else { Remove-Item $cfg } }; $d = "$env:USERPROFILE\Documents"; $p = Get-Content "$d\Spixi-prefs-path-firstrow.txt" -ErrorAction Stop | Select-Object -First 1; Copy-Item "$d\Spixi-prefs-copy-firstrow.dat" $p -Force -ErrorAction Stop; Rename-Item "$d\Spixi-prefs-copy-firstrow.dat" ("Spixi-prefs-copy-firstrow-used-" + (Get-Date -Format yyyyMMdd-HHmmss) + ".dat"); "put back"
   ```
   You should see: **put back**. Your Windows test account opens. It asks for its password once.

Result: Pass / Fail / N/A · note:

## Apple walk (later)

### I-NEW — iPhone or Mac: a new contact has no failure row  (`firstrow` · Apple later · switch: flagOpenFail ON)

1. On the iPhone (or the Mac) remove a test contact. On the other device add this account again; put that device offline when the request shows. Accept on the iPhone, wait 10 seconds, put the other device online.
   You should see: The name and the picture come, and there is no row **A message could not be opened.** under "You are now connected with …". The rule is the same C# on every platform.

Result: Pass / Fail / N/A · note:

## Harness proof (not a card)
- The nickname that comes before the keys (no row), a chat message in the same place (its row), every old cell: `OpenFailRulesTests`; the glue's input: `scripts/pins-firstrow/a-rule.mjs`.
