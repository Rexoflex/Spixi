# Walk — agt (threads in an agent chat, and the pages of pages1)

The same cards are the private page "Spixi walk · threads and pages". Both are made from one list.

**NOT YET: this needs the build of `work/agt`.** The main chat tells you when it is there and gives you the lines for the build.

- Only TEST accounts: never your own account.
- **Never Delete account on a test account**, never `adb uninstall`, never `pm clear`, never "Force stop".
- **No card sends IXI.**
- Windows = Visual Studio and **Ctrl+F5**, never `dotnet build` for Windows.
- Spixi is set to **English** on every device.
- 15 cards, about 92 minutes. The two Apple cards are for later.

## Part 1 · The build (about 6 minutes of work, after the main chat gave you the lines)

### BUILD — The new build on both devices  (Windows + A52s)

1. **Windows:** Run the lines that the main chat gives you for this build; Start Spixi with **Ctrl+F5**.
   **A52s:** Install the Android build of the same branch, over the old one.
   You should see: Spixi starts on both, with your test accounts and your chats.
   If it is different: A build error: stop and paste it in the main chat.
2. **Windows:** Go to Wallet, press **Receive**; Press the Tab key five times.
   You should see: The frame goes from button to button in the Receive page only.
   If it is different: The frame is on something of the Wallet behind it: the old build runs, stop.
   Then: Press the back arrow.

Result: Pass / Fail / N/A · note:

## Part 2 · The pages, Windows alone (about 22 minutes)

### KEYS — The keyboard stays in the panel  (Windows)

1. **Windows:** In Chats press the Tab key until the button for a **new chat** has a frame; Press **Enter**, then the Tab key about 30 times.
   You should see: The New chat panel opens. The frame goes through the panel and the bar on the left side, never to a chat behind the panel.
2. **Windows:** Go with the Tab key to the back arrow of the panel; Press **Enter**, then the Tab key one time.
   You should see: The panel closes, the frame is on the new chat button again and goes on from there.
3. **Windows:** Do the same with **Contacts**, and in Wallet with **Send**.
   You should see: The same: in, around, and back.
4. **Windows:** Account › About, open **Terms of Use**; Press the Tab key until the text has a frame, then the arrow key down and **Page Down**.
   You should see: The text goes up.
   Then: Press **Escape**: it closes.
5. **Windows:** In a chat send yourself a very long link: any link with 40 times **/abcdefghij** behind it; Click it in the message.
   You should see: Spixi asks first. Both buttons are in view, the text above them scrolls.
   Then: Press **Cancel**.

Result: Pass / Fail / N/A · note:

### LOOK — Softer dark text, the quote box, Copy on code  (Windows + A52s)

**The chat of the agent** = the chat with your test agent that is an agent chat already: the robot head on the picture.

1. **Windows:** Set the theme to **Dark**; Look at the list of chats and at a chat with long messages.
   You should see: The second lines and the messages of the other side are a little softer than before, and all of it reads well.
   Then: Your word in the note: right, too soft, or too bright.
2. **Windows:** Set the theme to **Light**; In the chat of the agent reply to one of its answers, and look at your own message.
   You should see: The quote stands in a light box in your bubble.
3. **Windows:** Move the mouse, without a click, over **Advanced** in Account › Backup and over **Learn how** in Apps › Add app.
   You should see: A soft grey comes behind each one and goes with the mouse. No text and no button moves.
   Then: Take your own theme back.
4. **Windows:** In the chat with the A52s write three back quotes, a new line, **adb devices**, a new line, three back quotes, and send it; Click **Copy** on the box, then paste in the field.
   You should see: **adb devices** stands in a box with **Copy** at its top right corner. The button says **Copied**, the field has **adb devices** and nothing else.
   Then: Empty the field.
5. **A52s:** Do the last step in this chat on the phone: tap **Copy**, paste.
   You should see: The same.
   Then: Empty the field.

Result: Pass / Fail / N/A · note:

### WALLET — The wallet, and a button that says only what happened  (Windows + A52s)

**No card sends IXI.** Never press **Confirm & send**.

1. **Windows:** Copy the address of a contact that sent you a payment one time; Paste it in **Search transactions** in Wallet.
   You should see: The payments with this contact stay in the list.
   If it is different: The list is empty: mark Fail.
   Then: Empty the search field.
2. **Windows:** Press **Send**, choose a contact, type **1234567.12345678**; Make the window as narrow as it goes, and wide again.
   You should see: You see every digit in both widths, they are never cut.
   Then: Go back with the arrow.
3. **Windows:** Account › Backup, press **Back up now**, and in the window for the place press **Cancel**.
   You should see: The button still says **Back up now**, the date above it did not change.
   If it is different: It says **Backed up**: mark Fail.
4. **Windows:** Press **Back up now** again and save the file.
   You should see: The button says **Backed up**, the line above it has the date of now.
5. **A52s:** Do both on the phone: go back out of the window of Android one time, then save one time.
   You should see: The same.
   If it is different: Some phones only share a file: write what you saw.

Result: Pass / Fail / N/A · note:

## Part 3 · The pages, with the phone (about 24 minutes)

### LIST — The Chats list and the info of a contact  (Windows + A52s)

You need one address that is **no** contact on Windows and one that is none on the A52s.

1. **Windows:** Contacts › **Add contact** › **Enter or paste a Spixi address**, paste the address, press **Send request**.
   You should see: The Chats list opens, the new contact stands in it with **request sent**.
   If it is different: The Contacts panel is still open: mark Fail.
2. **A52s:** Do the same on the phone; Press the back button of the phone one time.
   You should see: The Chats list opens. Back does not open Contacts again.
3. **Both:** Look at a chat in the list whose last message is a payment.
   You should see: No clock and no tick on this row.
   If it is different: No such row: go on.
4. **Windows:** Open the chat info of a contact with whom you have **no** group together, then of one with whom you have a group.
   You should see: The first page has no part about groups, and nothing jumps when it opens. The second one has the group, as before.

Result: Pass / Fail / N/A · note:

### CALL — A call with a long name, the camera  (Windows + A52s)

1. **A52s:** Open the contact Windows and give it a nickname: **Ana Maria** ten times.
   You should see: The name is saved.
2. **Windows:** Call the A52s.
   You should see: On the A52s the name has two lines and three points. **Accept** and **Decline** are whole.
3. **A52s:** Turn the phone on its side while it rings (auto-rotate is on).
   You should see: Both buttons are whole in this position too.
   If it is different: Spixi does not turn: write N/A in the note.
   Then: Press **Accept**, wait 5 seconds, end the call, take the old nickname back.
4. **A52s:** Open the scan page (Wallet › Send, the sign with the four corners); Lay your hand on the camera for 5 seconds, then tap **Torch**.
   You should see: The picture is dark and no error comes. The light goes on and off.
   If it is different: There is no **Torch**: write it in the note.
   Then: Go back.

Result: Pass / Fail / N/A · note:

### TALK — TalkBack: a new message is said one time  (Windows + A52s)

TalkBack is the voice of Android: Settings › Accessibility › TalkBack. With it one tap chooses a thing and two taps press it.

1. **A52s:** Open the chat with Windows; Turn TalkBack on.
   You should see: The phone does not read the whole chat aloud by itself.
2. **Windows:** Send **first test**, wait 5 seconds, send **second test**.
   You should see: The phone says the name and the text one time for each.
   If it is different: It says more: write what you heard.
3. **A52s:** Go back to Chats, open the new chat panel, and swipe to the right with one finger about 15 times.
   You should see: It goes through the panel, never to a chat behind it.
   Then: Turn TalkBack off.

Result: Pass / Fail / N/A · note:

## Part 4 · Threads (about 40 minutes)

### T-SET — The test agent says that it knows threads  (Windows + A52s + Ubuntu on the PC)

The agent is your test node in Ubuntu. It is a contact of both test accounts already. **Do not start** `hermes gateway`.

| Your line | What goes to Spixi | What you see |
|---|---|---|
| `claim` | the two words `spixi.agent.1` and `spixi.agent.threads.1` (message type 44) | the arrow, **New thread** |
| `say 1 "Walk one"` | a text with the number 1 | **Thread 1** |
| `answer "…"` | a text with the number of the thread in which you wrote last | the answer in the same thread |
| `main "…" · say 0 "…"` | a text with the number 0 | **Main chat** |
| `unclaim` | the word `spixi.agent.1` alone | **New thread** goes away; your words go to the main chat |

1. **Ubuntu on the PC:** In window 1 start the node, and type the wallet password of the test node when it asks.
   ```
   cd ~/spixi-agent-test/node && dotnet ~/spixi-agent-test/QuIXI/QuIXI/bin/Release/net10.0/QuIXI.dll
   ```
   You should see: The node runs and shows its status.
   If it is different: It does not start: mark N/A on the cards of this part and send the last lines.
2. **Ubuntu on the PC:** Open a second Ubuntu window, window 2. Run this block: it writes the small helper of this walk.
   ```
   cat > ~/agtwalk.py <<'END'
   #!/usr/bin/env python3
   """The threads of the test agent, for the walk of agt. No IXI, no key, nothing is deleted.
     python3 agtwalk.py claim            tell every contact of the test node: "I am an agent and I know threads"
     python3 agtwalk.py unclaim          ... : "I am an agent" (no threads)
     python3 agtwalk.py say 1 "text"     to every contact of the test node, in the thread with this number (0 = the main chat)
     python3 agtwalk.py list             the threads that the node has, the newest first
     python3 agtwalk.py answer "text"    answer in the thread in which you wrote last (never the main chat)
     python3 agtwalk.py main "text"      answer in the main chat of the same contact
   """
   import base64, json, os, sys, urllib.parse, urllib.request
   NODE = os.environ.get("AGT_NODE", os.path.expanduser("~/spixi-agent-test/node"))
   def config():
       port, user = 8001, None
       try:
           for line in open(os.path.join(NODE, "ixian.cfg"), encoding="utf-8", errors="replace"):
               key, _, value = (x.strip() for x in line.split(";")[0].partition("="))
               if key == "apiPort": port = int(value)
               if key == "addApiUser" and user is None: user = value
       except OSError: pass
       return port, user
   def call(method, **values):
       port, user = config()
       request = urllib.request.Request("http://127.0.0.1:%d/%s?%s" % (port, method, urllib.parse.urlencode(values)))
       if user: request.add_header("Authorization", "Basic " + base64.b64encode(user.encode()).decode())
       try: reply = json.load(urllib.request.urlopen(request, timeout=20))
       except Exception as error: sys.exit("STOP: the node did not answer (%s). Does it run in window 1?" % error)
       if reply.get("error"): sys.exit("STOP: the node says: " + str(reply["error"].get("message")))
   def folder(*parts): return os.path.join(NODE, "data", *parts)
   def contacts():
       try: found = [a for a in sorted(os.listdir(folder("Acc"))) if os.path.isfile(folder("Acc", a, "account.ixi"))]
       except OSError: found = []
       return found or sys.exit("STOP: no contact found in " + folder("Acc"))
   def threads():
       """(time of the newest message, contact, number), the newest first"""
       found = []
       for address in contacts():
           try: numbers = os.listdir(folder("Chats", address))
           except OSError: continue
           for number in numbers:
               path = folder("Chats", address, number)
               if not number.lstrip("-").isdigit() or not os.path.isdir(path): continue
               times = [os.path.getmtime(os.path.join(base, f)) for base, _, files in os.walk(path) for f in files]
               if times: found.append((max(times), address, int(number)))
       return sorted(found, reverse=True)
   def words(*names):
       data = bytes([len(names)]) + b"".join(bytes([len(n)]) + n.encode() for n in names)
       for address in contacts():
           call("sendSpixiMessage", address=address, type=44, channel=0, data=data.hex(), addToPendingMessages="true", sendToServer="false", sendPushNotification="false", removeAfterSending="false")
       print("SAID to %d contact(s): %s" % (len(contacts()), ", ".join(names)))
   def main():
       what, text = (sys.argv[1:2] or [""])[0], " ".join(sys.argv[2:])
       if what == "claim": return words("spixi.agent.1", "spixi.agent.threads.1")
       if what == "unclaim": return words("spixi.agent.1")
       if what == "list":
           for _, address, number in threads(): print("...%s  %s" % (address[-6:], "main chat" if number == 0 else "thread %d" % number))
           return
       if what == "say" and len(sys.argv) > 3 and sys.argv[2].lstrip("-").isdigit():
           for address in contacts(): call("sendChatMessage", address=address, channel=int(sys.argv[2]), message=" ".join(sys.argv[3:]))
           return print("SENT to %d contact(s) in %s" % (len(contacts()), "the main chat" if int(sys.argv[2]) == 0 else "thread " + sys.argv[2]))
       if what not in ("answer", "main") or not text: sys.exit(__doc__)
       own = [t for t in threads() if t[2] != 0] or sys.exit("STOP: the node has no thread yet. Write in a new thread on the device, wait 5 seconds, run this again")
       _, address, number = own[0]
       number = number if what == "answer" else 0
       call("sendChatMessage", address=address, channel=number, message=text)
       print("SENT to ...%s in %s" % (address[-6:], "the main chat" if number == 0 else "thread %d" % number))
   main()
   END
   ```
   It talks only to your own node. It sends no IXI and deletes nothing.
   You should see: No text comes: the file is there.
3. **Ubuntu on the PC:** Wait until Spixi is open on both devices. In window 2 run this line.
   ```
   python3 ~/agtwalk.py claim
   ```
   You should see: **SAID to 2 contact(s): spixi.agent.1, spixi.agent.threads.1**.
   If it is different: Another number: go on when both test accounts are among them. **STOP**: do what the line says.
4. **Both:** Open the chat of the agent; A question "Show as agent chat" comes, or the chat is a normal one: choose **Show as agent chat**, in the chat or in its chat info; Look at the name at the top of the chat.
   You should see: Behind the name stands a small arrow that points down.
   If it is different: No arrow after 20 seconds: run the claim line one more time.
5. **Both:** Tap the name.
   You should see: A panel **Threads** opens under it, with **Main chat** and **New thread**.
   Then: Tap beside the panel: it closes.

Result: Pass / Fail / N/A · note:

### T-ZERO — Walk zero, Walk one, Walk two: each one can be reached  (A52s + Ubuntu on the PC)

The card TW-1 again, now with the right result.

1. **A52s:** Go to the chat list. The chat of the agent is closed.
   **Ubuntu on the PC:** Run.
   ```
   python3 ~/agtwalk.py say 0 "Walk zero"
   ```
   You should see: The row of the agent says **Walk zero** with the count 1.
   Then: Open the chat, see the message, go back to the list.
2. **Ubuntu on the PC:** Run.
   ```
   python3 ~/agtwalk.py say 1 "Walk one"
   ```
   You should see: The row says **Walk one** with the count 1.
3. **A52s:** Open the chat.
   You should see: The main chat is there with **Walk zero**. A blue point stands beside the name at the top.
   If it is different: The page shows only **Walk one**: mark Fail.
4. **A52s:** Tap the name.
   You should see: **Main chat** and **Thread 1**. Thread 1 has the line **Walk one** and the count 1.
5. **A52s:** Tap **Thread 1**; Write **Answer one** and send it.
   You should see: **Walk one** and your answer stand there. The title is **Answer one** now: your first words are the name of a thread. The name of the agent stands under it.
6. **A52s:** Leave the chat open on this thread.
   **Ubuntu on the PC:** Run.
   ```
   python3 ~/agtwalk.py say 0 "Walk two"
   ```
   You should see: A notification comes, and the blue point stands beside the title. The message does **not** appear in this thread.
7. **A52s:** Tap the notification.
   You should see: The page goes to the main chat, with **Walk zero** and **Walk two**. The point is gone. In the chat list the count is gone.

Result: Pass / Fail / N/A · note:

### T-NEW — A new thread, and the answer comes in the same thread  (Windows + Ubuntu on the PC)

1. **Windows:** Open the chat of the agent, click the name, click **New thread**.
   You should see: The page is empty, the title is **New thread**.
2. **Windows:** Write **Plan my Tuesday** and send it.
   You should see: The title is **Plan my Tuesday**.
3. **Ubuntu on the PC:** Wait 5 seconds, then run.
   ```
   python3 ~/agtwalk.py answer "Here is the plan"
   ```
   You should see: The answer comes in this thread.
   If it is different: **SENT to** another contact than Windows: send your text again and run it at once.
4. **Windows:** Make a second new thread, write **Clean the disk**.
   **Ubuntu on the PC:** Wait 5 seconds, then run.
   ```
   python3 ~/agtwalk.py answer "I found 14 GB"
   ```
   You should see: The answer comes under **Clean the disk**, not under **Plan my Tuesday**.
5. **Windows:** Click the title.
   You should see: The newest thread stands under **Main chat**. Each row has its name, its last message and its time. The thread on the page has a light blue ground.
6. **Windows:** Go through the panel with the Tab key, press **Enter** on **Plan my Tuesday**; Press the Tab key one time.
   You should see: The thread opens with its two messages. The frame goes on from the title.
7. **Windows:** Close Spixi, start it with **Ctrl+F5**, open the chat of the agent.
   You should see: It opens on **Plan my Tuesday**, the thread that you had open last.

Result: Pass / Fail / N/A · note:

### T-NOTE — A message in a thread that you are not in  (Windows + A52s + Ubuntu on the PC)

1. **Both:** Open the chat of the agent on **Main chat** and leave it open.
   **Ubuntu on the PC:** Run.
   ```
   python3 ~/agtwalk.py say 1 "The check is red"
   ```
   You should see: On both: a notification, and the blue point beside the name. Nothing new in the main chat.
   If it is different: Windows: notifications are off in Windows: look only at the point.
2. **A52s:** Tap the notification.
   You should see: The thread with **The check is red** opens.
3. **Windows:** Click the name, then the thread that has a count.
   You should see: The same thread, the count is gone.
4. **A52s:** Go to the home screen of the phone.
   **Ubuntu on the PC:** Run.
   ```
   python3 ~/agtwalk.py say 0 "Good morning"
   ```
   You should see: A notification comes.
   Then: Tap it: the main chat opens with **Good morning**.
5. **A52s:** Open a thread, tap the plus button, and invite the agent to a mini app.
   You should see: A line says **Added to Main chat.** The page stays in the thread.
   If it is different: You have no mini app: N/A for this step.
   Then: Open **Main chat**: the invite stands there.

Result: Pass / Fail / N/A · note:

### T-OLD — The agent does not know threads any more  (Windows + Ubuntu on the PC)

1. **Windows:** Open the thread **Clean the disk**.
   **Ubuntu on the PC:** Run, and wait 10 seconds.
   ```
   python3 ~/agtwalk.py unclaim
   ```
   You should see: **SAID to 2 contact(s): spixi.agent.1**.
2. **Windows:** Click the title.
   You should see: The threads are still there. **New thread** is gone.
   Then: Close the panel.
3. **Windows:** In **Clean the disk** write **Are you there?** and send it.
   You should see: The page goes to the main chat, and your message stands there.
   If it is different: It stands in the thread: mark Fail.
4. **Ubuntu on the PC:** Run, and wait 10 seconds.
   ```
   python3 ~/agtwalk.py claim
   ```
   You should see: **New thread** is back in the panel.

Result: Pass / Fail / N/A · note:

### T-CLEAR — Delete the history: all threads go  (Windows + A52s)

**Never Delete account on a test account.** This card deletes one chat history only.

1. **Windows:** Open the chat info of the agent (the button with the i), press **Delete chat history**.
   You should see: The question says also: **All threads of this chat are deleted.**.
   Then: Press **Delete**.
2. **Windows:** Open the chat of the agent, click the name.
   You should see: The main chat is empty. The panel has only **Main chat** and **New thread**.
3. **Windows:** Close Spixi, start it again, look into the panel.
   You should see: The old threads do not come back.
4. **A52s:** In the chat list hold the row of the A52s' chat with **Windows**, choose **Delete chat**.
   You should see: The question says **nothing** about threads.
   Then: Press **Cancel**.

Result: Pass / Fail / N/A · note:

### T-SAME — A normal chat and a bot room are as before  (Windows + A52s)

1. **Both:** Open a chat with a person and look at the name at the top; Tap it.
   You should see: No arrow, no point. The chat info opens, as before.
2. **Both:** Open a bot room, tap its title.
   You should see: The channels open, as before, and one of them opens with a tap.
   If it is different: You have no bot room: N/A for this step.
3. **Both:** Send two messages in each direction between Windows and the A52s, one chat open and one closed.
   You should see: Count, notification, sound and ticks are as before.

Result: Pass / Fail / N/A · note:

### T-LATE — A message that arrives late does not take the row  (Windows + A52s)

The row of a chat in the list shows the last message that was **written**, not the one that arrived last.

1. **A52s:** Turn flight mode on; Send **written early** to Windows. It gets a clock.
   **Windows:** Wait 3 minutes; Send **written later** to the A52s and go back to the chat list, the chat is closed.
   You should see: The row of the A52s says **written later**.
2. **A52s:** Turn flight mode off, keep Spixi open, wait until **written early** has a tick.
   You should see: On Windows the row still says **written later**, with the count 1.
   If it is different: The row says **written early**: mark Fail.
   Then: Open the chat on Windows: both messages are there, the count goes away.

Result: Pass / Fail / N/A · note:

## Later, on the iPhone and the Mac (not today)

### I-PAGES — The pages on Apple  (iPhone)

1. **iPhone:** Add a contact: **Send request**.
   You should see: The Chats list opens, with **request sent**. A swipe back does not open Contacts again.
2. **iPhone:** Turn VoiceOver on, open a chat, and let the other side send two messages.
   You should see: Each is said one time.
   Then: Turn VoiceOver off.
3. **iPhone:** Look at a chat in the dark theme, at a quote, and at **Copy** on a code block.
   You should see: As on Android.

Result: Pass / Fail / N/A · note:

### I-THREADS — Threads on Apple  (iPhone + Mac + Ubuntu on the PC)

The iPhone and the Mac are contacts of the test agent, and `claim` ran.

1. **iPhone:** Open the chat of the agent, tap the name, make a new thread, write a line.
   **Ubuntu on the PC:** Wait 5 seconds, then run.
   ```
   python3 ~/agtwalk.py answer "Here I am"
   ```
   You should see: The answer comes in the same thread.
2. **iPhone:** Go to the main chat, then to the home screen.
   **Ubuntu on the PC:** Run.
   ```
   python3 ~/agtwalk.py say 1 "Walk one"
   ```
   You should see: A notification. A tap on it opens the thread.
   If it is different: Spixi was not running: the tap can open the thread that you had open last; the point at the title shows the other one.
3. **Mac:** Do the first step on the Mac, with the mouse and with the keyboard.
   You should see: The same.

Result: Pass / Fail / N/A · note:

## What proves what

| Point | Card |
|---|---|
| Keys in the panels, long texts, long dialogs | KEYS |
| Dark text, quote box, hovers, Copy on code | LOOK |
| Search by address, large amount, backup button | WALLET |
| Chats after a request, payment row, groups in the info | LIST |
| Calls with a long name, on the side; torch and dark picture | CALL |
| One new message, one sentence | TALK |
| Condition 1: no message without a place | T-ZERO · T-NOTE |
| 2: the main chat is always reachable | T-ZERO · T-NOTE |
| 3: which thread opens | T-ZERO (7) · T-NEW (7) · T-NOTE (2, 4) |
| 4: the app keeps list, names and counts | T-NEW · T-CLEAR |
| 5: any number, a limit of 200 | T-ZERO (thread 1); the limit: tests only |
| 6: after a delete | tests only |
| 7: "sent" and "failed" by the id | T-NEW (the ticks of your messages); "failed": tests only |
| 8: a number only to an agent that knows threads | T-OLD |
| 9: the app's own rows; an unfinished file | T-NOTE (5); the file: the run with the real Ixian-Core |
| The last message of a chat | T-LATE; wrong clocks, reactions, deletes: tests only |
| Large field stays large; Send log; the lock field; a file's time left; an old file's error; remote pictures | pins only (folded out of the old walk to keep the time) |
