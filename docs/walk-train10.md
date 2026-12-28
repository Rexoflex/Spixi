# Walk — train 10 (one build, one walk: the chat bubbles, the field of an agent chat, the theme, payment requests, push, Delete account)

The same cards are the private page "Spixi walk · train 10" (https://claude.ai/artifact/GkzF3qHoYQn38XQnGVT4rm): one card open at a time, a Copy button per command, Pass / Fail / N/A, a note, "Copy results". This file and the page are made from ONE card list. The long commands are in two scripts on the PC, `train10.ps1` and `small1-theme.ps1` in `Claude outputs\_transfer` (not in the repo).

★ **NOT YET: this needs the build of train10** (`work/train10`). The main chat tells you when the compile is green.

The steps of the card of `revfix2` are private: this file gives their place only.

14 cards for Windows and the A52s in 5 parts, about 89 minutes in all (an estimate). The part "If you have time" is not needed for the merge. iPhone cards are for later.

- Only TEST accounts (L149): never your own account.
- Payments: two of 0.01 IXI in all, cards PAY and SENT, between your own two test accounts.
- **Never Delete account on a test account**: only in the second copy SpixiProbe (Part 5), and in the walk folder of W-PASS, never `adb uninstall`, never `pm clear`, never "Force stop".
- Windows = Visual Studio and **Ctrl+F5**, never `dotnet build` for Windows.
- After a close, wait 5 seconds before the next start.
- Spixi is set to **English** on every device.
- Run `use-a52s.ps1` as you always do before the first `adb` line.
- You can stop after each part. Do the cards in this order.

## Part 1 · One set-up — about 12 minutes of work; the Android build runs alone while you do Part 2

### S-WIN — The copy, the branch and the Windows build  (new: copy, branch, build · bub1 B-BUILD · ag3 "The build" · small1 SYNC (step 1) · switch: none)

You need: Windows.

1. **Windows:** Have three things ready: the USB cable of the A52s, a file of 20 MB or more that is no picture (a PDF or a ZIP file) on this PC, and a small PDF on the A52s. The two test accounts have: a group with both, a mini app that both have, a chat with a payment, and a chat with each other of more than 60 messages. Each of the two accounts has 0.1 IXI: the cards PAY and SENT send 0.01 IXI one time each, and the two payments and their fees are at most 0.08 IXI together. Best in the morning: Spixi on Windows was closed for one hour or longer before you begin.
   You should see: You have them.
   If it is different: One is missing: go on, and mark the card that needs it N/A.
2. **Windows:** Close Spixi and Visual Studio. Wait 5 seconds. Run this line. It copies your data folder, the page stores and the native settings to Documents. It can take some minutes.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step copy
   ```
   You should see: **copied=True**.
   If it is different: Red text about a walk that is not put back: do the step that it names, then run this line again. **copied=False**, or other red text: stop and tell the main chat.
3. **Windows:** Run this line. It gets the branch `work/train10`.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step branch
   ```
   You should see: The last line says **same=True parts=4 of 4**.
   If it is different: Something else: stop and tell the main chat.
4. **Windows:** Run this line. It deletes the old build folders (not your data).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step wipe
   ```
   You should see: **wiped**.
   If it is different: Red text: close every Spixi and Visual Studio window and run it again.
5. **Windows:** Open SPIXI.sln. Choose **Debug** and the Windows target. Press **Ctrl+F5**. Unlock.
   You should see: Spixi starts with your Windows test account and your chats.
   If it is different: A build error: stop and paste it in the main chat.
6. **Windows:** How you see that this is the new build: leave Spixi open and run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step win-check
   ```
   You should see: **build=NEW**.
   If it is different: **build=OLD**, or red text: stop, mark no Windows card.
7. **Windows:** Go to Account › Developer. Look at the card "Release flags (a change acts after a restart)".
   You should see: One of the last rows begins with **Agent chats: the message field** and is ON.
   If it is different: The row is not there: the old build runs, stop. No **Developer** in Account: tap the Spixi logo at the top of Chats ten times, fast.
8. **Windows:** Click **Wallet** and look at the line **Checking for your transactions**. You can go on with the next card while it runs; look again after 15 minutes. Was Spixi on Windows closed for less than one hour before step 2? Write that in the note: then this step shows little.
   You should see: The line goes away after some minutes at most. It can be so short that you do not see it. The payments that you had are all there.
   If it is different: It is still there after 15 minutes: write the time in the note and mark Fail.

Result: Pass / Fail / N/A · note:

### S-AND — The Android build on the A52s  (bub1 B-BUILD (step 3) · ag3 "The build" · switch: none · pushfix P-BUILD (step 1))

You need: Windows, A52s.

1. **Windows:** Close Visual Studio (Spixi can stay open). Run this line. It makes two Android builds: Spixi Dev, and a second copy with the name SpixiProbe for Part 5. It takes some minutes. **Do Part 2 on Windows while it runs, then come back here.**
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step android-build
   ```
   You should see: Two lines: **exit=0 csErrors=0 apk=True**, and **second copy: exit=0 apk=True**.
   If it is different: The first line is different: no Android card today, the main chat reads `train10-android-build.txt`. Do step 5 and go on with the Windows cards. Only the second line is different: mark P-NEW and P-DEL N/A, "needs a spare phone". Everything else goes on.
2. **A52s:** Connect the A52s by USB. Unlock it.
   **Windows:** Run this line. It installs the build over the old one; your data stays.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step android-install
   ```
   You should see: **Success**.
   If it is different: Something else: mark no Android card and tell the main chat. Do step 5 and go on with the Windows cards.
3. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step android-check
   ```
   You should see: **build=NEW**.
   If it is different: **build=OLD**, or red text: stop, mark no Android card. Do step 5 and go on with the Windows cards.
4. **A52s:** Open Spixi by hand. Open a chat, then Wallet, Apps and Account. Go to Account › Developer, the card "Release flags".
   You should see: Your chats are there, and every page opens as before. One of the last rows begins with **Agent chats: the message field** and is ON.
   If it is different: No **Developer** in Account: tap the Spixi logo at the top of Chats ten times, fast.
5. **Windows:** Open SPIXI.sln again: **Debug**, the Windows target. If Spixi is open, close it and wait 5 seconds. Press **Ctrl+F5** one time now.
   You should see: Spixi starts. This one start takes some minutes, because the Android build emptied a build folder.

Result: Pass / Fail / N/A · note:

## Part 2 · Windows alone, while the build runs — about 12 minutes

### W-DOTS — Windows, with the mouse and the keyboard: three dots beside a message  (bub1 W-DOTS · new: step 6, the dots in the chat of the agent (the join of the two batches) · switch: none)

You need: Windows.
- **The chat of the agent** = the chat with your agent that is an agent chat already: soft grey bubbles, the robot head on the picture. The agent does not have to run; no card needs an answer.

1. **Windows:** Open a chat with a contact. Point with the mouse at a message of the other side, at one of yours, at a file and at a payment.
   You should see: A round button with three dots beside each one (on the left of your own messages). There is no arrow for a reply any more. A call card has no button.
   If it is different: One of them is not in this chat: look at it in another chat, or later in Part 3.
2. **Windows:** Click the three dots of a short message. Wait one second. Click the same place again.
   You should see: The same menu as with the right mouse button, beside the message, with **Reply** on top. The page does not go dark. The second click closes it.
   Then: Open it again and click **Reply**: the quote stands over the field. Press **Escape**.
3. **Windows:** Double-click on the empty place beside a message.
   You should see: The quote stands over the field, as before.
   Then: Press **Escape**.
4. **Windows:** Click into the field. Press **Shift+Tab** until a message has a frame. Go with the arrow up to a plain text message of the other side. Press **Tab**.
   You should see: The frame goes from message to message. After Tab the three dots of this message have the frame.
5. **Windows:** Press **Enter**. Press **Tab** and look. Press **Escape**.
   You should see: The menu opens, and after Tab a sign in it has a frame. After Escape the menu is gone and the three dots have the frame again.
6. **Windows:** Open the chat of the agent. Point at one of its answers.
   You should see: The round button with the three dots stands inside the grey bubble, at the end of the line with the time. It covers no word.

Result: Pass / Fail / N/A · note:

### W-LARGE — Windows: six lines, the large field, Send  (ag3 W-LARGE · ag3 EDGE (step 4) · switch: AgentField ON)

You need: Windows.
- **The chat of the agent** = the chat with your agent that is an agent chat already: soft grey bubbles, the robot head on the picture. The agent does not have to run; no card needs an answer.

1. **Windows:** Open the chat of the agent. Make the window narrow, then wide again.
   You should see: The message field is one box with two rows: the word **Message** on top, and below it the plus sign, **Aa** and at the end the round blue button. In the narrow window a thin strip of the background is on both sides of the grey bubbles. (In a wide window the messages stand in a column in the middle, as before.).
2. **Windows:** Type **line 1**. Press Shift+Enter, and go on like this up to **line 6**.
   You should see: The box grows. From line 4 on a small button with four arrows stands in its top corner on the right.
3. **Windows:** Move the mouse over the plus sign, over **Aa** and over the button with the four arrows. Do not click. There is an answer with a code block in the chat: move the mouse over **Copy** there too. Press the mouse button on **Aa**, hold it, move the pointer away and let go.
   You should see: A soft grey comes behind each one and goes with the mouse. While you press, the grey is stronger. Nothing opens.
4. **Windows:** Click the button with the four arrows.
   You should see: The box goes up to the top bar. The six lines stay, and the cursor still blinks after line 6.
5. **Windows:** Press Shift+Enter and type **line 7**. Press **Escape**.
   You should see: **line 7** is there. After Escape the box is small again, with all seven lines, and the last message stands right above the box.
6. **Windows:** Press **Ctrl+Z** one time. Press **Ctrl+Y** one time.
   You should see: After Ctrl+Z words that you typed go away (it can be all of them). After Ctrl+Y they are back.
7. **Windows:** Click the button with the four arrows. Press **Enter**.
   You should see: The message goes out, as in every chat on Windows. The field is small and empty, and your message is the last one in the chat.

Result: Pass / Fail / N/A · note:

### WORDS — The privacy text: the changed sentences, old beside new  (pushfix, step 4 · switch: none)

You need: Windows.
- These are the exact words of the policy in this build. They say what push sends, to whom, and when. English only, as today.
- **The last words are yours.**
- The changed sentences, old beside new, stand in a table on the page; the new ones are in `docs/legal/privacy-policy.md`.

1. **Windows:** Read the table above. Is each new sentence as you want to say it?
   You should see: You can say yes to each one.
   If it is different: Another word is better: write the place and your words in the note.
2. **Windows:** Look at the two rows with a star (Section 7 and Section 10).
   You should see: You know that a lawyer reads these two before the release.
3. **Windows:** The date line is not changed yet. The proposal: **Last updated: (the day of the release)**, and **Supersedes the version of 15 December 2026**.
   You should see: Yes, or your own words in the note.

Result: Pass / Fail / N/A · note:

## Part 3 · Both devices — about 34 minutes

### FILE — A file on its way: it runs, it stops, it goes on  (bub1 W-FILE · bub1 B-STOP · switch: none)

You need: Windows, A52s.
- Windows and the A52s, each with its own test account, contacts of each other. This card sends no IXI.
- **Three new English texts to read.** Do they sound right? Write your word in the note: **Waiting** — nobody took the file yet · **42% · keep Spixi open** — the file is on its way · **Click to load** — on a computer; a phone says **Tap to load** as before

1. **Windows:** In the chat with the A52s send the file of 20 MB or more. Look at once at your own message, before the phone takes the file.
   You should see: The name of the file, and one line under it: **Waiting · keep Spixi open**. On the left a round button with a cross.
2. **A52s:** Look at the message.
   You should see: A round button with an arrow down, the name, and one line with the size and **Tap to load**.
   If it is different: The phone loads it by itself: that is right, go on with step 3.
3. **A52s:** Tap the message. It runs already: only look.
   **Windows:** Look at your message.
   You should see: On the A52s a ring runs around the arrow, and the line says for example **42% · keep Spixi open**. On Windows the same, with an arrow up and to the right. The cross is gone. The bubble does not grow and does not shrink.
4. **Windows:** When the line shows about 20 %, close Spixi.
   **A52s:** Go back to the list of chats. Wait 30 seconds. Open the chat again.
   You should see: The line on the A52s says **Paused** and the per cent, not "Tap to load".
   If it is different: The file was here before you closed Spixi: press **Ctrl+F5**, then do steps 1 to 4 again with a larger file.
5. **Windows:** Press **Ctrl+F5**. Open the chat. Wait up to two minutes.
   You should see: On the A52s the per cent runs again. At the end, on both: the sign of the file (for example PDF) in place of the round button, and its type and size. The bubble did not grow and did not shrink.
   If it is different: It does not go on: write in the note how long you waited.
6. **Windows:** Click the message.
   **A52s:** Tap the message.
   You should see: The file opens, on each device.
7. **Windows:** Send one more file of 20 MB or more. At once click the cross in the round button, before the phone takes it. Spixi asks first: confirm.
   You should see: The message goes away, as before. The phone does not load this file.
8. **A52s:** Send the small PDF to Windows.
   **Windows:** Look at the message before you click it. Click it.
   You should see: A round button with an arrow down, and a line with the size and **Click to load**. After the click it loads and gets the sign PDF.
   If it is different: Windows loads it by itself: write that in the note.

Result: Pass / Fail / N/A · note:

### CARDS — The payment cards, the call cards and an app invite  (bub1 B-PAY (steps 1, 2) · bub1 B-CALL · bub1 B-APP · switch: none)

You need: Windows, A52s.
- Windows and the A52s, each with its own test account, contacts of each other. This card sends no IXI.

1. **Both:** Open a chat that has payments, on Windows and on the phone.
   You should see: On the left the face of the other person with a small circle: a green arrow down for money that came, an arrow up for money that went. Then the label, the amount and the time. A payment that is done has a small tick beside the time.
2. **Windows:** Click the face on one payment that is done.
   You should see: Its details, as before.
   Then: Close them.
3. **A52s:** Call Windows.
   **Windows:** Do not answer.
   **A52s:** End the call after some seconds.
   You should see: On Windows a card with the face and a small red telephone sign, the words **Missed call** in red, the time, and one round button with a telephone.
4. **Windows:** Click the round button with the telephone.
   **A52s:** Answer. Wait 5 seconds and end the call.
   You should see: On both a card with the kind of the call, and under it how long it was and the time in one line. No red.
5. **Windows:** Click the plus sign › **App invite**. Invite the phone to a mini app that both have.
   You should see: On the A52s: a card with a coloured picture area on top, the sign of the app in it, the name of the app, **Invited you to join**, and the buttons **Decline** and **Join**. On Windows: a small card with the sign of the app, **Invite sent** and a small clock, with **Cancel** and **Launch app**.
6. **A52s:** Tap **Decline**.
   You should see: The card is small now: **You declined this invite**. No picture area, no buttons.
7. **Windows:** Invite again.
   **A52s:** Tap **Join**. Close the app and go back to the chat.
   You should see: The small card says **You joined this app** and has one round button.
   Then: Tap the round button: the app opens again.

Result: Pass / Fail / N/A · note:

### PAY — A payment request: paid or declined, it keeps its answer  (revfix13 W-PAID · revfix13 A-NO · bub1 B-PAY (steps 3, 4) · switch: none)

You need: Windows, A52s.
- ★ One payment of 0.01 IXI and its fee, from Windows to the A52s.
- ★ **Pay** comes back on a card that you answered: do NOT press it. Mark Fail and tell the main chat.
- The chat of the two test accounts is long, so that older messages load when you scroll up.
- The exact moment is hard to meet by hand. The proof is a test run; this card looks that nothing broke.

1. **A52s:** Open the chat with Windows. Tap the plus sign › **Request**, type **0.01** and tap **Request 0.01 IXI**.
   You should see: On Windows: the request with the buttons **Decline** and **Pay 0.01 IXI**, side by side. On the A52s: **You requested · Pending** with a small clock, and **Cancel request**.
2. **Windows:** Click **Pay 0.01 IXI**. The sheet **Before you pay** comes: click **Continue**. Wait until the network fee shows, then click **Confirm & send**. In the window of Windows click **Confirm**.
   You should see: The card has no **Pay** and no **Decline** any more. It says **Pending**, or it is done with a small tick.
   If it is different: A red text comes: do NOT send again. Look in **Wallet**, copy the text into the note and mark Fail.
3. **Windows:** At once scroll up until older messages load. Scroll down to the card.
   You should see: The card is as in step 2, with no **Pay**.
4. **Windows:** Close Spixi and wait 5 seconds. Press **Ctrl+F5**, open the chat and scroll to the card.
   You should see: The card still has no **Pay** and no **Decline**.
5. **Windows:** In the same chat click the plus sign › **Request**, type **0.01** and click **Request 0.01 IXI**.
   You should see: On the A52s: a card with **Decline** and **Pay 0.01 IXI**.
6. **A52s:** Tap **Decline**, and within one second scroll up until older messages load. Decline acts at once; Spixi does not ask. Scroll down to the card.
   You should see: On the A52s: **You declined**, the amount is struck through, a small cross, and no buttons. On Windows: **Request declined**.
7. **A52s:** Go back to the list of chats and open the chat again. Swipe Spixi away from the list of open apps, open it, open the chat and scroll to the card.
   You should see: Both times **You declined**, and no buttons.
8. **Both:** Look at the first request, the one that Windows paid. Wait some minutes.
   You should see: On both it is done, with a small tick. The A52s got 0.01 IXI one time (**Wallet**).
   If it is different: Not done after 15 minutes: write it in the note and go on.

Result: Pass / Fail / N/A · note:

### SENT — An ordinary payment says "Sent", and the sync takes its proof  (revfix13 A-SEND · revfix13 W-MUCH · small1 SYNC (steps 2 to 4) · switch: none (flagProofStart as it is))

You need: Windows, A52s.
- ★ One payment of 0.01 IXI and its fee, from the A52s to Windows.

1. **Windows:** In the chat with the A52s click the plus sign › **Pay**. Type **999999999** and wait 3 seconds.
   You should see: A red line **More than your … IXI** with your own balance. **Review** cannot be clicked.
   Then: Click the arrow back at the top: the chat has no new payment.
2. **A52s:** In the chat with Windows tap the plus sign › **Pay** and type **0.01**. Wait until the network fee shows and tap **Review**. The sheet **Before you pay** comes: tap **Continue**. Tap **Confirm & send**. In the window of the phone tap **Cancel**.
   You should see: You are back at **Review payment**, with no red text. Nothing was sent.
3. **A52s:** Tap **Confirm & send** again. In the window of the phone tap **Confirm**. The phone asks for your fingerprint or pattern: give it.
   You should see: The button says **Sent**, then the page closes. ONE payment card stands in the chat. After some minutes it is done, with a small tick, on both.
   If it is different: A red text comes: do NOT send again. Look in **Wallet**, copy the text into the note and mark Fail. Not done after 15 minutes: do the next steps and mark Fail.
4. **Windows:** Leave Spixi open and run this line. It only reads the log file of this start.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\small1-theme.ps1" -Step sync-win
   ```
   You should see: **dropped=0** and **RESULT=OK**.
   If it is different: **NO PROOF YET**: wait some minutes and run the line again. **RESULT=WRONG**: copy the lines into the note. Red text: do what it says.
5. **A52s:** Leave Spixi open, with the cable in.
   **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\small1-theme.ps1" -Step sync-phone
   ```
   You should see: **dropped=0** and **RESULT=OK**.
   If it is different: As in step 4.

Result: Pass / Fail / N/A · note:

### A-LARGE — A52s: the large field with the keyboard, the back button, a long text  (ag3 A-LARGE · ag3 A-PASTE · switch: AgentField ON)

You need: A52s.
- **The chat of the agent** = the chat with your agent that is an agent chat already: soft grey bubbles, the robot head on the picture. The agent does not have to run; no card needs an answer.

1. **A52s:** Open the chat of the agent. Tap the field. Type six short lines (the Enter key of the keyboard makes a new line).
   You should see: The box with its two rows stands right above the keyboard. It grows, and from line 4 on the button with the four arrows is in its top corner.
2. **A52s:** Tap the button with the four arrows. Type some more words.
   You should see: The box fills the place between the top bar and the keyboard. The keyboard stays, and the row with the plus sign and the round button stands right above it. The words come at the place of the cursor.
3. **A52s:** Press the back button of the phone one time.
   You should see: The keyboard goes. The box is still large, now down to the bottom of the screen.
4. **A52s:** Press the back button one more time.
   You should see: The box is small. You are still in the chat, and your text is there.
5. **A52s:** Tap the button with the four arrows. Turn the phone on its side, and turn it back. Auto-rotate is on. Spixi does not turn: write N/A for this step in the note.
   You should see: Your text is still there each time, and the round button is never hidden.
6. **A52s:** The box is still large: tap the button with the four arrows, so that it is small. Empty the field. Copy a few paragraphs of any long text (a news page in the browser). Hold your finger on the field and choose **Paste**.
   You should see: The box grows to about 5 to 7 lines and no more. The last line is in view, and the upper edge of the text is faded.
7. **A52s:** Tap the button with the four arrows. Scroll in the text to its start. Tap the button again.
   You should see: Large: much more of the text. Small again: the place of the cursor is in view (the end of the text).
8. **A52s:** Leave the chat with the arrow in the top bar. Open it again.
   You should see: The whole text is still there, in the small box.
9. **A52s:** Tap the button with the four arrows, then the round button.
   You should see: The message goes out one time. The field is small and empty, and the chat stands at its end.

Result: Pass / Fail / N/A · note:

## Part 4 · With a script, the A52s on the cable — about 14 minutes

### THEME — The theme "System" after a start with no screen  (small1 item 1 · switch: none)

You need: A52s, Windows.
- A push can start Spixi at night with no screen. When the phone was light in the morning, Spixi was still dark. The script does the same in one minute, two times.
- The script changes the dark mode of the phone and puts it back at the end.

1. **A52s:** Connect the A52s by USB and unlock it. Open Spixi, go to **Account** › **Theme**. Write down what is chosen there. Choose **System**. If **App lock** is on (**Account** › **Security & privacy**), turn it off for this card and write that down.
   You should see: **System** has the mark. Spixi opens with no lock.
2. **Windows:** Run this line. It stops Spixi, starts it with no screen, changes the dark mode and opens Spixi. It does this two times.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\small1-theme.ps1" -Step system
   ```
   **A52s:** Do not touch the phone until the window says **NOW LOOK AT THE PHONE**. The blue or dark picture at the start is not a fault: look at the chats after it.
   **Windows:** Answer the two questions of the window, each time: **d** or **l**, then **y** or **n**.
   You should see: First: the phone is light, and your chats are **light** from the first moment. Then: the phone is dark, and your chats are **dark** from the first moment. The last line in the window is **RESULT=OK**.
   If it is different: **RESULT=WRONG**: copy all lines of the window into the note. Red text: do what it says. The same red text a second time: copy it into the note and mark Fail.
3. **A52s:** In Spixi go to **Account** › **Theme** and choose **Light**.
   **Windows:** Run this line. Answer the two questions.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\small1-theme.ps1" -Step own
   ```
   You should see: The phone is dark, and your chats stay **light**. **RESULT=OK**.
   If it is different: **RESULT=WRONG**: copy all lines into the note.
4. **A52s:** In Spixi go to **Account** › **Theme** and choose again what you wrote down in step 1. If you turned **App lock** off in step 1, turn it on again. Look at the phone itself. If the dark mode of the phone has a schedule, turn the screen off and on one time first.
   You should see: Spixi has your theme again. The dark mode of the phone is as it was before this card.
   If it is different: The dark mode of the phone is another one: set it by hand and write it in the note.

Result: Pass / Fail / N/A · note:

### PUSH — A52s: Spixi asks for notifications itself; a push comes to the killed app; the tap; mute  (pushfix A-ASK (steps 1, 2) · A-PUSH (steps 1, 2, 5) · A-ICON · switch: none)

You need: A52s, Windows.
- ★ Never "Force stop": a phone gets no push for an app that was stopped so.
- Windows sends, the A52s receives. The A52s is on the USB cable.
- On the A52s: the settings of Android, Notifications, "App icon badges" is on.
- No command of this card touches your data.

1. **Windows:** Run this line. It takes back only the permission for notifications, so that Spixi asks again.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step ask-again
   ```
   You should see: **asks again at the next start**.
   If it is different: **NOT done**, or red text: turn the notifications of Spixi Dev on in the settings of Android, skip step 2 and write it in the note.
2. **A52s:** Open Spixi and unlock it. Wait about 10 seconds.
   You should see: Android asks ONE time if Spixi may send you notifications. Nothing else lies over the page before or after the question.
   If it is different: No question: turn the notifications of Spixi Dev on in the settings of Android, and mark Fail. A dialog of another look that sends you to the settings: Fail, write its words.
   Then: Tap **Allow**.
3. **A52s:** Read every chat, then go to the Home screen (do not swipe Spixi away). Look at the icon of Spixi: no number and no dot. Wait one minute.
   **Windows:** Run this line. Send the message **one** to the A52s. Wait up to one minute.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step kill
   ```
   You should see: Windows says **killed**. The A52s shows ONE notification of Spixi (the name of the contact, or New Message). The icon of Spixi has a dot or a number.
   If it is different: No notification after two minutes: Fail.
4. **A52s:** Tap the notification. Unlock if it asks. Go to the Home screen.
   You should see: The chat with your Windows account opens, and **one** is there. After it the notification is gone, and the dot or the number too.
   If it is different: A number stays although no notification is there: write it in the note, restart the phone, look again.
5. **A52s:** Open the chat, tap its name, tap **Mute**. Go to the Home screen.
   **Windows:** Send **two**.
   You should see: No notification. In Spixi the message **two** is there.
   Then: Tap **Unmute**.

Result: Pass / Fail / N/A · note:

## Part 5 · Delete account, with a throw-away account — about 17 minutes, half of them waiting

### P-NEW — A second copy of Spixi on the A52s, with a throw-away account  (pushfix P-BUILD (steps 2 to 5) · switch: none)

You need: Windows, A52s.
- ★ ★ Only in the second copy. In Settings › Apps its name is **SpixiProbe**. The two icons look the same and have the same name: never open the second copy by its icon, only with the line of the step.
- ★ **Delete account is walked ONLY there, never in Spixi Dev.** Your test account is not touched.
- If the install fails or the copy gets no push: mark P-NEW and P-DEL N/A and write "needs a spare phone".

1. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step probe-install
   ```
   You should see: **Success**.
   If it is different: Red text, or no **Success**: mark P-NEW and P-DEL N/A, "needs a spare phone".
2. **Windows:** Run this line. It opens the second copy.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step probe-open
   ```
   **A52s:** It asks for the camera: allow it. **Create new account**, name **Old One**, a password that you write down for this part. Tap **Allow** when Android asks for notifications.
   You should see: The list of chats.
   If it is different: Your test account is there: STOP, you are in the wrong app.
3. **Windows:** Go to Account › **My address**: the QR code of your Windows account shows.
   **A52s:** In SpixiProbe: Contacts › **Add contact**, scan the code on the screen of the PC, **Send request**.
   **Windows:** Accept the request of **Old One**.
   You should see: The chat is there on both.
   If it is different: The phone does not scan it: allow the camera for SpixiProbe and try again.
4. **A52s:** Go to the Home screen, wait one minute.
   **Windows:** Run this line. Send **old 1** to **Old One**.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step probe-kill
   ```
   You should see: Windows says **killed**. One notification of the second copy within one minute.
   If it is different: No notification after three minutes: the second copy gets no push on this phone. Mark P-NEW and P-DEL N/A and write it. Do the last step of P-DEL.

Result: Pass / Fail / N/A · note:

### P-DEL — Delete account ends the push; the next account gets its pushes  (pushfix P-DEL · P-OFF (step 4) · switch: none)

You need: Windows, A52s.
- ★ ★ Only in the second copy. In Settings › Apps its name is **SpixiProbe**. The two icons look the same and have the same name: never open the second copy by its icon, only with the line of the step.
- ★ **Delete account is walked ONLY there, never in Spixi Dev.** Your test account is not touched.

1. **Windows:** Run this line. It opens the second copy.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step probe-open
   ```
   **A52s:** ★ Look at the name in Account: it must be **Old One**. Account › **Delete data…** › **Delete account**, and confirm.
   You should see: The welcome screen. No notification of the second copy is left.
   If it is different: Another name than **Old One**: STOP, do not delete.
2. **A52s:** Stay on the welcome screen for one minute.
   **A52s:** Go to the Home screen, wait one minute.
   **Windows:** Run this line. Send **old 2** to **Old One**. Wait three minutes.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step probe-kill
   ```
   You should see: No notification of the second copy, and no number on its icon.
   If it is different: A notification: Fail, write its words.
3. **Windows:** Run this line. It opens the second copy.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step probe-open
   ```
   **A52s:** **Create new account**, name **New Two**.
   You should see: The list of chats.
4. **Windows:** Go to Account › **My address**: the QR code of your Windows account shows.
   **A52s:** In SpixiProbe: Contacts › **Add contact**, scan the code on the screen of the PC, **Send request**.
   **Windows:** Accept the request of **New Two**.
   You should see: The chat is there on both.
   If it is different: The phone does not scan it: allow the camera for SpixiProbe and try again.
5. **A52s:** Go to the Home screen, wait one minute.
   **Windows:** Run this line. Send **new 1** to **New Two**. Send **old 3** to **Old One**.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step probe-kill
   ```
   You should see: One notification, for **new 1**. Nothing for **old 3**.
   If it is different: No notification for **new 1** after three minutes: Fail.
6. **A52s:** You want to do the card P-OFF too: do it now, it ends with this same step. Open Settings › Apps › **SpixiProbe**. ★ Read the name at the top. It must be **SpixiProbe**. Tap **Uninstall**. Do NOT use the icon on the Home screen for this.
   You should see: Settings › Apps shows no SpixiProbe. Spixi Dev is there, with your account.
   If it is different: The page shows another name: STOP, go back.

Result: Pass / Fail / N/A · note:

## If you have time · the new look and the push — not needed for the merge; about 33 minutes

### P-OFF — Delete account with no network, then a new account in the same run  (pushfix P-OFF · switch: none)

You need: Windows, A52s.
- ★ ★ Only in the second copy. In Settings › Apps its name is **SpixiProbe**. The two icons look the same and have the same name: never open the second copy by its icon, only with the line of the step.
- ★ **Delete account is walked ONLY there, never in Spixi Dev.** Your test account is not touched.
- Do P-DEL first, without its last step. Do not close the app between step 1 and the line of step 4.

1. **Windows:** Run this line. It opens the second copy.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step probe-open
   ```
   **A52s:** ★ Look at the name in Account: it must be **New Two**. Turn the **flight mode** on. Account › **Delete data…** › **Delete account**, and confirm.
   You should see: The welcome screen comes as fast as with a network.
   If it is different: Another name than **New Two**: STOP, do not delete.
2. **A52s:** Turn the flight mode off, wait 20 seconds. **Create new account**, name **New Three**.
   You should see: The list of chats.
3. **Windows:** Go to Account › **My address**: the QR code of your Windows account shows.
   **A52s:** In SpixiProbe: Contacts › **Add contact**, scan the code on the screen of the PC, **Send request**.
   **Windows:** Accept the request of **New Three**.
   You should see: The chat is there on both.
   If it is different: The phone does not scan it: allow the camera for SpixiProbe and try again.
4. **A52s:** Wait two minutes.
   **A52s:** Go to the Home screen, wait one minute.
   **Windows:** Run this line. Send **three 1** to **New Three**.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step probe-kill
   ```
   You should see: One notification of the second copy.
   If it is different: Nothing after three minutes: Fail.
5. **A52s:** Open Settings › Apps › **SpixiProbe**. ★ Read the name at the top. It must be **SpixiProbe**. Tap **Uninstall**. Do NOT use the icon on the Home screen for this.
   You should see: Settings › Apps shows no SpixiProbe. Spixi Dev is there, with your account.
   If it is different: The page shows another name: STOP, go back.

Result: Pass / Fail / N/A · note:

### QUOTE — Quotes, in light and dark, and the strip beside the bubbles of the agent  (bub1 B-QUOTE · ag3 EDGE (steps 1, 3) · switch: none)

You need: Windows, A52s.
- **The chat of the agent** = the chat with your agent that is an agent chat already: soft grey bubbles, the robot head on the picture. The agent does not have to run; no card needs an answer.

1. **Windows:** In a chat reply to a text, to a photo and to a file. There is no photo in the chat: send one first.
   **A52s:** Do the same one time.
   You should see: Each quote is a box with round corners, with a straight line on its left side. In a bubble of the other side the box and the line have the colour of the person that is quoted. In your own bubble the line is white. A long text has two lines and then three points. While you write the reply, the line over the field is as thick.
   If it is different: Known, no Fail: in the chat of the agent in the light theme the box in your OWN bubble is so pale that you nearly see only the line and the text.
2. **A52s:** Open the chat of the agent and look at its answers.
   You should see: The grey bubbles do not touch the edges of the screen any more: a thin strip of the background, the same on the left and on the right.
3. **Both:** Change the theme of Spixi (Light / Dark). Look at the quotes again.
   **A52s:** Look at the chat of the agent again.
   You should see: Every quote reads well. No quote is a black box. The same thin strip beside the bubbles of the agent.
   Then: Take your own theme back.
4. **Windows:** Open Chat appearance and try three or four bubble colours. Look at a quote in one of your own bubbles each time.
   You should see: The name and the text in the quote read well on each colour.
   Then: Take your own colour back.

Result: Pass / Fail / N/A · note:

### WAIT — A photo, a GIF and a voice message that wait for a tap  (bub1 B-WAIT · switch: none)

You need: Windows, A52s.
- Windows and the A52s, each with its own test account, contacts of each other. This card sends no IXI.
- You need a group with both devices.

1. **A52s:** Open Account › Privacy and set **Load pictures and GIFs** to off.
   **Windows:** Send a photo to the phone. Send a GIF: paste a link of a GIF from tenor.com that ends with .gif.
   You should see: On the A52s the photo is a calm square with one round button with an arrow, and its size. The GIF is a clear tile with an edge, a round button, and the words **Tap to load · tenor.com**.
2. **A52s:** Tap the photo, then the GIF.
   You should see: Both load. The photo comes in the same square; the messages under it do not move.
3. **Windows:** In the group record a voice message and send it.
   **A52s:** Look at it before you tap it.
   You should see: The round button has an arrow down, and the line says **Tap to load** with a size.
   If it is different: It has a play sign and a length: it is loaded already. Write that in the note.
4. **A52s:** Tap the round button.
   You should see: It loads and plays, and then it shows its length.
5. **A52s:** Set **Load pictures and GIFs** back to what it was.
   You should see: It is as before.

Result: Pass / Fail / N/A · note:

### W-REPLY — Windows: a reply and an edit in the large field  (ag3 W-REPLY (the way to the reply is the three dots of bub1 now) · switch: AgentField ON)

You need: Windows.
- **The chat of the agent** = the chat with your agent that is an agent chat already: soft grey bubbles, the robot head on the picture. The agent does not have to run; no card needs an answer.

1. **Windows:** In the chat of the agent type **my draft**. Point at the last message of the agent. Click its three dots, then **Reply**.
   You should see: The message that you answer is the first line inside the box, over its full width, with a thick line on its left side. **my draft** stands below it.
2. **Windows:** Write four more lines (Shift+Enter). Click the button with the four arrows.
   You should see: The box is large. The message that you answer stays its first line, and the button stands under it, not on it.
3. **Windows:** Double-click a word of your text. Click **B** in the bar that comes. Click **Aa**.
   You should see: The bar with **B**, *I* and so on comes under the large box and covers nothing. The word gets a star on each side. After the click on **Aa** the bar goes away.
4. **Windows:** Press **Escape** one time, look, then one more time.
   You should see: The first time the box becomes small, and the reply is still there. The second time the reply goes away. Your text stays both times.
5. **Windows:** Empty the field and type **my draft** again. Click your own last message with the right mouse button and choose **Edit**. It needs a check mark. With a small clock beside it, wait a moment. The button with the four arrows is there: click it.
   You should see: The text of that message stands in the box, and the round button shows a check mark. It does nothing until you change the text.
6. **Windows:** Click the cross in the first line of the box. The box is still large: press **Escape**.
   You should see: The edit goes away, and **my draft** is back in the field.
   Then: Empty the field.

Result: Pass / Fail / N/A · note:

### A-TOOLS — A52s: attach, voice, bold, a reply, and select  (ag3 A-TOOLS · ag3 EDGE (step 2) · switch: AgentField ON)

You need: A52s.
- **The chat of the agent** = the chat with your agent that is an agent chat already: soft grey bubbles, the robot head on the picture. The agent does not have to run; no card needs an answer.

1. **A52s:** In the chat of the agent type six short lines and make the field large. Tap the plus sign.
   You should see: The tiles (Photos, Send file and so on) come where the keyboard was. The box stays large above them, with your text.
2. **A52s:** Tap the plus sign again (it is a cross now).
   You should see: The tiles go away. Your text is still there, and the box is still large.
3. **A52s:** Make the field small and empty it. Tap the microphone. The phone asks for it: allow it and tap again. Wait 3 seconds and tap the sign of the bin.
   You should see: The bar of the recording has the same height as the box had. After the bin the box is back, small and empty.
4. **A52s:** Tap a free place in the box, beside **Aa**.
   You should see: The keyboard comes, as after a tap on the word **Message**.
5. **A52s:** Type a word. Hold your finger on it until it is selected. Tap **B** in the bar that comes under the box.
   You should see: The word gets a star on each side. The bar covers nothing of the box.
   Then: Empty the field again.
6. **A52s:** Hold your finger on a message of the agent and choose **Reply**. Type **thanks** and tap the round button.
   You should see: While you type, the message that you answer is the first line of the box. The answer goes out with it, and the field is empty.
7. **A52s:** Hold your finger on an answer of the agent and choose **Select**. Tap one of your own messages too.
   You should see: All round signs stand in one line, those of the answers and those of your messages.
   Then: Close it with the cross.

Result: Pass / Fail / N/A · note:

### NORMAL — A normal chat is as before, and the switch off  (ag3 W-NORMAL · ag3 A-NORMAL · ag3 OFF · switch: AgentField ON, then OFF, then ON)

You need: Windows, A52s.
- ★ Do step 6 also when you stop before the end: it turns the switch on again.

1. **Windows:** Open a chat with a contact that is no agent chat. Type eight short lines with Shift+Enter.
   You should see: The field of always: one row, the plus sign on the left inside the box, **Aa** on the right in it, the round button beside the box. It grows up to 5 lines, then the text scrolls. No button with four arrows comes.
   Then: Delete the text.
2. **Windows:** Open a group.
   You should see: The same field.
3. **A52s:** Open a chat with a contact that is no agent chat. Tap the field and type eight short lines.
   You should see: The field of always: the plus sign and **Aa** are in one row with the text, the round button is beside the box. It grows up to 5 lines, then the text scrolls. No button with four arrows comes.
4. **A52s:** Press the back button one time for the keyboard, and one time more.
   You should see: The second time you leave the chat, as always.
   Then: Open it again and delete the text.
5. **Both:** Open Account › Developer, the card "Release flags (a change acts after a restart)". Switch the row **Agent chats: the message field** off. Close Spixi, wait 5 seconds, start it again (on Windows: **Ctrl+F5**). Open the chat of the agent.
   You should see: The look of the bubbles is as before, but the message field is the one of every chat: one row. It grows up to 5 lines and has no button with four arrows.
6. **Both:** Switch the row on again. Close Spixi, wait 5 seconds, start it again (on Windows: **Ctrl+F5**). Open the chat of the agent.
   You should see: On both the chat of the agent has the box with two rows again.

Result: Pass / Fail / N/A · note:

### PUSH-2 — A52s: "Don't allow" and the second question; a push to the closed and to the open app  (pushfix A-ASK (steps 2 to 4) · A-PUSH (steps 3, 4) · switch: none)

You need: A52s, Windows.
- ★ Do step 3 also when you stop before the end: it gives the permission back.
- Do PUSH first. Windows sends.

1. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step ask-again
   ```
   **A52s:** Open Spixi and unlock it. Tap **Don't allow**.
   You should see: Windows says **asks again at the next start**. Android asks one time.
   If it is different: **NOT done**, or red text: turn the notifications of Spixi Dev on in the settings of Android, and mark this card N/A.
2. **A52s:** Tap a chat, go back, tap **Wallet**, go back to the chats. Wait 30 seconds.
   You should see: Every tap works at once. No second question.
3. **A52s:** Go to the Home screen (do not swipe Spixi away). Wait one minute.
   **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step kill
   ```
   **A52s:** Open Spixi and unlock it.
   You should see: Windows says **killed**. Spixi asks again, one time.
   If it is different: No question: turn the notifications of Spixi Dev on in the settings of Android.
   Then: Tap **Allow**.
4. **A52s:** Go to the Home screen and turn the screen off.
   **Windows:** Send **three**.
   You should see: One notification within one minute.
5. **A52s:** Open Spixi and stay on the list of chats.
   **Windows:** Send **four**.
   You should see: The chat goes to the top with **four**. No second row for it.

Result: Pass / Fail / N/A · note:

## If you have time · from before — not needed for the merge; about 60 minutes

### CALL-LOCK — A call goes on with the screen off  (the page "Checks before the freeze", card CALL-LOCK · switch: none)

You need: A52s, Windows.
- Windows and the A52s, each with its own test account, contacts of each other. Spixi is in English.
- Start Spixi on Windows with **Ctrl+F5**, not with the debugger.
- Use a headset on Windows, so that you know which device you hear.
- Expected today: it breaks. Then mark Fail; the times are what I need.
- To know the seconds, have a clock in view.

1. **A52s:** Take the USB cable out. Open Spixi and stay in it.
   **Windows:** Open the chat with the A52s. Click the phone icon at the top of the chat.
   You should see: The A52s rings.
2. **A52s:** Accept the call. Say a word into the phone.
   **Windows:** Say a word into the headset.
   You should see: You hear the phone on Windows, and Windows on the phone.
3. **A52s:** Cover the top edge of the phone with your hand for 30 seconds. Say a word from time to time.
   You should see: The screen goes dark. The call goes on in both directions.
   If it is different: The screen stays on: hold the phone at your ear.
4. **A52s:** Take the hand away. Put the phone on the table. Press the side button: the screen is off. Say a number into the phone every 5 seconds for one minute.
   You should see: Windows hears every number.
   If it is different: Windows hears nothing: go on with step 5. The call ends: go to step 6.
5. **A52s:** Leave the screen off for 10 minutes in all. Every 2 minutes: say a word on each side.
   You should see: The call still runs, and both sides hear the words.
6. **A52s:** Switch the screen on and unlock.
   **Both:** End the call if it still runs.
   You should see: The chat shows one row for this call, with its length.

Result: Pass / Fail / N/A · note:

### CALL-APP — A call goes on with another app in front  (the page "Checks before the freeze", card CALL-APP · switch: none)

You need: A52s, Windows.
- Windows and the A52s, each with its own test account, contacts of each other. Spixi is in English.
- Start Spixi on Windows with **Ctrl+F5**, not with the debugger.
- Card CALL-LOCK comes first.
- A window of the lock can ask for your fingerprint when you come back to Spixi. That is right.

1. **Windows:** Call the A52s again.
   **A52s:** Accept it. Say a word on each side.
   You should see: Both sides hear.
2. **A52s:** Press the Home button. Open Chrome and look at a page for 2 minutes. Every 10 seconds say a number.
   You should see: Windows hears every number. You hear Windows on the phone.
3. **A52s:** Open Spixi again.
   You should see: The call is still there, and both sides hear.
   If it is different: The call is gone: write it down, then go on.
4. **A52s:** End the call if it runs. Go to the list of chats. Press the side button and wait 2 minutes.
   **Windows:** Call the A52s.
   **A52s:** Answer from the lock screen.
   You should see: The phone rings. After you answer, both sides hear.
   If it is different: It does not ring within 20 seconds: write it down.

Result: Pass / Fail / N/A · note:

### A-LOCK — A52s: a notification under the lock; the lock at the pause, biometrics, TalkBack  (revfix12 A-LOCK · revfix2 A-LOCK · switch: none)

You need: Windows, A52s.

1. **Windows:** Spixi is open. If not: press **Ctrl+F5**. Open the chat with the A52s.
   **A52s:** Go to Account › **Security & privacy** › **App lock** and turn it on. Close the settings.
   You should see: App lock is **On**.
2. **A52s:** Go to the Home screen (do not swipe Spixi away). Wait two minutes.
   **Windows:** Send **n1** to the A52s.
   You should see: One notification from Spixi on the A52s.
3. **A52s:** Tap the notification. Do NOT unlock. Wait 30 seconds.
   **Windows:** Look at **n1** on Windows.
   You should see: The A52s shows only the lock of Spixi (the window of the phone for the fingerprint or the pattern can stand over it), no part of a chat. On Windows **n1** has NO green ticks.
4. **A52s:** Unlock.
   You should see: The chat with your Windows account opens within some seconds and shows **n1**. On Windows **n1** gets two green ticks within some seconds more.
5. Steps 5 to 10 (`revfix2` A-LOCK): private, on the page.

Result: Pass / Fail / N/A · note:

### W-NEW — Create new, then Restore: the old account goes aside  (revfix3 W-NEW · revfix3 W-RESTORE · switch: none)

You need: Windows.
- ★ These cards use the walk folders of train 8, never the folder of your test account.
- ★ The one stored password on this PC is replaced: have the password of your Windows test account ready. You do not know it: do not start.
- ★ **The last step of W-PASS (put back) brings your test account back.** Do it also when you stop after step 1 of W-NEW.
- ★ After each close wait 5 seconds.
- The accounts **RF One** and **RF Two** of the card W-ASK of train 8 are used again. The script checks that they are there.
- **The two need two DIFFERENT passwords.** With the same password Spixi opens RF One with the stored password of RF Two: then RF One opens by itself, or the lock of the app comes, and not the screen **Unlock your wallet**, and the card cannot go on. So step 2 gives RF Two a new one.

1. **Windows:** Close Spixi and wait 5 seconds. Run this line. It copies the native settings and sets the data folder of RF Two. Press **Ctrl+F5**. Type the password of RF Two and click **Unlock**.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step go-on
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3B**. RF Two opens.
   If it is different: Red text: do what it says; **mark W-NEW and W-PASS N/A** when it says so. Your own test account opens: close Spixi, do the last step of W-PASS and tell the main chat.
2. **Windows:** Go to **Account** › **Change Spixi password** (Security). Type the password of RF Two, and a NEW one of 10 characters or more two times. It must not be the password of RF One (write it down). Click **Change password**. Close Spixi and wait 5 seconds.
   You should see: **Password changed**.
3. **Windows:** Spixi is closed. Run this line. Press **Ctrl+F5**.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step folder-A
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3A**. Then the screen **Unlock your wallet**.
   If it is different: RF One opens by itself, or **Spixi is locked** comes: the two passwords are the same. Do the last step of W-PASS and mark both cards N/A.
4. **Windows:** Click the arrow **←**, left of the title **Unlock your wallet** (it has no word beside it). Click **Create new account**. Name **RF New**, choose ANOTHER photo, a third password (write it down). Click **Create my account**. In the question click **Create new**.
   You should see: RF New opens, with the new name and the new photo. Contacts is empty: RF Two is NOT there.
5. **Windows:** Run this line (Spixi may stay open).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step state
   ```
   You should see: **wallet=True aside=1 walletsAside=1 contactsAside=1 contactsNow=0 sidefile=False**: the old wallet file and the old contact are in the folder restore-previous.
6. **Windows:** Close Spixi. Wait 5 seconds. Press **Ctrl+F5**.
   You should see: RF New opens by itself. No question, no password.
7. **Windows:** Close Spixi and wait 5 seconds. Run this line. Press **Ctrl+F5**. Type the NEW password of RF Two and click **Unlock**. Close Spixi again and wait 5 seconds.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step folder-B
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3B**. RF Two asks for its password and opens.
8. **Windows:** Spixi is closed. Run this line. Press **Ctrl+F5**.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step folder-A
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3A**. Then the screen **Unlock your wallet**.
9. **Windows:** Click the arrow **←**, left of the title **Unlock your wallet** (it has no word beside it). Click **Restore existing account** and pick the file **rf3-one**. Type a WRONG password. Click **Restore account**.
   You should see: The message about the wrong password. NO question about an account on this device.
10. **Windows:** Type the password of RF One, **Restore account**.
   You should see: The question **An account is already on this device**, with the buttons **Restore** and **Cancel**. No second question about contacts.
11. **Windows:** Click **Cancel**, then **Restore account** again, then **Restore** in the question.
   You should see: After Cancel the form works again and the question comes again. After Restore: RF One opens with its photo, and RF Two is in the contacts.
12. **Windows:** Run this line (Spixi may stay open).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step state
   ```
   You should see: **wallet=True aside=2 walletsAside=2 contactsAside=1 contactsNow=1 sidefile=False**.

Result: Pass / Fail / N/A · note:

### W-PASS — Change the password; delete a walk account, create, back up; PUT BACK  (revfix3 W-PASS · revfix3 W-BACKUP · syncfix S-CLOSE (step 7) · switch: none)

You need: Windows.
- ★ These cards use the walk folders of train 8, never the folder of your test account.
- ★ The one stored password on this PC is replaced: have the password of your Windows test account ready. You do not know it: do not start.
- ★ **The last step of W-PASS (put back) brings your test account back.** Do it also when you stop after step 1 of W-NEW.
- ★ After each close wait 5 seconds.
- ★ Only the walk account in `SpixiWalkRF3A` is deleted here. Step 4 checks the folder.
- ★ Never do this on your own account and never on the test account.
- RF One is open (from W-NEW).

1. **Windows:** Go to Account › **Change Spixi password** (Security). Type a WRONG current password and a new one of 10 characters or more, two times. Click **Change password**.
   You should see: The message that the current password is not right.
2. **Windows:** Type the right current password and the new one two times (write it down). Click **Change password**. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step state
   ```
   You should see: **Password changed**. The line ends with **sidefile=False**.
3. **Windows:** Close Spixi. Wait 5 seconds. Press **Ctrl+F5**.
   You should see: The account opens by itself, with its contacts. No password is asked.
4. **Windows:** Look at Account: the name must be **RF One** (or RF New). Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step which-folder
   ```
   You should see: **spixiUserFolder = SpixiWalkRF3A** and the name of a walk account.
   If it is different: Anything else: stop, do the last step.
5. **Windows:** Go to Account › **Delete data…** › **Delete account**, and confirm. Do NOT close Spixi. Click **Create new account**: name **RF Three**, a password that you write down.
   You should see: The welcome screen, then RF Three opens. No question about an old account.
6. **Windows:** Still with no restart: Account › **Backup** › **Back up now**. Save the file in Documents with the name **rf3-three**.
   You should see: The window to save the file COMES. After it the button says **Backed up**, and there is no message **Backup not made**.
7. **Windows:** Run these two lines.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step state
   ```
   ```
   "backup=" + [bool](Get-ChildItem "$env:USERPROFILE\Documents" -Filter "rf3-three*" -File | Where-Object { $_.Length -gt 1000 })
   ```
   You should see: **wallet=True aside=0 walletsAside=0 contactsAside=0 contactsNow=0 sidefile=False**. **backup=True**.
8. **Windows:** Close Spixi. Wait 5 seconds. Run this line. Press **Ctrl+F5**.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step put-back
   ```
   You should see: **put back**. Your Windows test account opens; it asks for its password once. The walk folders, the copies and the files train8-win, rf3-one and rf3-three stay in Documents until the main chat says that they may go.

Result: Pass / Fail / N/A · note:

## Later, on the iPhone — not today

### I-LOOK — iPhone: the look of the bubbles, and the large field  (bub1 I-LOOK · new: step 3, the look on Apple that ag3 still owes · switch: AgentField ON)

You need: iPhone.
- On the next iPhone build that has this train. The pages changed, so `obj` and `bin` are wiped before it.

1. **iPhone:** Open a chat that has a payment, a call, a file, a photo, a voice message and a quote. Look at it in light and in dark.
   You should see: The same look as on the A52s. No text runs out of its bubble, no round button is cut, and nothing has a blue or grey frame that the A52s does not have.
2. **iPhone:** Press long on a message.
   You should see: The menu as before. There are no three dots beside a message on a phone.
3. **iPhone:** Open the chat of the agent. Type six short lines. Tap the button with the four arrows.
   You should see: The box fills the place between the top bar and the keyboard, and the row with the round button stands right above the keyboard.

Result: Pass / Fail / N/A · note:

### I-PUSH — iPhone: a push comes as before; the tap; mute  (pushfix, steps 1 and 2 · switch: none)

You need: iPhone, Motorola.
- The joined build on the iPhone, with your TEST account. A contact on another device sends.

1. **iPhone:** Swipe Spixi away.
   **Motorola:** Send **one**.
   You should see: One notification with the name of the contact.
2. **iPhone:** Tap it.
   You should see: The chat opens, and **one** is there.
3. **iPhone:** **Mute** the contact, go to the Home screen.
   **Motorola:** Send **two**.
   You should see: No notification, or one with only general words, as before.
   Then: Tap **Unmute**.

Result: Pass / Fail / N/A · note:

### I-DEL — iPhone: after Delete account no notification with a name; the next account gets its pushes  (pushfix, step 3 (b), (c) · switch: none)

You need: iPhone, Motorola.
- ★ **Needs a spare iPhone with a throw-away account.** There is no second copy of the app on the iPhone. Without a spare iPhone: N/A.

1. **Motorola:** Send **old 1**, so that a notification is there.
   **iPhone:** Open Spixi from its icon, **Delete account** of the throw-away account.
   You should see: The welcome screen. The notification and the number on the icon are gone.
2. **iPhone:** Swipe Spixi away.
   **Motorola:** Send **old 2** to the old account, wait three minutes.
   You should see: No number on the icon. No notification, or one with only general words (Spixi, New message).
   If it is different: A row with the name of a contact: Fail.
3. **iPhone:** **Create new account**, be a contact of the Motorola, swipe Spixi away.
   **Motorola:** Send **new 1** to the new account.
   You should see: One notification.
   If it is different: Nothing after three minutes: Fail.

Result: Pass / Fail / N/A · note:

## Which card of a batch is in which card here

| Before | Now |
|---|---|
| bub1 B-BUILD | S-WIN (steps 3 to 6) · S-AND (steps 1 to 3) |
| bub1 W-FILE, B-STOP | FILE |
| bub1 B-PAY | CARDS (steps 1, 2) · PAY (steps 1, 6) |
| bub1 B-CALL | CARDS (steps 3, 4) |
| bub1 B-APP | CARDS (steps 5 to 7) |
| bub1 B-QUOTE | QUOTE (steps 1, 3, 4) |
| bub1 B-WAIT | WAIT |
| bub1 W-DOTS | W-DOTS |
| bub1 I-LOOK | I-LOOK (steps 1, 2) |
| ag3 "The build" | S-WIN (step 7) · S-AND (step 4) |
| ag3 W-LARGE, W-REPLY | W-LARGE · W-REPLY |
| ag3 A-LARGE, A-PASTE | A-LARGE |
| ag3 A-TOOLS | A-TOOLS |
| ag3 W-NORMAL, A-NORMAL, OFF | NORMAL |
| ag3 EDGE | QUOTE (steps 2, 3) · A-TOOLS (step 7) · W-LARGE (step 1) |
| small1 THEME | THEME |
| small1 SYNC | S-WIN (step 8) · SENT (steps 3 to 5); its own payment went out: the one of SENT is taken |
| revfix13 W-PAID | PAY (steps 1 to 4, 8) |
| revfix13 A-NO | PAY (steps 5 to 7) |
| revfix13 A-SEND | SENT (steps 2, 3) |
| revfix13 W-MUCH | SENT (step 1) |
| train 8 A-LOCK, W-NEW, W-PASS | the part "If you have time"; W-NEW has a new start (steps 1, 2) |
| "Checks before the freeze" CALL-LOCK, CALL-APP | the part "If you have time" |
| pushfix A-ASK | PUSH (steps 1, 2) · PUSH-2 (steps 1 to 3) |
| pushfix A-PUSH | PUSH (steps 3 to 5) · PUSH-2 (steps 4, 5) |
| pushfix A-ICON | PUSH (steps 3, 4); its second message went out |
| pushfix P-BUILD | S-AND (step 1) · P-NEW |
| pushfix P-DEL | P-DEL |
| pushfix P-OFF | P-OFF (spare part) |
| pushfix, the privacy text | WORDS |
| pushfix I-PUSH, I-DEL | the same cards, later |
| Moved into the spare part, because the main part has a limit of 90 minutes | QUOTE, WAIT, W-REPLY, A-TOOLS, NORMAL (their pages are tested in a browser at each build), PUSH-2, P-OFF |
