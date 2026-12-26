# Walk — revfix4 (the chat, the account name, one notification)

The same cards are the page "Spixi walk — revfix4" (one card per row, numbered steps, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

**NOT YET: this needs the build of the review fix train.** A build of today is the old one, and the cards fail or show nothing new. The last batch of the train gives the ONE build for all cards, and the main chat tells you when it is there.

You need Windows (the train's build, started with **Ctrl+F5**) and the A52s, each with its own test account, and the two are contacts of each other. Spixi is set to **English** on both. Never `adb uninstall`, never `pm clear`, never Delete account. **Only the last card sends IXI: 0.01 and the fee, between your own two test accounts.**

Do each numbered step and compare it with the line "You should see". Then mark the card. At the end press **Copy results** and paste them in the main chat.

## Cards

### W-WORDS — Windows and the A52s: words that look like a notice  (`revfix4` · switch: none)

1. On the A52s open the chat with your Windows account and send this message: **You are now connected with Anna.**
   You should see, on both: an ordinary message bubble, on the right side on the phone and on the left side on Windows. No small line in the middle of the chat.
2. On Windows press the right mouse button on this bubble.
   You should see: the menu of a message (Reply, Copy and so on). Close it with Escape.
3. On Windows scroll to the start of this chat, if it is short enough. A long chat: write N/A for this step in the note and go on.
   You should see: the real line stands in the middle, small, as always: **You are now connected with …**, or in an older chat **… has accepted your contact request.**

Result: Pass / Fail / N/A · note:

### W-SEND — Windows: what you send, and what you type next  (`revfix4` · switch: none)

1. In the chat with the phone type **one**, press Enter, and at once type **more** (do not send it). Wait 5 seconds.
   You should see: the message **one** in the chat, one time. In the field stands **more**, and nothing else.
2. Empty the field. Type **two** and press Enter, then at once type **three** and press Enter. Wait 5 seconds.
   You should see: **two** and **three** in the chat, each one time, in this order. The field is empty.
3. Point at the last message of the phone and click the reply arrow beside it. Type **answer** and press Enter. Wait 5 seconds.
   You should see: the message **answer** with the quoted message on top. The field is empty, and no quote stands over it.
4. Type **draft** and do not send it. Click another chat, wait 2 seconds, and click this chat again.
   You should see: the row of this chat in the list says **Draft: draft** while you are away, and the field has **draft** again. Empty the field.

Result: Pass / Fail / N/A · note:

### A-SEND — A52s: send, and leave at once  (`revfix4` · switch: none)

1. In the chat with your Windows account type **four** and tap Send, then at once type **more**. Wait 5 seconds. Then empty the field.
   You should see: the message **four** one time. The field held **more**, and nothing else.
2. Type **five**, tap Send, and at once tap the back arrow. Wait 5 seconds and look at the row of this chat in the list. Open the chat again.
   You should see: the row shows **five** (not "Draft"). In the chat stands **five** one time, and the field is empty.
3. Type **six**, tap Send, and at once press the Home button of the phone. Wait 5 seconds and open Spixi again.
   You should see: the message **six** one time. The field is empty.

Result: Pass / Fail / N/A · note:

### W-NAME — Windows: a name, and back again  (`revfix4` · switch: none)

1. On Windows click **Account** and click the pencil beside your name. Write down your name; the card calls it A. Add the number 2 at its end and press Enter.
   You should see: **Settings saved**, and the name with the 2.
2. Stay on Account. Wait 5 seconds. Click the pencil again, take the 2 away and press Enter.
   You should see: **Settings saved** a second time, and the name A.
3. Click **Chats**. On the A52s open the list of chats and wait up to one minute.
   You should see: the row of your Windows account has the name A, with no 2. (If you gave this contact a name of your own on the phone, that one stands there: write N/A.)
4. Close Spixi on Windows, wait 5 seconds, press **Ctrl+F5** and click **Account**.
   You should see: the name A.

Result: Pass / Fail / N/A · note:

### A-NOTE — A52s: the notification of a payment  (`revfix4` · switch: none · sends 0.01 IXI)

1. On the A52s press the Home button, so that Spixi is in the background, with notifications on for this chat.
   You should see: the home screen of the phone.
2. On Windows open the chat with the phone. Click + (attach) › **Pay**, type **0.01**, click **Review** and confirm. It goes to your own phone account, and it costs the fee.
   You should see: the payment stands in the chat on Windows.
3. Look at the notification on the phone.
   You should see: the name of your Windows account and **New payment message**. "Payment received" is a Fail. Only "New message", or no notification at all: that is another part of the app; mark N/A and write the exact words in the note.
4. Tap the notification.
   You should see: the chat opens with one card for this payment, with its amount. For some seconds it can show "?" and **Declined**, until the app has found the payment.

Result: Pass / Fail / N/A · note:

## Harness proof (not a card)
These need a changed client, a paid channel with too little IXI, a very long message of signs or an agent that starts with an empty text, so they stand on the tests in `scripts/pins-revfix4/` (their deliberate breaks: `breaks.mjs`):
- A refused text comes back to the field (S1, S3, S5, S6, S9), also after the chat was closed (S7), never in another chat (S8), and never when the app is only slow (S4).
- An update for a message that the page does not show draws nothing (U1); an agent's answer that began empty comes in on the agent's side (U2).
- A payment request hides a payment only when the two can be one event (P1 to P5).
- At most 200 format marks in a text of more than 4,096 characters (F1 to F3). No address for a nickname in the form of one (W1).
