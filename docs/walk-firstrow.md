# Walk — firstrow (a new contact does not start with "A message could not be opened.")

The same cards are the page "Spixi walk — firstrow" (PAGE_URL; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

The branch is **`work/firstrow`**, made on `work/artbatch4`. TRAIN_LINE It changes one rule in C#: when the nickname of a new contact arrives before the keys, the chat gets no row "A message could not be opened.". No page, no bridge change, no new switch, no new text. The rule is behind the switch **flagOpenFail** (ON).

Your test accounts stay (L149): **never** Delete account, never `adb uninstall`, never `pm clear`; on the A52s every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. ⚠ **W-NEW and A-NEW empty the chat between your two test accounts, on both sides** (a contact is removed and added again). Do them after the cards that need that chat. The two accounts must share **no group**: look at "Groups you are both in" on the contact page first. If a group is there, tick nothing, stop and tell the main chat.

★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. After a close, **wait 5 seconds** before the next start. The label texts are the English ones.

★ "Add again" alone does not show the fault: there the accepting side never asks for the nickname (that is why the run of 2026-12-20 did not show it). So the accepting side removes the contact first, and the asking side is offline while you accept.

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

1. On Windows press **Ctrl+F5** (Spixi was closed). Contacts › the A52s account › its contact page › **Remove contact**. Confirm.
   You should see: The A52s account is gone from Contacts on Windows.
2. On the A52s: Contacts › the account of your PC › its contact page › copy its address. Then Contacts › **Add contact** › paste. Tap **Add again**. Wait 1 second. Tap **Add again** in the dialog.
   You should see: On the A52s the contact has the "request sent" look. On Windows a contact request of the A52s account comes.
3. On the A52s turn **Airplane mode ON**, as soon as the request shows on Windows. Then: Account › the pencil beside your name, add the number 2 at the end, press Enter (Done) on the keyboard. (So the name packet waits in the phone: this is the case of the fault. Every contact of this test account gets the new name; step 6 puts it back. Do that also when a step fails.)
   You should see: The A52s is offline, and its new name shows on Account.
4. On Windows open the request and click **Accept**. Wait 10 seconds. On the A52s turn **Airplane mode OFF** and open Spixi in front.
   You should see: Within 2 minutes the chat on Windows has the line "You are now connected with …". The contact shows a name. It can also be its address or the name without the 2: a known fault of the packet order; then the name comes with step 6.
5. On Windows look at the rows right under "You are now connected with …".
   You should see: There is NO row **A message could not be opened.**
6. On the A52s send "firstrow 1". Then put your old name back in the same way.
   You should see: "firstrow 1" shows on Windows.
7. Run this line (Spixi may stay open). It reads the log file of this start.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $f = "$T\firstrow-w-new.txt"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; "switch=" + (Select-String -Path $f -SimpleMatch "[FLAGS] openfail on=1").Count + " keys=" + (Select-String -Path $f -SimpleMatch "In received keys2").Count + " early=" + (Select-String -Path $f -SimpleMatch "notice=0 core-receipt").Count + " row=" + (Select-String -Path $f -SimpleMatch "notice=1 core-receipt").Count
   ```
   You should see: **switch=1**, **keys=1** or more and **row=0**. **early=1** or more: a packet came before the keys (most likely the nickname) and the new rule worked. **early=0**: the packets came in the right order this time (it depends on some seconds); steps 5 and 6 count. Write the four numbers in the note.

Result: Pass / Fail / N/A · note:

### A-NEW — The A52s accepts a new contact: no failure row  (`firstrow` · switch: flagOpenFail ON)

1. On the A52s: Contacts › the account of your PC › its contact page › **Remove contact**. Confirm. Then close Spixi on the phone (swipe it away), run this line (it empties the log buffer of the phone), and open Spixi again.
   ```
   adb -d logcat -c; "cleared"
   ```
   You should see: The PC account is gone from Contacts on the A52s, and the line **cleared**.
2. On Windows: Contacts › the A52s account › its contact page › copy its address. Then Contacts › **Add contact** › paste. Click **Add again**. Wait 1 second. Click **Add again** in the dialog.
   You should see: On the A52s a contact request of the PC account comes.
3. Close Spixi on Windows, as soon as the request shows on the A52s. Wait 10 seconds.
   You should see: Spixi is closed on Windows.
4. On the A52s open the request and tap **Accept**. Wait 10 seconds. On Windows press **Ctrl+F5**.
   You should see: Within 2 minutes the chat on the A52s has the line "You are now connected with …", and the contact shows a name (or its address, as in W-NEW: write it in the note).
5. On the A52s look at the rows right under "You are now connected with …".
   You should see: There is NO row **A message could not be opened.**
6. On Windows send "firstrow 2". Then run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $f = "$T\firstrow-a-new.txt"; adb -d logcat -d -v threadtime | Out-File -FilePath $f -Encoding utf8; "switch=" + (Select-String -Path $f -SimpleMatch "[FLAGS] openfail on=1").Count + " keys=" + (Select-String -Path $f -SimpleMatch "In received keys2").Count + " early=" + (Select-String -Path $f -SimpleMatch "notice=0 core-receipt").Count + " row=" + (Select-String -Path $f -SimpleMatch "notice=1 core-receipt").Count
   ```
   You should see: "firstrow 2" on the A52s. The line says **switch=1**, **row=0** and **keys=1** or more. **early=** is often 0 here (no name change in this card). Write the four numbers in the note.

Result: Pass / Fail / N/A · note:

### W-FAULT — A real failure still gives its ONE row  (`firstrow` · switch: flagOpenFail ON)

From the walk of train 7, shorter. It needs the backup file **openfail-B1** of the test account "OF Walk" in Documents and its password. No file or no password: mark N/A (the harness proves the rule). App lock, Developer mode and the switches are ONE file for all data folders: step 1 copies it and step 6 puts it back. The stored password is not in it: have the password of your Windows test account ready for step 6.

1. Close Spixi. Wait 5 seconds. Run this line. It copies the native settings file (one file for every data folder) and sets the data folder of "OF Walk".
   ```
   if ((Test-Path "$env:USERPROFILE\Documents\Spixi-prefs-copy-firstrow.dat") -or (Test-Path "$env:USERPROFILE\Documents\SpixiWalkFirstRow")) { throw "this card was started before: stop here and tell the main chat" }; $all = @(Get-ChildItem "$env:LOCALAPPDATA" -Filter preferences.dat -File -Recurse -Depth 3 -ErrorAction SilentlyContinue | Where-Object { try { [IO.File]::ReadAllText($_.FullName) -cmatch '"(lockenabled|devMode)"' } catch { $false } }); if ($all.Count -ne 1) { throw ("found " + $all.Count + " settings files, not 1: stop and ask in the main chat") }; Copy-Item $all[0].FullName "$env:USERPROFILE\Documents\Spixi-prefs-copy-firstrow.dat" -Force; Set-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-firstrow.txt" $all[0].FullName; $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkOpenFailB"); "b1=" + [bool](Get-ChildItem "$env:USERPROFILE\Documents" -Filter "openfail-B1*") + " folder=" + (Test-Path "$env:USERPROFILE\Documents\SpixiWalkOpenFailB") + " new=" + (Test-Path "$env:USERPROFILE\Documents\SpixiWalkFirstRow")
   ```
   You should see: **b1=True folder=True new=False**. Else: do step 6 and mark N/A.
2. Press **Ctrl+F5**. If it asks a password: the one of "OF Walk". On the A52s: Contacts › **Add contact** › scan the address QR code of "OF Walk" on Windows › **Send request**. If Windows shows a request, accept it. Wait until both sides are connected.
   You should see: "OF Walk" on the A52s with its name. The two sides now have new keys.
3. Close Spixi. Wait 5 seconds. Run this line, then press **Ctrl+F5**. Choose Restore, pick the file **openfail-B1**, type the password of "OF Walk".
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkFirstRow"); Get-Content $cfg
   ```
   You should see: "OF Walk" opens with the A52s account in Contacts. This side now has the OLD keys. Stay on Chats.
4. On the A52s open the chat with "OF Walk". Send "of fault 1". Wait 10 seconds. Send "of fault 2". Wait up to 1 minute.
   You should see: On Windows the chat with the A52s account has an unread mark, and its last line reads **A message could not be opened.**
5. Open that chat on Windows. Then run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $f = "$T\firstrow-w-fault.txt"; Copy-Item "$env:USERPROFILE\Documents\SpixiWalkFirstRow\ixian.log" $f -Force; "openfail=" + (Select-String -Path $f -SimpleMatch "[OPENFAIL] a message was not decrypted").Count + " row=" + (Select-String -Path $f -SimpleMatch "notice=1 core-receipt").Count
   ```
   You should see: ONE row **A message could not be opened.** in the chat, and **openfail=2** or more, **row=1**.
6. Put back: on the A52s remove the contact "OF Walk" (only the contact). Close Spixi on Windows. Wait 5 seconds. Run this line, then press **Ctrl+F5**.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }); if ($old.Count) { Set-Content $cfg $old } else { Remove-Item $cfg } }; $c = "$env:USERPROFILE\Documents\Spixi-prefs-copy-firstrow.dat"; $p = Get-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-firstrow.txt" -ErrorAction Stop | Select-Object -First 1; Copy-Item $c $p -Force -ErrorAction Stop; Rename-Item $c ("Spixi-prefs-copy-firstrow-used-" + (Get-Date -Format yyyyMMdd-HHmmss) + ".dat"); "put back"
   ```
   You should see: **put back**. Your Windows test account opens (it asks for its password once). The two data folders of "OF Walk" stay.

Result: Pass / Fail / N/A · note:

## Apple walk (later)

### I-NEW — iPhone or Mac: a new contact has no failure row  (`firstrow` · Apple later · switch: flagOpenFail ON)

1. On the iPhone (or the Mac) remove a test contact. On the other device add this account again; put that device offline when the request shows. Accept on the iPhone, wait 10 seconds, put the other device online.
   You should see: The name and the picture come, and there is no row **A message could not be opened.** under "You are now connected with …". The rule is the same C# on every platform.

Result: Pass / Fail / N/A · note:

## Harness proof (not a card)
- The nickname that comes before the keys (no row), a chat message in the same place (its row), every old cell: `OpenFailRulesTests`; the glue's input: `scripts/pins-firstrow/a-rule.mjs`.
