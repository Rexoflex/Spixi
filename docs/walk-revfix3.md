# Walk — revfix3 (an old account on the device, the password change, the backup)

The same cards are the private page "Spixi walk — revfix3" (https://claude.ai/artifact/SE4GwGM6ip7tNW4eHCwrHk; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

★ **NOT YET: this needs the build of the review fix train.** The branch is **`work/revfix3`**, batch 2 of a train. There is no build card here: the last batch of the train gives the ONE build. The first step of each card reads the build and says NEW or OLD.

New here: when an account is on the device and is not opened, Create and Restore ask first and put the old files aside. A password change is checked on the disk. A backup that failed says so. No switch.

Your own accounts stay (L149): these cards use two NEW accounts on Windows, each in its own data folder in Documents (`SpixiWalkRF3A`, `SpixiWalkRF3B`). ★ The ONE stored password on this PC is replaced: have the password of your Windows test account ready before you start. **Never** do them on your own account, never `adb uninstall`, never `pm clear`. ★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. After a close, **wait 5 seconds** before the next start. The label texts are the English ones.

Do the cards in this order, in one go. Do each numbered step and compare it with the line "You should see". Then mark the card. At the end press **Copy results** and paste them in the main chat.

## Cards

### W-ASK — Create over an account that is not opened: Cancel changes nothing  (`revfix3` · switch: none · the train's build)

1. Run this line. It reads two files of the build on this PC.
   ```
   $b = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64"; $h = [IO.File]::ReadAllText("$b\lang\en-us.txt").Contains("intro-oldaccount-title"); $fs = [IO.File]::Open("$b\Spixi.dll", "Open", "Read", "ReadWrite"); $m = New-Object IO.MemoryStream; $fs.CopyTo($m); $fs.Close(); $d = [Text.Encoding]::ASCII.GetString($m.ToArray()).Contains("askThenReplace"); if ($h -and $d) { "build=NEW" } else { "build=OLD: stop, do not mark the card" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not in this build, so the card says nothing about it.
2. ★ Have the password of your Windows test account ready: these cards replace the ONE stored password on this PC, and at the end that account asks for it. You do not know it: stop here and tell the main chat. Then close Spixi. Wait 5 seconds. Run this line. It copies your data folder and the native settings file, and sets a new data folder for the first of two accounts of this walk. It can take some minutes.
   ```
   $d = "$env:USERPROFILE\Documents"; if ((Test-Path "$d\Spixi-prefs-copy-rf3.dat") -or (Test-Path "$d\SpixiWalkRF3A") -or (Test-Path "$d\SpixiWalkRF3B")) { throw "this walk was started before: stop here and tell the main chat" }; $all = @(Get-ChildItem "$env:LOCALAPPDATA" -Filter preferences.dat -File -Recurse -Depth 3 -ErrorAction SilentlyContinue | Where-Object { try { [IO.File]::ReadAllText($_.FullName) -cmatch '"(lockenabled|devMode)"' } catch { $false } }); if ($all.Count -ne 1) { throw ("found " + $all.Count + " settings files, not 1: stop and tell the main chat") }; Copy-Item $all[0].FullName "$d\Spixi-prefs-copy-rf3.dat" -ErrorAction Stop; Set-Content "$d\Spixi-prefs-path-rf3.txt" $all[0].FullName; $c = "$d\Spixi-copy-rf3-" + (Get-Date -Format yyyyMMdd-HHmmss); if (Test-Path "$d\Spixi") { Copy-Item -Recurse "$d\Spixi" $c -ErrorAction Stop }; $cfg = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkRF3B"); Get-Content $cfg; "copied=" + (Test-Path "$c\wallet.ixi")
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3B** and **copied=True**, and no red text.
3. Press **Ctrl+F5**. **Create new account**: name **RF Two**, a password that you write down for this walk only. Then copy its address (Account, the screen with the QR code) and paste it into Notepad.
   You should see: The new account opens with no chats. If your own test account opens: close Spixi and tell the main chat.
4. Close Spixi. Wait 5 seconds. Run this line. Press **Ctrl+F5**. **Create new account**: name **RF One**, choose a photo, another password (write it down).
   ```
   $cfg = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkRF3A"); Get-Content $cfg
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3A**. The welcome screen, then the new account RF One with its photo.
5. In RF One: Contacts › **Add contact** › paste the address from Notepad › **Send request**. Then Account › **Backup** › **Back up now**. Save the file in Documents with the name **rf3-one**.
   You should see: RF Two is in the contacts. The file is saved.
6. Make the account locked again: close Spixi, wait 5 seconds, run this line, press **Ctrl+F5**, type the password of RF Two (button **Unlock**). Then close Spixi and wait 5 seconds.
   ```
   $cfg = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkRF3B"); Get-Content $cfg
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3B**. RF Two asks for its password and opens.
7. Run this line. Press **Ctrl+F5**.
   ```
   $cfg = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkRF3A"); Get-Content $cfg
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3A**. Then the screen **Unlock your wallet**.
8. Click **Back**. On the welcome screen: **Create new account**, name **RF New**, a third password, **Create my account**.
   You should see: The question **An account is already on this device**, with the buttons **Create new** and **Cancel**. The text says that the old account is put aside.
9. Click **Cancel**. Then run this line (Spixi may stay open).
   ```
   $d = "$env:USERPROFILE\Documents\SpixiWalkRF3A"; $p = @(Get-ChildItem "$d\restore-previous" -Directory -ErrorAction SilentlyContinue | Sort-Object Name); $w = @($p | Where-Object { Test-Path "$($_.FullName)\wallet.ixi" }).Count; $c = @($p | ForEach-Object { Get-ChildItem "$($_.FullName)\Acc" -Directory -ErrorAction SilentlyContinue }).Count; "wallet=" + (Test-Path "$d\wallet.ixi") + " aside=" + $p.Count + " walletsAside=" + $w + " contactsAside=" + $c + " contactsNow=" + @(Get-ChildItem "$d\Acc" -Directory -ErrorAction SilentlyContinue).Count
   ```
   You should see: The form is there and its button works again. The line says **wallet=True aside=0 walletsAside=0 contactsAside=0 contactsNow=1**.
10. Close Spixi. Wait 5 seconds. Press **Ctrl+F5**. Type the password of RF One.
   You should see: RF One opens, with its photo and with RF Two in the contacts.

Result: Pass / Fail / N/A · note:

### W-NEW — Create new: the old account goes aside, the new one starts empty  (`revfix3` · switch: none · the train's build)

W-ASK comes first.

1. Run this line. It reads two files of the build on this PC.
   ```
   $b = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64"; $h = [IO.File]::ReadAllText("$b\lang\en-us.txt").Contains("intro-oldaccount-title"); $fs = [IO.File]::Open("$b\Spixi.dll", "Open", "Read", "ReadWrite"); $m = New-Object IO.MemoryStream; $fs.CopyTo($m); $fs.Close(); $d = [Text.Encoding]::ASCII.GetString($m.ToArray()).Contains("askThenReplace"); if ($h -and $d) { "build=NEW" } else { "build=OLD: stop, do not mark the card" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not in this build, so the card says nothing about it.
2. Make the account locked again: close Spixi, wait 5 seconds, run this line, press **Ctrl+F5**, type the password of RF Two (button **Unlock**). Then close Spixi and wait 5 seconds.
   ```
   $cfg = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkRF3B"); Get-Content $cfg
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3B**. RF Two asks for its password and opens.
3. Run this line. Press **Ctrl+F5**.
   ```
   $cfg = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkRF3A"); Get-Content $cfg
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3A**. Then the screen **Unlock your wallet**.
4. Click **Back**. **Create new account**: name **RF New**, choose ANOTHER photo, a third password (write it down), **Create my account**. In the question click **Create new**.
   You should see: RF New opens, with the new name and the new photo. Contacts is empty: RF Two is NOT there.
5. Run this line (Spixi may stay open).
   ```
   $d = "$env:USERPROFILE\Documents\SpixiWalkRF3A"; $p = @(Get-ChildItem "$d\restore-previous" -Directory -ErrorAction SilentlyContinue | Sort-Object Name); $w = @($p | Where-Object { Test-Path "$($_.FullName)\wallet.ixi" }).Count; $c = @($p | ForEach-Object { Get-ChildItem "$($_.FullName)\Acc" -Directory -ErrorAction SilentlyContinue }).Count; "wallet=" + (Test-Path "$d\wallet.ixi") + " aside=" + $p.Count + " walletsAside=" + $w + " contactsAside=" + $c + " contactsNow=" + @(Get-ChildItem "$d\Acc" -Directory -ErrorAction SilentlyContinue).Count
   ```
   You should see: **wallet=True aside=1 walletsAside=1 contactsAside=1 contactsNow=0**: the old wallet file and the old contact are in the folder restore-previous.
6. Close Spixi. Wait 5 seconds. Press **Ctrl+F5**.
   You should see: RF New opens by itself. No question, no password.

Result: Pass / Fail / N/A · note:

### W-RESTORE — Restore over an account that is not opened  (`revfix3` · switch: none · the train's build)

W-NEW comes first (RF New is the account that is put aside here).

1. Run this line. It reads two files of the build on this PC.
   ```
   $b = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64"; $h = [IO.File]::ReadAllText("$b\lang\en-us.txt").Contains("intro-oldaccount-title"); $fs = [IO.File]::Open("$b\Spixi.dll", "Open", "Read", "ReadWrite"); $m = New-Object IO.MemoryStream; $fs.CopyTo($m); $fs.Close(); $d = [Text.Encoding]::ASCII.GetString($m.ToArray()).Contains("askThenReplace"); if ($h -and $d) { "build=NEW" } else { "build=OLD: stop, do not mark the card" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not in this build, so the card says nothing about it.
2. Make the account locked again: close Spixi, wait 5 seconds, run this line, press **Ctrl+F5**, type the password of RF Two (button **Unlock**). Then close Spixi and wait 5 seconds.
   ```
   $cfg = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkRF3B"); Get-Content $cfg
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3B**. RF Two asks for its password and opens.
3. Run this line. Press **Ctrl+F5**.
   ```
   $cfg = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkRF3A"); Get-Content $cfg
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3A**. Then the screen **Unlock your wallet**.
4. Click **Back**. **Restore existing account**, pick the file **rf3-one**, type a WRONG password, **Restore account**.
   You should see: The message about the wrong password. NO question about an account on this device.
5. Type the password of RF One, **Restore account**.
   You should see: The question **An account is already on this device**, with the buttons **Restore** and **Cancel**. No second question about contacts.
6. Click **Cancel**, then **Restore account** again, then **Restore** in the question.
   You should see: After Cancel the form works again and the question comes again. After Restore: RF One opens with its photo, and RF Two is in the contacts.
7. Run this line (Spixi may stay open).
   ```
   $d = "$env:USERPROFILE\Documents\SpixiWalkRF3A"; $p = @(Get-ChildItem "$d\restore-previous" -Directory -ErrorAction SilentlyContinue | Sort-Object Name); $w = @($p | Where-Object { Test-Path "$($_.FullName)\wallet.ixi" }).Count; $c = @($p | ForEach-Object { Get-ChildItem "$($_.FullName)\Acc" -Directory -ErrorAction SilentlyContinue }).Count; "wallet=" + (Test-Path "$d\wallet.ixi") + " aside=" + $p.Count + " walletsAside=" + $w + " contactsAside=" + $c + " contactsNow=" + @(Get-ChildItem "$d\Acc" -Directory -ErrorAction SilentlyContinue).Count
   ```
   You should see: **wallet=True aside=2 walletsAside=2 contactsAside=1 contactsNow=1**.

Result: Pass / Fail / N/A · note:

### W-PASS — Change the password, restart, open  (`revfix3` · switch: none · the train's build)

RF One is open (W-RESTORE). Another account of this walk does it too.

1. Run this line. It reads two files of the build on this PC.
   ```
   $b = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64"; $h = [IO.File]::ReadAllText("$b\lang\en-us.txt").Contains("intro-oldaccount-title"); $fs = [IO.File]::Open("$b\Spixi.dll", "Open", "Read", "ReadWrite"); $m = New-Object IO.MemoryStream; $fs.CopyTo($m); $fs.Close(); $d = [Text.Encoding]::ASCII.GetString($m.ToArray()).Contains("askThenReplace"); if ($h -and $d) { "build=NEW" } else { "build=OLD: stop, do not mark the card" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not in this build, so the card says nothing about it.
2. Account › **Change Spixi password** (Security). Type a WRONG current password and a new one of 10 characters or more, two times. **Change password**.
   You should see: The message that the current password is not right.
3. Type the right current password and the new one two times (write it down). **Change password**. Then run this line.
   ```
   $d = "$env:USERPROFILE\Documents\SpixiWalkRF3A"; "sidefile=" + (Test-Path "$d\wallet.ixi.before-change")
   ```
   You should see: **Password changed**. The line says **sidefile=False**.
4. Close Spixi. Wait 5 seconds. Press **Ctrl+F5**.
   You should see: The account opens by itself, with its contacts. No password is asked.

Result: Pass / Fail / N/A · note:

### W-BACKUP — Delete account, create, back up with no restart  (`revfix3` · switch: none · the train's build)

★ Only the walk account in SpixiWalkRF3A is deleted here. Step 2 checks the folder. Never do this on your own account. **Step 6 puts Windows back: do it also when you stop before the end.**

1. Run this line. It reads two files of the build on this PC.
   ```
   $b = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64"; $h = [IO.File]::ReadAllText("$b\lang\en-us.txt").Contains("intro-oldaccount-title"); $fs = [IO.File]::Open("$b\Spixi.dll", "Open", "Read", "ReadWrite"); $m = New-Object IO.MemoryStream; $fs.CopyTo($m); $fs.Close(); $d = [Text.Encoding]::ASCII.GetString($m.ToArray()).Contains("askThenReplace"); if ($h -and $d) { "build=NEW" } else { "build=OLD: stop, do not mark the card" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not in this build, so the card says nothing about it.
2. Look at Account: the name must be **RF One** (or RF New). Then run this line.
   ```
   $cfg = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; Get-Content $cfg | Where-Object { $_ -match "spixiUserFolder" }
   ```
   You should see: **spixiUserFolder = SpixiWalkRF3A** and the name of a walk account. Anything else: stop, do step 6.
3. Account › **Delete data…** › **Delete account**, and confirm. Do NOT close Spixi. **Create new account**: name **RF Three**, a password that you write down.
   You should see: The welcome screen, then RF Three opens. No question about an old account.
4. Still with no restart: Account › **Backup** › **Back up now**. Save the file in Documents with the name **rf3-three**.
   You should see: The window to save the file COMES. After it the button says **Backed up**, and there is no message **Backup not made**.
5. Run this line.
   ```
   $d = "$env:USERPROFILE\Documents\SpixiWalkRF3A"; $p = @(Get-ChildItem "$d\restore-previous" -Directory -ErrorAction SilentlyContinue | Sort-Object Name); $w = @($p | Where-Object { Test-Path "$($_.FullName)\wallet.ixi" }).Count; $c = @($p | ForEach-Object { Get-ChildItem "$($_.FullName)\Acc" -Directory -ErrorAction SilentlyContinue }).Count; "wallet=" + (Test-Path "$d\wallet.ixi") + " aside=" + $p.Count + " walletsAside=" + $w + " contactsAside=" + $c + " contactsNow=" + @(Get-ChildItem "$d\Acc" -Directory -ErrorAction SilentlyContinue).Count; "backup=" + [bool](Get-ChildItem "$env:USERPROFILE\Documents" -Filter "rf3-three*" -File | Where-Object { $_.Length -gt 1000 })
   ```
   You should see: **wallet=True aside=0 walletsAside=0 contactsAside=0 contactsNow=0** and **backup=True**: Delete account also removed what was put aside.
6. Put back: close Spixi. Wait 5 seconds. Run this line, then press **Ctrl+F5**.
   ```
   $cfg = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }); if ($old.Count) { Set-Content $cfg $old } else { Remove-Item $cfg } }; $d = "$env:USERPROFILE\Documents"; $p = Get-Content "$d\Spixi-prefs-path-rf3.txt" -ErrorAction Stop | Select-Object -First 1; Copy-Item "$d\Spixi-prefs-copy-rf3.dat" $p -Force -ErrorAction Stop; Rename-Item "$d\Spixi-prefs-copy-rf3.dat" ("Spixi-prefs-copy-rf3-used-" + (Get-Date -Format yyyyMMdd-HHmmss) + ".dat"); "put back"
   ```
   You should see: **put back**. Your Windows test account opens. It asks for its password once. The folders of this walk and the copy **Spixi-copy-rf3-…** stay in Documents until the main chat says that they may go.

Result: Pass / Fail / N/A · note:

## Harness proof (not a card)
- **A stop in the middle** (a killed process, a full disk, a file that is held) at each file call of Create, Restore and the password change: `scripts/pins-revfix3/flow-run.mjs` runs the real pages and the real Ixian-Core on a folder, stops at each of the calls, starts again and opens the account. No card can do that safely.
- **A password change whose write failed**: the same run, and `RevFix3Tests`.
- **Android**: no card. "An account that is not opened" needs a lost stored password on the phone, and that would touch the test account. The C# is the same on every platform; Android stands on the tests above, which run on Linux. The same for iPhone and Mac.
