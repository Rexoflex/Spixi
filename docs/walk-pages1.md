# Walk — pages1 (the panels, the looks, the signs)

The same cards are the private page "Spixi walk · pages1". Both are made from one list.

**NOT YET: this needs the joined build.** The main chat tells you when it is there and gives you the lines for the build.

You need Windows and the A52s, each with its own test account, contacts of each other. Spixi is set to **English**. Never `adb uninstall`, never `pm clear`, never Delete account. **No card sends IXI.**

## Part 1 · The build (about 2 minutes, after the main chat gave you the lines)

### BUILD — The build is the new one  (Windows + A52s)

1. **Windows:** Get and build the joined branch with the lines that the main chat gives you; Start Spixi with **Ctrl+F5** · **A52s:** Install the Android build of the same branch, over the old one.
   You should see: Spixi starts on both, with your test accounts and your chats.
   If it is different: A build error: stop and paste it in the main chat.
2. **Windows:** Go to Wallet; Press **Receive**, then press the Tab key five times.
   You should see: The frame goes from button to button in the Receive page only.
   If it is different: The frame is on something of the Wallet behind it: the old build runs, stop.
   Then: Press the back arrow.

Result: Pass / Fail / N/A · note:

## Part 2 · Windows alone (about 22 minutes)

### W-KEYS — The keyboard stays in the panel  (Windows)

1. **Windows:** In Chats press the Tab key until the button for a **new chat** has a frame; Press **Enter**; Press the Tab key about 30 times and watch the frame.
   You should see: The New chat panel opens. The frame goes through the panel and through the bar on the left side. It never goes to a chat that is behind the panel.
2. **Windows:** Go with the Tab key to the back arrow of the panel; Press **Enter**; Press the Tab key one time.
   You should see: The panel closes, and the frame is on the new chat button again. It goes on from there.
3. **Windows:** Do the same with **Contacts**, and in Wallet with **Send**.
   You should see: The same: in, around, and back to the button that you pressed.
4. **Windows:** Click **Contacts** with the mouse, then the back arrow with the mouse.
   You should see: Everything is as before. No frame comes anywhere.
5. **Windows:** Go to Account › About, open **Terms of Use**; Press the Tab key until the text has a frame; Press the arrow key down, then **Page Down**.
   You should see: The text goes up.
   Then: Press **Escape**: it closes.

Result: Pass / Fail / N/A · note:

### W-LOOK — Softer dark text, the quote box, a hover on small buttons  (Windows)

- **The chat of the agent** = the chat with your agent that is an agent chat already: soft bubbles, the robot head on the picture.

1. **Windows:** Set the theme to **Dark**; Look at the list of chats and at a chat with long messages.
   You should see: The second line of each chat and the messages of the other side are a little softer than before. All of it reads well.
   Then: Your word in the note: right, too soft, or too bright.
2. **Windows:** Set the theme to **Light**; In the chat of the agent reply to one of its answers, and look at your own message.
   You should see: The quote stands in a light box in your own bubble.
3. **Windows:** Move the mouse, without a click, over: **Advanced** in Account › Backup · **Learn how** in Apps › Add app · **Select** in Account › Downloads · the short address in the window of your own address; A message says **Not delivered · Tap to retry**: move the mouse over these words too.
   You should see: A soft grey comes behind each one and goes with the mouse. No text and no button moves.
   If it is different: Downloads is empty, so there is no **Select**: go on.
   Then: Take your own theme back.

Result: Pass / Fail / N/A · note:

### W-CODE — Copy on a code block  (Windows + A52s)

1. **Windows:** In a normal chat with the A52s paste this and send it:; `Run this: /  / adb devices /  / and tell me` (the middle part between two lines of three back quotes).
   You should see: The line **adb devices** stands in a box, with a button **Copy** at its top right corner. Copy covers no letter of the code.
2. **Windows:** Click **Copy**; Click into the field and press Ctrl+V.
   You should see: The button says **Copied** for two seconds. The field has **adb devices** and nothing else.
   Then: Empty the field.
3. **A52s:** Do the same in this chat: tap **Copy**, then paste in the field.
   You should see: The same.
   Then: Empty the field.
4. **Windows:** Look at an answer with a code block in the chat of the agent.
   You should see: Its Copy is as before.
   If it is different: There is none: go on.

Result: Pass / Fail / N/A · note:

### W-WALLET — The wallet: search by address, a long amount  (Windows)

- **No card sends IXI.** Never press **Confirm & send**.

1. **Windows:** Open a contact that sent you a payment one time, and copy the address; Go to Wallet, and paste it in **Search transactions**.
   You should see: The payments with this contact stay in the list.
   If it is different: The list is empty: mark Fail.
   Then: Empty the search field.
2. **Windows:** Press **Send**, choose a contact, and type **1234567.12345678**; Make the window as narrow as it goes, and wide again.
   You should see: You see every digit in both widths. The digits get smaller, they are never cut.
   Then: Go back with the arrow. Send nothing.

Result: Pass / Fail / N/A · note:

### W-BACKUP — A button that says only what happened  (Windows + A52s)

1. **Windows:** Go to Account › Backup, press **Back up now**; In the window for the place press **Cancel**.
   You should see: The button still says **Back up now**. The date above it did not change.
   If it is different: It says **Backed up**: mark Fail.
2. **Windows:** Press **Back up now** again and save the file.
   You should see: The button says **Backed up**, and the line above it has the date of now.
3. **A52s:** Do both on the phone: go back out of the window of Android one time, then save one time.
   You should see: The same.
   If it is different: Some phones only share a file: write in the note what you saw.
4. **Windows:** Go to Account › Developer, press **Send log**, and cancel the window if one comes.
   You should see: The button works for a second, then it says **Send log** again. It never says **Sent**.
   If it is different: There is no **Send log**: go on.

Result: Pass / Fail / N/A · note:

### W-INFO — The page of a contact, and a very long link  (Windows)

1. **Windows:** Open the chat info of a contact with whom you have **no** group together.
   You should see: There is no part about groups that you are both in, and nothing jumps when the page opens.
2. **Windows:** Open the chat info of a contact with whom you have a group together.
   You should see: The part with the group is there, as before.
3. **Windows:** Look at the pictures under Media.
   You should see: The corners are as round as those of the other cards.
   If it is different: No pictures: go on.
4. **Windows:** In a chat send yourself or the A52s a very long link: take any link and add 40 times **/abcdefghij**; Click it in the message.
   You should see: Spixi asks first. The two buttons are in view, and the text above them scrolls.
   Then: Press **Cancel**.

Result: Pass / Fail / N/A · note:

## Part 3 · The phone, and both together (about 22 minutes)

### ADD — After a request the Chats list opens  (Windows + A52s)

- You need one address that is **no** contact on Windows and one that is none on the A52s: a third test account, or remove a contact that you do not need and take its address.
- **Careful:** Never press Delete account on a test account.

1. **Windows:** Press **Contacts**, then **Add contact**; Choose **Enter or paste a Spixi address**, paste the address, press **Send request**.
   You should see: The Chats list opens. The new contact stands in it, with **request sent**.
   If it is different: The Contacts panel is still open: mark Fail.
2. **Windows:** Click a chat, then go to Wallet and back to Chats.
   You should see: Contacts never opens by itself.
3. **A52s:** Do the same on the phone; Then press the back button of the phone one time.
   You should see: The Chats list opens. Back does not open Contacts again.
4. **A52s:** Press **Add contact** one more time and paste the address of a contact that you have.
   You should see: The card for a known address comes, as before, and you stay on this page.
   Then: Go back.

Result: Pass / Fail / N/A · note:

### LIST — The rows of the list  (Windows + A52s)

- **No card sends IXI.** A payment that is in a chat already is enough.

1. **Both:** Look at a chat in the list whose last message is a payment.
   You should see: There is no clock and no tick on this row.
   If it is different: No such row: go on.
2. **A52s:** Turn the network off (flight mode); Send a text to Windows, and go back to the list.
   You should see: The row has the sign of a message that waits, as before.
   Then: Turn the network on again: the sign becomes a tick.

Result: Pass / Fail / N/A · note:

### CALL — A call with a long name, and with the phone on its side  (Windows + A52s)

1. **A52s:** Open the contact Windows, and give it a nickname of three lines: write **Ana Maria** ten times.
   You should see: The name is saved.
2. **Windows:** Call the A52s.
   You should see: On the A52s the name has two lines and three points. **Accept** and **Decline** are whole.
3. **A52s:** Turn the phone on its side while it rings; Auto-rotate is on. Spixi does not turn: write N/A for this step in the note.
   You should see: Both buttons are whole in this position too.
   Then: Press **Accept**, wait 5 seconds, end the call.
4. **A52s:** Take the old nickname back.
   You should see: The name is as before.

Result: Pass / Fail / N/A · note:

### AGENT — The large field stays large  (A52s)

- **The chat of the agent** = the chat with your agent that is an agent chat already: soft bubbles, the robot head on the picture.
- The agent has to run for this card. It does not run: mark N/A.

1. **A52s:** In the chat of the agent send a question that needs a long answer; At once type six short lines and tap the button with the four arrows.
   You should see: The box is large.
2. **A52s:** Wait until the answer came. Touch nothing.
   You should see: The box is still large, with your text and the cursor.
   If it is different: It became small by itself: mark Fail.
3. **A52s:** Tap the button with the four arrows.
   You should see: The box is small, and the answer is there.
   Then: Empty the field.

Result: Pass / Fail / N/A · note:

### TALK — TalkBack: a new message is said one time  (Windows + A52s)

- TalkBack is the voice of Android: Settings › Accessibility › TalkBack. With it one tap chooses a thing and two taps press it.

1. **A52s:** Open the chat with Windows; Turn TalkBack on.
   You should see: The phone does not read the whole chat aloud by itself.
2. **Windows:** Send **first test**, wait 5 seconds, send **second test**.
   You should see: The phone says the name and the text one time for each.
   If it is different: It says more: write in the note what you heard, for example the whole chat, or each text two times.
3. **A52s:** Go back to Chats, open the new chat panel, and swipe to the right with one finger about 15 times.
   You should see: It goes through the panel, never to a chat behind it.
   Then: Turn TalkBack off.

Result: Pass / Fail / N/A · note:

### SCAN — The camera, and the lock  (A52s)

1. **A52s:** Open the scan page (Wallet › Send, the sign with the four corners); Lay your hand on the camera for 5 seconds.
   You should see: The picture is dark. No error comes, and the scan goes on when you take the hand away.
2. **A52s:** Tap **Torch**.
   You should see: The light of the phone goes on and off.
   If it is different: There is no **Torch**: write it in the note, this phone has a light.
   Then: Go back.
3. **A52s:** Lock Spixi in Account, or close it and start it again, so that it asks for the password; Type three letters of the password, go to the home screen of the phone, and come back.
   You should see: The field is empty.
   If it is different: This phone does not ask for a password: N/A.
   Then: Unlock.

Result: Pass / Fail / N/A · note:

## Later, on the iPhone and the Mac (not today)

### I-PAGES — The same on Apple  (iPhone)

1. **iPhone:** Add a contact: **Send request**.
   You should see: The Chats list opens, with **request sent**. A swipe back does not open Contacts again.
2. **iPhone:** Turn VoiceOver on, open a chat, and let the other side send two messages.
   You should see: Each is said one time.
   Then: Turn VoiceOver off.
3. **iPhone:** Turn the iPhone on its side while a call rings.
   You should see: Both buttons are whole.
4. **iPhone:** Look at a chat in the dark theme, at a quote, and at **Copy** on a code block.
   You should see: As on Android.

Result: Pass / Fail / N/A · note:

## What proves what

| Point | Card |
|---|---|
| B1: focus in the panels of the home page | W-KEYS · BUILD (step 2) · TALK (step 3) |
| B2: one new message, one sentence | TALK |
| B3: the long texts | W-KEYS (step 5) |
| B4: the large field | AGENT |
| Dark text, quote box, hovers | W-LOOK |
| Calls with a long name, on the side | CALL |
| Long dialogs | W-INFO (step 4) |
| Large amount | W-WALLET (step 2) |
| Long name of a member | measured in Chromium only |
| No shared group, media corners | W-INFO |
| Copy on code | W-CODE |
| Payment row | LIST |
| Backup button, Send log | W-BACKUP |
| Chats after a request | ADD |
| Torch, dark picture, unlock field | SCAN |
| Search by address | W-WALLET (step 1) |
| An address as a nickname, a wrong clock, the time on a request, Copy link, time left, the error of an old file, Max after a payment, remote pictures | pins only: they need a second app that says something false, or hours of waiting |
