# Walk — artbatch4 (the last branch of the art train)

**Do not walk this sheet: its cards stand in `docs/walk-fixb9.md` (one build, `work/fixb9`, #2789).**

The same cards are the page "Spixi walk — artbatch4" (https://claude.ai/artifact/KcXRzuEd6B5YiQHm6UfpZe; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

The branch is **`work/artbatch4`**, made on `work/artbatch3`. It is the branch of the ONE pull request of the art train. New since your last walk are two things: in dark your own message bubbles have a little less colour, and on Chat appearance some controls have a new place. No C#, no bridge change, no switch, no new text. This sheet has ONLY these two things.

Your test accounts and their data stay (L149): **never** Delete account on a test account, never `adb uninstall`, never `pm clear`; on the A52s every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The walk sends no IXI and makes no account.

★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. After a close, **wait 5 seconds** before the next start. The label texts are the English ones.

A matter of taste is a note, not a Fail: write what you do not like in the note.

Do each numbered step and compare it with the line "You should see". Then mark the card. At the end press **Copy results** and paste them in the main chat. Windows first, then Android. The iPhone comes later.

## Set-up

### S-BUILD — The branch work/artbatch4, wipe, build for Windows  (`set-up` · switch: none)

Your PC clone is on `work/artbatch3`. The A52s and the Windows Debug build hold the build of `work/artbatch3` too. Step 2 goes to the new branch. The phone gets its build in A-BUILD.

1. Close Visual Studio and Spixi. Run this line (no changed file may show; else save it first).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: **##** and the branch **work/artbatch3**, with no changed file listed.
2. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git switch work/artbatch4; git pull --ff-only
   ```
   You should see: **Switched to branch 'work/artbatch4'** (or a new branch that tracks origin/work/artbatch4) and no error.
3. Run this line. It checks that artbatch3 is inside, that you have the pushed branch, and that the new colour is in the built files. Only this branch has it.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git merge-base --is-ancestor 8e15505a7e967a5211c105a84f3a7af2c5507fe1 HEAD; $b = $LASTEXITCODE; "base=" + ($b -eq 0) + " same=" + ((git rev-parse HEAD) -eq (git rev-parse origin/work/artbatch4)) + " look=" + [bool](Select-String -Path "Spixi\Resources\Raw\html\spixi.tokens.css" -SimpleMatch "#244B8D" -Quiet)
   ```
   You should see: **base=True same=True look=True**.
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

## Android

### A-BUILD — A52s: build and install  (`artbatch4` · switch: none)

The phone holds the build of `work/artbatch3`. The new build goes over it; your data stays. The phone is unlocked and on USB. Run `use-a52s.ps1` first, as always.

1. Close Visual Studio. Run this line. It wipes only the Android build folder and `obj`.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\artbatch4-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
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

## iPhone, later

### I-ART4 — iPhone: the build, the bubbles, Chat appearance  (`artbatch4` · switch: none)

For the Apple sitting, together with the owed iPhone cards of the art train. The pages changed: the wipe is needed.

1. On the Mac: quit Spixi with Cmd+Q. Run this line in Terminal.
   ```
   cd ~/Documents/GitHub/Spixi; git --no-optional-locks status --short && git fetch -q origin && git switch -q work/artbatch4 && git pull -q --ff-only && git log -1 --oneline && echo "core: $(git -C ../Ixian-Core log --oneline -1)"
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
