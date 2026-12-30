# Walk — train 13 (one build, one walk: bub2, avatarheal, smooth1, selector2, clean8, and six batches that change only words)

The same cards are the private page "Spixi walk · train 13" (https://claude.ai/artifact/SxKyxG1RAi5ukuvpkdDEGH): one card open at a time, a Copy button per command, Pass / Fail / N/A, a note, "Copy results". This file and the page are made from ONE card list. The long commands are in `train13.ps1`, and the test agent is `ag4walk.py`, both in `Claude outputs\_transfer` on the PC (not in the repo).

★ **NOT YET: this needs the build of train13** (`work/train13`). The main chat tells you when the compile is green.

16 cards in 5 parts, about 85 minutes in all (an estimate). The part "If you have time" is not needed for the merge. The Apple card is for later.

- **Parts 1 to 4: only TEST accounts,** never your own account. **Part 5 is your own account on the Motorola:** you only look.
- **No card sends IXI.** Never press **Confirm & send**.
- **Never Delete account on a test account** or on your own. Only the walk account of the card ACC-3 is deleted, and that card checks the folder first. Never `adb uninstall`, never `pm clear`, never "Force stop".
- The Windows build is a step of the script. **No Visual Studio, no Ctrl+F5.** Each later start of Spixi on Windows is the line `train13.ps1 -Step start` on the card: Spixi reads a settings file from its working folder.
- After a close, wait 5 seconds before the next start.
- Spixi is set to **English** on every test device. Windows and the A52s are contacts of each other.
- Run `use-a52s.ps1` as you always do before the first `adb` line. Connect only one phone at a time.
- The voice for blind people on the phone (TalkBack, VoiceOver) stays OFF: no card needs it.
- A window "of Windows", "of the phone" or "of Android" is a window of the system: its words are not the words of Spixi.
- You can stop after each part. Only ACC-1, ACC-2 and ACC-3 belong together. Do the cards in this order.

## Part 1 · One set-up — about 11 minutes; the Android build runs alone while you do Part 2

### S-WIN — The copy, the branch and the Windows build  (new: copy, branch, build · the switches of bub2 and avatarheal · about 7 minutes)

You need: Windows.

1. **Windows:** Close Spixi and Visual Studio. Wait 5 seconds. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step copy
   ```
   It copies your data folder, the page stores and the native settings to Documents. It can take some minutes.
   You should see: `copied=True stores=True`.
   If it is different: Red text about a walk that is not put back: do the step that it names, then run this line again. A `False`, or other red text: stop and tell the main chat.
2. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step branch
   ```
   It gets the branch `work/train13`.
   You should see: The last line begins with `same=True parts=11 of 11` and ends with the commit.
   If it is different: Red text about the network: run it again. Something else: stop and tell the main chat.
3. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step wipe
   ```
   It deletes the old build folders, not your data.
   You should see: `wiped`.
   If it is different: Red text: close every Spixi and Visual Studio window and run it again.
4. **Windows:** Run this line. No Visual Studio is needed.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step windows-build
   ```
   It takes some minutes and shows no text while it works.
   You should see: `exit=0 csErrors=0 exe=True pages=True`.
   If it is different: Something else: stop. The main chat reads `train13-windows-build.txt`.
5. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step win-check
   ```
   It says `build=NEW`: run this line, then unlock Spixi.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step start
   ```
   You should see: `build=NEW`. Spixi starts with your Windows test account and your chats.
   If it is different: `build=OLD`, or red text: stop, mark no Windows card.
6. **Windows:** Go to **Account** › **Developer**. Look at the card "Release flags (a change acts after a restart)".
   You should see: The last two rows are there and ON. They begin with **Chats: an album that comes in has its full size** and **After a restore each contact is asked for the picture**.
   If it is different: A row is not there: the old build runs, stop. No **Developer** in Account: tap the Spixi logo at the top of Chats ten times, fast.

Result: Pass / Fail / N/A · note:

### S-AND — The Android build on the A52s  (new: build, install · about 4 minutes)

You need: Windows, A52s.

1. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step android-build
   ```
   It takes some minutes. Spixi on Windows can stay open. Do Part 2 on Windows while it runs, then come back here.
   You should see: `exit=0 csErrors=0 apk=True`.
   If it is different: Something else: no card with a phone today; the main chat reads `train13-android-build.txt`.
2. **A52s:** Connect the A52s by USB. Unlock it.
   **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step android-install
   ```
   It installs the build over the old one; your data stays.
   You should see: `Success`.
   If it is different: Something else: stop, mark no card with the A52s.
3. **A52s:** Open Spixi and unlock.
   **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step android-check
   ```
   You should see: `build=NEW`.
   If it is different: `build=OLD`, or red text: stop, mark no card with the A52s.

Result: Pass / Fail / N/A · note:

## Part 2 · Windows alone, while the build runs — about 8 minutes

### W-ROWS — Rows of Account and Apps that have new code behind them  (clean8 ROWS 3 · clean8 BACKUP 3 · smooth1 S-WIN · about 4 minutes)

You need: Windows.

1. **Windows:** Go to **Account** › **About**. Under **Links** click **Website**.
   You should see: The browser of Windows opens the site of Spixi.
   Then: Close the browser.
2. **Windows:** Go to **Account** › **Backup**. Read the date above the button. Press **Back up now**. A window of Windows asks for the place. Press Cancel there.
   You should see: The button still says **Back up now**. The date did not change. No message comes.
   If it is different: The BUTTON says **Backed up**, or a message comes: mark Fail and write the words.
3. **Windows:** Go to **Account** › **How to use Spixi**. Click the second step, then the fifth.
   You should see: One opens while the other one closes. It glides, it does not jump.
4. **Windows:** Go to **Apps**, click the three dots of an app, then **App details**. Press the Tab key until **Advanced** has a frame. Press the Enter key, then the Space key.
   You should see: The part under **Advanced** opens softly and closes again.
   If it is different: There is no app: skip this step and write it in the note.

Result: Pass / Fail / N/A · note:

### W-CHAT — A long message, a message with code, and the list of channels  (bub2 MENU · selector2 ROOM 1, 2 · about 4 minutes)

You need: Windows.

1. **Windows:** In a chat with a test account send a very long message: paste about 60 lines of any text. Move the mouse to the middle of that message and press the three dots beside it, one time.
   You should see: The menu stands beside the button, not on it.
2. **Windows:** Press the same place one more time.
   You should see: The menu closes. Nothing else happens: no reply, no copy, no question.
3. **Windows:** In that chat write three signs ` and the word hello and three signs ` in one line. Send it. Go to **Chats**.
   You should see: The row of this chat shows hello as code, without the signs.
4. **Windows:** Open a bot room that has channels and click the name at the top.
   You should see: A card with round corners comes under the name. The chat beside it does not get dark. The text of the room is on top, then the channels with a grey #. The open one has a tick. A channel with new messages is darker and has a blue point.
   If it is different: You have no room with channels: skip steps 4 and 5 and write it in the note.
5. **Windows:** Click another channel.
   You should see: The card closes. The name at the top changes. The messages of that channel come.

Result: Pass / Fail / N/A · note:

## Part 3 · Windows and the A52s — about 51 minutes

### ALBUM — An album keeps its size while the photos come in  (bub2 ALBUM · about 4 minutes)

You need: Windows, A52s.

1. **Both:** Go to **Account** › **Privacy**. **Load pictures and GIFs** is on. **Download photos automatically** is **Off** on Windows and **Always** on the A52s. Was it different? Write the old value in the note.
   You should see: Both are set.
2. **Windows:** Open the chat with the A52s and leave it on the screen.
   **A52s:** In the same chat press the plus button, then **Photos**. Pick 4 photos of your phone that may go away, write Album one under them and send.
   You should see: Windows: one bubble with four places comes at once. It does not grow and it does not jump while the photos come in. In the middle a button with **4 photos** and the size (while they come in it counts up).
   If it is different: The bubble gets larger with each photo: mark Fail and say how it grew.
3. **Windows:** Press the button one time.
   You should see: The button becomes a ring that counts to 4. Then four photos, the words Album one under them, and no ring.
4. **Windows:** Send 3 photos to the A52s, with no words.
   **A52s:** Look at the open chat.
   You should see: A52s: one bubble with three places from the start. The photos load by themselves: a ring counts, and it is gone at the end.

Result: Pass / Fail / N/A · note:

### VIEW — A photo in full screen  (bub2 VIEW · bub2 SHARE · about 4 minutes)

You need: A52s, Windows.

1. **A52s:** Tap the second photo of the album that came from Windows.
   You should see: The photo from edge to edge on a dark page. At the top: an arrow, a face, the name, the time and **2 of 3**, three dots. At the bottom: the small photos, then **Reply**, **React**, **Share**, **Save**, **Delete**.
2. **A52s:** Swipe to the next photo. Tap the first small photo.
   You should see: **3 of 3**, then **1 of 3**.
3. **A52s:** Tap **React**, then the heart.
   You should see: The heart stands in the place of the sign of React. Swipe to another photo: there the sign is the empty one.
   Then: Tap the first small photo again.
4. **A52s:** Tap the three dots, then **Details**. Look, then press the back button of the phone.
   You should see: **File name**, **Size** and **Date**. After the back button the photo is still there.
5. **A52s:** Tap **Reply**.
   You should see: The chat, and over the message field the file name of the first photo.
   Then: Tap the ✕ there.
6. **A52s:** Tap a photo again. Tap **Share**: the share window of Android opens. Close it with the back button. Then tap the dark space over the photo.
   **Windows:** Click a photo of the album, press **Share**: the share window of Windows opens with one picture. Close it.
   You should see: A52s: the photo again, and no question for the app lock. After the tap on the dark space: the chat. Windows: the photo again.

Result: Pass / Fail / N/A · note:

### SAVE — Save one photo, save them all  (bub2 GALLERY · bub2 FOLDER · about 4 minutes)

You need: A52s, Windows.

1. **A52s:** Open a photo that came from Windows and tap **Save**. Then tap the three dots, then **Save all photos (3)**.
   You should see: **Photo saved**. No window opens. **Photos saved (3)**.
2. **A52s:** Open the gallery of the phone, then its albums. Delete the four photos in the album Spixi. Open Spixi again.
   You should see: There was an album Spixi with four photos. The photos are still in the chat of Spixi.
   If it is different: There is no album Spixi: look under Pictures in the app Files and say what is there.
3. **Windows:** Make a new empty folder photos-test on your desktop. Open a photo of Album one and press **Save**. A window of Windows asks for a place and a name. Choose photos-test and save.
   You should see: The file is in the folder.
4. **Windows:** Press the three dots, then **Save all photos (4)**. In the window of Windows choose photos-test.
   You should see: **Photos saved (4)**, and five files in the folder: the first one was not written over (one name ends in (2)).
5. **Windows:** Press **Save all photos (4)** again and close the window of Windows with Cancel.
   You should see: Nothing: no message, no new file.

Result: Pass / Fail / N/A · note:

### DELETE — Delete takes one photo, and only that one  (bub2 DELETE · clean8 ROWS 5, 6 · about 6 minutes)

You need: Windows, A52s.
- The photos and the files that this card deletes are made in this card. Delete nothing else.

1. **Windows:** Send 3 new photos to the A52s with the words To delete. Wait until the phone shows them all.
   **A52s:** Open the second one and tap **Delete**, then **Cancel**.
   You should see: The question **Delete this message?**, then the same photo.
2. **A52s:** Tap **Delete**, then **Delete** in the question.
   You should see: The next photo, and **2 of 2**. The other two are still there.
3. **A52s:** Do it two times more.
   You should see: After the last one the chat. The words To delete are still in the chat, and no photo.
4. **A52s:** Send 2 photos to Windows.
   **Windows:** Press the button in the middle and wait until both photos are there. Open the first one in full screen.
   **A52s:** Hold that first photo in the chat, tap **Delete**, then **Delete** in the question.
   You should see: Windows: the open photo goes by itself, and the other photo of the two is there.
   If it is different: Say if the photo stayed, and if it is still in the chat after you close it.
   Then: Put **Download photos automatically** back to your old value on both devices.
5. **A52s:** Send two small files (a text or a PDF) to Windows.
   **Windows:** Download both in the chat: the round button with the arrow down. Go to **Account** › **Downloads**. Click one of the two files that you just downloaded with the left button.
   You should see: A program of Windows opens it.
   Then: Close the program.
6. **Windows:** Click the same file with the right button: it is marked, and a bar comes. Press **Show in chat**.
   You should see: The chat with the A52s, at the message of that file.
7. **Windows:** Go to **Account** › **Downloads**. Click the other one of these two files with the right button and press **Delete** in the bar. In the question **Delete this file?** press **Delete**. Open the chat with the A52s.
   You should see: Only that file leaves the list. The other files stay. In the chat the message of that file no longer shows the file as saved on this PC.
   If it is different: Another file left the list, or the list is empty: mark Fail and write what you see.

Result: Pass / Fail / N/A · note:

### LOOKS — Small looks of the chat, the channels on the phone, a name in a group  (bub2 LOOKS 1, 3 · selector2 ROOM 3 · avatarheal AH-NAME · about 4 minutes)

You need: A52s, Windows.

1. **A52s:** In a chat press the plus button. Look at the round signs. Go to **Account** › **Theme** and change between light and dark, then look again.
   You should see: Each round sign has its own colour, in both themes.
   Then: Take your own theme back.
2. **A52s:** In the chat with Windows press the plus button, then **App invite**, and pick an app. Go back to the chat.
   **Windows:** Hold the mouse over the card of the app, press the three dots and choose the heart.
   You should see: The card keeps its width when the heart comes.
   If it is different: There is no app on the A52s: skip this step and write it in the note.
3. **A52s:** Open the bot room with channels and tap the name at the top.
   You should see: The bar grows down in one move and shows the channels. There is no button **New thread**. With more channels than fit, the last one fades at the lower edge, and you can scroll.
   If it is different: You have no such room on the phone: skip this step.
4. **Windows:** Look in **Chats** at the group of the testers, the one where a member showed as an address on 25 December. Open it. Click its name at the top and look at the members.
   You should see: His name in the row of the group (when he wrote the last message), over his bubbles, and in the list of members.
   If it is different: A member who is not in your contacts can still show an address: that is not a fail. The group is not on this PC: skip this step and write it in the note.

Result: Pass / Fail / N/A · note:

### PHONE — Account on the phone: the same rows, new code  (clean8 ROWS 1, 2, 4 · clean8 PASS 5 · clean8 BACKUP 1, 2 · smooth1 S-OPEN · about 6 minutes)

You need: A52s.
- This card changes the password of the test account on the phone. Write the new one down.
- No IXI is sent.

1. **A52s:** Go to **Account**. In the bar at the bottom tap **Wallet**.
   You should see: The Wallet. Not the chats, and not Account.
2. **A52s:** Go to **Account** › **About** › **Rate Spixi**.
   You should see: The page of Spixi in the Play Store.
   Then: Go back to Spixi.
3. **A52s:** In **Account** find the switch **Confirm payments**. If it is off, switch it on. Then switch it OFF. A window of the phone can ask for your fingerprint or your pattern: close it, do NOT use it. Then a message **Authentication Failed** can come: tap OK.
   You should see: The lock screen of Spixi asks for the password. Tap **Cancel** there: the switch is ON again.
4. **A52s:** Go to **Account** › **Change Spixi password**. Type a wrong current password, and a new one of 10 characters or more two times. Tap **Change password**. Now type the right current password and the same new one two times (write it down). Tap **Change password**.
   You should see: First **That current password isn’t right.** and the form is still there. Then **Password changed**.
5. **A52s:** Swipe Spixi away in the list of open apps. Wait 5 seconds. Open it. Go to **Account** › **Backup** › **Back up now** › **Save File**. In the window of the phone choose Downloads and save.
   You should see: Spixi opens your test account. It does not say that the wallet cannot be unlocked. The line says **Backed up** with the date of today. There is no question **Did you save the backup?** and no message **Backup not made**.
   If it is different: App lock is on: the lock screen comes first. That is right: unlock with the NEW password.
6. **A52s:** Tap **Back up now** › **Save File** again. Do NOT save: go back until you see Spixi.
   You should see: The button **Back up now**. No question and no message. The line did not change.
   Then: Delete the backup file of step 5 in the folder Downloads of the phone.
7. **A52s:** Go to **Account** › **How to use Spixi**. Tap the second step, then the fifth. Then tap a step two times fast. In **Wallet** tap a payment. Tap **See details**, then **Hide details**.
   You should see: The picture of a step is there from the first moment. What stands under it glides, it does not jump. At the fast taps the step turns around in the middle and is open or closed at the end, not something between. The sheet grows, and the button stays under your finger.

Result: Pass / Fail / N/A · note:

### ACC-1 — A new account: photo, contact, backup, password  (avatarheal AH-SET · clean8 PASS 1 to 4 · train 10 W-PASS 1 to 3 · bub2 LOOKS 2 · selector2 INVITE 5 · about 9 minutes)

You need: Windows, A52s.
- ★ These three cards use two new data folders, **SpixiWalkT13A** and **SpixiWalkT13B**. They never use the folder of your test account.
- ★ The one stored password on this PC is replaced. Have the password of your Windows test account ready. You do not know it: mark ACC-1, ACC-2 and ACC-3 N/A.
- ★ **The last step of ACC-3 (put back) brings your test account back.** Do it also when you stop after step 1 of ACC-1.
- ★ After each close wait 5 seconds.
- P1 and P2 must be different: card ACC-3 needs that.

1. **A52s:** Go to **Account**: your test account has a picture. It has none: tap the round picture, **Choose photo**, and take one.
   **Windows:** Close Spixi and wait 5 seconds. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step walk-start
   ```
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step start
   ```
   You should see: The line `spixiUserFolder = SpixiWalkT13A`. Then the welcome screen of Spixi.
   If it is different: Red text: do what it says. It says N/A: run the line of this step with `-Step start` and go on with Part 4; your test account opens, that is right, and no put back is needed. No red text, but your test account opens: close Spixi, do the last step of ACC-3 and tell the main chat.
2. **Windows:** Click **Create new account**. Name AH Walk, a photo that you know again (photo 1), password P1 (10 characters or more: write it down). Click **Create my account**.
   You should see: AH Walk opens.
3. **Windows:** Go to **Account** › **My address**: the QR code shows.
   **A52s:** Go to **Account** › **Contacts** › **Add contact** › **Scan QR code**. Look at the round button. Tap it, tap it again. Scan the code on the screen of the PC. Tap **Send request**.
   **Windows:** Accept the request in Chats.
   You should see: A52s: the round button shows a torch. The light goes on and the torch has three small lines of light; at the second tap the lines are gone. In 2 minutes both sides show the other one with name AND picture. A52s, in the chat with AH Walk: a line with the face, the name and **You are now connected**.
4. **Windows:** Go to **Account** › **Backup** › **Back up now**. In the window of Windows save the file in Documents with the name ah-one.
   You should see: The button says **Backed up**. There is no message **Backup not made**.
5. **Windows:** Go to **Account**. Click the round picture, **Choose photo**, and take another photo (photo 2).
   You should see: Windows: the new photo is there, with no button to save. A52s: the contact AH Walk shows photo 2 in 2 minutes.
6. **Windows:** Go to **Account** › **Change Spixi password**. Type a WRONG current password, and a new one (P2, 10 characters or more: write it down) two times. Click **Change password**. Type the right current password (P1) and P2 two times. Click **Change password**. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step state
   ```
   You should see: First **That current password isn’t right.**. Then **Password changed**. The line ends with `sidefile=False`.
   If it is different: Another message, or none: mark Fail and write the words.
7. **Windows:** Close Spixi and wait 5 seconds. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step start
   ```
   Go to **Account** › **Backup** › **Back up now** and save the file with the name ah-two. Close Spixi.
   You should see: AH Walk opens by itself, with its contact. No password is asked. The button says **Backed up**. There is no message **Backup not made**.

Result: Pass / Fail / N/A · note:

### ACC-2 — After a restore the pictures come back  (avatarheal AH-BACK · avatarheal AH-QUIET 1 · about 5 minutes)

You need: Windows, A52s.
- ★ These three cards use two new data folders, **SpixiWalkT13A** and **SpixiWalkT13B**. They never use the folder of your test account.
- ★ The one stored password on this PC is replaced. Have the password of your Windows test account ready. You do not know it: mark ACC-1, ACC-2 and ACC-3 N/A.
- ★ **The last step of ACC-3 (put back) brings your test account back.** Do it also when you stop after step 1 of ACC-1.
- ★ After each close wait 5 seconds.

1. **A52s:** Open Spixi and leave it open, with the screen on, to the end of step 3.
   **Windows:** Spixi is closed. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step folder-B
   ```
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step start
   ```
   You should see: The line `spixiUserFolder = SpixiWalkT13B`. Then the welcome screen.
   If it is different: No welcome screen: close Spixi, do the last step of ACC-3 and tell the main chat.
2. **Windows:** Click **Restore existing account**. Take the file ah-one, type P1 (the FIRST password), click **Restore account**. Go to **Chats** and wait. Do not open the chat.
   You should see: The A52s is in the list. First with letters in place of its picture, or with the picture at once. In 5 minutes at the latest the picture is there, with no restart.
   If it is different: Write what you see, and the time.
3. **A52s:** Look at the contact AH Walk.
   You should see: Photo 1, the one of the backup (before it was photo 2), at most 5 minutes after step 2.
   If it is different: Write which photo it shows, and the time.
4. **Windows:** Close Spixi and wait 5 seconds. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step start
   ```
   Wait one minute. Then close Spixi.
   You should see: The account opens by itself. The same pictures on both sides.

Result: Pass / Fail / N/A · note:

### ACC-3 — Create over an old account, restore over it, delete, create; PUT BACK  (train 10 W-NEW 3 to 12 · train 10 W-PASS 4 to 8 · avatarheal AH-QUIET 2, 3 · about 9 minutes)

You need: Windows, A52s.
- ★ These three cards use two new data folders, **SpixiWalkT13A** and **SpixiWalkT13B**. They never use the folder of your test account.
- ★ The one stored password on this PC is replaced. Have the password of your Windows test account ready. You do not know it: mark ACC-1, ACC-2 and ACC-3 N/A.
- ★ **The last step of ACC-3 (put back) brings your test account back.** Do it also when you stop after step 1 of ACC-1.
- ★ After each close wait 5 seconds.
- ★ Only the walk account in **SpixiWalkT13A** is deleted here, never your own account and never the test account. Step 7 checks the folder.

1. **Windows:** Spixi is closed. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step folder-A
   ```
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step start
   ```
   You should see: The line `spixiUserFolder = SpixiWalkT13A`. Then the screen **Unlock your wallet**.
   If it is different: The account opens by itself: P1 and P2 are the same. Do step 9 and mark this card N/A.
2. **Windows:** Click the arrow ←, left of the title. Click **Create new account**. Name T13 New, ANOTHER photo, a third password P3 (10 characters or more: write it down). Click **Create my account**. In the question **An account is already on this device** click **Create new**. Run this line (Spixi may stay open).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step state
   ```
   You should see: T13 New opens, with the new photo. **Contacts** is empty: the A52s is NOT there. `wallet=True aside=1 walletsAside=1 contactsAside=1 contactsNow=0 sidefile=False`.
3. **Windows:** Close Spixi and wait 5 seconds. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step start
   ```
   Look, then close Spixi and wait 5 seconds.
   You should see: T13 New opens by itself. No question, no password.
4. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step folder-B
   ```
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step start
   ```
   Type P1 and click **Unlock**. Look, close Spixi and wait 5 seconds.
   You should see: It asks for the password. AH Walk opens, with its contact and the pictures.
5. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step folder-A
   ```
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step start
   ```
   The screen **Unlock your wallet** comes. Click the arrow ←. Click **Restore existing account**, take the file ah-one, type a WRONG password, click **Restore account**.
   You should see: **That password didn’t open the backup.** NO question about an account on this device.
6. **Windows:** Type P1, click **Restore account**. In the question click **Cancel**. Click **Restore account** again. In the question click **Restore**. Run this line (Spixi may stay open).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step state
   ```
   You should see: The question **An account is already on this device** comes two times, with the buttons **Restore** and **Cancel**. There is no second question about contacts. AH Walk opens with photo 1, and the A52s is in its contacts. `wallet=True aside=2 walletsAside=2 contactsAside=1 contactsNow=1 sidefile=False`.
7. **Windows:** ★ Look at **Account**: the name must be AH Walk. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step which-folder
   ```
   ★ Only when both are right: go to **Account** › **Delete data…** › **Delete account**, and confirm. It asks for a password: P1. Do NOT close Spixi. Click **Create new account**: name T13 Three, a password of 10 characters or more that you write down.
   You should see: `spixiUserFolder = SpixiWalkT13A`, and the name AH Walk. The welcome screen, then T13 Three opens. No question about an old account.
   If it is different: Another name, or "your own data folder: STOP": do not delete. Do step 9.
8. **Windows:** With no restart: **Account** › **Backup** › **Back up now**. Save the file in Documents with the name t13-three. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step state
   ```
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step saved
   ```
   You should see: The window of Windows COMES. The button says **Backed up**. There is no message **Backup not made**. `wallet=True aside=0 walletsAside=0 contactsAside=0 contactsNow=0 sidefile=False`. `backup=True`.
9. **Windows:** Close Spixi and wait 5 seconds. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step put-back
   ```
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step start
   ```
   **A52s:** Open the contact AH Walk and tap **Remove contact** (only the contact).
   You should see: `put back`. Your Windows test account opens; it can ask for its password one time. A52s: AH Walk is gone. The walk folders, the copies and the files ah-one, ah-two and t13-three stay in Documents until the main chat says that they may go.

Result: Pass / Fail / N/A · note:

## Part 4 · The agent in Ubuntu — about 10 minutes

### BAR — The list of threads: a bar on the phone, a card on the computer  (selector2 BAR · selector2 CARD · bub2 LOOKS 4 · about 6 minutes)

You need: Windows, A52s, Ubuntu on the PC.
- The test agent is the script `ag4walk.py` with your test node: a file beside the script of this walk. It has no model and no key.
- **The chat of the agent** = the chat with your test node, shown as an agent chat.

1. **Ubuntu on the PC:** In window 1 start the test node, and type its wallet password when it asks.
   ```
   cd ~/spixi-agent-test/node && dotnet ~/spixi-agent-test/QuIXI/QuIXI/bin/Release/net10.0/QuIXI.dll
   ```
   Open window 2 and run this line. Leave it open for this part.
   ```
   cp "/mnt/c/Users/Damir/Claude/Projects/Spixi Rework Of Frontend/Claude outputs/_transfer/ag4walk.py" ~/ && python3 ~/ag4walk.py
   ```
   You should see: The node shows its status. Window 2: `READY` and the number of contacts.
   If it is different: It does not start: mark N/A on the cards of this part and send the last lines. A line with STOP says what to do. Do it and start the line again.
2. **A52s:** Open the chat of the agent and tap the name at the top. The list needs the main chat and two threads or more. It has fewer: tap **New thread**, write a word and send it, until there are two.
   You should see: The top bar grows down in one soft move. Bar and list are one piece, with no line between them. The messages and the message field under it are dark. The arrow points up. The open thread has a grey ground and a tick.
   If it is different: The list jumps, blinks, or grows a second time: mark Fail and say which.
3. **A52s:** Tap **New thread**. Look. Write hello and send it. At once tap the name, then **Main chat**. Wait 10 seconds.
   You should see: In the new thread: the picture of the agent and **What’s next?** in the middle, no card about encryption. After you send, both are gone and your message is there. In the main chat after some seconds: a small number in a blue circle beside the name.
4. **A52s:** Tap the name. Tap the thread that has a number. Tap the name again and press the back button of the phone.
   You should see: The list goes up, and the messages of that thread come up a little into their place. The back button closes only the list. You are still in the chat.
5. **A52s:** Tap the name, then **Main chat**. Go up to the start of the chat.
   You should see: The card about encryption is there, as before.
6. **Windows:** Open the chat of the agent and click the name. The list needs the main chat and two threads here too. It has fewer: click **New thread**, write a word and send it, then click the name again, until there are two. Click **Main chat**. Click the name again, then click a message beside the card. Press the Tab key until the name has a blue frame, then the Enter key, the arrow down key two times, then the Enter key.
   You should see: A card with round corners under the name. The chat beside it does not get dark. A click beside it closes it. With the keys: the frame starts on **Main chat** and goes down two rows. After Enter that thread is there and the frame is on the name.
7. **Windows:** Make the window as narrow as it goes and click the name. Then make it wide. Go to **Chats** and click **Agents** over the list.
   You should see: The card has a small space on both sides, and no text is cut at its edge. In the wide window: the grey answers and the message field have one line on the left and on the right. The list shows the agent.

Result: Pass / Fail / N/A · note:

### INVITE — An app invite from a thread, and the agent texts  (selector2 INVITE 1 to 4 · selector2 WORDS · about 4 minutes)

You need: A52s, Windows.
- The new texts of this train stand in the table. Say for a number in the note if a word is not good. (You saw 1, 6 and 7 on the cards ACC-1 and SAVE.)

| No. | Where | New text |
|---|---|---|
| 1 | Chat, the line for a new contact | You are now connected |
| 2 | Agent chat, a new thread | What’s next? |
| 3 | After an app invite from a thread | Added to your main chat. |
| 4 | Chat info of an agent, under "Show as agent chat" | Gives this chat its own look, shows when the agent is working and lets you stop it. |
| 5 | Delete chat, when the chat has threads | This also deletes all threads in this chat. |
| 6 | Photo in full screen, saved | Photo saved · Photos saved (3) |
| 7 | Photo in full screen, the three dots | Save all photos (3) |

1. **A52s:** Open a thread of the agent, not the main chat. Press the plus button, then **App invite**, and pick an app. Wait 10 seconds. Go back with the back button.
   You should see: The app opens. Then the same thread again. After about one second the line **Added to your main chat.** comes and stays for more than 3 seconds.
   If it is different: No line comes: mark Fail and name the device. That is important for us. There is no app on this device: skip steps 1 and 2 on it and write it in the note.
2. **A52s:** Tap the name at the top.
   You should see: The row **Main chat** says **App invite**.
3. **Windows:** Do steps 1 and 2 there too.
   You should see: The same. Write for each device if the line came.
4. **Windows:** Click the round i in the chat of the agent and read text 4. Close it. Go to **Chats**, click the agent with the right button, click **Delete chat**, read text 5, then click **Cancel**. Do NOT click the red button.
   You should see: Text 4 stands under **Show as agent chat**. Text 5 stands in the question. After **Cancel** the chat is still there.

Result: Pass / Fail / N/A · note:

## Part 5 · The Motorola, your own account — about 5 minutes; you only look

### MOTO — Motorola: the build, calm names, digits, a photo  (smooth1 S-NAMES · bub2 VIEW on a second phone · about 5 minutes)

You need: Motorola, Windows.
- This is **your own** account and wallet: send **nothing**, no payment, no new contact, never Delete account. In the photo tap no **Share**, **Save** or **Delete**.
- Open only a chat with **no unread message**: the other person sees that you read it.
- Never `adb uninstall`, never `pm clear`.

1. **Windows:** Take the A52s off the cable. Connect only the Motorola and unlock it. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train13.ps1" -Step moto-file
   ```
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\moto-update.ps1"
   ```
   It asks for the backup of the app first: make it in Spixi, **Account** › **Backup**. Then it wants the word YES in capital letters.
   You should see: `ready=True` and a name `Spixi-Dev-….apk`. The second script ends with no red text, and Spixi on the Motorola has your chats.
   If it is different: Red text, or `RESULT=STOPPED`: stop, mark this card N/A, tell the main chat.
2. **Motorola:** Look at the names in **Wallet**, in **Apps**, in **Account** › **How to use Spixi**, and after the button for a new chat.
   You should see: The names look like the names in Chats and Account: not bold. Titles, amounts and buttons are still strong. An unread chat is stronger than a read one.
   If it is different: Write which screen is still bold.
3. **Motorola:** Look at the times in **Chats** and at the amounts in **Wallet**.
   You should see: The digits stand close to each other, and the 1 has no wide foot. The amounts end on one straight line at the right.
4. **Motorola:** Open a chat with NO unread message that has photos. Tap a photo. Look, swipe to the next one if there is one, then press the back button of the phone.
   You should see: The photo from edge to edge, with the name and the time at the top. The back button brings the chat again.

Result: Pass / Fail / N/A · note:

## If you have time — not needed for the merge

### LOOK-IN — The lock over the settings, read over the cable  (train 12 LOOK-IN · about 4 minutes)

You need: A52s, Windows.
- A script reads what stands on the screen. It changes nothing on the phone. No voice is turned on.

1. **A52s:** Connect the A52s again. In **Account** the switch **App lock** is on (turn it on if not). Tap it to turn it off. When the password screen comes, close the window of the phone and leave that screen open.
   You should see: The password screen stands there.
2. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\lock-look.ps1" -Name inplace
   ```
   You should see: One line that begins with `saved: inplace`.
   If it is different: Another line: do step 1 again and run it one more time.
3. **A52s:** Tap **Cancel**. Put **App lock** back to what it was.
   You should see: The settings again. The main chat reads the file and tells you the result.

Result: Pass / Fail / N/A · note:

## Later, on the iPhone — not today

### I-PHOTO — iPhone: a photo in full screen  (bub2 IPHONE · about 3 minutes)

You need: iPhone.

1. **iPhone:** Open a photo of an album.
   You should see: **Reply**, **React**, **Share**, **Delete**. There is no Save.
2. **iPhone:** Tap **Share**. In the window of the iPhone tap Save Image.
   You should see: The photo is in the app Photos.
3. **iPhone:** Tap the three dots, then **Share all photos (3)**.
   You should see: The window of the iPhone with all of them. The number is that of the album.

Result: Pass / Fail / N/A · note:

## Which card of a batch is in which card here

| Card of the batch | Here |
|---|---|
| bub2 ALBUM, VIEW, GALLERY, FOLDER, DELETE | ALBUM, VIEW, SAVE, DELETE |
| bub2 SHARE | VIEW, step 6 |
| bub2 LOOKS | LOOKS, steps 1 and 2 · ACC-1, step 3 (the line) · BAR, step 7 (the agent chat) |
| bub2 MENU | W-CHAT, steps 1 to 3 |
| bub2 IPHONE | I-PHOTO, later |
| avatarheal AH-SET, AH-BACK, AH-QUIET | ACC-1, ACC-2, and the last step of ACC-3 |
| avatarheal AH-NAME | LOOKS, step 4 |
| smooth1 S-OPEN | PHONE, step 7 · W-ROWS, step 3 (one step closes while the other one opens) |
| smooth1 S-WIN | W-ROWS, steps 3 and 4 |
| smooth1 S-NAMES | MOTO, steps 2 and 3 |
| clean8 PASS | ACC-1, steps 6 and 7 (Windows) · PHONE, steps 4 and 5 |
| clean8 ROWS | PHONE, steps 1 to 3 · W-ROWS, step 1 · DELETE, steps 5 to 7 |
| clean8 BACKUP | PHONE, steps 5 and 6 · W-ROWS, step 2 |
| selector2 BAR, CARD | BAR |
| selector2 ROOM | W-CHAT, steps 4 and 5 · LOOKS, step 3 |
| selector2 INVITE, WORDS | INVITE · ACC-1, step 3 (the torch) |
| train 10 W-NEW | ACC-3, steps 1 to 6: closed when ACC-1 to ACC-3 pass |
| train 10 W-PASS | ACC-1, steps 6 and 7 · ACC-3, steps 7 to 9: closed with them |

## Not on a card, and why

| What | Why |
|---|---|
| HERMES of train 12 | it needs your real agent; still owed, no part of this train |
| LOOK-IN of train 12 | not walked yet: it stands in the part "If you have time" |
| the rest of M-FONT (the font of the phone) and of AGENT (Working, Stop) | walked and passed with train 12, on 29 December |
| smooth1 S-OPEN steps 3 and 4 (Payments in Chat info, Paste link in Add app) | the same function as the steps of the guide; a test of the page holds each place |
| clean8 ROWS 5 to 7 on the phone, and 8 | the same code on both platforms; the card DELETE walks it on Windows. Developer opens in S-WIN |
| a backup that is refused | no tap can make one: a run of the code holds this case |
| a restore on the A52s itself | it needs an app with no account; the older cards did it on Windows in the same way |
| KEYS, WALLET, CALL and the two looks of the page of train 11 | you did them on 30 December, and they passed |
| the format bar | not in this train: after the launch |
| clean2, clean3, clean4, clean6, clean9, clean10 | they change no code: a tool compared each file, word by word of the code |
