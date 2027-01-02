# Walk — train 16 (next1, clean14 with onerow1, clean15, calm1)

★ **NOT YET: this needs the build of train16.** The main chat says when the compile of `work/train16` is green.

7 cards in 4 parts, about 32 minutes. The Android build runs alone while you do Part 2. You can stop after each part.

- **Only TEST accounts,** never your own account. The Motorola holds your own account: there you put the new build on, look, and change the theme for a moment.
- ★ **No card sends IXI.** Never press **Pay** and never press **Confirm & send**.
- **Never Delete account on a test account.** Never `adb uninstall`, never `pm clear`, never "Force stop".
- The Windows build is a step of the script. **No Visual Studio, no Ctrl+F5.** Each later start of Spixi on Windows is the line with `-Step start` (the whole line is in step 5 of S-WIN): Spixi reads a settings file from its working folder.
- Spixi is set to **English** on every device.
- Run `use-a52s.ps1` as you always do before the first `adb` line. Connect only one phone by USB.
- The voice for blind people on the phone (TalkBack, VoiceOver) stays OFF: no card needs it.
- A window "of Windows" or "of the phone" is a window of the system: its words are not the words of Spixi.
- On a computer you click where a phone step says "tap".

## Part 1 · One set-up — about 10 minutes; the Android build runs alone while you do Part 2

### S-WIN — The copy, the branch and the Windows build  (new: copy, branch, build · about 6 minutes)

You need: Windows.

1. **Windows:** Close Spixi and Visual Studio. Wait 5 seconds. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train16.ps1" -Step copy
   ```
   Hint: It copies your data folder, the page stores and the native settings to Documents. It can take some minutes.
   You should see: `copied=True stores=True`.
   If it is different: Red text about a walk that is not put back: do the step that it names, then run this line again. A `False`, or other red text: stop and tell the main chat.
2. **Windows:** Get the branch `work/train16`. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train16.ps1" -Step branch
   ```
   You should see: The last line begins with `same=True parts=5 of 5` and ends with the commit.
   If it is different: Red text about the network: run it again. Something else: stop and tell the main chat.
3. **Windows:** Delete the old build folders. Your data stays. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train16.ps1" -Step wipe
   ```
   You should see: `wiped`.
   If it is different: Red text: close every Spixi and Visual Studio window and run it again.
4. **Windows:** Make the build. No Visual Studio is needed. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train16.ps1" -Step windows-build
   ```
   Hint: It takes some minutes and shows no text while it works.
   You should see: `exit=0 csErrors=0 exe=True pages=True`.
   If it is different: Stop. The main chat reads `train16-windows-build.txt`.
5. **Windows:** Look if the build is the new one. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train16.ps1" -Step win-check
   ```
   It says `build=NEW`: start Spixi with the next line, then unlock. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train16.ps1" -Step start
   ```
   You should see: `build=NEW`. Then Spixi opens with your Windows test account and your chats.
   If it is different: `build=OLD`, or red text: stop, mark no Windows card.

Result: Pass / Fail / N/A · note:

### S-AND — The Android build on the A52s  (new: build, install · about 4 minutes)

You need: Windows, A52s.

1. **Windows:** Start the build for the phones. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train16.ps1" -Step android-build
   ```
   Hint: It takes some minutes. Spixi on Windows can stay open.
   Leave this PowerShell window alone. Do Part 2 on Windows while it runs, then come back here.
   You should see: `exit=0 csErrors=0 apk=True`. Then `motorola file: ready=True` and a name `Spixi-Dev-….apk`.
   If it is different: The first line is different: no card with a phone today; the main chat reads `train16-android-build.txt`. Only the second line is different: go on, and mark the card CALM-MOTO N/A.
2. **A52s:** Connect the A52s by USB. Unlock it.
   **Windows:** Put the build over the old one. Your data stays. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train16.ps1" -Step android-install
   ```
   You should see: `Success`.
   If it is different: Stop, mark no card with the A52s.
3. **A52s:** Open Spixi and unlock.
   **Windows:** Look if the phone has the new build. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train16.ps1" -Step android-check
   ```
   You should see: `build=NEW`.
   If it is different: `build=OLD`, or red text: stop, mark no card with the A52s.

Result: Pass / Fail / N/A · note:

## Part 2 · Windows alone, while the Android build runs — about 3 minutes

### CALM-WIN — A calm Spixi on Windows  (calm1 CALM-WIN · about 3 minutes)

You need: Windows. Spixi is light at the start: look at **Account** › **Theme**. Is it dark: remember what is set there, and choose **Light** first.

1. **Windows:** Look at **Chats**, open a chat with a person, one that has no number, then look at **Wallet** and **Account**.
   You should see: Nothing is bold, but a word that somebody wrote in bold. The font of Windows has no middle step, so titles and names are as light as the text: you know a title by its size and its colour.
   If it is different: A screen where you cannot find the title or the name at once: write which one.
2. **Windows:** In **Account** click **Theme**, then **Dark**. Look at the same places.
   You should see: The same in dark.
   Then: Put the theme back as it was.

Result: Pass / Fail / N/A · note:

★ Look at the first PowerShell window. Wait until the two lines of step 1 of the card S-AND stand there. Then do the steps 2 and 3 of S-AND. Go on only when they are right.

## Part 3 · The A52s and Windows — about 13 minutes, 4 of them a wait

### ROW — One message, one row, and the calm look  (onerow1 ROW · calm1 CALM-A52S · about 5 minutes)

You need: Windows, A52s. Windows and the A52s are contacts of each other, and one group has both. Each of them has 8 chats or more. The window on Windows is wide, so that the list and the chat stand side by side. On the A52s one chat is pinned, but not the chat with Windows and not the group. Spixi on the A52s is light: look at **Account** › **Theme**. Is it something else: remember what is set there, and choose **Light**. The card INFO puts it back. Every chat is closed on both: you see the list **Chats**.

1. **A52s:** Open the group that has both, send **zero**, go back to **Chats**.
   **Windows:** Open the chat with the A52s. Type this line and send it.
   ```
   this is *important* today
   ```
   Look at the message, then click another chat that has no number.
   You should see: Windows: **important** is bold in the message, the rest is not. A52s: the chat with Windows goes up, directly under the pinned chat, above the group. The other rows do not blink. Its row says **this is important today** in the full dark colour, its time is blue, and it has the number 1. No part of the row is bold. The rows without a number have a grey message. In a group the name or **You:** in front of it is dark. A file, a reaction, an app invite, a request or a new contact stays blue, a missed call and the word **Draft:** stay red: that is right.
   If it is different: On the A52s the chat with Windows had a number before: then the number is one more.
2. **Windows:** Open the chat with the A52s again. Send a photo (plus sign › **Photos**), then a voice message of 3 seconds. Click another chat.
   You should see: On the A52s the row stays at its place. It says **Photo**, then **Voice message (0:03)** with a small microphone in front, both in the full dark colour. 0:02 or 0:04 is right too. The number goes up to 3.
   If it is different: The row shows an old text after 5 seconds: mark Fail.
3. **Windows:** Write **two** in the group that has both.
   You should see: On the A52s the group goes up, above the chat with Windows. The row says your name on Windows and **two**.
4. **A52s:** Hold the row of the chat with Windows and tap **Pin**. Then hold the row of the group and tap **Pin**.
   **Windows:** Send **three** in the chat with the A52s.
   You should see: On the A52s the chat with Windows is the first of the pinned chats.
5. **A52s:** Open the chat with Windows, read it and go back.
   You should see: **important** is bold in the chat. Back in **Chats** the message **three** is grey, the number of this row is gone, and the number on **Chats** at the bottom is smaller. On Windows: in the row of the A52s the two ticks turn blue, without a click.
   If it is different: The ticks stay grey: look on both at **Account** › **Privacy**, **Read receipts** must be on.
6. **A52s:** Open the chat with Windows, type **not sent** and do not send it. Go back.
   **Windows:** Send **four**.
   You should see: On the A52s the row still says **Draft: not sent**, stays the first of the pinned chats and has the number 1. **Draft:** is red and not bold.
7. **A52s:** Open the chat, delete the words **not sent**, go back. Hold the two rows that you pinned in step 4 and tap **Unpin**.
   You should see: The rows stand with the other chats again, the newest first.

Result: Pass / Fail / N/A · note:

### LIVE — Ten fast messages beside an open chat  (onerow1 LIVE · about 2 minutes)

You need: Windows, A52s. The window on Windows is wide, so that the list and the chat stand side by side.

1. **Windows:** Write **five** in the group that has both. Then open a chat with somebody else that has no number, not the one with the A52s. Put the mouse on a row in the middle of the list and leave it there.
   **A52s:** In the chat with Windows send ten short messages, as fast as you can: 1, 2, 3 and so on.
   You should see: On Windows the chat with the A52s goes to its place at the top one time and stays there. Its number goes up to 10. No row blinks, and the photos do not blink.
   If it is different: The list jumps or blinks at each message: mark Fail.
2. **Windows:** Make the window small (the button in the middle at the top right), and then big again.
   **A52s:** Meanwhile send two more messages.
   You should see: After 5 seconds the row shows the last message and the number 12.
3. **Windows:** Put Spixi into the task bar (the button with the line).
   **A52s:** Send **hidden**.
   **Windows:** Open Spixi again.
   You should see: After 5 seconds the row says **hidden**, and the number is 13.

Result: Pass / Fail / N/A · note:

### INFO — Chat info while something changes  (onerow1 INFO · about 6 minutes, 4 of them a wait)

You need: Windows, A52s. Spixi on the A52s follows the phone: **Account** › **Theme** › **System**. **Account** › **Privacy** › **Hide my online status** is off on both. Was it on: switch it on again after this card.

1. **A52s:** Open the chat with Windows and tap the name at the top. Leave **Chat info** open.
   **Windows:** **Account** › the pencil beside your name: type another name and press the Enter key.
   You should see: On the A52s the new name comes within a few seconds.
2. **Windows:** **Account** › your photo › **Choose photo**: take another photo.
   You should see: On the A52s the new photo comes within a few seconds. It comes one time and does not blink after that.
3. **Windows:** Close Spixi. Look at the clock.
   **A52s:** With **Chat info** still open, pull down the quick settings of the phone and tap Dark mode. Close the quick settings.
   You should see: **Chat info** changes its colours. The name, the photo and the payments (when you have some) are all there.
   If it is different: The name or the photo is missing after 5 seconds: mark Fail.
   Then: Switch Dark mode of the phone back: the same.
4. **A52s:** Leave **Chat info** open and wait until 4 minutes are over since you closed Spixi on Windows.
   Hint: Tap an empty place of the page now and then, so that the screen stays on. In the wait you can make the backup on the Motorola for the next card: Account › Backup.
   You should see: The green dot is gone, and **last seen just now** stands under the name.
5. **Windows:** Start Spixi with the line of S-WIN step 5 (`-Step start`) and unlock.
   You should see: On the A52s the green dot comes back within a minute, and the line goes.
6. **Windows:** Open the chat with the A52s and click the name at the top. Leave **Chat info** open.
   **A52s:** Go back to **Chats**. **Account** › the pencil beside your name: another name, tap the check key of the keyboard, or an empty place of the page.
   You should see: On Windows the new name comes within a few seconds, in **Chat info** and in the list.
   Then: Both: give back your old names, and your photo on Windows (you had none: your photo › **Remove photo**). A52s: put **Theme** back as it was before the card ROW.

Result: Pass / Fail / N/A · note:

## Part 4 · The Motorola, at the end — about 6 minutes

### CALM-MOTO — The whole app is calm, on your own phone  (calm1 CALM-MOTO · one look of train 15 · about 6 minutes)

★ This is **your own** account and wallet: only look, and change the theme for a moment. Send **nothing**, no payment, no new contact, never Delete account.

Open only a chat with **no number**: the other person sees that you read it.

You need: Windows, Motorola. Spixi is light at the start: look at **Account** › **Theme**. Is it dark: remember what is set there, and choose **Light** first.

1. **Windows:** Take the A52s off the cable. Connect only the Motorola and unlock it. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\moto-update.ps1"
   ```
   Hint: It asks for the backup of the app first: make it in Spixi, Account › Backup. Then it wants the word YES in capital letters.
   You should see: The script ends with no red text, and Spixi on the Motorola has your chats.
   If it is different: Red text, or `RESULT=STOPPED`: stop, mark this card N/A, tell the main chat.
2. **Motorola:** Look at **Chats**, at a chat with a number that you have not opened, and at one without. Take two whose last thing is a text, and that are not muted.
   You should see: Only the word **Spixi** on top is bold. The new chat shows its message in the full dark colour, with the blue time and the blue number. A read chat shows its message in grey. The names look the same in both.
   If it is different: No chat is new: leave this, the card ROW showed it. A file, a reaction or a request stays blue, a missed call stays red, a draft has a red word, and a muted chat has a grey time and number: that is right.
3. **Motorola:** Open a chat with a person, one that has no number. Look at the name on top, the date between the messages and, when there is one, a reply with a quote. Go back.
   You should see: Nothing is bold, but a word that somebody wrote in bold.
4. **Motorola:** Tap **Wallet**, then **Account**.
   You should see: The balance, the amounts, the days, the titles and the small words under the pictures at the bottom are not bold. You still find the title and the chosen place at the bottom at once.
5. **Motorola:** In **Account** tap **My address**. Only look.
   You should see: A sheet with your photo, your name, **Your Ixian address**, a large code on a white plate and a short address. **Copy** and **Share** stand side by side at the bottom. No text and no button is cut.
   Then: Close the sheet with the round button at its top.
6. **Motorola:** In **Account** tap **Theme**, then **Dark**. Look at **Chats** and **Wallet** again.
   You should see: The same in dark: the message of a new chat is white, that of a read chat is grey.
   Then: Put the theme back as it was.
7. **Motorola:** In **Account** tap **About**.
   You should see: The white title **About** reads well on the blue picture. There is a soft dark shade round its letters.

Result: Pass / Fail / N/A · note:

## Later

iPhone and Mac: the same looks (Chats, a chat, Wallet, About, My address) come with the next Apple cards. Nothing to do now.

## Which card of a batch is in which card here

| Card of a batch | Here |
|---|---|
| onerow1 ROW | ROW, all seven steps; the first message is the one of CALM-A52S |
| onerow1 LIVE | LIVE, as it is |
| onerow1 INFO | INFO, as it is |
| calm1 CALM-A52S | ROW 1 (the bold word, the new row), ROW 5 (the read row) |
| calm1 CALM-WIN | CALM-WIN |
| calm1 CALM-MOTO | CALM-MOTO 2, 3, 4, 6, 7 |
| train 15: My address on the Motorola | CALM-MOTO 5 |

## Not on a card, and why

| What | Why |
|---|---|
| clean14, clean15 | words in comments only; the code is equal, token for token |
| next1: Spixi without the property | the project gives the same ids, names and folders for the four targets; S-WIN and S-AND show that it starts with your data |
| next1: Spixi Next | a walk of its own later: `docs/walk-next1.md` |
| The title of Contributors on its picture | the same rule as About; measured in both themes |
| Long languages, the largest text, a narrow screen | measured in a browser: no row is higher, no text is cut earlier |
| An agent chat | its bold, its headings and the head of a table stay as they are |
