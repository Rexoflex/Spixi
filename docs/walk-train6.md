# Walk — train 6 (renewkeys, pushoff)

The same cards are the page "Spixi walk — train 6" (one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

Merge train 6 (`work/train6` on `redesign/frontend`) joins two batches into ONE build and ONE walk: **renewkeys** — on the Add contact screen, the card "(name) is already in your contacts." has a second button **Add again** and the line "Use this when messages with (name) do not arrive."; Add again opens a NATIVE confirmation; after yes the chat history with that contact on THIS device is deleted, the contact is added again and ONE contact request goes out (a contact that had approved us answers by itself); a member of a group gets a plain message and nothing is deleted; switch: the Developer row flagAddAgain (ships ON); **pushoff** — on Android, when you turn "Instant delivery via OneSignal" Off, Spixi sends ONE unsubscribe call to OneSignal itself and keeps the proof; a phone that was Off before this build is repaired at its first start (no switch); item 2 of pushoff (the group avatar value) is a test only: it has no walk card. Each card names its batch and its switch, so a failed card can be answered by "switch off" (pushoff has no switch). Time: set-up about 15 minutes, A-PRE about 5, Windows about 60, the Android build about 25, the pushoff Android rows about 40, the renewkeys Android rows about 90, the put-back about 10 — about 4 hours (the Apple part is later).

Made from ONE row list (this file and the page "Spixi walk — train 6"), from the cards of `docs/walk-renewkeys.md` (21) and `docs/walk-pushoff.md` (11): every card keeps its id and its text, but for the changes that `docs/handoff-2026-12-13-train6.md` § 2 lists. The set-up of the train folds renewkeys S-COPY, S-NOTE, S-BRANCH, S-WIN, S-ACC, S-PAIR, S-ABUILD and pushoff S-BRANCH, T-ABUILD into ONE set-up on `work/train6` (S-COPY, S-NOTE, S-BRANCH, S-WIN, S-ACC, S-PAIR, T-ABUILD; S-ABUILD is folded into T-ABUILD) and adds one set-up card, T6-WINUP. 31 cards.

★ **L149 — your test account and its data stay.** The copies come FIRST (S-COPY), before A-PRE and before any build. **Never** Delete account on the TEST account, never `adb uninstall`, never `pm clear`, never `run-as`; every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The walk sends no IXI.

★ **Each "yes" of a renewkeys card deletes a REAL chat history on the device of the card.** On the A52s: the chat with your second account (R-YES), the chat with your daily account on the Motorola (R-LEGACY), and the chat of one contact whose request was never answered (R-PENDING; it holds only the request). On Windows (the second account): the chat with the A52s TEST account (R-HOST1). R-GROUP must delete NOTHING. The other side keeps its own copy of each chat. No other chat may go. S-NOTE asks you to agree to this list before any row.

★ **The native preferences are shared.** On Windows, App lock, Developer mode, the switches and the stored password are ONE set for every data folder (`preferences.dat` under local app data). So a restore or a start in the second data folder changes them for the Windows test account too: App lock can turn On, and the Windows test account asks for its password once after the walk. S-COPY copies that file; R-W-END puts it back.

**The order holds three dependencies.** (a) A-PRE runs on the OLD build (the switch On, then Off) BEFORE the Android install of the train: S-BRANCH says "do NOT install yet". (b) The data copies come FIRST (S-COPY, L149), before A-PRE and before any build; S-NOTE names which chat histories may go. (c) On Android the pushoff cards (A-BUILD … A-END) stand BEFORE the renewkeys cards: they send messages from the Motorola to the TEST account, and R-YES and R-LEGACY remove and add contacts of that account (R-LEGACY the Motorola's own contact).

**The accounts.** The **TEST account** lives on the Galaxy A52s (package `com.ixilabs.spixi.dev`): the Android rows act there. The **second account** is your second account on Windows, in its OWN data folder `Documents\SpixiWalkAddAgain` (the line `spixiUserFolder = SpixiWalkAddAgain` in `ixian.cfg`; S-ACC). The Windows test account (`Documents\Spixi`) is used by the pushoff card W-BUILD (before S-ACC) and by the starts of S-NOTE, S-WIN and R-W-END; no renewkeys row acts in it. The **Motorola** holds your daily account on the legacy store app: it only sends messages; NOTHING is installed or changed on it.

**Which screen is which host** (renewkeys): the A52s Contacts › Add contact › "Enter or paste a Spixi address" = host 2 (the form opens INSIDE the home screen); Windows with a WIDE window (the detail pane shows) › Add contact = host 1 (the separate page in the right column); Windows narrow = host 2 (walked on the A52s); a scanned contact QR code or the mini-app pick = host 1 (not walked here).

**Wi-Fi debugging and the cable.** Run `use-a52s.ps1` as you always do before the first adb line. Every line keeps `adb -d`. Two cards need the Galaxy A52s on the USB cable: T-ABUILD (the install) and A-OFFLINE (flight mode cuts adb over Wi-Fi). The pushoff cards run the main chat's script `pushoff-2.ps1`, which finds the phone by cable or by Wi-Fi debugging.

★ Windows = Visual Studio and **Ctrl+F5** (#1844 (1)), never `dotnet build` for a run (#663); after a close, **wait 5 seconds** before the next start. `adb install` does not start the app: open Spixi on the phone by hand (A-BUILD does it right after the install). An extract goes only to a file in `Claude outputs\_transfer\`; the card asks only for what it prints. A switch row acts at the NEXT start. In the native confirmation, wait 1 second before you tap **Add again** (a faster tap counts as Cancel and writes `[CONFIRM] removecontact fast`). One card is open at a time. Do each numbered step, compare with the line under it, tap the number to tick it. Then mark the card: it opens the next one. At the end press **Copy results** and paste them in the main chat.

No AUTO card and no plan file: the row addagain is in the closed list `NOT_AUTO` (it is not in the row table of the adb walk script).

**For the main chat, before the walk — the script `pushoff-2.ps1`** (in `Spixi\Claude outputs\_transfer\`, beside `pushoff-1.ps1`; made from it). It takes `-Card` (a name: `apre`, `abuild`, `arepair`, `aon`, `aoff`, `aoffline`) and `-Step`:
- `-Step clear`: find the A52s as `pushoff-1.ps1` does, `logcat -G 16M`, `logcat -c`, print `cleared`.
- `-Step count`: pull the log to `pushoff-2-CARD-count.txt` (CARD = the card name) and print ONE line: `unsub=` (lines with `push unsubscribe answer=`), `unsub2xx=` (lines with `push unsubscribe answer=2`), `answers=` (the numbers after `answer=`, in order, in square brackets), `unsubfail=` (lines with `push unsubscribe failed`), `owed=` (lines with `push unsubscribe owed, not sent`), `off=`, `offAtStart=`, `on=`, `applyfail=` (the four counts of `pushoff-1.ps1`). It does not clear the log.
- `-Step run`: the run of `pushoff-1.ps1` WITHOUT its step 1, its step 3 and its `logcat -c`: "Press Enter when Spixi is in the background" → 60 s → `am kill` of the background process (not a force-stop) → "send the message from the Motorola, then Enter" → 60 s → "Did a notification come? y / n" → the log to `pushoff-2-CARD.txt`, every line of it that holds `OneSignal` to `pushoff-2-CARD-onesignal.txt`, and ONE count line to `pushoff-2-CARD-result.txt`: the counts of `-Step count` plus `push=` (lines with `where=push`), `row=` (`push posted as a Spixi row`), `pause=`, `seen=`, `pidAfterKill=`, `pidAtEnd=`, `onesignal=` (the line count of the OneSignal file).

## 0 · Set-up

About 15 minutes. The copies FIRST (L149), then the notes and the branch work/train6. Do NOT build and do NOT install yet.

### S-COPY — Copy the data folders, the page stores and the native settings FIRST (Spixi closed)  (`train 6 set-up` · host: none · switch: none)

L149: your test account and its data stay. The copies stay on this PC. Never Delete account on the TEST account; the walk sends no IXI.

1. Close Spixi on Windows.
   You should see: Spixi is closed.
2. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-renewkeys-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-renewkeys-…** is in Documents.
3. Run this line. It copies the page stores (they are kept under local app data).
   ```
   $s = "$env:LOCALAPPDATA\Spixi\WebView2"; if (Test-Path $s) { Copy-Item -Recurse $s ("$env:USERPROFILE\Documents\Spixi-webview2-copy-renewkeys-" + (Get-Date -Format yyyyMMdd-HHmm)); 'copied' } else { 'none' }
   ```
   You should see: It prints **copied** (or **none**). No error.
4. Run this line. It copies the second data folder if it is there already (S-ACC copies it again after its first start).
   ```
   $d = "$env:USERPROFILE\Documents\SpixiWalkAddAgain"; if (Test-Path $d) { Copy-Item -Recurse $d ("$env:USERPROFILE\Documents\SpixiWalkAddAgain-copy-renewkeys-" + (Get-Date -Format yyyyMMdd-HHmm)); 'copied' } else { 'none yet' }
   ```
   You should see: It prints **copied** or **none yet**. No error.
5. Run this line. It copies the native settings file of Spixi (App lock, Developer mode, the switches; ONE file for every data folder) and keeps its path in a text file. R-W-END puts it back.
   ```
   $all = @(Get-ChildItem "$env:LOCALAPPDATA" -Filter preferences.dat -File -Recurse -Depth 3 -ErrorAction SilentlyContinue | Where-Object { try { [IO.File]::ReadAllText($_.FullName) -cmatch '"(lockenabled|devMode)"' } catch { $false } }); if ($all.Count -ne 1) { throw ("found " + $all.Count + " settings files, not 1: stop and ask in the main chat") }; $p = $all[0].FullName; Copy-Item $p "$env:USERPROFILE\Documents\Spixi-prefs-copy-renewkeys.dat" -Force; Set-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-renewkeys.txt" $p; $p
   ```
   You should see: It prints the path of ONE **preferences.dat**. An error "found … settings files, not 1": STOP the walk and ask in the main chat (S-ACC must not run without this copy).
6. On the A52s: Account › Backup › save the backup file.
   You should see: The backup file is saved. It holds the account. It may not hold the chat histories: treat a history that a row deletes as gone.

Result: Pass / Fail / N/A · note:

### S-NOTE — Note the settings; agree which chat histories may go  (`train 6 set-up` · host: none · switch: none)

A stored switch value acts only in Developer mode. R-W-END and R-A-END set the values back.

1. Start the Spixi you have now on Windows (**Ctrl+F5**, no wipe). Look for Account › Developer. Write in the note whether Developer mode is ON and whether App lock is On (Windows).
   You should see: The two Windows values are in the note.
2. If Account › Developer is not there, turn Developer mode on the way you always do (the 10 taps). Close Spixi.
   You should see: Account › Developer was there; Spixi is closed.
3. On the A52s: look for Account › Developer. Write in the note whether Developer mode is ON (A52s). If it is not there, turn it on the way you always do (the 10 taps).
   You should see: The A52s value is in the note; Account › Developer is there.
4. Read the list and agree to it. These chat histories may be deleted: on the A52s, the chat with your second account (Windows), the chat with your daily account (Motorola) and the chat of one contact whose request was never answered; on Windows (second account), the chat with the A52s TEST account. A chat on this list that holds something you want to keep: save it first (a screenshot), or mark its card N/A.
   You should see: You agree. Write "list agreed" in the note (and any card you will skip).

Result: Pass / Fail / N/A · note:

### S-BRANCH — Get the branch work/train6  (`train 6 set-up` · host: none · switch: none)

The train's branch: renewkeys, then pushoff, merged on the merge of train 5. Step 6 proves that the base, both batch heads and the new file of each batch are there. Do NOT build and do NOT install yet: the card A-PRE needs the build that is on the phone now.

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
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/train6
   ```
   You should see: **Switched to branch 'work/train6'** (or a new branch set up to track origin/work/train6).
4. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/train6
   ```
   You should see: The two hashes are **equal**.
6. Run the next line. It checks the base (the merge of train 5), the two batch heads and the new file of each batch.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git merge-base --is-ancestor 279e4c0b HEAD; $b = $LASTEXITCODE; git merge-base --is-ancestor dbe2f7990f87acafc8f19eeb79ffd25153a318a3 HEAD; $r = $LASTEXITCODE; git merge-base --is-ancestor 91b7905f7d58ff47c0cf48ab6da49f59567cf9e0 HEAD; $p = $LASTEXITCODE; "train5=" + ($b -eq 0) + " renewkeys=" + ($r -eq 0) + " pushoff=" + ($p -eq 0) + " addagain=" + (Test-Path "Spixi\Utils\SAddAgain.cs") + " pushunsub=" + (Test-Path "Spixi\Utils\PushUnsubRules.cs")
   ```
   You should see: **train5=True renewkeys=True pushoff=True addagain=True pushunsub=True**.
7. Run the next line. It checks that the script of the Android cards is there (the main chat makes it before the walk).
   ```
   "script=" + (Test-Path "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1")
   ```
   You should see: **script=True**. **False**: tell the main chat. Go on with A-PRE and the Windows cards; wait for the script before T-ABUILD (its step 3 and A-BUILD … A-OFFLINE run it).

Result: Pass / Fail / N/A · note:

## 1 · Android: the OLD build

About 5 minutes. A-PRE runs on the build that is on the phone now, BEFORE the Android install of the train.

### A-PRE — With the OLD build: the switch On, then Off  (`pushoff item 1` · switch: none)

This makes the state that the repair must fix: the build that is on the phone now (before this batch) turns the switch Off but its unsubscribe does not reach OneSignal. Do this BEFORE the new build is installed.

1. On the A52s: open Spixi (the build that is on the phone now). Account › Notifications. Write in the note the value of **Instant delivery via OneSignal** (On or Off).
   You should see: The note holds the value it had.
2. If the row is Off, turn it **On**. Stay on the page for 60 seconds.
   You should see: The row shows On.
3. Turn the row **Off**. Stay on the page for 30 seconds. Then go to Chats.
   You should see: The row shows Off. Under it the note starts "Off: nothing more is sent to OneSignal and this device is unsubscribed there."
4. Close Spixi: open the list of recent apps and swipe Spixi away.
   You should see: Spixi is not in the list of recent apps.

Result: Pass / Fail / N/A · note:

## 2 · Windows

About 60 minutes: the wipe and the Windows build (S-WIN), pushoff W-BUILD (the Windows test account), the second data folder and the pairing (S-ACC, S-PAIR; the A52s still runs its old build), then renewkeys R-BUILD-W and R-HOST1.

### S-WIN — The Windows build (wipe, then Ctrl+F5)  (`train 6 set-up` · host: none · switch: none)

C# and the html changed: wipe, then Ctrl+F5. Never dotnet build for Windows (#663). The wipe line deletes long paths too. It also deletes `ixian.cfg` (S-ACC writes it again). The page store is not in the build folder: the wipe does not touch it.

1. Close Visual Studio and Spixi. Run this line.
   ```
   $r = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { 'NOT wiped' } else { 'wiped' }
   ```
   You should see: It prints **wiped**. **NOT wiped**: close every Spixi and Visual Studio window and run it again.
2. Open SPIXI.sln, select the **Debug** configuration and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your Windows test account (no `ixian.cfg` yet). A build error: paste it in the main chat (the first compile of this C# — renewkeys: `AddAgainRules.cs`, `SAddAgain.cs`, `ContactNewPage.xaml.cs`, one line of `HomePage.xaml.cs`, the AddAgainFlags block of `SpixiFlags.cs`, one row of `SwitchRowRules.cs`; pushoff: `PushUnsubRules.cs`, `SNotificationPrefs.cs`; redesign-ci compiles the Windows side first on the pull request; the Android-only `SPushService.cs` of pushoff compiles first in T-ABUILD).
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### W-BUILD — The Windows build; the Notifications page is as before  (`pushoff item 1` · switch: none)

On Windows nothing of this batch runs (Windows has no push provider), but two of its files are compiled on every platform (the rule file and the stored marker): the train's card S-WIN is their first Windows compile by hand, and this card starts that build. `redesign-ci` compiles them first on the pull request.

1. Close Spixi. Open the solution in Visual Studio. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**.
   You should see: The build ends with no error and Spixi starts with your test account.
2. Open Account › Notifications.
   You should see: The page is as before. It has NO row "Instant delivery via OneSignal" (Windows never had it). The other rows show the values they had.
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### S-ACC — The second data folder with your second account  (`train 6 set-up` · host: none · switch: none)

From now on, every Windows start opens the folder `Documents\SpixiWalkAddAgain`, until R-W-END takes the line out. The native settings are shared (see the head): a restore here can turn App lock On for the Windows test account too, and it replaces the stored password. R-W-END puts the S-COPY copy back; the Windows test account then asks for its password once. Keep Spixi with your second account open on this PC only during the walk (close it on any other device that has it). Wait 5 seconds after every close before a start.

1. Spixi is closed. Run this line. It tells whether the second data folder is there.
   ```
   "folder=" + (Test-Path "$env:USERPROFILE\Documents\SpixiWalkAddAgain")
   ```
   You should see: **folder=True** (your second account is there already) or **folder=False** (step 3 restores it). Write it in the note.
2. Run cfgNew.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkAddAgain"); Get-Content $cfg
   ```
   You should see: It prints the file with the line **spixiUserFolder = SpixiWalkAddAgain**.
3. Wait 5 seconds. Press **Ctrl+F5**. With folder=False: the welcome screen shows; choose Restore, pick the backup file of your SECOND account, type its password. With folder=True: your second account opens (if it asks a password: the password of the second account).
   You should see: Your SECOND account opens (check its name in Account: it is not the Windows test account and not the TEST account of the A52s). Never Delete account here or anywhere in this walk.
4. Look for Account › Developer. If it is not there, turn Developer mode on the way you always do (the 10 taps). Write in the note whether a lock screen showed at the start.
   You should see: Account › Developer is there.
5. Close Spixi. Wait 5 seconds. Run this line. It copies the second data folder before any row deletes a history in it.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\SpixiWalkAddAgain" ("$env:USERPROFILE\Documents\SpixiWalkAddAgain-copy-renewkeys-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **SpixiWalkAddAgain-copy-renewkeys-…** is in Documents. No error.

Result: Pass / Fail / N/A · note:

### S-PAIR — The two accounts are contacts; a message each way  (`train 6 set-up` · host: none · switch: none)

The A52s still runs the build you have now (the train's build T-ABUILD comes after the Windows cards). R-YES and R-HOST1 need two approved contacts: each side answers the new request by itself only when it had approved the other.

1. Wait 5 seconds. Press **Ctrl+F5** (your second account opens). On Windows open Contacts: is the A52s TEST account there with its name? On the A52s open Contacts: is your second account there with its name (not an address, not "request sent")?
   You should see: Both are there with their names: go to step 4. Else: step 2.
2. Only when they are not contacts: on Windows open your own Spixi address (Account; the screen with the QR code). On the A52s: Contacts › Add contact › scan the QR code on the Windows screen. Send the request.
   You should see: The A52s shows the second account as "request sent".
3. On Windows: open the request of the A52s TEST account and accept it.
   You should see: Within 2 minutes both sides show the other contact with its name.
4. On the A52s: open the chat with your second account. Send "rk pair 1".
   You should see: "rk pair 1" shows on Windows.
5. On Windows: in the chat with the A52s, send "rk pair 2".
   You should see: "rk pair 2" shows on the A52s.
6. On the Motorola: send "rk pair 3" to the TEST account. Do nothing else on the Motorola.
   You should see: "rk pair 3" shows on the A52s in the chat with your daily account (with its name).
7. On the A52s: open Contacts › your second account › its contact page. Copy its address (tap the address or its Copy button). Check that the copy works (paste it once into any field and clear it again).
   You should see: The address copies. The rows paste addresses this way. It does not copy: write it in the note; then send the address from Windows as a message and copy it from the message on the A52s (long-press › Copy).
8. Close Spixi on Windows.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### R-BUILD-W — Windows: the row and the state line  (`renewkeys` · host: none · switch: flagAddAgain)

Only this build shows the new Developer row and writes `[FLAGS] addagain` at every start. Windows runs your second account (S-ACC). The line goes into a file; you give only the count.

1. SPIXI.sln is open (Debug, the Windows target; S-WIN). Wait 5 seconds. Press **Ctrl+F5**.
   You should see: Spixi starts with your SECOND account.
2. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The last row of the card is **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)**, and it is ON.
3. Run this line (Spixi may stay open). You may also read the line in Account › Developer › the log view.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-win-build.txt"; Copy-Item "$env:USERPROFILE\Documents\SpixiWalkAddAgain\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[FLAGS] addagain on=1").Count
   ```
   You should see: A number of **1 or more** (the line `[FLAGS] addagain on=1`). 0 = the old build: do S-WIN again.
4. Leave Spixi open on Windows, on Chats. R-HOST1 needs it next; T6-WINUP opens it again for the Android rows.
   You should see: Windows shows Chats of your second account.

Result: Pass / Fail / N/A · note:

### R-HOST1 — Windows, wide window: the Add contact page in the right column  (`renewkeys` · host 1 (Windows, wide) · switch: flagAddAgain ON)

The Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON (R-BUILD-W). ★ This card DELETES the chat with the A52s TEST account in your second account on Windows (S-NOTE list). The A52s keeps its copy. Keep Spixi open IN FRONT on the A52s: it answers by itself. Train 6: the A52s still runs the build from before the walk here (the answer to a request of an approved contact is Core's, the same in both builds; R-LEGACY proves it against the legacy app). If you let the A52s go to the background on battery and the answer comes only after you open Spixi there, write that in the note (Samsung can freeze a background app sooner).

1. On Windows (Spixi open; else wait 5 seconds and press **Ctrl+F5**): Contacts › the A52s TEST account › its contact page. Copy its address.
   You should see: The address is copied. (It does not copy: on the A52s send your own address as a message to the second account, and copy it from the message on Windows.)
2. Make the window WIDE (the detail pane on the right shows). Chats › open the chat with the A52s TEST account: it shows in the RIGHT column with its messages. Then press the new-chat button (**+**) › **Add contact**.
   You should see: The separate Add contact page opens in the RIGHT column over the chat (host 1), not inside the contacts list.
3. Paste the address.
   You should see: The card "(the name of the A52s TEST account) is already in your contacts." with **View contact** and **Add again**, and the line "Use this when messages with (the name) do not arrive."
4. Click **Add again**.
   You should see: The NATIVE confirmation: "Add (the name) again?", the text about the deleted history, the buttons **Add again** and **Cancel**. **Cancel has the focus** (its ring or accent).
5. Click **Cancel**.
   You should see: The dialog closes. The page and the card stay, usable. No error line.
6. Run this line (Spixi stays open).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-win-host1-no.txt"; Copy-Item "$env:USERPROFILE\Documents\SpixiWalkAddAgain\ixian.log" $f -Force; $m = @(Select-String -Path $f -Pattern '\[(CONFIRM\] removecontact|ADDAGAIN\])' | ForEach-Object { [regex]::Match($_.Line, '\[(CONFIRM|ADDAGAIN)\].*').Value }); "lines=" + $m.Count; $m | Select-Object -Last 3
   ```
   You should see: The LAST line is `[CONFIRM] removecontact cancel`, and no `[ADDAGAIN]` line is listed. Write the **lines=** number.
7. Click **Add again**. Wait 1 second. Click **Add again** in the dialog.
   You should see: The page closes. The right column does NOT show the old conversation with its messages (it is empty, or it shows the new chat with only the "request sent" note). In Contacts the A52s account shows its address as its name and the "request sent" look. Its chat on Windows is empty but for the "request sent" note.
8. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-win-host1-yes.txt"; Copy-Item "$env:USERPROFILE\Documents\SpixiWalkAddAgain\ixian.log" $f -Force; $m = @(Select-String -Path $f -Pattern '\[(CONFIRM\] removecontact|ADDAGAIN\])' | ForEach-Object { [regex]::Match($_.Line, '\[(CONFIRM|ADDAGAIN)\].*').Value }); "lines=" + $m.Count; $m | Select-Object -Last 3
   ```
   You should see: **lines=** the number of step 6 plus 2. The last two lines are `[CONFIRM] removecontact ok` and `[ADDAGAIN] sent`.
9. Look at the A52s (Spixi in front). Do not touch it. Wait up to 2 minutes.
   You should see: The A52s asks NOTHING: it answers by itself. On Windows the A52s account gets its name and its photo back.
10. On Windows: send "rk host1 1" to the A52s. On the A52s: send "rk host1 2" back.
    You should see: Each message shows on the other side.
11. Close Spixi on Windows.
    You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

## 3 · Android: the build

About 25 minutes. The A52s on the USB cable (the install). Do NOT open Spixi in this card: A-BUILD opens it after the install.

### T-ABUILD — The dev Release build of work/train6 on the phone (USB cable)  (`train 6 set-up` · switch: none)

The data stays (`adb -d install -r`). The first Android compile of this C# — renewkeys: `AddAgainRules.cs`, `SAddAgain.cs`, `ContactNewPage.xaml.cs`, one line of `HomePage.xaml.cs`; pushoff: `Spixi/Platforms/Android/SPushService.cs` (Android only), `Spixi/Meta/SNotificationPrefs.cs`, `Spixi/Utils/PushUnsubRules.cs`. Do not wipe `Spixi\bin\x64` (the Windows build and its `ixian.cfg`). Connect the A52s by the USB cable (the install). Do NOT open Spixi on the phone in this card: the next card A-BUILD opens it after the install (its first start sends the repair). The Galaxy A52s keeps about 4 minutes of log: each count line runs AT ONCE after its steps.

1. Close Visual Studio. Run this line (it wipes ONLY the Android build folder and `Spixi\obj`).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes. The build text goes into a file in the transfer folder.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\train6-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**. If not: the file train6-android-build.txt holds the text; write in the note which file the `CS` error names (a build error here is a bug of the train: stop the Android cards and tell the main chat).
3. Run this line. It empties the log of the phone.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card abuild -Step clear
   ```
   You should see: **cleared**.
4. Run this line. It installs the build; it does not start it.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.
5. Run this line.
   ```
   adb -d shell dumpsys package com.ixilabs.spixi.dev | findstr lastUpdateTime
   ```
   You should see: **lastUpdateTime=** with today's date and a time of the last minutes.

Result: Pass / Fail / N/A · note:

## 4 · Android rows: pushoff

About 40 minutes. pushoff first: these cards send messages from the Motorola to the TEST account, and the renewkeys cards later remove and add contacts of that account. A-OFFLINE needs the USB cable (flight mode cuts adb over Wi-Fi). Do the cards in this order: each card needs the state that the card before it left.

### A-BUILD — Is this the new build? The repair sends ONE unsubscribe at the first start  (`pushoff item 1` · switch: none)

Only this build writes the line `push unsubscribe answer=` (a developer build writes it; card T-ABUILD makes one). The phone is Off from card A-PRE and holds no proof yet, so the first start sends the one call. The number after `answer=` is the answer of OneSignal's server (200 to 299 = the proof).

1. The phone is online (Wi-Fi or mobile data). Open Spixi on the phone by hand. Unlock it if it asks. Stay on Chats for 30 seconds.
   You should see: Spixi opens with your test account.
2. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card abuild -Step count
   ```
   You should see: **unsub=1 unsub2xx=1**, **offAtStart=1** (or more: a push that came between the install and your opening can have started Spixi once before), **unsubfail=0** and **applyfail=0**. Write the whole line in the note. If `unsub=0`: wait 30 seconds and run the line again one time; `owed=1` with `unsub=0` means that Spixi found the unsubscribe owed but could not send it (the phone was offline, or the OneSignal SDK holds no subscription id): Fail, write the line. If `unsub2xx=0` with `unsub=1`: write the line; `answers=[404]` or `[410]` means that OneSignal has no such subscription (Spixi stores that as the proof too): mark this card Pass with the line in the note and go on, card A-REPAIR decides; any other number: Fail.
3. On the A52s: Account › Notifications.
   You should see: The row **Instant delivery via OneSignal** shows Off, with the same note as before.

Result: Pass / Fail / N/A · note:

### A-REPAIR — The phone that was Off before the new build gets no push  (`pushoff item 1` · switch: none)

The proof run of 2026-12-09 again, on the repaired phone. With no process of Spixi only a OneSignal push can show a notification, so `push=0` and no notification = OneSignal no longer addresses this phone.

1. Run this line. Follow its steps: press Home on the A52s when it asks; send the message **push off two** from the Motorola to the TEST account when it asks; do NOT open Spixi on the A52s; answer its question.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card arepair -Step run
   ```
   You should see: No notification comes on the A52s in the 60 seconds. The count line shows **push=0** and **row=0**, `seen=n`, and `pidAfterKill=[]`. Write the whole line in the note. (`unsub=1` from card A-BUILD may still show: the log was not emptied.)
2. Open Spixi on the A52s.
   You should see: The message "push off two" is in the chat (it came when you opened Spixi).

Result: Pass / Fail / N/A · note:

### A-ON — On again: a push arrives  (`pushoff item 1` · switch: none)

Turning the switch On gives the consent back and subscribes again. The proof is a push that starts Spixi when it has no process.

1. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aon -Step clear
   ```
   You should see: **cleared**.
2. On the A52s: Account › Notifications. Turn **Instant delivery via OneSignal** **On**. Stay on the page for 60 seconds (the OneSignal SDK sends its change some seconds after the switch). Then go to Chats.
   You should see: The row shows On.
3. Run this line. Follow its steps (Home; the message **push on one** from the Motorola; do not open Spixi; answer the question).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aon -Step run
   ```
   You should see: A notification of Spixi comes on the A52s within the 60 seconds. The count line shows **on=1**, **push=1** (or more), `seen=y`, **unsub=0**. Write the whole line in the note. If no push came: wait 2 minutes, do step 3 one more time with a new message, and write both lines.

Result: Pass / Fail / N/A · note:

### A-OFF — Off: the one unsubscribe, then no push  (`pushoff item 1` · switch: none)

The main card. The switch goes Off at run time; Spixi sends the one unsubscribe; then a message with no process of Spixi gives no push. The run also saves every OneSignal line of the log from the switch to the end, so that the main chat can read what the SDK did.

1. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aoff -Step clear
   ```
   You should see: **cleared**.
2. On the A52s: open Spixi. Account › Notifications. The row shows On (card A-ON). Turn **Instant delivery via OneSignal** **Off**. Stay on the page for 30 seconds. Then go to Chats.
   You should see: The row shows Off, with the note "Off: nothing more is sent to OneSignal and this device is unsubscribed there. New messages appear when you open Spixi. …".
3. Run this line. Follow its steps (Home; the message **push off three** from the Motorola; do not open Spixi; answer the question).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aoff -Step run
   ```
   You should see: No notification comes. The count line shows **off=1**, **unsub=1 unsub2xx=1**, **push=0**, **row=0**, `seen=n`, `unsubfail=0`, `applyfail=0`, and a number for `onesignal=`. Write the whole line in the note. Tell the main chat that `pushoff-2-aoff-onesignal.txt` is in _transfer.
4. Open Spixi on the A52s.
   You should see: The message "push off three" is in the chat.

Result: Pass / Fail / N/A · note:

### A-OFFLINE — Off in flight mode: the unsubscribe goes out when the phone is online again (USB cable)  (`pushoff item 1` · switch: none)

Connect the A52s by the USB cable for this card (flight mode cuts adb over Wi-Fi). While the phone is offline Spixi sends nothing and keeps the unsubscribe owed; it goes out when the phone is online again and Spixi runs.

1. On the A52s: Account › Notifications. Turn **Instant delivery via OneSignal** **On**. Stay on the page for 60 seconds.
   You should see: The row shows On.
2. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aoffline -Step clear
   ```
   You should see: **cleared**.
3. On the A52s: turn **flight mode On** (Wi-Fi must be off too). In Spixi turn **Instant delivery via OneSignal** **Off**. Wait 10 seconds. Then close Spixi: open the list of recent apps and swipe Spixi away.
   You should see: The row showed Off at once, with no error. Spixi is not in the list of recent apps.
4. Run this line (the phone is still in flight mode).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aoffline -Step count
   ```
   You should see: **off=1**, **owed=1** and **unsub=0** (owed, and nothing was sent while offline), `applyfail=0`. Write the line in the note.
5. Turn **flight mode Off**. Wait until the phone shows Wi-Fi or mobile data. Open Spixi. Stay on Chats for 30 seconds.
   You should see: Spixi opens with your test account.
6. Run this line. Follow its steps (Home; the message **push off four** from the Motorola; do not open Spixi; answer the question).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\_transfer\pushoff-2.ps1" -Card aoffline -Step run
   ```
   You should see: No notification comes. The count line shows **unsub2xx=1**, **push=0**, **row=0**, `seen=n`. (`unsub=` can be above 1 only if a try got no answer or an answer that is no proof; write the line.) Write the whole line in the note.

Result: Pass / Fail / N/A · note:

### A-END — The switch as it was before the walk  (`pushoff set-up` · switch: none)

1. On the A52s: open Spixi. Account › Notifications. Set **Instant delivery via OneSignal** to the value that the note of card A-PRE holds (On or Off).
   You should see: The row shows the value from before the walk.
2. If you set it On: stay on the page for 60 seconds.
   You should see: The row shows On.

Result: Pass / Fail / N/A · note:

## 5 · Android rows: renewkeys

About 90 minutes. Wi-Fi debugging is enough (run use-a52s.ps1 first). Spixi stays open IN FRONT on the A52s while a card waits for an answer. Windows stays open on Chats (T6-WINUP). Each count line runs AT ONCE after its steps (the A52s keeps about 4 minutes of log).

### T6-WINUP — Windows open on your second account for the Android rows  (`train 6 set-up` · host: none · switch: none)

The renewkeys Android rows need Spixi open on Windows with your second account: it answers the new requests by itself (R-YES) and receives the messages. T-ABUILD wiped `Spixi\obj`, so this Windows build takes a few minutes. `ixian.cfg` still names the second data folder (S-ACC).

1. Open SPIXI.sln (Debug, the Windows target). Wait 5 seconds. Press **Ctrl+F5**.
   You should see: Spixi starts with your SECOND account (check its name in Account).
2. Leave Spixi open on Windows, on Chats.
   You should see: Windows shows Chats of your second account.

Result: Pass / Fail / N/A · note:

### R-BUILD-A — A52s: the row and the state line  (`renewkeys` · host: none · switch: flagAddAgain)

1. On the A52s open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The last row of the card is **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)**, and it is ON.
2. Run this line. It stops Spixi and empties the log.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: It ends without an error.
3. Open Spixi by hand. Wait until Chats shows. Then run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-android-build.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[FLAGS] addagain on=1").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] addagain on=1`). 0 = the old build: do T-ABUILD again, then come back to this card (step 2).

Result: Pass / Fail / N/A · note:

### R-CARD-A — The card of a contact with a name: two buttons and the line  (`renewkeys` · host 2 (A52s) · switch: flagAddAgain ON)

The Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON. This card only looks: it taps no Add again.

1. On the A52s: copy the address of your second account (Contacts › your second account › its contact page › copy the address, as S-PAIR step 7).
   You should see: The address is copied.
2. Go back to Contacts. Tap Add contact › "Enter or paste a Spixi address". Paste the address.
   You should see: The form opens inside the home screen (host 2). The card says "**(the name of your second account) is already in your contacts.**", with two buttons **View contact** and **Add again**, and under them the line "**Use this when messages with (the name) do not arrive.**"
3. Tap **View contact**.
   You should see: The contact page of your second account opens. Go back to the form (or to Contacts).

Result: Pass / Fail / N/A · note:

### R-CARD-NONAME — The card of a contact with no name: the short address  (`renewkeys` · host 2 (A52s) · switch: flagAddAgain ON)

The Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON. A contact with no name shows its address as its name, for example one whose request was never answered. R-PENDING uses the same contact. The phone has none: mark N/A and write "none on the phone"; the harness proves it (`AddAgainRulesTests`, the dialogName rows) and the pin `pins-renewkeys/a-card`. This card only looks.

1. On the A52s open Contacts. Look for a contact whose name is its address (or that shows "request sent").
   You should see: There is one: write "found" in the note. None: mark N/A.
2. Open its contact page. Copy its address.
   You should see: The address is copied.
3. Contacts › Add contact › "Enter or paste a Spixi address". Paste the address.
   You should see: The card says "**(short address) is already in your contacts.**": the short address is the first 6 characters, "…", and the last 6 characters. Two buttons **View contact** and **Add again**; the line "Use this when messages with (short address) do not arrive."
4. Go back to Contacts. Do not tap Add again.
   You should see: Nothing changed.

Result: Pass / Fail / N/A · note:

### R-NO — Add again, then Cancel: nothing changes  (`renewkeys` · host 2 (A52s) · switch: flagAddAgain ON)

The Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON. Cancel must change nothing and show no error line.

1. Run this line. It empties the log.
   ```
   adb -d logcat -c
   ```
   You should see: It ends without an error.
2. On the A52s: Contacts › Add contact › "Enter or paste a Spixi address". Paste the address of your second account (copy it again as in R-CARD-A if needed). Tap **Add again**.
   You should see: A NATIVE confirmation (a system dialog, not a sheet in the page). Title "**Add (the name) again?**". Text "**The chat history with (the name) on this device is deleted. Spixi then sends a new contact request.**" Buttons **Add again** and **Cancel**.
3. Tap **Cancel**.
   You should see: The dialog closes. The card is still there and usable (both buttons). No error line shows.
4. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-a-no.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $m = @(Select-String -Path $f -Pattern '\[(CONFIRM\] removecontact|ADDAGAIN\])' | ForEach-Object { [regex]::Match($_.Line, '\[(CONFIRM|ADDAGAIN)\].*').Value }); "lines=" + $m.Count; $m
   ```
   You should see: **lines=1** and the line `[CONFIRM] removecontact cancel`. NO `[ADDAGAIN]` line.
5. Go back. Open the chat with your second account. Open Contacts.
   You should see: The chat holds its messages as before ("rk pair 1", "rk pair 2"). The contact keeps its name.

Result: Pass / Fail / N/A · note:

### R-YES — Add again, then Add again: the history goes, ONE request, the other side answers  (`renewkeys` · host 2 (A52s) · switch: flagAddAgain ON)

The Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON. ★ This card DELETES the chat with your second account on the A52s (S-NOTE list). Windows keeps its own copy. Windows is open on Chats (T6-WINUP).

1. Run this line. It empties the log.
   ```
   adb -d logcat -c
   ```
   You should see: It ends without an error.
2. On the A52s: Contacts › Add contact › "Enter or paste a Spixi address". Paste the address of your second account. Tap **Add again**.
   You should see: The native confirmation of R-NO step 2.
3. Wait 1 second. Tap **Add again** in the dialog.
   You should see: The form closes (or shows that the request is sent). In Contacts your second account shows its address as its name and the "request sent" look. Its chat is empty but for the "request sent" note.
4. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-a-yes.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $m = @(Select-String -Path $f -Pattern '\[(CONFIRM\] removecontact|ADDAGAIN\])' | ForEach-Object { [regex]::Match($_.Line, '\[(CONFIRM|ADDAGAIN)\].*').Value }); "lines=" + $m.Count; $m
   ```
   You should see: **lines=2**: `[CONFIRM] removecontact ok` and `[ADDAGAIN] sent` (ONE request went out). `[CONFIRM] removecontact fast`: the tap was too quick; do steps 2 and 3 again.
5. Look at Windows. Do not touch it. Wait up to 2 minutes.
   You should see: Windows asks NOTHING (no request question, no new request row): it answers by itself. Its chat with the A52s still holds its messages.
6. On the A52s keep Spixi open in front. Wait up to 2 minutes.
   You should see: Your second account gets its name and its photo back. The "request sent" look goes.
7. On the A52s: open the chat with your second account. Send "rk yes 1".
   You should see: "rk yes 1" shows on Windows.
8. On Windows: send "rk yes 2" to the A52s.
   You should see: "rk yes 2" shows on the A52s.

Result: Pass / Fail / N/A · note:

### R-LEGACY — Add again against the daily account on the Motorola (the legacy app)  (`renewkeys` · host 2 (A52s) · switch: flagAddAgain ON)

The Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON. ★ This card DELETES the chat with your daily account on the A52s (S-NOTE list). On the Motorola you only send a message back: nothing else is done there (no tap on a request, no setting, no install). The Motorola waits on battery, maybe with Spixi in the background: a phone can freeze a background app (Samsung sooner than others). If the answer comes only after you open Spixi on the Motorola, write that in the note.

1. On the A52s: copy the address of your daily account (Contacts › your daily account › its contact page › copy the address). Run this line. It empties the log.
   ```
   adb -d logcat -c
   ```
   You should see: The address is copied; the line ends without an error.
2. On the A52s: Contacts › Add contact › "Enter or paste a Spixi address". Paste the address.
   You should see: The card "(the name of your daily account) is already in your contacts." with **View contact** and **Add again** and the line under them.
3. Tap **Add again**. Wait 1 second. Tap **Add again** in the dialog.
   You should see: The dialog named your daily account. Then the form closes; the contact shows its address as its name and the "request sent" look; its chat is empty but for the "request sent" note.
4. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-a-legacy.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $m = @(Select-String -Path $f -Pattern '\[(CONFIRM\] removecontact|ADDAGAIN\])' | ForEach-Object { [regex]::Match($_.Line, '\[(CONFIRM|ADDAGAIN)\].*').Value }); "lines=" + $m.Count; $m
   ```
   You should see: **lines=2**: `[CONFIRM] removecontact ok` and `[ADDAGAIN] sent`.
5. On the A52s keep Spixi open in front. Wait up to 3 minutes. If nothing comes: open Spixi on the Motorola (only open it) and wait 1 more minute.
   You should see: The contact gets its name and photo back. The Motorola shows NO request question. If the Motorola shows a request question: do NOT tap it; write it in the note; mark Fail; tell the main chat.
6. On the A52s: send "rk legacy 1" to your daily account.
   You should see: "rk legacy 1" shows on the Motorola.
7. On the Motorola: send "rk legacy 2" back. Nothing else.
   You should see: "rk legacy 2" shows on the A52s.

Result: Pass / Fail / N/A · note:

### R-PENDING — A contact whose request was never accepted: Add again sends ONE new request  (`renewkeys` · host 2 (A52s) · switch: flagAddAgain ON)

The Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON. The contact of R-CARD-NONAME (a request we sent, never answered). ★ Its chat (only the request) is deleted (S-NOTE list). No such contact: mark N/A; the harness proves the row (`AddAgainRulesTests`: a sent request that is not answered is offered; a received request is not) and the pin `pins-renewkeys/a-card`.

1. Run this line. It empties the log.
   ```
   adb -d logcat -c
   ```
   You should see: It ends without an error.
2. On the A52s: copy the address of that contact (its contact page). Contacts › Add contact › "Enter or paste a Spixi address". Paste it.
   You should see: The card with **View contact** and **Add again** (the button shows for this contact too).
3. Tap **Add again**. Wait 1 second. Tap **Add again** in the dialog.
   You should see: The dialog named the short address (6 … 6). Then the form closes. The contact is there again with the "request sent" look.
4. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-a-pending.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $m = @(Select-String -Path $f -Pattern '\[(CONFIRM\] removecontact|ADDAGAIN\])' | ForEach-Object { [regex]::Match($_.Line, '\[(CONFIRM|ADDAGAIN)\].*').Value }); "lines=" + $m.Count; $m
   ```
   You should see: **lines=2**: `[CONFIRM] removecontact ok` and `[ADDAGAIN] sent` (ONE new request).
5. Open Contacts.
   You should see: The contact shows ONCE (no second row).

Result: Pass / Fail / N/A · note:

### R-GROUP — A contact in a group: the plain message, and NOTHING is deleted  (`renewkeys` · host 2 (A52s) · switch: flagAddAgain ON)

The Developer row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON. A test group with your second account as its member. Core refuses to remove a member of a group, so nothing may change. A Fail here can delete the chat with your second account (it is on the S-NOTE list): write what you see.

1. On the A52s: Chats › the new-chat button › **Create group**. Select your second account. Tap the ✓ in the top bar. Name the group "rk group test". Create it.
   You should see: The group "rk group test" shows in Chats. On Windows an invite or the group may show: do nothing there yet.
2. Run this line. It empties the log.
   ```
   adb -d logcat -c
   ```
   You should see: It ends without an error.
3. Contacts › Add contact › "Enter or paste a Spixi address". Paste the address of your second account. Tap **Add again**. Wait 1 second. Tap **Add again** in the dialog.
   You should see: A plain message: "**(the name) is in a group. Leave the group before you add this contact again.**" with OK. Tap OK. Under the address the same sentence shows as a red line; the row "(the name) is already in your contacts." stays; the Add again row is gone; **Send request** stays grey (it cannot be tapped).
4. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-a-group.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; $m = @(Select-String -Path $f -Pattern '\[(CONFIRM\] removecontact|ADDAGAIN\])' | ForEach-Object { [regex]::Match($_.Line, '\[(CONFIRM|ADDAGAIN)\].*').Value }); "lines=" + $m.Count; $m
   ```
   You should see: **lines=2**: `[CONFIRM] removecontact ok` and `[ADDAGAIN] group`. NO `[ADDAGAIN] sent`.
5. Go back. Open the chat with your second account. Open Contacts.
   You should see: The chat still holds "rk yes 1" and "rk yes 2". The contact keeps its name (no "request sent").
6. Open the group "rk group test" › its info › **Leave group** (or Delete). Confirm.
   You should see: The group is gone from Chats.
7. On Windows: if the group or its invite shows, leave the group there too (its info › Leave group), or decline the invite.
   You should see: No test group is left on either side.

Result: Pass / Fail / N/A · note:

### R-OFF — The row OFF: the card shows only View contact; then ON again  (`renewkeys` · host 2 (A52s) · switch: flagAddAgain (this card turns it OFF and back ON))

The switch is read once per start; the state line is written at every start. A stored 0 acts only in Developer mode (S-NOTE). Each count line runs AT ONCE after its steps.

1. On the A52s open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** **OFF**.
   You should see: The row shows OFF.
2. Run this line. It stops Spixi and empties the log. Then open Spixi by hand and wait until Chats shows.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: Spixi opens on Chats.
3. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-android-off.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[FLAGS] addagain on=0").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] addagain on=0`).
4. Contacts › Add contact › "Enter or paste a Spixi address". Paste the address of your second account.
   You should see: The card "(the name) is already in your contacts." with ONLY **View contact**. No Add again button and no line "Use this when…".
5. Go back. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** **ON**. Run this line. Then open Spixi by hand and wait until Chats shows.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: The row showed ON; Spixi opens on Chats.
6. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\renewkeys-android-on.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[FLAGS] addagain on=1").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] addagain on=1`).

Result: Pass / Fail / N/A · note:

## 6 · Put back

About 10 minutes. pushoff put its switch back in A-END.

### R-W-END — Windows as before: the second data folder line out, the native settings back  (`renewkeys set-up` · host: none · switch: flagAddAgain (check ON))

The folder `Documents\SpixiWalkAddAgain` and its copies STAY (your second account). Only the `ixian.cfg` line goes, and the S-COPY copy of the native settings comes back.

1. Close Spixi on Windows. Wait 5 seconds. Run cfgOff.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }); if ($old.Count) { Set-Content $cfg $old } else { Remove-Item $cfg } }; Test-Path $cfg
   ```
   You should see: **False** when the file is gone, **True** when other lines stay (no error).
2. Run this line (Spixi closed). It puts back the native settings file that S-COPY copied.
   ```
   $c = "$env:USERPROFILE\Documents\Spixi-prefs-copy-renewkeys.dat"; if (-not (Test-Path $c)) { throw 'no S-COPY copy of the preferences file' }; $p = (Get-Content "$env:USERPROFILE\Documents\Spixi-prefs-path-renewkeys.txt" -ErrorAction Stop | Select-Object -First 1); if (-not (Test-Path $p)) { throw 'the preferences file of S-COPY is not there' }; Copy-Item $c $p -Force; 'put back'
   ```
   You should see: It prints **put back**.
3. Wait 5 seconds. Press **Ctrl+F5**. If it asks a password: the password of the Windows TEST account (it asks once, because the stored password is shared).
   You should see: Your Windows test account opens with its chats.
4. Check App lock and Developer mode against the S-NOTE note (Windows). If Developer mode is On: Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: Both as S-NOTE noted. With Developer mode On: the row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON.
5. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### R-A-END — A52s as before: the row ON, Developer mode as noted  (`renewkeys set-up` · host: none · switch: flagAddAgain (check ON))

1. On the A52s open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The row **Add contact: "Add again" on the already-in-your-contacts card (delete + add after a native confirmation) — flagAddAgain (next start)** is ON.
2. Developer mode as S-NOTE noted (A52s): if it was Off, turn it off the way you always do.
   You should see: The settings are as before the walk.

Result: Pass / Fail / N/A · note:

## 7 · Apple walk (later)

Not today.

### I-1 — iPhone: the same Off run, later  (`pushoff item 1` · switch: none)

No code of this batch runs on the iPhone and its push code is not changed (`Spixi/Platforms/iOS/SPushService.cs`: Off calls `OptOut()` on a live SDK and withdraws no consent). The Apple walk does the run of card A-OFF on the iPhone once: the switch Off, Spixi swiped away, a message from another phone, 60 seconds → no notification. If a notification comes, the iPhone needs its own fix.

1. Not now: mark this card N/A with the note "Apple later".
   You should see: —

Result: Pass / Fail / N/A · note:

### R-APPLE — iPhone and Mac: later  (`renewkeys` · host 1 and host 2 · switch: flagAddAgain)

The Apple walk checks: the card with both buttons and the line (iPhone: host 2; Mac wide window: host 1), the native confirmation (Cancel changes nothing), one "yes" against a contact on the S-NOTE kind of list, and the row OFF / ON with `[FLAGS] addagain on=0` / `on=1`. Apple later: mark N/A today.

Result: Pass / Fail / N/A · note:
