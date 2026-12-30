# Walk — revfix14 (cards for the next join: a muted chat with Spixi closed and locked, a group name with a plus sign, the files of a deleted account, a sent text with the network off)

★ **NOT YET, and no page of its own:** these cards go into the walk of the next join, in the form of "Spixi walk · train 10". The build steps (Windows, Spixi Dev and the second copy SpixiProbe) are the ones of the join. The lines name the steps `kill`, `probe-install`, `probe-open` of `train10.ps1` on the PC; the join puts its own script there.

4 cards, about 20 minutes, Windows and the A52s. Not proved before this walk: that the C# compiles, and `account-files.ps1` (it was not run where it was made).

- Only TEST accounts, never your own account.
- **Never Delete account on a test account:** only in the second copy **SpixiProbe**, never `adb uninstall`, never `pm clear`, never "Force stop".
- No card sends IXI.
- Spixi is set to **English** on both devices.

### MUTE — A muted chat stays silent when Spixi is closed and locked  (item 1 · switch: none) — about 6 minutes

You need: Windows, A52s (on the USB cable). The two test accounts have a chat with each other.

1. **A52s:** In Spixi Dev: Account › **Security & privacy** › **App lock** is **On** (turn it on if not). Open the chat with your Windows account, tap its name, tap **Mute**. Go to the Home screen (do not swipe Spixi away). Wait one minute.
   **Windows:** Run this line. It ends Spixi on the phone as Android does it.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step kill
   ```
   You should see: **killed**.
   If it is different: **still there**: wait one minute on the Home screen and run it again.
2. **Windows:** Send **m1** to the A52s. Wait two minutes. Do not open Spixi on the A52s.
   You should see: No sound and no notification on the A52s.
   If it is different: A notification: Fail, write its words.
3. **A52s:** Open Spixi and unlock it. Open the chat: **m1** is there. Tap its name, tap **Unmute**. Go to the Home screen, wait one minute.
   **Windows:** Run the line of step 1 again. Send **m2**.
   You should see: **killed**, then ONE notification of Spixi within two minutes.
   If it is different: No notification after three minutes: Fail.
4. **A52s:** If App lock was off before step 1, turn it off again.
   You should see: It is as it was before the card.

Result: Pass / Fail / N/A · note:

### PLUS — A group keeps the name that you typed  (item 4 · switch: none) — about 3 minutes

You need: Windows, A52s. The Windows account has two contacts that are test accounts; one is the A52s.

1. **Windows:** In Chats click the plus button › **Create group**. Choose the two test accounts, go on, type the name **Mum+Dad** and click **Create group**.
   You should see: The new group opens. Its name is **Mum+Dad**, with the plus sign.
   If it is different: **Mum Dad** with a space: Fail.
2. **A52s:** Open Spixi and look at the chats.
   You should see: The group is there with the name **Mum+Dad**.
   Then: Leave the group on both devices, if you do not want to keep it.

Result: Pass / Fail / N/A · note:

### FILES — Delete account leaves no file of the account  (item 2 · switch: none) — about 7 minutes

You need: Windows, A52s (on the USB cable).
- ★ ★ Only in the second copy. In Settings › Apps its name is **SpixiProbe**. The two icons look the same: never open the second copy by its icon, only with the line of the step.
- If the walk has the card P-NEW, do this card directly after it and begin with step 2.

1. **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step probe-install
   ```
   You should see: **Success**.
   If it is different: Red text: mark this card N/A, "needs a spare phone".
2. **Windows:** Run this line. It opens the second copy.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train10.ps1" -Step probe-open
   ```
   **A52s:** If it shows the welcome screen: **Create new account**, name **Old One**, a password that you write down for this card. Then Account › **Backup** › **Back up now**, and save the file in Downloads.
   You should see: The backup is saved.
   If it is different: Your test account is there: STOP, you are in the wrong app.
3. **Windows:** Run this line. It says which kinds of files are there, no name.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\account-files.ps1"
   ```
   You should see: **wallet=1 walletCopies=1** and **backup=1** in the line.
   If it is different: **NOT read**, or red text: write it in the note, go on without the lines of the script.
4. **A52s:** ★ Look at the name in Account: it must be **Old One**. Account › **Delete data…** › **Delete account**, and confirm. Stay on the welcome screen.
   **Windows:** Run the line of step 3 again.
   You should see: The welcome screen, and **wallet=0 walletCopies=0 sideFiles=0 backup=0 accountFile=0 picture=0 putAside=0**.
   If it is different: Another name than **Old One**: STOP, do not delete. A number that is not 0: Fail, copy the line into the note.
5. **A52s:** **Create new account**, name **New Two**.
   **Windows:** Run the line of step 3 again.
   You should see: The list of chats with no old chat, and **wallet=1 walletCopies=1 sideFiles=0 backup=0** in the line.
   If it is different: **walletCopies=2**: Fail.
6. **A52s:** Open Settings › Apps › **SpixiProbe**. ★ Read the name at the top. It must be **SpixiProbe**. Tap **Uninstall**. (Another card of this walk needs the second copy: leave this step for its end.) Delete the backup file in Downloads.
   You should see: Settings › Apps shows no SpixiProbe. Spixi Dev is there, with your account.
   If it is different: The page shows another name: STOP, go back.

Result: Pass / Fail / N/A · note:

### HELD — A sent text is no draft, and it is there one time  (item 3 · switch: none) — about 3 minutes

A look that nothing broke: the app answers so fast that an older build can pass too. The rule itself is held by the tests of the built pages (`pins-revfix14/b-held`), the one about threads too.

You need: A52s. The chat with your Windows account.

1. **A52s:** Turn on flight mode. Open Spixi Dev and the chat. Type **sent without a line** and tap Send. Go back to the chats at once.
   You should see: The row of the chat shows **sent without a line** as its last message, not as **Draft**.
   If it is different: **Draft** stands there for more than two seconds: Fail.
2. **A52s:** Open the chat again. Type **sent and closed**, tap Send, and at once swipe Spixi away. Open Spixi and the chat again.
   You should see: **sent and closed** stands in the chat one time and the message field is empty; or it does not stand in the chat, and then it is in the message field. Never both.
   If it is different: It stands in the chat AND in the field, or in neither: Fail.
   Then: Turn flight mode off.

Result: Pass / Fail / N/A · note:
