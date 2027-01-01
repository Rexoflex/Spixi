# Walk — lastpolish (the address, the details of a payment, Missing a payment, Declined requests)

**NOT YET: this needs a build that has `work/lastpolish`.** The main chat tells you when it is there and gives you the lines for the build. These cards have no page of their own: the walk of the next join takes them.

- Only TEST accounts: never your own account. **Never Delete account on a test account**, never `adb uninstall`, never `pm clear`.
- **No card sends IXI.** Never press **Pay** and never press **Confirm & send**.
- Windows and the A52s are contacts of each other. Spixi is set to **English** on both.
- 3 cards, about 11 minutes.

### ADDRESS — Your address, and the address of a contact  (lastpolish ADDRESS · about 4 minutes)

You need: Windows, A52s.

1. **Windows:** Go to **Account** and click **My address**.
   You should see: A small window: your photo on a soft field of colour, your name, **Your Ixian address**, the code on a white plate, a short address, a short text, the line **Safe to share. It can’t open your wallet.**, and one button **Copy**. No button is cut, and nothing has to be scrolled when the window of Spixi is large.
2. **A52s:** Go to **Account** › **Contacts** › **Add contact** › **Scan QR code**. Point the phone at the code on the screen of the PC.
   You should see: The phone reads the code at once and says that this contact is there already. Do NOT tap **Add again**. Go back.
3. **Windows:** Click the short address in the window. Then click **Copy**.
   You should see: The whole address stands there. The button says **Copied** for a moment with a tick. Close the window with the round button at the top.
4. **A52s:** Go to **Account** and tap **My address**.
   You should see: The sheet goes nearly to the top of the screen. **Copy** and **Share** stand side by side at the bottom, over the bar of the phone. Above them: **Safe to share. It can’t open your wallet.**
5. **Windows:** Go to **Account** › **Contacts** and click the A52s, then click the short address under its name.
   You should see: The same window with the photo and the name of the A52s, **Ixian address**, the button **Copy address**, no **Share**, and no line about your wallet.
6. **A52s:** Go to **Account** › **Theme** and tap **Dark**. Open **My address** one time more, look, close it with the round button, and put the theme back.
   You should see: The field is dark, the plate of the code is white, each text is easy to read.

Result: Pass / Fail / N/A · note:

### PAYSHEET — The details of a payment, and Missing a payment  (lastpolish PAYSHEET · about 4 minutes)

You need: Windows, A52s. Both have a payment in **Wallet**. No payment there: mark this card N/A.

1. **A52s:** Go to **Wallet** and tap a payment.
   You should see: The photo with a small arrow, **Sent to** or **Received from**, the name, the amount with **IXI**. Under it one card with **Status**, **Date** and **See details**.
2. **A52s:** Tap **See details**. Then tap **Address**, then **Transaction ID**.
   You should see: The rows open: **Address**, **Transaction ID**, **View on ixiscope**, and **Fee** at a payment that you sent. The row under your finger does not jump, it says **Hide details** now. Each row that you copy says **Copied** for a moment.
   If it is different: No row **Fee** at a payment that you sent: the phone does not know the fee; write the date of the payment in the note.
3. **A52s:** Close the sheet. Tap the round **?** beside **All**, **Sent**, **Received**.
   You should see: **Missing a payment?** with a line from **Older** to **Now**, the words **Checked from** … **until now** (or **Checked until now**), one text about older payments, and **See all on ixiscope**.
   If it is different: No **?** there: Spixi still checks. Tap the row with the ring above the payments: the same sheet opens, with a ring in the place of the line. That is right too.
4. **Windows:** Go to **Wallet** and click a payment.
   You should see: The payment opens at the right, with the same card. All rows are there at once, no **See details**.
5. **Windows:** In the list of the wallet, at the end of the row **All**, **Sent**, **Received**, click the small round sign with an **i** (when the list is wide it says **Missing a transaction?**). No sign there: click the row with the ring, as in step 3.
   You should see: The same sheet as in step 3, as a small window over the list of payments.
6. **Windows:** Click **See all on ixiscope**.
   You should see: The browser opens ixiscope. Close the browser.

Result: Pass / Fail / N/A · note:

### DECLINED — Decline a request and allow it again  (lastpolish DECLINED · about 3 minutes)

You need: Windows, A52s with the second copy of Spixi.
- ★ The script of the join must have, as `train14.ps1` had: `probe-install` and `probe-open`. The card uses these two names; the join writes the whole lines. It can stand behind another card with the second copy.
- ★ In the settings of the phone the second copy has the name SpixiProbe. The two icons look the same: open the second copy only with the line of the step.

1. **Windows:** Go to **Account** and click **Declined requests** (in **Security & privacy**).
   You should see: A drawing (a small figure with closed eyes beside an envelope with a green tick), **No declined requests** and a text. A list with addresses is right too, when you declined a request before: write it in the note.
2. **Windows:** Run the line `probe-install`, then the line `probe-open`.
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

## Not on a card, and why

| What | Why |
|---|---|
| the languages, Arabic and Hebrew direction, the largest text of the system, a very small window | a test run draws each of them in a browser |
| a pending and a failed payment | no tap can make one without IXI |
| the same pages on the iPhone and the Mac | the pages are the same files; the next Apple walk looks at them |
