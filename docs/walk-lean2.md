# Walk — lean2 (double blocks of the chat page became one)

**NOT YET: this needs a build that has `work/lean2`.** The main chat tells you when it is there and gives you the lines for the build. These cards have no page of their own: the walk of the next join takes them.

- Only TEST accounts: never your own account. Never Delete account, never `adb uninstall`, never `pm clear`.
- **No card sends IXI.** Never press **Pay** and never press **Confirm & send**.
- Windows and the A52s are contacts of each other. Spixi is set to **English** on both.
- The app must do the same as before. A send that fails in the middle cannot be made by hand: a test run holds it.
- 2 cards, about 8 minutes.

### PAYREQ — Decline one payment request  (lean2 PAYREQ · about 3 minutes)

You need: Windows, A52s. Nothing is paid.

1. **Windows:** Open the chat with the A52s. Click the plus sign › **Request**, type **0.01** and click **Request 0.01 IXI**.
   You should see: On the A52s: a card with **Decline** and **Pay 0.01 IXI**. On Windows: **You requested** and **Cancel request**.
2. **A52s:** Tap **Decline**. Spixi does not ask.
   You should see: On the A52s: **You declined**, the amount is struck through, and no buttons. On Windows: **Request declined**.
   If it is different: The buttons stay on the A52s after 10 seconds: mark Fail.
3. **A52s:** Tap the card that you declined. Then go back to **Chats** and open the chat again.
   You should see: The card still says **You declined** and has no buttons. Spixi does not close.

Result: Pass / Fail / N/A · note:

### CHAT — Take a file back, a voice message, delete a message  (lean2 CHAT · about 5 minutes)

You need: Windows, A52s. Take a small text or PDF file that may go away.

1. **A52s:** In the chat with Windows tap the plus sign › **Send file** and pick the small file. On Windows do NOT click the file.
   You should see: On the A52s: the file with **Waiting · keep Spixi open** and a round button with a cross.
2. **A52s:** Tap the round button with the cross.
   You should see: The file goes from the chat on the A52s at once. On Windows it goes too, or it cannot be loaded any more.
   If it is different: On Windows the file loads after the A52s took it back: mark Fail.
3. **Windows:** Do the same the other way: the plus sign › **Send file**, pick the file, do not tap it on the A52s, click the round button with the cross.
   You should see: The file goes from the chat on Windows.
4. **A52s:** Tap the microphone, speak for 5 seconds and tap the round send button.
   **Windows:** Press play on it.
   You should see: While you speak the time runs. On both the voice message has its small waves and its length. Windows plays your words.
5. **Windows:** Click the microphone, speak for 5 seconds and click the round send button.
   **A52s:** Play it.
   You should see: The same as in step 4.
6. **A52s:** Tap the microphone, speak for 3 seconds and tap the bin at the left.
   You should see: The message field is back. Nothing is sent.
7. **A52s:** Hold your voice message of step 4 and tap **Delete**. **Windows:** Move the mouse on your voice message of step 5, press the three dots and click **Delete**.
   You should see: Both messages go, on both devices. The other messages stay.
8. **A52s:** Send one photo to Windows (plus sign › **Photos**).
   **Windows:** If the photo is not there yet, click it to load it, and wait until the picture is there. If it opens in full screen, close it.
   **A52s:** Tap the photo in the chat.
   You should see: The photo in full screen. Go back with the back button of the phone.
9. **Windows:** Make the window wide, so that the list and the chat stand side by side. Click **Account** at the left. Then click **Chats**.
   **A52s:** Go back to the list of chats. Tap **Account**, then **Chats**.
   You should see: On Windows the bar at the left stays while Account is open. On the A52s Account takes the whole screen, with the bar at the bottom.

Result: Pass / Fail / N/A · note:
