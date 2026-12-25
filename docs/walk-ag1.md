# Walk — ag1: agent chats, batch 1

The same cards are the page "Spixi walk — ag1" (https://claude.ai/artifact/HxEdCZFrtGmu1aQmL5UXpF; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

The branch is **`work/ag1`**. New: the chat with your own agent can be an "agent chat". A contact that says it is an agent makes ONE question in the chat; a switch in the chat info of such a contact does the same by hand. An agent chat has soft bubbles, no background pattern, a robot head in the place of the green dot, the label **Offline**, and the filter **Agents** in the chat list. Every other chat stays as it is. C# changed, so both builds are new. Not in this build: threads, steps, documents, Stop, Approve (the question names steps and documents: they come with later batches).

Your test accounts and their data stay (L149): **never** Delete account on a test account, never `adb uninstall`, never `pm clear`; on the A52s every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. **No card sends IXI.** Two cards of other work ride along: the empty page store (W-GATE, A-GATE) and the two channels of one agent (TW-1).

★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. After a close, **wait 5 seconds** before the next start. The label texts are the English ones. A matter of taste is a note, not a Fail.

Do each numbered step and compare it with the line "You should see". Then mark the card. At the end press **Copy results** and paste them in the main chat. Do the cards in this order: the agent must run from W-ASK to TW-1.

## The new build (2026-12-25): six cards

These six cards are all that is new. Your marks on the older cards below stay; do not do them again. New: **Show as agent chat** stands only at a contact that says it is an agent · **Offline** comes sooner · an agent chat has calm colours when you use the default canvas and bubble colour. Windows first, then the A52s. The node of the agent runs in window 1 (W-ASK step 1).

### X-BUILD — The new build of work/ag1 on Windows and on the A52s  (`set-up` · switch: none)

1. Close Visual Studio and Spixi. Run this line.
   ```
   cd "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git switch work/ag1; git pull --ff-only; "same=" + ((git rev-parse HEAD) -eq (git rev-parse origin/work/ag1)) + " calm=" + (Select-String -Path "Spixi\Resources\Raw\html\spixi.agent.css" -Pattern "FBFCFD" -Quiet)
   ```
   You should see: No error, and **same=True calm=True**.
2. Run this line. It wipes the build folders.
   ```
   $r = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { "NOT wiped" } else { "wiped" }
   ```
   You should see: **wiped**. NOT wiped: close every Spixi and Visual Studio window and run it again.
3. The A52s is unlocked and on USB (run `use-a52s.ps1` first, as always). Run this line. It builds and installs the phone build over the old one; it takes several minutes.
   ```
   cd "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $f = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\ag1-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; if ($LASTEXITCODE -eq 0) { adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk }
   ```
   You should see: **exit=0** and **Success**. Open Spixi on the phone: your chats are there.
4. Open SPIXI.sln, the **Debug** configuration, the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your Windows test account and your chats.

Result: Pass / Fail / N/A · note:

### X-ROW — Windows: the row stands only at an agent  (`ag1` · switch: AgentLook ON)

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

1. Spixi is open for at least 3 minutes, and the row of the agent in the chat list has no label. In window 1 stop the node with Ctrl+C and look at the time.
   You should see: After about 1 to 3 minutes the label **Offline** stands before the last message in the row of the agent. At the top of its chat: **Offline, last seen …**. (It can go away and come back one time: note it, no Fail.)
2. Start the node again in window 1 (W-ASK step 1) and wait up to 3 minutes.
   You should see: The label goes away by itself.

Result: Pass / Fail / N/A · note:

### X-CALM — Windows: calm colours on the default, your colours stay  (`ag1` · switch: AgentLook ON)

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

## Windows

### S-BUILD — The branch work/ag1, a copy of your data, wipe, build for Windows  (`set-up` · switch: none)

1. Close Visual Studio and Spixi. Run this line. It copies your Spixi data folder and the page stores (the copy stays on this PC).
   ```
   $s = "$env:LOCALAPPDATA\Spixi\WebView2"; $d = Get-Date -Format yyyyMMdd-HHmm; Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" "$env:USERPROFILE\Documents\Spixi-copy-ag1-$d"; if (Test-Path $s) { Copy-Item -Recurse $s "$env:USERPROFILE\Documents\Spixi-webview2-copy-ag1-$d" }; Test-Path "$env:USERPROFILE\Documents\Spixi-copy-ag1-$d"
   ```
   You should see: **True**.
2. Run this line (a changed `SPIXI.sln` in the list is known and no problem; any other changed file: stop and ask in the main chat).
   ```
   cd "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -s; git fetch origin; git switch work/ag1; git pull --ff-only; "same=" + ((git rev-parse HEAD) -eq (git rev-parse origin/work/ag1)) + " agent=" + (Test-Path "Spixi\Resources\Raw\html\spixi.agent.css")
   ```
   You should see: **Switched to branch 'work/ag1'** (or a new branch that tracks it), no error, and **same=True agent=True**.
3. Run this line. It wipes the two build folders.
   ```
   $r = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { "NOT wiped" } else { "wiped" }
   ```
   You should see: **wiped**. NOT wiped: close every Spixi and Visual Studio window and run it again.
4. Open SPIXI.sln, the **Debug** configuration, the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your Windows test account. A build error: paste it in the main chat.
5. Open Account › Developer and look at the end of the card "Release flags (a change acts after a restart)". (No Developer row in Account: turn Developer mode on as in earlier walks.)
   You should see: The last row begins with **Agent chats: the question, the look, the mark** and is ON. Only this build has it.

Result: Pass / Fail / N/A · note:

### W-ASK — The question comes one time  (`ag1` · switch: AgentLook ON)

The agent is your QuIXI node in WSL (`~/spixi-agent-test/node`, port 8001). Do not start `hermes gateway`.

1. Open Ubuntu (window 1) and start the node. Type the wallet password of the test node when it asks.
   ```
   cd ~/spixi-agent-test/node && dotnet ~/spixi-agent-test/QuIXI/QuIXI/bin/Release/net10.0/QuIXI.dll
   ```
   You should see: The node runs and shows its status. It does not start: put the last lines in the note. Then do only W-OTHER, W-GATE, A-BUILD, A-MOMENT and A-GATE, and mark the other cards N/A.
2. Open a second Ubuntu window (window 2) and run this line.
   ```
   cp /mnt/c/Users/*/Claude/Projects/"Spixi Rework Of Frontend/Claude outputs"/_transfer/agentwalk.py ~/ && python3 ~/agentwalk.py qr
   ```
   You should see: A QR code and "The address of the agent:" with the address under it. ("The node is not ready": do what the line says.)
3. In Spixi on Windows: Contacts › Add contact. Paste the address of the agent and send the request. (Is the agent in your contacts already? Go to step 4.)
   You should see: A contact with a request that waits.
4. In Spixi open Account › My address. In window 2 run this line and type the last 6 characters that Spixi shows.
   ```
   python3 ~/agentwalk.py accept win
   ```
   You should see: **ACCEPTED** (or ALREADY CONNECTED). A line that begins with STOP: do what it says; after three times mark N/A.
5. Open the chat with the agent on Windows and leave it open. In window 2 run this line. It sends one normal message.
   ```
   python3 ~/agentwalk.py send win "Hello from the agent"
   ```
   You should see: The message in a normal received bubble. No question.
6. In window 2 run this line. The agent now says "I am an agent".
   ```
   python3 ~/agentwalk.py claim win
   ```
   You should see: **CLAIM SENT to win** (a line that begins with ERROR: put it in the note and mark W-LOOK, W-LIST, W-REMOVE and W-OFF N/A). Within about 10 seconds ONE card stands at the end of the chat: "(name) says it is an agent", the text "Show this as an agent chat? …", and two buttons. The name is the one at the top of the chat.
7. Click **Keep as normal chat**.
   You should see: The card goes. The chat looks as before.
8. Go to another chat and back. Then close Spixi, wait 5 seconds, press **Ctrl+F5** and open the chat of the agent again. In window 2 run the line of step 6 again.
   You should see: The card does not come again.

Result: Pass / Fail / N/A · note:

### W-LOOK — The switch by hand: the look, no pattern, the mark, the label  (`ag1` · switch: AgentLook ON)

1. In the chat of the agent open the chat info (the circle with the i at the top right).
   You should see: A row **Show as agent chat** with the text "Changes how this chat looks and shows steps, documents and questions." and a switch that is off.
2. Click the switch.
   You should see: The switch is on. The picture has a small robot head and no green dot. Under the name: **Agent · Online** (or "Agent · last seen …").
3. Look at the chat beside it (or go back to the chat).
   You should see: The answers of the agent are soft, wide bubbles over the whole width of the chat. Your own messages look as before (pale blue on the canvas Mist with the bubble colour Auto). There is NO background pattern. At the top the robot head stands in the place of the green dot.
4. In window 2 run this line. Then write **Answer one** in Spixi and send it.
   ```
   python3 ~/agentwalk.py send win "First line of an answer. This text is long on purpose, so that you see how a longer answer of the agent stands in the chat and how it wraps." && python3 ~/agentwalk.py send win "Second answer, right after the first."
   ```
   You should see: Two soft bubbles close together, then your own message in its bubble.
5. Right-click (or long-press) an answer: the menu opens. Give a reaction. Reply to it. Then click the quote in your reply.
   You should see: The menu, the reaction and the reply work as in every chat. The click goes to the answer, and the whole soft bubble lights up for a moment.
6. Account › Chat appearance: take each of the seven canvases one time and open the chat of the agent. Do the same with the other theme (Light / Dark). Then put your own values back.
   You should see: The text reads well on each canvas. There is no pattern in this chat. In Chat appearance your own background pick did not change.
7. In the chat info click the switch off, then on again. Leave it ON for the next cards.
   You should see: Off: the normal look, your pattern and the green dot are back. On: the agent look again. No question comes.

Result: Pass / Fail / N/A · note:

### W-LIST — The chat list: the mark, the filter "Agents", the label "Offline"  (`ag1` · switch: AgentLook ON)

1. Look at the chat list.
   You should see: The row of the agent has the robot head on the picture, also when the agent is online. The last filter over the list is **Agents**.
2. Click **Agents**.
   You should see: Only the chat of the agent.
3. Leave the filter on. In the chat info of the agent switch **Show as agent chat** off.
   You should see: The filter **Agents** goes away and the list shows **All** again. The green dot is back on the row (when the agent is online).
4. Switch it on again.
   You should see: The robot head and the filter **Agents** are back.
5. In window 1 stop the node with Ctrl+C. Leave Spixi open for 7 minutes and look at the row now and then.
   You should see: After about 1 to 3 minutes the label **Offline** stands before the last message in the row of the agent. It does not blink. At the top of its chat: **Offline, last seen …**.
6. Start the node again in window 1 (the line of W-ASK step 1) and wait up to 3 minutes.
   You should see: The label **Offline** goes away by itself.

Result: Pass / Fail / N/A · note:

### W-OTHER — A normal chat, a group and the drawings of the sheets  (`ag1` · switch: AgentLook ON)

1. Open a chat with a person, then a group.
   You should see: Both look as before: the normal bubbles, your background pattern, the green dot of a person who is online.
2. Open the chat info of the person, then of the group.
   You should see: The person and the group have no row **Show as agent chat**: only a contact that says it is an agent has it.
3. Account › Developer › **Reset moment sheets**. Close Spixi, wait 5 seconds, press **Ctrl+F5**. Is a tip or a card on the chat list: close it, reset and start again. Open the chat with the person. Click + (attach) › **Pay**, type 0.01 and click **Review**.
   You should see: The sheet **Before you pay** comes first. Look at its drawing at the moment when the sheet opens: its parts pop in one after the other, in about one second, and then it stands still (that is right). Fail = the drawing is there at once, with no movement. (The sheet "You received your first IXI" can come at the start: click **Later** and go on, no reset.) No sheet came: a tip or another card was on the chat list; close it and do this step again from **Reset moment sheets**. You missed the movement: do the same. This account has less than 0.02 IXI: mark N/A. (Windows animations are on.)
4. Close the sheet and the payment. **Do not send.**
   You should see: No payment in the chat.

Result: Pass / Fail / N/A · note:

### W-REMOVE — The choice leaves with the contact  (`ag1` · switch: AgentLook ON)

1. The chat of the agent is an agent chat. In its chat info: **Remove contact**, and confirm.
   You should see: The contact and its chat are gone. The filter **Agents** is gone (when this was your only agent chat).
2. Add the agent again (W-ASK step 3). In window 2 run the line of W-ASK step 4 (accept win).
   You should see: ACCEPTED or ALREADY CONNECTED. The request does not come through after 3 minutes: mark N/A and write it in the note.
3. Open the new chat of the agent.
   You should see: A NORMAL chat: the normal look, the green dot, and in the chat info no row **Show as agent chat** (the new contact does not say yet that it is an agent).
4. In window 2 run the line of W-ASK step 6 (claim win). Now click **Show as agent chat** on the card.
   You should see: The question comes, because this is a new contact. After the click: the agent look, and the line "Now an agent chat. Change it in chat info". A click on the line opens the chat info.

Result: Pass / Fail / N/A · note:

### W-OFF — The switch AgentLook OFF: today's app  (`ag1` · switch: AgentLook (this card turns it OFF and back ON))

W-REMOVE was N/A: mark this card N/A too.

1. Account › Developer › the card "Release flags (a change acts after a restart)": turn the last row (**Agent chats: …**) OFF. Close Spixi, wait 5 seconds, press **Ctrl+F5**.
   You should see: Spixi starts.
2. Look at the chat list, the chat of the agent and its chat info.
   You should see: A normal chat everywhere: no robot head, no filter **Agents**, no soft bubbles, your pattern is there, and no row **Show as agent chat**.
3. In window 2 run the line of W-ASK step 6 (claim win).
   You should see: No question comes.
4. Turn the row ON again. Close Spixi, wait 5 seconds, press **Ctrl+F5**.
   You should see: The chat of the agent is an agent chat again: the choice was kept.

Result: Pass / Fail / N/A · note:

### W-GATE — The first start with an EMPTY page store loads no remote picture  (`security gate, for the backend engineer` · switch: none)

Not a part of the agent chats. The backend engineer needs a picture as the proof. The card sets a small id file aside by a rename; the last step puts it back. Nothing is deleted.

1. In Spixi: Account › Privacy, set **Load pictures and GIFs** OFF. (It is off already: click it two times, on and off.) Close Spixi. Run this line.
   ```
   $d = "$env:USERPROFILE\Documents\Spixi"; if (Test-Path "$d\webview-store.id.walk-aside") { throw 'a set-aside id is already there: do the last step first' }; Rename-Item "$d\webview-store.id" "webview-store.id.walk-aside"; Test-Path "$d\webview-store.id.walk-aside"
   ```
   You should see: **True**.
2. Wait 5 seconds. Press **Ctrl+F5**. Look at the chat list, then open Account › Privacy.
   You should see: No chat is pinned (the page store is empty). **Load pictures and GIFs** shows **Off**.
3. Leave this page open and visible. Run this line, then click into the Spixi window at once. After 6 seconds it takes a picture of the screen.
   ```
   $T = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; Start-Sleep 6; Add-Type -AssemblyName System.Windows.Forms, System.Drawing; $b = [System.Windows.Forms.SystemInformation]::VirtualScreen; $p = New-Object System.Drawing.Bitmap $b.Width, $b.Height; [System.Drawing.Graphics]::FromImage($p).CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size); $p.Save("$T\ag1-gate-windows-empty-store.png"); (Get-Item "$T\ag1-gate-windows-empty-store.png").Length
   ```
   You should see: A number (the size of the file). Open the file: it shows the row **Load pictures and GIFs** Off. Close other private windows first; the picture shows the whole screen.
4. Open a chat that has a GIF from a link (tenor or giphy). You have none: write it in the note and go on.
   You should see: A tile with a play button. The GIF does not load by itself.
5. Close Spixi. Run this line. It puts your page store back.
   ```
   $d = "$env:USERPROFILE\Documents\Spixi"; if (-not (Test-Path "$d\webview-store.id.walk-aside")) { throw 'no set-aside id: nothing to put back' }; Move-Item -Force "$d\webview-store.id.walk-aside" "$d\webview-store.id"; Get-Content "$d\webview-store.id"
   ```
   You should see: 32 letters and digits.
6. Wait 5 seconds. Press **Ctrl+F5**. Set **Load pictures and GIFs** to your own value again.
   You should see: Your pinned chats are pinned again.

Result: Pass / Fail / N/A · note:

## Android (the A52s)

### A-BUILD — A52s: build and install  (`set-up` · switch: none)

The new build goes over the old one; your data stays. The phone is unlocked and on USB. Run `use-a52s.ps1` first, as always.

1. Close Visual Studio. Run this line. It wipes only the Android build folder and `obj`.
   ```
   cd "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes.
   ```
   cd "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\ag1-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**.
3. Run this line. It installs the new build over the old one.
   ```
   cd "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: **Success**.
4. Open Spixi on the phone. Open Account › Developer and look at the end of the card "Release flags (a change acts after a restart)".
   You should see: Your chats are there. The last row begins with **Agent chats: the question, the look, the mark** and is ON.

Result: Pass / Fail / N/A · note:

### A-ASK — A52s: the question, and yes  (`ag1` · switch: AgentLook ON)

The node runs (W-ASK step 1).

1. In window 2 run this line. On the A52s: Contacts › Add contact › scan the QR code on the PC › Send request. (Is the agent in the contacts of the A52s already? Go to step 2.)
   ```
   python3 ~/agentwalk.py qr
   ```
   You should see: A contact with a request that waits.
2. On the A52s: Account › My address. In window 2 run this line and type the last 6 characters that the PHONE shows.
   ```
   python3 ~/agentwalk.py accept phone
   ```
   You should see: **ACCEPTED** (or ALREADY CONNECTED).
3. Open the chat of the agent on the phone and leave it open. In window 2 run this line.
   ```
   python3 ~/agentwalk.py send phone "Hello from the agent" && python3 ~/agentwalk.py claim phone
   ```
   You should see: The message in a normal bubble. Within about 10 seconds the card "(name) says it is an agent" with two buttons that are easy to tap.
4. Tap **Show as agent chat**.
   You should see: The card goes. The answer is a soft, wide bubble, there is no background pattern, the robot head stands on the picture at the top, and the line "Now an agent chat. Change it in chat info" is there.
5. Go to the chat list and open the chat again. In window 2 run the line of step 3 again.
   You should see: The question does not come again. The line of step 4 is gone. The new message is a soft bubble.

Result: Pass / Fail / N/A · note:

### A-LOOK — A52s: the switch by hand, reading and touch  (`ag1` · switch: AgentLook ON)

1. In the chat of the agent open the chat info.
   You should see: **Agent · Online** (or "Agent · last seen …") under the name, the robot head on the picture, and the row **Show as agent chat**, on.
2. Tap the switch off, go back to the chat, look, then tap it on again.
   You should see: Off: normal bubbles, your pattern, the green dot. On: the agent look. No question comes.
3. Long-press an answer, give a reaction, reply to it, then select two messages.
   You should see: All of it works as in every chat.
4. Account › Chat appearance: the largest message text. Open the chat of the agent. Then the other theme (Light / Dark). Then put your own values back.
   You should see: The text reads well, nothing is cut, the page does not move sideways.
5. Open a chat with a person and a group.
   You should see: Both look as before, with your pattern.

Result: Pass / Fail / N/A · note:

### A-LIST — A52s: the chat list, "Offline" and the filter  (`ag1` · switch: AgentLook ON)

1. Look at the chat list. Push the row of filters to its end and tap **Agents**. Then tap **All**.
   You should see: The robot head on the row of the agent. **Agents** is the last filter and shows only the chat of the agent.
2. In window 1 stop the node with Ctrl+C. Keep the chat list open on the phone with the screen on for 7 minutes.
   You should see: After about 1 to 3 minutes the label **Offline** before the last message in the row of the agent. It does not blink. At the top of its chat: **Offline, last seen …**.
3. Turn flight mode on for one minute, then off.
   You should see: With no connection the label **Offline** goes away: the phone does not know the state. It can come back 3 minutes after the connection is back.
4. Start the node again (W-ASK step 1) and wait up to 3 minutes.
   You should see: The label goes away by itself.

Result: Pass / Fail / N/A · note:

### A-MOMENT — A52s: the drawing of a sheet in a chat still moves  (`ag1` · switch: none)

1. Account › Developer › **Reset moment sheets**. Close Spixi (swipe it away) and open it again.
   You should see: Spixi starts.
2. Open a chat with a person. Tap + (attach) › **Pay**, type 0.01 and tap **Review**.
   You should see: The sheet **Before you pay** comes first. Look at its drawing at the moment when the sheet opens: its parts pop in one after the other, in about one second, and then it stands still (that is right). Fail = the drawing is there at once, with no movement. (The sheet "You received your first IXI" can come at the start: click **Later** and go on, no reset.) No sheet came: a tip or another card was on the chat list; close it and do this step again from **Reset moment sheets**. You missed the movement: do the same. This account has less than 0.02 IXI: mark N/A. (The animations of the phone are on.)
3. Close the sheet and the payment. **Do not send.**
   You should see: No payment in the chat.

Result: Pass / Fail / N/A · note:

### A-OFF — A52s: the choice leaves with the contact; the switch OFF  (`ag1` · switch: AgentLook (this card turns it OFF and back ON))

1. Account › Developer: turn the last row (**Agent chats: …**) OFF. Close Spixi (swipe it away) and open it again.
   You should see: The chat of the agent is a normal chat everywhere: no robot head, no filter, no soft bubbles, no row in the chat info.
2. Turn the row ON again. Close Spixi and open it again.
   You should see: The agent chat is back.
3. In the chat info of the agent: **Remove contact**, and confirm. Add the agent again (A-ASK steps 1 and 2). Open its chat.
   You should see: A normal chat, with no row **Show as agent chat** in the chat info. TW-1 needs it so. The request does not come through after 3 minutes: mark N/A and write it in the note.

Result: Pass / Fail / N/A · note:

### A-GATE — Android: the first start with an EMPTY page store  (`security gate, for the backend engineer` · switch: none)

On the A52s this case would need `pm clear` or an uninstall, and both are not permitted. So this card uses an **Android emulator** on the PC. You have no emulator in Android Studio: mark N/A and write "no emulator".

1. Unplug the A52s. Start the emulator. Run this line. It installs the build of A-BUILD on the emulator only.
   ```
   cd "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -e shell pm list packages com.ixilabs.spixi.dev; adb -e install Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: **Success**, and no line `package:com.ixilabs.spixi.dev` before it (with that line the app was there before: this is not an empty store, mark N/A). An error about the ABI: this emulator cannot run the build, mark N/A.
2. Open Spixi in the emulator. Make a new account (any name). Open Account › Privacy.
   You should see: The row **Load pictures and GIFs**. Write its position in the note (On or Off).
3. Run this line. It saves a picture of the emulator.
   ```
   $T = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; adb -e shell screencap -p /sdcard/ag1-gate.png; adb -e pull /sdcard/ag1-gate.png "$T\ag1-gate-android-empty-store.png"; (Get-Item "$T\ag1-gate-android-empty-store.png").Length
   ```
   You should see: A number (the size of the file). The picture shows the row and its position.
4. Turn the row to the other position, close Spixi in the emulator, and open it again.
   You should see: The row keeps the position that you gave it.

Result: Pass / Fail / N/A · note:

## The agent with two channels (from the thread proof)

### TW-1 — One agent, two channels, one phone  (`threadproof` · switch: none)

About 10 minutes. The phone is the A52s with the TEST account. **Steps 5 to 8 show the FAULT that the threads batch must close.** "Pass" = the phone does what the card says; it must do the same on this build as before. The chat of the agent is a normal chat (A-OFF step 3). The node runs in window 1.

1. In window 2 run this line.
   ```
   cp /mnt/c/Users/*/Claude/Projects/"Spixi Rework Of Frontend/Claude outputs"/_transfer/threadwalk.py ~/ && python3 ~/threadwalk.py qr
   ```
   You should see: A QR code or the address. (Do not scan: the agent is a contact of the A52s already.)
2. On the A52s: Account › My address. In window 2 run this line and type the last 6 characters that the PHONE shows.
   ```
   python3 ~/threadwalk.py accept
   ```
   You should see: **ALREADY CONNECTED** (or ACCEPTED).
3. On the A52s go to the chat list (the chat is closed). In window 2 run this line.
   ```
   python3 ~/threadwalk.py send 0 "Walk zero"
   ```
   You should see: The row of the agent says "Walk zero". Open the chat, see the message, go back to the chat list.
4. In window 2 run this line.
   ```
   python3 ~/threadwalk.py send 1 "Walk one"
   ```
   You should see: The row says "Walk one" with the count 1.
5. Open the chat on the phone.
   You should see: **Only "Walk one" is there; "Walk zero" is gone from the page.**
6. In that chat write `Answer one` and send it. In window 2 run this line.
   ```
   python3 ~/threadwalk.py read
   ```
   You should see: "PHONE : Answer one" under CHANNEL 1, not under CHANNEL 0.
7. Leave the chat open and keep the screen of the phone on. In window 2 run this line.
   ```
   python3 ~/threadwalk.py send 0 "Walk two" && sleep 8 && python3 ~/threadwalk.py read
   ```
   You should see: On the phone nothing new in the chat (a sound is possible). On the PC "agent : Walk two | delivered True | read False".
8. On the phone go back to the chat list and open the chat again.
   You should see: "Walk zero" and "Walk two" (and older lines of this chat); "Walk one" and "Answer one" are gone from the page.
9. Window 1: Ctrl+C.
   You should see: The node stops. Write in the note the number of a step that differs, and what you saw.

Result: Pass / Fail / N/A · note:
