# Walk — clean8 (the C# of Settings and Backup reads cleaner; the app must do what it did)

There is no page for this walk: this file is the sheet. It joins the walk of train 13. Copy the three "Result" lines with your notes into the main chat.

★ **NOT YET: this needs a build that holds `work/clean8`** (the train that it is joined into). The main chat tells you when the compile is green.

3 cards for Windows and the A52s, about 15 minutes in all (an estimate).

- Only TEST accounts: never your own account. Card PASS changes the password of the test account: write the new password down.
- **No card has Delete account.** Never `adb uninstall`, never `pm clear`, never "Force stop".
- **No card sends IXI.** Never press **Confirm & send**.
- The batch changed no page: only C#. Windows = Visual Studio and **Ctrl+F5**, never `dotnet build` for Windows. The A52s: a plain build and Run.
- After a close, wait 5 seconds before the next start.
- Spixi is set to **English** on both devices.
- **App lock** is OFF in both test accounts. If it is on, the lock screen of Spixi comes first at each start, and on the phone it can come when you come back to Spixi: that is right, unlock and go on.
- Windows and the A52s each have their own test account, and they are contacts of each other.
- In this batch nothing is new on the screen. Each card asks: is it as it was?

## Part 1 · Windows and the A52s — about 15 minutes

### PASS — Change the password, then start again with the new one  (clean8 · switch: none)

You need: Windows, A52s.

1. **Windows:** Go to **Account** › **Change Spixi password**. In the first field type a password that is NOT the current one. Type a new password of 10 signs or more in the two other fields. Send the form.
   You should see: The screen says that the current password is not right. No system message comes. The form is still there.
2. **Windows:** Type the right current password and the same new password two times. Send the form.
   You should see: The button says **Password changed** for a moment. No system message comes.
   If it is different: The screen says that the password cannot be used, or nothing comes: mark Fail and write the words.
3. **Windows:** Close Spixi. Wait 5 seconds. Start it with Ctrl+F5.
   You should see: Spixi opens the test account. It does not ask for a password, and it does not show a screen to try again.
4. **Windows:** Go to **Account** › **Backup**. Press **Back up now**. Save the file in Documents with the name **clean8-one**.
   You should see: The button says **Backed up** for a moment. The line above it has the date of now. There is no message **Backup not made**.
   (The backup is locked with the stored password. So this step shows that the stored password is the new one.)
5. **A52s:** Do steps 1 to 3 with the test account of the phone (start Spixi from its icon).
   You should see: The same three results.

Result: Pass / Fail / N/A · note:

### ROWS — The rows of Account whose work has a new place in the code  (clean8 · switch: none)

You need: Windows, A52s. You need two files that the other device sent, on each device. If there are none: send two small files from each device to the other one first, and save them.

1. **A52s:** Go to **Account**. In the bar at the bottom tap **Wallet**.
   You should see: The Wallet. Not the list of chats, and not Account.
   Then: Tap **Account** again.
2. **A52s:** Go to **Account** › **About** › **Rate Spixi**.
   You should see: The page of Spixi in the Play Store.
   Then: Go back to Spixi. (Windows has no row **Rate Spixi**: that is right.)
3. **Windows:** Go to **Account** › **About**. Under **Links** click **Website**.
   You should see: The browser of Windows opens the site of Spixi.
   Then: Close the browser.
4. **A52s:** In **Account** find the switch **Confirm payments**. If it is off, switch it on first. Then switch it OFF.
   You should see: A window of the phone can ask for your fingerprint or your pattern first: close it, do NOT use it. Then a message **Authentication Failed** can come: that is right, tap **OK**. Then the lock screen of Spixi asks for the password, with a button **Cancel**.
   Then: Tap **Cancel**. The switch **Confirm payments** is ON again.
   (Windows has no switch **Confirm payments**: that is right.)
5. **Windows:** Go to **Account** › **Downloads**. Click one of the two files that the A52s sent.
   You should see: Windows opens the file.
   Then: Close it. Click the same file with the RIGHT mouse button: the file is marked, and a bar comes with **Show in chat** and **Delete**. Press **Show in chat**.
   You should see: The chat with the A52s, at the message of that file.
6. **Windows:** Go to **Account** › **Downloads** again. Click the OTHER file that the A52s sent with the right mouse button and press **Delete** in the bar. In the question **Delete this file?** press **Delete**.
   You should see: That file leaves the list. The other files stay.
   Then: Open the chat with the A52s. The message of the deleted file no longer shows the file as saved on this PC.
   If it is different: Another file left the list, or the list is empty: mark Fail and write what you see.
7. **A52s:** Do steps 5 and 6 on the phone, with the two files that Windows sent: a tap opens a file; hold your finger on a file to mark it and to get the bar.
   You should see: The same results.
8. **Only if the row Developer is in Account:** click **Developer**.
   You should see: The Developer page.
   Then: Go back.

Result: Pass / Fail / N/A · note:

### BACKUP — A backup that is made, one that is cancelled; the refused one  (clean8 · switch: none)

You need: Windows, A52s.

1. **A52s:** Go to **Account** › **Backup** › **Back up now** › **Save File**. In the window of the phone: open the menu, choose **Downloads**, then **Save**.
   You should see: The Backup screen comes back. There is NO question **Did you save the backup?**. The line says **Backed up** with the date of today. There is no message **Backup not made**.
2. **A52s:** Tap **Back up now** › **Save File** again. Do NOT save: go back until you see Spixi again.
   You should see: The Backup screen with the button **Back up now**. No question and no message. The line did not change.
   Then: On the phone, **My Files** › Download: delete the backup file of step 1.
3. **Windows:** Go to **Account** › **Backup**. Press **Back up now**. In the window for the place press **Cancel**.
   You should see: The button still says **Back up now**. The date above it is the date of card PASS, step 4. No message comes.
4. **A backup that is refused:** no tap can make one. Spixi refuses a backup only when it cannot read the stored password, and no screen takes that password away. A run of the code holds this case (50 rows, before and now equal). So this step is only a look: in steps 1 to 3, and in card PASS, did the message **Backup not made** come?
   You should see: It did not come.
   If it is different: It came: mark Fail, and write its second line word for word.

Result: Pass / Fail / N/A · note:
