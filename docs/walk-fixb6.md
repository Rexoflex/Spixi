# Walk — fixb6 (the QR amount, the known-contact photo, the dev seed guard)

The same rows as a page: the Artifact "Spixi walk — fixb6" (https://claude.ai/artifact/3VNuAsPAjFnPJTyNqb7UJY; one card per row, the QR codes drawn on the page). Build = `work/fixb6`.
★ L149: your test account and its data stay — copy the data folder first (F-1); never Delete account, never `adb uninstall`, never `pm clear`. The walk sends NO IXI: every send ends at Cancel on the confirm. The switch-OFF rows are not walked. Log extracts go to files in `Claude outputs\_transfer\`; a card asks for the count the command prints.
The QR codes (QR 1 … QR 7) carry the address of the Windows test account ("My address", card F-4): QR 1 `…:send:12.5` · QR 2 `…:send:1e5` · QR 3 `…:send:-5` · QR 4 `…:send:5 IXI` · QR 5 `…:send:` (empty) · QR 6 `…:send:` + 30 digits · QR 7 the address alone.
Premise corrected (#2133): the seed contacts have no photo, so the photo rows use a real contact that shows a photo.

## Set-up

### F-0 — Get the branch (fixb6; switch: none)
Your fork clone switches to work/fixb6.
1. Run the first line (no uncommitted change may show; else save it first).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: **## **and the current branch, with no changed file listed.
2. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
   ```
   You should see: It ends without an error.
3. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/fixb6
   ```
   You should see: **Switched to branch 'work/fixb6'** (or a new branch set up to track origin/work/fixb6).
4. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/fixb6
   ```
   You should see: The two hashes are **equal**.
   Result: P / F / N/A — note:

### F-1 — Copy the data folder (Windows, before the wipe) (fixb6; switch: none)
★ L149: your test account and its data stay. Never Delete account. The copy holds your wallet: it stays on this PC. The walk sends NO IXI: every send ends at Cancel on the confirm.
1. Close Spixi. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-fixb6-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-fixb6-…** is in Documents.
   Result: P / F / N/A — note:

### F-2 — The Windows build (wipe, then Ctrl+F5) (fixb6; switch: none)
Never dotnet build for Windows (#663).
1. Close Visual Studio. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; Remove-Item -Recurse -Force Spixi\bin, Spixi\obj
   ```
   You should see: It ends without an error.
2. Open SPIXI.sln, select the **Debug** configuration and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your test account. A build error: paste it in the main chat (the first Windows compile on the PC of HomePage.xaml.cs, ContactNewPage.xaml.cs, SettingsPage.xaml.cs, Fixb6Flags.cs, QrAmountRule.cs, SDevSeedGuard.cs).
3. Do not open a chat. Close Spixi.
   You should see: Spixi is closed.
   Result: P / F / N/A — note:

### F-3 — Copy the page store (Spixi closed) (fixb6; switch: none)
The page store of the new build, after its first start: a copy for later.
1. Run this line.
   ```
   $wv = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2\EBWebView"; $bk = "$env:USERPROFILE\Documents\Spixi-webview-copy-fixb6-" + (Get-Date -Format yyyyMMdd-HHmm); Copy-Item -Recurse $wv $bk -ErrorAction Stop; $bk
   ```
   You should see: It prints the path of the copy.
   Result: P / F / N/A — note:

### F-4 — The address for the test QR codes (once) (fixb6; switch: none)
The QR codes of the Android rows carry the address of your WINDOWS test account (the phone sends to it, and every send ends at Cancel). The page keeps it in this browser.
1. Start Spixi on Windows (Ctrl+F5). Open **My address** and copy the address. Paste it into the field **Address for the QR codes** at the top of this page.
   You should see: The field shows the address, and the QR codes on the Android cards are drawn.
2. Close Spixi on Windows.
   You should see: Spixi is closed.
   Result: P / F / N/A — note:

## Windows

### W-BUILD — Is this the new build? (fixb6; switch: none)
The build is the pushed head of work/fixb6 (F-0). Start with Ctrl+F5 (#1844 (1)).
1. F-0's last line printed two hashes. Check them.
   You should see: The two hashes are **equal**.
2. Start Spixi with **Ctrl+F5**. Wait until the chats list shows. Close Spixi.
   You should see: The title bar did **NOT** say "(Debugging)".
3. Run this line. It writes the switch line of this build to a file and prints the count of lines.
   ```
   New-Item -ItemType Directory -Force "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer" | Out-Null; $f = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\fixb6-flags.txt"; Get-ChildItem -Path (Join-Path ([Environment]::GetFolderPath('MyDocuments')) "Spixi") -Filter "ixian*.log" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime | Select-Object -Last 1 | Select-String -Pattern "\[FLAGS\] fixb6" | ForEach-Object { $_.Line -replace "'.*'", "'(path)'" } | Set-Content -Encoding utf8 $f; (Get-Content $f).Count
   ```
   You should see: It prints **1** (or more). The file **fixb6-flags.txt** holds **[FLAGS] fixb6 qramount=1 knownphoto=1** (only this build writes it). Write the count in the note.
   Result: P / F / N/A — note:

### W-1 — Known contact WITH a photo → the card shows the photo (fixb6 item 2; switch: KnownContactPhoto)
The seed contacts have NO photo. Use a real contact that shows a photo in your contacts list (for example your phone account).
1. Start Spixi (Ctrl+F5). Open **Contacts**. Open a contact whose row shows a **photo**. Copy its address (the address card of the contact).
   You should see: The address is on the clipboard. No photo on any contact: mark **N/A** and write that in the note.
2. Go back. **Add contact** › **Enter address**. Paste the address.
   You should see: The card **Already in your contacts** shows that contact's **photo** (not two letters).
   Result: P / F / N/A — note:

### W-2 — Known contact with NO photo → initials (fixb6 item 2; switch: KnownContactPhoto)
1. Open **Contacts** › **Seed 01 …** and copy its address. Go back, **Add contact** › **Enter address**, paste.
   You should see: The card **Already in your contacts** shows the **initials** of Seed 01 (no photo, no broken image).
2. Close the Add contact screen. Close Spixi.
   You should see: Nothing was added; Spixi is closed.
   Result: P / F / N/A — note:

### W-3 — Seed 50 · heavy pressed twice → ONE run (fixb6 item 3; switch: none (developer build))
Stay on the About page until the result sentence shows. A run takes several minutes on the PC.
1. Spixi is closed. Run this line: it notes where the log ends now (the seed lines of earlier runs today are before it).
   ```
   New-Item -ItemType Directory -Force "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer" | Out-Null; $log = (Get-ChildItem -Path (Join-Path ([Environment]::GetFolderPath('MyDocuments')) "Spixi") -Filter "ixian*.log" | Sort-Object LastWriteTime | Select-Object -Last 1).FullName; (Get-Content $log).Count | Set-Content "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\fixb6-logmark.txt"; "mark=" + (Get-Content "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\fixb6-logmark.txt")
   ```
   You should see: It prints **mark=** and a number.
2. Start Spixi (Ctrl+F5). Account › **About** › the dev card. Press **Remove seeded contacts**.
   You should see: The card says **Removing…**, then **Removed …**.
3. Press **Seed 50 · heavy** TWICE, fast (and once more while it shows Seeding…). Note the clock time.
   You should see: The card says **Seeding…** at once and stays on it.
4. Wait on the About page.
   You should see: After some minutes the card shows ONE sentence **Seeded heavy: …** (it ends with the quote chat line).
   Result: P / F / N/A — note:

### W-4 — The log: ONE seed run (fixb6 item 3; switch: none (developer build))
1. Close Spixi. Run this line. It writes the seed lines after the mark to a file and prints two counts.
   ```
   $log = (Get-ChildItem -Path (Join-Path ([Environment]::GetFolderPath('MyDocuments')) "Spixi") -Filter "ixian*.log" | Sort-Object LastWriteTime | Select-Object -Last 1).FullName; $m = [int](Get-Content "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\fixb6-logmark.txt"); $f = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\fixb6-seed.txt"; Get-Content $log | Select-Object -Skip $m | Select-String -Pattern "Seeded heavy|a run is in progress" | ForEach-Object { $_.Line -replace "'.*'", "'(path)'" } | Set-Content -Encoding utf8 $f; "heavy=" + (Get-Content $f | Select-String "Seeded heavy").Count + " ignored=" + (Get-Content $f | Select-String "a run is in progress").Count
   ```
   You should see: It prints **heavy=1** and **ignored=** the number of extra presses (2 if you pressed three times). Write the line in the note.
   Result: P / F / N/A — note:

### W-5 — Seed 57 is whole: deep=1000 (fixb6 item 3; switch: none (developer build))
1. Start Spixi (Ctrl+F5). Open **Seed 57 Mojca Vrabec**. Scroll up three pages, to "REPLY C — nine is fine for the green door." Click its quote box once.
   You should see: It jumps to "QUOTE TARGET C — the green door opens at nine." and pulses.
2. Close Spixi. Run this line. It writes the [QB2] lines after the mark to a file and prints two counts.
   ```
   $log = (Get-ChildItem -Path (Join-Path ([Environment]::GetFolderPath('MyDocuments')) "Spixi") -Filter "ixian*.log" | Sort-Object LastWriteTime | Select-Object -Last 1).FullName; $m = [int](Get-Content "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\fixb6-logmark.txt"); $f = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\fixb6-qb2.txt"; Get-Content $log | Select-Object -Skip $m | Select-String -Pattern "\[QB2\]" | ForEach-Object { $_.Line -replace "'.*'", "'(path)'" } | Set-Content -Encoding utf8 $f; "all=" + (Get-Content $f).Count + " deep1000=" + (Get-Content $f | Select-String "deep=1000").Count
   ```
   You should see: It prints **all=n deep1000=m** with m ≥ 1, and no line says deep=951 (the file **fixb6-qb2.txt**). Write the line in the note.
   Result: P / F / N/A — note:

## Android

### A-0 — The Android build (the phone on USB) (fixb6; switch: none)
★ L149: never adb uninstall, never pm clear, never Delete account. Do not wipe Spixi\bin again (the Windows build is there).
1. On the phone: Account › Backup › save the backup file.
   You should see: The backup file is saved.
2. Run the build line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true
   ```
   You should see: The end of the output says **0 Error(s)**. An error: paste it in the main chat.
3. Run the install line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.
4. Open Spixi on the phone by hand.
   You should see: Spixi opens with your test account.
   Result: P / F / N/A — note:

### A-BUILD — Is this the new build? (QR 2: 1e5) (fixb6 item 1; switch: QrAmountStrict)
This QR holds the amount text 1e5. Only this build says the sentence.
1. On the phone: Home › the **scan** button. Scan **QR 2** below from this screen.
   QR: `(address):send:1e5`
   You should see: The send page opens with your Windows account as the recipient, the keypad shows **no amount**, and under it: **This QR code’s amount could not be read. Enter the amount yourself.**
2. Close the send page (back).
   You should see: Nothing was sent.
   Result: P / F / N/A — note:

### A-1 — A plain amount: 12.5 fills 12.5, and the confirm shows 12.5 (fixb6 item 1; switch: QrAmountStrict)
The walk sends NO IXI: end at Cancel on the confirm.
1. Home › scan. Scan **QR 1**.
   QR: `(address):send:12.5`
   You should see: The send page shows **12.5** on the keypad and no sentence.
2. Tap **Review**.
   You should see: The review sheet shows **12.5 IXI**.
3. Tap **Send**.
   You should see: The phone's own confirm (with the password or the fingerprint) shows **12.5 IXI**. Tap **Cancel**.
4. Back out of the send page.
   You should see: Nothing was sent (the wallet balance is the same).
   Result: P / F / N/A — note:

### A-2 — The same from the send page’s own scanner (fixb6 item 1; switch: QrAmountStrict)
The other scan path (Wallet › Send › scan).
1. Wallet › **Send** › the scan button of the address field. Scan **QR 1** again.
   QR: `(address):send:12.5`
   You should see: The keypad shows **12.5**.
2. Scan **QR 3** with the same scanner (Send › scan).
   QR: `(address):send:-5`
   You should see: The keypad shows **no amount** and the sentence. Back out; nothing was sent.
   Result: P / F / N/A — note:

### A-3 — Texts that are not a plain amount → no amount and the sentence (fixb6 item 1; switch: QrAmountStrict)
Scan each from Home › scan; back out after each.
1. Scan **QR 4** (the text "5 IXI").
   QR: `(address):send:5 IXI`
   You should see: No amount; the sentence.
2. Scan **QR 5** (an empty amount).
   QR: `(address):send:`
   You should see: No amount; the sentence.
3. Scan **QR 6** (a 30-digit amount).
   QR: `(address):send:123456789012345678901234567890`
   You should see: No amount; the sentence.
4. Scan **QR 3** (the text "-5") from Home › scan.
   QR: `(address):send:-5`
   You should see: No amount; the sentence.
   Result: P / F / N/A — note:

### A-4 — Known contact from a scanned contact QR → the photo (fixb6 item 2; switch: KnownContactPhoto)
Only if your Windows account is a contact on the phone and shows a photo there; else N/A.
1. Home › scan. Scan **QR 7** (your Windows address, no amount).
   QR: `(address)`
   You should see: The Add contact page opens with the card **Already in your contacts** and the **photo** of that contact (the same as its row in Contacts). Not a contact or no photo: **N/A**, with a note.
2. Back.
   You should see: Nothing was added.
   Result: P / F / N/A — note:

## Apple walk (later)

- Mac (Catalyst): fixb6 item 1 — Home › scan of QR 1 and QR 2 (if the Mac has a camera); item 2 — Add contact › Enter address of a contact with a photo (the desktop pane form) → the photo; a Seed contact → initials.
- iPhone: item 1 — QR 1 (12.5 → confirm 12.5 → Cancel), QR 2 … QR 6 (no amount, the sentence; also check that VoiceOver reads the sentence); item 2 — QR 7 → the card shows the photo.
