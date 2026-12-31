# Walk — feefix (a payment shows what the other person gets, its fee, and always the address)

★ **NOT YET, and no page of its own:** these cards go into the walk of the next join, in the form of "Spixi walk · train 14". The build steps are the ones of the join.

2 cards, about 8 minutes, on Windows and the A52s.

- **These two cards SEND IXI:** 0.01 IXI each, between your own two test accounts. The fees of the network come on top: up to 0.03 IXI for each payment.
- Only TEST accounts, never your own account. Windows and the A52s are contacts of each other, and the Windows account has at least 0.1 IXI.
- Never Delete account on a test account, never `adb uninstall`, never `pm clear`.
- Spixi is set to **English** on both. The voice for blind people on the phone stays OFF: no card needs it.
- The amounts are not hidden: when you see dots in Wallet, tap the eye beside the balance.
- When **Confirm payments** is on, the app asks for your password or your finger after **Confirm**.

### FEE — A small payment in a chat, and each place that shows it  (feefix FEE · about 5 minutes)

★ **This card sends 0.01 IXI from Windows to the A52s.** You need: Windows, A52s.

1. **Windows:** Open the chat with the A52s. Click the plus sign › **Pay**, type 0.01 and click **Review**.
   You should see: **Review payment** with 0.01 IXI, and the fee on a line of its own (0.01, 0.02 or 0.03).
   Then: Write the fee in the note.
2. **Windows:** Click **Confirm & send**. In the question **You are about to send** click **Confirm**.
   You should see: In the chat a card **You sent** with 0.01, not 0.02 or 0.03. On the A52s a card with the name of the Windows account and 0.01.
   If it is different: Another amount on a card: mark Fail and write it.
3. **Windows:** Click **Wallet** at the left (in a narrow window: at the bottom). Look at the first row. Click it.
   You should see: The row says -0.01 IXI and the name of the A52s. The details say -0.01 IXI, **Fee** with the fee of your note, and **Recipient's address** with a long address.
   If it is different: The fee is another one than in your note: one relay node more or less was connected when you confirmed. Write both numbers, it is no Fail. No fee, or no address: mark Fail.
4. **A52s:** Tap **Wallet** at the bottom. Tap the first row, then **See details**.
   You should see: The row and the details say +0.01 IXI, with the name of the Windows account. **Sender's address** is there. There is no line **Fee**: the other side paid it.
5. **Windows:** Go back to the chat with the A52s. Click the name at the top, then **Payments**.
   You should see: The newest row says 0.01.
6. **Windows:** Click **Wallet**. Click the eye beside the balance. Click the first row.
   You should see: Dots in the place of the amounts and the names. The details show no fee, no name and no address.
   Then: Click the eye again.

Result: Pass / Fail / N/A · note:

### PAYREQ2 — Ask for a small payment and pay it  (feefix PAYREQ2 · about 3 minutes)

★ **This card sends 0.01 IXI from Windows to the A52s.** You need: Windows, A52s.

1. **A52s:** Open the chat with Windows. Tap the plus sign › **Request**, type 0.01 and tap **Request 0.01 IXI**.
   You should see: A52s: **You requested** and 0.01. Windows: a card with **Decline** and **Pay 0.01 IXI**.
2. **Windows:** Click **Pay 0.01 IXI**, then **Confirm & send**. In the question **You are about to send** click **Confirm**.
   You should see: Windows: **You paid** with the name of the A52s, and 0.01. A52s: the name of the Windows account with **paid you**, and 0.01.
   If it is different: 0.02 or 0.03 on one of the two: mark Fail. The words come some seconds later than the payment: wait up to 2 minutes.
3. **Both:** Go back to **Chats** and open the chat again.
   You should see: The card says 0.01 on both, as before.

Result: Pass / Fail / N/A · note:

## Not on a card, and why

| What | Why |
|---|---|
| two contacts with one name | a page run holds it (`scripts/pins-feefix/a-wallet.mjs`, W1); two test contacts with one name are much work by hand |
| no relay node, one relay node, several receivers | nobody can choose them by hand: tests hold them (`scripts/csh/PaymentAmountsTests.cs`) |
| the question of a tip | the same function and the same dialog; a tip would send IXI a third time |
| the day of the start block | the sheet that shows it comes with another batch |
