# Walk — s1devfiles (the two probe files behind the dev fence; dead code out)

The same cards are the page "Spixi walk — s1devfiles" (one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

Batch `s1devfiles` (`work/s1devfiles`, stage 1 of the clean-up, #1963): `PushFetchProbe.cs` and `SLockDiag.cs` keep their member heads, and their bodies compile only in a developer build (`SPIXI_DEV_COEXIST`); `S20FormatRules.cs` (with its harness test) and `AppNewPage.fetchAppCore` are deleted (no caller). It rides **train 4**: the train session merges this branch with the others of its train; walk the BUILD rows below on the train's build, or on this branch alone if Damir walks it before the train. The batch adds no switch.

What only this build shows: a STORE build (Release, `-p:SpixiStoreRelease=true`) writes no `[LOCKDIAG]` line and no `[P1] push fetch` line, and its `Spixi.dll` holds neither text. A developer build writes them as before.

★ L149 — your test account and its data stay. Copy the data folder first (S-1): the Release run of W-3 uses your real data folder. **Never** Delete account, never `adb uninstall`, never `pm clear`; the only install is `adb -d install -r` of the DEVELOPER build `com.ixilabs.spixi.dev`. ★ **The store APK of A-3 is NEVER installed** (#732: it has the store id `com.ixilabs.spixi`; it cannot go on a phone with Play Spixi, and an uninstall of Play Spixi deletes its wallet). ★ Windows: Visual Studio builds and starts Spixi with Ctrl+F5 (#1844 (1)); the one Windows `dotnet build` (W-1) is a compile proof only, its output is never started (#663). `adb install` does not start the app: open Spixi on the phone by hand. Every log count reads the WHOLE log file of one run (Spixi starts a new `ixian.log` at each start; the older ones become `ixian.0.log` …; a file rolls inside a run only past 5 MB, which a short run like these does not reach), after Spixi is closed.

## 0 · Set-up

### S-1 — Copy the data folder FIRST (Windows, before anything else)  (`s1devfiles set-up` · switch: none)

L149: your test account and its data stay. The copy holds your wallet: it stays on this PC.

1. Close Spixi. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-s1devfiles-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-s1devfiles-…** is in Documents.

Result: Pass / Fail / N/A · note:

### S-2 — Get the branch work/s1devfiles  (`s1devfiles set-up` · switch: none)

Skip this card when you walk the train-4 build: then the train's own set-up card gets the branch.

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
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/s1devfiles
   ```
   You should see: **Switched to branch 'work/s1devfiles'** (or a new branch set up to track origin/work/s1devfiles).
4. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/s1devfiles
   ```
   You should see: The two hashes are **equal**.

Result: Pass / Fail / N/A · note:

## 1 · Windows

### W-1 — The store-flag compile (O-35) and the Spixi.dll text  (`s1devfiles item 2` · switch: none)

The first STORE compile of the two stubbed files (CI compiles only the developer side: its Windows build is Debug). A compile proof only: this output is not started (#663). It writes only into `Spixi\bin\x64\Release` and `Spixi\obj`; your Debug build folder and its page store stay.

1. Close Visual Studio. Run this line (it removes the old x64 Release output; it prints **wiped**, also when the folder is absent, and a red error only if a file is locked).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; if (Test-Path Spixi\bin\x64\Release) { Remove-Item -Recurse -Force Spixi\bin\x64\Release }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes. The build text goes into a file in the transfer folder; the line prints three values.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\s1devfiles-win-store-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-windows10.0.19041.0 -c Release -p:Platform=x64 -p:SpixiStoreRelease=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "o35=" + (Select-String -Path $f -SimpleMatch "store-release gate (O-35): passed").Count; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0**, **o35=** a number of 1 or more, **csErrors=0**. If exit is not 0: a `CS` error in `PushFetchProbe.cs`, `SLockDiag.cs` or one of their Windows callers (`App.xaml.cs`, `LockPage.xaml.cs`, `SpixiContentPage.cs`, `Node.cs`, `StreamProcessor.cs`) is this batch's bug; any other error is a Release-build fault to report in the main chat. The file `s1devfiles-win-store-build.txt` holds the text; say which in the note.
3. Run this line. It reads the built x64 Release `Spixi.dll` as text and counts the two probe texts.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $n = 0; $m = 0; $k = 0; foreach ($d in (Get-ChildItem -Recurse -Filter Spixi.dll Spixi\bin\x64\Release -ErrorAction SilentlyContinue)) { $k++; $b = [IO.File]::ReadAllBytes($d.FullName); foreach ($s in @([Text.Encoding]::Unicode.GetString($b), [Text.Encoding]::Unicode.GetString($b, 1, $b.Length - 1))) { $n += ([regex]::Matches($s, [regex]::Escape('[LOCKDIAG]'))).Count; $m += ([regex]::Matches($s, [regex]::Escape('push fetch got='))).Count } }; "dlls=$k lockdiag=$n pushfetch=$m"
   ```
   You should see: **dlls=** 1 or more, **lockdiag=0 pushfetch=0**.
4. Run the same count on your Debug build (the method check: a developer build holds both texts).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $n = 0; $m = 0; $k = 0; foreach ($d in (Get-ChildItem -Recurse -Filter Spixi.dll Spixi\bin\x64\Debug -ErrorAction SilentlyContinue)) { $k++; $b = [IO.File]::ReadAllBytes($d.FullName); foreach ($s in @([Text.Encoding]::Unicode.GetString($b), [Text.Encoding]::Unicode.GetString($b, 1, $b.Length - 1))) { $n += ([regex]::Matches($s, [regex]::Escape('[LOCKDIAG]'))).Count; $m += ([regex]::Matches($s, [regex]::Escape('push fetch got='))).Count } }; "dlls=$k lockdiag=$n pushfetch=$m"
   ```
   You should see: **dlls=** 1 or more, **lockdiag=** 1 or more, **pushfetch=** 1 or more. (dlls=0: there is no Debug build on this PC yet; do W-2 first, then run this step again.)

Result: Pass / Fail / N/A · note:

### W-2 — The developer build writes [LOCKDIAG] as before (the method check of W-3)  (`s1devfiles item 2` · switch: none)

1. Open SPIXI.sln. Select the **Debug** configuration (your normal walk build) and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your test account. A build error: paste it in the main chat.
2. Open one chat. Minimize Spixi. Restore it from the task bar.
   You should see: The chat shows as always.
3. Close Spixi. Run this line. It counts in the whole log of that run.
   ```
   $L = "$env:USERPROFILE\Documents\Spixi\ixian.log"; "written=" + (Get-Item $L).LastWriteTime.ToString("HH:mm"); "lines=" + (Get-Content $L).Count; "lockdiag=" + (Select-String -Path $L -SimpleMatch "[LOCKDIAG]").Count
   ```
   You should see: **written=** the time you closed Spixi, **lines=** more than 0 and **lockdiag=** 1 or more (for example the resume line `resume/entered` of the restore). lockdiag=0 here: write it in the note; then W-3 cannot tell the builds apart (N/A for W-3).

Result: Pass / Fail / N/A · note:

### W-3 — A Release run writes no [LOCKDIAG] line  (`s1devfiles item 2` · switch: none)

A Release build compiles the same code as the store build (no `SPIXI_DEV_COEXIST`; the store flag adds only the O-35 check). It runs with your real data folder (S-1 must be Pass) from its OWN build folder `Spixi\bin\Release\net10.0-windows10.0.19041.0\win-x64` (Visual Studio builds Release as "Any CPU"): that folder has its own, empty page store, so pins, drafts and "Load pictures and GIFs" show their defaults in this run only. Your Debug build and its page store do not change.

1. In Visual Studio select the **Release** configuration. Press **Ctrl+F5**.
   You should see: Spixi starts with your test account. (If App lock is on, unlock it: the lock path writes no [LOCKDIAG] line either.) A build error: paste it in the main chat.
2. Before you open a chat, go to Account › Privacy and set "Load pictures and GIFs" as you have it in your Debug build.
   You should see: The switch is as you have it.
3. Open one chat with text only (no photos). Minimize Spixi. Restore it from the task bar. Go back to the chats list.
   You should see: The chat and the list show.
4. Close Spixi. Run this line. It counts in the whole log of that run.
   ```
   $L = "$env:USERPROFILE\Documents\Spixi\ixian.log"; "written=" + (Get-Item $L).LastWriteTime.ToString("HH:mm"); "lines=" + (Get-Content $L).Count; "lockdiag=" + (Select-String -Path $L -SimpleMatch "[LOCKDIAG]").Count; "pushfetch=" + (Select-String -Path $L -SimpleMatch "push fetch got=").Count
   ```
   You should see: **written=** the time you closed Spixi, **lines=** more than 0, **lockdiag=0**. (pushfetch is information only: a Release build of the base wrote no push fetch line either.)
5. In Visual Studio select the **Debug** configuration again.
   You should see: The configuration box shows Debug.

Result: Pass / Fail / N/A · note:

## 2 · Android

### A-1 — The developer build on the phone  (`s1devfiles` · switch: none)

The first Android compile of this branch (no CI job compiles Android). The data stays (`adb -d install -r`). Do not wipe `Spixi\bin\x64` (the Windows builds).

1. Close Visual Studio. Run this line (it wipes ONLY the Android build folder and `Spixi\obj`; it prints **wiped**, also when they are absent, and a red error only if a file is locked).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes. The build text goes into a file in the transfer folder.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\s1devfiles-android-dev-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**. If not: the file `s1devfiles-android-dev-build.txt` holds the text; a `CS` error in the two probe files or their callers is this batch's bug; say which in the note.
3. Run the install line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.
4. Open Spixi on the phone by hand (adb install does not start it). Unlock it if it asks. Put it in the background with the Home button and open it again. Go to Account › Developer › the log. Search for **LOCKDIAG**.
   You should see: The log has **[LOCKDIAG]** lines (for example `resume/entered`).
5. Run this line (the method check of A-3 on this developer build).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $n = 0; $m = 0; $k = 0; foreach ($d in (Get-ChildItem -Recurse -Filter Spixi.dll Spixi\bin\Release\net10.0-android -ErrorAction SilentlyContinue)) { $k++; $b = [IO.File]::ReadAllBytes($d.FullName); foreach ($s in @([Text.Encoding]::Unicode.GetString($b), [Text.Encoding]::Unicode.GetString($b, 1, $b.Length - 1))) { $n += ([regex]::Matches($s, [regex]::Escape('[LOCKDIAG]'))).Count; $m += ([regex]::Matches($s, [regex]::Escape('push fetch got='))).Count } }; "dlls=$k lockdiag=$n pushfetch=$m"
   ```
   You should see: **dlls=** 1 or more, **lockdiag=** 1 or more, **pushfetch=** 1 or more.

Result: Pass / Fail / N/A · note:

### A-2 — One adb run on the developer build  (`s1devfiles` · switch: none)

The phone stays on USB, unlocked, screen on, App lock off (as for every adb walk). Do not touch the phone while it runs.

1. Run this line. It takes about two minutes.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk.ps1" -Steps coldstart -Repeats 1
   ```
   You should see: The last line is **RESULT: OK**. Write the run folder name (`Claude outputs\adbwalk\…`) in the note.

Result: Pass / Fail / N/A · note:

### A-3 — The STORE-flag APK: built and read, NEVER installed (Q13)  (`s1devfiles item 2` · switch: none)

A static proof (ruling 1979, Q13 (a)): the APK has the store id `com.ixilabs.spixi`, so it does NOT go on the phone. A-1 must be Pass first (its method check). ★ Do not run `adb install` in this card. ★ Run step 6 at the end in every case, also when an earlier step fails.

1. Close Visual Studio. Run this line (it wipes ONLY the Android build folder and `Spixi\obj`; the developer build stays on the phone).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes. The build text goes into a file in the transfer folder; the line prints three values.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\s1devfiles-android-store-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiStoreRelease=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "o35=" + (Select-String -Path $f -SimpleMatch "store-release gate (O-35): passed").Count; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0**, **o35=** a number of 1 or more, **csErrors=0**. If not: a `CS` error in `PushFetchProbe.cs`, `SLockDiag.cs` or one of their Android callers (`App.xaml.cs`, `LockPage.xaml.cs`, `SpixiContentPage.cs`, `Node.cs`, `StreamProcessor.cs`, `MainActivity.cs`, the Android `SPushService.cs`) is this batch's bug; any other error is a Release-build fault to report in the main chat. The file `s1devfiles-android-store-build.txt` holds the text; say which in the note.
3. Run this line. It reads the package id of the built manifest and looks for the APK file.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; (Get-ChildItem -Recurse -Filter AndroidManifest.xml Spixi\obj\Release\net10.0-android -ErrorAction SilentlyContinue | Select-String -Pattern 'package="com\.ixilabs\.spixi(\.dev)?"' | ForEach-Object { $_.Matches[0].Value } | Sort-Object -Unique) -join " "; "storeApk=" + (Test-Path Spixi\bin\Release\net10.0-android\com.ixilabs.spixi-Signed.apk)
   ```
   You should see: **package="com.ixilabs.spixi"** (and NOT `com.ixilabs.spixi.dev`), and **storeApk=True**.
4. Run this line. It counts the two probe texts in the store `Spixi.dll`.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $n = 0; $m = 0; $k = 0; foreach ($d in (Get-ChildItem -Recurse -Filter Spixi.dll Spixi\bin\Release\net10.0-android -ErrorAction SilentlyContinue)) { $k++; $b = [IO.File]::ReadAllBytes($d.FullName); foreach ($s in @([Text.Encoding]::Unicode.GetString($b), [Text.Encoding]::Unicode.GetString($b, 1, $b.Length - 1))) { $n += ([regex]::Matches($s, [regex]::Escape('[LOCKDIAG]'))).Count; $m += ([regex]::Matches($s, [regex]::Escape('push fetch got='))).Count } }; "dlls=$k lockdiag=$n pushfetch=$m"
   ```
   You should see: **dlls=** 1 or more, **lockdiag=0 pushfetch=0**.
5. Write the values that steps 2–4 printed in the note.
   You should see: The note holds them.
6. Run this line. It removes the store APK and its build folders, so that no later install can take it.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text. The next Android walk build starts with its own wipe and build.

Result: Pass / Fail / N/A · note:

## 3 · Not walked here
- Mac and iPhone: the Apple legs come with the Apple sitting (the store side of the two files is the same text on every platform; `apple-compile` compiles the developer side on the pull request).
- No screen changes: the batch changes no page and no shell.
