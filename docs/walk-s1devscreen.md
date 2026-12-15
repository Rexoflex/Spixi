# Walk — s1devscreen (the Developer screen in a store build)

The same cards are the page "Spixi walk — s1devscreen". This file and the page are made from ONE row list.

Batch `s1devscreen` (`work/s1devscreen` on the merge of pull request 45). The switches and probe buttons of the **Developer** screen are now compiled only into a developer build. A store build shows the log, Copy log and Send log there, and no switch. A developer build is as before. No new switch, no change of a default.

The walk also takes the two cards of `fixb8` (the privacy words, ruling 2485): **W-POLICY** and **A-POLICY**.

★ **L149 — your test account and its data stay.** S-COPY comes first: W-RELEASE uses your real data folder. **Never** Delete account, never `adb uninstall`, never `pm clear`, never `run-as`; every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The walk sends no IXI and no message.

★ Windows runs = Visual Studio and **Ctrl+F5** (#1844 (1)), never `dotnet build` for a run (#663): the store build of W-STORE is compiled and read, not started. After a close, **wait 5 seconds** before the next start. The label texts are the English ones.

**Time:** set-up about 5 minutes, Windows about 50, Android about 60: about 2 hours. The Apple card is later. 11 cards.

## 0 · Set-up

About 5 minutes. The data copy FIRST (L149), then the branch.

### S-COPY — Copy the data folder, the page stores and the native settings FIRST (Spixi closed)  (`s1devscreen set-up` · switch: none)

L149: your test account and its data stay. The copies hold your wallet: they stay on this PC. W-RELEASE runs on the same data, page store and settings as your Debug build.

1. Close Spixi. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-s1devscreen-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-s1devscreen-…** is in Documents.
2. Run this line. It copies the page stores (kept under local app data).
   ```
   $s = "$env:LOCALAPPDATA\Spixi\WebView2"; if (Test-Path $s) { Copy-Item -Recurse $s ("$env:USERPROFILE\Documents\Spixi-webview2-copy-s1devscreen-" + (Get-Date -Format yyyyMMdd-HHmm)); 'copied' } else { 'none' }
   ```
   You should see: It prints **copied** (or **none**). No error.
3. Run this line. It copies the native settings file of Spixi (App lock, Developer mode, the switches).
   ```
   $all = @(Get-ChildItem "$env:LOCALAPPDATA" -Filter preferences.dat -File -Recurse -Depth 3 -ErrorAction SilentlyContinue | Where-Object { try { [IO.File]::ReadAllText($_.FullName) -cmatch '"(lockenabled|devMode)"' } catch { $false } }); if ($all.Count -ne 1) { throw ("found " + $all.Count + " settings files, not 1: stop and ask in the main chat") }; $p = $all[0].FullName; Copy-Item $p "$env:USERPROFILE\Documents\Spixi-prefs-copy-s1devscreen.dat" -Force; $p
   ```
   You should see: It prints the path of ONE **preferences.dat**. An error "found … settings files, not 1": STOP the walk and ask in the main chat.

Result: Pass / Fail / N/A · note:

### S-BRANCH — Get the branch work/s1devscreen  (`s1devscreen set-up` · switch: none)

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
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/s1devscreen
   ```
   You should see: **Switched to branch 'work/s1devscreen'** (or a new branch set up to track origin/work/s1devscreen).
4. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run the next line. It prints two hashes, then checks the new file and the privacy words of fixb8.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/s1devscreen; "devfile=" + (Test-Path "Spixi\Pages\Dev\DevPage.Dev.cs") + " fixb8=" + (Test-Path "scripts\pins-fixb8\a-words.mjs")
   ```
   You should see: The two hashes are **equal**; **devfile=True fixb8=True**.

Result: Pass / Fail / N/A · note:

## 1 · Windows

About 50 minutes, two builds in them. Do the cards in this order: W-STORE needs the Debug build of W-DEV, W-RELEASE runs last and ends with the Debug configuration.

### W-DEV — Windows, the developer build: the Developer screen is as before  (`s1devscreen item 1` · switch: New-word tips off, then on again)

The switch code moved into a new file that only a developer build compiles. Nothing may look different. The row of this card is one of the eight whose code became one table.

1. Close Visual Studio and Spixi. Run this line (C# and, since train 7, the html changed).
   ```
   $r = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { 'NOT wiped' } else { 'wiped' }
   ```
   You should see: It prints **wiped**. **NOT wiped**: close every Spixi and Visual Studio window and run it again.
2. Open SPIXI.sln. Select the **Debug** configuration and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your test account. A build error: paste it in the main chat (a `CS` error in `DevPage.xaml.cs` or `DevPage.Dev.cs` is a bug of this batch).
3. Run this line (Spixi may stay open). It is the BUILD check: only this build has the table.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $t = 0; foreach ($d in (Get-ChildItem -Recurse -Filter Spixi.dll Spixi\bin\x64\Debug -ErrorAction SilentlyContinue)) { $t += ([regex]::Matches([Text.Encoding]::ASCII.GetString([IO.File]::ReadAllBytes($d.FullName)), "FlagSwitches")).Count }; "table=$t"
   ```
   You should see: **table=** 1 or more. **0** = an old build: do S-BRANCH and steps 1 and 2 again.
4. Account › Developer. (If it is not there, turn Developer mode on the way you always do: the 10 taps.)
   You should see: The card **Chat open on Android (flash probe)** with 3 switches, the card **Release flags (a change acts after a restart)** with its switches (the first is Wallet password in secure storage, the last is flagPushRow, off) and the button **Reset moment sheets**, the line "The Spixi log on this device. Read-only.", the log, **Copy log** and **Send log**. No card for the overlay container (Android only).
5. In the card **Release flags (a change acts after a restart)**: turn the row **New-word tips (V1A)** off. Do not close Spixi.
   You should see: The row shows off.
6. Go back to Account (the back arrow). Open Developer again.
   You should see: The row **New-word tips (V1A)** is still off; every other row is as before.
7. Turn the row on again. Go back, and open Developer once more.
   You should see: The row is on. (Nothing changed for the app: a row acts only at the next start.)

Result: Pass / Fail / N/A · note:

### W-SENDLOG — Windows: Send log opens "Save as"  (`s1devscreen item 1` · switch: none)

The verb and its code did not move. The file holds your log: keep it on this PC.

1. Close Spixi. Wait 5 seconds. Press **Ctrl+F5**. Account › Developer. Click **Send log**.
   You should see: The Windows dialog **Save as** opens with the file name **spixi-log.txt**.
2. Select the folder Documents. Click **Save**.
   You should see: The dialog closes. No error shows.
3. Run this line.
   ```
   $p = "$env:USERPROFILE\Documents\spixi-log.txt"; "saved=" + (Test-Path $p); "lines=" + (Get-Content $p -ErrorAction SilentlyContinue).Count
   ```
   You should see: **saved=True** and **lines=** more than 0.

Result: Pass / Fail / N/A · note:

### W-POLICY — Windows: the Privacy Policy has the new words  (`fixb8 item 1` · switch: flagPushRow OFF)

The app has no row for OneSignal now, and the policy must not name one.

1. Close Spixi on Windows. Wait 5 seconds. Start it with **Ctrl+F5**. Unlock it if it asks.
   You should see: Spixi opens with your test account.
2. Account › About. Go down to the card **Legal and support**. Click **Privacy Policy**.
   You should see: The sheet **Privacy Policy** opens. Its second line is **Last updated: 15 December 2026** · Supersedes the version of 07 December 2025.
3. Scroll to the heading **4.4 Push notifications, and OneSignal**. Read its last paragraph.
   You should see: It starts with **Turning it off.** The Android and iOS apps have no switch for push in this version: they use OneSignal for every account. You should NOT see: the words "Instant delivery via OneSignal".
4. Close the sheet with the **X**.
   You should see: The About page is there as before.

Result: Pass / Fail / N/A · note:

### W-STORE — The store-flag compile (O-35) and the Spixi.dll text  (`s1devscreen item 1` · switch: none)

The first STORE compile of the Developer screen (CI compiles only the developer side). A compile proof only: this output is not started (#663). It writes only into `Spixi\bin\x64\Release` and `Spixi\obj`. The line looks for three texts that stand only in the developer file. The texts `ixian:devflash:` and `ixian:devmoments:reset` alone prove nothing: two rule files that stay in every build hold them, with no caller in a store build.

1. Run the count line on your Debug build first (the method check: a developer build holds the texts).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $n = @(0, 0, 0, 0); $k = 0; $w = @('ixian:devflash:container', 'window.setFlagsDev', 'DevPage: flag switch failed', 'ixian:sendlog'); foreach ($d in (Get-ChildItem -Recurse -Filter Spixi.dll Spixi\bin\x64\Debug -ErrorAction SilentlyContinue)) { $k++; $b = [IO.File]::ReadAllBytes($d.FullName); foreach ($s in @([Text.Encoding]::Unicode.GetString($b), [Text.Encoding]::Unicode.GetString($b, 1, $b.Length - 1))) { for ($i = 0; $i -lt 4; $i++) { $n[$i] += ([regex]::Matches($s, [regex]::Escape($w[$i]))).Count } } }; "dlls=$k devverb=$($n[0]) devpush=$($n[1]) devline=$($n[2]) sendlog=$($n[3])"
   ```
   You should see: **dlls=** 1 or more, and **devverb=**, **devpush=**, **devline=** and **sendlog=** each 1 or more. (dlls=0: do W-DEV first.)
2. Close Spixi and Visual Studio. Run this line (it removes the old x64 Release output).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; if (Test-Path Spixi\bin\x64\Release) { Remove-Item -Recurse -Force Spixi\bin\x64\Release }; "wiped"
   ```
   You should see: **wiped**, and no red text.
3. Run the build line. It takes several minutes. The build text goes into a file in the transfer folder; the line prints three values.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\s1devscreen-win-store-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-windows10.0.19041.0 -c Release -p:Platform=x64 -p:SpixiStoreRelease=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "o35=" + (Select-String -Path $f -SimpleMatch "store-release gate (O-35): passed").Count; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0**, **o35=** 1 or more, **csErrors=0**. If not: a `CS` error in `DevPage.xaml.cs` or `DevPage.Dev.cs` is a bug of this batch; any other error is a Release-build fault to report in the main chat. The file `s1devscreen-win-store-build.txt` holds the text; say which in the note.
4. Run the count line on the store build.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $n = @(0, 0, 0, 0); $k = 0; $w = @('ixian:devflash:container', 'window.setFlagsDev', 'DevPage: flag switch failed', 'ixian:sendlog'); foreach ($d in (Get-ChildItem -Recurse -Filter Spixi.dll Spixi\bin\x64\Release -ErrorAction SilentlyContinue)) { $k++; $b = [IO.File]::ReadAllBytes($d.FullName); foreach ($s in @([Text.Encoding]::Unicode.GetString($b), [Text.Encoding]::Unicode.GetString($b, 1, $b.Length - 1))) { for ($i = 0; $i -lt 4; $i++) { $n[$i] += ([regex]::Matches($s, [regex]::Escape($w[$i]))).Count } } }; "dlls=$k devverb=$($n[0]) devpush=$($n[1]) devline=$($n[2]) sendlog=$($n[3])"
   ```
   You should see: **dlls=** 1 or more, **devverb=0 devpush=0 devline=0**, and **sendlog=** 1 or more (Send log stays). A number above 0 in one of the three: Fail, write the line.

Result: Pass / Fail / N/A · note:

### W-RELEASE — A Release run: the Developer screen has the log and Send log, and NO switch  (`s1devscreen item 1` · switch: none)

A Release build compiles the same code as the store build (the store flag adds only the O-35 check). It runs on your real data folder (S-COPY must be Pass) and on the SAME page store and native settings as your Debug build: pins, drafts and settings show as you have them, and a change you make here stays. Change nothing in this run. W-DEV must have left the row **New-word tips (V1A)** on: a Release build has no row to turn it on.

1. Open SPIXI.sln. Select the **Release** configuration and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your test account. (If App lock is on, unlock it.) A build error: paste it in the main chat.
2. Account › Developer.
   You should see: ONLY the back arrow with the title, the line "The Spixi log on this device. Read-only.", the log, **Copy log** and **Send log**. No card **Chat open on Android**, no card **Release flags (a change acts after a restart)**, no **Reset moment sheets**, no switch at all.
3. Press Tab through the whole page, from the back arrow to the end.
   You should see: The focus stops on the back arrow, the log, Copy log and Send log only. Nothing invisible takes the focus.
4. Click **Send log**.
   You should see: The dialog **Save as** opens with **spixi-log.txt**. Click **Cancel**: no error shows.
5. Go back with the back arrow. Close Spixi. In Visual Studio select the **Debug** configuration again.
   You should see: Account showed again; the configuration box shows Debug.

Result: Pass / Fail / N/A · note:

## 2 · Android

About 60 minutes, two builds in them. The A52s on the USB cable for the install of A-DEV. A-STORE is last: its APK never goes on the phone.

### A-DEV — Android, the dev Release build: the Developer screen is as before  (`s1devscreen item 1` · switch: New-word tips off, then on again)

The data stays (`adb -d install -r` only). Run `use-a52s.ps1` as you always do before the first adb line.

1. Close Visual Studio. Run this line (it wipes ONLY the Android build folder and `Spixi\obj`).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\s1devscreen-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**. If not: a `CS` error in `DevPage.xaml.cs` or `DevPage.Dev.cs` is a bug of this batch; write which file the error names, stop the Android cards and tell the main chat.
3. Run the count line on this developer build (the method check of A-STORE).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $n = @(0, 0, 0, 0); $k = 0; $w = @('ixian:devflash:container', 'window.setFlagsDev', 'DevPage: flag switch failed', 'ixian:sendlog'); foreach ($d in (Get-ChildItem -Recurse -Filter Spixi.dll Spixi\bin\Release\net10.0-android -ErrorAction SilentlyContinue)) { $k++; $b = [IO.File]::ReadAllBytes($d.FullName); foreach ($s in @([Text.Encoding]::Unicode.GetString($b), [Text.Encoding]::Unicode.GetString($b, 1, $b.Length - 1))) { for ($i = 0; $i -lt 4; $i++) { $n[$i] += ([regex]::Matches($s, [regex]::Escape($w[$i]))).Count } } }; "dlls=$k devverb=$($n[0]) devpush=$($n[1]) devline=$($n[2]) sendlog=$($n[3])"
   ```
   You should see: **dlls=** 1 or more, and **devverb=**, **devpush=**, **devline=** and **sendlog=** each 1 or more.
4. Run this line. It installs the build; it does not start it.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.
5. Open Spixi on the A52s by hand. Unlock it if it asks. Account › Developer.
   You should see: Your test account. The card **Chat open on Android (flash probe)** with 3 switches, the card **Overlay container (Android)** with Clip, Shadow (13c) and None, the card **Release flags (a change acts after a restart)** with its switches and **Reset moment sheets**, the line "The Spixi log on this device. Read-only.", the log, **Copy log** and **Send log**.
6. In the card **Release flags (a change acts after a restart)**: turn the row **New-word tips (V1A)** off. Do not close Spixi.
   You should see: The row shows off.
7. Go back to Account (the back arrow). Open Developer again.
   You should see: The row **New-word tips (V1A)** is still off; every other row is as before.
8. Turn the row on again. Go back, and open Developer once more.
   You should see: The row is on. (Nothing changed for the app: a row acts only at the next start.)
9. Tap **Send log**.
   You should see: The Android share sheet opens with the file **spixi-log.txt**. Close it: send nothing.

Result: Pass / Fail / N/A · note:

### A-POLICY — Android: the Privacy Policy has the new words  (`fixb8 item 1` · switch: flagPushRow OFF)

1. On the A52s: open Spixi by hand. Unlock it if it asks.
   You should see: Spixi opens with your test account.
2. Account › About. Go down to the card **Legal and support**. Tap **Privacy Policy**.
   You should see: The sheet **Privacy Policy** opens. Its second line is **Last updated: 15 December 2026** · Supersedes the version of 07 December 2025.
3. Scroll to the heading **4.4 Push notifications, and OneSignal**. Read its last paragraph.
   You should see: It starts with **Turning it off.** The Android and iOS apps have no switch for push in this version: they use OneSignal for every account. You should NOT see: the words "Instant delivery via OneSignal".
4. Close the sheet with the **X**.
   You should see: The About page is there as before.

Result: Pass / Fail / N/A · note:

### A-STORE — The STORE-flag APK: built and read, NEVER installed  (`s1devscreen item 1` · switch: none)

A static proof: the APK has the store id `com.ixilabs.spixi`, so it does NOT go on the phone. A-DEV step 3 must be as written first (its method check). ★ Do not run `adb install` in this card. ★ Run the last step in every case, also when an earlier step fails.

1. Close Visual Studio. Run this line (it wipes ONLY the Android build folder and `Spixi\obj`; the developer build stays on the phone).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes; the line prints three values.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\s1devscreen-android-store-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiStoreRelease=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "o35=" + (Select-String -Path $f -SimpleMatch "store-release gate (O-35): passed").Count; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0**, **o35=** 1 or more, **csErrors=0**. If not: a `CS` error in `DevPage.xaml.cs` or `DevPage.Dev.cs` is a bug of this batch; any other error is a Release-build fault to report in the main chat. The file `s1devscreen-android-store-build.txt` holds the text; say which in the note.
3. Run this line. It reads the package id of the built manifest and looks for the APK file.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; (Get-ChildItem -Recurse -Filter AndroidManifest.xml Spixi\obj\Release\net10.0-android -ErrorAction SilentlyContinue | Select-String -Pattern 'package="com\.ixilabs\.spixi(\.dev)?"' | ForEach-Object { $_.Matches[0].Value } | Sort-Object -Unique) -join " "; "storeApk=" + (Test-Path Spixi\bin\Release\net10.0-android\com.ixilabs.spixi-Signed.apk)
   ```
   You should see: **package="com.ixilabs.spixi"** (and NOT `com.ixilabs.spixi.dev`), and **storeApk=True**.
4. Run the count line on the store build. Write the values of steps 2 to 4 in the note.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $n = @(0, 0, 0, 0); $k = 0; $w = @('ixian:devflash:container', 'window.setFlagsDev', 'DevPage: flag switch failed', 'ixian:sendlog'); foreach ($d in (Get-ChildItem -Recurse -Filter Spixi.dll Spixi\bin\Release\net10.0-android -ErrorAction SilentlyContinue)) { $k++; $b = [IO.File]::ReadAllBytes($d.FullName); foreach ($s in @([Text.Encoding]::Unicode.GetString($b), [Text.Encoding]::Unicode.GetString($b, 1, $b.Length - 1))) { for ($i = 0; $i -lt 4; $i++) { $n[$i] += ([regex]::Matches($s, [regex]::Escape($w[$i]))).Count } } }; "dlls=$k devverb=$($n[0]) devpush=$($n[1]) devline=$($n[2]) sendlog=$($n[3])"
   ```
   You should see: **dlls=** 1 or more, **devverb=0 devpush=0 devline=0**, and **sendlog=** 1 or more (Send log stays). A number above 0 in one of the three: Fail, write the line.
5. Run this line. It removes the store APK and its build folders, so that no later install can take it.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text. The next Android walk build starts with its own wipe and build.

Result: Pass / Fail / N/A · note:

## 3 · Apple walk (later)

Not today: mark N/A.

### I-DEV — iPhone and Mac: the Developer screen is as before in a developer build  (`s1devscreen item 1` · switch: New-word tips off, then on again)

N/A now. Later, on the Apple walk (the card I-POLICY of `docs/walk-fixb8.md` goes with it):

1. Build and run the developer build (Debug) on the iPhone, then on the Mac, as the Apple walk sheet says. Account › Developer.
   You should see: The card **Chat open on Android (flash probe)**, the card **Release flags (a change acts after a restart)** with its switches and **Reset moment sheets**, the line "The Spixi log on this device. Read-only.", the log, **Copy log** and **Send log**. No overlay container card.
2. In the card **Release flags (a change acts after a restart)**: turn the row **New-word tips (V1A)** off. Do not close Spixi.
   You should see: The row shows off.
3. Go back to Account (the back arrow). Open Developer again.
   You should see: The row **New-word tips (V1A)** is still off; every other row is as before.
4. Turn the row on again. Go back, and open Developer once more.
   You should see: The row is on. (Nothing changed for the app: a row acts only at the next start.)
5. Tap **Send log** (iPhone), click it (Mac).
   You should see: The share sheet opens with **spixi-log.txt**. Close it: send nothing.

Result: Pass / Fail / N/A · note:
