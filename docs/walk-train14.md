# Walk — train 14 (one build, one walk: walkfix13, scanfix, lean2, revfix15, lean5, and three batches that change only words)

The same cards are the private page "Spixi walk · train 14" (https://claude.ai/artifact/MGpAyWWPZimtx9LyP4nQqG): one card open at a time, a Copy button per command, Pass / Fail / N/A, a note, "Copy results". This file and the page are made from ONE card list. The long commands are in `train14.ps1` in `Claude outputs\_transfer` on the PC (not in the repo).

★ **NOT YET: this needs the build of train14** (`work/train14`). The main chat tells you when the compile is green.

12 cards in 5 parts, about 65 minutes in all (an estimate). The Apple cards are for later.

- **Only TEST accounts,** never your own account.
- **No card sends IXI.** Never press **Pay** and never press **Confirm & send**.
- **Never Delete account on a test account.** Only the second copy SpixiProbe (card DEL-A52S) and the walk folder of the card DEL-WIN are deleted, and each card checks the name first. Never `adb uninstall`, never `pm clear`, never "Force stop".
- The Windows build is a step of the script. **No Visual Studio, no Ctrl+F5.** Each later start of Spixi on Windows is the line `train14.ps1 -Step start` on the card: Spixi reads a settings file from its working folder.
- After a close, wait 5 seconds before the next start.
- Spixi is set to **English** on every test device. Windows and the A52s are contacts of each other.
- Run `use-a52s.ps1` as you always do before the first `adb` line. Connect only one phone.
- The voice for blind people on the phone (TalkBack, VoiceOver) stays OFF: no card needs it.
- A window "of Windows" or "of the phone" is a window of the system: its words are not the words of Spixi.
- You can stop after each part. When you stop after Part 2, do the last step of the card IDLE first: it takes the lock of 1 minute out again. Do the cards in this order.

## Part 1 · One set-up — about 10 minutes; the Android build runs alone while you do Part 2

### S-WIN — The copy, the branch and the Windows build  (new: copy, branch, build · about 6 minutes)

You need: Windows.

1. **Windows:** Close Spixi and Visual Studio. Wait 5 seconds. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step copy
   ```
   It copies your data folder, the page stores and the native settings to Documents. It can take some minutes.
   You should see: `copied=True stores=True`.
   If it is different: Red text about a walk that is not put back: do the step that it names, then run this line again. A `False`, or other red text: stop and tell the main chat.
2. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step branch
   ```
   It gets the branch `work/train14`.
   You should see: The last line begins with `same=True parts=8 of 8` and ends with the commit.
   If it is different: Red text about the network: run it again. Something else: stop and tell the main chat.
3. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step wipe
   ```
   It deletes the old build folders, not your data.
   You should see: `wiped`.
   If it is different: Red text: close every Spixi and Visual Studio window and run it again.
4. **Windows:** No Visual Studio is needed. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step windows-build
   ```
   It takes some minutes and shows no text while it works.
   You should see: `exit=0 csErrors=0 exe=True pages=True`.
   If it is different: Something else: stop. The main chat reads `train14-windows-build.txt`.
5. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step win-check
   ```
   It says `build=NEW`: start Spixi with the next line, then unlock. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step start
   ```
   You should see: `build=NEW`. Spixi starts with your Windows test account and your chats.
   If it is different: `build=OLD`, or red text: stop, mark no Windows card.

Result: Pass / Fail / N/A · note:

### S-AND — The Android build on the A52s  (new: build, install · about 4 minutes)

You need: Windows, A52s.

1. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step android-build
   ```
   It makes two builds and takes some minutes. Spixi on Windows can stay open. Leave this PowerShell window alone. Open a second one for the lines of Part 2. Do Part 2 on Windows while it runs, then come back here.
   You should see: `exit=0 csErrors=0 apk=True`. Then `second copy: exit=0 apk=True`.
   If it is different: The first line is different: no card with a phone today; the main chat reads `train14-android-build.txt`. Then do the last step of the card IDLE. Only the second line is different: go on, and mark the card DEL-A52S N/A.
2. **A52s:** Connect the A52s by USB. Unlock it.
   **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step android-install
   ```
   It installs the build over the old one; your data stays.
   You should see: `Success`.
   If it is different: Something else: stop, mark no card with the A52s. Then do the last step of the card IDLE.
3. **A52s:** Open Spixi and unlock.
   **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step android-check
   ```
   You should see: `build=NEW`.
   If it is different: `build=OLD`, or red text: stop, mark no card with the A52s. Then do the last step of the card IDLE.

Result: Pass / Fail / N/A · note:

## Part 2 · Windows alone, while the build runs — about 12 minutes

### LONG — The menu of a very long message, and the colours of the plus menu  (walkfix13 LONG · bub2 LOOKS 1 (Windows, owed) · lean2 CHAT 9 · about 4 minutes)

You need: Windows.

1. **Windows:** In a chat with a test account send a message of about 60 lines (the one of the last walk is good too). Scroll until the middle of this message is in the middle of the window. Move the mouse on the message and press the three dots beside it, one time. Then press the same place one more time.
   You should see: The menu stands beside the button, at its height, not on it. At the second press the menu closes. Nothing else happens.
2. **Windows:** Scroll until the three dots are near the top of the window and press them. Close the menu with a click at the same place. Do the same with the three dots near the bottom of the window.
   You should see: Each time the menu is beside the button, and all of it is inside the window. Near the bottom it stands a little higher than the button.
3. **Windows:** Right-click in the long message: near the top of the window, in the middle, and near the bottom. Close the menu each time with the Esc key.
   You should see: The menu opens beside the pointer each time, all of it inside the window.
4. **Windows:** Right-click a short message. Close the menu with the Esc key. Go to **Chats** and right-click a chat. Close the menu.
   You should see: The menu of the short message is above or below the message, not on it. The menu of the chat is above or below its row.
   If it is different: The window is very low and there is no room above or below: make it higher and try again.
5. **Windows:** Make the window wide, so that the list and the chat stand side by side. In the chat click the plus sign and look at the round signs. Close it. Click **Account** at the left, then **Theme**, and take the other one of light and dark. Click **Chats**, open the chat and click the plus sign again.
   You should see: The bar at the left stays while Account is open. Five round signs (Windows has no camera there), each with its own soft colour, in both themes.
   If it is different: Two signs have the same colour, or no colour: write which ones.
   Then: Take your own theme back.

Result: Pass / Fail / N/A · note:

### KEYS-LOCK — Windows: the lock takes the keys with no click  (revfix15 KEYS-LOCK · about 8 minutes)

You need: Windows.
- ★ In the steps 2 to 4 do NOT click into the lock. Look at the screen while you type.
- ★ The last step of the card IDLE takes the 1 minute out again. Do it also when you stop before the end.

1. **Windows:** Go to **Account** › **Security & privacy**: the switch **App lock** is on. Was it off? Turn it on and write that in the note. Close Spixi, wait 5 seconds. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step idle-1
   ```
   It sets the idle lock to 1 minute. Start Spixi with the next line, then unlock. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step start
   ```
   You should see: `idle=1`. Then your test account.
2. **Windows:** Go to **Apps**, click an app and click **Open**. Click one time into the app. Take your hands off the mouse and the keyboard for 2 minutes. The lock comes by itself. With no click, type your password and press the Enter key.
   You should see: The dots of the password stand in the field **Wallet password** from the first key on. Enter opens the app again, and nothing was typed in the app.
   If it is different: No dots: mark Fail, then click into the field and go on. No app is installed: skip this step and write it in the note.
3. **Windows:** Close the app. Go to **Chats** and open the chat with the A52s. Click into the message field and type abc. Do not send it. Take your hands off for 2 minutes. The lock comes. With no click, type your password and press the Enter key.
   You should see: The dots stand in the field of the lock. After the unlock the message field holds abc and nothing more. Type d with no click: it says abcd.
   If it is different: A letter of the password stands in the message field: mark Fail and delete it, do not send it.
4. **Windows:** Click into another window, for example the Explorer, so that Spixi is behind it but still in sight. Wait 2 minutes: the lock comes. Click on the bar at the top of the Spixi window, on an empty place, NOT into the lock. Type your password and press the Enter key.
   You should see: The dots stand in the field of the lock. After the unlock type e with no click: the message field says abcde.
   If it is different: Write which of the two did not work.
5. **Windows:** Delete the text in the message field. Click another chat, click into its message field, type x, wait some seconds.
   You should see: The caret stays where you clicked. x stands there.
   Then: Delete the x.

Result: Pass / Fail / N/A · note:

## Part 3 · Windows and the A52s — about 28 minutes

### IDLE — Under the lock that comes by itself nothing is read  (revfix15 IDLE · about 4 minutes)

You need: Windows, A52s.
- The card KEYS-LOCK comes first: the idle lock is at 1 minute.

1. **Both:** Go to **Account** › **Security & privacy** › **Privacy**: the switch **Read receipts** is on.
   **Windows:** Open the chat with the A52s and leave Spixi in front. Take your hands off for 2 minutes.
   You should see: The lock comes by itself on Windows.
2. **A52s:** Send c1 and c2 to Windows. Wait 20 seconds.
   You should see: On the A52s there are no green ticks. On Windows a notification can come.
   If it is different: Green ticks: mark Fail.
3. **Windows:** Unlock.
   You should see: The chat with c1 and c2. On the A52s both get two green ticks within 10 seconds.
4. **Windows:** Close Spixi, wait 5 seconds. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step idle-back
   ```
   It takes the 1 minute out again. Start Spixi with the next line, then unlock. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step start
   ```
   You should see: `put back`. Then your test account.
   Then: Put **App lock** back to what it was before the card KEYS-LOCK.

Result: Pass / Fail / N/A · note:

### AUTO — Photos come by themselves, a GIF waits  (walkfix13 AUTO · lean2 CHAT 8 · about 5 minutes)

You need: Windows, A52s.

1. **A52s:** Go to **Account** › **Privacy**. Write in the note what **Load pictures and GIFs** and **Download photos automatically** show now. Set **Load pictures and GIFs** off. Tap **Download photos automatically** and pick **Always**.
   You should see: The first row is off, the second one shows **Always**. The small text under the second row is **Photos up to 10 MB.** and nothing more.
2. **A52s:** Go to **Chats** and open the chat with Windows. Leave it on the screen.
   **Windows:** In the same chat click the plus sign, then **Photos**. Pick 3 photos that may go away and send them.
   You should see: A52s: the three photos load by themselves. You tap nothing. At the end you see the three pictures in one bubble.
   If it is different: A button with **3 photos** stays in the middle: mark Fail.
3. **A52s:** Tap one of the three photos. Go back with the back button of the phone. Then send one photo to Windows (plus sign › **Photos**).
   **Windows:** Is the photo not there yet? Click it to load it, and wait until the picture is there. Then click one of the three photos that you sent.
   **A52s:** Tap the photo that you sent.
   You should see: Each time the photo in full screen, on both devices, also the own one.
   Then: Close it on both.
4. **Windows:** Open giphy.com in your browser and open any GIF. Copy its link (it starts with `https://giphy.com/gifs/`). Paste the link as the whole message in the chat with the A52s and send it.
   You should see: A52s: an empty tile with a play sign, the word **GIF** and **Tap to load · giphy.com**. It does not load by itself.
   If it is different: A blue link and no tile: the link is another kind. Take another GIF.
5. **A52s:** Tap the tile. Then go to **Account** › **Privacy** and set both rows back to the values in your note.
   You should see: The GIF loads and plays. Then both rows are as before step 1.

Result: Pass / Fail / N/A · note:

### PAYREQ — Decline one payment request  (lean2 PAYREQ · about 3 minutes)

You need: Windows, A52s.
- Nothing is paid. Do not press **Pay 0.01 IXI**.

1. **Windows:** Open the chat with the A52s. Click the plus sign › **Request**, type 0.01 and click **Request 0.01 IXI**.
   You should see: A52s: a card with **Decline** and **Pay 0.01 IXI**. Windows: **You requested** and **Cancel request**.
2. **A52s:** Tap **Decline**. Spixi does not ask.
   You should see: A52s: **You declined**, the amount is struck through, and no buttons. Windows: **Request declined**.
   If it is different: The buttons stay on the A52s after 10 seconds: mark Fail.
3. **A52s:** Tap the card that you declined. Then go back to **Chats** and open the chat again.
   You should see: The card still says **You declined** and has no buttons. Spixi does not close.

Result: Pass / Fail / N/A · note:

### CHAT — Take a file back, a voice message, delete a message  (lean2 CHAT 1 to 7 · about 5 minutes)

You need: Windows, A52s.

1. **A52s:** In the chat with Windows tap the plus sign › **Send file** and pick a small text or PDF file that may go away. On Windows do NOT click the file. Look, then tap the round button with the cross.
   You should see: A52s: first the file with **Waiting · keep Spixi open** and a round button with a cross. After the tap the file goes from the chat at once. Windows: the file goes too, or it cannot be loaded any more.
   If it is different: On Windows the file loads after the A52s took it back: mark Fail.
2. **Windows:** The same the other way: the plus sign › **Send file**, pick the file, do not tap it on the A52s, click the round button with the cross.
   You should see: The file goes from the chat on Windows.
3. **A52s:** Tap the microphone, speak for 5 seconds and tap the round send button.
   **Windows:** Press play on it. Then click the microphone, speak for 5 seconds and click the round send button.
   **A52s:** Play the one from Windows.
   You should see: While you speak the time runs. On both devices each voice message has its small waves and its length, and plays to its end.
4. **A52s:** Tap the microphone, speak for 3 seconds and tap the bin at the left.
   You should see: The message field is back. Nothing is sent.
5. **A52s:** Hold your own voice message and tap **Delete**. Spixi does not ask.
   **Windows:** Move the mouse on your own voice message, press the three dots and click **Delete**. Spixi does not ask.
   You should see: Both messages go, on both devices. The other messages stay.

Result: Pass / Fail / N/A · note:

### LOOKS — Small looks, the largest text, the number on Unread  (scanfix SMALL · bub2 MENU 3, LOOKS 4 (A52s, owed) · smooth1 S-NAMES (A52s, owed) · lean2 CHAT 9 · about 6 minutes)

You need: Windows, A52s.

1. **Windows:** Open the chat with the A52s. Copy this text.
   ~~~
   ```hello```
   ~~~
   Paste it into the message field and send it.
   **A52s:** Hold that message and tap **Copy**. Paste it into the message field and send it. Go back to **Chats**.
   You should see: A52s: the row of this chat shows the plain word hello, with no back quotes before or after it.
2. **A52s:** Look at the names and the numbers in **Chats**. Then look at them in **Account** › **Contacts**, in **Wallet** and in **Apps**.
   You should see: The names have the same medium weight everywhere, no name is fat. The digits are normal, not wide.
3. **A52s:** Open a chat with an agent (an older one is enough). Look at the grey answers and at the message field under them.
   You should see: They have one line on the left and one line on the right.
   If it is different: There is no agent chat on the phone: skip this step and write it in the note.
4. **A52s:** Go back to the list of chats. Go to **Account** › **Chat appearance**. Write in the note the number beside the slider **Message text size**. Pull the slider to its right end.
   You should see: Account takes the whole screen, with the bar at the bottom. The number is **24**. The two messages of the picture above it are whole, one does not cover the other.
5. **A52s:** Open a chat. Put two fingers on the messages and move them apart: the text is already at its largest. Move them together until the text is small. Then move them apart as far as you can. Go to **Account** › **Chat appearance** again.
   You should see: Apart, the text gets no larger. Together, it gets small. The number is **24** again.
   Then: Pull the slider back to the number of your note.
6. **Windows:** Go to **Chats**. Right-click the chat with the A52s and click **Mute**. Open another chat. Write down the number on **Unread** (no number is 0).
   **A52s:** Send one message to Windows.
   **Windows:** Look at the number, then click **Unread**.
   You should see: The number on **Unread** is one higher. The list has as many chats as the number says, and the chat with the A52s is one of them. The number on **Chats** in the bar at the left does not count this message.
   Then: Click **All** and open the chat with the A52s: the number on **Unread** is as before the message. Right-click that chat in the list and click **Unmute**.

Result: Pass / Fail / N/A · note:

### NAME — A name that looks like an address  (scanfix NAME · about 5 minutes)

You need: Windows, A52s.
- Nothing is paid. Never press **Confirm & send**.

1. **Windows:** Open the chat with the A52s and click its name at the top. Under the name stands its short address: write down the first 6 and the last 6 characters. Go back. Copy this text.
   ```
   4rNvvJTfDNhx8pDJfTZFjSVLnwFsWtWCH4bDZLRoMFtxSJRfnKZqfg5Q8V5YqWzLm
   ```
   This text is made up, it is no account. Paste it as a message and send it.
   **A52s:** Hold this message and tap **Copy**. Go to **Account** and tap the pencil beside your name. Write down the name that is there. Put the copied text in its place and press Enter.
   You should see: A52s: the new text is the name.
2. **Windows:** Wait until the name in the chat with the A52s changes (2 minutes at most). Look at **Chats**, at the top of the chat, and at **Account** › **Contacts**.
   You should see: In all three places the short form of the address that you wrote down. The made-up text is nowhere a name. Your own message still has it: it stands in the chat, and in Chats in the second line of the row as `4rNvvJ…YqWzLm`.
   If it is different: The old name stays: you gave the A52s a nickname of your own on Windows. Take it away in its contact page and look again.
3. **Windows:** Go to **Wallet** › **Send**. Click the row of the A52s, type 1 and click **Review**. Read the window **Review payment**. Then click **Cancel** and leave Send.
   You should see: The row and the line **To** have the short address of the A52s. In the window the word **Address** stands in the place of the name, and under it the whole address: it begins and ends as you wrote it down.
   If it is different: **Review** stays grey: this wallet has no IXI. Look at the row and at **To**, and write "no review" in the note.
4. **A52s:** In the chat with Windows tap the telephone at the top.
   **Windows:** Look at the card of the call. Click **Decline**.
   You should see: The card shows the short address of the A52s.
5. **A52s:** Go to **Account**, tap the pencil and put the old name back.
   You should see: Windows shows the old name in 2 minutes at most, in Chats and at the top of the chat.

Result: Pass / Fail / N/A · note:

## Part 4 · The second copy SpixiProbe on the A52s — about 8 minutes

### DEL-A52S — Delete account leaves no chat and no recording  (revfix15 DEL-A52S · bub2 LOOKS (the line of a new group, owed) · about 8 minutes)

You need: Windows, A52s.
- ★ ★ **Delete account is walked ONLY in the second copy.** In the settings of the phone its name is SpixiProbe. The two icons look the same: never open the second copy by its icon, only with the line of the step.

1. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step probe-install
   ```
   Open the second copy with the next line. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step probe-open
   ```
   **A52s:** On the welcome screen tap **Create new account**, name Old One, a password that you write down for this card. Tap **Create my account**. The phone can ask for the camera and for the notifications: allow both.
   You should see: `Success`. Then an empty account.
   If it is different: Red text: mark this card N/A, "needs a spare phone". Your test account is there: STOP, you are in the wrong app.
2. **Windows:** Go to **Account** › **My address**: the QR code shows.
   **A52s:** In SpixiProbe: **Account** › **Contacts** › **Add contact** › **Scan QR code**, scan the code, tap **Send request**.
   **Windows:** Accept the request of Old One.
   **A52s:** Open the chat with Windows and send old 1.
   You should see: old 1 stands in the chat.
3. **Windows:** In **Chats** click the button **New chat** (a speech bubble with a plus, at the top right of the chats list) › **Create group**. Choose Old One and the test account of the A52s, click **Next**, type the name Voice 14 and click **Create group**.
   **A52s:** In SpixiProbe open the group Voice 14. Look at its first line. Tap the microphone. A sheet **Send voice messages** can come: tap **Continue**, and allow the microphone in the window of the phone, then tap the microphone again if nothing records. Say some words for 5 seconds and tap the round send button.
   You should see: The first line has a small round face, the name of the Windows account on top and **added you to this group** below. The voice message stands in the group.
   If it is different: The group does not come to SpixiProbe: skip the voice message; `voice=0` is right in the next step then.
4. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step files
   ```
   It says which kinds of files are there, no name.
   You should see: In the line `wallet=1`, `chats=` with a number that is not 0, and `voice=1`.
   If it is different: `voice=0` although the voice message was sent: write it in the note and go on. `NOT read` or `NOT-read`: write it in the note.
5. **A52s:** ★ Look at the name in **Account**: it must be Old One. Go to **Account** › **Delete data…** › **Delete account**, and confirm. Stay on the welcome screen.
   **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step files
   ```
   You should see: The welcome screen, and `wallet=0` … `chats=0 voice=0 miniAppData=0`.
   If it is different: Another name than Old One: STOP, do not delete. A number that is not 0: mark Fail and copy the line into the note.
6. **A52s:** Tap **Create new account**, name New Two, a password. Tap **Create my account**.
   You should see: No chat and no contact.
7. **A52s:** Open the settings of the phone › Apps › SpixiProbe. ★ Read the name at the top. It must be SpixiProbe. Tap Uninstall.
   You should see: The settings show no SpixiProbe. Spixi Dev is there, with your account.
   If it is different: The page shows another name: STOP, go back.
   Then: Windows: the group Voice 14 can go (**Leave group**) and the contact Old One too (**Remove contact**).

Result: Pass / Fail / N/A · note:

## Part 5 · A new data folder on Windows — about 7 minutes

### DEL-WIN — Windows: Delete account, a restore in the same run, and Spixi ends when you close it; PUT BACK  (revfix15 DEL-WIN · scanfix RESTORE · about 7 minutes)

You need: Windows.
- ★ This card uses a new data folder of its own, **SpixiWalkT14A**, never the folder of your test account.
- ★ The one stored password on this PC is replaced. Have the password of your Windows test account ready. You do not know it: mark this card N/A.
- ★ **The last step (put back) brings your test account back.** Do it also when you stop after step 1.
- ★ Delete account is walked one time here, in step 3, on Walk Del. From step 4 on the account in the walk folder is a copy of your test account: never delete it, and send nothing to it or from it.

1. **Windows:** In your test account go to **Account** › **Backup** › **Back up now**. In the window of Windows save the file in Documents with the name t14-one. Close Spixi, wait 5 seconds. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step walk-start
   ```
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step start
   ```
   You should see: The button says **Backed up**. The line `spixiUserFolder = SpixiWalkT14A`. Then the welcome screen of Spixi.
   If it is different: Red text: do what it says. It says N/A: run only the line with `-Step start`; your test account opens, that is right, and no put back is needed. No red text, but your test account opens: close Spixi, do the last step and tell the main chat.
2. **Windows:** Click **Create new account**: name Walk Del, a password of 10 characters or more that you write down. Click **Create my account**. Wait one minute.
   You should see: Walk Del opens.
3. **Windows:** ★ Look at **Account**: the name must be Walk Del. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step which-folder
   ```
   ★ Only when both are right: go to **Account** › **Delete data…** › **Delete account**, and confirm. Do NOT close Spixi. Stay on the welcome screen. Run this line.
   ```
   $w = "$env:USERPROFILE\Documents\SpixiWalkT14A"; 'wallet=' + (Test-Path "$w\wallet.ixi") + ' left=' + @(Get-ChildItem "$w\Acc", "$w\Chats" -ErrorAction SilentlyContinue).Count
   ```
   It looks if the wallet, a contact or a chat is left in the walk folder.
   You should see: The line `spixiUserFolder = SpixiWalkT14A`, and the name Walk Del. Then the welcome screen, and `wallet=False left=0`.
   If it is different: Another name, or `your own data folder: STOP`: do not delete. Do the last step. `wallet=True`, or a number that is not 0: mark Fail and copy the line into the note.
4. **Windows:** Click **Restore existing account**. Take the file t14-one, type the password of the test account, click **Restore account**. Wait one minute.
   You should see: The name of the file stands in the page. Then the account opens, with its contacts. The old messages are not in a backup: a chat can be empty, that is right.
   If it is different: Mark Fail and write the words of the page.
5. **Windows:** Close the window with the X. Wait 10 seconds. Run this line.
   ```
   if (Get-Process -Name Spixi -ErrorAction SilentlyContinue) { 'still there' } else { 'gone' }
   ```
   You should see: `gone`.
   If it is different: `still there`: wait 10 seconds and run it again. Still there: mark Fail, then end Spixi in the Task Manager.
6. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step start
   ```
   Look, then close Spixi and wait 5 seconds.
   You should see: Spixi starts again, and the same account opens.
7. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step put-back
   ```
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step start
   ```
   You should see: `put back`. Your Windows test account opens; it can ask for its password one time.
   Then: Delete the file t14-one in Documents.

Result: Pass / Fail / N/A · note:

## Later, on the iPhone and the Mac — not today

### I-NOTICE — iPhone: a notification goes when its own chat is read  (revfix15 I-NOTICE · about 4 minutes)

You need: iPhone, A52s, Windows.
- All three test accounts are contacts of each other. The notifications are allowed on the iPhone, and no Focus of the phone is on.

1. **iPhone:** Open Spixi, then go to the Home screen (do not swipe Spixi away). Wait one minute.
   **A52s:** Send n1 to the iPhone.
   **Windows:** Send w1 to the iPhone.
   You should see: Two notifications of Spixi on the iPhone.
2. **iPhone:** Open Spixi from its icon, NOT from a notification. Unlock it. Stay in the list of chats for 20 seconds. Then pull down from the top edge and look at the notifications.
   You should see: Both notifications are still there.
   If it is different: One or both are gone: mark Fail.
3. **iPhone:** Open the chat with the A52s. Wait 10 seconds. Pull down from the top edge.
   You should see: The notification of the A52s is gone. The one of Windows is still there.
   If it is different: Write which one is there.
4. **iPhone:** Open the chat with Windows. Wait 10 seconds. Pull down from the top edge.
   You should see: No notification of Spixi.
   If it is different: Mark Fail and write its words.

Result: Pass / Fail / N/A · note:

### M-ONEFILE — Mac: voice, a photo, a pasted photo  (lean5 M-ONEFILE · about 4 minutes)

You need: Mac.

1. **Mac:** Open a chat with a voice message and play it.
   You should see: You hear it from the speaker, to its end.
2. **Mac:** Open a chat with a photo. Click the photo.
   You should see: The small picture shows. Then the large one shows, upright.
3. **Mac:** Copy a photo in the Photos app. Go to Spixi and paste it in the message field.
   You should see: It comes as a photo to send.
   Then: Do not send it: take it out again.

Result: Pass / Fail / N/A · note:

## Which card of a batch is in which card here

| Card of the batch | Here |
|---|---|
| walkfix13 AUTO | AUTO |
| walkfix13 LONG | LONG, steps 1 to 4 |
| revfix15 KEYS-LOCK, IDLE | KEYS-LOCK, IDLE |
| revfix15 DEL-A52S | DEL-A52S |
| revfix15 DEL-WIN | DEL-WIN: the account after the delete is a restored one, in the same run |
| revfix15 I-NOTICE | I-NOTICE, later |
| scanfix NAME | NAME |
| scanfix SMALL | LOOKS, steps 4 to 6 |
| scanfix RESTORE | DEL-WIN, steps 1 and 4 |
| lean2 PAYREQ | PAYREQ |
| lean2 CHAT | CHAT · AUTO, step 3 (an own photo in full screen) · LONG, step 5, and LOOKS, step 4 (Account) |
| lean5 M-ONEFILE | M-ONEFILE, later |
| owed since train 13: the plus menu on Windows | LONG, step 5 |
| owed since train 13: an own code message, the edge of the agent bubble, names and digits on the A52s | LOOKS, steps 1 to 3 |
| owed since train 13: the line of a new group | DEL-A52S, step 3 |

## Not on a card, and why

| What | Why |
|---|---|
| a send that fails in the middle | no tap can make one: a test run holds it |
| a file that comes in parts, or with no length | Windows gives a file whole: a test holds it |
| a new account on Windows after the delete | the card DEL-A52S makes one after its delete; on Windows a line looks if something is left, and the restore takes the place of the new account |
| lean5 on Windows and Android | both compile the same files as before |
| clean11, clean13, cleancss | they change no code: a tool compared each file, word by word of the code |
| LOOK-IN and I-PHOTO of train 13 | still owed there, no part of this train |
