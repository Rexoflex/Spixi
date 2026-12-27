# Walk — syncfix (a payment's proof is looked for in the right block first; the app closes in the right order)

The same cards are the private page "Spixi walk — syncfix" (https://claude.ai/artifact/2GfaQGDvVy9TzFk2Uoe93d; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

★ **NOT YET: this needs the build of the review fix train.** The branch is **`work/syncfix`**, a batch of a train. There is no build card here: the last batch of the train gives the ONE build.

New here: (1) when the app catches up with the network, it looks for the proof of each payment in the block that the network names, not some blocks earlier. A wallet with many payments syncs faster. You see no new text. (2) When the app closes, it first ends the work on the network's packets and then closes its files. Switch: **flagProofStart** (ON); (2) has no switch.

Only TEST accounts (L149): never your own account, never Delete account, never `adb uninstall`, never `pm clear`. ★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. The label texts are the English ones.

Do the cards in this order. Do each numbered step and compare it with the line "You should see". Then mark the card. At the end press **Copy results** and paste them in the main chat.

## Cards

### S-PAY — Windows and Android: a payment is confirmed as before  (`syncfix` · switch: flagProofStart ON)

You need the Windows test account and the A52s test account, each with some IXI, and each a contact of the other.

1. Close Spixi on Windows. Press **Ctrl+F5**. When the chats show, run this line. It reads the log file of this start.
   ```
   $f = "$env:TEMP\syncfix-win.txt"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; "switch=" + (Select-String -Path $f -SimpleMatch "[FLAGS] proofstart on=1").Count
   ```
   You should see: **switch=1** or more. **switch=0** = an old build: stop.
2. On Windows open the chat with the A52s. Send **0.1 IXI** and confirm it.
   You should see: The payment in the chat on both devices. After some minutes the payment shows **Completed** in both chats.
3. On the A52s open the chat with the Windows account. Send **0.1 IXI** and confirm it.
   You should see: The same: **Completed** in both chats after some minutes.
4. Close Spixi on both devices. Open it again on both. Open the Wallet tab.
   You should see: Both payments are in the list. Tap each: it says **Confirmed**, not **Pending**.

Result: Pass / Fail / N/A · note:

### S-CLOSE — Windows: close the app in the middle of a sync, ten times  (`syncfix` · switch: none for the close)

A copy of the test account syncs from the start in its own data folder. You need the password of the Windows test account.

1. On Windows open the Wallet tab of the test account. Write in the note how many payments the list shows for the last weeks, and the date of the oldest of them that you count.
   You should see: The list of payments.
2. Account › **Backup**. Save the backup in Documents with the name **syncfix-B1**. Then close Spixi.
   You should see: The backup is saved.
3. Wait 5 seconds. Run this line. It copies the native settings file and sets a new data folder.
   ```
   $d = "$env:USERPROFILE\Documents"; if ((Test-Path "$d\Spixi-prefs-copy-syncfix.dat") -or (Test-Path "$d\SpixiWalkSyncFix")) { throw "this card was started before: stop here and tell the main chat" }; $all = @(Get-ChildItem "$env:LOCALAPPDATA" -Filter preferences.dat -File -Recurse -Depth 3 -ErrorAction SilentlyContinue | Where-Object { try { [IO.File]::ReadAllText($_.FullName) -cmatch '"(lockenabled|devMode)"' } catch { $false } }); if ($all.Count -ne 1) { throw ("found " + $all.Count + " settings files, not 1: stop and tell the main chat") }; Copy-Item $all[0].FullName "$d\Spixi-prefs-copy-syncfix.dat" -ErrorAction Stop; Set-Content "$d\Spixi-prefs-path-syncfix.txt" $all[0].FullName; $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkSyncFix"); Get-Content $cfg
   ```
   You should see: The line **spixiUserFolder = SpixiWalkSyncFix**, and no red text.
4. Press **Ctrl+F5**. Choose **Restore existing account**, pick the file **syncfix-B1**, type its password. Turn **App lock** off if it is on (Account). Open the Wallet tab.
   You should see: The account opens. The Wallet tab says that the app is checking for your transactions.
5. While it says so: close the window with the **X**. Wait until Spixi is gone (some seconds). Press **Ctrl+F5**. Do this **ten times**, each time after about 10 to 30 seconds.
   You should see: Each time the window closes within some seconds, and at the next start the check goes on; it does not begin again.
6. Leave Spixi open until the Wallet tab says no more that it is checking.
   You should see: The list has the same payments as in step 1 for the same weeks. None is missing. (A payment that is older than the start of the check is not there: that is as before.)
7. Put back: close Spixi. Wait 5 seconds. Run this line, then press **Ctrl+F5**. The folder SpixiWalkSyncFix and the file syncfix-B1 stay.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }); if ($old.Count) { Set-Content $cfg $old } else { Remove-Item $cfg } }; $d = "$env:USERPROFILE\Documents"; $p = Get-Content "$d\Spixi-prefs-path-syncfix.txt" -ErrorAction Stop | Select-Object -First 1; Copy-Item "$d\Spixi-prefs-copy-syncfix.dat" $p -Force -ErrorAction Stop; Rename-Item "$d\Spixi-prefs-copy-syncfix.dat" ("Spixi-prefs-copy-syncfix-used-" + (Get-Date -Format yyyyMMdd-HHmmss) + ".dat"); "put back"
   ```
   You should see: **put back**. Your Windows test account opens. It can ask for its password once.

Result: Pass / Fail / N/A · note:

### S-OFF — Windows: with the switch OFF everything is as before  (`syncfix` · switch: flagProofStart OFF, then ON)

The switch has no row on the Developer screen (this batch changes no page), so a line sets it. Developer mode must be **On** (Account › Developer is there).

1. Close Spixi. Wait 5 seconds. Run this line. It writes the switch into the native settings file.
   ```
   $all = @(Get-ChildItem "$env:LOCALAPPDATA" -Filter preferences.dat -File -Recurse -Depth 3 -ErrorAction SilentlyContinue | Where-Object { try { [IO.File]::ReadAllText($_.FullName) -cmatch '"(lockenabled|devMode)"' } catch { $false } }); if ($all.Count -ne 1) { throw ("found " + $all.Count + " settings files, not 1: stop and tell the main chat") }; $p = $all[0].FullName; $t = [IO.File]::ReadAllText($p); if ($t -cmatch '"flagProofStart"') { throw "the switch is set already: stop and tell the main chat" }; if ($t -cnotmatch '"devMode":"True"') { throw "Developer mode is off: turn it on, close Spixi, run this line again" }; [IO.File]::WriteAllText($p, ($t -creplace '"devMode":"True"', '"devMode":"True","flagProofStart":"0"')); "off"
   ```
   You should see: **off**. Red text: stop and copy it into the note.
2. Press **Ctrl+F5**. When the chats show, run this line.
   ```
   $f = "$env:TEMP\syncfix-win.txt"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[FLAGS] proofstart" | Select-Object -Last 1).Line
   ```
   You should see: A line that ends with **[FLAGS] proofstart on=0**.
3. From the A52s send **0.1 IXI** to the Windows account.
   You should see: After some minutes **Completed** in both chats, as in S-PAY.
4. Close Spixi. Wait 5 seconds. Run this line. It takes the switch out again.
   ```
   $all = @(Get-ChildItem "$env:LOCALAPPDATA" -Filter preferences.dat -File -Recurse -Depth 3 -ErrorAction SilentlyContinue | Where-Object { try { [IO.File]::ReadAllText($_.FullName) -cmatch '"flagProofStart"' } catch { $false } }); if ($all.Count -ne 1) { throw ("found " + $all.Count + " files: stop and tell the main chat") }; $p = $all[0].FullName; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -creplace '"flagProofStart":"[^"]*",?', '' -creplace ',\}', '}')); if ([IO.File]::ReadAllText($p) -cmatch 'flagProofStart') { "NOT out" } else { "on again" }
   ```
   You should see: **on again**.
5. Press **Ctrl+F5**. Run the line of step 2.
   You should see: **[FLAGS] proofstart on=1**.

Result: Pass / Fail / N/A · note:

### T-LARGE — Only the tester with the large wallet: how fast is the sync now?  (`syncfix` · switch: flagProofStart ON)

Send these steps to the tester together with the new version. Nobody else can do this card.

1. Install the new version over the old one. Do not delete the account. Stay on a stable Wi-Fi, and turn a VPN off if that is possible.
   You should see: The account opens with its chats.
2. Open the Wallet tab. Keep Spixi open on the screen for **30 minutes**, with the phone on the charger.
   You should see: The percentage goes up while you watch.
3. Account › Developer › **Send log**. Send the zip file to us. (No Developer row: tap the Spixi logo at the top of Chats ten times, fast.)
   You should see: A file with the name **spixi-log.zip**.
4. (For us.) Give the zip to the main chat. It counts, over 20 minutes with no change of the network: the headers in the lines "Processed … block headers in" for each minute, the lines "Proof start: … at the named block, … one step back", and payments that end as "expired". It compares them with the first log of the same wallet.
   You should see: Clearly more headers for each minute than before (in the test on a computer: about 5 times). Hardly any "one step back". The numbers go into the note.

Result: Pass / Fail / N/A · note:

## Apple walk (later)

### I-CLOSE — iPhone: swipe the app away in the middle of a sync  (`syncfix` · switch: none · Apple later)

1. Restore a test account that has payments on the iPhone. Open the Wallet tab.
   You should see: The Wallet tab says that the app is checking for your transactions.
2. While it says so: swipe Spixi away from the list of open apps. Open it again. Do this ten times, each time after about 10 to 30 seconds.
   You should see: Spixi opens each time, and the check goes on; it does not begin again.
3. Leave Spixi open until the check is done.
   You should see: The same payments as on the other device with this account.

Result: Pass / Fail / N/A · note:

## Harness proof (not a card)
- **Wrong numbers, a lost answer, a header that is refused, the close at any moment**: `scripts/pins-syncfix/sync-run.mjs` runs the real Ixian-Core, the real handlers and the real `Node.stop()` against a stand-in node.
- **Two threads and the one step back**: `scripts/csh/ProofStartTests.cs`.
- **The switch OFF is the old text**: pin n2 of `scripts/pins-syncfix/a-cs.mjs`.
