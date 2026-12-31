# Walk — train 15 (a DRAFT: feefix, lean3, lean1, lastpolish)

★ **NOT YET. This is a draft, not a page.** The batch `lean4` comes on top of `work/join15`, adds its own cards, writes the lines of the script and makes the one page. Nothing here is to be walked before that.

10 cards in 4 parts, about 40 minutes of your time with the set-up (an estimate). The Android build comes on top: it runs alone, and Part 2 needs it, because each card of Part 2 looks at a phone. `lean4` can put a card for Windows alone into that wait. The cards are those of `docs/walk-feefix.md`, `docs/walk-lean3.md`, `docs/walk-lean1.md` and `docs/walk-lastpolish.md`; what is folded stands at the end.

- **Only TEST accounts,** never your own account. The Motorola holds your own account: there you only look, and change the theme for a moment.
- ★ **Two cards SEND IXI: FEE and PAYREQ2.** Each sends 0.01 IXI from Windows to the A52s, between your two test accounts. The fees of the network come on top: up to 0.03 IXI for each payment. The Windows account needs at least 0.1 IXI. No other card sends IXI: there, never press **Pay** and never press **Confirm & send**.
- **Never Delete account on a test account.** Never `adb uninstall`, never `pm clear`. Only the second copy SpixiProbe goes, by hand, at the end of the card DECLINED.
- Windows and the A52s are contacts of each other. Spixi is set to **English** on every device. Connect only one phone by USB.
- The voice for blind people on the phone (TalkBack, VoiceOver) stays OFF: no card needs it.
- A window "of Windows" or "of the phone" is a window of the system: its words are not the words of Spixi.
- On a computer you click where a phone step says "tap".

## Part 1 · One set-up — about 10 minutes, and the wait for the Android build

### S-WIN — The copy, the branch and the Windows build  (new: copy, branch, build · about 6 minutes)

You need: Windows. The steps are those of S-WIN in `docs/walk-train14.md` (`copy`, `branch`, `wipe`, `windows-build`, `win-check`, `start`); `lean4` writes the lines with its branch and its script.

You should see: at the last step `build=NEW`, and Spixi opens with your test account.

Result: Pass / Fail / N/A · note:

### S-AND — The Android build on the A52s and the Motorola  (new: build, install · about 4 minutes)

You need: A52s, Motorola. The steps are those of S-AND in `docs/walk-train14.md`; `lean4` writes the lines. `adb install -r` only. The card LIST looks at the Motorola too, so it needs the new build; first the app's own backup there.

★ Go on with Part 2 only when both phones have the new build.

Result: Pass / Fail / N/A · note:

## Part 2 · The phones, mostly by looking — about 13 minutes

### LIST — The list of chats on a phone  (lean1 LIST · about 4 minutes)

You need: A52s, Motorola, Windows.

1. **Both phones:** Open **Chats**.
   You should see: The names are a little smaller than before, the message lines a little larger. The rows are as high as before. No letter is cut at the top or the bottom.
2. **A52s:** Open the chat with Windows, type some words, do not send them, go back to **Chats**.
   You should see: **Draft:** and your words in the row of Windows.
   Then: Open the chat, delete the words, go back to **Chats**.
3. **Windows:** Open the chat with the A52s and send one message. Then type some letters and do not send them.
   You should see: On the A52s the row of Windows has a bold name and a number, in line with the text. While you type it says **Typing…**. The row does not become higher or lower.
   Then: Delete the letters on Windows.
4. **Both phones:** Tap **Account** › **Theme** › **Dark**. Go back to **Chats**.
   You should see: The same list, easy to read in dark.
   Then: Put **Theme** back.
5. **A52s:** In the settings of the phone set the font size to the largest. Open Spixi › **Chats**.
   You should see: Larger names and message lines. A long name ends with three dots. Nothing lies over the time or the number.
   Then: Put the font size back.

Result: Pass / Fail / N/A · note:

### CHATLOOK — Dunes as the background, and the date while you scroll  (lean1 CHATLOOK · about 4 minutes)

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
6. **Windows:** Look at **Account** › **Chat appearance** › **Background**, then make the window as wide as the screen and open the long chat. Scroll with the wheel, then draw the scroll bar.
   You should see: The same three choices. Dunes fills the wide window and shows no repeat. The date comes with the wheel and with the scroll bar, and goes one second after.

Result: Pass / Fail / N/A · note:

### NICK — Give a contact a nickname, then take it away  (lean1 NICK · about 2 minutes)

You need: A52s, then Windows.

1. **A52s:** Open the chat with Windows. Tap the name at the top. The page **Chat info** opens. Tap the pencil beside the name.
   You should see: A field with the name of the contact in it. Under it: **Leave it empty to use the contact’s own name.**
2. **A52s:** Change nothing. Tap the check key of the keyboard.
   You should see: The field closes, the name is the same.
3. **A52s:** Tap the pencil again, write Walk name in place of the name, tap the check key.
   You should see: Walk name at the top. For about one second the contact's own name can stand under it, then it goes. Go back: the chat and the row in **Chats** say Walk name.
4. **A52s:** Open **Chat info** again, tap the pencil, delete the whole text, tap the check key.
   You should see: After at most 3 seconds the contact's own name, and Walk name nowhere. Go back: the chat and the row in **Chats** say the own name.
   If it is different: Walk name comes back: mark Fail.
5. **Windows:** Do steps 1, 3 and 4 with the A52s as the contact. The Enter key takes the place of the check key.
   You should see: The same in **Chat info**. The row in the list at the left can keep the older name until you open a different page or chat: that is not a Fail.

Result: Pass / Fail / N/A · note:

### DOWN — A file with signs in its name, and Back in Downloads  (lean3 DOWN · about 3 minutes)

You need: Windows, A52s.

1. **Windows:** Run this line. It makes a small text file on your desktop.
   ```
   Set-Content -LiteralPath (Join-Path ([Environment]::GetFolderPath('Desktop')) 'a+b 100%25.txt') -Value 'test'
   ```
   In the chat with the A52s click the plus sign › **Send file** and pick the file `a+b 100%25.txt`.
   **A52s:** Open the chat with Windows. If the file says **Tap to load**, tap it and wait until it is there.
   You should see: The file with the name `a+b 100%25.txt`.
2. **A52s:** Tap the name at the top of the chat. Go down to **Files**. If you see other things there, tap **Files**. Hold the file, then tap **Show in Downloads**.
   You should see: The page **Downloads**. The file `a+b 100%25.txt` is in the list, with the same name.
3. **A52s:** Tap the file. Then go back to Spixi.
   You should see: The phone opens the file, or a window of the phone asks with which app, or says that no app can do it. Spixi does not close.
   If it is different: Nothing at all happens: mark Fail.
4. **A52s:** Hold the file until **1 selected** stands at the bottom. Tap **Delete**. Spixi asks **Delete this file?** Press the back button of the phone one time.
   You should see: The question goes. The page **Downloads** stays, and the file is still in the list.
   If it is different: The page Downloads goes with the question: mark Fail.
5. **A52s:** Tap **Delete** at the bottom again (hold the file first if the bar is gone), then **Delete** in the question. Then press the back button of the phone.
   You should see: The file goes from the list. Back brings you to the page of the contact.

Result: Pass / Fail / N/A · note:

## Part 3 · The address and the payments — about 14 minutes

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

★ **This card sends 0.01 IXI from Windows to the A52s.** You need: Windows, A52s.

1. **Windows:** Open the chat with the A52s.
   **A52s:** Open the chat with Windows. Tap the plus sign › **Request**, type 0.01 and tap **Request 0.01 IXI**.
   You should see: A52s: **You requested** and 0.01. Windows: a card with **Decline** and **Pay 0.01 IXI**.
2. **Windows:** Click **Pay 0.01 IXI**, then **Confirm & send**. In the question **You are about to send** click **Confirm**.
   You should see: Windows: **You paid** with the name of the A52s, and 0.01. A52s: the name of the Windows account with **paid you**, and 0.01.
   If it is different: 0.02 or 0.03 on one of the two: mark Fail. The words come some seconds later than the payment: wait up to 2 minutes.
3. **Both:** Go back to **Chats** and open the chat again.
   You should see: The card says 0.01 on both, as before.

Result: Pass / Fail / N/A · note:

## Part 4 · The second copy SpixiProbe on the A52s — about 3 minutes

### DECLINED — Decline a request and allow it again  (lastpolish DECLINED · about 3 minutes)

You need: Windows, A52s with the second copy of Spixi.
- ★ The script needs the steps `probe-install` and `probe-open`, as `train14.ps1` had them; `lean4` writes the whole lines.
- ★ In the settings of the phone the second copy has the name SpixiProbe. The two icons look the same: open the second copy only with the line of the step.

1. **Windows:** Go to **Account** and click **Declined requests** (in **Security & privacy**).
   You should see: A drawing (a small figure with closed eyes beside an envelope with a green tick), **No declined requests** and a text. A list with addresses is right too, when you declined a request before: write it in the note.
2. **A52s:** Connect it by USB, and take the Motorola off.
   **Windows:** Run the line `probe-install`, then the line `probe-open`.
   **A52s:** In the second copy tap **Create new account**, name Walk Three, a password. Tap **Create my account**. The phone can ask for the camera and for the notifications: allow both.
   **Windows:** Go to **Account** and click **My address**.
   **A52s:** In the second copy: **Account** › **Contacts** › **Add contact** › **Scan QR code**, scan the code, tap **Send request**.
   **Windows:** Close the window with the code and click **Chats**.
   You should see: A request of Walk Three with **Decline** and **Accept**.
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

## Which card of a batch is in which card here

| Card of a batch | Here |
|---|---|
| feefix FEE 1 to 6 | FEE 1 to 5, 7 and 8; its step 4 is two steps, because the sheet has "See details" |
| lastpolish PAYSHEET 1 to 6 | FEE 3 to 6, 9 and 10: the payment that the card makes, and one that the phone sent |
| feefix PAYREQ2 | PAYREQ2, as it is |
| lean1 QR 1, 2, 3 | ADDRESS 1, 2, 4: one scan proves the code and the sheet |
| lastpolish ADDRESS | ADDRESS, as it is |
| lean3 DOWN · lean1 LIST, NICK, CHATLOOK · lastpolish DECLINED | as they are |

**Changed words:** "Recipient's address" and "Sender's address" of `docs/walk-feefix.md` are **Address** in the new details of a payment, and the whole address is copied by a tap. No check of a payment is folded away.

## Not on a card, and why
The lists of `docs/walk-feefix.md`, `docs/walk-lean1.md` and `docs/walk-lastpolish.md` hold, but for the day of the start block: the card FEE looks at it now (step 9). Two contacts with one name, the number of relay nodes, several receivers, the other languages, a pending and a failed payment, very small windows are held by tests.
