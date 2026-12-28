# Walk — ag4 ("working" and Stop in an agent chat)

**NOT YET: this needs a build that has `work/ag4`.** The main chat tells you when it is there and gives you the lines for the build. These cards have no page of their own: the page of the next join takes them.

- Only TEST accounts: never your own account.
- **Never Delete account on a test account**, never `adb uninstall`, never `pm clear`, never "Force stop".
- **No card sends IXI.**
- Spixi is set to **English** on both devices.
- 7 cards, about 34 minutes. One more card only when your real Hermes is at hand.
- The test agent is the script `ag4walk.py` with your test node in Ubuntu. It has no model and no key. You write to it in Spixi; what you write decides what it does: **long**, **quiet**, **lost**, **label**, or any other word.
- **The chat of the agent** = the chat with your test node, with the robot head on the picture.

## 1 · AGENT — The agent runs  (Windows + A52s, about 6 minutes)

You need: the new build on both devices (the lines come from the main chat).

1. **Ubuntu, window 1:** Start the test node, as for the walk of the threads. Type its wallet password when it asks.
   ```
   cd ~/spixi-agent-test/node && dotnet ~/spixi-agent-test/QuIXI/QuIXI/bin/Release/net10.0/QuIXI.dll
   ```
   You should see: The node shows its status.
   If it is different: It does not start: stop and send the last lines to the main chat.
2. **Ubuntu, window 2:** Start the agent. Leave this window open for the whole walk.
   ```
   cp "/mnt/c/Users/Damir/Claude/Projects/Spixi Rework Of Frontend/Claude outputs/_transfer/ag4walk.py" ~/ && python3 ~/ag4walk.py
   ```
   You should see: **READY** and the number of contacts.
   If it is different: A line with **STOP** says what to do. Do it and start this line again.
3. **Windows:** Open the chat of the agent. If it asks **Show this as an agent chat?**, read the text and press **Show as agent chat**.
   You should see: Window 2 has a new line with **"mode"** and **"on":true**.
   If it is different: No such line: go to Chats, wait 15 seconds, open the chat again. Still none: mark Fail and stop the walk.
4. **A52s:** Do step 3 on the phone.
   You should see: One more line with **"mode"** in window 2.

Result: Pass / Fail / N/A · note:

## 2 · WORK — "Working" in the chat and in the list  (Windows + A52s, about 5 minutes)

1. **Windows:** In the chat of the agent write **hello** and send it. Look at the end of the chat.
   You should see: **Working · terminal** with three moving dots, after some seconds **Working · read_file**. After about 6 seconds the answer **Finished: hello**, and the line is gone.
2. **Windows:** Write **long**, send it, and go at once to the list of the chats (make the window narrow, or look at the list on the left side).
   You should see: The row of the agent says **Working: terminal**, then other words. The last message is not there while it works.
3. **Windows:** Open the chat again and write a few words in the field, but do not send them. Look at the list again.
   You should see: The row still says **Working: …**, not **Draft**.
   Then: Empty the field. Wait until the agent has answered: the row shows the answer.
4. **A52s:** Do steps 1 and 2 on the phone.
   You should see: The same. The line does not jump and does not cover a message.

Result: Pass / Fail / N/A · note:

## 3 · STOP — The round button stops the agent  (Windows + A52s, about 5 minutes)

1. **Windows:** Write **long** and send it. Wait 2 seconds and look at the round button beside the field.
   You should see: It has a small square in it: this is **Stop**.
2. **Windows:** Type one letter in the field, then take it away.
   You should see: With the letter the button is Send again, without it Stop is back.
3. **Windows:** Press **Stop**.
   You should see: **Stopping…** for a moment, then **Stopped** behind your message. No answer comes. The button is the microphone or Send, as always.
   If it is different: **Finished: long** comes after 40 seconds: mark Fail.
4. **Windows:** Write **hello** and send it.
   You should see: The agent works and answers. **Stopped** stays where it was, above your new message.
5. **A52s:** Do steps 1 and 3 on the phone. Press Send quickly two times when you send **long**.
   You should see: The second tap does not stop the agent. **Stop** works when you press it later.

Result: Pass / Fail / N/A · note:

## 4 · QUIET — The agent does not answer the Stop  (Windows, about 5 minutes)

1. **Windows:** Write **quiet** and send it. Wait 2 seconds and press **Stop**. Write **second** and send it at once.
   You should see: **second** stands in the chat. Window 2 says **(it does not answer this Stop)**, and **no** line about **second** yet.
2. **Windows:** Wait 6 seconds.
   You should see: **The agent did not respond to Stop.** In window 2 the line **message in the main chat: second** comes now.
   If it is different: **second** never comes in window 2: mark Fail.
3. **Windows:** Wait until **Finished: quiet** is there. Write **quiet** again, send it, wait 2 seconds, press **Stop**, write **third**, send it, and close Spixi at once, in less than 5 seconds.
   You should see: Window 2 has no line about **third**.
   If it is different: The line is there already: you were too slow. Do this step again one time.
4. **Windows:** Start Spixi again and unlock it. Wait one minute.
   You should see: Window 2 has the line about **third**, one time. The line **The agent did not respond…** in the chat is gone after the start: that is right.

Result: Pass / Fail / N/A · note:

## 5 · THREADS — Two threads work, one is stopped  (Windows + A52s, about 6 minutes)

1. **Windows:** In the chat of the agent press the title, then **New thread**. Write **long** and send it.
   You should see: **Working · …** in this thread.
2. **Windows:** Press the title and go to the **Main chat**.
   You should see: No **Working** here, and no **Stop**.
3. **Windows:** Write **long** here too and send it. Wait 2 seconds and press **Stop**.
   You should see: **Stopped** in the main chat only. In window 2 the stop has **"t":0**.
4. **Windows:** Go back to the new thread.
   You should see: No **Stopped** here. It still works, and **Finished: long** comes at the end. (Were you slow? Then the answer is there already.)
5. **A52s:** Do steps 1 to 4 on the phone.
   You should see: The same.

Result: Pass / Fail / N/A · note:

## 6 · LOST — A long name, and an agent that says nothing more  (A52s, about 4 minutes)

1. **A52s:** Write **label** and send it.
   You should see: One line: Working, a point, then the words `<b>bold</b> and much too…` with the signs `<` and `>`, cut with three points. No word is in thick letters.
2. **A52s:** After the answer write **lost** and send it. Wait 40 seconds and leave the chat open.
   You should see: **Working · terminal**, and after about 30 seconds the line and the **Stop** button go away. No answer comes.
3. **A52s:** Turn on TalkBack. Go to the chat, write **hello** and send it. Do not touch the phone while it works.
   You should see: It says **Working** one time, not again and again, and then reads the answer. (With TalkBack on, the round button has the name **Stop**.)
   Then: Turn TalkBack off.

Result: Pass / Fail / N/A · note:

## 7 · OFF — Without the agent chat  (Windows, about 3 minutes)

1. **Windows:** In this chat press the button with the **i** at the top. Read the words under **Show as agent chat** and turn it off.
   You should see: The words say that you can see when the agent works and stop it. Window 2 has a line with **"on":false**.
2. **Windows:** In the chat write **hello** and send it.
   You should see: No **Working** in the chat and none in the list. The answer comes.
3. **Windows:** Turn **Show as agent chat** on again.
   You should see: **"on":true** in window 2.
   Then: In window 2 press **Ctrl+C**.

Result: Pass / Fail / N/A · note:

## If your real Hermes is at hand · HERMES — The real agent  (Windows, about 5 minutes)

You need: Hermes with the three patches of `plug1` in the plugin. Stop `ag4walk.py` first. This card sends real questions to your model.

1. **Windows:** Open the chat of the agent and ask something that needs a tool, for example: **Which files are in your folder? Count them.**
   You should see: **Working**, then **Working · terminal** or another tool, then the answer.
2. **Windows:** Ask for something long, for example: **Write 40 lines about the sea.** Press **Stop** after 3 seconds.
   You should see: **Stopping…**, then **Stopped**, usually in less than 2 seconds. No half answer.
3. **Windows:** Ask a short question.
   You should see: A normal answer.

Result: Pass / Fail / N/A · note:
