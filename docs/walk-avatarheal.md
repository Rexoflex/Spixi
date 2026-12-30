# Walk — avatarheal (the pictures of the contacts come back after a restore; a member of a group has his name)

There is no page for this walk: these cards go into the walk after train 12.

★ **NOT YET: this needs a build that holds `work/avatarheal`.** The main chat tells you when the compile is green.

4 cards, about 25 minutes in all (an estimate).

- Only TEST accounts. **No card sends IXI.** Never Delete account, never `adb uninstall`, never `pm clear`.
- **The restore is on Windows, in a new empty data folder**, never on the phone: a restore on the A52s needs an app with no account, and there is no safe way to that on the phone (the older restore cards did it the same way). The code of this batch has no part of its own for a platform. So your case of 25 December, the restore on the A52s itself, stands on the tests and on this card.
- After a close, wait 5 seconds before the next start. One account never runs in two folders at the same time.
- Both apps are set to **English**.
- The lines with a `$` are PowerShell, on the PC. The native settings (App lock, Developer mode, the password) are ONE file for every data folder: AH-SET copies it, AH-QUIET puts it back.

## AH-SET — A test account with a picture, and its backup  (`avatarheal` set-up · switch: none · 8 minutes)

You need: Windows, A52s (TEST account, with a profile picture: **Account** › the picture).

1. **Windows:** Close Spixi. Wait 5 seconds, then copy the data and the settings:
   ```
   $ErrorActionPreference = 'Stop'; if ((Test-Path "$env:USERPROFILE\Documents\SpixiWalkAH1") -or (Test-Path "$env:USERPROFILE\Documents\SpixiWalkAH2")) { throw "a folder of an earlier try is there: stop and ask in the main chat" }; Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-avatarheal-" + (Get-Date -Format yyyyMMdd-HHmm)); $all = @(Get-ChildItem "$env:LOCALAPPDATA" -Filter preferences.dat -File -Recurse -Depth 3 -ErrorAction SilentlyContinue | Where-Object { try { [IO.File]::ReadAllText($_.FullName) -cmatch '"(lockenabled|devMode)"' } catch { $false } }); if ($all.Count -ne 1) { throw ("found " + $all.Count + " settings files, not 1: stop and ask in the main chat") }; $p = $all[0].FullName; Copy-Item $p "$env:USERPROFILE\Documents\Spixi-prefs-copy-avatarheal.dat" -Force; Set-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-avatarheal.txt" $p; "copied"
   ```
   You should see: **copied**. Any red text ("a folder of an earlier try is there", "found … settings files", a copy that failed): STOP the card, ask in the main chat, and delete nothing.
2. **Windows:** Point the app at a new folder. Then start Spixi (**Ctrl+F5**, or the line of the train's page).
   ```
   $cfg = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkAH1"); Get-Content $cfg
   ```
   You should see: The line **spixiUserFolder = SpixiWalkAH1**. Then the welcome screen. No welcome screen, or your test account opens: STOP, close Spixi, do step 2 of AH-QUIET.
3. **Windows:** **Create new account**, name **AH Walk**, with a photo that you know again (photo 1). Write the password down.
4. **Windows:** Open your own address (the QR code). **A52s:** Contacts › Add contact › scan it › send the request. **Windows:** accept it.
   You should see: In 2 minutes both sides show the other one with name AND picture.
5. **Windows:** **Account** › **Backup** › **Back up now**. Save it in Documents with the name **ah-one**.
6. **Windows:** After the backup, change the photo of AH Walk (photo 2) and save.
   You should see: On the A52s the contact AH Walk shows photo 2 in 2 minutes.
7. **Windows:** Close Spixi. Wait 5 seconds.
   You should see: Spixi is closed. **From now on never start the folder SpixiWalkAH1 again.**

Result: Pass / Fail / N/A · note:

## AH-BACK — After the restore both pictures are there  (`avatarheal` · switch: flagAvatarHeal ON · 7 minutes)

You need: Windows, A52s, both online, Spixi open on both.

1. **Windows:** Point the app at a third, empty folder. Start Spixi (**Ctrl+F5**).
   ```
   $cfg = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }); Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkAH2"); Get-Content $cfg
   ```
   You should see: The line **spixiUserFolder = SpixiWalkAH2**. Then the welcome screen. No welcome screen: STOP, close Spixi, do step 2 of AH-QUIET.
2. **Windows:** **Restore existing account**, the file **ah-one**, the password of AH Walk. Then open **Chats** and wait. Do not open the chat.
   You should see: First letters in place of the picture of the A52s, or the picture is there already. In 5 minutes at the latest it is there, with no restart.
3. **A52s:** Look at the contact AH Walk.
   You should see: Photo 1, the one that is in the backup (before: photo 2), at most 5 minutes after step 2.
   If it is different: Write what each side shows, and the time.

Result: Pass / Fail / N/A · note:

## AH-QUIET — An ordinary start changes nothing  (`avatarheal` · switch: flagAvatarHeal ON · 3 minutes)

You need: Windows (the folder of AH-BACK), A52s.

1. **Windows:** Close Spixi, wait 5 seconds, start it again. Wait 2 minutes.
   You should see: Contacts and chats with the same pictures, on both sides.
2. **Windows:** Close Spixi. Put the settings back, then start it (**Ctrl+F5**).
   ```
   $cfg = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $ErrorActionPreference = 'Stop'; if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }); if ($old.Count) { Set-Content $cfg $old } else { Remove-Item $cfg } }; $c = "$env:USERPROFILE\Documents\Spixi-prefs-copy-avatarheal.dat"; if (-not (Test-Path $c)) { throw 'no copy of the settings file' }; $p = (Get-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-avatarheal.txt" -ErrorAction Stop | Select-Object -First 1); if (-not (Test-Path $p)) { throw 'the settings file is not there' }; Copy-Item $c $p -Force; 'put back'
   ```
   You should see: **put back**, and no red text. Then your Windows test account, with its chats. It can ask for its password one time. App lock and Developer mode are as before the walk.
3. **A52s:** Contacts › **AH Walk** › **Remove contact** (only the contact).
   You should see: AH Walk is gone. The two folders SpixiWalkAH1 and SpixiWalkAH2 and the file ah-one stay.

Result: Pass / Fail / N/A · note:

## AH-NAME — A member of a private group has his name  (`avatarheal` · switch: none · 5 minutes)

You need: PC A with this build, and the group of the testers that PC B made (the group of your picture of 25 December; "the member" is the one who showed as an address there). PC B needs no new build.

1. **PC A:** Look at the group in **Chats**, when the last message is from the member.
   You should see: His name in front of the text, not an address.
2. **PC A:** Open the group.
   You should see: His name over his bubbles, the same as in the chat with him alone.
3. **PC A:** Open the info of the group, look at the members.
   You should see: His name. A member who is not in your contacts can still show an address: that is not a fail.

Result: Pass / Fail / N/A · note:
