# Walk — scanfix (the shown name of a contact, three small points)

**NOT YET: this needs a build that has `work/scanfix`.** The main chat tells you when it is there and gives you the lines for the build. These cards have no page of their own: the walk of the next join takes them.

- Only TEST accounts: never your own account. Never Delete account, never `adb uninstall`, never `pm clear`.
- **No card sends IXI.** Never press **Confirm & send**.
- Windows and the A52s are contacts of each other. Spixi is set to **English** on both.
- 3 cards, about 9 minutes.

### NAME — A name that looks like an address  (scanfix NAME · about 4 minutes)

You need: Windows, A52s.

1. **Windows:** Open the chat with the A52s and click its name at the top. Under the name stands its short address: write down the first 6 and the last 6 characters. Go back. Copy this made-up text (it is no account), paste it as a message and send it.
   ```
   4rNvvJTfDNhx8pDJfTZFjSVLnwFsWtWCH4bDZLRoMFtxSJRfnKZqfg5Q8V5YqWzLm
   ```
   **A52s:** Copy the text of this message. Go to **Account** and tap the pencil beside your name. Write down the name that is there. Put the copied text in its place and press Enter.
   You should see: A52s: the new text is the name.
2. **Windows:** Wait until the name in the chat with the A52s changes (2 minutes at most). Look at **Chats**, at the top of the chat, and at **Account** › **Contacts**.
   You should see: In all three places the short form of the address that you wrote down. The made-up text is nowhere a name. (Your own message still has it: it stands in the chat, and in Chats in the second line of the row as `4rNvvJ…YqWzLm`.)
   If it is different: The old name stays: you gave the A52s a nickname of your own on Windows. Take it away in its contact page and look again.
3. **Windows:** Go to **Wallet** › **Send**. Click the row of the A52s, type 1 and click **Review**. Read the window **Review payment**. Then click **Cancel** and leave Send.
   You should see: The row and the line **To** have the short address of the A52s. In the review the word **Address** stands in the place of the name, and under it the whole address: it begins and ends as you wrote it down.
   If it is different: **Review** stays grey: this wallet has no IXI. Look at the row and at **To**, and write "no review" in the note.
4. **A52s:** In the chat with Windows tap the telephone at the top.
   **Windows:** Look at the card of the call. Click **Decline**.
   You should see: The card shows the short address of the A52s.
5. **A52s:** Go to **Account**, tap the pencil and put the old name back.
   You should see: Windows shows the old name in 2 minutes at most, in Chats and at the top of the chat.

Result: Pass / Fail / N/A · note:

### SMALL — The largest text, the number on Unread  (scanfix SMALL · about 3 minutes)

You need: Windows, A52s.

1. **A52s:** Go to **Account** › **Chat appearance**. Write in the note the number beside the slider **Message text size**. Pull the slider to its right end.
   You should see: The number is **24**. The two messages of the picture above it are whole, one does not cover the other.
2. **A52s:** Open a chat. Put two fingers on the messages and move them apart. Then move them together until the text is small.
   You should see: Moved apart, the text gets no larger. Moved together, it gets small.
3. **A52s:** In the chat move two fingers apart as far as you can. Go to **Account** › **Chat appearance**.
   You should see: The number is **24** again. Pull the slider back to the number of your note.
4. **Windows:** Go to **Chats**. Right-click the chat with the A52s and click **Mute**. Open another chat, or none. Write down the number on **Unread** (no number is 0).
   **A52s:** Send one message to Windows.
   You should see: Windows: the number on **Unread** is one higher. Click **Unread**: the list has as many chats as the number says, and the chat with the A52s is one of them. The number on **Chats** in the bar of the app does not count this message.
5. **Windows:** Click **All**. Open the chat with the A52s. Right-click it in the list and click **Unmute**.
   You should see: The number on **Unread** is as in step 4 before the message.

Result: Pass / Fail / N/A · note:

### RESTORE — A backup file comes back whole  (scanfix RESTORE · about 2 minutes)

You need: Windows.
- ★ The next script must have, as `train13.ps1` had: `walk-start` (keeps the native settings and points Spixi at a new, empty data folder of its own, named for this walk), `start`, and `put-back`. The card uses these three names; the join writes the whole lines. It can stand behind the cards of another account in the same folder.
- ★ The one stored password on this PC is replaced. Have the password of your Windows test account ready. You do not know it: mark this card N/A.
- ★ After each close wait 5 seconds. **The last step (put back) brings your test account back.** Do it also when you stop early.
- ★ From step 1 to step 3 send nothing to this account: a message that comes then lands in the walk folder.

1. **Windows:** In your test account go to **Account** › **Backup** › **Back up now** and save the file in Documents with the name scanfix-one. Close Spixi. Run the line `walk-start`, then the line `start`.
   You should see: The button says **Backed up**. After the start the welcome screen of Spixi.
   If it is different: Your test account opens: close Spixi, run the line `put-back` and tell the main chat.
2. **Windows:** Click **Restore existing account**. Take the file scanfix-one, type the password of the test account, click **Restore account**.
   You should see: The name of the file stands in the page. Then the account opens with its contacts and its chats.
3. **Windows:** Close Spixi and wait 5 seconds. Run the line `put-back`.
   You should see: `put back`. Your Windows test account opens; it can ask for its password one time.

Result: Pass / Fail / N/A · note:

On Windows a file is always given whole, so this card shows only that a restore still works. The read of a file that comes in parts, or with no length, is proved by a test.
