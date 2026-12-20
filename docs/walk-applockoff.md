# Walk — applockoff (App lock Off by default)

The same cards are the page "Spixi walk — applockoff" (https://claude.ai/artifact/DTfuoKDrPgA4n1owgLWk2i; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

Batch `applockoff` (`work/applockoff` on the merge of pull request 48, `e8b9ac15`; ruling 2558). A new or restored account starts with **App lock Off**; the user turns the lock on in Account › Security & privacy. The switch `DefaultAppLockOn` ships OFF (ON only in Developer mode with a stored 1; no Developer row). Confirm payments On for a new account and the lock delay of 1 minute do not change. Only C# changed (`SpixiFlags.cs`, `DefaultsRules.cs`); no html.

★ **L149 — your test accounts and their data stay.** S-COPY comes first. **Never** Delete account on a TEST account, never `adb uninstall`, never `pm clear`, never `run-as`; on the A52s every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The Delete account of A-RESTORE is only on the emulator or spare phone. The walk sends no IXI.

★ **The native settings are shared.** On Windows, App lock, Developer mode and the stored password are ONE set for every data folder. W-NEW and W-RESTORE change them for the Windows test account too; W-BACK puts back the S-COPY copy, and the test account then asks for its password once.

★ Windows = Visual Studio and **Ctrl+F5** (#1844 (1)), never `dotnet build` for a Windows run (#663). After a close, **wait 5 seconds** before the next start. The label texts are the English ones.

One card is open at a time. Do each numbered step, compare with the blue line, tap the number to tick it. Then mark the card: it opens the next one. At the end press **Copy results** and paste them in the main chat. About 2 hours: set-up 15 minutes, Windows 40, the Android build 25, the A52s 15, the emulator 25.

## Set-up

### S-COPY — Copy the data folder, the page stores and the native settings FIRST (Spixi closed)  (`set-up` · switch: none)

L149: your test accounts and their data stay. The copies hold your wallet: they stay on this PC. W-BACK puts the native settings back.

1. Close Spixi on Windows. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-applockoff-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-applockoff-…** is in Documents.
2. Run this line. It copies the page stores (kept under local app data).
   ```
   $s = "$env:LOCALAPPDATA\Spixi\WebView2"; if (Test-Path $s) { Copy-Item -Recurse $s ("$env:USERPROFILE\Documents\Spixi-webview2-copy-applockoff-" + (Get-Date -Format yyyyMMdd-HHmm)); 'copied' } else { 'none' }
   ```
   You should see: It prints **copied** (or **none**). No error.
3. Run this line. It copies the native settings file of Spixi (App lock, Developer mode, the stored password: ONE file for every data folder) and keeps its path in a text file.
   ```
   $all = @(Get-ChildItem "$env:LOCALAPPDATA" -Filter preferences.dat -File -Recurse -Depth 3 -ErrorAction SilentlyContinue | Where-Object { try { [IO.File]::ReadAllText($_.FullName) -cmatch '"(lockenabled|devMode)"' } catch { $false } }); if ($all.Count -ne 1) { throw ("found " + $all.Count + " settings files, not 1: stop and ask in the main chat") }; $p = $all[0].FullName; Copy-Item $p "$env:USERPROFILE\Documents\Spixi-prefs-copy-applockoff.dat" -Force; Set-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-applockoff.txt" $p; $p
   ```
   You should see: It prints the path of ONE **preferences.dat**. An error "found … settings files, not 1": STOP the walk and ask in the main chat.
4. Run this line. The two new data folders of this walk must not exist yet.
   ```
   "new=" + (Test-Path "$env:USERPROFILE\Documents\SpixiWalkAppLock") + " restore=" + (Test-Path "$env:USERPROFILE\Documents\SpixiWalkAppLockB")
   ```
   You should see: **new=False restore=False**. True: a folder of an earlier try is there; STOP and ask in the main chat (never delete it yourself).
5. On the A52s: Account › Backup › save the backup file.
   You should see: The backup file is saved.

Result: Pass / Fail / N/A · note:

### S-NOTE — Note the settings (the builds you have now)  (`set-up` · switch: none)

W-FLAGS, W-BACK, A-KEEP and A-END compare with these notes.

1. Start the Spixi you have now on Windows (**Ctrl+F5**, no new build). Write in the note: Developer mode ON or OFF (Account › Developer is there or not), and App lock On or Off (Account › Security & privacy). Close Spixi.
   You should see: The two Windows values are in the note; Spixi is closed.
2. On the A52s (the build that is on it now): write in the note Developer mode ON or OFF, App lock On or Off and Confirm payments On or Off (Account › Security & privacy).
   You should see: The three A52s values are in the note.
3. On each device where Account › Developer is NOT there: turn Developer mode on the way you always do (the 10 taps on the Chats title). W-FLAGS and A-FLAGS read the log there. On Windows: start Spixi (**Ctrl+F5**) for it, then close Spixi.
   You should see: Account › Developer is there on Windows and on the A52s.

Result: Pass / Fail / N/A · note:

### S-BRANCH — Get the branch work/applockoff  (`set-up` · switch: none)

Do NOT build and do NOT install yet: S-APRE needs the build that is on the A52s now.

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
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/applockoff
   ```
   You should see: **Switched to branch 'work/applockoff'** (or a new branch set up to track origin/work/applockoff).
4. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run this line. It checks the base (the merge of pull request 48), that you have the pushed branch, and the new rule of this batch.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git merge-base --is-ancestor e8b9ac159807e5ee26253ad3ac045bbf770f9b46 HEAD; $b = $LASTEXITCODE; "base=" + ($b -eq 0) + " same=" + ((git rev-parse HEAD) -eq (git rev-parse origin/work/applockoff)) + " rule=" + [bool](Select-String -Path "Spixi\Utils\DefaultsRules.cs" -SimpleMatch "appLockSwitch" -Quiet)
   ```
   You should see: **base=True same=True rule=True**.

Result: Pass / Fail / N/A · note:

## Windows

### W-FLAGS — Windows: is this the new build? The [FLAGS] line says applock=0  (`applockoff` · switch: DefaultAppLockOn (OFF))

Only C# changed (two files): no wipe; Visual Studio builds the changed C#. Only this build writes applock=0 with Developer mode on (there is no Developer row for this switch).

1. Close Visual Studio and Spixi. Open SPIXI.sln, select the **Debug** configuration and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your Windows test account (if its App lock is On, it asks its password). A build error: paste it in the main chat (the first compile of this C#: `Spixi\Utils\SpixiFlags.cs`, `Spixi\Utils\DefaultsRules.cs`).
2. Account › Developer › the log. Find the line that starts with `[FLAGS] defaultsb` (the newest one).
   You should see: **[FLAGS] defaultsb applock=0 paydefault=1 lockdelay=60**. **applock=1** = an old build: do S-BRANCH and step 1 again.
3. Account › Security & privacy. Look at App lock.
   You should see: App lock shows the SAME value as the S-NOTE note (Windows): a start of the new build changes no stored value.

Result: Pass / Fail / N/A · note:

### W-NEW — Windows: a NEW account starts with App lock Off  (`applockoff` · switch: DefaultAppLockOn (OFF))

From now on every Windows start opens the folder named in `ixian.cfg`, until W-BACK takes the line out. The native settings are shared: the create also changes them for the test account (W-BACK puts them back).

1. Close Spixi. Wait 5 seconds. Run cfgNew.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkAppLock"); Get-Content $cfg
   ```
   You should see: It prints the file with the line **spixiUserFolder = SpixiWalkAppLock**.
2. Wait 5 seconds. Press **Ctrl+F5**.
   You should see: The welcome screen (a new, empty data folder). If your test account opens instead: close Spixi, delete nothing, report it in the main chat.
3. Create a NEW account. Name it **walkalo**. Set a password that you write down for this walk only.
   You should see: The new account opens on Chats (empty). No lock page and no password form.
4. Account › Security & privacy. Look at App lock.
   You should see: App lock is **Off**. (Windows has no Confirm payments row.)
5. Account › Developer › the log (Developer mode is shared; if Developer is not there, the 10 taps). Find the newest line that starts with `[DEFAULTS] new account:`.
   You should see: The line **[DEFAULTS] new account: applock=0 pay=0** (the line `[DEFAULTS] new account page: …` follows it).

Result: Pass / Fail / N/A · note:

### W-RESTORE — Windows: a RESTORED account starts with App lock Off  (`applockoff` · switch: DefaultAppLockOn (OFF))

The backup of walkalo goes into a third, empty data folder.

1. Still in walkalo: Account › Backup › save the backup file to the Desktop.
   You should see: The backup file is on the Desktop.
2. Close Spixi. Wait 5 seconds. Run cfgRestore.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkAppLockB"); Get-Content $cfg
   ```
   You should see: It prints the file with the line **spixiUserFolder = SpixiWalkAppLockB**.
3. Wait 5 seconds. Press **Ctrl+F5**. Choose Restore and pick the backup file. Enter a WRONG password once.
   You should see: The welcome screen first; after the wrong password an error shows and the restore does not go on.
4. Enter the password of walkalo.
   You should see: The restored account opens. No lock page and no password form.
5. Account › Security & privacy, then Account › Developer › the log. Find the newest line that starts with `[DEFAULTS] new account:`.
   You should see: App lock is **Off**. That line is **[DEFAULTS] new account: applock=0 pay=0** (the line `[DEFAULTS] new account page: …` follows it); the wrong password wrote no `[DEFAULTS]` line.

Result: Pass / Fail / N/A · note:

### W-ON — Windows: App lock turned On by hand works and locks as before  (`applockoff` · switch: none (the user's own choice))

The lock code did not change; the user turns the lock on in Settings.

1. In the restored walkalo account: Account › Security & privacy › turn App lock On. If it asks a password: the password of walkalo.
   You should see: App lock shows **On**.
2. Close Spixi. Wait 5 seconds. Press **Ctrl+F5**.
   You should see: The lock page shows and asks the password (on Windows the password form only).
3. Enter a WRONG password once, then the password of walkalo.
   You should see: The wrong one: an error, Spixi stays locked. The right one: Chats opens.
4. Account › Security & privacy.
   You should see: App lock is **On**.

Result: Pass / Fail / N/A · note:

### W-BACK — Windows as before: the data folder line out, the native settings back  (`set-up` · switch: none)

The folders `SpixiWalkAppLock`, `SpixiWalkAppLockB` and the backup file on the Desktop STAY (a test account; the main chat says later when they may go).

1. Close Spixi. Wait 5 seconds. Run cfgOff.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }); if ($old.Count) { Set-Content $cfg $old } else { Remove-Item $cfg } }; Test-Path $cfg
   ```
   You should see: **False** when the file is gone, **True** when other lines stay (no error).
2. Run this line (Spixi closed). It puts back the native settings file that S-COPY copied.
   ```
   $c = "$env:USERPROFILE\Documents\Spixi-prefs-copy-applockoff.dat"; if (-not (Test-Path $c)) { throw 'no S-COPY copy of the preferences file' }; $p = (Get-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-applockoff.txt" -ErrorAction Stop | Select-Object -First 1); if (-not (Test-Path $p)) { throw 'the preferences file of S-COPY is not there' }; Copy-Item $c $p -Force; 'put back'
   ```
   You should see: It prints **put back**.
3. Wait 5 seconds. Press **Ctrl+F5**. If it asks a password: the password of the Windows TEST account.
   You should see: Your Windows test account opens with its chats.
4. Account › Security & privacy and Account › Developer.
   You should see: App lock and Developer mode are as the S-NOTE note (Windows) says.
5. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

## Android

### S-APRE — A52s, the OLD build: turn App lock On (for A-KEEP)  (`set-up` · switch: none)

A-KEEP proves that a stored App lock value stays after the install. A-END puts the S-NOTE value back.

1. On the A52s (the build that is on it now): Account › Security & privacy › turn App lock On (it asks the pattern or the fingerprint).
   You should see: App lock shows **On**.

Result: Pass / Fail / N/A · note:

### S-ABUILD — The dev Release build of work/applockoff on the A52s (USB cable)  (`set-up` · switch: none)

The data stays (`adb -d install -r`). Run `use-a52s.ps1` as you always do before the first adb line. Do NOT open Spixi in this card: A-FLAGS opens it.

1. Close Visual Studio. Run this line (it wipes ONLY the Android build folder and `Spixi\obj`).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes. The build text goes into a file in the transfer folder.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\applockoff-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**. If not: write in the note which file the `CS` error names, stop the Android cards and tell the main chat.
3. Run this line. It installs the build; it does not start it.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.

Result: Pass / Fail / N/A · note:

### A-FLAGS — A52s: is this the new build? The [FLAGS] line says applock=0  (`applockoff` · switch: DefaultAppLockOn (OFF))

1. Open Spixi on the A52s.
   You should see: The lock shows (App lock On from S-APRE) and asks the pattern or the fingerprint. Unlock: Chats opens.
2. Account › Developer › the log. Find the newest line that starts with `[FLAGS] defaultsb`.
   You should see: **[FLAGS] defaultsb applock=0 paydefault=1 lockdelay=60**. **applock=1** = an old build: do S-ABUILD again.

Result: Pass / Fail / N/A · note:

### A-KEEP — A52s: an account with a stored App lock keeps it after adb install -r  (`applockoff` · switch: DefaultAppLockOn (OFF))

The new default acts only at a create or a restore; no reader of the stored value changed.

1. Account › Security & privacy.
   You should see: App lock is **On** (as S-APRE set it). Confirm payments is as the S-NOTE note (A52s) says.
2. Force-stop Spixi Dev (phone Settings › Apps › Spixi Dev › Force stop). Open Spixi.
   You should see: The lock asks again (pattern or fingerprint). Unlock: Chats opens.

Result: Pass / Fail / N/A · note:

### A-END — A52s as before  (`set-up` · switch: none)

The adb walk needs App lock Off on the A52s.

1. Account › Security & privacy: set App lock as the S-NOTE note (A52s) says (Off asks the pattern or the fingerprint).
   You should see: App lock and Confirm payments are as the S-NOTE note says.
2. Developer mode as the S-NOTE note says: where it was OFF, turn it off the way you always do.
   You should see: The A52s is as before the walk.

Result: Pass / Fail / N/A · note:

### A-NEW — Emulator or spare phone ONLY: a NEW account starts with App lock Off, Confirm payments On  (`applockoff` · switch: DefaultAppLockOn (OFF))

⚠ Never on the A52s and never on the daily Motorola: there is no safe new account there (L149). Use an Android emulator (API 30 or newer, x86_64) or a spare phone with NO Spixi Dev installed (set-up 7 of `docs/walk-launch.md`). With neither: mark A-NEW, A-PERM and A-RESTORE N/A.

1. Start the emulator (or plug in the spare phone); unplug the A52s USB cable. Run the line for the emulator (for a spare phone: the next step instead).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -e install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**. **INSTALL_FAILED_NO_MATCHING_ABIS**: mark A-NEW, A-PERM and A-RESTORE N/A with that reason.
2. Only for a spare phone (not the emulator): run this line instead of the one above.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.
3. Start Spixi Dev on it. Create an account (any name; a password you write down for this walk only).
   You should see: The account opens. A permission dialog of the phone may show now (notifications, Android 13 and newer): answer **Don't allow**; A-PERM checks what follows.
4. Account › Security & privacy.
   You should see: App lock is **Off**. Confirm payments is **On**.
5. Run the line for the emulator (a spare phone: change `-e` to `-d`). It prints the defaults lines of the log.
   ```
   adb -e logcat -d -s DOTNET | findstr /C:"[DEFAULTS] new account:" /C:"[FLAGS] defaultsb"
   ```
   You should see: **[FLAGS] defaultsb applock=0 paydefault=1 lockdelay=60** and **[DEFAULTS] new account: applock=0 pay=1**.

Result: Pass / Fail / N/A · note:

### A-PERM — Emulator or spare phone: Don't allow on a permission dialog shows NO password form  (`applockoff (ruling 2558)` · switch: DefaultAppLockOn (OFF))

The tester's report of ruling 2558: after a declined permission dialog the app lock asked for the wallet password. With App lock Off there is no lock.

1. If A-NEW showed a permission dialog and you answered Don't allow: write in the note what Spixi showed right after it. If no dialog showed: write "no dialog" and do step 2.
   You should see: Spixi shows the screen it showed before the dialog. No lock page and no password form.
2. Contacts › Add contact › Scan QR code. A fresh install may first show a card with the button **Allow camera**: tap it. The phone asks for the camera: answer **Don't allow**.
   You should see: Spixi stays on its screen (the card "Camera access is off", or the scanner closes). No lock page and no password form.

Result: Pass / Fail / N/A · note:

### A-RESTORE — Emulator or spare phone: a RESTORED account starts with App lock Off, Confirm payments On  (`applockoff` · switch: DefaultAppLockOn (OFF))

The Delete account of this card is ONLY of the throwaway account that A-NEW made on the emulator or the spare phone (L149).

1. On the emulator (or the spare phone): Account › Backup › save the backup file in Downloads.
   You should see: The backup file is saved.
2. Account › Delete account — only the account that A-NEW made on this emulator or spare phone.
   You should see: The welcome screen shows.
3. Run the line for the emulator (a spare phone: change `-e` to `-d`). It empties the log of the device.
   ```
   adb -e logcat -c
   ```
   You should see: It prints nothing (no error).
4. Choose Restore, pick that file, enter its password.
   You should see: The restored account opens. No lock page and no password form.
5. Account › Security & privacy.
   You should see: App lock is **Off**. Confirm payments is **On**.
6. Run the line for the emulator (a spare phone: change `-e` to `-d`).
   ```
   adb -e logcat -d -s DOTNET | findstr /C:"[DEFAULTS] new account:"
   ```
   You should see: Exactly one line: **[DEFAULTS] new account: applock=0 pay=1** (the restore; the log was emptied before it).

Result: Pass / Fail / N/A · note:

## Apple (later)

### I-NEW — iPhone and Mac: a NEW account starts with App lock Off  (`applockoff · Apple later` · switch: DefaultAppLockOn (OFF))

Not today: with the Apple walk. A new account on a simulator, a spare device or a second Mac data folder; never Delete account on a test account.

1. iPhone: create a new account. Account › Security & privacy and the log.
   You should see: App lock **Off**, Confirm payments **On**; **[DEFAULTS] new account: applock=0 pay=1**.
2. Mac: create a new account. Account › Security & privacy and the log.
   You should see: App lock **Off**, Confirm payments **On**; **[DEFAULTS] new account: applock=0 pay=1**.

Result: Pass / Fail / N/A · note:

