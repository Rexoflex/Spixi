# Walk — train 9 (the new chat bubbles and the message field of an agent chat: one build, one walk)

The same cards are the private page "Spixi walk · train 9" (https://claude.ai/artifact/PdvepX7SPe2LzU1RJ5qXMF; one card open at a time, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE card list. The long commands are in one script on the PC, `Claude outputs\_transfer\train9.ps1` (not in the repo).

★ **NOT YET: this needs the joined build** (`work/train9`). The main chat tells you when the compile is green.

13 cards for Windows and the A52s in four parts, about 60 minutes in all; you can stop after each part. One iPhone card is for later.

- Only TEST accounts (L149): never your own account. **No card sends IXI.**
- **Never Delete account on a test account**, never `adb uninstall`, never `pm clear`.
- Windows = Visual Studio and **Ctrl+F5**, never `dotnet build` for Windows.
- After a close, wait 5 seconds before the next start.
- Spixi is set to **English** on every device.
- Run `use-a52s.ps1` as you always do before the first `adb` line.
- You can stop after each part. Do the cards in this order.
- Are cards of train 8 still open? Do them first, on its own page: this build has another look in the chats.

## Part 1 · One set-up — about 10 minutes of work; the Android build runs alone while you do Part 2

### S-WIN — The copy, the branch and the Windows build  (new: copy, branch, build · bub1 B-BUILD (steps 1, 2, 4) · ag3 "The build" · switch: none)

1. On Windows: Have three things ready: the USB cable of the A52s, a file of 20 MB or more that is no picture (a PDF or a ZIP file) on this PC, and a small PDF on the A52s. The two test accounts have: a group with both, a mini app that both have, and a chat with a payment.
   You should see: You have them.
   If it is different: One is missing: go on, and mark the card that needs it N/A.
2. On Windows: Close Spixi and Visual Studio. Wait 5 seconds. Run this line. It copies your data folder, the page stores and the native settings to Documents. It can take some minutes.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train9.ps1" -Step copy
   ```
   You should see: **copied=True**.
   If it is different: Red text about the walk of train 8: do the step that it names on the page of train 8, then run this line again. **copied=False**, or other red text: stop and tell the main chat.
3. On Windows: Run this line. It gets the branch `work/train9`.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train9.ps1" -Step branch
   ```
   You should see: The last line says **same=True parts=3 of 3**.
   If it is different: Something else: stop and tell the main chat.
4. On Windows: Run this line. It deletes the old build folders (not your data).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train9.ps1" -Step wipe
   ```
   You should see: **wiped**.
   If it is different: Red text: close every Spixi and Visual Studio window and run it again.
5. On Windows: Open SPIXI.sln. Choose **Debug** and the Windows target. Press **Ctrl+F5**. Unlock.
   You should see: Spixi starts with your Windows test account and your chats.
   If it is different: A build error: stop and paste it in the main chat.
6. On Windows: How you see that this is the new build: leave Spixi open and run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train9.ps1" -Step win-check
   ```
   You should see: **build=NEW**.
   If it is different: **build=OLD**, or red text: stop, mark no Windows card.
7. On Windows: Go to Account › Developer. Look at the card "Release flags (a change acts after a restart)".
   You should see: One of the last rows begins with **Agent chats: the message field** and is ON.
   If it is different: The row is not there: the old build runs, stop. No **Developer** in Account: tap the Spixi logo at the top of Chats ten times, fast.

Result: Pass / Fail / N/A · note:

### S-AND — The Android build on the A52s  (bub1 B-BUILD (step 3) · ag3 "The build" · switch: none)

1. On Windows: Close Visual Studio (Spixi can stay open). Run this line. It makes the Android build; it takes some minutes. **Do Part 2 on Windows while it runs, then come back here.**
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train9.ps1" -Step android-build
   ```
   You should see: **exit=0 csErrors=0 apk=True**.
   If it is different: Something else: no Android card today, the main chat reads `train9-android-build.txt`. Do step 5 and go on with the Windows cards.
2. On the A52s: Connect the A52s by USB. Unlock it. On Windows: Run this line. It installs the build over the old one; your data stays.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train9.ps1" -Step android-install
   ```
   You should see: **Success**.
   If it is different: Something else: mark no Android card and tell the main chat. Do step 5 and go on with the Windows cards.
3. On Windows: Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train9.ps1" -Step android-check
   ```
   You should see: **build=NEW**.
   If it is different: **build=OLD**, or red text: stop, mark no Android card. Do step 5 and go on with the Windows cards.
4. On the A52s: Open Spixi by hand. Open a chat, then Wallet, Apps and Account. Go to Account › Developer, the card "Release flags".
   You should see: Your chats are there, and every page opens as before. One of the last rows begins with **Agent chats: the message field** and is ON.
   If it is different: No **Developer** in Account: tap the Spixi logo at the top of Chats ten times, fast.
5. On Windows: Open SPIXI.sln again: **Debug**, the Windows target. If Spixi is open, close it and wait 5 seconds. Press **Ctrl+F5** one time now.
   You should see: Spixi starts. This one start takes some minutes, because the Android build emptied a build folder.

Result: Pass / Fail / N/A · note:

## Part 2 · Windows alone — about 13 minutes

### W-DOTS — Windows, with the mouse and the keyboard: three dots beside a message  (bub1 W-DOTS · new: step 6, the dots in the chat of the agent (the join of the two batches) · switch: none)

**The chat of the agent** = the chat with your agent that is an agent chat already: soft grey bubbles, the robot head on the picture. The agent does not have to run; no card needs an answer.

1. On Windows: Open a chat with a contact. Point with the mouse at a message of the other side, at one of yours, at a file and at a payment.
   You should see: A round button with three dots beside each one (on the left of your own messages). There is no arrow for a reply any more. A call card has no button.
   If it is different: One of them is not in this chat: look at it in another chat, or later in Part 3.
2. On Windows: Click the three dots of a short message. Wait one second. Click the same place again.
   You should see: The same menu as with the right mouse button, beside the message, with **Reply** on top. The page does not go dark. The second click closes it.
   Then: Open it again and click **Reply**: the quote stands over the field. Press **Escape**.
3. On Windows: Double-click on the empty place beside a message.
   You should see: The quote stands over the field, as before.
   Then: Press **Escape**.
4. On Windows: Click into the field. Press **Shift+Tab** until a message has a frame. Go with the arrow up to a plain text message of the other side. Press **Tab**.
   You should see: The frame goes from message to message. After Tab the three dots of this message have the frame.
5. On Windows: Press **Enter**. Press **Tab** and look. Press **Escape**.
   You should see: The menu opens, and after Tab a sign in it has a frame. After Escape the menu is gone and the three dots have the frame again.
6. On Windows: Open the chat of the agent. Point at one of its answers.
   You should see: The round button with the three dots stands inside the grey bubble, at the end of the line with the time. It covers no word.

Result: Pass / Fail / N/A · note:

### W-LARGE — Windows: six lines, the large field, Send  (ag3 W-LARGE · ag3 EDGE (step 4) · switch: AgentField ON)

**The chat of the agent** = the chat with your agent that is an agent chat already: soft grey bubbles, the robot head on the picture. The agent does not have to run; no card needs an answer.

1. On Windows: Open the chat of the agent. Make the window narrow, then wide again.
   You should see: The message field is one box with two rows: the word **Message** on top, and below it the plus sign, **Aa** and at the end the round blue button. In the narrow window a thin strip of the background is on both sides of the grey bubbles. (In a wide window the messages stand in a column in the middle, as before.).
2. On Windows: Type **line 1**. Press Shift+Enter, and go on like this up to **line 6**.
   You should see: The box grows. From line 4 on a small button with four arrows stands in its top corner on the right.
3. On Windows: Move the mouse over the plus sign, over **Aa** and over the button with the four arrows. Do not click. There is an answer with a code block in the chat: move the mouse over **Copy** there too. Press the mouse button on **Aa**, hold it, move the pointer away and let go.
   You should see: A soft grey comes behind each one and goes with the mouse. While you press, the grey is stronger. Nothing opens.
4. On Windows: Click the button with the four arrows.
   You should see: The box goes up to the top bar. The six lines stay, and the cursor still blinks after line 6.
5. On Windows: Press Shift+Enter and type **line 7**. Press **Escape**.
   You should see: **line 7** is there. After Escape the box is small again, with all seven lines, and the last message stands right above the box.
6. On Windows: Press **Ctrl+Z** one time. Press **Ctrl+Y** one time.
   You should see: After Ctrl+Z words that you typed go away (it can be all of them). After Ctrl+Y they are back.
7. On Windows: Click the button with the four arrows. Press **Enter**.
   You should see: The message goes out, as in every chat on Windows. The field is small and empty, and your message is the last one in the chat.

Result: Pass / Fail / N/A · note:

### W-REPLY — Windows: a reply and an edit in the large field  (ag3 W-REPLY (the way to the reply is the three dots of bub1 now) · switch: AgentField ON)

**The chat of the agent** = the chat with your agent that is an agent chat already: soft grey bubbles, the robot head on the picture. The agent does not have to run; no card needs an answer.

1. On Windows: In the chat of the agent type **my draft**. Point at the last message of the agent. Click its three dots, then **Reply**.
   You should see: The message that you answer is the first line inside the box, over its full width, with a thick line on its left side. **my draft** stands below it.
2. On Windows: Write four more lines (Shift+Enter). Click the button with the four arrows.
   You should see: The box is large. The message that you answer stays its first line, and the button stands under it, not on it.
3. On Windows: Double-click a word of your text. Click **B** in the bar that comes. Click **Aa**.
   You should see: The bar with **B**, *I* and so on comes under the large box and covers nothing. The word gets a star on each side. After the click on **Aa** the bar goes away.
4. On Windows: Press **Escape** one time, look, then one more time.
   You should see: The first time the box becomes small, and the reply is still there. The second time the reply goes away. Your text stays both times.
5. On Windows: Empty the field and type **my draft** again. Click your own last message with the right mouse button and choose **Edit**. It needs a check mark. With a small clock beside it, wait a moment. The button with the four arrows is there: click it.
   You should see: The text of that message stands in the box, and the round button shows a check mark. It does nothing until you change the text.
6. On Windows: Click the cross in the first line of the box. The box is still large: press **Escape**.
   You should see: The edit goes away, and **my draft** is back in the field.
   Then: Empty the field.

Result: Pass / Fail / N/A · note:

## Part 3 · Both devices: the new bubbles — about 24 minutes

### FILE — A file on its way: it runs, it stops, it goes on  (bub1 W-FILE · bub1 B-STOP · switch: none)

Windows and the A52s, each with its own test account, contacts of each other. **No card sends IXI.**

**Three new English texts to read.** Do they sound right? Write your word in the note:
- **Waiting** — nobody took the file yet
- **42% · keep Spixi open** — the file is on its way
- **Click to load** — on a computer; a phone says **Tap to load** as before

1. On Windows: In the chat with the A52s send the file of 20 MB or more. Look at once at your own message, before the phone takes the file.
   You should see: The name of the file, and one line under it: **Waiting · keep Spixi open**. On the left a round button with a cross.
2. On the A52s: Look at the message.
   You should see: A round button with an arrow down, the name, and one line with the size and **Tap to load**.
   If it is different: The phone loads it by itself: that is right, go on with step 3.
3. On the A52s: Tap the message. It runs already: only look. On Windows: Look at your message.
   You should see: On the A52s a ring runs around the arrow, and the line says for example **42% · keep Spixi open**. On Windows the same, with an arrow up and to the right. The cross is gone. The bubble does not grow and does not shrink.
4. On Windows: When the line shows about 20 %, close Spixi. On the A52s: Go back to the list of chats. Wait 30 seconds. Open the chat again.
   You should see: The line on the A52s says **Paused** and the per cent, not "Tap to load".
   If it is different: The file was here before you closed Spixi: press **Ctrl+F5**, then do steps 1 to 4 again with a larger file.
5. On Windows: Press **Ctrl+F5**. Open the chat. Wait up to two minutes.
   You should see: On the A52s the per cent runs again. At the end, on both: the sign of the file (for example PDF) in place of the round button, and its type and size. The bubble did not grow and did not shrink.
   If it is different: It does not go on: write in the note how long you waited.
6. On Windows: Click the message. On the A52s: Tap the message.
   You should see: The file opens, on each device.
7. On Windows: Send one more file of 20 MB or more. At once click the cross in the round button, before the phone takes it. Spixi asks first: confirm.
   You should see: The message goes away, as before. The phone does not load this file.
8. On the A52s: Send the small PDF to Windows. On Windows: Look at the message before you click it. Click it.
   You should see: A round button with an arrow down, and a line with the size and **Click to load**. After the click it loads and gets the sign PDF.
   If it is different: Windows loads it by itself: write that in the note.

Result: Pass / Fail / N/A · note:

### CARDS — The payment cards and the call cards  (bub1 B-PAY · bub1 B-CALL · switch: none)

Windows and the A52s, each with its own test account, contacts of each other. **No card sends IXI.**

1. On both: Open a chat that has payments, on Windows and on the phone.
   You should see: On the left the face of the other person with a small circle: a green arrow down for money that came, an arrow up for money that went. Then the label, the amount and the time. A payment that is done has a small tick beside the time.
2. On Windows: Click the face on one payment that is done.
   You should see: Its details, as before.
   Then: Close them.
3. On the A52s: Open the chat with Windows. Tap the plus sign › **Request** and ask for **0.01**.
   You should see: On Windows: the request with the buttons **Decline** and **Pay 0.01 IXI**, side by side. On the A52s: **You requested · Pending** with a small clock, and **Cancel request**.
4. On Windows: Click **Decline**. Spixi asks first: confirm.
   You should see: On Windows: **You declined**, the amount is struck through, a small cross, and no buttons. On the A52s: **Request declined**.
5. On the A52s: Call Windows. On Windows: Do not answer. On the A52s: End the call after some seconds.
   You should see: On Windows a card with the face and a small red telephone sign, the words **Missed call** in red, the time, and one round button with a telephone.
6. On Windows: Click the round button with the telephone. On the A52s: Answer. Wait 5 seconds and end the call.
   You should see: On both a card with the kind of the call, and under it how long it was and the time in one line. No red.

Result: Pass / Fail / N/A · note:

### APP — An app invite  (bub1 B-APP · switch: none)

Windows and the A52s, each with its own test account, contacts of each other. **No card sends IXI.**

1. On Windows: Click the plus sign › **App invite**. Invite the phone to a mini app that both have.
   You should see: On the A52s: a card with a coloured picture area on top, the sign of the app in it, the name of the app, **Invited you to join**, and the buttons **Decline** and **Join**. On Windows: a small card with the sign of the app, **Invite sent** and a small clock, with **Cancel** and **Launch app**.
2. On the A52s: Tap **Decline**.
   You should see: The card is small now: **You declined this invite**. No picture area, no buttons.
3. On Windows: Invite again. On the A52s: Tap **Join**. Close the app and go back to the chat.
   You should see: The small card says **You joined this app** and has one round button.
   Then: Tap the round button: the app opens again.

Result: Pass / Fail / N/A · note:

### QUOTE — Quotes, in light and dark, and the strip beside the bubbles of the agent  (bub1 B-QUOTE · ag3 EDGE (steps 1, 3) · switch: none)

**The chat of the agent** = the chat with your agent that is an agent chat already: soft grey bubbles, the robot head on the picture. The agent does not have to run; no card needs an answer.

1. On Windows: In a chat reply to a text, to a photo and to a file. There is no photo in the chat: send one first. On the A52s: Do the same one time.
   You should see: Each quote is a box with round corners, with a straight line on its left side. In a bubble of the other side the box and the line have the colour of the person that is quoted. In your own bubble the line is white. A long text has two lines and then three points. While you write the reply, the line over the field is as thick.
   If it is different: Known, no Fail: in the chat of the agent in the light theme the box in your OWN bubble is so pale that you nearly see only the line and the text.
2. On the A52s: Open the chat of the agent and look at its answers.
   You should see: The grey bubbles do not touch the edges of the screen any more: a thin strip of the background, the same on the left and on the right.
3. On both: Change the theme of Spixi (Light / Dark). Look at the quotes again. On the A52s: Look at the chat of the agent again.
   You should see: Every quote reads well. No quote is a black box. The same thin strip beside the bubbles of the agent.
   Then: Take your own theme back.
4. On Windows: Open Chat appearance and try three or four bubble colours. Look at a quote in one of your own bubbles each time.
   You should see: The name and the text in the quote read well on each colour.
   Then: Take your own colour back.

Result: Pass / Fail / N/A · note:

### WAIT — A photo, a GIF and a voice message that wait for a tap  (bub1 B-WAIT · switch: none)

Windows and the A52s, each with its own test account, contacts of each other. **No card sends IXI.**

You need a group with both devices.

1. On the A52s: Open Account › Privacy and set **Load pictures and GIFs** to off. On Windows: Send a photo to the phone. Send a GIF: paste a link of a GIF from tenor.com that ends with .gif.
   You should see: On the A52s the photo is a calm square with one round button with an arrow, and its size. The GIF is a clear tile with an edge, a round button, and the words **Tap to load · tenor.com**.
2. On the A52s: Tap the photo, then the GIF.
   You should see: Both load. The photo comes in the same square; the messages under it do not move.
3. On Windows: In the group record a voice message and send it. On the A52s: Look at it before you tap it.
   You should see: The round button has an arrow down, and the line says **Tap to load** with a size.
   If it is different: It has a play sign and a length: it is loaded already. Write that in the note.
4. On the A52s: Tap the round button.
   You should see: It loads and plays, and then it shows its length.
5. On the A52s: Set **Load pictures and GIFs** back to what it was.
   You should see: It is as before.

Result: Pass / Fail / N/A · note:

## Part 4 · The phone, and a normal chat — about 13 minutes

### A-LARGE — A52s: the large field with the keyboard, the back button, a long text  (ag3 A-LARGE · ag3 A-PASTE · switch: AgentField ON)

**The chat of the agent** = the chat with your agent that is an agent chat already: soft grey bubbles, the robot head on the picture. The agent does not have to run; no card needs an answer.

1. On the A52s: Open the chat of the agent. Tap the field. Type six short lines (the Enter key of the keyboard makes a new line).
   You should see: The box with its two rows stands right above the keyboard. It grows, and from line 4 on the button with the four arrows is in its top corner.
2. On the A52s: Tap the button with the four arrows. Type some more words.
   You should see: The box fills the place between the top bar and the keyboard. The keyboard stays, and the row with the plus sign and the round button stands right above it. The words come at the place of the cursor.
3. On the A52s: Press the back button of the phone one time.
   You should see: The keyboard goes. The box is still large, now down to the bottom of the screen.
4. On the A52s: Press the back button one more time.
   You should see: The box is small. You are still in the chat, and your text is there.
5. On the A52s: Tap the button with the four arrows. Turn the phone on its side, and turn it back. Auto-rotate is on. Spixi does not turn: write N/A for this step in the note.
   You should see: Your text is still there each time, and the round button is never hidden.
6. On the A52s: The box is still large: tap the button with the four arrows, so that it is small. Empty the field. Copy a few paragraphs of any long text (a news page in the browser). Hold your finger on the field and choose **Paste**.
   You should see: The box grows to about 5 to 7 lines and no more. The last line is in view, and the upper edge of the text is faded.
7. On the A52s: Tap the button with the four arrows. Scroll in the text to its start. Tap the button again.
   You should see: Large: much more of the text. Small again: the place of the cursor is in view (the end of the text).
8. On the A52s: Leave the chat with the arrow in the top bar. Open it again.
   You should see: The whole text is still there, in the small box.
9. On the A52s: Tap the button with the four arrows, then the round button.
   You should see: The message goes out one time. The field is small and empty, and the chat stands at its end.

Result: Pass / Fail / N/A · note:

### A-TOOLS — A52s: attach, voice, bold, a reply, and select  (ag3 A-TOOLS · ag3 EDGE (step 2) · switch: AgentField ON)

**The chat of the agent** = the chat with your agent that is an agent chat already: soft grey bubbles, the robot head on the picture. The agent does not have to run; no card needs an answer.

1. On the A52s: In the chat of the agent type six short lines and make the field large. Tap the plus sign.
   You should see: The tiles (Photos, Send file and so on) come where the keyboard was. The box stays large above them, with your text.
2. On the A52s: Tap the plus sign again (it is a cross now).
   You should see: The tiles go away. Your text is still there, and the box is still large.
3. On the A52s: Make the field small and empty it. Tap the microphone. The phone asks for it: allow it and tap again. Wait 3 seconds and tap the sign of the bin.
   You should see: The bar of the recording has the same height as the box had. After the bin the box is back, small and empty.
4. On the A52s: Tap a free place in the box, beside **Aa**.
   You should see: The keyboard comes, as after a tap on the word **Message**.
5. On the A52s: Type a word. Hold your finger on it until it is selected. Tap **B** in the bar that comes under the box.
   You should see: The word gets a star on each side. The bar covers nothing of the box.
   Then: Empty the field again.
6. On the A52s: Hold your finger on a message of the agent and choose **Reply**. Type **thanks** and tap the round button.
   You should see: While you type, the message that you answer is the first line of the box. The answer goes out with it, and the field is empty.
7. On the A52s: Hold your finger on an answer of the agent and choose **Select**. Tap one of your own messages too.
   You should see: All round signs stand in one line, those of the answers and those of your messages.
   Then: Close it with the cross.

Result: Pass / Fail / N/A · note:

### NORMAL — A normal chat is as before, and the switch off  (ag3 W-NORMAL · ag3 A-NORMAL · ag3 OFF · switch: AgentField ON, then OFF, then ON)

★ Do step 6 also when you stop before the end: it turns the switch on again.

1. On Windows: Open a chat with a contact that is no agent chat. Type eight short lines with Shift+Enter.
   You should see: The field of always: one row, the plus sign on the left inside the box, **Aa** on the right in it, the round button beside the box. It grows up to 5 lines, then the text scrolls. No button with four arrows comes.
   Then: Delete the text.
2. On Windows: Open a group.
   You should see: The same field.
3. On the A52s: Open a chat with a contact that is no agent chat. Tap the field and type eight short lines.
   You should see: The field of always: the plus sign and **Aa** are in one row with the text, the round button is beside the box. It grows up to 5 lines, then the text scrolls. No button with four arrows comes.
4. On the A52s: Press the back button one time for the keyboard, and one time more.
   You should see: The second time you leave the chat, as always.
   Then: Open it again and delete the text.
5. **The switch off.** On both: Open Account › Developer, the card "Release flags (a change acts after a restart)". Switch the row **Agent chats: the message field** off. Close Spixi, wait 5 seconds, start it again (on Windows: **Ctrl+F5**). Open the chat of the agent.
   You should see: The look of the bubbles is as before, but the message field is the one of every chat: one row. It grows up to 5 lines and has no button with four arrows.
6. **The switch on again.** On both: Switch the row on again. Close Spixi, wait 5 seconds, start it again (on Windows: **Ctrl+F5**). Open the chat of the agent.
   You should see: On both the chat of the agent has the box with two rows again.

Result: Pass / Fail / N/A · note:

## Later, on the iPhone — not today

### I-LOOK — iPhone: the look of the bubbles, and the large field  (bub1 I-LOOK · new: step 3, the look on Apple that ag3 still owes · switch: AgentField ON)

On the next iPhone build that has this train. The pages changed, so `obj` and `bin` are wiped before it.

1. On the iPhone: Open a chat that has a payment, a call, a file, a photo, a voice message and a quote. Look at it in light and in dark.
   You should see: The same look as on the A52s. No text runs out of its bubble, no round button is cut, and nothing has a blue or grey frame that the A52s does not have.
2. On the iPhone: Press long on a message.
   You should see: The menu as before. There are no three dots beside a message on a phone.
3. On the iPhone: Open the chat of the agent. Type six short lines. Tap the button with the four arrows.
   You should see: The box fills the place between the top bar and the keyboard, and the row with the round button stands right above the keyboard.

Result: Pass / Fail / N/A · note:

## Which card of a batch is in which card here

| Before | Now |
|---|---|
| bub1 B-BUILD | S-WIN (steps 3, 4, 5, 6) · S-AND (steps 1, 2, 3) |
| bub1 W-FILE | FILE (steps 1, 2, 3, 5, 6) |
| bub1 B-STOP | FILE (steps 3, 4, 5, 7) |
| bub1 B-PAY | CARDS (steps 1, 2, 3, 4) |
| bub1 B-CALL | CARDS (steps 5, 6) |
| bub1 B-APP | APP |
| bub1 B-QUOTE | QUOTE (steps 1, 3, 4) |
| bub1 B-WAIT | WAIT |
| bub1 W-DOTS | W-DOTS (steps 1 to 5) |
| bub1 I-LOOK | I-LOOK (steps 1, 2) |
| ag3 "The build" | S-WIN (step 7) · S-AND (step 4) |
| ag3 W-LARGE | W-LARGE |
| ag3 W-REPLY | W-REPLY |
| ag3 W-NORMAL | NORMAL (steps 1, 2) |
| ag3 A-LARGE | A-LARGE (steps 1 to 5) |
| ag3 A-PASTE | A-LARGE (steps 6 to 9) |
| ag3 A-TOOLS | A-TOOLS (steps 1 to 6) |
| ag3 A-NORMAL | NORMAL (steps 3, 4) |
| ag3 EDGE | QUOTE (steps 2, 3) · A-TOOLS (step 7) · W-LARGE (step 1) |
| ag3 OFF | NORMAL (steps 5, 6) |
| new | W-DOTS (step 6): the dots in the chat of the agent · FILE (step 8): the words on a computer · I-LOOK (step 3) |

## Harness proof (not a card)

What no card can show stands in `docs/walk-bub1.md` ("Harness proof") and in `docs/review-brief-ag3.md`.
