# Walk — honesttick (a message that cannot be opened: no empty row, no false tick, one row "A message could not be opened.")

The same cards are the page "Spixi walk — honesttick" (one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

**What the batch does (branch `work/honesttick`, ONE build).** When Spixi gets a message that it cannot decrypt (the keys of the two sides are out of step: after a restore of an older backup, a re-add on one side, a legacy contact), the old build stored an EMPTY row (not drawn), sent a "received" receipt back (the sender saw two grey ticks) and, with the chat open, a "read" receipt (two green). Now Spixi stores nothing for it and sends no receipt. In the chat with that contact ONE row shows, in the middle, with a small lock: **A message could not be opened.** It comes with a notification and an unread mark, like a message. More such messages in a row add NO second row (until another row comes between). A stranger, a request, a bot or a group gets no row. The switch is the Developer row **Chat: a message that cannot be decrypted stores no empty row and sends no receipt; one row "A message could not be opened." — flagOpenFail (next start)** (Account › Developer › the card "Release flags (a change acts after a restart)", the tenth row, after the Add again row). It ships ON. OFF: the old behaviour (an empty row, not drawn). The log has the state line `[FLAGS] openfail on=1` (or `on=0`) at every start and, for each message that could not be decrypted, ONE line `[OPENFAIL] a message was not decrypted: no row and no receipt from the app; notice=1 core-receipt=0` (notice=1 when the row was written, 0 when not; core-receipt=1 when Core itself already sent a receipt — that one stays for v1, only the backend can stop it).

**Time:** set-up about 50 minutes (the copies 5, the branch 5, the Windows build 10, the Android build 25, the new account 5), the fault about 30 (the backup, the key change, the restore), the rows about 40, the put-back 10 — about 2 hours 15 minutes. The Apple part is later.

★ **L149 — your test accounts and their data stay.** The copies come FIRST (S-COPY). **Never** Delete account on a TEST account, never `adb uninstall`, never `pm clear`, never `run-as`; every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The walk sends no IXI.

★ **One account, two folders — never both at once.** The receiver is a NEW account "OF Walk" in a SECOND Windows data folder `Documents\SpixiWalkOpenFail`. Its backup is restored into a THIRD, empty data folder `Documents\SpixiWalkOpenFailB` (OF-RESTORE). From OF-RESTORE on, **never start the second folder again** (two running copies of one account must not exist). The Windows test account (`Documents\Spixi`) is not used by the rows and stays as it is.

★ **The native preferences are shared.** On Windows, App lock, Developer mode, the switches and the stored password are ONE set for every data folder (`preferences.dat` under local app data). A new account or a restore in another data folder changes them for the Windows test account too. S-COPY copies that file; OF-W-END puts it back; the Windows test account then asks for its password once.

**The accounts.** The **TEST account** on the Galaxy A52s (package `com.ixilabs.spixi.dev`) is the SENDER: it only adds the new contact and sends. The receiver "OF Walk" lives on Windows (above). Nothing is installed or changed on any other device.

★ Windows = Visual Studio and **Ctrl+F5** (#1844 (1)), never `dotnet build` for a Windows run (#663); after a close, **wait 5 seconds** before the next start. Run `use-a52s.ps1` as you always do before the first adb line. `adb install` does not start the app: open Spixi on the phone by hand. An extract goes only to a file in `Claude outputs\_transfer\`; the card asks only for what it prints. A switch row acts at the NEXT start. One card is open at a time. Do each numbered step, compare with the line under it, tap the number to tick it. Then mark the card: it opens the next one. At the end press **Copy results** and paste them in the main chat.

No AUTO card: the row openfail is not in the row table of the adb walk script (`NOT_AUTO`).

## 0 · Set-up

### S-COPY — Copy the data folder, the page stores and the native settings FIRST (Spixi closed)  (`honesttick set-up` · switch: none)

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

### S-NOTE — Note the settings  (`honesttick set-up` · switch: none)

1. Start the Spixi you have now on Windows (**Ctrl+F5**, no wipe). Write in the note whether Developer mode is ON (Account › Developer is there) and whether App lock is On (Windows). Close Spixi.
   You should see: The two Windows values are in the note; Spixi is closed.
2. On the A52s: write in the note whether Developer mode is ON (A52s). If Account › Developer is not there, turn it on the way you always do (the 10 taps).
   You should see: The A52s value is in the note; Account › Developer is there.

Result: Pass / Fail / N/A · note:

### S-BRANCH — Get the branch work/honesttick  (`honesttick set-up` · switch: none)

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
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/honesttick
   ```
   You should see: **Switched to branch 'work/honesttick'** (or a new branch set up to track origin/work/honesttick).
4. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run this line. It checks the base (the merge of train 6) and the new file of the batch.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git merge-base --is-ancestor 0152059d HEAD; "train6=" + ($LASTEXITCODE -eq 0) + " openfail=" + (Test-Path "Spixi\Utils\OpenFail.cs") + " same=" + ((git rev-parse HEAD) -eq (git rev-parse origin/work/honesttick))
   ```
   You should see: **train6=True openfail=True same=True**.

Result: Pass / Fail / N/A · note:

### S-WIN — The Windows build (wipe, then Ctrl+F5)  (`honesttick set-up` · switch: none)

C# and the html changed: wipe, then Ctrl+F5. The wipe also deletes `ixian.cfg` (OF-NEW writes it again).

1. Close Visual Studio and Spixi. Run this line.
   ```
   $r = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { 'NOT wiped' } else { 'wiped' }
   ```
   You should see: It prints **wiped**. **NOT wiped**: close every Spixi and Visual Studio window and run it again.
2. Open SPIXI.sln, select the **Debug** configuration and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your Windows test account. A build error: paste it in the main chat (the first compile of `Spixi\Utils\OpenFail.cs`, `OpenFailRules.cs`, one line of `StreamProcessor.cs` and of `SingleChatPage.xaml.cs`, `SystemLineRules.cs`, the OpenFailFlags block of `SpixiFlags.cs`, one row of `SwitchRowRules.cs`).
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### S-ABUILD — The dev Release build of work/honesttick on the A52s  (`honesttick set-up` · switch: none)

The data stays (`adb -d install -r`). Do not wipe `Spixi\bin\x64` (the Windows build and its `ixian.cfg`). The A52s keeps about 4 minutes of log: each count line runs AT ONCE after its steps.

1. Close Visual Studio. Run this line (it wipes ONLY the Android build folder and `Spixi\obj`).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\honesttick-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**. If not: write in the note which file the `CS` error names.
3. Run this line. It empties the log buffer, then installs.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d logcat -G 16M; adb -d logcat -c; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.
4. Open Spixi on the phone by hand (adb install does not start it). Unlock it if it asks. Then run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $f = "$T\honesttick-android-flags.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[FLAGS] openfail on=1").Count
   ```
   You should see: Spixi opens with your TEST account, and a number of **1 or more**. 0 = the old build: do this card again.

Result: Pass / Fail / N/A · note:

### OF-NEW — The new receiver account "OF Walk" in the second data folder  (`honesttick set-up` · switch: none)

From now on, every Windows start opens the folder named in `ixian.cfg`, until OF-W-END takes the line out.

1. Spixi is closed. Run cfgNew.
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

## 1 · Is this the new build?

### OF-BUILD — Windows: the tenth row and the state line  (`honesttick` · switch: flagOpenFail)

Only this build shows the new Developer row and writes `[FLAGS] openfail` at every start. The line goes into a file; you give only the count.

1. On Windows ("OF Walk"): open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The last row of the card is **Chat: a message that cannot be decrypted stores no empty row and sends no receipt; one row "A message could not be opened." — flagOpenFail (next start)**, right after the Add again row, and it is ON.
2. Run this line (Spixi may stay open).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\honesttick-win-build.txt"; Copy-Item "$env:USERPROFILE\Documents\SpixiWalkOpenFail\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[FLAGS] openfail on=1").Count
   ```
   You should see: A number of **1 or more** (the line `[FLAGS] openfail on=1`). 0 = the old build: do S-WIN again.

Result: Pass / Fail / N/A · note:

## 2 · Make the fault (the research's RK-0 to RK-3)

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

## 3 · The rows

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

## 4 · Put back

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
3. Developer mode as S-NOTE noted (A52s): if it was Off, turn it off the way you always do.
   You should see: The settings are as before the walk.

Result: Pass / Fail / N/A · note:

## 5 · Apple (later)

### I-OF-1 — iPhone / Mac: the state line and the row  (`honesttick` · Apple later · switch: flagOpenFail)

N/A now. Later, on the Apple walk: the build writes `[FLAGS] openfail on=1`; with a restored older backup on one side (as above), the receiver shows ONE row "A message could not be opened." with an unread mark for two unreadable messages. The rule is the same C# for every platform (the harness proves it: `OpenFailRulesTests`; the shell: `pins-honesttick/a-shell`).

Result: Pass / Fail / N/A · note:

### N/A on a real device (harness proof)

- **The receipt that is not sent:** no device line can show that a receipt was NOT sent; A-TICK shows its effect. Proof: `pins-honesttick/b-cs` (nothing in `OpenFail.cs` sends; the branch returns before `sendReceivedConfirmation`) and csh `OpenFailRulesTests`.
- **A readable copy of the SAME id after an unreadable one:** W-AFTER may show it; the order of a re-send cannot be forced. Proof: csh `a_readable_copy_after_a_failed_one_is_stored_and_shown`.
- **A stranger, a request, a bot, a group get no row:** needs forged packets. Proof: csh (the sender rows).
