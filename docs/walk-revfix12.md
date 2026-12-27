# Walk — revfix12 (a chat counts as read when you saw it)

The same cards are the private page "Spixi walk — revfix12" (https://claude.ai/artifact/94VKqPULCpMmDEgQyFBsTc; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

★ **NOT YET: this needs the build of the review fix train.** The branch is **`work/revfix12`**, a batch of a train. There is no build card here: the last batch of the train gives the ONE build. The first step of each card reads the build and says NEW or OLD.

New here: a message becomes "read" for the other side only when its chat was really on your screen. Photos that you chose and did not send go when you close the chat. No switch, no new text.

Only TEST accounts (L149): never your own account, **never Delete account**, never `adb uninstall`, never `pm clear`. ★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. The label texts are the English ones. **Two green ticks** under a message = the other side read it. Two grey ticks = it only arrived. All test accounts have **Read receipts** on (Account › **Security & privacy**).

Do each numbered step and compare it with the line "You should see". Then mark the card. At the end press **Copy results** and paste them in the main chat.

## Cards

### A-READ — A chat that you open is read, one that you skip is not  (`revfix12` · switch: none · the train's build)

The A52s has two contacts for this card: your Windows test account (chat **W**) and the test account of the Motorola (chat **M**).

1. The A52s is on the USB cable. Run this line. It reads the last Android build of this PC and compares it with the app that is on the phone (a copy of about one minute; nothing on the phone changes).
   ```
   $r = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\Release\net10.0-android"; $n = [bool](Get-ChildItem $r -Recurse -Filter Spixi.dll -ErrorAction SilentlyContinue | Where-Object { [Text.Encoding]::ASCII.GetString([IO.File]::ReadAllBytes($_.FullName)).Contains("clearSeenNotes") }); $p = "$(adb -d shell pm path com.ixilabs.spixi.dev | Select-String 'base.apk' | Select-Object -First 1)".Replace("package:", "").Trim(); $f = "$env:TEMP\spixi-rf12.apk"; if ($p) { adb -d pull $p $f | Out-Null }; $s = $p -and ((Get-FileHash $f).Hash -eq (Get-FileHash "$r\com.ixilabs.spixi.dev-Signed.apk").Hash); if (Test-Path $f) { Remove-Item $f }; if ($n -and $s) { "build=NEW" } else { "build=OLD: stop, do not mark the card (code=$n same=$s)" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not on the phone, so the card says nothing about it.
2. On the A52s open Spixi and stay on the list of chats. On Windows send **w1** to the A52s. On Windows, look at the message.
   You should see: On the A52s the chat W has a number (1) in the list. On Windows **w1** has no green ticks.
3. On the A52s open the chat W.
   You should see: The message **w1**, with the line for new messages above it. On Windows **w1** gets **two green ticks** within some seconds.
4. Go back to the list. Send **w2** and **w3** from Windows and **m1** from the Motorola. Wait until both chats have a number on the A52s.
   You should see: 2 at the chat W, 1 at the chat M.
5. On the A52s tap the chat W and at once, as fast as you can, tap the chat M. (Did the chat W show itself for a moment? Then it counts as read, and that is right. Go back, send again, try again.)
   You should see: Only the chat M opens. The Motorola gets two green ticks at **m1**. Windows gets NO green ticks at **w2** and **w3**. Back in the list the chat W still has its number.
6. Open the chat W.
   You should see: The line for new messages is above **w2**. **w2** and **w3** get two green ticks on Windows.

Result: Pass / Fail / N/A · note:

### A-LOCK — A notification under the app lock: read only after the unlock  (`revfix12` · switch: none · the train's build)

1. The A52s is on the USB cable. Run this line. It reads the last Android build of this PC and compares it with the app that is on the phone (a copy of about one minute; nothing on the phone changes).
   ```
   $r = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\Release\net10.0-android"; $n = [bool](Get-ChildItem $r -Recurse -Filter Spixi.dll -ErrorAction SilentlyContinue | Where-Object { [Text.Encoding]::ASCII.GetString([IO.File]::ReadAllBytes($_.FullName)).Contains("clearSeenNotes") }); $p = "$(adb -d shell pm path com.ixilabs.spixi.dev | Select-String 'base.apk' | Select-Object -First 1)".Replace("package:", "").Trim(); $f = "$env:TEMP\spixi-rf12.apk"; if ($p) { adb -d pull $p $f | Out-Null }; $s = $p -and ((Get-FileHash $f).Hash -eq (Get-FileHash "$r\com.ixilabs.spixi.dev-Signed.apk").Hash); if (Test-Path $f) { Remove-Item $f }; if ($n -and $s) { "build=NEW" } else { "build=OLD: stop, do not mark the card (code=$n same=$s)" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not on the phone, so the card says nothing about it.
2. On the A52s: Account › **Security & privacy** › **App lock**: turn it on. (Was it on already? Write that in the note.) Then close the settings.
   You should see: App lock is **On**.
3. Go to the Home screen (do not swipe Spixi away). Wait two minutes. From Windows send **n1** to the A52s.
   You should see: One notification from Spixi on the A52s.
4. Tap the notification. Do NOT unlock. Wait 30 seconds. Look at **n1** on Windows.
   You should see: The A52s shows only the lock of Spixi (the window of the phone for the fingerprint or the pattern can stand over it), no part of a chat. On Windows **n1** has NO green ticks.
5. Unlock.
   You should see: The chat with your Windows account opens within some seconds and shows **n1**. On Windows **n1** gets two green ticks within some seconds more.
6. Put App lock back as it was in step 2.
   You should see: The same state as in the note.

Result: Pass / Fail / N/A · note:

### A-PHOTO — Photos that you chose and did not send: close and open  (`revfix12` · switch: none · the train's build)

This card looks that nothing broke. The proof of the change is a test.

1. The A52s is on the USB cable. Run this line. It reads the last Android build of this PC and compares it with the app that is on the phone (a copy of about one minute; nothing on the phone changes).
   ```
   $r = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\Release\net10.0-android"; $n = [bool](Get-ChildItem $r -Recurse -Filter Spixi.dll -ErrorAction SilentlyContinue | Where-Object { [Text.Encoding]::ASCII.GetString([IO.File]::ReadAllBytes($_.FullName)).Contains("clearSeenNotes") }); $p = "$(adb -d shell pm path com.ixilabs.spixi.dev | Select-String 'base.apk' | Select-Object -First 1)".Replace("package:", "").Trim(); $f = "$env:TEMP\spixi-rf12.apk"; if ($p) { adb -d pull $p $f | Out-Null }; $s = $p -and ((Get-FileHash $f).Hash -eq (Get-FileHash "$r\com.ixilabs.spixi.dev-Signed.apk").Hash); if (Test-Path $f) { Remove-Item $f }; if ($n -and $s) { "build=NEW" } else { "build=OLD: stop, do not mark the card (code=$n same=$s)" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not on the phone, so the card says nothing about it.
2. On the A52s open the chat with your Windows account. Tap the ⊕ button beside the message field, choose two photos. Send them.
   You should see: Both photos are in the chat and arrive on Windows.
3. Choose two other photos in the same chat. Do NOT send them. Go back until you see the list of chats (the first Back closes the photos, the second one the chat). Then open the chat again.
   You should see: The two photos of step 2 are there. The two that you did not send are gone, and no empty tile stays.
4. Choose one of the photos of step 3 again and send it. At once, before it is done, go back to the list. Wait 20 seconds and open the chat.
   You should see: The photo is in the chat, and it arrives on Windows. Tap it: it opens.

Result: Pass / Fail / N/A · note:

### W-SMALL — Windows: photos, a group, a name with an emoji  (`revfix12` · switch: none · the train's build)

1. Run this line. It reads the build on this PC.
   ```
   $b = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64"; $fs = [IO.File]::Open("$b\Spixi.dll", "Open", "Read", "ReadWrite"); $m = New-Object IO.MemoryStream; $fs.CopyTo($m); $fs.Close(); if ([Text.Encoding]::ASCII.GetString($m.ToArray()).Contains("clearSeenNotes")) { "build=NEW" } else { "build=OLD: stop, do not mark the card" }
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop. The change is not in this build, so the card says nothing about it.
2. Press **Ctrl+F5**. Open the chat with the A52s. Send **s1** from the A52s to this open chat.
   You should see: **s1** is there at once, and the A52s gets two green ticks.
3. Click two other chats one after the other, slowly. Then open a group that you have and write one message.
   You should see: Each chat opens with its messages in the right pane. The group works as before.
4. On the Motorola: Account › the pencil beside your name › change the name to **Ana 👩‍👩‍👧 Test** (copy it from this line). Wait until Windows shows the new name.
   You should see: The name with the emoji in the list of Windows.
5. On Windows open that contact's page › **Remove contact** › confirm on the page. A question of Windows comes.
   You should see: The title **Remove Ana 👩‍👩‍👧 Test?**, with the emoji as one picture (or as its parts, as Windows draws it), no empty box and no missing letters. Click **Cancel**. The contact is still there.
6. Put the name on the Motorola back.
   You should see: The old name.

Result: Pass / Fail / N/A · note:

## Apple walk (later)

### I-SCAN — iPhone and Mac: the scanner still works, a photo still has its picture  (`revfix12` · Apple later · switch: none)

1. This card is right only for a build of the train on that device. Look at the branch in the terminal before you build: `git log --oneline -40 | grep "revfix12"`.
   You should see: At least one line.
2. On the iPhone: Contacts › **Add contact** › the scanner. Point it at the QR code of another test account.
   You should see: The picture of the camera, and the code is read. (The first time: the question of iOS for the camera.)
3. The same on the Mac (its scanner is another one; this step looks that nothing broke).
   You should see: The picture of the camera, and the code is read.
4. On each of the two: send a normal photo, and receive one.
   You should see: Both photos show their picture in the chat and open with a tap.
5. On the Mac: click the window of another app beside Spixi and wait 15 seconds.
   You should see: The window of Spixi still shows its page, not a plain cover. A plain cover: write in the note how long it stays.

Result: Pass / Fail / N/A · note:

## Harness proof (not a card)
- What goes at Delete account, at "delete all" and with a removed contact: **there is no card, because the test accounts stay.** Its proof is `scripts/csh/RevFix12Tests.cs` (the delete on real folders, with a link and with files beside it; a recording that is stopping at that moment) and `scripts/pins-revfix12/a-cs.mjs` r4–r7 (the call sites).
- A page that is closed while a room still waits for its information, one receipt for a row, a message for a hidden page, a chat that is closed right after the unlock: `RevFix12Tests`; the call sites r1 and r2.
- The cover of a paused app, the log lines, a picture that is too large: r8, r9, r12.
