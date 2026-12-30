# Walk — selector2 (the list of threads and channels, the agent texts, the torch)

**NOT YET: this needs a build that has `work/selector2`.** The main chat tells you when it is there and gives you the lines for the build. These cards have no page of their own: the walk of the next join takes them.

- Only TEST accounts: never your own account. **Never Delete account**, never `adb uninstall`, never `pm clear`.
- Spixi is set to **English** on both devices. On Windows start the build with Ctrl+F5.
- 5 cards, about 14 minutes. Card 5 is only reading.
- **The agent** = the test agent on the Ubuntu computer. It must be online. Its chat must have three threads or more, and one of them must have a message that you did not read.

## 1 · BAR — The bar opens on the phone  (A52s, about 4 minutes)

1. Open the chat of the agent.
   You should see: At the top the name, and beside it a small number in a blue circle and an arrow that points down. (No message waits in another thread: no number.)
2. Tap the name.
   You should see: The top bar grows down in one soft move. Bar and list are one piece, with no line between them. The messages and the message field under it are dark. The arrow points up. The open thread has a light grey ground and a tick.
   If it is different: The list jumps, blinks, or grows a second time: mark Fail and say which.
3. Tap a thread that has a number.
   You should see: The list goes up. The messages of that thread come up a little into their place.
4. Tap the name again, then press the **back button of the phone**.
   You should see: Only the list closes. You are still in the chat.
5. Tap the name, then **New thread**.
   You should see: The picture of the agent and **What's next?** in the middle. No card about encryption. Write **hello** and send: the picture and the words are gone, your message is there.
6. Tap the name, then **Main chat**. Go up to the start of the chat.
   You should see: The card about encryption is there, as before.

Result: Pass / Fail / N/A · note:

## 2 · CARD — The same list on the computer  (Windows, about 3 minutes)

1. Open the chat of the agent and click the name.
   You should see: A card with round corners under the name, a little lower than the bar. The chat beside it does not get dark.
2. Click a message beside the card.
   You should see: The card closes.
3. Press **Tab** until the name has a blue frame, then press **Enter**. Press the **arrow down** key two times, then **Enter**.
   You should see: The card opens and the frame is on the open thread. It goes down two rows. After Enter the other thread is there and the frame is on the name.
4. Make the window as narrow as it goes and click the name.
   You should see: The card has a small space on both sides. No text is cut at the edge of the card.
5. Click the filter **Agents** in the chats list. (You have an agent chat, so it is not empty.) Look only: the list shows the agent.

Result: Pass / Fail / N/A · note:

## 3 · ROOM — Channels  (Windows and A52s, about 3 minutes)

1. **Windows:** Open a bot room that has channels and click the name.
   You should see: The same card. The text of the room is on top, then the channels with a grey **#**. The open one has a tick. A channel with new messages is darker and has a blue point.
2. Click another channel.
   You should see: The card closes, the name at the top changes, the messages of that channel come.
3. **A52s:** Open the same room and tap the name.
   You should see: The bar grows down as in card 1. There is no "New thread". When there are more channels than fit, the last one fades at the lower edge, and you can scroll.

Result: Pass / Fail / N/A · note:

## 4 · INVITE — An app invite from a thread, and the torch  (A52s, then Windows, about 3 minutes)

1. **A52s:** Open a thread of the agent (not the main chat). Press **+**, then **App invite**, and pick an app.
   You should see: The app opens.
2. Wait 10 seconds. Then go back to the chat with the back button.
   You should see: The same thread. After about one second the line **Added to your main chat.** comes and stays for more than 3 seconds.
   If it is different: No line comes: mark Fail for this device. That is important for us.
3. Tap the name.
   You should see: The row **Main chat** says **App invite**.
4. **Windows:** Do steps 1 to 3 there too. Write down for each device if the line came.
5. **A52s:** Open the page that scans a QR code (Contacts, then add a contact, then the scan button).
   You should see: The round button shows a **torch**, not an eye. Tap it: the light goes on and the torch has three small lines of light. Tap it again: the lines are gone.

Result: Pass / Fail / N/A · note:

## 5 · WORDS — Only read  (Windows, about 1 minute)

1. Click the round **i** in the chat of the agent and read the line under the switch for the agent chat.
   You should see: **Gives this chat its own look, shows when the agent is working and lets you stop it.**
2. Right click the agent in the chats list, click **Delete chat** and read. Then click **Cancel**.
   You should see: **This also deletes all threads in this chat.**
   Do not click the red button.

Result: Pass / Fail / N/A · note:
