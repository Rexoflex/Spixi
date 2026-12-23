# Walk — the train (artbatch4 + fixb9): one build, one walk

The same cards are the page "Spixi walk — fixb9" (https://claude.ai/artifact/KhjbdM59yvTN9ybCRaLJvi; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

The branch is **`work/fixb9`**. It is the branch of the ONE pull request: the whole art train and `fixb9`. You walked the art train up to `artbatch3`. New since then are four things. From `artbatch4`: in dark your own message bubbles have a little less colour, and on Chat appearance some controls have a new place. From `fixb9`: (1) a person who is in your contacts gets no button **Send contact request** when you click the round picture beside a photo in a group; (2) the message you read stays in its place when older messages load. No C#, no bridge change, no switch, no new text.

Your test accounts and their data stay (L149): **never** Delete account on a test account, never `adb uninstall`, never `pm clear`; on the A52s every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The walk sends two photos in your own test group and no IXI, and it makes no contact. **Do not click Send contact request** if you see it: mark the card Fail.

★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. After a close, **wait 5 seconds** before the next start. The label texts are the English ones.

A matter of taste is a note, not a Fail: write what you do not like in the note.

Do each numbered step and compare it with the line "You should see". Then mark the card. At the end press **Copy results** and paste them in the main chat. Windows first, then Android. The three iPhone cards wait for the Apple sitting.

## Set-up

### S-BUILD — The branch work/fixb9, wipe, build for Windows  (`set-up` · switch: none)

One build for all Windows cards. Your PC clone is on `work/artbatch3`; the steps work from another branch too. The phone gets its build in A-BUILD.

1. Close Visual Studio and Spixi. Run this line (no changed file may show; else save it first).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: **##** and the branch **work/artbatch3** (another branch is fine), with no changed file listed.
2. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git switch work/fixb9; git pull --ff-only
   ```
   You should see: **Switched to branch 'work/fixb9'** (or a new branch that tracks origin/work/fixb9) and no error.
3. Run this line. It checks that artbatch4 and the new base are inside, that you have the pushed branch, and that the new colour and the fix are in the built files.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git merge-base --is-ancestor 8308296e7925aa039950664a88b4aa6c659ca5cc HEAD; $a = $LASTEXITCODE; git merge-base --is-ancestor ea7f12e3461ae88ffc03af7c19b6f8cf5c70cfdb HEAD; $b = $LASTEXITCODE; "art=" + ($a -eq 0) + " base=" + ($b -eq 0) + " same=" + ((git rev-parse HEAD) -eq (git rev-parse origin/work/fixb9)) + " look=" + [bool](Select-String -Path "Spixi\Resources\Raw\html\spixi.tokens.css" -SimpleMatch "#244B8D" -Quiet) + " fix=" + [bool](Select-String -Path "Spixi\Resources\Raw\html\chat.html" -SimpleMatch "groupRoster.get(rec.senderAddress) || {}).relation" -Quiet)
   ```
   You should see: **art=True base=True same=True look=True fix=True**.
4. Run this line (Visual Studio and Spixi are closed). It wipes the two build folders. It also deletes `ixian.cfg` in the build folder; without it Spixi opens your normal data folder.
   ```
   $r = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { "NOT wiped" } else { "wiped" }
   ```
   You should see: **wiped**. NOT wiped: close every Spixi and Visual Studio window and run it again.
5. Open SPIXI.sln, the **Debug** configuration, the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your Windows test account.
6. Open Account › Chat appearance. Look at the first card.
   You should see: Under the size slider stand **Bubble colour** and **Bubble corners**. They are not there: the build is old, do step 4 again.

Result: Pass / Fail / N/A · note:

## Windows

### W-SENT — Dark: your own bubbles on the seven canvases  (`artbatch4` · switch: none)

Your words: "just slightly less colour on the outgoing. But a bit". Use a chat where you sent a message, a reply with a quote, and a file.

1. Press **Ctrl+F5**. Theme Dark. Account › Chat appearance: Bubble colour **Auto** (the disc with the A). Click each canvas: Mist, Iris, Spixi, Meadow, Aurora, Dusk, Ocean. Look at the preview each time.
   You should see: Your bubble keeps the colour of the canvas (blue, violet, indigo, green, purple, pink, teal), a little calmer than before. You tell it from the received bubble at once.
2. Take the seven canvases one by one and open the chat each time. Look at your messages.
   You should see: The text, the time and the ticks read well on each colour. The green ticks of a read message are clear.
3. Look at your reply with the quote, and at the file that you sent.
   You should see: The quote reads well. The card of the file is dark, with a light touch of the same colour. (On Mist, Iris, Meadow, Dusk and Ocean the card did not change.)
4. Put your own canvas, bubble colour and theme back. A canvas has still too much colour, or now too little: write its name in the note.
   You should see: They are back.

Result: Pass / Fail / N/A · note:

### W-APPEAR — Chat appearance: wide, low and narrow window  (`artbatch4` · switch: none)

Your two moves. First write down your text size, bubble colour, corners, canvas and background; the last step puts them back.

1. Press **Ctrl+F5**. Make the window as wide as the screen. Open Account › Chat appearance.
   You should see: Two columns. Left, ONE card: Message text size, the preview, the size slider, **Bubble colour**, **Bubble corners**. Right: ONE card with **Canvas** and under it **Background**; then Theme; then the card with List density and Message preview.
2. Move the size slider. Click a bubble colour. Move the corners slider.
   You should see: The preview just above changes at once, each time.
3. Click a canvas, then a background, then **None**.
   You should see: The preview on the left changes each time. The click on a canvas also puts Bubble colour back to **Auto** (as before).
4. Scroll the page down to its end.
   You should see: The left card stays in view, whole. The right column moves.
5. Does the window fill the whole screen? Then click the middle button at the top right first. Keep the window wide: two columns. Pull its lower edge up, slowly, as far as it goes. Then scroll the page.
   You should see: While you pull, the preview gets lower and the left card stays whole. In the lowest window the left card moves with the page when you scroll, and you can reach **Bubble corners**. Nothing is cut off for good.
6. Make the window high again and narrow, until there is one column.
   You should see: One column: the card with the preview, then Canvas and Background, then Theme, then the list card.
7. Click the size slider one time. Press **Tab**, then an arrow key. Press **Tab** again, then an arrow key.
   You should see: First the bubble colour changes, then the corners. The preview follows.
8. Put your own values back.
   You should see: They are back.

Result: Pass / Fail / N/A · note:

### W-MEMBER — A contact in a group: no button on a photo row  (`fixb9` · switch: none)

You need a private group (not a blind one) that holds your Windows account and your phone account. The two accounts are contacts of each other.

1. On the phone open that group and send one photo. No such group: on Windows, New chat › Create group, pick your phone account, and accept it on the phone.
   You should see: The photo in the group on the phone.
2. On Windows press **Ctrl+F5** and open the group. The photo does not come after a minute: use an older photo or file of the phone account in this group. None is there: mark N/A and write it in the note.
   You should see: The photo of the phone account, with its round picture at the left.
3. Click the round picture beside the PHOTO. (A photo always has its own picture. You can also click the name above the photo.)
   You should see: The sheet of the person with the green mark **In your contacts** and the button **View profile**. There is NO button **Send contact request**, and no "Request sent".
4. Close the sheet. Click the round picture beside a TEXT message of the same person. (In a row of text messages from one person only the FIRST one has the picture.)
   You should see: The same sheet.

Result: Pass / Fail / N/A · note:

### W-OLDER — The message you read stays when older messages load  (`fixb9` · switch: none)

**Seed 05** is the test chat with 1000 text messages. No Seed 05 in your list: use your longest chat, with more than 150 messages.

1. Press **Ctrl+F5**. Open **Seed 05**. Scroll up with the mouse wheel, one notch at a time. Keep your eyes on ONE message in the middle.
   You should see: The message moves only when you turn the wheel. Near the top older messages load; a small turning ring can show at the top.
2. Stop the wheel at the moment when the ring shows or the scroll bar gets shorter.
   You should see: The message you look at stays. It does not jump up by about the height of one short message.
3. Go on up and do steps 1 and 2 two more times (three loads).
   You should see: The same, three times. No message is missing and none shows twice.
4. Scroll down to the newest message.
   You should see: You get to the end, and the list does not jump back up.

Result: Pass / Fail / N/A · note:

## Android (the A52s)

### A-BUILD — A52s: build and install  (`set-up` · switch: none)

One build for all Android cards. The new build goes over the old one; your data stays. The phone is unlocked and on USB. Run `use-a52s.ps1` first, as always.

1. Close Visual Studio. Run this line. It wipes only the Android build folder and `obj`.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\fixb9-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**.
3. Run this line. It installs the new build over the old one.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: **Success**.
4. Open Spixi on the phone. Open Account › Chat appearance.
   You should see: Your chats are there. In the first card **Bubble colour** and **Bubble corners** stand under the size slider.

Result: Pass / Fail / N/A · note:

### A-SENT — A52s: dark, your own bubbles on the seven canvases  (`artbatch4` · switch: none)

Theme is Dark. Use a chat where you sent a message, a reply with a quote, and a file.

1. Account › Chat appearance: Bubble colour **Auto**. Tap each of the seven canvases and look at the preview.
   You should see: Your bubble keeps the colour of the canvas, a little calmer than before. You tell it from the received bubble at once.
2. On each canvas open the chat. Look at your messages, the quote and the file.
   You should see: The text, the time and the ticks read well. The quote and the card of the file read well.
3. Put your own canvas, bubble colour and theme back. A canvas has still too much colour, or now too little: write its name in the note.
   You should see: They are back.

Result: Pass / Fail / N/A · note:

### A-APPEAR — A52s: Chat appearance  (`artbatch4` · switch: none)

First write down your text size, bubble colour, corners, canvas and background; the last step puts them back.

1. Open Account › Chat appearance and scroll slowly to the end.
   You should see: One column. The first card: Message text size, the preview, the size slider, **Bubble colour**, **Bubble corners**. The second card: **Canvas** and under it **Background**. Then Theme, then Message preview.
2. Go back to the top. Move the size slider, tap a bubble colour, move the corners slider.
   You should see: The preview stays in view, above the control, and changes at once.
3. Swipe the row of canvases sideways and tap one. Tap a background, then **None**.
   You should see: The row moves well. The marks move to your pick. Scroll up: the preview shows it.
4. Open a chat.
   You should see: The chat looks like the preview.
5. Put your own values back.
   You should see: They are back.

Result: Pass / Fail / N/A · note:

### A-MEMBER — A52s: a contact in a group, no button on a photo row  (`fixb9` · switch: none)

1. On Windows open the group of W-MEMBER and send one photo.
   You should see: The photo in the group on Windows.
2. On the phone open the group. The photo does not come after a minute: use an older photo or file of the Windows account. None is there: mark N/A and write it in the note.
   You should see: The photo of the Windows account, with its round picture at the left.
3. Tap the round picture beside the PHOTO.
   You should see: The sheet of the person with the green mark **In your contacts** and the button **View profile**. There is NO button **Send contact request**, and no "Request sent".

Result: Pass / Fail / N/A · note:

### A-OLDER — A52s: the message you read stays when older messages load  (`fixb9` · switch: none)

1. Open **Seed 05** (or your longest chat). Pull down slowly with the finger, a little at a time. Keep your eyes on ONE message in the middle.
   You should see: The message moves only with your finger. Near the top older messages load; a small turning ring can show at the top.
2. Hold the finger still at the moment when the ring shows. Then go on. Do this for three loads.
   You should see: The message stays under your finger. It does not jump up. No message is missing and none shows twice.
3. Now fling to the top three times.
   You should see: The list runs on when older messages come. It does not jump.
4. Go down to the newest message.
   You should see: You get to the end, and the list does not jump back up.

Result: Pass / Fail / N/A · note:

## Later: the Apple sitting (not part of this walk)

### I-ART4 — iPhone: the build, the bubbles, Chat appearance  (`artbatch4` · switch: none)

For the Apple sitting, together with the owed iPhone cards of the art train. This build serves I-MEMBER and I-OLDER too. Is the pull request merged by then: ask the main chat for the branch name of step 1. The pages changed: the wipe is needed.

1. On the Mac: quit Spixi with Cmd+Q. Run this line in Terminal.
   ```
   cd ~/Documents/GitHub/Spixi; git --no-optional-locks status --short && git fetch -q origin && git switch -q work/fixb9 && git pull -q --ff-only && git log -1 --oneline && echo "core: $(git -C ../Ixian-Core log --oneline -1)"
   ```
   You should see: No file name first (a file name = a local change: stop and ask in the main chat). Then one commit line and **core: 097341a**.
2. Run this line. It wipes the build folders.
   ```
   cd ~/Documents/GitHub/Spixi; rm -rf Spixi/obj Spixi/bin Spixi-PushService/obj Spixi-PushService/bin; echo wiped
   ```
   You should see: **wiped**.
3. Build and run on the iPhone the way you always do. Then do A-SENT and A-APPEAR on the iPhone.
   You should see: Spixi opens with your account. The same results as on the A52s.

Result: Pass / Fail / N/A · note:

### I-MEMBER — iPhone: a contact in a group, no button on a photo row  (`fixb9` · switch: none)

1. In the group of W-MEMBER, tap the round picture beside a photo of a person who is in your contacts.
   You should see: **In your contacts** and **View profile**. No button **Send contact request**.

Result: Pass / Fail / N/A · note:

### I-OLDER — iPhone: the message you read stays when older messages load  (`fixb9` · switch: none)

This card is the only proof on WebKit. Write the iOS version in the note.

1. Open a chat with more than 150 messages. Pull down slowly with the finger. Keep your eyes on ONE message in the middle, through three loads.
   You should see: The message stays under your finger when older messages load. It does not jump.
2. Fling to the top three times.
   You should see: Older messages come and the message you see at that moment does not jump. If the fling stops by itself when they come, write it in the note: that is an older point, not a Fail.

Result: Pass / Fail / N/A · note:
