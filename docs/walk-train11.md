# Walk — train 11 (one build, one walk: threads of a 1:1 chat, the pages, the font of the phone, welcome screen 1)

The same cards are the private page "Spixi walk · train 11" (https://claude.ai/artifact/RJtNRuuSZPPytPk8zFSKjz): one card open at a time, a Copy button per command, Pass / Fail / N/A, a note, "Copy results". This file and the page are made from ONE card list. The long commands are in `train11.ps1`, and the helper of the test agent is `agtwalk.py`, both in `Claude outputs\_transfer` on the PC (not in the repo).

★ **NOT YET: this needs the build of train11** (`work/train11`). The main chat tells you when the compile is green.

16 cards in 5 parts, about 94 minutes in all (an estimate). The part "If you have time" is not needed for the merge. The two Apple cards are for later.

- **Parts 1 to 4: only TEST accounts,** never your own account. **Part 5 is your own account on the Motorola:** you only look.
- **No card sends IXI.** Never press **Confirm & send**.
- **Never Delete account on a test account** or on your own, never `adb uninstall`, never `pm clear`, never "Force stop".
- The Windows build is a step of the script. **No Visual Studio, no Ctrl+F5.** Each later start of Spixi on Windows is the line on the card, in a normal PowerShell window: Spixi reads a settings file from its working folder.
- After a close, wait 5 seconds before the next start.
- Spixi is set to **English** on every test device.
- Run `use-a52s.ps1` as you always do before the first `adb` line. Connect only one phone at a time.
- You can stop after each part. Do the cards in this order.

## Part 1 · One set-up — about 15 minutes of work; the Android build runs alone while you do Part 2

### S-WIN — The copy, the branch and the Windows build  (new: copy, branch, build · agt BUILD)

You need: Windows.

1. **Windows:** Have these things ready: the USB cable of the A52s, the cable of the Motorola, the test agent in Ubuntu. Have two Spixi addresses in a text file: one that is **no** contact on Windows, and one that is none on the A52s.
   You should see: You have them.
   If it is different: An address is missing: go on; in card SIGNS mark that step N/A in the note.
2. **Windows:** Close Spixi and Visual Studio. Wait 5 seconds. Run this line. It copies your data folder, the page stores and the native settings to Documents. It can take some minutes.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train11.ps1" -Step copy
   ```
   You should see: **copied=True stores=True**.
   If it is different: Red text about a walk that is not put back: do the step that it names, then run this line again. A **False**, or other red text: stop and tell the main chat.
3. **Windows:** Run this line. It gets the branch `work/train11`.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train11.ps1" -Step branch
   ```
   You should see: The last line begins with **same=True parts=4 of 4** and ends with the commit.
   If it is different: Red text about the network: run it again. Something else: stop and tell the main chat.
4. **Windows:** Run this line. It deletes the old build folders, not your data.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train11.ps1" -Step wipe
   ```
   You should see: **wiped**.
   If it is different: Red text: close every Spixi and Visual Studio window and run it again.
5. **Windows:** Run this line. No Visual Studio is needed. It takes some minutes and shows no text while it works.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train11.ps1" -Step windows-build
   ```
   You should see: **exit=0 csErrors=0 exe=True pages=True**.
   If it is different: Something else: stop. The main chat reads `train11-windows-build.txt`.
6. **Windows:** Run this line: ⟨1⟩. It says **build=NEW**: run this line, then unlock Spixi: ⟨2⟩.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train11.ps1" -Step win-check
   ```
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train11.ps1" -Step start
   ```
   You should see: **build=NEW**. Spixi starts with your Windows test account and your chats.
   If it is different: **build=OLD**, or red text: stop, mark no Windows card.
7. **Windows:** Go to **Account** › **Developer**. Look at the card "Release flags (a change acts after a restart)". Go to **Wallet**, press **Receive**, then press the Tab key five times.
   You should see: The last three rows are ON: **Every message of a 1:1 chat has a place**, **Agent chats: "New thread"**, **Android: the font of the phone in Spixi**. The frame goes from button to button in the Receive page only.
   If it is different: A row is not there: the old build runs, stop. No **Developer** in Account: tap the Spixi logo at the top of Chats ten times, fast. The frame is on something of the Wallet behind the page: mark Fail.
   Then: Press the back arrow.

Result: Pass / Fail / N/A · note:

### S-AND — The Android build on the A52s  (new: build, install · agt BUILD (step 1) · agt LOOK (step 5) · look1 A-SAME)

You need: Windows, A52s.

1. **Windows:** Run this line. It takes some minutes. Spixi on Windows can stay open. **Do Part 2 on Windows while it runs, then come back here.**
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train11.ps1" -Step android-build
   ```
   You should see: **exit=0 csErrors=0 apk=True**.
   If it is different: Something else: no card with a phone today; the main chat reads `train11-android-build.txt`.
2. **A52s:** Connect the A52s by USB. Unlock it.
   **Windows:** Run this line. It installs the build over the old one; your data stays.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train11.ps1" -Step android-install
   ```
   You should see: **Success**.
   If it is different: Something else: stop, mark no card with the A52s.
3. **A52s:** Open Spixi and unlock.
   **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train11.ps1" -Step android-check
   ```
   You should see: **build=NEW**.
   If it is different: **build=OLD**, or red text: stop, mark no card with the A52s.
4. **A52s:** Go to **Account** › **Developer**, the card "Release flags (a change acts after a restart)". Look at the chats, a chat, **Wallet** and **Account**.
   You should see: The last row is ON: **Android: the font of the phone in Spixi**. The letters and the places are as before: the A52s names Roboto as its font, and Spixi has Roboto already.
   If it is different: No **Developer** in Account: tap the Spixi logo at the top of Chats ten times, fast. The row is not there: this is an old build, stop. Other letters: take a screenshot and mark Fail.
5. **A52s:** Open the chat with Windows. In card LOOK you sent a box with **adb devices**: tap **Copy** on it. Paste in the message field.
   You should see: The button says **Copied**, the field has **adb devices** and nothing else.
   If it is different: LOOK is not done yet: do it first.
   Then: Empty the field.

Result: Pass / Fail / N/A · note:

## Part 2 · Windows alone, while the build runs — about 6 minutes

### LOOK — Softer dark text, the quote box, Copy on code  (agt LOOK (steps 1, 2, 4))

You need: Windows.
- **The chat of the agent** = the chat with your test agent that is an agent chat already: the robot head on the picture. The agent does not have to run for this card.

1. **Windows:** Set the theme to **Dark**. Look at the list of chats and at a chat with long messages.
   You should see: The second lines and the messages of the other side are a little softer than before, and all of it reads well.
   Then: Your word in the note: right, too soft, or too bright.
2. **Windows:** Set the theme to **Light**. In the chat of the agent reply to one of its answers, and look at your own message.
   You should see: The quote stands in a light box in your bubble.
   Then: Take your own theme back.
3. **Windows:** In the chat with the A52s write three back quotes, a new line, **adb devices**, a new line, three back quotes, and send it. Click **Copy** on the box, then paste in the field.
   You should see: **adb devices** stands in a box with **Copy** at its top right corner. The button says **Copied**, the field has **adb devices** and nothing else.
   Then: Empty the field.

Result: Pass / Fail / N/A · note:

## Part 3 · Windows and the A52s — about 25 minutes

### SIGNS — A button says only what happened: a request, a backup, the torch  (agt LIST (steps 1, 2) · WALLET (steps 3 to 5) · CALL (step 4))

You need: Windows, A52s.

1. **Windows:** Go to Contacts › **Add contact** › **Enter or paste a Spixi address**. Paste the address that is no contact on Windows, press **Send request**.
   You should see: The Chats list opens, the new contact stands in it with **request sent**.
   If it is different: The Contacts panel is still open: mark Fail.
2. **A52s:** Do the same on the phone with the other address. Press the back button of the phone one time.
   You should see: The Chats list opens. Back does not open Contacts again.
3. **Windows:** Go to **Account** › **Backup**, press **Back up now**. In the window for the place press **Cancel**.
   You should see: The button still says **Back up now**, the date above it did not change.
   If it is different: It says **Backed up**: mark Fail.
4. **Windows:** Press **Back up now** again and save the file.
   You should see: The button says **Backed up**, the line above it has the date of now.
5. **A52s:** Do both on the phone: go back out of the window of Android one time, then save one time.
   You should see: The same as on Windows.
   If it is different: Some phones only share a file: write what you saw.
6. **A52s:** Open the scan page (Wallet › **Send**, the sign with the four corners). Lay your hand on the camera for 5 seconds. Tap **Torch** two times.
   You should see: The picture is dark and no error comes. The light goes on and off.
   If it is different: There is no **Torch**: write it in the note.
   Then: Go back. Send nothing.

Result: Pass / Fail / N/A · note:

### TALK — TalkBack: a new message is said one time  (agt TALK)

You need: Windows, A52s.
- TalkBack is the voice of Android: Settings › Accessibility › TalkBack. With it one tap chooses a thing and two taps press it.

1. **A52s:** Open the chat with Windows. Turn TalkBack on.
   You should see: The phone does not read the whole chat aloud by itself.
2. **Windows:** Send **first test**, wait 5 seconds, send **second test**.
   You should see: The phone says the name and the text one time for each.
   If it is different: It says more: write what you heard.
3. **A52s:** Go back to Chats, open the **New chat** panel. Swipe to the right with one finger about 15 times.
   You should see: It goes through the panel, never to a chat behind it.
   Then: Turn TalkBack off.

Result: Pass / Fail / N/A · note:

### T-LATE — A message that arrives late does not take the row  (agt T-LATE)

You need: Windows, A52s.
- The row of a chat in the list shows the last message that was **written**, not the one that arrived last.

1. **A52s:** Turn flight mode on. Send **written early** to Windows. It gets a clock.
   **Windows:** Wait 3 minutes. Send **written later** to the A52s and go back to the chat list, the chat is closed.
   You should see: The row of the A52s says **written later**.
2. **A52s:** Turn flight mode off, keep Spixi open, wait until **written early** has a tick.
   You should see: On Windows the row still says **written later**, with the count 1.
   If it is different: The row says **written early**: mark Fail.
   Then: Open the chat on Windows: both messages are there, the count goes away.

Result: Pass / Fail / N/A · note:

### WELCOME — The first welcome screen: a blue bubble, a warm moon, signs with a dark badge  (look1 WELCOME)

You need: Windows, A52s.
**Careful:** **Never Delete account** to see the welcome. You see the welcome PAGE of this build in a browser: no account, no data.
- The screens change by themselves after 7 seconds. You want another one: use the dots under the text.
- Edge has the engine of Spixi on Windows, Chrome the engine of Spixi on Android.

1. **Windows:** The A52s is on the cable and unlocked. Open a NEW PowerShell window, run this line and leave the window open: ⟨1⟩. Open **Edge** and go to this address: ⟨2⟩.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train11.ps1" -Step welcome
   ```
   ```
   http://localhost:8099/intro.html
   ```
   You should see: The bubble is **blue**, the three signs in it are **white** and whole. Each sign has a **dark badge** with a **golden line**. The moon is **warm** (yellow to orange), higher and to the right of the figure.
   If it is different: A white bubble with red lines: reload the page one time. Still white: stop, an old build.
2. **Windows:** Make the window narrow, then wide. Pull slowly from screen 1 to screen 2, stop in the middle, go on. Look at the screens 2, 3 and 4.
   You should see: The bubble, the signs and the moon stay together. Screens 2 to 4 look as before.
   If it is different: In a wide and low window the top of the moon is cut a little: write it in the note if you do not like it.
   Then: Close the tab.
3. **A52s:** Chrome shows the same page. Tap reload one time, or tap the first dot. Look at screen 1, then swipe slowly to screen 2 and back.
   You should see: The same picture. The golden lines are easy to see on the phone. No jump when you let go.
   If it is different: Chrome shows an error page: tap reload one time. Another browser opened: open the address of step 1 in Chrome.
   Then: Close the tab in Chrome.
4. **Windows:** Look at the three pictures: a low phone and a long language name. In the first one the small arrow of the language button lies on the moon. (the three pictures are on the page). **Your answer for the note: a, b or c**.
   You should see: **(a)** leave it as it is · **(b)** a darker button there, only on low phones · **(c)** the moon a little lower.
   If it is different: (b) and (c) are sketches, not built. The advice is (b): one line.
5. **Windows:** Close the PowerShell window of step 1. Run this line in another one.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train11.ps1" -Step welcome-end
   ```
   You should see: **ended**, and no red text.

Result: Pass / Fail / N/A · note:

## Part 4 · Threads, with the test agent in Ubuntu — about 33 minutes

### T-SET — The test agent says that it knows threads  (agt T-SET)

You need: Windows, A52s, Ubuntu on the PC.
**Careful:** **Do not start** `hermes gateway`.
- The agent is your test node in Ubuntu. It is a contact of both test accounts already.
- `claim` = "I know threads" · `unclaim` = "I do not know them" · `say 1 "…"` = a text in thread 1 · `say 0 "…"` = in the main chat · `answer "…"` = in the thread in which you wrote last

1. **Ubuntu on the PC:** In window 1 start the node, and type the wallet password of the test node when it asks.
   ```
   cd ~/spixi-agent-test/node && dotnet ~/spixi-agent-test/QuIXI/QuIXI/bin/Release/net10.0/QuIXI.dll
   ```
   You should see: The node runs and shows its status.
   If it is different: It does not start: mark N/A on the cards of this part and send the last lines.
2. **Ubuntu on the PC:** Open a second Ubuntu window, window 2. Run this line: it takes the small helper of this walk. The helper talks only to your own node. It sends no IXI and deletes nothing.
   ```
   cp "/mnt/c/Users/Damir/Claude/Projects/Spixi Rework Of Frontend/Claude outputs/_transfer/agtwalk.py" ~/agtwalk.py && wc -c ~/agtwalk.py
   ```
   You should see: **4360** and the name of the file.
   If it is different: Another number, or "No such file": stop and tell the main chat.
3. **Ubuntu on the PC:** Wait until Spixi is open on both devices. In window 2 run this line.
   ```
   python3 ~/agtwalk.py claim
   ```
   You should see: **SAID to 2 contact(s): spixi.agent.1, spixi.agent.threads.1**.
   If it is different: Another number: go on when both test accounts are among them. **STOP**: do what the line says.
4. **Both:** Open the chat of the agent. A question "Show as agent chat" comes, or the chat is a normal one: choose **Show as agent chat**, in the chat or in its chat info. Look at the name at the top of the chat.
   You should see: Behind the name stands a small arrow that points down.
   If it is different: No arrow after 20 seconds: run the claim line one more time.
5. **Both:** Tap the name.
   You should see: A panel **Threads** opens under it, with **Main chat** and **New thread**.
   Then: Tap beside the panel: it closes.

Result: Pass / Fail / N/A · note:

### T-ZERO — Walk zero, Walk one, Walk two: each one can be reached  (agt T-ZERO)

You need: A52s, Ubuntu on the PC.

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
5. **A52s:** Tap **Thread 1**. Write **Answer one** and send it.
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

### T-NEW — A new thread, and the answer comes in the same thread  (agt T-NEW)

You need: Windows, Ubuntu on the PC.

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
4. **Windows:** Make a second new thread, write **Clean the disk**, send it.
   **Ubuntu on the PC:** Wait 5 seconds, then run.
   ```
   python3 ~/agtwalk.py answer "I found 14 GB"
   ```
   You should see: The answer comes under **Clean the disk**, not under **Plan my Tuesday**.
5. **Windows:** Click the title.
   You should see: The newest thread stands under **Main chat**. Each row has its name, its last message and its time. The thread on the page has a light blue ground.
6. **Windows:** Go through the panel with the Tab key, press **Enter** on **Plan my Tuesday**. Press the Tab key one time.
   You should see: The thread opens with its two messages. The frame goes on from the title.
7. **Windows:** Close Spixi, wait 5 seconds, start it with this line. Open the chat of the agent.
   ```
   $d = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64"; Start-Process "$d\Spixi.exe" -WorkingDirectory $d
   ```
   You should see: It opens on **Plan my Tuesday**, the thread that you had open last.

Result: Pass / Fail / N/A · note:

### T-NOTE — A message in a thread that you are not in  (agt T-NOTE)

You need: Windows, A52s, Ubuntu on the PC.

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

### T-OLD — The agent does not know threads any more  (agt T-OLD)

You need: Windows, Ubuntu on the PC.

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
   **Windows:** Click the title.
   You should see: **New thread** is back in the panel.

Result: Pass / Fail / N/A · note:

### T-CLEAR — Delete the history: all threads go  (agt T-CLEAR)

You need: Windows, A52s.
**Careful:** **Never Delete account on a test account.** This card deletes one chat history only.

1. **Windows:** Open the chat info of the agent (the button with the i), press **Delete chat history**.
   You should see: The question says also: **All threads of this chat are deleted.**
   Then: Press **Delete**.
2. **Windows:** Open the chat of the agent, click the name.
   You should see: The main chat is empty. The panel has only **Main chat** and **New thread**.
3. **Windows:** Close Spixi, wait 5 seconds, start it with this line. Look into the panel.
   ```
   $d = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64"; Start-Process "$d\Spixi.exe" -WorkingDirectory $d
   ```
   You should see: The old threads do not come back.
4. **A52s:** In the chat list hold the row of the A52s' chat with **Windows**, choose **Delete chat**.
   You should see: The question says **nothing** about threads.
   Then: Press **Cancel**.

Result: Pass / Fail / N/A · note:

### T-SAME — A normal chat and a bot room are as before  (agt T-SAME)

You need: Windows, A52s.

1. **Both:** Open a chat with a person and look at the name at the top. Tap it.
   You should see: No arrow, no point. The chat info opens, as before.
2. **Both:** Open a bot room, tap its title.
   You should see: The channels open, as before, and one of them opens with a tap.
   If it is different: You have no bot room: N/A for this step.
3. **Both:** Send two messages in each direction between Windows and the A52s, one chat open and one closed.
   You should see: Count, notification, sound and ticks are as before.
   Then: The threads are done. Stop the node in Ubuntu (window 1) if you do not need it.

Result: Pass / Fail / N/A · note:

## Part 5 · The Motorola, your own account — about 15 minutes

### M-FONT — Motorola: the build, then the same chat with the old font and with the font of the phone  (new: the install · look1 M-FONT)

You need: Motorola, Windows.
**Careful:** This is **your own** account and wallet: send **nothing**, no payment, no new contact, never Delete account, never the Seed button in Developer. Open only a chat with **no unread message**: the other person sees that you read it. Only `adb install -r`: never `adb uninstall`, never `pm clear`.
- The font is found one time at the start of Spixi. So after each change you close Spixi and start it again.

1. **Windows:** Take the A52s off the cable. Connect **only** the Motorola and unlock it. Run this line: it puts the same build beside the script, with its commit in the name: ⟨1⟩. Run this line: ⟨2⟩. It asks for the app's own backup first: make it in Spixi, Account › Backup. Then it wants the word YES in capital letters.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train11.ps1" -Step moto-file
   ```
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\moto-update.ps1"
   ```
   You should see: The first line says **ready=True** and a name **Spixi-Dev-….apk**. The second script ends with no red text, and Spixi on the Motorola has your chats.
   If it is different: Red text, or **RESULT=STOPPED**: stop, mark M-FONT and M-LOOK N/A, tell the main chat.
2. **Motorola:** Open **WhatsApp**, open a chat. Look at the letters **a**, **g**, **t** and at the numbers of the time. Take a screenshot. The screenshots are for your own eyes. Do not send one that shows a chat.
   You should see: This is the font of the phone. You compare with it.
3. **Motorola:** Open **Spixi**. Go to **Account** › **Developer**, the card "Release flags (a change acts after a restart)". Switch the last row OFF: **Android: the font of the phone in Spixi**. Close Spixi (swipe it out of the open apps), wait 5 seconds, start it again. Open a chat and take a screenshot.
   You should see: The letters are **not** those of WhatsApp: this is Spixi as it was before.
   If it is different: The row is not there: this is an old build. Stop. No **Developer** in Account: tap the Spixi logo at the top of Chats ten times, fast. Still the letters of WhatsApp: look if the row is OFF, restart the phone and look again. Still the same: mark Fail.
4. **Motorola:** Go to the same row and switch it ON. Close Spixi, wait 5 seconds, start it again. Open the same chat and take a screenshot. Look at the three screenshots one after the other.
   You should see: Spixi has the letters of WhatsApp now. The names in the chat list are a bit bolder than before. This is right: the font of the phone has no middle step.
   If it is different: Spixi looks as in step 3: restart the phone and look again. Still the old font: run this line on Windows (only the Motorola on the cable), copy the result into the note and mark Fail.
   ```
   adb -d logcat -d | Select-String "\[FONT\]|phonefont"
   ```

Result: Pass / Fail / N/A · note:

### M-LOOK — Motorola: the text is there at once, nothing is cut, nothing is covered  (look1 M-START · M-LOOK)

You need: Motorola.
**Careful:** This is **your own** account and wallet: send **nothing**, no payment, no new contact, never Delete account, never the Seed button in Developer. Open only a chat with **no unread message**: the other person sees that you read it. Only `adb install -r`: never `adb uninstall`, never `pm clear`.

1. **Motorola:** The row is ON. Close Spixi and start it again, five times. Each time look at the first moment of the chats, open a chat and look at its first moment.
   You should see: The text is there at once, in the right font. It does not change its letters or its place after it came.
   If it is different: The letters change after a moment, a place stays empty, or one page has the old font until you open it again: write how often of five. One time is no Fail; two or more: Fail.
2. **Motorola:** Look at the list of the chats and at a chat with short and long messages, and at the time at the end of a bubble. Do not type in a chat: the other person sees that you write.
   You should see: No word is cut in the middle of its height. The time does not lie on the text. Long names end with "…".
   If it is different: Take a screenshot and write in the note where it is.
3. **Motorola:** Go to **Wallet**, tap **Send**, choose a contact. Type **1234567** with the keys of Spixi. Look, then go back. Send nothing: never press Confirm & send.
   You should see: The amount is on one line and whole. All keys are in their rows.
   If it is different: Take a screenshot and mark Fail.
4. **Motorola:** Go through **Apps** and **Account**, open **Theme**, **Language** and **Chat appearance**. Look at the titles at the top: is the lower end of a **g** or a **p** cut?
   You should see: Titles, rows and buttons are whole.
   If it is different: The lower end of a letter is cut: write where. It is a small thing that can be mended.
5. **Motorola:** **Your answer for the note: the font of the phone ON or OFF in the store**.
   You should see: **ON** = on each Android phone with a font of its own Spixi has the font of the phone, as WhatsApp · **OFF** = Roboto on each phone, as before.
   If it is different: You are not sure: use the Motorola with it ON for some days, and write "later".

Result: Pass / Fail / N/A · note:

## If you have time — not needed for the merge; about 23 minutes

### KEYS — The keyboard stays in the panel  (agt KEYS · LOOK (step 3))

You need: Windows.

1. **Windows:** In Chats press the Tab key until the button for a **new chat** has a frame. Press **Enter**, then the Tab key about 30 times.
   You should see: The New chat panel opens. The frame goes through the panel and the bar on the left side, never to a chat behind the panel.
2. **Windows:** Go with the Tab key to the back arrow of the panel. Press **Enter**, then the Tab key one time.
   You should see: The panel closes, the frame is on the new chat button again and goes on from there.
3. **Windows:** Do the same with **Contacts**, and in Wallet with **Send**.
   You should see: The same: in, around, and back.
4. **Windows:** Account › About, open **Terms of Use**. Press the Tab key until the text has a frame, then the arrow key down and **Page Down**.
   You should see: The text goes up.
   Then: Press **Escape**: it closes.
5. **Windows:** In a chat send yourself a very long link: any link with 40 times **/abcdefghij** behind it. Click it in the message.
   You should see: Spixi asks first. Both buttons are in view, the text above them scrolls.
   Then: Press **Cancel**.
6. **Windows:** Move the mouse, without a click, over **Advanced** in Account › Backup and over **Learn how** in Apps › Add app.
   You should see: A soft grey comes behind each one and goes with the mouse. No text and no button moves.

Result: Pass / Fail / N/A · note:

### WALLET — The wallet and the Chats list: search by address, a large amount, a payment row, groups  (agt WALLET (steps 1, 2) · LIST (steps 3, 4))

You need: Windows, A52s.

1. **Windows:** Copy the address of a contact that sent you a payment one time. Paste it in **Search transactions** in Wallet.
   You should see: The payments with this contact stay in the list.
   If it is different: The list is empty: mark Fail.
   Then: Empty the search field.
2. **Windows:** Press **Send**, choose a contact, type **1234567.12345678**. Make the window as narrow as it goes, and wide again. Send nothing: never press Confirm & send.
   You should see: You see every digit in both widths, they are never cut.
   Then: Go back with the arrow.
3. **Both:** Look at a chat in the list whose last message is a payment.
   You should see: No clock and no tick on this row.
   If it is different: No such row: go on.
4. **Windows:** Open the chat info of a contact with whom you have **no** group together, then of one with whom you have a group.
   You should see: The first page has no part about groups, and nothing jumps when it opens. The second one has the group, as before.

Result: Pass / Fail / N/A · note:

### CALL — A call with a long name  (agt CALL (steps 1 to 3))

You need: Windows, A52s.

1. **A52s:** Open the contact Windows and give it a nickname: **Ana Maria** ten times.
   You should see: The name is saved.
2. **Windows:** Call the A52s.
   You should see: On the A52s the name has two lines and three points. **Accept** and **Decline** are whole.
3. **A52s:** Turn the phone on its side while it rings (auto-rotate is on).
   You should see: Both buttons are whole in this position too.
   If it is different: Spixi does not turn: write N/A in the note.
   Then: Press **Accept**, wait 5 seconds, end the call, take the old nickname back.

Result: Pass / Fail / N/A · note:

### M-PICK — Motorola: another font in the settings of the phone  (look1 M-PICK)

You need: Motorola.
**Careful:** This is **your own** account and wallet: send **nothing**, no payment, no new contact, never Delete account, never the Seed button in Developer. Open only a chat with **no unread message**: the other person sees that you read it. Only `adb install -r`: never `adb uninstall`, never `pm clear`.

1. **Motorola:** Open the **Settings** of the phone and search for **Font**. Write down the name of your font. Pick one that looks very different. Close Spixi, wait 5 seconds, start it again.
   You should see: Spixi has the new font too.
   If it is different: Spixi has the font from before: restart the phone and look again. Spixi has the plain Android font (Roboto): write the name of the font in the note. This is allowed: the phone gave no file that Spixi may take.
2. **Motorola:** Pick your own font again. Close Spixi, wait 5 seconds, start it again.
   You should see: Phone and Spixi are as before this card.

Result: Pass / Fail / N/A · note:

## Later, on the iPhone and the Mac — not today

### I-PAGES — The pages on Apple  (agt I-PAGES)

You need: iPhone.

1. **iPhone:** Add a contact: **Send request**.
   You should see: The Chats list opens, with **request sent**. A swipe back does not open Contacts again.
2. **iPhone:** Turn VoiceOver on, open a chat, and let the other side send two messages.
   You should see: Each is said one time.
   Then: Turn VoiceOver off.
3. **iPhone:** Look at a chat in the dark theme, at a quote, and at **Copy** on a code block.
   You should see: As on Android.

Result: Pass / Fail / N/A · note:

### I-THREADS — Threads on Apple  (agt I-THREADS)

You need: iPhone, Mac, Ubuntu on the PC.
- The iPhone and the Mac are contacts of the test agent, and `claim` ran.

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

## Which card of a batch is in which card here

| Before | Now |
|---|---|
| agt BUILD | S-WIN (steps 3 to 7) · S-AND (steps 1 to 3) |
| agt KEYS | KEYS, in the spare part; a short look stays in S-WIN (step 7) |
| agt LOOK | LOOK (steps 1, 2, 4) · S-AND step 5 (step 5) · KEYS step 6 (step 3) |
| agt WALLET | SIGNS (steps 3 to 5) · WALLET in the spare part (steps 1, 2) |
| agt LIST | SIGNS (steps 1, 2) · WALLET in the spare part (steps 3, 4) |
| agt CALL | SIGNS step 6 (step 4) · CALL in the spare part (steps 1 to 3) |
| agt TALK | TALK |
| agt T-SET, T-ZERO, T-NEW, T-NOTE, T-OLD, T-CLEAR, T-SAME, T-LATE | the same cards |
| agt I-PAGES, I-THREADS | the same cards, later |
| look1 M-FONT | M-FONT, with the install before it |
| look1 M-START, M-LOOK | M-LOOK |
| look1 A-SAME | S-AND (step 4) |
| look1 M-PICK | M-PICK, in the spare part |
| look1 WELCOME | WELCOME; the long line is a step of the script now |

## What moved into the spare part, and why

| Card | Why the merge does not need it |
|---|---|
| KEYS | the Tab key in every panel, 60 steps on two sizes, was measured in a browser with the built pages; pins hold the hovers |
| WALLET | the search, the digits of a large amount and the two rows are page work with pins; the amount was measured from 320 px |
| CALL | the two buttons with a name of 400 characters were measured in seven window sizes, on its side too; the camera, which only a phone can show, stays in SIGNS |
| M-PICK | it changes a setting of your own phone, and M-FONT shows the same path with the font that you have |

What each thread card proves (the nine conditions): the table at the end of `docs/walk-agt.md`.
