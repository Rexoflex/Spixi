# Walk — revfix15 (cards for the next join: the keys under the lock, the idle lock, Delete account on the phone and on Windows, the notices of the iPhone)

★ **NOT YET, and no page of its own:** these cards go into the walk of the next join, in the form of "Spixi walk · train 13". The build steps (Windows, Spixi Dev, the second copy SpixiProbe) are the ones of the join. The lines name `train14.ps1`, the script of the next join: `idle-1`, `idle-back`, `probe-install`, `probe-open` and `files` are the steps of `train12.ps1`; `start`, `walk-start`, `which-folder` and `put-back` are the ones of `train13.ps1`, with two new walk folders.

5 cards, about 31 minutes. Four on Windows and the A52s, one for the Apple day.

- Only TEST accounts, never your own account. No card sends IXI.
- **Never Delete account on a test account:** only in the second copy **SpixiProbe** (card DEL-A52S) and in the walk folder of the card DEL-WIN. Never `adb uninstall`, never `pm clear`, never "Force stop".
- After a close wait 5 seconds before the next start. Spixi is set to **English** on every device.
- The voice for blind people on the phone (TalkBack, VoiceOver) stays OFF: no card needs it.

### KEYS-LOCK — Windows: the lock takes the keys with no click  (item 1 · switch: none) — about 9 minutes

You need: Windows.
- ★ In the steps 2 to 4 do NOT click into the lock. Look at the screen while you type.
- Do the last step of the card IDLE also when you stop before the end: it takes the 1 minute out again.

1. **Windows:** Go to **Account** › **Security & privacy**: **App lock** is **On** (turn it on if not). Close Spixi, wait 5 seconds. Run this line. It sets the idle lock to 1 minute.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step idle-1
   ```
   Run this line and unlock.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step start
   ```
   You should see: **idle=1**. Then your test account.
2. **Windows:** Go to **Apps**, click an app and click **Open**. Click one time into the app. Take your hands off the mouse and the keyboard for 2 minutes. The lock comes by itself. With no click, type your password and press the Enter key.
   You should see: The dots of the password stand in the field **Wallet password** from the first key on. Enter opens the app again, and nothing was typed in the app.
   If it is different: No dots: mark Fail, then click into the field and go on. No app is installed: skip this step and write it in the note.
3. **Windows:** Close the app. Go to **Chats** and open the chat with the A52s. Click into the message field and type **abc**. Do not send it. Take your hands off for 2 minutes. The lock comes. With no click, type your password and press the Enter key.
   You should see: The dots stand in the field of the lock. After the unlock the message field holds **abc** and nothing more. Type **d** with no click: it says **abcd**.
   If it is different: A letter of the password stands in the message field: mark Fail and delete it, do not send it.
4. **Windows:** Click into another window, for example the Explorer, so that Spixi is behind it but still in sight. Wait 2 minutes: the lock comes. Now click on the bar at the top of the Spixi window, on an empty place, NOT into the lock. Type your password and press the Enter key.
   You should see: The dots stand in the field of the lock. After the unlock type **e** with no click: the message field says **abcde**.
   If it is different: Write which of the two did not work.
5. **Windows:** Delete the text in the message field. Click another chat, click into its message field, type **x**, wait some seconds.
   You should see: The caret stays where you clicked. **x** stands there. Delete it.

Result: Pass / Fail / N/A · note:

### IDLE — Windows: under the lock that comes by itself nothing is read  (revfix6 IDLE, walked again · switch: none) — about 4 minutes

You need: Windows, A52s. The card KEYS-LOCK comes first: the idle lock is at 1 minute.

1. **Windows:** Go to **Account** › **Security & privacy** › **Privacy**: **Read receipts** is **On**, on the A52s too. Open the chat with the A52s and leave Spixi in front. Take your hands off for 2 minutes.
   You should see: The lock comes by itself.
2. **A52s:** Send **c1** and **c2** to Windows. Wait 20 seconds.
   You should see: On the A52s **no** green ticks. On Windows a notification can come.
   If it is different: Green ticks: mark Fail.
3. **Windows:** Unlock.
   You should see: The chat with **c1** and **c2**. On the A52s both get two green ticks within 10 seconds.
4. **Windows:** Close Spixi, wait 5 seconds. Run this line. It takes the 1 minute out again.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step idle-back
   ```
   You should see: **put back**.
   Then: App lock as it was before the card KEYS-LOCK.

Result: Pass / Fail / N/A · note:

### DEL-A52S — Delete account leaves no chat and no recording  (item 2 · switch: none) — about 8 minutes

You need: Windows, A52s (on the USB cable).
- ★ ★ **Delete account is walked ONLY in the second copy.** In Settings › Apps its name is **SpixiProbe**. The two icons look the same: never open the second copy by its icon, only with the line of the step.

1. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step probe-install
   ```
   Run this line. It opens the second copy.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step probe-open
   ```
   **A52s:** On the welcome screen tap **Create new account**, name **Old One**, a password that you write down for this card.
   You should see: **Success**. Then an empty account.
   If it is different: Red text: mark this card N/A, "needs a spare phone". Your test account is there: STOP, you are in the wrong app.
2. **Windows:** Go to **Account** › **My address**: the QR code shows.
   **A52s:** In SpixiProbe: **Contacts** › **Add contact** › **Scan QR code**, scan the code, tap **Send request**.
   **Windows:** Accept the request of **Old One**.
   **A52s:** Open the chat with Windows and send **old 1**.
   **Windows:** In **Chats** click the button **New chat** (a speech bubble with a plus, at the top right of the chats list) › **Create group**. Choose **Old One** and the test account of the A52s, click **Next**, type the name **Voice 15** and click **Create group**.
   **A52s:** In SpixiProbe open the group **Voice 15**. Tap the microphone. A sheet **Send voice messages** can come: tap **Continue**, and allow the microphone in the window of Android, then tap the microphone again if nothing records. Say some words for 5 seconds and tap the send button (the same round button, now an arrow).
   You should see: **old 1** stands in the chat, and the voice message stands in the group.
   If it is different: The group does not come to SpixiProbe: skip the voice message; **voice=0** is right in step 3 then.
3. **Windows:** Run this line. It says which kinds of files are there, no name.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step files
   ```
   You should see: In the line **wallet=1**, **chats=** with a number that is not 0, and **voice=1**.
   If it is different: **voice=0** although the voice message was sent: write it in the note and go on. **NOT read** or **NOT-read**: write it in the note.
4. **A52s:** ★ Look at the name in **Account**: it must be **Old One**. Go to **Account** › **Delete data…** › **Delete account**, and confirm. Stay on the welcome screen.
   **Windows:** Run the line of step 3 again.
   You should see: The welcome screen, and **wallet=0** … **chats=0 voice=0 miniAppData=0**.
   If it is different: Another name than **Old One**: STOP, do not delete. A number that is not 0: mark Fail and copy the line into the note.
5. **A52s:** Tap **Create new account**, name **New Two**.
   You should see: No chat and no contact.
6. **A52s:** Open Settings › Apps › **SpixiProbe**. ★ Read the name at the top. It must be **SpixiProbe**. Tap **Uninstall**. (Another card of this walk needs the second copy: leave this step for its end.)
   You should see: Settings › Apps shows no SpixiProbe. Spixi Dev is there, with your account. On Windows the group **Voice 15** can go (**Leave group**) and the contact **Old One** too (**Remove contact**).
   If it is different: The page shows another name: STOP, go back.

Result: Pass / Fail / N/A · note:

### DEL-WIN — Windows: after Delete account Spixi ends when you close it  (switch: none) — about 6 minutes

You need: Windows.
- ★ This card uses a new data folder of its own, never the folder of your test account.
- ★ The one stored password on this PC is replaced. Have the password of your Windows test account ready. You do not know it: mark this card N/A.
- ★ **Step 5 (put back) brings your test account back.** Do it also when you stop after step 1.

1. **Windows:** Close Spixi, wait 5 seconds. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step walk-start
   ```
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step start
   ```
   Click **Create new account**: name **Walk Del**, a password of 10 characters or more that you write down. Click **Create my account**. Wait one minute.
   You should see: The line `spixiUserFolder =` with the name of a walk folder. Then the welcome screen, then Walk Del opens.
   If it is different: Your test account opens: close Spixi, do step 5 and tell the main chat.
2. **Windows:** ★ Look at **Account**: the name must be **Walk Del**. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step which-folder
   ```
   ★ Only when both are right: go to **Account** › **Delete data…** › **Delete account**, and confirm. Do NOT close Spixi. Click **Create new account**: name **Walk Two**, a new password. Click **Create my account**. Wait one minute.
   You should see: The walk folder and the name **Walk Del**. The welcome screen, then **Walk Two** opens with no chat and no contact.
   If it is different: Another name, or "your own data folder: STOP": do not delete. Do step 5.
3. **Windows:** Close the window with the X. Wait 10 seconds. Run this line.
   ```
   if (Get-Process -Name Spixi -ErrorAction SilentlyContinue) { 'still there' } else { 'gone' }
   ```
   You should see: **gone**.
   If it is different: **still there**: wait 10 seconds and run it again. Still there: mark Fail, then end Spixi in the Task Manager.
4. **Windows:** Run this line. Look, then close Spixi and wait 5 seconds.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step start
   ```
   You should see: Spixi starts again and **Walk Two** opens.
5. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step put-back
   ```
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train14.ps1" -Step start
   ```
   You should see: **put back**. Your Windows test account opens; it can ask for its password one time.

Result: Pass / Fail / N/A · note:

### I-NOTICE — iPhone: a notification goes when its own chat is read  (item 3 · switch: none · for the Apple day) — about 4 minutes

You need: iPhone, A52s, Windows. All three test accounts are contacts of each other. The notifications are allowed on the iPhone, and no Focus of the phone is on.

1. **iPhone:** Open Spixi, then go to the Home screen (do not swipe Spixi away). Wait one minute.
   **A52s:** Send **n1** to the iPhone.
   **Windows:** Send **w1** to the iPhone.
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

## For the join
- The name `train14.ps1` is a guess: put the script of the join there. `walk-start` stops when its two folders are there from an earlier walk, so the script needs new folder names.
- The step `files` runs `scripts/device/account-files.ps1`, which counts three kinds more now: `chats`, `voice`, `miniAppData`.
- `miniAppData` is 0 before the delete too, unless an app that stores something was used in the second copy.
- Each button and row of a card was looked for in the pages of this branch, on the screen and platform of its step.
