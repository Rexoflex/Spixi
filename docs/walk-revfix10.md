# Walk — revfix10 (a backup is "saved" only when the file is written)

The same cards are the private page "Spixi walk — revfix10" (https://claude.ai/artifact/Ajh8p2cZDphzWz3CeA7YxL; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

★ **NOT YET: this needs the build of the review fix train.** The branch is **`work/revfix10`**, a batch of a train. There is no build card here: the last batch of the train gives the ONE build. The first steps of each card read the build and say NEW or OLD.

New here: the app stores the date of a backup only when it wrote the whole file itself, or when you said yes. Android's Save asks nothing any more, because the app knows the end. A save that failed says so. No switch.

Only TEST accounts (L149): never your own account, never Delete account, never `adb uninstall`, never `pm clear`. ★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. The label texts are the English ones. A backup file that you make here is deleted at the end of its card.

Do the cards in this order. Do each numbered step and compare it with the line "You should see". Then mark the card. At the end press **Copy results** and paste them in the main chat.

## Cards

### A-BACK — Android: Save, then back: no question, no date  (`revfix10` · switch: none · the train's build)

1. The phone is on the USB cable. Run this line. It reads the app that is on the phone (a copy of about one minute; nothing on the phone changes).
   ```
   $p = "$(adb -d shell pm path com.ixilabs.spixi.dev | Select-String 'base.apk' | Select-Object -First 1)".Replace("package:", "").Trim(); $f = "$env:TEMP\spixi-rf10.apk"; if ($p) { adb -d pull $p $f | Out-Null }; Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [IO.Compression.ZipFile]::OpenRead($f); $r = New-Object IO.StreamReader($z.GetEntry("assets/lang/en-us.txt").Open()); $n = $r.ReadToEnd().Contains("settings-backup-notsaved-text"); $r.Close(); $z.Dispose(); Remove-Item $f; if ($p -and $n) { "build=NEW" } else { "build=OLD: stop, do not mark the card" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not in this build, so the card says nothing about it.
2. On the A52s, in the test account: Account › **Backup**. Read the line directly above the button **Back up now** and write it in the note.
   You should see: **Not backed up yet**, or **Backed up** with a date.
3. Run this line. It lists the backup files in Download on the phone.
   ```
   adb -d shell "ls -l /sdcard/Download/" | findstr spixi.account.backup
   ```
   You should see: Nothing, or files of an earlier walk. Write how many lines.
4. Tap **Back up now** › **Save File**. The window of the phone to save a file opens. Do NOT save: go back until you see Spixi again.
   You should see: The Backup screen, with the button **Back up now**. NO question **Did you save the backup?** and no message. (For about one second after your tap the button says **Backed up**: that is known, a question about it is with you.)
5. Read the line again. Run the line of step 3 again.
   ```
   adb -d shell "ls -l /sdcard/Download/" | findstr spixi.account.backup
   ```
   You should see: The same line as in step 2 and the same number of files as in step 3.

Result: Pass / Fail / N/A · note:

### A-SAVE — Android: Save writes the file, and only then the date comes  (`revfix10` · switch: none · the train's build)

A-BACK comes first: it has the first line and the number of files.

1. The phone is on the USB cable. Run this line. It reads the app that is on the phone (a copy of about one minute; nothing on the phone changes).
   ```
   $p = "$(adb -d shell pm path com.ixilabs.spixi.dev | Select-String 'base.apk' | Select-Object -First 1)".Replace("package:", "").Trim(); $f = "$env:TEMP\spixi-rf10.apk"; if ($p) { adb -d pull $p $f | Out-Null }; Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [IO.Compression.ZipFile]::OpenRead($f); $r = New-Object IO.StreamReader($z.GetEntry("assets/lang/en-us.txt").Open()); $n = $r.ReadToEnd().Contains("settings-backup-notsaved-text"); $r.Close(); $z.Dispose(); Remove-Item $f; if ($p -and $n) { "build=NEW" } else { "build=OLD: stop, do not mark the card" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not in this build, so the card says nothing about it.
2. Account › **Backup** › **Back up now** › **Save File**. In the window of the phone: open the menu, choose **Downloads**, then **Save**.
   You should see: The Backup screen comes back. NO question **Did you save the backup?**. The line says **Backed up** with the date of today. (Did A-BACK already show the date of today? Then the line cannot tell; look only at the file.)
3. Run this line.
   ```
   adb -d shell "ls -l /sdcard/Download/" | findstr spixi.account.backup
   ```
   You should see: One line more than in A-BACK. The number before the date is the size of the file: it is **more than 1000**, not 0.
4. On the phone: **My Files** › Download. Delete the file that you just made. Then run the line of step 3 again.
   ```
   adb -d shell "ls -l /sdcard/Download/" | findstr spixi.account.backup
   ```
   You should see: The number of lines of A-BACK again.

Result: Pass / Fail / N/A · note:

### A-SHARE — Android: Share: the question still comes  (`revfix10` · switch: none · the train's build)

1. The phone is on the USB cable. Run this line. It reads the app that is on the phone (a copy of about one minute; nothing on the phone changes).
   ```
   $p = "$(adb -d shell pm path com.ixilabs.spixi.dev | Select-String 'base.apk' | Select-Object -First 1)".Replace("package:", "").Trim(); $f = "$env:TEMP\spixi-rf10.apk"; if ($p) { adb -d pull $p $f | Out-Null }; Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [IO.Compression.ZipFile]::OpenRead($f); $r = New-Object IO.StreamReader($z.GetEntry("assets/lang/en-us.txt").Open()); $n = $r.ReadToEnd().Contains("settings-backup-notsaved-text"); $r.Close(); $z.Dispose(); Remove-Item $f; if ($p -and $n) { "build=NEW" } else { "build=OLD: stop, do not mark the card" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not in this build, so the card says nothing about it.
2. Account › **Backup**. Read the line directly above the button **Back up now**. Then **Back up now** › **Share File**. The list of apps opens. Choose no app: go back.
   You should see: The question **Did you save the backup?** with **Yes** and **No**. (The app cannot know what another app did with the file.)
3. Tap **No**.
   You should see: The Backup screen with the same line as before.

Result: Pass / Fail / N/A · note:

### W-SAVE — Windows: Cancel stores nothing, Save stores the date  (`revfix10` · switch: none · the train's build)

Your Windows TEST account. Not your own account.

1. Press **Ctrl+F5**. Leave Spixi open.
   You should see: Spixi with your Windows test account.
2. Run this line. It reads two files of the build on this PC.
   ```
   $b = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64"; $h = [IO.File]::ReadAllText("$b\lang\en-us.txt").Contains("settings-backup-notsaved-text"); $fs = [IO.File]::Open("$b\Spixi.dll", "Open", "Read", "ReadWrite"); $m = New-Object IO.MemoryStream; $fs.CopyTo($m); $fs.Close(); $d = [Text.Encoding]::ASCII.GetString($m.ToArray()).Contains("forgetDate"); if ($h -and $d) { "build=NEW" } else { "build=OLD: stop, do not mark the card" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not in this build, so the card says nothing about it.
3. Account › **Backup**. Write the line directly above the button **Back up now** in the note. Then **Back up now**. In the window to save the file click **Cancel**.
   You should see: No message, no question. The same line as before.
4. **Back up now** again. Save the file in Documents with the name **rf10-win**.
   You should see: No question. The line says **Backed up** with the date of today.
5. Run this line. It shows the size of the file and then deletes this one file (it is the backup of a test account).
   ```
   $f = @(Get-ChildItem "$env:USERPROFILE\Documents" -Filter "rf10-win*" -File); "files=" + $f.Count + " size=" + ($f | Measure-Object Length -Sum).Sum; $f | Remove-Item; "left=" + @(Get-ChildItem "$env:USERPROFILE\Documents" -Filter "rf10-win*" -File).Count
   ```
   You should see: **files=1**, a size of **more than 1000**, **left=0**.

Result: Pass / Fail / N/A · note:

## Apple walk (later)

### M-SAVE — Mac: Cancel in the save panel asks nothing; what the system backup leaves out  (`revfix10` · switch: none · Apple later)

A test account. Not your own account.

1. Build and start Spixi from this branch. Account › **Backup** › **Back up now**.
   You should see: The window **Choose Action** with **Save File**, **Share File**, **Cancel**.
2. **Save File**, then **Cancel** in the panel.
   You should see: NO question **Did you save the backup?**. (The build of before asked it here: then the build is old, stop.) The line directly above the button **Back up now** is as before.
3. **Back up now** › **Save File** › save it on the Desktop.
   You should see: The question **Did you save the backup?** comes. **Yes**: the line says **Backed up** with the date of today. Delete the file from the Desktop at the end.
4. Open Terminal. Run this line. It reads which files of Spixi the system backup leaves out; it changes nothing. (The iPhone runs the same code.)
   ```
   cd ~/Documents/Spixi && tmutil isexcluded Chats Downloads ixian.log wallet.ixi Acc
   ```
   You should see: **[Excluded]** for Chats, Downloads and ixian.log. **[Included]** for wallet.ixi and Acc. (A name that is not there gives an error line: skip it.)

Result: Pass / Fail / N/A · note:

## Harness proof (not a card)
- **A save that failed** (a full disk, a file that is held, a provider that gives nothing, the app that was ended while the window of the phone was open): `RevFix10Tests` runs the real copy on streams that fail in each of these ways, and `scripts/pins-revfix3/flow-run.mjs` runs the real Backup page with each answer. A card would need a full disk or a changed app.
- **A new account shows no old date**: `flow-run.mjs` makes, restores and stops at each file call with the real pages and the real Ixian-Core, starts again and reads the date.
- **The list of the iPhone and the Mac** equals the list of Android: `RevFix10Tests` compares the two. M-SAVE reads the marks on the Mac; the iPhone runs the same code, and what iCloud really leaves out can be seen only in a backup of a device.
- **Android 7 is the lowest version**: one number in the project; a phone with Android 6 keeps the app that it has.
