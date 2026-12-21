# Walk — artbuild (the art pack as a test build)

The same cards are the page "Spixi walk — artbuild" (https://claude.ai/artifact/7WtHbL8rq6S59cettzSqeT; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

Batch `artbuild` (`work/artbuild` on the merge of pull request 49, `21ae6df7`; rulings 2600 and 2601): the finished art pack as a **TEST build on its own branch**. New drawings, colours and surfaces; no new text, no new behaviour, no C#. After this walk you decide about the merge and the launch. **Do not merge before the walk.**

★ **Start only after the walk of `applockoff` is booked.** Your test accounts and their data stay (L149): **never** Delete account on a test account, never `adb uninstall`, never `pm clear`; on the A52s every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The walk sends no IXI.

★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. After a close, **wait 5 seconds** before the next start. The label texts are the English ones.

A matter of taste is a note, not a Fail: write what you do not like in the note. **Not in this build** (the second batch): the format bar that opens on a selection, cards above the search on Windows, a tip that closes smoothly, the new title of welcome slide 2, the glass on the contact lists of Send and Receive.

One card is open at a time. Do each numbered step, compare with the blue line, tap the number to tick it. Then mark the card: it opens the next one. At the end press **Copy results** and paste them in the main chat. Windows + Android first, then iPhone + Mac.

## Set-up

### S-BRANCH — Get the branch work/artbuild  (`set-up` · switch: none)

Start only after the walk of `applockoff` is booked (ruling 2601). Do NOT build for the phone yet: A-MEASURE needs the build that is on the A52s now.

1. Close Visual Studio and Spixi. Run this line (no changed file may show; else save it first).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: **##** and the current branch, with no changed file listed.
2. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git switch work/artbuild; git pull --ff-only
   ```
   You should see: **Switched to branch 'work/artbuild'** (or a new branch that tracks origin/work/artbuild) and no error.
3. Run this line. It checks the base, that you have the pushed branch, and that the new look is in the built pages.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git merge-base --is-ancestor 21ae6df7ea5fe03eb2e117666369c024bdc9d667 HEAD; $b = $LASTEXITCODE; "base=" + ($b -eq 0) + " same=" + ((git rev-parse HEAD) -eq (git rev-parse origin/work/artbuild)) + " look=" + [bool](Select-String -Path "Spixi\Resources\Raw\html\spixi.tokens.css" -SimpleMatch "--il-chats-a" -Quiet)
   ```
   You should see: **base=True same=True look=True**.

Result: Pass / Fail / N/A · note:

## Windows

### W-BUILD — Windows: wipe, build, and is this the new look?  (`artbuild` · switch: none)

Only pages changed (no C#), so the old build folder must go: Visual Studio can keep an old page.

1. Run this line (Visual Studio and Spixi are closed). It wipes the two build folders. It also deletes `ixian.cfg` in the build folder; without it Spixi opens your normal data folder.
   ```
   $r = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { "NOT wiped" } else { "wiped" }
   ```
   You should see: **wiped**. NOT wiped: close every Spixi and Visual Studio window and run it again.
2. Open SPIXI.sln, the **Debug** configuration, the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your Windows test account.
3. Open the tab Apps.
   You should see: The Explore banner is dark indigo with a fan of tiles at the right, and it has no arrow. The old banner: the build is old, do step 1 again.

Result: Pass / Fail / N/A · note:

### W-UPDATE — Chats: the update card, its peek, and a tab change  (`artbuild` · switch: none)

The card is shown by hand: this build is not older than the server version.

1. On Chats press **F12** › Console. Run this line (if it refuses the paste, type **allow pasting**, press Enter, paste again).
   ```
   showWarning('New version of Spixi (0.9.30) is available. Please update for best experience.')
   ```
   You should see: An indigo card "Spixi 0.9.30 is available". A small peek figure rises at the lower right and blinks ONE time. Small confetti fall slowly.
2. Go to Wallet, then Chats, then Apps, then Chats.
   You should see: The card is there and the figure is still. It does NOT rise or blink again.
3. Click the X of the card.
   You should see: The card goes. The list moves up. Nothing is left behind.
4. The place on a phone: run this line in PowerShell. It opens the page of the build in Edge with phone rules (no account, no data).
   ```
   Start-Process msedge "file:///C:/Users/Damir/Claude/Projects/Spixi%20Rework%20Of%20Frontend/Spixi/Spixi/Resources/Raw/html/index.html?mobile=1"
   ```
   You should see: Edge shows an empty Spixi page. Make the window as narrow as you can.
5. In that Edge page press **F12** › Console and run this line.
   ```
   setCaps('updateHelp,hints'); showWarning('New version of Spixi (0.9.30) is available. Please update for best experience.')
   ```
   You should see: On the phone layout the card stands ABOVE the search. Close Edge.

Result: Pass / Fail / N/A · note:

### W-APPS — Apps: the banner, the tiles, the play button  (`artbuild` · switch: none)

1. Look at the banner for 20 seconds. Then put the pointer on it.
   You should see: A soft light drifts and a few dim confetti fall. Under the pointer the fan opens a little and closes again.
2. Grid: put the pointer on a tile, press it, then come back.
   You should see: The tile changes its colour under the pointer and when pressed. The page of the app opens.
3. Click the play button of an app. Then change to the list with the button beside the search.
   You should see: The app starts (or its sheet opens). The play sign is solid in the grid and in the list.

Result: Pass / Fail / N/A · note:

### W-ACCOUNT — Account and its screens, light and dark  (`artbuild` · switch: none)

1. Account › Theme › Light. Open Account, Privacy, Chat appearance, How to use Spixi, About, Contributors, Backup.
   You should see: Every group of rows is a soft glass card. There is more air above each label than below it. All text reads well.
2. Theme › Dark. Look at the same screens.
   You should see: The cards are dark glass with a blue and a violet corner. A switch that is OFF has a clear edge on its card.
3. Click some rows, a switch and a Back arrow.
   You should see: Each one works as before and answers the pointer.

Result: Pass / Fail / N/A · note:

### W-CANVAS — The bubbles on all seven canvases  (`artbuild` · switch: none)

Theme is Dark. Bubble colour = Auto (A).

1. Account › Chat appearance. Click each canvas: Mist, Iris, Spixi, Meadow, Aurora, Dusk, Ocean. Look at the preview each time.
   You should see: The received bubble is the SAME dark grey on all seven. The sent bubble has a clear colour of its own on each: Aurora is violet, Spixi is indigo. Name and time read well.
2. Theme › Light. Click Meadow, Spixi, Aurora and Ocean again.
   You should see: Light: Meadow green, Spixi indigo, Aurora violet (no green any more), Ocean blue. The received bubble is white.
3. Theme › Dark again for the next step.
   You should see: The theme is Dark.
4. Pick Aurora and open a chat with messages of both sides, a reply and a file.
   You should see: The chat looks like the preview. The quote inside a bubble and the file card read well.
5. Put your own canvas back.
   You should see: Your canvas is back.

Result: Pass / Fail / N/A · note:

### W-CONTOURS — The Contours background  (`artbuild` · switch: none)

1. Account › Chat appearance › Background › Contours. Open a chat, in light and in dark.
   You should see: Thin, smooth rings like a map. No edges and no seam between the tiles. The text reads well on it.
2. Make the window very wide, then narrow.
   You should see: The pattern stays even. No line is cut.
3. Background › None, look at the preview and at a chat. Then put your own background back.
   You should see: None: no rings at all, in the preview and in the chat. Then your own background is back.

Result: Pass / Fail / N/A · note:

### W-CHAT — A chat: the notice, the code, the format bar  (`artbuild` · switch: none)

Use a chat with your own second account.

1. Send this text: `` Use `git pull` first ``. Then send a message with three back-ticks, a new line, `node a.mjs`, a new line and three back-ticks.
   You should see: The short code is a small filled tile. The block is a panel with a thin strip on top and a code sign. The other side shows the same in its own colours.
2. Type a text, select one word, click **Aa**, then B, I, S and the code sign.
   You should see: The format bar is one full row above the field with four big buttons. Each button puts its marks round the word. (The bar covers the last message: that is the second batch.)
3. Open a chat that has the encryption notice at the top. Click "How it works".
   You should see: The notice is a glass card with a violet tile. The link opens its sheet.

Result: Pass / Fail / N/A · note:

### W-LOCK — The Lock screen  (`artbuild` · switch: none)

Only when App lock is On or you turn it On for this card. You need the password.

1. Account › Security & privacy › App lock On. Close Spixi, wait 5 seconds, press **Ctrl+F5**.
   You should see: The Lock screen: thin rings in two corners and a soft light behind the logo. No mascot.
2. Type a wrong password, then the right one.
   You should see: The wrong one shows the error text and it reads well. The right one opens Spixi.
3. Put App lock back as it was.
   You should see: App lock is as before this card.

Result: Pass / Fail / N/A · note:

### W-FORMS — Add contact, Add app, a transaction, the password form  (`artbuild` · switch: none)

Nothing is sent in this card.

1. Contacts › Add contact. Look at the sheet, then "Enter or paste a Spixi address".
   You should see: The two signs of the sheet are violet-blue tiles. The address field stands on a glass card and can be seen well. The two choices of the sheet are glass cards too.
2. Account › Contacts: look at the list and go back. Then Chats › New chat › Create group, choose two contacts, Next. Create nothing; go back.
   You should see: The list and the cards of New group are the same glass. The switch "Blind group" is off and its edge can be seen well.
3. Apps › Add app › Paste link. Type `abc` and add it.
   You should see: The three tiles are glass. The chosen tile has a blue ring. The error text shows and goes when you type.
4. Wallet › click a transaction.
   You should see: The details stand on glass cards. All values read well.
5. Account › Security & privacy › Change Spixi password. Type nothing; go back.
   You should see: Three fields on a glass card; each field can be seen on it.

Result: Pass / Fail / N/A · note:

### W-SHEETS — The rating sheet, What’s new, a waiting chat  (`artbuild` · switch: none)

1. On Chats press **F12** › Console and run this line. The sheet is only a look: its buttons send nothing.
   ```
   Spixi.showRatingNudge({ host: document.body, illustration: 'images/onboarding/rate.png' })
   ```
   You should see: The sheet "Are you enjoying Spixi?". The violet picture fills its top from edge to edge. "Not so much…" closes it.
2. The same sheet on a phone: open the Edge page of W-UPDATE step 4 again, make it narrow, press F12 › Console and run this line.
   ```
   Spixi.showRatingNudge({ host: document.body, illustration: 'images/onboarding/rate.png' })
   ```
   You should see: The picture fills the top of the sheet from edge to edge, with the round corners of the sheet. Close Edge.
3. Account › About › What’s new. Go through the six pages.
   You should see: Six calm pictures on a blue-violet ground. The text and the buttons read well. The first button has the keyboard focus or the first Tab gives it.
4. Only if you have a chat that still waits for the other side: open it.
   You should see: The bar at the bottom ("Waiting for … to accept your request") is a glass band with a violet tile and "Hide request ›". No such chat: write it in the note.

Result: Pass / Fail / N/A · note:

## Android

### A-MEASURE — A52s: the speed before and after, and the build  (`artbuild` · switch: none)

The two pages are bigger (index 672 → 700 KB, chat 998 → 1,009 KB). The budget for a chat open is 120 ms (ruling 1517). The build that is on the phone now (`applockoff`) has the same pages as the base. App lock is Off on the phone, the phone is unlocked on USB, and no card stands above the search on Chats. Run `use-a52s.ps1` first, as always.

1. The OLD build is still on the phone. Run this line. Do not touch the phone.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk.ps1" -Steps coldstart,chat-intent -Repeats 5
   ```
   You should see: The last line is **RESULT: OK**. Write the name of the run folder in the note (`OLD =`). A line that says no set matches: write it in the note and go on.
2. Close Visual Studio. Run this line. It wipes only the Android build folder and `obj`.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
3. Run the build line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\artbuild-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**.
4. Run this line. It installs the new build over the old one; your data stays.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: **Success**.
5. Open Spixi one time, wait until Chats shows, open one chat, go back. Then run the measure line again.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk.ps1" -Steps coldstart,chat-intent -Repeats 5
   ```
   You should see: **RESULT: OK**. Write the name of the second run folder in the note (`NEW =`). Compare the two `summary.md`: the chat open is at most 120 ms.

Result: Pass / Fail / N/A · note:

### A-CHATS — A52s: Chats and its cards  (`artbuild` · switch: none)

1. Open Chats and scroll the list up and down fast.
   You should see: The list is smooth. The search field and the filters are where they were.
2. Look at the top of Chats. An update card or a tip shows only when Spixi itself has one.
   You should see: No card: write "no card" in the note and go on (W-UPDATE step 4 shows its place). A card: it stands ABOVE the search, and it does not play its entrance again when you tap Wallet and then Chats.

Result: Pass / Fail / N/A · note:

### A-APPS — A52s: is the banner motion smooth?  (`artbuild` · switch: none)

The banner moves all the time; the A52s is the slow phone.

1. Open Apps. Look at the banner for 20 seconds.
   You should see: The light and the confetti move without jumps.
2. Scroll the page of apps up and down fast, with the banner in view.
   You should see: The scroll is smooth. No white or late parts.
3. Press and hold the banner, then slide the finger away.
   You should see: The fan opens a little and closes. No page opens.
4. Tap a tile, go back, tap a play button. Change to the list and back.
   You should see: The tile opens the details. The play button starts the app. Both layouts look right.
5. Auto rotate is on in the quick settings of the phone (put it back after). Turn the phone sideways on Apps, then back.
   You should see: Sideways the banner is one short line beside the search, without the picture, and its text is not cut.

Result: Pass / Fail / N/A · note:

### A-REC — A52s: the recording bar, the last 5 seconds and 30 seconds  (`artbuild` · switch: none)

In a chat with your own second account. The message is sent only in step 4.

1. Tap the microphone and speak.
   You should see: The bar has the colour of your sent bubble. A white dot pulses. The wave moves with your voice.
2. Go on until 0:25.
   You should see: The time turns to a white chip with coloured digits, and "5 s left" counts down (on a narrow phone only the chip).
3. Go on until 0:30.
   You should see: The recording stops by itself. The wave and the dot get quiet; the time reads well.
4. Send it. Record again for 3 seconds and tap the bin.
   You should see: The first one is sent as a voice message. The bin discards the second one. While you press the bin its sign stays visible.

Result: Pass / Fail / N/A · note:

### A-CHAT — A52s: a chat with code, the format bar and the notice  (`artbuild` · switch: none)

1. Open the chat of W-CHAT. Look at the short code and the code block.
   You should see: The tile and the panel look as on Windows. A long code line wraps inside the bubble; no sideways scroll.
2. Type a text, select one word, tap **Aa** and tap B.
   You should see: The format bar is a full row with four big buttons, over the keyboard. The marks stand round the word.
3. Scroll the chat up and down fast.
   You should see: Smooth, as before.

Result: Pass / Fail / N/A · note:

### A-CANVAS — A52s: dark, the seven canvases and Contours  (`artbuild` · switch: none)

Theme is Dark.

1. Account › Chat appearance. Tap each of the seven canvases and look at the preview.
   You should see: One grey for every received bubble. A clear colour of its own for every sent bubble: Aurora violet, Spixi indigo.
2. Background › Contours. Open a chat and scroll.
   You should see: Thin smooth rings, no seam. The scroll is smooth.
3. Put your own canvas and background back.
   You should see: They are back.

Result: Pass / Fail / N/A · note:

### A-ACCOUNT — A52s: Account, Backup and Downloads  (`artbuild` · switch: none)

1. Scroll Account from the top to the end, in light and in dark.
   You should see: Soft glass cards, air above each label, smooth scroll.
2. Open Backup, Downloads, About and Contributors.
   You should see: Backup: a page with a lock. Downloads without files: a drawing with a pink arrow. All drawings come in one time and are then still.

Result: Pass / Fail / N/A · note:

### A-TEXT — A52s: the text of the phone at 130 %  (`artbuild` · switch: none)

Phone Settings › Display › Font size and style. Note your own value first.

1. Set the text size to about 130 % (two or three steps up). Open Spixi: Chats, Apps, Account, a chat.
   You should see: All text is there. No text runs over a drawing, the X or a button. The banner grows and does not cut its text.
2. Open the recording bar for some seconds, the format bar, and Add contact.
   You should see: The time fits in the bar. All four format buttons can be seen.
3. Put the text size back.
   You should see: The phone has its own text size again.

Result: Pass / Fail / N/A · note:

### A-LOCK — A52s: the Lock screen and reduced motion  (`artbuild` · switch: none)

1. Account › Security & privacy › App lock On. Close Spixi from the app switcher and open it.
   You should see: The Lock screen: rings in two corners, a soft light, the logo. The unlock works. Then put App lock back as it was.
2. Phone Settings › Accessibility › turn "Remove animations" on. Open Apps in Spixi.
   You should see: The banner is still: no light, no confetti. Turn the phone setting back.

Result: Pass / Fail / N/A · note:

### A-EMPTY — A52s or emulator: the welcome slides and the empty screens  (`artbuild` · switch: none)

ONLY on the emulator or a spare phone with a NEW account. Never Delete account on a test account. No spare phone and no emulator: mark N/A.

1. Install the same apk there with your usual line and open it. Look at the four welcome slides.
   You should see: One family of drawings: indigo shapes, the mascot, a phone or a card. Each comes in one time.
2. Create an account. Look at Chats, Contacts, Apps and Wallet while they are empty.
   You should see: A drawing, a title, a text and a button on each. Nothing is cut.
3. Contacts › Add contact › Scan QR code, before you ever allowed the camera there.
   You should see: A glass card "Scan a QR code" with a violet tile and the button **Allow camera**.

Result: Pass / Fail / N/A · note:

## Apple (later)

### I-BUILD — Mac and iPhone: the build with the new pages  (`artbuild` · switch: none)

After the Windows and Android part. The html changed: the wipe is needed.

1. On the Mac: quit Spixi with Cmd+Q. Run this line in Terminal.
   ```
   cd ~/Documents/GitHub/Spixi; git --no-optional-locks status --short && git fetch -q origin && git switch -q work/artbuild && git pull -q --ff-only && git log -1 --oneline && echo "core: $(git -C ../Ixian-Core log --oneline -1)"
   ```
   You should see: No file name first (a file name = a local change: stop and ask in the main chat). Then one commit line and **core: 097341a**.
2. Run this line. It wipes and builds the Mac app; the build text goes into a file on the Desktop.
   ```
   cd ~/Documents/GitHub/Spixi; rm -rf Spixi/obj Spixi/bin Spixi-PushService/obj Spixi-PushService/bin; dotnet build Spixi/Spixi.csproj -f net10.0-maccatalyst -c Debug > ~/Desktop/artbuild-build.txt 2>&1; echo "exit=$?"; grep -E ': error ' ~/Desktop/artbuild-build.txt | head -3
   ```
   You should see: **exit=0** and no error line.
3. Run this line. It starts Spixi.
   ```
   cd ~/Documents/GitHub/Spixi; NEW="$PWD/$(find Spixi/bin/Debug/net10.0-maccatalyst -maxdepth 2 -name Spixi.app | head -1)"; open "$NEW"
   ```
   You should see: Spixi opens. Apps shows the dark indigo banner with the fan.
4. Build and run on the iPhone the way you always do (a plain build after the wipe, then Run).
   You should see: The same banner on the iPhone.

Result: Pass / Fail / N/A · note:

### I-LOOK — iPhone: the screens of the Android part  (`artbuild` · switch: none)

1. Do A-CHATS 1, A-APPS, A-CANVAS and A-ACCOUNT on the iPhone, in light and in dark.
   You should see: The same looks as on the A52s. The banner and the scroll are smooth. No drawing is missing.
2. Do A-REC and A-CHAT 1 and 2 on the iPhone.
   You should see: The same results. The signs in the bar and the code panel are sharp.
3. Lock screen: turn App lock On, close and open Spixi, then put it back.
   You should see: The rings and the light show; the unlock works.

Result: Pass / Fail / N/A · note:

### I-MAC — Mac: a short look  (`artbuild` · switch: none)

1. Chats, Apps (pointer on the banner and a tile), Wallet, Account, a chat, in light and in dark.
   You should see: The same looks as on Windows. The pointer answers on the tiles and the banner.

Result: Pass / Fail / N/A · note:
