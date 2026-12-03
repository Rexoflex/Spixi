# Walk — winstore (Windows: the page store follows the account)

The same cards are the page "Spixi walk — winstore" (one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

Batch `winstore` (`work/winstore`, switch `WinStoreFolder`): the WebView2 page store of the Windows app lives in `%LOCALAPPDATA%\Spixi\WebView2\` plus a 32-character id, a random value in the file `webview-store.id` of the data folder. Windows only; it rides merge train 4 (ruling 1979 (2)). About 25 minutes.

★ L149 — your test account and its data stay. Copy the data folder first (S-1). **Never** Delete account on the test account: W-12 runs only in the second data folder `SpixiWalkWinstore`. ★ Windows = Ctrl+F5 (#1844 (1)), never `dotnet build` (#663). Every log read copies the WHOLE log of that run into a file in `Claude outputs\_transfer\` (Spixi closed) and prints a count. No step needs the clipboard after a Copy button of an earlier step. Every wipe or remove line prints no error when the folder is absent.

cfgNew / cfgOff (in W-3, W-4, W-12, W-13) are the second-data-folder lines of the earlier sheets (`docs/walk-fixb5.md`) with the folder `SpixiWalkWinstore`.

## 0 · Set-up

### S-1 — Copy the data folder and the page stores FIRST (Spixi closed)  (`winstore` · switch: none)

L149: your test account and its data stay. The copies hold your wallet and your page data: they stay on this PC. Never Delete account on the test account; the walk sends no IXI. A walk run again: first run W-13 step 5 (the old second data folder and its store must be gone), and unpin the chat of W-2. A run that STOPPED between W-3 and W-13: first W-5 step 7 (if W-5 step 2 ran) and W-13 steps 1–2, so that S-1 copies the real settings.

1. Before you close Spixi (the build you have now): note the switch "Load pictures and GIFs" (Account › Privacy), App lock On or Off, and whether Developer mode is ON. Then close Spixi. (Spixi does not start: write "not noted".)
   You should see: The three are in the note; Spixi is closed.
2. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-winstore-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-winstore-…** is in Documents. It carries the id file of W-1 later: never point ixian.cfg at a copy (it would share the test account's page store).
3. Run this line. It copies the new page-store folder if one is there (none before this build).
   ```
   $s = "$env:LOCALAPPDATA\Spixi\WebView2"; if (Test-Path $s) { Copy-Item -Recurse $s ("$env:USERPROFILE\Documents\Spixi-webview2-copy-winstore-" + (Get-Date -Format yyyyMMdd-HHmm)); 'copied' } else { 'none yet' }
   ```
   You should see: It prints **none yet** (or **copied** when an earlier run of this build made the folder). No error.
4. Run this line. It copies the OLD page store beside Spixi.exe (your pins and drafts of today), if it is there. The wipe of S-3 deletes it and this build does not move it (ruling 1969 option B): this copy is for the record only, no card puts it back.
   ```
   $o = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"; if (Test-Path $o) { Copy-Item -Recurse $o ("$env:USERPROFILE\Documents\Spixi-oldstore-copy-winstore-" + (Get-Date -Format yyyyMMdd-HHmm)); 'copied' } else { 'none' }
   ```
   You should see: It prints **copied** or **none**. No error.
5. Run this line. It copies the native settings file of Spixi (App lock, Developer mode, the switches …; one file for every data folder; found by the keys lockenabled / devMode that your test account has) and keeps its path in a text file. W-13 puts it back after W-3 and W-12 changed it. (The stored password is in another shared store: after W-3 and W-12 Spixi asks for it once.)
   ```
   $all = @(Get-ChildItem "$env:LOCALAPPDATA" -Filter preferences.dat -File -Recurse -Depth 3 -ErrorAction SilentlyContinue | Where-Object { try { [IO.File]::ReadAllText($_.FullName) -cmatch '"(lockenabled|devMode)"' } catch { $false } }); if ($all.Count -ne 1) { throw ("found " + $all.Count + " settings files, not 1: stop and ask in the main chat") }; $p = $all[0].FullName; if ([IO.File]::ReadAllText($p) -cmatch '"flagWinStoreFolder"') { throw 'an earlier run left the switch in the file: run W-5 step 7 first, then this line again' }; Copy-Item $p "$env:USERPROFILE\Documents\Spixi-prefs-copy-winstore-S1.dat" -Force; Set-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-winstore.txt" $p; $p
   ```
   You should see: It prints the path of ONE **preferences.dat**. An error "found … settings files, not 1": STOP the walk and ask in the main chat (W-3 and W-12 must not run without this copy).

Result: Pass / Fail / N/A · note:

### S-2 — Get the branch work/winstore  (`winstore` · switch: none)

Your fork clone switches to work/winstore.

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
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/winstore
   ```
   You should see: **Switched to branch 'work/winstore'** (or a new branch set up to track origin/work/winstore).
4. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/winstore
   ```
   You should see: The two hashes are **equal** (the build is the pushed head of work/winstore).

Result: Pass / Fail / N/A · note:

### S-3 — The Windows build (wipe, then Ctrl+F5)  (`winstore` · switch: none)

C# changed: wipe, then Ctrl+F5. Never dotnet build for Windows (#663). This build keeps the page store outside Spixi\bin. Its FIRST start shows an empty page store once (no pins, no drafts; the old store is not moved, ruling 1969 option B; on a re-walk the store keeps the earlier walk's values).

1. Close Visual Studio and Spixi. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; if (Test-Path Spixi\bin) { Remove-Item -Recurse -Force Spixi\bin }; if (Test-Path Spixi\obj) { Remove-Item -Recurse -Force Spixi\obj }; 'wiped'
   ```
   You should see: It prints **wiped**.
2. Open SPIXI.sln, select the **Debug** configuration and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your test account. A build error: paste it in the main chat (the first Windows compile on the PC of WindowsWebViewHandler.cs, WebViewStoreFolder.cs, SFileOperations.cs, SettingsPage.xaml.cs, SpixiFlags.cs, WebViewStoreRules.cs; redesign-ci compiles them first on the pull request).
3. Go to Account › Privacy. Set "Load pictures and GIFs" as S-1 noted (first walk: the new store is empty, it reads On; a re-walk keeps the earlier value).
   You should see: The switch is as S-1 noted.
4. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

## 1 · Windows

### WS-BUILD — Is this the new build?  (`winstore` · switch: WinStoreFolder)

Only this build writes the two lines below. The log of a run is complete when Spixi is closed; the line copies the WHOLE log of that run into a file.

1. S-2 printed two hashes. Check them.
   You should see: The two hashes are **equal**.
2. Spixi is closed (S-3). Run this line. It prints a number.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\winstore-build-flags.log"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[FLAGS] winstore folder=1").Count
   ```
   You should see: **1** or more (the line **[FLAGS] winstore folder=1**).
3. Run this line. It prints a number.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\winstore-build-store.log"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[WVSTORE] folder=new").Count
   ```
   You should see: **1** or more (the line **[WVSTORE] folder=new**).

Result: Pass / Fail / N/A · note:

### W-1 — The store is under local app data, not beside Spixi.exe  (`winstore` · switch: WinStoreFolder)

After the wipe and the first start (S-3), Spixi is closed.

1. Run this line.
   ```
   Test-Path "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"
   ```
   You should see: **False** (no Spixi.exe.WebView2 beside Spixi.exe).
2. Run this line. It prints the id file of your data folder.
   ```
   Get-Content "$env:USERPROFILE\Documents\Spixi\webview-store.id"
   ```
   You should see: **32** letters and digits (0–9, a–f).
3. Run this line. It tests the store folder named by that id.
   ```
   $a = (Get-Content "$env:USERPROFILE\Documents\Spixi\webview-store.id" -Raw).Trim(); Test-Path "$env:LOCALAPPDATA\Spixi\WebView2\$a"
   ```
   You should see: **True**.

Result: Pass / Fail / N/A · note:

### W-2 — A wipe of Spixi\bin keeps a pinned contact  (`winstore` · switch: WinStoreFolder)

The old builds lost pins at every wipe (WALK #1835). This one must not.

1. Start Spixi with **Ctrl+F5**. In the chats list, right-click a chat › **Pin**. Note its name.
   You should see: The chat is pinned at the top.
2. Close Spixi and Visual Studio. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; if (Test-Path Spixi\bin) { Remove-Item -Recurse -Force Spixi\bin }; if (Test-Path Spixi\obj) { Remove-Item -Recurse -Force Spixi\obj }; 'wiped'
   ```
   You should see: It prints **wiped**.
3. Open SPIXI.sln (Debug, Windows). Press **Ctrl+F5**. Open the chats list.
   You should see: The chat of step 1 is **still pinned**.
4. Close Spixi. Run this line.
   ```
   Test-Path "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"
   ```
   You should see: **False**.

Result: Pass / Fail / N/A · note:

### W-3 — A second data folder gets its own empty store  (`winstore` · switch: WinStoreFolder)

A new account is made ONLY in the second data folder SpixiWalkWinstore (never Delete account on the test account). The native settings are ONE file for every data folder: creating this account turns App lock On for the test account too (W-13 puts the S-1 copy back), and the stored password is shared too (the test account asks for it once later). From now on App lock may show at a start: type the password of the account that opens.

1. Spixi is closed. Run cfgNew.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkWinstore"); Get-Content $cfg
   ```
   You should see: It prints the file with the line **spixiUserFolder = SpixiWalkWinstore**.
2. Start Spixi with **Ctrl+F5**. Create a new account (any name; a password you note). Open the chats list.
   You should see: The new account opens. No chat is pinned (an empty store).
3. Close Spixi. Run this line. It tests the store folder of each data folder (by its id file).
   ```
   $a = (Get-Content "$env:USERPROFILE\Documents\Spixi\webview-store.id" -Raw).Trim(); $b = (Get-Content "$env:USERPROFILE\Documents\SpixiWalkWinstore\webview-store.id" -Raw).Trim(); "$(Test-Path "$env:LOCALAPPDATA\Spixi\WebView2\$a") $(Test-Path "$env:LOCALAPPDATA\Spixi\WebView2\$b")"
   ```
   You should see: **True True** (each data folder has its own store folder).
4. Run this line. It prints the two id files.
   ```
   Get-Content "$env:USERPROFILE\Documents\Spixi\webview-store.id"; Get-Content "$env:USERPROFILE\Documents\SpixiWalkWinstore\webview-store.id"
   ```
   You should see: Two lines of 32 characters, and they are **different**.

Result: Pass / Fail / N/A · note:

### W-4 — Back to the test account: the pins are intact  (`winstore` · switch: WinStoreFolder)

Spixi is closed.

1. Run cfgOff.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }); if ($old.Count) { Set-Content $cfg $old } else { Remove-Item $cfg } }; Test-Path $cfg
   ```
   You should see: **False** when the file is gone, **True** when other lines stay.
2. Start Spixi with **Ctrl+F5**. If it asks the password: the TEST account's password. Open the chats list.
   You should see: Your test account. The chat of W-2 is **still pinned**.
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### W-5 — The switch OFF uses the old store beside Spixi.exe  (`winstore` · switch: WinStoreFolder (this card turns it OFF and back ON))

The switch is a developer preference: a stored 0 acts only with Developer mode ON. The line edits the preferences file of Spixi (a copy is made first) and step 7 puts the copy back.

1. Start Spixi with **Ctrl+F5**. Turn **Developer mode ON** (as in earlier walks). Note whether it was ON before. Close Spixi.
   You should see: Spixi is closed; Developer mode is ON.
2. Run this line (Spixi closed). It copies the preferences file to Documents, then sets the switch to 0.
   ```
   $p = (Get-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-winstore.txt" -ErrorAction Stop | Select-Object -First 1); if (-not (Test-Path $p)) { throw 'the preferences file of S-1 is not there' }; if ([IO.File]::ReadAllText($p) -notmatch '"devMode":"True"') { throw 'Developer mode is not on' }; Copy-Item $p "$env:USERPROFILE\Documents\Spixi-prefs-copy-winstore.dat" -Force; $t = [IO.File]::ReadAllText($p); $t = $t -replace ',"flagWinStoreFolder":"[01]"', '' -replace '"flagWinStoreFolder":"[01]",', ''; $t = $t -replace '"devMode":"True"', '"devMode":"True","flagWinStoreFolder":"0"'; [IO.File]::WriteAllText($p, $t); ([regex]::Matches($t, '"flagWinStoreFolder":"0"')).Count
   ```
   You should see: It prints **1**.
3. Start Spixi with **Ctrl+F5** (no wipe). Open the chats list.
   You should see: Your test account; the chat of W-2 is **not** pinned (the old store is empty).
4. The control for W-10 (switch OFF): press **F12** (DevTools of the page) › Console. Run this line (if DevTools refuses the paste, type **allow pasting**, press Enter and paste again). Then close the prompt or the mail window without sending, and close DevTools.
   ```
   var f = document.createElement('iframe'); f.src = 'mailto:walk@example.invalid'; document.body.appendChild(f)
   ```
   You should see: An **"Open …?"** prompt of WebView2 or the mail app appears (with the switch OFF the runtime still launches external links).
5. Close Spixi. Run this line. It prints a number.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\winstore-off-store.log"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[WVSTORE] folder=old").Count
   ```
   You should see: **1** or more (the line **[WVSTORE] folder=old**).
6. Run this line.
   ```
   Test-Path "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"
   ```
   You should see: **True** (the old store is beside Spixi.exe again).
7. Run this line (Spixi closed). It puts the copy of the preferences file back.
   ```
   $p = (Get-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-winstore.txt" -ErrorAction Stop | Select-Object -First 1); if (-not (Test-Path $p)) { throw 'the preferences file of S-1 is not there' }; if ([IO.File]::ReadAllText($p) -notmatch '"devMode":"True"') { throw 'Developer mode is not on' }; $c = "$env:USERPROFILE\Documents\Spixi-prefs-copy-winstore.dat"; if (-not (Test-Path $c)) { throw 'no copy of the preferences file' }; Copy-Item $c $p -Force; ([regex]::Matches([IO.File]::ReadAllText($p), 'flagWinStoreFolder')).Count
   ```
   You should see: It prints **0**.
8. Start Spixi with **Ctrl+F5**. Open the chats list. Close Spixi.
   You should see: The chat of W-2 is **pinned** again.

Result: Pass / Fail / N/A · note:

### W-6 — Process Explorer: Spixi has the variable (the control)  (`winstore` · switch: WinStoreFolder)

The control for W-7 to W-10: it proves that Process Explorer shows the variable when it is there.

1. Start Spixi with **Ctrl+F5**. Open Process Explorer (Microsoft Sysinternals; run it NOT as administrator, or as administrator: both work). In its tree, Spixi.exe › right-click › Properties › tab **Environment**.
   You should see: A line **WEBVIEW2_USER_DATA_FOLDER** whose value ends with **\Spixi\WebView2\** and the 32 characters of W-1.
2. Keep Spixi and Process Explorer open for W-7 to W-10.
   You should see: Both are open.

Result: Pass / Fail / N/A · note:

### W-7 — A file that Spixi opens does not get the variable  (`winstore` · switch: WinStoreFolder (launch route: open a file))

Route SFileOperations.open (ShellExecute). Any file you received in a chat or that is in Downloads.

1. In Spixi, open a chat with a file (or Account › Downloads) and click the file to open it.
   You should see: The file opens in its app.
2. In Process Explorer find the process that started at your click (a green row). Right-click › Properties › tab **Environment** — in every case, also when it is not under Spixi.exe in the tree (note its parent).
   You should see: **No WEBVIEW2_USER_DATA_FOLDER** line in its Environment tab.

Result: Pass / Fail / N/A · note:

### W-8 — A web link does not hand the variable on  (`winstore` · switch: WinStoreFolder (launch route: web link))

Route Utils.openExternal, web (Windows Launcher). This build does NOT remove the variable on this route (the external-open method is frozen); this card decides whether it must. Close every browser window first, so the click starts the browser. Edge "Startup boost" keeps Edge running with no window: in Task Manager end every Microsoft Edge process first, or note N/A.

1. Close every browser window. In Spixi: Account › About › Links › **Website**.
   You should see: The browser opens spixi.io.
2. In Process Explorer find the process that started at your click (a green row). Right-click › Properties › tab **Environment** — in every case, also when it is not under Spixi.exe in the tree (note its parent).
   You should see: **No WEBVIEW2_USER_DATA_FOLDER** line in its Environment tab. No new process started (the browser was already running): N/A with that note.

Result: Pass / Fail / N/A · note:

### W-9 — A mail link does not hand the variable on  (`winstore` · switch: WinStoreFolder (launch route: mail link))

Route Utils.openExternal, mail (Windows Launcher). This build does NOT remove the variable on this route; this card decides whether it must. If no mail app is set up, Windows asks for one: N/A with that note.

1. In Spixi: Account › Language › **Report a translation problem**.
   You should see: The mail app opens with a new mail (do not send it).
2. In Process Explorer find the process that started at your click (a green row). Right-click › Properties › tab **Environment** — in every case, also when it is not under Spixi.exe in the tree (note its parent).
   You should see: **No WEBVIEW2_USER_DATA_FOLDER** line in its Environment tab. Close the mail without sending.

Result: Pass / Fail / N/A · note:

### W-10 — A page cannot start an external app  (`winstore` · switch: WinStoreFolder (launch route: an external link inside a page))

Route: the WebView2 runtime's own launch of an external link in a frame (it would pass the variable of its browser process; a top-frame link is already stopped by the page's navigation handler). With the switch ON Spixi cancels it. W-5 step 4 was the control (OFF: the prompt appeared).

1. In Spixi, open the chats list. Press **F12** (DevTools of the page) › Console. Run this line (if DevTools refuses the paste, type **allow pasting**, press Enter and paste again).
   ```
   var f = document.createElement('iframe'); f.src = 'mailto:walk@example.invalid'; document.body.appendChild(f)
   ```
   You should see: Nothing opens: **no** "Open …?" prompt and no mail app (W-5 step 4 showed one with the switch OFF).
2. Close DevTools. Close Spixi and Process Explorer.
   You should see: Both are closed.

Result: Pass / Fail / N/A · note:

### W-11 — A Program Files install starts its pages (standard user)  (`winstore` · switch: WinStoreFolder)

The old builds could not start WebView2 under Program Files (the store beside Spixi.exe is not writable there). It uses your test account read-only (no change in this card).

1. Spixi is closed. Open PowerShell **as administrator**. Run this line.
   ```
   $src = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64"; $dst = "C:\Program Files\SpixiWalkWinstore"; if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }; Copy-Item -Recurse $src $dst; if (Test-Path "$dst\Spixi.exe.WebView2") { Remove-Item -Recurse -Force "$dst\Spixi.exe.WebView2" }; if (Test-Path "$dst\ixian.cfg") { Remove-Item "$dst\ixian.cfg" }; Test-Path "$dst\Spixi.exe"
   ```
   You should see: **True**.
2. In File Explorer open **C:\Program Files\SpixiWalkWinstore** and double-click **Spixi.exe** (NOT "Run as administrator").
   You should see: Spixi opens your test account and its pages render (the chats list shows; the chat of W-2 is pinned).
3. Close Spixi. In the normal (not administrator) PowerShell run this line.
   ```
   Test-Path "C:\Program Files\SpixiWalkWinstore\Spixi.exe.WebView2"
   ```
   You should see: **False** (nothing was written beside that Spixi.exe).
4. In the administrator PowerShell run this line.
   ```
   $dst = "C:\Program Files\SpixiWalkWinstore"; if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }; 'removed'
   ```
   You should see: It prints **removed**.

Result: Pass / Fail / N/A · note:

### W-12 — "Delete account" (all data) in the SECOND data folder  (`winstore` · switch: WinStoreFolder)

ONLY in SpixiWalkWinstore, the account of W-3. Never in the test account. The store IN USE stays (its WebViews hold it open); its spixi keys are cleared as before. The store NOT in use (here the old one beside Spixi.exe from W-5) is deleted. Delete account also clears EVERY native setting of the app (App lock, Developer mode, the switches … of the test account too) and the stored password: W-13 puts the S-1 copy back and the test account asks for its password once.

1. Spixi is closed. Run this line.
   ```
   Test-Path "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"
   ```
   You should see: **True** (the old store of W-5 is there; False: run W-5 first).
2. Run cfgNew.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkWinstore"); Get-Content $cfg
   ```
   You should see: It prints the file with **spixiUserFolder = SpixiWalkWinstore**.
3. Start Spixi with **Ctrl+F5**. If it asks the password: the password of W-3. Check the name: it is the account of W-3. Account › Delete data… › **Delete account**, confirm.
   You should see: The welcome screen shows.
4. Close Spixi. Run this line.
   ```
   Test-Path "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\Spixi.exe.WebView2"
   ```
   You should see: **False** (the old store is gone).
5. Run this line. It tests the store folder of each data folder.
   ```
   $a = (Get-Content "$env:USERPROFILE\Documents\Spixi\webview-store.id" -Raw).Trim(); $b = (Get-Content "$env:USERPROFILE\Documents\SpixiWalkWinstore\webview-store.id" -Raw).Trim(); "$(Test-Path "$env:LOCALAPPDATA\Spixi\WebView2\$a") $(Test-Path "$env:LOCALAPPDATA\Spixi\WebView2\$b")"
   ```
   You should see: **True True** (your test account's folder, and the second folder's own, in use at the delete, stays).

Result: Pass / Fail / N/A · note:

### W-13 — Back to the test account; clean-up  (`winstore` · switch: none)

Spixi is closed.

1. Run cfgOff.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }); if ($old.Count) { Set-Content $cfg $old } else { Remove-Item $cfg } }; Test-Path $cfg
   ```
   You should see: **False** or **True** (no error).
2. Run this line (Spixi closed). It puts back the native settings file that S-1 copied (W-3 and W-12 changed it).
   ```
   $c = "$env:USERPROFILE\Documents\Spixi-prefs-copy-winstore-S1.dat"; if (-not (Test-Path $c)) { throw 'no S-1 copy of the preferences file' }; $p = (Get-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-winstore.txt" -ErrorAction Stop | Select-Object -First 1); if (-not (Test-Path $p)) { throw 'the preferences file of S-1 is not there' }; Copy-Item $c $p -Force; 'put back'
   ```
   You should see: It prints **put back**.
3. Start Spixi with **Ctrl+F5**. If it asks the password: the TEST account's password. Open the chats list.
   You should see: Your test account; the chat of W-2 is **pinned**.
4. Check Developer mode, App lock and "Load pictures and GIFs" against the S-1 note. Close Spixi.
   You should see: They are as S-1 noted; Spixi is closed.
5. Optional clean-up: run this line. It removes the second data folder and ITS store folder only.
   ```
   $f = "$env:USERPROFILE\Documents\SpixiWalkWinstore"; if (Test-Path "$f\webview-store.id") { $id = (Get-Content "$f\webview-store.id" -Raw).Trim(); if ($id -match '^[0-9a-f]{32}$') { $w = "$env:LOCALAPPDATA\Spixi\WebView2\$id"; if (Test-Path $w) { Remove-Item -Recurse -Force $w } } }; if (Test-Path $f) { Remove-Item -Recurse -Force $f }; 'done'
   ```
   You should see: It prints **done**.

Result: Pass / Fail / N/A · note:

### W-GATE — For the gate (batch mediagate): the empty-store routes  (`winstore` · switch: none (information))

The routes of this build that give a page store with no spixi keys (each can read "Load pictures and GIFs" as ON until batch mediagate seeds it from C#): (1) the FIRST start with the switch ON — every existing user once (S-3); (2) a failed set-up ([WVSTORE] folder=failed (Type)) — the old store beside Spixi.exe, empty after a wipe of Spixi\bin or in a new install folder; (3) an id file that is lost or holds something that is not an id — a NEW id and an empty folder (the old folder stays under WebView2, out of reach; an id file that cannot be READ is route 2 for that run and keeps its id); (4) a second data folder (W-3), or a data folder copied to another PC — its own store; (5) the switch turned OFF (W-5: the old store) or back ON; (6) "Delete account" — the store in use loses its spixi keys (as before), the next account in that folder starts with none; (7) a Program Files install (a folder that is not writable) with the switch OFF, or with a failed set-up — WebView2 does not start there at all (no store, no page); (8) not proven reachable: a WebView whose WebView2 environment starts while Spixi starts another program (the default store beside Spixi.exe for that WebView). Not a route any more: a wipe of Spixi\bin (W-2).

1. Read the list above. Walk the gate of batch mediagate on the routes that its sheet names.
   You should see: P when read.

Result: Pass / Fail / N/A · note:
