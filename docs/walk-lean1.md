# Walk — lean1 (less dead code in the pages, and four things that you see)

**NOT YET: this needs a build that has `work/lean1`.** The main chat tells you when it is there and gives you the lines for the build. These cards have no page of their own: the walk of the next join takes them.

- Only TEST accounts: never your own account. Never Delete account, never `adb uninstall`, never `pm clear`.
- **No card sends IXI.** TalkBack and VoiceOver stay off.
- Windows and the A52s are contacts of each other. Spixi is set to **English**. Connect only one phone by USB.
- On a computer you click where a phone step says "tap".
- 4 cards, about 12 minutes (an estimate).

### QR — Scan my address from the other device  (lean1 QR · about 2 minutes)

You need: Windows, A52s.

1. **Windows:** Click **Account** › **My address**.
   You should see: The window **Your Ixian address** with a QR code and your address under it.
2. **A52s:** In **Chats** tap the sign for a new chat › **Add contact** › **Scan QR code**. Hold the phone over the code of Windows.
   You should see: The page **Add contact** with an address in the field. Its first and last characters are those of the address on Windows.
   If it is different: The camera finds no code after 10 seconds: come nearer, then farther away. Still nothing: mark Fail.
   Then: Go back. Do not send the request.
3. **A52s:** Tap **Account** › **My address**.
   You should see: A sharp QR code too, with the address of the A52s.

Result: Pass / Fail / N/A · note:

### LIST — The list of chats on a phone  (lean1 LIST · about 4 minutes)

You need: A52s, Motorola, Windows.

1. **Both phones:** Open **Chats**.
   You should see: The names are a little smaller than before, the message lines a little larger. The rows are as high as before. No letter is cut at the top or the bottom.
2. **A52s:** Open the chat with Windows, type **draft one**, do not send it, go back to **Chats**.
   You should see: **Draft:** and the text in the row of Windows.
   Then: Open the chat, delete the text, go back to **Chats**.
3. **Windows:** Open the chat with the A52s and send one message. Then type some letters and do not send them.
   You should see: On the A52s the row of Windows has a bold name and a number, in line with the text. While you type it says **Typing…**. The row does not become higher or lower.
   Then: Delete the letters on Windows.
4. **Both phones:** Tap **Account** › **Theme** › **Dark**. Go back to **Chats**.
   You should see: The same list, easy to read in dark.
   Then: Put **Theme** back.
5. **A52s:** In the settings of the phone set the font size to the largest. Open Spixi › **Chats**.
   You should see: Larger names and message lines. A long name ends with three dots. Nothing lies over the time or the number.
   Then: Put the font size back.

Result: Pass / Fail / N/A · note:

### NICK — Give a contact a nickname, then take it away  (lean1 NICK · about 2 minutes)

You need: A52s, then Windows.

1. **A52s:** Open the chat with Windows. Tap the name at the top. The page **Chat info** opens. Tap the pencil beside the name.
   You should see: A field with the name of the contact in it. Under it: **Leave it empty to use the contact’s own name.**
2. **A52s:** Change nothing. Tap the check key of the keyboard.
   You should see: The field closes, the name is the same.
3. **A52s:** Tap the pencil again, write **Walk name** in place of the name, tap the check key.
   You should see: **Walk name** at the top. For about one second the contact's own name can stand under it, then it goes. Go back: the chat and the row in **Chats** say **Walk name**.
4. **A52s:** Open **Chat info** again, tap the pencil, delete the whole text, tap the check key.
   You should see: After at most 3 seconds the contact's own name, and **Walk name** nowhere. Go back: the chat and the row in **Chats** say the own name.
   If it is different: **Walk name** comes back: mark Fail.
5. **Windows:** Do steps 1, 3 and 4 with the A52s as the contact. **Enter** takes the place of the check key.
   You should see: The same in **Chat info**. The row in the list at the left can keep the older name until you open a different page or chat: that is not a Fail.

Result: Pass / Fail / N/A · note:

### CHATLOOK — Dunes as the background, and the date while you scroll  (lean1 CHATLOOK · about 4 minutes)

You need: A52s, Windows. A chat with messages of many days.

1. **A52s:** Tap **Account** › **Chat appearance** and go to **Background**.
   You should see: Three tiles in this order: **None**, **Dunes**, **Contours**. **Waves** is gone. If you never chose one, or had Waves, **Dunes** has the mark. If you had None or Contours, that one has the mark.
2. **A52s:** Tap **Contours**, open a chat, go back. Then the same with **None**, and at last with **Dunes**.
   You should see: Each time the chat has the background that you chose, from its first moment. Dunes stays.
3. **A52s:** Open the chat with many days. Draw the messages down with your finger to older days, slowly, then fast.
   You should see: At the top a small date over the messages. It says the day of the messages under it and changes when the next day comes. It is never beside the date that stands between the messages. The scroll is as smooth as before.
   If it is different: The scroll is less smooth than before: write it in the note.
4. **A52s:** Stop. Wait 2 seconds. Then tap the place where the date was.
   You should see: The date goes about one second after the scroll stops. The tap does what it does on a message there.
5. **A52s:** Go down to the newest message. From Windows send five short messages, one after the other.
   You should see: The messages come. No date comes at the top, and a date that still stood there goes after about one second.
6. **Windows:** Look at **Account** › **Chat appearance** › **Background**, then make the window as wide as the screen and open the long chat. Scroll with the wheel, then draw the scroll bar.
   You should see: The same three choices. Dunes fills the wide window and shows no repeat. The date comes with the wheel and with the scroll bar, and goes one second after.

Result: Pass / Fail / N/A · note:

## Not on a card, and why
- The dead code itself has no look. Checked by programs: the QR encoder with 1,378 texts, the start colours of 18 pages in 432 cases, the card and the tiles of Chat info on 256 elements, and 50 pictures of the pages before and after with 0 pixels different.
- The scroll with the processor slowed 4 times was measured with the floating date and without it, 50 rounds of each: late frames −3.2 ± 2.7 of 103 in a round, long tasks 138 against 156.
