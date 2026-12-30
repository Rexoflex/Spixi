# Walk — revfix6 (read when you can look at it, the edited file, the start on Windows, the notices of the Mac)

★ **NOT YET: this needs a build with `work/revfix6`** (the next join). It has no page of its own and no build card: the join takes these cards into its page and gives the build. The first step of a card shows that the build is new.

5 cards, about 24 minutes (an estimate; 10 of them are a wait in card IDLE). One card for the Mac is for later.

- Only TEST accounts: one on Windows, one on the A52s, contacts of each other, **Read receipts** on (Account › **Security & privacy**). Never Delete account, never `adb uninstall`, never `pm clear`. No card sends IXI.
- **Two green ticks** under a message = the other side read it. Two grey ticks = it only arrived. Give a tick 10 seconds.
- Spixi is set to English on both.

### START — Windows: the time of the page files at the start  (`revfix6` item 4 · switch: none) — 4 minutes

You need: Windows.

1. **Windows:** Close Spixi. Wait 5 seconds. Start it as the join says, unlock, wait 10 seconds. Close it again. Do this **three times**.
   You should see: Spixi starts each time with your chats, the icons and the texts as always.
   If it is different: A page without colours or without text: mark Fail.
2. **Windows:** Run this line.
   ```
   Select-String -Path "$env:USERPROFILE\Documents\Spixi\ixian*.log" -Pattern "\[START\] page files|copyResources:" | Sort-Object { (Get-Item $_.Path).LastWriteTime }, LineNumber | Select-Object -Last 6 | ForEach-Object { $_.Line }
   ```
   You should see: Two lines for each start: **copyResources: 0 copied, … unchanged** (the first start after a build can copy some) and **[START] page files: all=… ms, of it reading=… ms**.
   If it is different: No line with **[START]**: the old build ran, mark N/A. "0 unchanged" at the third start: mark Fail.
3. Write the last three pairs of numbers in the note. **all** is the start now; **all minus reading** is about the start before this change. Pass when **reading** is under **150 ms** in the last two starts. More: mark Fail; the main chat decides.

Result: Pass / Fail / N/A · note:

### FILE — Windows: a received file that you changed still opens  (`revfix6` item 3 · switch: none) — 3 minutes

You need: Windows, A52s.

1. **A52s:** In the chat with Windows send a small text file (**+** › **File**; any `.txt` from the phone). **Windows:** Load it, then tap it in the chat.
   You should see: The file opens in the editor.
2. **Windows:** Write one more line into it. Save. Close the editor. Tap the file in the chat again.
   You should see: The file opens **with your new line**.
   If it is different: The chat says that the file is gone, or offers the download again: mark Fail.
3. **Windows:** Close Spixi, start it, open the chat, tap the file.
   You should see: The file with your new line.

Result: Pass / Fail / N/A · note:

### AWAY — A message that comes while Spixi is away becomes read when you are back  (`revfix6` item 1 · `flagSeenNow`) — 3 minutes

You need: Windows, A52s. Both have the chat with each other open.

1. **A52s:** Account › **Developer**: the last row of the switches is **Chats: a message counts as read when the chat is really on the screen**. Then open the chat with Windows and look at it.
   You should see: The row is there and ON.
   If it is different: No such row: the old build runs, mark N/A.
2. **A52s:** Go to the Home screen (do not swipe Spixi away). **Windows:** Send **a1** and **a2**. Wait 15 seconds.
   You should see: A notification on the A52s. On Windows **no** green ticks.
3. **A52s:** Open Spixi again from its icon. Touch nothing else.
   You should see: The same chat with **a1** and **a2**. On Windows both get two green ticks within 10 seconds. The notification is gone.
4. **Windows:** Keep the chat with the A52s open. Click into another window, so that Spixi is not in front. **A52s:** Send **a3**. Wait 15 seconds, then click into Spixi.
   You should see: On the A52s **a3** has no green ticks before the click, and two within 10 seconds after it.

Result: Pass / Fail / N/A · note:

### LOCK — A52s: under the app lock nothing is read  (`revfix6` item 2 · `flagSeenNow`) — 4 minutes

You need: A52s, Windows. ★ Do step 5 also when you stop before the end.

1. **A52s:** Account › **Security & privacy** › **App lock**: On. (Was it on already? Write that in the note.) Close the settings. Open the chat with Windows and look at it.
   You should see: App lock is **On**, the chat is open.
2. **A52s:** Go to the Home screen. Wait **two minutes**. Open Spixi from its icon. **Do not unlock** (close the window of the fingerprint if it comes).
   You should see: Only the lock of Spixi.
3. **Windows:** Send **b1** and **b2**. Wait 20 seconds.
   You should see: On Windows **no** green ticks.
   If it is different: Green ticks: mark Fail.
4. **A52s:** Unlock.
   You should see: The chat with **b1** and **b2**. On Windows both get two green ticks within 10 seconds. The chats list shows no number at this chat.
5. **A52s:** Put App lock back as it was in step 1.
   You should see: The same state as in the note.

Result: Pass / Fail / N/A · note:

### IDLE — Windows: the lock that comes by itself  (`revfix6` item 2 · `flagSeenNow`) — 10 minutes, almost all of it a wait

You need: Windows, A52s. ★ Do step 4 also when you stop before the end.

1. **Windows:** Account › **Security & privacy** › **App lock**: On. (Was it on already? Write that in the note.) Open the chat with the A52s and leave Spixi in front. **Do not touch the mouse or the keyboard for 11 minutes.** Do not let the computer sleep or lock itself.
   You should see: After about ten minutes the lock of Spixi.
2. **A52s:** Send **c1** and **c2**. Wait 20 seconds.
   You should see: On the A52s **no** green ticks. On Windows a notification can come.
   If it is different: Green ticks: mark Fail.
3. **Windows:** Unlock.
   You should see: The chat with **c1** and **c2**. On the A52s both get two green ticks within 10 seconds. The chats list shows no number at this chat.
4. **Windows:** Put App lock back as it was in step 1.
   You should see: The same state as in the note.

Result: Pass / Fail / N/A · note:

## Later — with the next Mac build

### MAC-NOTES — The Mac takes away only the notices of the chat that you read  (`revfix6` item 5 · switch: none) — 4 minutes

You need: the Mac, two other test accounts (**P** and **Q**) that are its contacts.

1. **Mac:** Open Spixi, stay on the chats list, click into another app. **P** and **Q:** each sends one message.
   You should see: Two notices on the Mac. They stay in the notification list of the Mac (click the clock).
2. **Mac:** Click into Spixi, open the chat with **P**, wait 5 seconds, look into the notification list.
   You should see: The notice of **P** is gone, the notice of **Q** is still there, the Dock badge says 1.
   If it is different: Both are gone: mark Fail.
3. **Mac:** Open the chat with **Q**, then click into another app. **P:** Call the Mac, let it ring, end the call. **Mac:** Click into Spixi and stay in the chat with **Q** for 10 seconds.
   You should see: The row of the missed call stays. It goes when you open the chat with **P**.

Result: Pass / Fail / N/A · note:
