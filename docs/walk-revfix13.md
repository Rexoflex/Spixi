# Walk — revfix13 (a payment request keeps its answer)

The same cards are the private page "Spixi walk · revfix13" (https://claude.ai/artifact/1BHKTEWJ48xdk1YQYi91Xn). The page is made from this file.

★ **NOT YET: this needs the joined build.** The branch is `work/revfix13`; there is no build card here: the batch that joins the train gives the ONE build and the check "build=NEW".

New here: a request that you paid or declined keeps this state, whatever the chat loads next. No switch. One new text; it shows only after a fault in the middle of a send, so no card can show it: **harness** (`scripts/pins-revfix13/pay-run.mjs`).

**The proof is the harness.** The cards look that nothing broke: by hand the exact moment is hard to meet.

Only TEST accounts (L149), contacts of each other: Windows and the A52s. Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. Never `adb uninstall`, never `pm clear`, never Delete account. The label texts are the English ones.
**The money:** the four cards make TWO payments of 0.01 IXI between your own two test accounts. Each costs a fee of 0.01 to 0.03 IXI. The sum of all: at most 0.08 IXI. Have 0.1 IXI on Windows and 0.1 IXI on the A52s.
**The chat must be long:** more than 60 messages between the two accounts, so that older messages load when you scroll up.

## Cards

### W-PAID — A request that you paid stays paid  (`revfix13` · switch: none · the joined build)

One payment of 0.01 IXI, from Windows to the A52s.

1. Windows: open the chat with your A52s account. A52s: open the chat with your Windows account. Tap the ⊕ button beside the message field. Tap **Request**. Type **0.01**. Tap **Request 0.01 IXI**.
   You should see: a card with 0.01 IXI in the chat on both. On Windows the card has two buttons, **Pay 0.01 IXI** and **Decline**.
2. Windows: click **Pay 0.01 IXI** on the card. (If the sheet **Before you pay** comes: click **Continue**.) Wait until the network fee shows. Click **Confirm & send**. In the window of Windows click **Confirm**.
   You should see: the card has no **Pay** and no **Decline** any more. It says **Pending** (or **Completed**).
3. Windows: at once scroll up until older messages load. Then scroll down to the card.
   You should see: the card is as in step 2, with no **Pay** button.
4. Windows: close Spixi. Wait 5 seconds. Press **Ctrl+F5**. Open the chat. Scroll to the card.
   You should see: **Pending** or **Completed**, no **Pay** button. If it is different (**Pay** is there again): do NOT click it. Mark Fail and tell the main chat.
5. A52s: look at the same card. Wait some minutes.
   You should see: **Completed** on both. The A52s got 0.01 IXI one time (Wallet).

Result: Pass / Fail / N/A · note:

### A-NO — A request that you declined stays declined  (`revfix13` · switch: none · the joined build)

No payment. Be fast in step 2: the scroll follows the tap within one second.

1. A52s: open the chat with your Windows account. Windows: open the chat with your A52s account. Click the ⊕ button beside the message field. Click **Request**. Type **0.01**. Click **Request 0.01 IXI**.
   You should see: a card on the A52s with **Pay 0.01 IXI** and **Decline**.
2. A52s: tap **Decline** on the card, and at once scroll up until older messages load. Then scroll down to the card.
   You should see: **Declined**, and no **Pay** button. On Windows the card says **Declined** too.
3. A52s: tap the back arrow and open the chat again.
   You should see: **Declined**.
4. A52s: close Spixi from the list of open apps (swipe it away). Open it. Open the chat. Scroll to the card.
   You should see: **Declined**, no **Pay** button. If it is different: do NOT tap **Pay**. Mark Fail and tell the main chat.

Result: Pass / Fail / N/A · note:

### A-SEND — An ordinary payment says "Sent"  (`revfix13` · switch: none · the joined build)

One payment of 0.01 IXI, from the A52s to Windows.

1. A52s: in the chat with your Windows account tap the ⊕ button, then **Pay**. Type **0.01**. Wait until the network fee shows. Tap **Review**. (If the sheet **Before you pay** comes: tap **Continue**.) Tap **Confirm & send**. In the window of the phone tap **Cancel**.
   You should see: you are back at **Review payment**, with no red text. Nothing was sent.
2. A52s: tap **Confirm & send** again. In the window of the phone tap **Confirm**. (With "Confirm payments" on, the phone asks for your fingerprint or pattern: give it.)
   You should see: the button says **Sent**, then the page closes. ONE payment card stands in the chat. After some minutes it says **Completed**.

Result: Pass / Fail / N/A · note:

### W-MUCH — Too large an amount keeps its text  (`revfix13` · switch: none · the joined build)

No payment.

1. Windows: in the chat with your A52s account click the ⊕ button, then **Pay**. Type **999999999**. Wait 3 seconds.
   You should see: a red line **More than your … IXI** (with your own balance), and **Review** cannot be clicked.
2. Windows: click the back arrow at the top of this page.
   You should see: the chat, with no new payment card.

Result: Pass / Fail / N/A · note:
