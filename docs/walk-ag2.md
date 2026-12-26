# Walk — ag2: no "edited" on a growing answer, with the six open cards of ag1

The same cards are the page "Spixi walk — ag2" (https://claude.ai/artifact/EjVBmbB3YduMsnJjsCu5oW; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

The branch is **`work/ag2`**. It holds everything of `work/ag1`, so one build is enough for both. New: in an agent chat an answer that grows shows no "edited". Every other chat stays as it is. **The new formatting (titles, lists, tables) is not in this build:** the signs # and | stand there as text, as today. Both builds are new.

The cards X-BUILD to X-PHONE are the six open cards of `ag1`: X-BUILD with the branch of this build, the other five word for word, with one line more that names the build. A Pass here also counts for `ag1`. The cards E-… are new.

Your test accounts and their data stay (L149): **never** Delete account on a test account, never `adb uninstall`, never `pm clear`; on the A52s every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. **No card sends IXI.**

★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. After a close, **wait 5 seconds** before the next start. The label texts are the English ones. A matter of taste is a note, not a Fail.

Do each numbered step and compare it with the line "You should see". Then mark the card. At the end press **Copy results** and paste them in the main chat. Do the cards in this order.

## Window 1 and window 2 (the cards name them)

The agent is your QuIXI node in WSL. It is a contact in Spixi on Windows and on the A52s since the walk of `ag1`. **Window 1** is an Ubuntu window in which the node runs. Where a card says "W-ASK step 1", it means this: open Ubuntu, run this line, and type the wallet password of the test node when it asks. Do not start `hermes gateway`.

```
cd ~/spixi-agent-test/node && dotnet ~/spixi-agent-test/QuIXI/QuIXI/bin/Release/net10.0/QuIXI.dll
```

You should see: the node runs and shows its status. It does not start: put its last lines in the note of X-ROW and mark every card but X-BUILD N/A. **Window 2** is a second Ubuntu window; the other lines for the agent run there.

## The build

### X-BUILD — The new build of work/ag2 on Windows and on the A52s  (`set-up` · switch: none)

1. Close Visual Studio and Spixi. Run this line.
   ```
   cd "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git switch work/ag2; git pull --ff-only; "same=" + ((git rev-parse HEAD) -eq (git rev-parse origin/work/ag2)) + $(if (Select-String -Path "Spixi\Resources\Raw\html\chat.html" -Pattern "isSent || !agentChat.on" -SimpleMatch -Quiet) { " build=NEW" } else { " build=OLD" })
   ```
   You should see: No error, and **same=True build=NEW**.
2. Run this line. It wipes the build folders.
   ```
   $r = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { "NOT wiped" } else { "wiped" }
   ```
   You should see: **wiped**. NOT wiped: close every Spixi and Visual Studio window and run it again.
3. The A52s is unlocked and on USB (run `use-a52s.ps1` first, as always). Run this line. It builds and installs the phone build over the old one; it takes several minutes.
   ```
   cd "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $f = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\ag2-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; if ($LASTEXITCODE -eq 0) { adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk }
   ```
   You should see: **exit=0** and **Success**. Open Spixi on the phone: your chats are there.
4. Open SPIXI.sln, the **Debug** configuration, the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your Windows test account and your chats.
5. In Visual Studio look at the branch name (bottom right).
   You should see: **work/ag2**.

Result: Pass / Fail / N/A · note:

## The open cards of ag1

### X-ROW — Windows: the row stands only at an agent  (`ag1` · switch: AgentLook ON)

**The build:** the one of X-BUILD (its step 1 said build=NEW, and Spixi was started after it).

1. Open the chat info of a person, then of a group.
   You should see: No row **Show as agent chat** at the person and none at the group.
2. In window 2 run this line. It takes the new helper file and says once more "I am an agent".
   ```
   cp /mnt/c/Users/*/Claude/Projects/"Spixi Rework Of Frontend/Claude outputs"/_transfer/agentwalk.py ~/ && python3 ~/agentwalk.py claim win
   ```
   You should see: **CLAIM SENT to win**.
3. Open the chat of the agent and its chat info.
   You should see: The row **Show as agent chat** is there. Is the question in the chat: click **Show as agent chat** on it. Is the switch off: click it on. Leave it on.

Result: Pass / Fail / N/A · note:

### X-GONE — Windows: the agent does not say it any more  (`ag1` · switch: AgentLook ON)

**The build:** the one of X-BUILD (its step 1 said build=NEW, and Spixi was started after it).

1. In window 2 run this line. The agent takes its word back. Wait 10 seconds.
   ```
   python3 ~/agentwalk.py unclaim win
   ```
   You should see: **CLAIM TAKEN BACK at win**. The chat stays an agent chat, and the row in the chat info is there and on.
2. Click the switch off.
   You should see: The chat is a normal chat, and the row goes away: this contact does not say it is an agent.
3. In window 2 run this line and wait 10 seconds. Open the chat info again.
   ```
   python3 ~/agentwalk.py claim win
   ```
   You should see: The row is back and off. No question comes in the chat. Click the switch on for the next cards.

Result: Pass / Fail / N/A · note:

### X-OFFLINE — Windows: "Offline" comes sooner  (`ag1` · switch: AgentLook ON)

**The build:** the one of X-BUILD (its step 1 said build=NEW, and Spixi was started after it).

1. Spixi is open for at least 3 minutes, and the row of the agent in the chat list has no label. In window 1 stop the node with Ctrl+C and look at the time.
   You should see: After about 1 to 3 minutes the label **Offline** stands before the last message in the row of the agent. At the top of its chat: **Offline, last seen …**. (It can go away and come back one time: note it, no Fail.)
2. Start the node again in window 1 (W-ASK step 1) and wait up to 3 minutes.
   You should see: The label goes away by itself.

Result: Pass / Fail / N/A · note:

### X-CALM — Windows: calm colours on the default, your colours stay  (`ag1` · switch: AgentLook ON)

**The build:** the one of X-BUILD (its step 1 said build=NEW, and Spixi was started after it).

1. Account › Chat appearance: take the first canvas (**Mist**) and the bubble colour **Auto**. In window 2 run this line. Then open the chat of the agent, write one message with a link (for example **Look at https://example.org**), and reply to the answer of the agent.
   ```
   python3 ~/agentwalk.py send win "First answer. This text is long on purpose, so that you see how an answer of the agent stands on the new canvas."
   ```
   You should see: The canvas is nearly white. Your own messages are pale blue with dark text. The answers of the agent stand on a soft grey. The plus and the microphone (or Send) stay Spixi blue.
2. Look at the link, the quote in your reply, the time and the ticks. Put a reaction on your message. Send a small file and look at it. Then take the other theme (Light / Dark) and look again.
   You should see: Everything reads well on both themes. In dark: a nearly black canvas and your messages in deep blue with light text.
3. Open a chat with a person.
   You should see: As before: your messages are strong blue with white text, and your pattern is there.
4. In Chat appearance take another canvas, for example **Ocean**. Open the chat of the agent. Then take **Mist** again with a bubble colour, for example **Violet**, and look again.
   You should see: Both times the agent chat keeps the colours that you picked: your messages are strong with white text, not pale. At the end put your own values back.

Result: Pass / Fail / N/A · note:

### X-PHONE — A52s: the row, "Offline" and the calm colours  (`ag1` · switch: AgentLook ON)

**The build:** the one of X-BUILD (its step 1 said build=NEW, and Spixi was started after it).

1. Open the chat info of a person.
   You should see: No row **Show as agent chat**.
2. In window 2 run this line. On the phone open the chat of the agent. (The question comes: tap **Show as agent chat**. No question: turn the switch in the chat info on.)
   ```
   python3 ~/agentwalk.py claim phone
   ```
   You should see: The row **Show as agent chat** is in the chat info of the agent, and the chat is an agent chat.
3. Account › Chat appearance: the canvas **Mist** and the bubble colour **Auto**. In window 2 run this line, and answer it on the phone with one message. Look at the chat of the agent in Light and in Dark. Then take a coloured canvas and look again. Put your values back.
   ```
   python3 ~/agentwalk.py send phone "First answer on the phone."
   ```
   You should see: Calm colours on Mist with Auto; your own colours on the other canvas.
4. Keep the chat list open with the screen on for 3 minutes. Then stop the node in window 1 with Ctrl+C and look at the row of the agent, with the screen on.
   You should see: **Offline** comes after about 1 to 3 minutes. Start the node again: it goes away within 3 minutes.

Result: Pass / Fail / N/A · note:

## The new cards of ag2

### E-GROW — Windows: an answer that grows never says "edited"  (`ag2` · switch: AgentLook ON)

**The build:** the one of X-BUILD (its step 1 said build=NEW, and Spixi was started after it).

1. Open the chat of the agent at its end; it is an agent chat (its chat info: **Show as agent chat** is on). In window 2 run this line. The first time it asks for the last 6 characters of Account › My address in Spixi on Windows. The answer grows for about 25 seconds. Do nothing in Spixi.
   ```
   cp /mnt/c/Users/*/Claude/Projects/"Spixi Rework Of Frontend"/Spixi/scripts/device/agentgrow.py ~/ && python3 ~/agentgrow.py win
   ```
   You should see: One answer of 23 lines grows and the chat stays at its end. At the end window 2 says **SENT the answer to win** and the answer ends with **The end.**
2. Look at the time below this answer, during the growing and after it.
   You should see: Only the time. The word "edited" is not there.

Result: Pass / Fail / N/A · note:

### E-OTHER — Windows: every other text keeps "edited"  (`ag2` · switch: AgentLook ON)

**The build:** the one of X-BUILD (its step 1 said build=NEW, and Spixi was started after it).

1. In the same chat send a text of your own, for example **one**. Then edit it to **two** (right-click it, **Edit**).
   You should see: Your own message says **edited**.
2. In the chat info of the agent turn **Show as agent chat** off and go back to the chat.
   You should see: The answer that grew says **edited** now, as in every chat.
3. Turn **Show as agent chat** on again and go back to the chat.
   You should see: The word is gone from the answer. Your own message still says **edited**.

Result: Pass / Fail / N/A · note:

### E-PHONE — A52s: an answer that grows  (`ag2` · switch: AgentLook ON)

**The build:** the one of X-BUILD (its step 1 said build=NEW, and Spixi was started after it).

1. Open the chat of the agent on the phone; it is an agent chat. In window 2 run this line. The first time it asks for the last 6 characters of Account › My address on the phone.
   ```
   cp /mnt/c/Users/*/Claude/Projects/"Spixi Rework Of Frontend"/Spixi/scripts/device/agentgrow.py ~/ && python3 ~/agentgrow.py phone
   ```
   You should see: The answer grows, the chat stays at its end, and no "edited" stands beside its time.

Result: Pass / Fail / N/A · note:
