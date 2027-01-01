# Walk — train 15 (feefix, lean3, lean1, lastpolish, lean4)

★ **NOT YET: this needs the build of lean4.** The main chat says when the compile of `work/lean4` is green.

12 cards in 5 parts, about 52 minutes of your time. The Android build runs alone while you do Part 2. You can stop after each part. Part 6 is a spare part: a measurement, about 12 minutes, not counted.

- **Only TEST accounts,** never your own account. The Motorola holds your own account: there you put the new build on, look, and change the theme for a moment.
- ★ **Two cards SEND IXI: FEE and PAYREQ2.** Each sends 0.01 IXI from Windows to the A52s, between your two test accounts. The fees of the network come on top: up to 0.03 IXI for each payment. The Windows account needs at least 0.1 IXI. No other card sends IXI: there, never press **Pay** and never press **Confirm & send**.
- **Never Delete account on a test account.** Never `adb uninstall`, never `pm clear`, never "Force stop". Only the second copy SpixiProbe goes, by hand, at the end of the card DECLINED.
- The Windows build is a step of the script. **No Visual Studio, no Ctrl+F5.** Each later start of Spixi on Windows is the line with `-Step start` (the whole line is in step 5 of S-WIN): Spixi reads a settings file from its working folder.
- Windows and the A52s are contacts of each other. Spixi is set to **English** on every device.
- Run `use-a52s.ps1` as you always do before the first `adb` line. Connect only one phone by USB.
- The voice for blind people on the phone (TalkBack, VoiceOver) stays OFF: no card needs it.
- A window "of Windows" or "of the phone" is a window of the system: its words are not the words of Spixi.
- On a computer you click where a phone step says "tap".

## Part 1 · One set-up — about 10 minutes; the Android build runs alone while you do Part 2

### S-WIN — The copy, the branch and the Windows build  (new: copy, branch, build · about 6 minutes)

You need: Windows.

1. **Windows:** Close Spixi and Visual Studio. Wait 5 seconds.
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train15.ps1" -Step copy
   ```
   Hint: It copies your data folder, the page stores and the native settings to Documents. It can take some minutes.
   You should see: `copied=True stores=True`.
   If it is different: Red text about a walk that is not put back: do the step that it names, then run this line again. A `False`, or other red text: stop and tell the main chat.
2. **Windows:** Get the branch `work/lean4`.
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train15.ps1" -Step branch
   ```
   You should see: The last line begins with `same=True parts=5 of 5` and ends with the commit.
   If it is different: Red text about the network: run it again. Something else: stop and tell the main chat.
3. **Windows:** Delete the old build folders. Your data stays.
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train15.ps1" -Step wipe
   ```
   You should see: `wiped`.
   If it is different: Red text: close every Spixi and Visual Studio window and run it again.
4. **Windows:** Make the build. No Visual Studio is needed.
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train15.ps1" -Step windows-build
   ```
   Hint: It takes some minutes and shows no text while it works.
   You should see: `exit=0 csErrors=0 exe=True pages=True`.
   If it is different: Stop. The main chat reads `train15-windows-build.txt`.
5. **Windows:** Look if the build is the new one.
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train15.ps1" -Step win-check
   ```
   It says `build=NEW`: start Spixi with the next line, then unlock.
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train15.ps1" -Step start
   ```
   You should see: `build=NEW`. Then Spixi opens with your Windows test account and your chats.
   If it is different: `build=OLD`, or red text: stop, mark no Windows card.

Result: Pass / Fail / N/A · note:

### S-AND — The Android build on the A52s  (new: build, install · about 4 minutes)

You need: Windows, A52s.

1. **Windows:** Start the build for the phones.
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train15.ps1" -Step android-build
   ```
   Hint: It makes two builds and takes some minutes. Spixi on Windows can stay open.
   Leave this PowerShell window alone. Do Part 2 on Windows while it runs, then come back here. Need another line meanwhile: open a second PowerShell window.
   You should see: `exit=0 csErrors=0 apk=True`. Then `second copy: exit=0 apk=True`. Then `motorola file: ready=True` and a name `Spixi-Dev-….apk`.
   If it is different: The first line is different: no card with a phone today; the main chat reads `train15-android-build.txt`. Only the second line is different: go on, and mark the card DECLINED N/A. Only the third line is different: go on, and mark the card MOTO N/A.
2. **A52s:** Connect the A52s by USB. Unlock it.
   **Windows:** Put the build over the old one. Your data stays.
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train15.ps1" -Step android-install
   ```
   You should see: `Success`.
   If it is different: Stop, mark no card with the A52s.
3. **A52s:** Open Spixi and unlock.
   **Windows:** Look if the phone has the new build.
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train15.ps1" -Step android-check
   ```
   You should see: `build=NEW`.
   If it is different: `build=OLD`, or red text: stop, mark no card with the A52s.

Result: Pass / Fail / N/A · note:

## Part 2 · Windows alone, while the Android build runs — about 9 minutes

### WINDOWS — Send up to the review, the start of a page, the background, a nickname  (lean4 SEND, PAGES · lean1 CHATLOOK 6, NICK 5 · about 9 minutes)

★ **Nothing is sent on this card.** Never press **Confirm & send**. You need: Windows.

1. **Windows:** Make the window wide, so that the list and the page at the right stand side by side. Click **Wallet** at the left, then **Send**. Click the row of the A52s. Type 0.05.
   You should see: A large 0.05 in the middle. Under it **Available:** with your balance, and after a moment one line with **Network fee** and **Total**. The total is 0.05 and the fee.
   If it is different: A red line **More than your** … **IXI**: this wallet holds too little. Type 0.01 in its place.
2. **Windows:** Click **Review**. Read the window **Review payment**.
   You should see: The name of the A52s with its whole address. **Amount** 0.05 IXI (or 0.01, when you typed that), **Fee** and **Total** with the same numbers as on the page before.
   If it is different: The sheet **Before you pay** comes first: click **Continue**, nothing is sent by that. Another number than before: mark Fail and write both.
   Then: Click **Cancel**. The page with the amount is still there. Nothing was sent.
3. **Windows:** Delete the number with the Backspace key and type 99999999.
   You should see: A red line **More than your** … **IXI** with your balance, and the button **Use max**. **Review** is grey.
   Then: Do not click **Use max**. Click the arrow at the top left until the wallet is back.
4. **Windows:** Click **Apps**, then click an app. Look at the first moment of its page. Then click **Account** › **Contacts** › **Add contact** and look at its first moment.
   You should see: Each page comes at once, or after a small ring that turns in the middle. No page stays empty.
   If it is different: A ring that does not go, or an empty page for more than 3 seconds: mark Fail. No app is installed: look at **Add contact** only.
5. **Windows:** Make the window low: about half as high as the screen. Click **Account** › **About**. Scroll down slowly to the end, then up again. Do the same with **Account** › **Contributors**.
   You should see: At the start the bar at the top lies on the coloured picture. When most of the picture is gone, the bar has the ground of the page. At the top again it is as at the start.
   If it is different: The page does not scroll, or only a little: make the window lower and try again.
6. **Windows:** Click **Account** › **Chat appearance** and look at **Background**. Click **Dunes**. Then make the window as wide as the screen and open the long chat with the A52s. Scroll to older days with the wheel, then draw the scroll bar.
   You should see: Three choices: **None**, **Dunes**, **Contours**. Dunes fills the wide window and shows no repeat. A small date comes at the top with the wheel and with the scroll bar, and goes one second after.
   Look at the rows too: each file, payment and call has its time, and each photo. Photos that were sent together have one time, on the last one. Your own messages, files and photos have their ticks beside the time. A call and a GIF have no ticks. A file that is still on its way has a ring and no ticks; a photo on its way has a ring and can have a tick. All this is right.
   Then: Another background was yours before: put it back.
7. **Windows:** Open the chat with the A52s, click the name at the top, click the pencil beside the name. Write Walk name in place of the name, press the Enter key. Then click the pencil again, delete the whole text, press the Enter key.
   You should see: First Walk name, then, after at most 3 seconds, the contact's own name again. Under the field stands **Leave it empty to use the contact’s own name.**
   If it is different: The row in the list at the left can keep the older name until you open a different page or chat: that is not a Fail.

Result: Pass / Fail / N/A · note:

★ Look at the first PowerShell window. Wait until the three lines of step 1 of the card S-AND stand there. Then do the steps 2 and 3 of S-AND. Go on only when they are right.

## Part 3 · The A52s and Windows, mostly by looking — about 12 minutes

### LIST — The list of chats on a phone  (lean1 LIST · about 3 minutes)

You need: A52s, Windows.

1. **A52s:** Open **Chats**.
   You should see: The names are a little smaller than before, the message lines a little larger. The rows are as high as before. No letter is cut at the top or the bottom.
2. **A52s:** Open the chat with Windows, type some words, do not send them, go back to **Chats**.
   You should see: **Draft:** and your words in the row of Windows.
   Then: Open the chat, delete the words, go back to **Chats**.
3. **Windows:** Open the chat with the A52s and send one message. Then type some letters and do not send them.
   You should see: On the A52s the row of Windows has a bold name and a number, in line with the text. While you type it says **Typing…**. The row does not become higher or lower.
   Then: Delete the letters on Windows.
4. **A52s:** Tap **Account** › **Theme** › **Dark**. Go back to **Chats**.
   You should see: The same list, easy to read in dark.
   Then: Put **Theme** back.
5. **A52s:** In the settings of the phone set the font size to the largest. Open Spixi › **Chats**.
   You should see: Larger names and message lines. A long name ends with three dots. Nothing lies over the time or the number.
   Then: Put the font size back.

Result: Pass / Fail / N/A · note:

### CHATLOOK — Dunes as the background, and the date while you scroll  (lean1 CHATLOOK · about 3 minutes)

You need: A52s, Windows. Their chat has messages of many days.

1. **A52s:** Tap **Account** › **Chat appearance** and go to **Background**.
   You should see: Three tiles in this order: **None**, **Dunes**, **Contours**. Waves is gone. If you never chose one, or had Waves, **Dunes** has the mark. If you had None or Contours, that one has the mark.
2. **A52s:** Tap **Contours**, open a chat, go back. Then the same with **None**, and at last with **Dunes**.
   You should see: Each time the chat has the background that you chose, from its first moment. Dunes stays.
3. **A52s:** Open the chat with Windows; it has messages of many days. Draw the messages down with your finger to older days, slowly, then fast.
   You should see: At the top a small date over the messages. It says the day of the messages under it and changes when the next day comes. It is never beside the date that stands between the messages. The scroll is as smooth as before.
   If it is different: The scroll is less smooth than before: write it in the note.
4. **A52s:** Stop. Wait 2 seconds. Then tap the place where the date was.
   You should see: The date goes about one second after the scroll stops. The tap does what it does on a message there.
5. **A52s:** Go down to the newest message. From Windows send five short messages, one after the other.
   You should see: The messages come. No date comes at the top, and a date that still stood there goes after about one second.

Result: Pass / Fail / N/A · note:

### NICK — Give a contact a nickname, then take it away  (lean1 NICK · about 2 minutes)

You need: A52s. The same on Windows was step 7 of the card WINDOWS.

1. **A52s:** Open the chat with Windows. Tap the name at the top. The page **Chat info** opens. Tap the pencil beside the name.
   You should see: A field with the name of the contact in it. Under it: **Leave it empty to use the contact’s own name.**
2. **A52s:** Change nothing. Tap the check key of the keyboard.
   You should see: The field closes, the name is the same.
3. **A52s:** Tap the pencil again, write Walk name in place of the name, tap the check key.
   You should see: Walk name at the top. For about one second the contact's own name can stand under it, then it goes. Go back: the chat and the row in **Chats** say Walk name.
4. **A52s:** Open **Chat info** again, tap the pencil, delete the whole text, tap the check key.
   You should see: After at most 3 seconds the contact's own name, and Walk name nowhere. Go back: the chat and the row in **Chats** say the own name.
   If it is different: Walk name comes back: mark Fail.

Result: Pass / Fail / N/A · note:

### DOWN — A photo and a file in the chat, and Back in Downloads  (lean3 DOWN · lean4 ROWS · about 4 minutes)

You need: Windows, A52s.

1. **Windows:** In the chat with the A52s click the plus sign › **Photos**, pick one photo that may go away and send it. Then run this line. It makes a small text file on your desktop.
   ```
   Set-Content -LiteralPath (Join-Path ([Environment]::GetFolderPath('Desktop')) 'a+b 100%25.txt') -Value 'test'
   ```
   In the same chat click the plus sign › **Send file** and pick the file `a+b 100%25.txt`.
   **A52s:** Open the chat with Windows. Does the photo or the file say **Tap to load**? Tap it and wait until it is there.
   You should see: Both devices: the photo, and the file with the name `a+b 100%25.txt`, each with its time. On Windows both have two ticks beside the time. The ticks of the file get green when the A52s shows the chat; the ticks on the photo stay white. On the A52s they have no ticks.
   If it is different: No time, or no ticks on Windows: mark Fail. The ticks of the file stay grey: look on the A52s at **Account** › **Privacy**, **Read receipts** must be on.
2. **A52s:** Tap the name at the top of the chat. Go down to **Files**. If you see other things there, tap **Files**. Hold the file, then tap **Show in Downloads**.
   You should see: The page **Downloads** comes at once, or after a small ring that turns. The file `a+b 100%25.txt` is in the list, with the same name.
3. **A52s:** Tap the file. Then go back to Spixi.
   You should see: The phone opens the file, or a window of the phone asks with which app, or says that no app can do it. Spixi does not close.
   If it is different: Nothing at all happens: mark Fail.
4. **A52s:** Hold the file until **1 selected** stands at the bottom. Tap **Delete**. Spixi asks **Delete this file?** Press the back button of the phone one time.
   You should see: The question goes. The page **Downloads** stays, and the file is still in the list.
   If it is different: The page Downloads goes with the question: mark Fail.
5. **A52s:** Tap **Delete** at the bottom again (hold the file first if the bar is gone), then **Delete** in the question. Then press the back button of the phone.
   You should see: The file goes from the list. Back brings you to the page of the contact.

Result: Pass / Fail / N/A · note:

## Part 4 · The address, the payments and the second copy — about 17 minutes

### ADDRESS — Your address, and the address of a contact  (lastpolish ADDRESS · lean1 QR · about 4 minutes)

You need: Windows, A52s.

1. **Windows:** Go to **Account** and click **My address**.
   You should see: A small window: your photo on a soft field of colour, your name, **Your Ixian address**, the code on a white plate, a short address, a short text, the line **Safe to share. It can’t open your wallet.**, and one button **Copy**. No button is cut, and nothing has to be scrolled when the window of Spixi is large.
2. **A52s:** Go back to **Chats**. Then go to **Account** › **Contacts** › **Add contact** › **Scan QR code**. Point the phone at the code on the screen of the PC.
   You should see: The phone reads the code at once. The page **Add contact** has an address in the field; its first and last characters are those of the short address on Windows. The page says that this contact is there already. Do NOT tap **Add again**. Go back.
   If it is different: The camera finds no code after 10 seconds: come nearer, then farther away. Still nothing: mark Fail.
3. **Windows:** Click the short address in the window. Then click **Copy**.
   You should see: The whole address stands there. The button says **Copied** for a moment with a tick. Close the window with the round button at the top.
4. **A52s:** Go to **Account** and tap **My address**.
   You should see: The sheet goes nearly to the top of the screen, with a sharp code and the address of the A52s. **Copy** and **Share** stand side by side at the bottom, over the bar of the phone. Above them: **Safe to share. It can’t open your wallet.**
   Then: Close the sheet.
5. **Windows:** Go to **Account** › **Contacts** and click the A52s, then click the short address under its name.
   You should see: The same window with the photo and the name of the A52s, **Ixian address**, the button **Copy address**, no **Share**, and no line about your wallet.
   Then: Close the window with the round button.
6. **A52s:** Go to **Account** › **Theme** and tap **Dark**. Open **My address** one time more, look, close it with the round button, and put the theme back.
   You should see: The field is dark, the plate of the code is white, each text is easy to read.

Result: Pass / Fail / N/A · note:

### FEE — A small payment, each place that shows it, and Missing a payment  (feefix FEE · lastpolish PAYSHEET · about 7 minutes)

★ **This card sends 0.01 IXI from Windows to the A52s.** You need: Windows, A52s. The amounts are not hidden: when you see dots in Wallet, tap the eye beside the balance. When **Confirm payments** is on, the app asks for your password or your finger after **Confirm**.

1. **A52s:** Open the chat with Windows.
   **Windows:** Open the chat with the A52s. Click the plus sign › **Pay**, type 0.01 and click **Review**.
   You should see: **Review payment** with 0.01 IXI, and the fee on a line of its own (0.01, 0.02 or 0.03).
   Then: Write the fee in the note.
2. **Windows:** Click **Confirm & send**. In the question **You are about to send** click **Confirm**.
   You should see: In the chat a card **You sent** with 0.01, not 0.02 or 0.03. On the A52s a card with the name of the Windows account and 0.01.
   If it is different: Another amount on a card: mark Fail and write it.
3. **Windows:** Click **Wallet** at the left (in a narrow window: at the bottom). Look at the first row. Click it.
   You should see: The row says −0.01 and the name of the A52s. The payment opens at the right (in a narrow window: as a page of its own): the photo with a small arrow, **Sent to**, the name of the A52s, −0.01 IXI. Under it one card with all rows at once, no **See details**: **Status**, **Date**, **Fee** with the fee of your note, **Address**, **Transaction ID**, **View on ixiscope**.
   If it is different: The fee is another one than in your note: one relay node more or less was connected when you confirmed. Write both numbers, it is no Fail. No row Fee, or no row Address: mark Fail.
4. **A52s:** Go back to **Chats**, then tap **Wallet** at the bottom. Tap the first row.
   You should see: The row says +0.01 and the name of the Windows account. The sheet has the photo with a small arrow, **Received from**, the name, +0.01 IXI, and one card with **Status**, **Date** and **See details**.
5. **A52s:** Tap **See details**. Then tap **Address**, then **Transaction ID**.
   You should see: The rows open, with **View on ixiscope** as the last one. The row under your finger does not jump, it says **Hide details** now. There is no row **Fee**: the other side paid it. Each row that you copy says **Copied** for a moment.
6. **A52s:** Close the sheet. If the list has a payment that you sent from the A52s to a contact, tap it, then **See details**.
   You should see: The minus sign, **Sent to**, the name, and a row **Fee** between the other rows.
   If it is different: No row **Fee** there: the phone does not know the fee of this payment; write its date in the note. No payment that you sent: write "none sent" in the note. Only **Sent**, an arrow and no name: that address is no contact, it is right too.
7. **Windows:** Go back to the chat with the A52s. Click the name at the top, then **Payments**.
   You should see: The newest row says 0.01.
8. **Windows:** Click **Wallet**. Click the eye beside the balance. Click the first row.
   You should see: Dots in the place of the amounts and the names. The details show no fee, no name and no address, and a button **Show amounts**.
   Then: Click the eye again.
9. **A52s:** Close the sheet, if one is open. Tap the round **?** beside **All**, **Sent**, **Received**.
   You should see: **Missing a payment?** with a line from **Older** to **Now**, the words **Checked from** a day **until now** (or **Checked until now**), one text about older payments, and **See all on ixiscope**.
   If it is different: No **?** there: Spixi still checks. Tap the row with the ring above the payments: the same sheet opens, with a ring in the place of the line. That is right too.
   Then: Close the sheet.
10. **Windows:** In the list of the wallet, at the end of the row **All**, **Sent**, **Received**, click the small round sign with an **i** (when the list is wide it says **Missing a transaction?**). No sign there: click the row with the ring, as in step 9. Then click **See all on ixiscope**.
   You should see: The same sheet as in step 9, as a small window over the list of payments. Then the browser opens ixiscope. Close the browser.

Result: Pass / Fail / N/A · note:

### PAYREQ2 — Ask for a small payment and pay it  (feefix PAYREQ2 · about 3 minutes)

★ **This card sends 0.01 IXI from Windows to the A52s.** You need: Windows, A52s. The sheet **Before you pay** can come first: click **Continue**. When **Confirm payments** is on, the app asks for the password or the finger: give it.

1. **Windows:** Open the chat with the A52s.
   **A52s:** Open the chat with Windows. Tap the plus sign › **Request**. Tap **Custom**, type 0.01 and tap **Request 0.01 IXI**. Do not tap 1, 5 or 10 IXI.
   You should see: A52s: **You requested** and 0.01. Windows: a card with **Decline** and **Pay 0.01 IXI**.
2. **Windows:** ★ The button must say **Pay 0.01 IXI**. Another number: click **Decline** and do step 1 again. Click **Pay 0.01 IXI**, then **Confirm & send**. In the question **You are about to send** click **Confirm**.
   You should see: Windows: **You paid** with the name of the A52s, and 0.01. A52s: the name of the Windows account with **paid you**, and 0.01.
   If it is different: 0.02 or 0.03 on one of the two: mark Fail. The words come some seconds later than the payment: wait up to 2 minutes.
3. **Both:** Go back to **Chats** and open the chat again.
   You should see: The card says 0.01 on both, as before, with its time and a small tick.

Result: Pass / Fail / N/A · note:

### DECLINED — Decline a request and allow it again  (lastpolish DECLINED · about 3 minutes)

You need: Windows, A52s with the second copy of Spixi.
- ★ In the settings of the phone the second copy has the name SpixiProbe. The two icons look the same: open the second copy only with the line of the step.

1. **Windows:** Go to **Account** and click **Declined requests** (in **Security & privacy**).
   You should see: A drawing (a small figure with closed eyes beside an envelope with a green tick), **No declined requests** and a text. A list with addresses is right too, when you declined a request before: write it in the note.
2. **A52s:** It is on the cable and unlocked.
   **Windows:** Put the second copy on the phone.
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train15.ps1" -Step probe-install
   ```
   Then open it.
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train15.ps1" -Step probe-open
   ```
   **A52s:** In the second copy tap **Create new account**, write the name Walk Three, tap **Continue**. Write a password of 10 characters or more two times, tap **Create my account**. The phone can ask for the camera and for the notifications: allow both.
   **Windows:** Go to **Account** and click **My address**.
   **A52s:** In the second copy: **Account** › **Contacts** › **Add contact** › **Scan QR code**, scan the code, tap **Send request**.
   **Windows:** Close the window with the code and click **Chats**.
   You should see: `Success`, then `SpixiProbe is open`. At the end a request of Walk Three with **Decline** and **Accept**.
   If it is different: No `Success` at the first line: mark this card N/A, "needs a spare phone". Your test account opens on the phone: STOP, you are in the wrong app.
3. **Windows:** Click **Decline**. Go to **Account** › **Declined requests**.
   You should see: One row (and the older ones, if step 1 showed some): a coloured photo, a short address, the button **Allow again**. Above it: **New requests from these people are ignored. They are not told.**
4. **Windows:** Click **Allow again**. Spixi does not ask.
   You should see: The row goes. With no other row the page with the drawing is there.
5. **Windows:** Go back to **Account** and click **My address**.
   **A52s:** In the second copy add the same contact one time more: **Account** › **Contacts** › **Add contact** › **Scan QR code**, scan the code, tap **Add again**, and **Add again** in the window of the phone.
   **Windows:** Close the window with the code and click **Chats**.
   You should see: The request of Walk Three is there again. Decline it, or accept it: both are right.
6. **A52s:** Open the settings of the phone › Apps › SpixiProbe. ★ Read the name at the top. It must be SpixiProbe. Tap Uninstall.
   You should see: The settings show no SpixiProbe. Your test account is still there.
   Then: Windows: the contact Walk Three can go (**Remove contact**).

Result: Pass / Fail / N/A · note:

## Part 5 · The Motorola, at the end — about 4 minutes

### MOTO — The list of chats on your own phone  (lean1 LIST · about 4 minutes)

You need: Motorola, Windows.
- ★ This is **your own** account and wallet: send **nothing**, no payment, no new contact, never Delete account.
- Open only a chat with **no unread message**: the other person sees that you read it.

1. **Windows:** Take the A52s off the cable. Connect only the Motorola and unlock it.
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\moto-update.ps1"
   ```
   Hint: It asks for the backup of the app first: make it in Spixi, **Account** › **Backup**. Then it wants the word YES in capital letters.
   You should see: The script ends with no red text, and Spixi on the Motorola has your chats.
   If it is different: Red text, or `RESULT=STOPPED`: stop, mark this card N/A, tell the main chat.
2. **Motorola:** Open **Chats**.
   You should see: The names are a little smaller than before, the message lines a little larger. The rows are as high as before. No letter is cut at the top or the bottom. An unread chat has a bold name and a number in line with the text.
3. **Motorola:** Open a chat with no unread message that has photos or files. Draw the messages down to older days, then go back.
   You should see: The date floats at the top while you scroll and goes one second after. Each file and call has its time, and each photo; photos that were sent together have one time, on the last one. Your own messages have their ticks; a GIF, a call and a file that is still on its way (with a ring) have none, that is right.
4. **Motorola:** Tap **Account** › **Theme** › **Dark**. Go back to **Chats**.
   You should see: The same list, easy to read in dark.
   Then: Put **Theme** back.

Result: Pass / Fail / N/A · note:

## Part 6 · A spare part, only when you have time — about 12 minutes, not counted

### CALL-LOCK — A measurement: a call while the phone is locked  (item call-with-locked-phone · about 12 minutes)

★ **There is no Pass and no Fail.** You only write down what happens. You need: Windows, A52s with the new build. The A52s is NOT on the cable.

1. **A52s:** Open Spixi and unlock it.
   **Windows:** Open the chat with the A52s and click the telephone at the top.
   **A52s:** Accept the call. The phone or Windows can ask for the microphone: allow it. Speak on both sides.
   You should see: Write down: Do you hear the sound in both directions?
2. **A52s:** Press the button at the side one time, so that the screen is dark. Look at the clock. Wait 5 minutes. Say some words each minute, on both sides.
   You should see: Write down for each direction: does the sound go on? If it stops, or if the call ends by itself: after how many minutes and seconds?
3. **A52s:** Switch the screen on and unlock the phone.
   You should see: Write down: Does the call still run? Does the sound come back? What does Spixi show?
   Then: End the call.
4. **Windows:** Call the A52s a second time.
   **A52s:** Accept the call. Then go to the Home screen of the phone and open another app, for example the browser. Stay there for 2 minutes. Speak on both sides.
   You should see: Write down for each direction: does the sound go on? Does the call end by itself, and after how long?
   Then: Go back to Spixi and end the call.

Result: no mark · what you wrote down:

## Which card of a batch is in which card here

| Card of a batch | Here |
|---|---|
| feefix FEE 1 to 6 | FEE 1 to 5, 7 and 8; its step 4 is two steps, because the sheet has "See details" |
| lastpolish PAYSHEET 1 to 6 | FEE 3 to 6, 9 and 10: the payment that the card makes, and one that the phone sent |
| feefix PAYREQ2 | PAYREQ2, with a look at the time and the tick of the card |
| lean1 QR 1, 2, 3 | ADDRESS 1, 2, 4: one scan proves the code and the sheet |
| lastpolish ADDRESS | ADDRESS, as it is |
| lean1 LIST | LIST (A52s) and MOTO 2, 4 (Motorola) |
| lean1 CHATLOOK | CHATLOOK 1 to 5, and WINDOWS 6 |
| lean1 NICK | NICK 1 to 4, and WINDOWS 7 |
| lean3 DOWN | DOWN |
| lastpolish DECLINED | DECLINED, as it is |
| lean4: the rows of a chat | WINDOWS 6, DOWN 1, FEE 2, PAYREQ2 3, MOTO 3 |
| lean4: the start of a page | WINDOWS 4, DOWN 2 |
| lean4: Send up to the review | WINDOWS 1 to 3; the same window comes in FEE 1 and is paid there |
| lean4: the coloured bar of About and Contributors | WINDOWS 5 |

No check of a payment is folded away.

## Not on a card, and why

| What | Why |
|---|---|
| lean4: the name of a room member in the chats list, in a notice and in the typing line | one function takes the place of three that said the same: 34,112 made-up cases, the page shows the same name in each |
| lean4: the switches, the forms and the lists behind them | the code is the same in one place; each was run old against new |
| Two contacts with one name, the number of relay nodes, several receivers, the other languages, a pending and a failed payment, very small windows | tests hold them |
| What `docs/walk-feefix.md`, `docs/walk-lean1.md` and `docs/walk-lastpolish.md` leave out | their lists hold, but for the day of the start block: the card FEE looks at it (step 9) |
