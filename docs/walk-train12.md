# Walk — train 12 (one build, one walk: small2, revfix8, revfix14, look1b, ag4, clean1, revfix6)

The same cards are the private page "Spixi walk · train 12" (https://claude.ai/artifact/VvUz67h9WfytjxarNffhPR): one card open at a time, a Copy button per command, Pass / Fail / N/A, a note, "Copy results". This file and the page are made from ONE card list; two looks for the main chat stand on the page only. The long commands are in `train12.ps1`, and the test agent is `ag4walk.py`, both in `Claude outputs\_transfer` on the PC (not in the repo).

★ **NOT YET: this needs the build of train12** (`work/train12`). The main chat tells you when the compile is green.

16 cards in 5 parts, about 95 minutes in all (an estimate). The part "If you have time" is not needed for the merge. The Apple cards are for later.

- **Parts 1 to 4: only TEST accounts,** never your own account. **Part 5 is your own account on the Motorola:** you only look.
- **No card sends IXI.** Never press **Confirm & send**.
- **Never Delete account on a test account** or on your own: only in the second copy **SpixiProbe** (card PROBE), and in the walk folder of the spare card W-PASS. Never `adb uninstall`, never `pm clear`, never "Force stop".
- The Windows build is a step of the script. **No Visual Studio, no Ctrl+F5.** Each later start of Spixi on Windows is the line `train12.ps1 -Step start` on the card: Spixi reads a settings file from its working folder.
- After a close, wait 5 seconds before the next start.
- Spixi is set to **English** on every test device.
- Run `use-a52s.ps1` as you always do before the first `adb` line. Connect only one phone at a time.
- The voice for blind people on the phone (TalkBack, VoiceOver) stays OFF: no card needs it.
- You can stop after each part. Do the cards in this order.

## Part 1 · One set-up — about 13 minutes of work; the Android build runs alone while you do Part 2

### S-WIN — The copy, the branch and the Windows build  (new: copy, branch, build · the lines for a new build of each batch · about 8 minutes)

You need: Windows.

1. **Windows:** Have these things ready: the USB cable of the A52s, the cable of the Motorola, the test agent in Ubuntu.
   You should see: You have them.
2. **Windows:** Close Spixi and Visual Studio. Wait 5 seconds. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step copy
   ```
   It copies your data folder, the page stores and the native settings to Documents. It can take some minutes.
   You should see: **copied=True stores=True**.
   If it is different: Red text about a walk that is not put back: do the step that it names, then run this line again. A **False**, or other red text: stop and tell the main chat.
3. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step branch
   ```
   It gets the branch `work/train12`.
   You should see: The last line begins with **same=True parts=7 of 7** and ends with the commit.
   If it is different: Red text about the network: run it again. Something else: stop and tell the main chat.
4. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step wipe
   ```
   It deletes the old build folders, not your data.
   You should see: **wiped**.
   If it is different: Red text: close every Spixi and Visual Studio window and run it again.
5. **Windows:** Run this line. No Visual Studio is needed.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step windows-build
   ```
   It takes some minutes and shows no text while it works.
   You should see: **exit=0 csErrors=0 exe=True pages=True**.
   If it is different: Something else: stop. The main chat reads `train12-windows-build.txt`.
6. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step win-check
   ```
    It says **build=NEW**: run this line, then unlock Spixi.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step start
   ```
   You should see: **build=NEW**. Spixi starts with your Windows test account and your chats.
   If it is different: **build=OLD**, or red text: stop, mark no Windows card.
7. **Windows:** Go to **Account** › **Developer**. Look at the card "Release flags (a change acts after a restart)"
   You should see: The last three rows are there and ON: **Android: the font of the phone in Spixi**, **Chats: a message counts as read when the chat is really on the screen**, **Agent chats: "Working" and Stop**.
   If it is different: A row is not there: the old build runs, stop. No **Developer** in Account: tap the Spixi logo at the top of Chats ten times, fast.

Result: Pass / Fail / N/A · note:

### S-AND — The Android build on the A52s  (new: build, install · the A52s keeps its letters: look1, note 1 · about 5 minutes)

You need: Windows, A52s.

1. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step android-build
   ```
   It makes two builds: the test build, and a second copy for the card PROBE. Spixi on Windows can stay open. **Do Part 2 on Windows while it runs, then come back here.**
   You should see: **exit=0 csErrors=0 apk=True**. **second copy: exit=0 apk=True**.
   If it is different: The first line is different: no card with a phone today; the main chat reads `train12-android-build.txt`. Only the second line is different: mark the card PROBE N/A, go on.
2. **A52s:** Connect the A52s by USB. Unlock it.
   **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step android-install
   ```
   It installs the build over the old one; your data stays.
   You should see: **Success**.
   If it is different: Something else: stop, mark no card with the A52s.
3. **A52s:** Open Spixi and unlock.
   **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step android-check
   ```
   You should see: **build=NEW**.
   If it is different: **build=OLD**, or red text: stop, mark no card with the A52s.

Result: Pass / Fail / N/A · note:

## Part 2 · Windows alone, while the build runs — about 8 minutes

### READ — The new English texts: read them, by number  (revfix8 READ · about 4 minutes)

You need: Windows.
- No device is needed. Only the new texts stand here; the old ones are gone.

| No. | Where | New text |
|---|---|---|
| 1 | Chat info › Leave group (a member) | You stop receiving its messages. Your copy of the chat is removed from this device. |
| 2 | Leave a group that you own (three places in the pages, and the window of the app) | You own this group. If you leave, the group and its messages are removed from your device and from the devices of all members. |
| 3 | Remove a contact with shared groups | You leave the ticked groups first. Their chats are removed from this device. Then the contact is removed. A group that you own is removed for all its members. |
| 4 | The window of the app: leave a group | You will stop getting messages from this group. Your copy of the chat is removed from this device. |
| 5 | The window of the app: remove a contact with shared groups | You also leave the groups you share with this contact ({0}). A group that you own is removed for all its members. |
| 6 | Mini app, its details | Runs inside Spixi. It can send data to other people and services. It cannot pay without your OK. |
| 7 | Wide window, no chat open | Chats with your contacts are end-to-end encrypted. Your chat history is stored on this device. |
| 8 | First file of a contact: "Download photos automatically?" | Then photos from your contacts download when they arrive, up to 10 MB each. You turn it on in Account › Privacy. |
| 9 | What’s new, privacy | Hide read receipts, typing and your online status. You find all three in Account › Privacy. |
| 10 | Account, the row Notifications | Sounds and ringtone |
| 11 | Wallet › Receive, a search with no result | No one in this list matches “{q}”. |
| 12 | Copy of messages failed | Couldn’t copy the messages. (one message: Couldn’t copy this message.) |
| 13 | Message info in a group | No read receipts yet |
| 14 | Top of a public room | **Public room** / This is a public room. Messages here are not end-to-end encrypted. The people who run it can read them. |
| 15 | Restore, under the password | After a restore, older transactions may not show in the list. That does not change your balance. |
| 16 | Tip in a chat | Post-quantum chat encryption |
| 17 | The question before a restore, title | Restore on this device? |
| 18 | The question before a restore, text | This device still has contacts from an account whose wallet file is missing. An account backup replaces them with its own contacts, and a copy of the current ones is kept in the Spixi data folder. A wallet file alone does not change them. |
| 19 | Menu of a chat that is being set up | no text any more: "Cancel handshake" is gone, it did nothing |
| 20 | New account: a password with "your nickname:" in it | no text any more: such a password is accepted |

1. **Windows:** Read the table under this step list. Say for each number if the text is good. A better word: write it in the note with the number.
   You should see: Each text is plain and says what happens.

Result: Pass / Fail / N/A · note:

### W-ACC — Windows: a backup made, cancelled, made again; the theme "System"  (clean1 BACKUP (steps 1 to 3) · small2 THEME (steps 1, 2) · about 4 minutes)

You need: Windows.

1. **Windows:** Go to **Account** › **Backup**. Press **Back up now**. Save the file in Documents with the name **train12-one**.
   You should see: The button says **Backed up**. The line above it has the date of now. There is no message **Backup not made**.
2. **Windows:** Go back one screen and open **Backup** again. Press **Back up now**. In the window for the place press **Cancel**.
   You should see: The button still says **Back up now**. The date above it did not change. No message comes.
   If it is different: It says **Backed up**, or a message comes: mark Fail and write the words.
3. **Windows:** Press **Back up now** again. Save the file with the name **train12-two**.
   You should see: The button says **Backed up**. The line above it has the date of now.
4. **Windows:** Go to Account › **Theme** › **System**. Go to Chats. In the Windows settings (Personalisation › Colours) change the mode from light to dark, or from dark to light. Open **Account** in Spixi.
   You should see: The bar on the left side and the page have the same theme. No flash of the other one.
   If it is different: One is light and one is dark: Fail, make a picture.
   Then: Take your own theme and mode back.

Result: Pass / Fail / N/A · note:

## Part 3 · Windows and the A52s — about 45 minutes

### GROUP — A group keeps its name, and its owner reads that it goes for all  (revfix14 PLUS · revfix8 W-GROUP · clean1 INFO (step 8) · about 6 minutes)

You need: Windows, A52s.
**Careful:** **Each leave in this card ends with Cancel.** Nothing is removed.

1. **Windows:** In Chats click the plus button › **Create group**. Choose two contacts that are test accounts; one is the A52s. Go on, type the name **Mum+Dad** and click **Create group**.
   You should see: The new group opens. Its name is **Mum+Dad**, with the plus sign.
   If it is different: **Mum Dad** with a space: Fail. You have only one test contact: take any group that Windows made for steps 3 and 4, and write it in the note.
2. **A52s:** Open Spixi and look at the chats.
   You should see: The group is there with the name **Mum+Dad**.
3. **Windows:** In **Chats** right-click **Mum+Dad** and click **Delete chat**. Read the text under the box **Leave group**. Do NOT tick a box. Click **Cancel**. Open **Mum+Dad**, click its name at the top, click **Leave group**, read the text, click **Cancel**.
   You should see: Two times: "You own this group. If you leave, the group and its messages are removed from your device and from the devices of all members."
   If it is different: "Everyone in the group is told you left …": mark Fail. Click **Cancel**.
4. **Windows:** Open a group that the **A52s** made. (You have none: make one on the A52s with Windows in it, name **TextMember**.) In **Chats** right-click it, click **Delete chat**, read the text under **Leave group**, tick nothing, click **Cancel**. Open that group and click its name at the top. Stop after the page text with **Cancel** if you ever changed "System confirm before remove, leave, kick, ban" on the Developer page of this PC (it is ON by itself). Click **Leave group**, read the text, then click **Leave**: a window of Windows opens. Read it. In that window click **Cancel**.
   You should see: At **Delete chat**: "Everyone in the group is told you left, even if they are offline right now." In the page: "You stop receiving its messages. Your copy of the chat is removed from this device." In the window: "You will stop getting messages from this group. Your copy of the chat is removed from this device." After **Cancel** the group is still there.
   If it is different: No window of Windows opens and the group is gone: mark Fail and write it in the note.
5. **A52s:** Open **Mum+Dad**, open its **Group info**. Did you ever turn off "System confirm before remove, leave, kick, ban" on the Developer page of the **A52s**? Then do not do this step: write it in the note. Tap **Leave group** and say yes in the sheet of the page. In the window of the phone tap **Cancel**.
   You should see: The window of the phone asks. After **Cancel** the group is still in the list.
   If it is different: The group is gone and no window came: Fail.

Result: Pass / Fail / N/A · note:

### INFO — Chat info: each row one time; Save says when it fails; "Requested" after the request is out  (clean1 INFO (steps 1 to 6, 10, 11) · small2 SAVE · small2 REQUEST · about 8 minutes)

You need: Windows, A52s.
**Careful:** **No IXI is sent.** Never press **Confirm & send**. Each red action ends with **Cancel** in the window of Windows or of the phone.

1. **A52s:** Send a **photo** and a small **text file** (its name ends with `.txt`) to the Windows account.
   **Windows:** Download both in the chat: the round button with the arrow down.
   You should see: Both are in the chat on Windows.
2. **Windows:** In the chat with the A52s: the button with the plus › **Request**, amount **1**, then the large button at the bottom.
   **A52s:** Look at the chat.
   You should see: Windows: **Requested**, then the sheet closes and the card of the request is in the chat, one time. A52s: the request, one time.
   If it is different: The button keeps turning: Fail.
3. **Windows:** Go to **Contacts** and click the contact of the A52s: the page **Contact details**. Click **Request**, amount **2**, the large button.
   **A52s:** Tap **Decline** on both requests.
   You should see: **Requested**, as in step 2. After Decline both cards on Windows say so.
4. **Windows:** In the chat with the A52s click the photo: it opens large, inside Spixi. Click the button with the arrow down into a bar, at the top right. In the window "Save as" press **Cancel**.
   You should see: The window "Save as" came. After **Cancel** the photo, and no words.
   If it is different: Nothing opens and no words come: Fail.
5. **Windows:** Leave the photo open in Spixi. In Explorer open **Documents › Spixi › Downloads** and give the photo another name. Click the same button in Spixi.
   You should see: **The photo could not be saved.** at the bottom.
   If it is different: Nothing, or an English note of Windows beside it: Fail.
   Then: Give the photo its old name back. Close the photo.
6. **Windows:** Click the name at the top of the chat: **Chat info** opens. Click **Pay**, look, and close it. Do NOT send. Click **Mute**. Close Chat info and open it again.
   You should see: The buttons **Call**, **Pay**, **Mute**, then **Groups you are both in**, **Payments** (only if there was ever a payment between you), the actions, and at the end the buttons **Media** and **Files**, each with a number. The button still says **Unmute**.
   Then: Click **Unmute**.
7. **Windows:** At the end of Chat info click **Media**, then the photo: it opens large. Close it. Open its menu (the right mouse button) and choose **Show in chat**. Is Chat info closed now? Open it again. Click **Files**, open the menu of the file and choose **Show in Downloads**. Close it. In Chat info click the group in **Groups you are both in**.
   You should see: The chat shows that photo. The **Downloads** screen with that file marked. The chat of the group opens.
8. **A52s:** Open the photo of step 1 in the chat, tap the same button, choose a folder, save.
   You should see: No words. The photo is in the folder.
   If it is different: **The photo could not be saved.** and the photo is there: Fail.
9. **A52s:** Open the **Chat info** of the chat with Windows. Did you ever turn off "System confirm before remove, leave, kick, ban" on the Developer page of the **A52s**? Then do not do this step: write it in the note. Tap **Delete chat history**. Say yes in the sheet of the page. In the window of the phone tap **Cancel**. Tap **Remove contact**. The sheet lists the groups that you share: tick each one, tap **Leave … & remove**, then **Leave & remove**. In the window of the phone read the text and tap **Cancel**.
   You should see: Each time the window of the phone asks. At **Remove contact** it says "You also leave the groups you share with this contact …" The messages are all there, the contact and the groups are still in the list.
   If it is different: An action runs with no window of the phone: STOP there, do not tap **Remove contact**, mark Fail and write which one.

Result: Pass / Fail / N/A · note:

### FILE — A received file that you changed still opens, and the start is fast  (revfix6 FILE · revfix6 START · about 4 minutes)

You need: Windows.

1. **Windows:** In the chat with the A52s click the text file of the card INFO. Write one more line into it, save, close the editor. Click the file in the chat again.
   You should see: The file opens **with your new line**.
   If it is different: The chat says that the file is gone, or offers the download again: mark Fail.
2. **Windows:** Close Spixi. Wait 5 seconds. Run this line, unlock, wait 10 seconds. Then close Spixi and do this one more time.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step start
   ```
   Open the chat and click the file.
   You should see: Spixi starts each time with your chats, the icons and the texts as always. The file opens with your new line.
   If it is different: A page without colours or without text: mark Fail.
3. **Windows:** Run this line.
   ```
   Select-String -Path "$env:USERPROFILE\Documents\Spixi\ixian*.log" -Pattern "\[START\] page files|copyResources:" | Sort-Object { (Get-Item $_.Path).LastWriteTime }, LineNumber | Select-Object -Last 6 | ForEach-Object { $_.Line }
   ```
   Copy the lines into the note.
   You should see: Two lines for each start: **copyResources: 0 copied, … unchanged** and **[START] page files: all=… ms, of it reading=… ms**. **reading** is under **150 ms** in the last two starts.
   If it is different: **0 unchanged** in the last start, or 150 ms and more: mark Fail; the main chat decides. No line with **[START]**: the old build ran, mark N/A.

Result: Pass / Fail / N/A · note:

### LEAVE — Leave the app at once, and no message is lost  (small2 LEAVE · revfix14 HELD · about 4 minutes)

You need: A52s, Windows.

1. **A52s:** Close Spixi: swipe it away in the list of open apps.
   **Windows:** Send **one**, **two** and **three** to the A52s.
   **A52s:** Open Spixi by hand. As soon as you see the chats, go to the Home screen. Do this three times, one after the other.
   You should see: Each time the Home screen is there at once.
   If it is different: It stands still for a second or more, or Android says that Spixi does not respond: Fail, write how long.
2. **A52s:** Wait one minute. Open Spixi, open the chat.
   You should see: **one**, **two**, **three**, each one time.
   If it is different: One is not there, or is there two times: Fail, write which one.
3. **A52s:** Turn on flight mode. In the same chat type **sent without a line** and tap Send. Go back to the chats at once.
   You should see: The row of the chat shows **sent without a line** as its last message, not as **Draft**.
   If it is different: **Draft** stands there for more than two seconds: Fail.
4. **A52s:** Open the chat again. Type **sent and closed**, tap Send, and at once swipe Spixi away. Open Spixi and the chat again.
   You should see: **sent and closed** stands in the chat one time and the message field is empty; or it does not stand in the chat, and then it is in the message field. Never both.
   If it is different: It stands in the chat AND in the field, or in neither: Fail.
   Then: Turn flight mode off.

Result: Pass / Fail / N/A · note:

### SEEN — A message counts as read when the chat is really on the screen  (revfix6 AWAY · revfix6 LOCK · about 5 minutes)

You need: A52s, Windows.
- **Two green ticks** under a message = the other side read it. Two grey ticks = it only arrived. Give a tick 10 seconds.
- App lock stays On for the next card. You put it back there.

1. **A52s:** Account › **Security & privacy**: **App lock** On (was it on already? Write it in the note), **Read receipts** On, on Windows too (was one of them off? Write it in the note). Open the chat with Windows and look at it. Go to the Home screen (do not swipe Spixi away).
   **Windows:** Open the chat with the A52s. Send **a1** and **a2**. Wait 15 seconds.
   You should see: A notification on the A52s. On Windows **no** green ticks.
   If it is different: Two green ticks: mark Fail.
2. **A52s:** In less than a minute open Spixi again from its icon. Touch nothing else.
   You should see: The same chat with **a1** and **a2**. The notification is gone. On Windows both get two green ticks within 10 seconds.
   If it is different: The lock came: you were slow. Unlock, then look at the ticks.
3. **A52s:** Go to the Home screen. Wait **two minutes**. Open Spixi from its icon. **Do not unlock** (close the window of the fingerprint if it comes).
   **Windows:** Send **b1** and **b2**. Wait 20 seconds.
   You should see: The A52s shows only the lock. On Windows **no** green ticks.
   If it is different: Green ticks: mark Fail.
4. **A52s:** Unlock.
   You should see: The chat with **b1** and **b2**. On Windows both get two green ticks within 10 seconds. The chats list shows no number at this chat.
5. **Windows:** Leave the chat open. Click into another window, so that Spixi is not in front.
   **A52s:** Send **a3**. Wait 15 seconds.
   **Windows:** Click into Spixi.
   You should see: On the A52s **a3** has no green ticks before the click, and two within 10 seconds after it.
   Then: **Read receipts** as they were before the card.

Result: Pass / Fail / N/A · note:

### WAKE — The closed app: a muted chat stays silent, and a message that wakes the app is there  (revfix14 MUTE · small2 WAKE · about 8 minutes)

You need: A52s, Windows.

1. **A52s:** Account › **Security & privacy** › **App lock** is **On** (turn it on if not). Open the chat with your Windows account, tap its name, tap **Mute**. Go to the Home screen (do not swipe Spixi away). Wait one minute.
   **Windows:** Run this line. It ends Spixi on the phone as Android does it.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step kill
   ```
   You should see: **killed**.
   If it is different: **still there**: wait one minute on the Home screen and run it again.
2. **Windows:** Send **m1** to the A52s. Wait two minutes. Do not open Spixi on the A52s.
   You should see: No sound and no notification on the A52s.
   If it is different: A notification: Fail, write its words.
3. **A52s:** Open Spixi and unlock it. Open the chat: **m1** is there. Tap its name, tap **Unmute**. Go to the Home screen, wait one minute.
   **Windows:** Run the line again.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step kill
   ```
   Send **m2**.
   You should see: **killed**, then ONE notification of Spixi within two minutes.
   If it is different: No notification after three minutes: Fail.
4. **A52s:** Open Spixi, unlock. Turn **App lock** off. Go to the Home screen, wait one minute.
   **Windows:** Run the line again.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step kill
   ```
   In Spixi send **wake 1** to the A52s, wait five seconds, then close Spixi on Windows. Leave it closed to the end of the card.
   You should see: **killed**, then one notification within one minute.
   If it is different: None after two minutes, or two: Fail, write how many.
5. **A52s:** Tap the notification. The chat opens.
   You should see: **wake 1**, one time, with Windows still closed.
   If it is different: It is not there: Fail; wait one minute more and write if it comes.
   Then: App lock as it was before the card SEEN.

Result: Pass / Fail / N/A · note:

### PROBE — Delete account leaves no file, and works right after the start  (revfix14 FILES · small2 DELETE · clean1 BACKUP (step 4) · about 10 minutes)

You need: Windows, A52s.
**Careful:** **Delete account is walked ONLY in the second copy,** never on a test account and never on your own. Only in the second copy. In Settings › Apps its name is **SpixiProbe**. The two icons look the same: never open the second copy by its icon, only with the line of the step.

1. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step probe-install
   ```
   You should see: **Success**.
   If it is different: Red text: mark this card N/A, "needs a spare phone"
2. **Windows:** Run this line. It opens the second copy.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step probe-open
   ```
   **A52s:** It shows the welcome screen: **Create new account**, name **Old One**, a password that you write down for this card. Account › **Backup** › **Back up now** › **Save File**, and save the file in Downloads. It can ask for the notifications and, in step 5, for the camera: allow both.
   You should see: The Backup screen comes back with the date of today. There is NO question **Did you save the backup?**.
   If it is different: Your test account is there: STOP, you are in the wrong app.
3. **Windows:** Run this line. It says which kinds of files are there, no name.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step files
   ```
   You should see: **wallet=1 walletCopies=1** and **backup=1** in the line.
   If it is different: **NOT read**, or red text: write it in the note, go on without the lines of this kind.
4. **A52s:** ★ Look at the name in Account: it must be **Old One**. Account › **Delete data…** › **Delete account**, and confirm. Stay on the welcome screen.
   **Windows:** Run the line again.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step files
   ```
   You should see: The welcome screen. **wallet=0 walletCopies=0 sideFiles=0 backup=0 accountFile=0 picture=0 putAside=0**.
   If it is different: Another name than **Old One**: STOP, do not delete. A number that is not 0: Fail, copy the line into the note.
5. **A52s:** **Create new account**, name **New Two**.
   **Windows:** Go to Account › **My address**: the QR code of your Windows account shows.
   **A52s:** In SpixiProbe: Contacts › **Add contact**, scan the code on the screen of the PC, **Send request**.
   **Windows:** Accept the request of **New Two**. Run the line again.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step files
   ```
   You should see: No old chat; the chat with Windows is there on both. **wallet=1 walletCopies=1 sideFiles=0 backup=0** in the line.
   If it is different: **walletCopies=2**: Fail.
6. **A52s:** Close SpixiProbe: swipe it away.
   **Windows:** Send **old 1** and **old 2** to **New Two**. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step probe-open
   ```
   **A52s:** ★ Look at the name in Account: it must be **New Two**. Go at once to Account › **Delete data…** › **Delete account**, and confirm.
   You should see: The welcome screen, after some seconds.
   If it is different: Another name than **New Two**: STOP, do not delete. More than ten seconds: Fail, write how long.
7. **A52s:** **Create new account**, name **Three**. Wait one minute.
   You should see: No chat and no contact. Nothing of **old 1** or **old 2**.
   If it is different: Something of the old account is there: Fail, make a photo.
8. **A52s:** Open Settings › Apps › **SpixiProbe**. ★ Read the name at the top. It must be **SpixiProbe**. Tap **Uninstall**. Delete the backup file in Downloads.
   You should see: Settings › Apps shows no SpixiProbe. Spixi Dev is there, with your account. (The contact **New Two** on Windows can stay.).
   If it is different: The page shows another name: STOP, go back.

Result: Pass / Fail / N/A · note:

## Part 4 · The agent in Ubuntu — about 22 minutes

### AGENT — The agent runs: "Working" in the chat and in the list  (ag4 AGENT · ag4 WORK · ag4 LOST (step 1) · about 7 minutes)

You need: Windows, A52s, Ubuntu on the PC.
- The test agent is the script `ag4walk.py` with your test node. It has no model and no key. What you write decides what it does.
- **The chat of the agent** = the chat with your test node, with the robot head on the picture.

1. **Ubuntu on the PC:** In window 1 start the test node, and type its wallet password when it asks.
   ```
   cd ~/spixi-agent-test/node && dotnet ~/spixi-agent-test/QuIXI/QuIXI/bin/Release/net10.0/QuIXI.dll
   ```
   You should see: The node shows its status.
   If it is different: It does not start: mark N/A on the cards of this part and send the last lines.
2. **Ubuntu on the PC:** Open a second Ubuntu window, window 2. Run this line and leave the window open for this part.
   ```
   cp "/mnt/c/Users/Damir/Claude/Projects/Spixi Rework Of Frontend/Claude outputs/_transfer/ag4walk.py" ~/ && python3 ~/ag4walk.py
   ```
   You should see: **READY** and the number of contacts.
   If it is different: A line with **STOP** says what to do. Do it and start this line again.
3. **Both:** Open the chat of the agent, first on Windows, then on the A52s. If it asks **Show this as an agent chat?**, read the text and press **Show as agent chat**.
   You should see: Window 2 has a new line with **"mode"** and **"on":true** for each device.
   If it is different: No such line: go to Chats, wait 15 seconds, open the chat again. Still none: mark Fail and stop this part.
4. **Windows:** Write **hello** and send it. Look at the end of the chat.
   You should see: **Working · terminal** with three moving dots, after some seconds **Working · read_file**. After about 6 seconds the answer **Finished: hello**, and the line is gone.
5. **Windows:** Write **long**, send it, and go at once to the list of the chats. Open the chat again and write a few words in the field, but do not send them. Look at the list again.
   You should see: The row of the agent says **Working: terminal**, then other words. With your words in the field it still says **Working: …**, not **Draft**.
   Then: Empty the field. Wait until the agent has answered: the row shows the answer.
6. **A52s:** Write **label** and send it. Look at the chat, then at the list.
   You should see: One line: Working, a point, then the words `<b>bold</b> and much too…` with the signs `<` and `>`, cut with three points. No word is in thick letters. The line does not jump and does not cover a message. The row says **Working: …** too.

Result: Pass / Fail / N/A · note:

### STOP — The round button stops the agent  (ag4 STOP · ag4 LOST (step 2) · about 5 minutes)

You need: Windows, A52s, Ubuntu on the PC.

1. **Windows:** Write **long** and send it. Wait 2 seconds and look at the round button beside the field. Type one letter in the field, then take it away.
   You should see: It has a small square in it: this is **Stop**. With the letter the button is Send again, without it Stop is back.
2. **Windows:** Press **Stop**.
   You should see: **Stopping…** for a moment, then **Stopped** behind your message. No answer comes. The button is the microphone or Send, as always.
   If it is different: **Finished: long** comes after 40 seconds: mark Fail.
3. **Windows:** Write **hello** and send it.
   You should see: The agent works and answers. **Stopped** stays where it was, above your new message.
4. **A52s:** Write **long** and press Send quickly two times. Wait 2 seconds, press **Stop**.
   You should see: The second tap did not stop the agent. **Stop** works when you press it later.
5. **A52s:** Write **lost** and send it. Wait 40 seconds and leave the chat open.
   You should see: **Working · terminal**, and after about 30 seconds the line and the **Stop** button go away. No answer comes.

Result: Pass / Fail / N/A · note:

### QUIET — The agent does not answer the Stop: your message waits and is not lost  (ag4 QUIET · about 5 minutes)

You need: Windows, Ubuntu on the PC.

1. **Windows:** Write **quiet** and send it. Wait 2 seconds and press **Stop**. Write **second** and send it at once.
   You should see: **second** stands in the chat. Window 2 says **(it does not answer this Stop)**, and **no** line about **second** yet.
2. **Windows:** Wait 6 seconds.
   You should see: **The agent did not respond to Stop.** In window 2 the line **message in the main chat: second** comes now.
   If it is different: **second** never comes in window 2: mark Fail.
3. **Windows:** Wait until **Finished: quiet** is there. Write **quiet** again, send it, wait 2 seconds, press **Stop**, write **third**, send it, and close Spixi at once, in less than 5 seconds.
   You should see: Window 2 has no line about **third**.
   If it is different: The line is there already: you were too slow. Do this step again one time.
4. **Windows:** Wait 5 seconds. Run this line, unlock, wait one minute.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step start
   ```
   You should see: Window 2 has the line about **third**, one time. The line **The agent did not respond…** in the chat is gone after the start: that is right.

Result: Pass / Fail / N/A · note:

### THREADS — Two threads work, one is stopped; then the agent chat is turned off  (ag4 THREADS (steps 1 to 4) · ag4 OFF · about 5 minutes)

You need: Windows, Ubuntu on the PC.

1. **Windows:** In the chat of the agent press the title, then **New thread**. Write **long** and send it. Press the title and go to the **Main chat**.
   You should see: **Working · …** in the new thread. No **Working** in the main chat, and no **Stop**.
2. **Windows:** Write **long** here too and send it. Wait 2 seconds and press **Stop**.
   You should see: **Stopped** in the main chat only. In window 2 the stop has **"t":0**.
3. **Windows:** Go back to the new thread.
   You should see: No **Stopped** here. It still works, and **Finished: long** comes at the end.
   If it is different: You were slow: the answer is there already. That is right too.
4. **Windows:** Press the button with the **i** at the top. Read the words under **Show as agent chat** and turn it off. In the chat write **hello** and send it.
   You should see: The words say that you can see when the agent works and stop it. Window 2 has a line with **"on":false**. No **Working** in the chat and none in the list. The answer comes.
5. **Windows:** Turn **Show as agent chat** on again.
   You should see: **"on":true** in window 2.
   Then: In window 2 press **Ctrl+C**. Stop the node in window 1 if you do not need it.

Result: Pass / Fail / N/A · note:

## Part 5 · The Motorola, your own account — about 7 minutes; you only look

### M-FONT — Motorola: the build, then the font of the phone  (train 11 M-FONT, M-LOOK (short) · look1, note 1 · about 7 minutes)

You need: Motorola, Windows.
**Careful:** This is **your own** account and wallet: send **nothing**, no payment, no new contact, never Delete account, never the Seed button in Developer. Open only a chat with **no unread message**: the other person sees that you read it. Only `adb install -r`: never `adb uninstall`, never `pm clear`.

1. **Windows:** Take the A52s off the cable. Connect **only** the Motorola and unlock it. Run this line: it puts the same build beside the script, with its commit in the name.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step moto-file
   ```
    Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\moto-update.ps1"
   ```
   It asks for the app's own backup first: make it in Spixi, Account › Backup. Then it wants the word YES in capital letters.
   You should see: The first line says **ready=True** and a name **Spixi-Dev-….apk**. The second script ends with no red text, and Spixi on the Motorola has your chats.
   If it is different: Red text, or **RESULT=STOPPED**: stop, mark this card N/A, tell the main chat.
2. **Motorola:** Open **WhatsApp**, open a chat. Look at the letters **a**, **g**, **t** and at the numbers of the time. Close Spixi (swipe it out of the open apps), wait 5 seconds, start it. Look at the chats and at a chat with no unread message.
   You should see: Spixi has the letters of WhatsApp now.
   If it is different: Still the old letters (Roboto): that is what step 3 is for. Go on. The switch **Android: the font of the phone in Spixi** (Account › Developer) must be ON.
3. **Windows:** Do this in every case. Run this line (only the Motorola on the cable) and copy all lines into the note.
   ```
   adb -d logcat -d | Select-String "\[FONT\]"
   ```
   You should see: **own files=…** and **page used=1 body=1**: Spixi paints with the font of the phone.
   If it is different: **own files=…** and **page used=0**: the page got the files and did not use them: Fail. **own files=…** and **body=0**: the text of that page asks for another font first: Fail. **own files=…** and no **page** line: start Spixi again and run the line again. **same rule=roboto …**: Android does not know the name in this app and gives Roboto: Fail. **same rule=** and another word: that rule refused the file: Fail. No line at all: start Spixi again and run the line again.
4. **Motorola:** Spixi has the font of the phone: start it again three times. Look at the first moment of the chats and of a chat. Do not type in a chat: the other person sees that you write.
   You should see: The text is there at once, in the right font. Nothing is cut and nothing jumps. Your answer for the note: the font of the phone **on** or **off** in the store.
   If it is different: Spixi still has Roboto: skip this step.

Result: Pass / Fail / N/A · note:

## If you have time — not needed for the merge

### INVITE — An app invite declined and joined: the card keeps its answer  (clean1 INVITE)

You need: Windows, A52s.

1. **Windows:** In the chat with the A52s click the plus sign › **App invite**. Invite the phone to a mini app that both have.
   **A52s:** Tap **Decline**.
   You should see: On the A52s the card is small: **You declined this invite**.
2. **A52s:** Close Spixi from the list of open apps. Wait 5 seconds. Start Spixi and open the chat.
   You should see: The card still says **You declined this invite**. It has no buttons.
3. **Windows:** Invite again.
   **A52s:** Tap **Join**. Close the app and go back to the chat. Close Spixi from the list of open apps. Wait 5 seconds. Start Spixi and open the chat.
   You should see: The new card says **You joined this app** and has one round button. The card of step 1 still says **You declined this invite**.
   Then: Tap the round button: the app opens again. Close it.
4. **A52s:** Hold the microphone and record a voice message of some seconds for Windows.
   **Windows:** Play the message to its end. Then open another chat and come back.
   You should see: The message is shown as played: the sign of the microphone has the same colour as before you left the chat.

Result: Pass / Fail / N/A · note:

### A-THEME — A52s: the theme "System" when Android makes the screen again  (small2 THEME (steps 4 to 6))

You need: A52s.

1. **A52s:** In Spixi: Account › **Theme** › **System**. In the Android settings: Developer options › **Don't keep activities**: on. Open Spixi, open a chat. Pull down the bar from the top and tap **Dark mode** while Spixi is in front.
   You should see: The chat changes its theme.
2. **A52s:** Go to the Home screen, wait ten seconds, open Spixi. Look at Chats, Wallet and Account.
   You should see: Each page in the new theme.
   If it is different: One page is in the old theme: Fail, write which one.
   Then: **Don't keep activities**: off. Take your own mode back.

Result: Pass / Fail / N/A · note:

### A-ROOM — A public room says that it is public  (revfix8 A-ROOM)

You need: Windows.

1. **Windows:** Open the room of a bot and scroll up to the first message.
   You should see: **Public room**, and "This is a public room. Messages here are not end-to-end encrypted. The people who run it can read them."
   If it is different: "Encrypted. Peer-to-peer. Yours alone.": mark Fail. You have no room of a bot: mark N/A.
2. **Windows:** Go back. Open the chat with your other test account and scroll up to the first message.
   You should see: **Encrypted. Peer-to-peer. Yours alone.**, as before.

Result: Pass / Fail / N/A · note:

### W-SL — The same texts in Slovenian  (revfix8 W-SL)

You need: Windows.

1. **Windows:** Go to **Account** › **Language** and choose **Slovenščina**. On the page **Račun** look at the row **Obvestila**.
   You should see: "Zvoki in zvonjenje ob klicu"
2. **Windows:** Open the group **Mum+Dad**, click its name at the top. Click the red row **Zapusti skupino**. Read the text. Click **Prekliči**.
   You should see: "Vi ste lastnik te skupine. Če jo zapustite, se skupina in njena sporočila odstranijo z vaše naprave in z naprav vseh članov."
3. **Windows:** Click **Aplikacije** and open the details of one app. Read the line with the shield.
   You should see: "Teče znotraj Spixija. Podatke lahko pošilja drugim osebam in storitvam. Brez vaše potrditve ne more plačati."
   Then: Go to **Račun** › **Jezik** and choose **English**.

Result: Pass / Fail / N/A · note:

### LOOK-IN — The lock over the settings, read over the cable  (train 10 A-LOCK (step 9), without the voice of the phone)

You need: A52s, Windows.
- The voice of the phone stays OFF. A script reads what a screen reader could reach. It changes nothing on the phone.

1. **A52s:** Account › **Security & privacy** › App lock is **On**. Tap it to turn it **Off**. When the password screen comes, cancel the prompt of the phone and leave that screen open.
   You should see: The password screen stands there.
2. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\lock-look.ps1" -Name inplace
   ```
   You should see: One line that begins with **saved: inplace**.
   If it is different: Another line: do step 1 again and run it one more time.
3. **A52s:** Tap **Cancel**. Put App lock back to what it was.
   You should see: The settings again. The main chat reads the file and tells you the result.

Result: Pass / Fail / N/A · note:

### IDLE — Windows: under the lock that comes by itself nothing is read  (revfix6 IDLE)

You need: Windows, A52s.
**Careful:** Do step 4 also when you stop before the end: it takes the 1 minute out again.

1. **Windows:** Account › Security & privacy: App lock is **On** (turn it on if not). Close Spixi, wait 5 seconds. Run this line. It sets the idle lock to 1 minute.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step idle-1
   ```
    Run this line and unlock.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step start
   ```
   Open the chat with the A52s, leave Spixi in front. Take your hands off the mouse and the keyboard for 2 minutes.
   You should see: **idle=1**. Later the lock of Spixi comes by itself.
2. **A52s:** Send **c1** and **c2** to Windows. Wait 20 seconds.
   You should see: On the A52s **no** green ticks. On Windows a notification can come.
   If it is different: Green ticks: mark Fail.
3. **Windows:** Unlock.
   You should see: The chat with **c1** and **c2**. On the A52s both get two green ticks within 10 seconds. The chats list shows no number at this chat.
4. **Windows:** Close Spixi, wait 5 seconds. Run this line. It takes the 1 minute out again.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step idle-back
   ```
   You should see: **put back**.
   Then: App lock as it was before the card.

Result: Pass / Fail / N/A · note:

### W-IDLE — a look on Windows for the main chat (steps: private, on the page)

Result: Pass / Fail / N/A · note:

### W-WORD — a look on Windows for the main chat (steps: private, on the page)

Result: Pass / Fail / N/A · note:

### W-NEW — Create new, then Restore: the old account goes aside  (train 10 W-NEW)

You need: Windows.
- ★ These cards use the walk folders of train 8, never the folder of your test account.
- ★ The one stored password on this PC is replaced: have the password of your Windows test account ready. You do not know it: do not start.
- ★ **The last step of W-PASS (put back) brings your test account back.** Do it also when you stop after step 1 of W-NEW.
- ★ After each close wait 5 seconds.
- The accounts **RF One** and **RF Two** of the card W-ASK of train 8 are used again. The script checks that they are there.
- **The two need two DIFFERENT passwords.** With the same password Spixi opens RF One with the stored password of RF Two: then RF One opens by itself, or the lock of the app comes, and not the screen **Unlock your wallet**, and the card cannot go on. So step 2 gives RF Two a new one.

1. **Windows:** Close Spixi and wait 5 seconds. Run this line. It copies the native settings and sets the data folder of RF Two.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step go-on
   ```
    Then run this line. It starts Spixi.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step start
   ```
   Type the password of RF Two and click **Unlock**.
   You should see: The line **spixiUserFolder = SpixiWalkRF3B**. RF Two opens.
   If it is different: Red text: do what it says; **mark W-NEW and W-PASS N/A** when it says so. Your own test account opens: close Spixi, do the last step of W-PASS and tell the main chat.
2. **Windows:** Go to **Account** › **Change Spixi password** (Security). Type the password of RF Two, and a NEW one of 10 characters or more two times. It must not be the password of RF One (write it down). Click **Change password**. Close Spixi and wait 5 seconds.
   You should see: **Password changed**.
3. **Windows:** Spixi is closed. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step folder-A
   ```
    Then run this line. It starts Spixi.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step start
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3A**. Then the screen **Unlock your wallet**.
   If it is different: RF One opens by itself, or **Spixi is locked** comes: the two passwords are the same. Do the last step of W-PASS and mark both cards N/A.
4. **Windows:** Click the arrow **←**, left of the title **Unlock your wallet** (it has no word beside it). Click **Create new account**. Name **RF New**, choose ANOTHER photo, a third password (write it down). Click **Create my account**. In the question click **Create new**.
   You should see: RF New opens, with the new name and the new photo. Contacts is empty: RF Two is NOT there.
5. **Windows:** Run this line (Spixi may stay open).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step state
   ```
   You should see: **wallet=True aside=1 walletsAside=1 contactsAside=1 contactsNow=0 sidefile=False**: the old wallet file and the old contact are in the folder restore-previous.
6. **Windows:** Close Spixi. Wait 5 seconds. Then run this line. It starts Spixi.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step start
   ```
   You should see: RF New opens by itself. No question, no password.
7. **Windows:** Close Spixi and wait 5 seconds. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step folder-B
   ```
    Then run this line. It starts Spixi.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step start
   ```
   Type the NEW password of RF Two and click **Unlock**. Close Spixi again and wait 5 seconds.
   You should see: The line **spixiUserFolder = SpixiWalkRF3B**. RF Two asks for its password and opens.
8. **Windows:** Spixi is closed. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step folder-A
   ```
    Then run this line. It starts Spixi.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step start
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
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step state
   ```
   You should see: **wallet=True aside=2 walletsAside=2 contactsAside=1 contactsNow=1 sidefile=False**.

Result: Pass / Fail / N/A · note:

### W-PASS — Change the password; delete a walk account, create, back up; PUT BACK  (train 10 W-PASS)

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
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step state
   ```
   You should see: **Password changed**. The line ends with **sidefile=False**.
3. **Windows:** Close Spixi. Wait 5 seconds. Then run this line. It starts Spixi.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step start
   ```
   You should see: The account opens by itself, with its contacts. No password is asked.
4. **Windows:** Look at Account: the name must be **RF One** (or RF New). Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step which-folder
   ```
   You should see: **spixiUserFolder = SpixiWalkRF3A** and the name of a walk account.
   If it is different: Anything else: stop, do the last step.
5. **Windows:** Go to Account › **Delete data…** › **Delete account**, and confirm. Do NOT close Spixi. Click **Create new account**: name **RF Three**, a password that you write down.
   You should see: The welcome screen, then RF Three opens. No question about an old account.
6. **Windows:** Still with no restart: Account › **Backup** › **Back up now**. Save the file in Documents with the name **rf3-three**.
   You should see: The window to save the file COMES. After it the button says **Backed up**, and there is no message **Backup not made**.
7. **Windows:** Run these two lines.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step state
   ```
    The next line.
   ```
   "backup=" + [bool](Get-ChildItem "$env:USERPROFILE\Documents" -Filter "rf3-three*" -File | Where-Object { $_.Length -gt 1000 })
   ```
   You should see: **wallet=True aside=0 walletsAside=0 contactsAside=0 contactsNow=0 sidefile=False**. **backup=True**.
8. **Windows:** Close Spixi. Wait 5 seconds. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step put-back
   ```
    Then run this line. It starts Spixi.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train12.ps1" -Step start
   ```
   You should see: **put back**. Your Windows test account opens; it asks for its password once. The walk folders, the copies and the files train8-win, rf3-one and rf3-three stay in Documents until the main chat says that they may go.

Result: Pass / Fail / N/A · note:

### CALL-LOCK — A call goes on with the screen off  (train 10 CALL-LOCK)

You need: A52s, Windows.
- Windows and the A52s, each with its own test account, contacts of each other. Spixi is in English.
- Start Spixi on Windows with the line of the script, not with Visual Studio.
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

### CALL-APP — A call goes on with another app in front  (train 10 CALL-APP)

You need: A52s, Windows.
- Windows and the A52s, each with its own test account, contacts of each other. Spixi is in English.
- Start Spixi on Windows with the line of the script, not with Visual Studio.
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

### HERMES — The real agent: "Working" and Stop  (ag4 HERMES)

You need: Windows.
- Only when Hermes with the three patches of `plug1` in the plugin is at hand. Stop `ag4walk.py` first. This card sends real questions to your model.

1. **Windows:** Open the chat of the agent and ask something that needs a tool, for example: **Which files are in your folder? Count them.**
   You should see: **Working**, then **Working · terminal** or another tool, then the answer.
2. **Windows:** Ask for something long, for example: **Write 40 lines about the sea.** Press **Stop** after 3 seconds.
   You should see: **Stopping…**, then **Stopped**, usually in less than 2 seconds. No half answer.
3. **Windows:** Ask a short question.
   You should see: A normal answer.

Result: Pass / Fail / N/A · note:

## Later, on the iPhone and the Mac — not today

### I-SAVE — Mac and iPhone: Save in the photo viewer  (small2 SAVE on Apple)

You need: Mac, iPhone.

1. **Both:** Open a photo in a chat so that it is large. Tap the button with the arrow down into a bar.
   You should see: The share sheet of Apple, with "Save Image" or "Save to Files"
2. **Both:** Close the sheet without a choice.
   You should see: The photo, and no words.
   If it is different: **The photo could not be saved.** after a cancel: Fail.
3. **Mac:** Tap the button again and save the photo to a folder.
   You should see: The photo is in the folder. No words come.

Result: Pass / Fail / N/A · note:

### MAC-NOTES — The Mac takes away only the notices of the chat that you read  (revfix6 MAC-NOTES)

You need: Mac, Both.

1. **Mac:** Open Spixi, stay on the chats list, click into another app.
   **Both:** Two other test accounts, **P** and **Q**, each send one message to the Mac.
   You should see: Two notices on the Mac. They stay in its notification list (click the clock).
2. **Mac:** Click into Spixi, open the chat with **P**, wait 5 seconds, look into the notification list.
   You should see: The notice of **P** is gone, the notice of **Q** is still there, the Dock badge says 1.
   If it is different: Both are gone: mark Fail.
3. **Mac:** Open the chat with **Q**, then click into another app.
   **Both:** **P** calls the Mac, lets it ring and ends the call.
   **Mac:** Click into Spixi and stay in the chat with **Q** for 10 seconds.
   You should see: The row of the missed call stays. It goes when you open the chat with **P**.

Result: Pass / Fail / N/A · note:

## Which card of a batch is in which card here

| Before | Now |
|---|---|
| small2 LEAVE | LEAVE (steps 1, 2) |
| small2 WAKE | WAKE (steps 4, 5) |
| small2 DELETE | PROBE (steps 6, 7) |
| small2 SAVE | INFO (steps 4, 5, 8) · I-SAVE, later |
| small2 THEME | W-ACC (step 4) · A-THEME, in the spare part |
| small2 REQUEST | INFO (steps 2, 3) |
| revfix8 READ | READ: the new texts only |
| revfix8 W-GROUP | GROUP (steps 3, 4) |
| revfix8 A-ROOM, W-SL | the same cards, in the spare part |
| revfix14 MUTE | WAKE (steps 1, 2, 3) |
| revfix14 PLUS | GROUP (steps 1, 2) |
| revfix14 FILES | PROBE (steps 1 to 5, 8) |
| revfix14 HELD | LEAVE (steps 3, 4) |
| look1b M-FONT | M-FONT, with the install before it |
| ag4 AGENT, WORK, LOST | AGENT · STOP (step 5) |
| ag4 STOP | STOP |
| ag4 QUIET | QUIET |
| ag4 THREADS, OFF | THREADS |
| ag4 HERMES | HERMES, in the spare part |
| clean1 BACKUP | W-ACC (steps 1 to 3) · PROBE (step 2) |
| clean1 INFO | INFO · GROUP (step 5) |
| clean1 INVITE | INVITE, in the spare part |
| revfix6 AWAY, LOCK | SEEN |
| revfix6 START, FILE | FILE |
| revfix6 IDLE | IDLE, in the spare part, with a lock after 1 minute in place of 10 |
| revfix6 MAC-NOTES | MAC-NOTES, later |
| Not walked, and why | clean1 INFO 7, 9, 12 (members and picture of a group, a call, kick and ban: the bodies are the same, proved with old and new code) · clean1 BACKUP 5 (a cancel on the A52s: the cancel is walked on Windows) · small2 THEME 3 (a fixed theme: a pin walks it on the built page) · ag4 THREADS 5 (the same page on the phone) |

## What moved into the spare part, and why

| Card | Why the merge does not need it |
|---|---|
| INVITE | the three sets behind the card ran with old and new code on the same files: no difference; pins hold the words of the card |
| A-THEME | W-ACC walks the same theme on Windows; the restart of a page is one line that a pin and the C# tests hold |
| A-ROOM, W-SL | the same texts are in READ; the layout of each new text was measured in a browser, at 320 px, in the 14 languages |
| LOOK-IN | not of this train: owed from train 10, a script reads it |
| IDLE | SEEN walks the same rule on the phone; here only the lock that comes by itself is new |
| W-NEW, W-PASS, CALL-LOCK, CALL-APP | not of this train: owed from train 10 |
| HERMES | it needs your real agent and its model; AGENT to THREADS walk the same words with the test agent |
