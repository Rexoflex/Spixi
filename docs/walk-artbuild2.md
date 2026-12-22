# Walk — the art train (artbuild2 + artbatch2, the final sheet)

The same cards are the page "Spixi walk — the art train" (https://claude.ai/artifact/RmaeSXMJVbt2TvysTtnLQo; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

The branch is **`work/artbatch2`**: the art of `artbuild` and `artbuild2`, then batch 2 (rulings 2600, 2604, 2606, 2607, 2608, 2682, 2683): a **TEST build on its own branch**. It has the new pictures, the four full-screen welcome screens, the format bar that opens on a selection, Dunes as a third chat background, and small pieces. No C#, no bridge change, no switch. This is the FULL art walk and the only one for the train.

★ **You walk ONE time, on this branch. Do not merge before the walk.** After it you decide if the art goes in before or after the launch (ruling 2600).

Your test accounts and their data stay (L149): **never** Delete account on a test account, never `adb uninstall`, never `pm clear`; on the A52s every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The walk sends no IXI and makes no account.

★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. After a close, **wait 5 seconds** before the next start. The label texts are the English ones.

A matter of taste is a note, not a Fail: write what you do not like in the note. **Not in this build**: a change of WHEN a tip shows, and the plus menu of a chat in colour (you refused it).

One card is open at a time. Do each numbered step, compare with the blue line, tap the number to tick it. Then mark the card: it opens the next one. At the end press **Copy results** and paste them in the main chat. Windows + Android first, then iPhone + Mac.

## Set-up

### S-BUILD — The one build card: the branch work/artbatch2, wipe, build for Windows  (`set-up` · switch: none)

Your PC clone is on `work/artbuild` today; step 2 goes to the final branch. Do NOT build for the phone yet: A-MEASURE first measures the build that is on the A52s now.

1. Close Visual Studio and Spixi. Run this line (no changed file may show; else save it first).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: **##** and the current branch, with no changed file listed.
2. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git switch work/artbatch2; git pull --ff-only
   ```
   You should see: **Switched to branch 'work/artbatch2'** (or a new branch that tracks origin/work/artbatch2) and no error.
3. Run this line. It checks that the first art build is inside, that you have the pushed branch, and that batch 2 (Dunes) is in the built pages.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git merge-base --is-ancestor c014a027fadeea702faf52365d7f3ba83c215e94 HEAD; $b = $LASTEXITCODE; "base=" + ($b -eq 0) + " same=" + ((git rev-parse HEAD) -eq (git rev-parse origin/work/artbatch2)) + " look=" + [bool](Select-String -Path "Spixi\Resources\Raw\html\spixi.chat-pattern.css" -SimpleMatch "uri-dunes" -Quiet)
   ```
   You should see: **base=True same=True look=True**.
4. Run this line (Visual Studio and Spixi are closed). It wipes the two build folders. It also deletes `ixian.cfg` in the build folder; without it Spixi opens your normal data folder.
   ```
   $r = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { "NOT wiped" } else { "wiped" }
   ```
   You should see: **wiped**. NOT wiped: close every Spixi and Visual Studio window and run it again.
5. Open SPIXI.sln, the **Debug** configuration, the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your Windows test account.
6. Open the tab Apps. Look at the button **Add app** at the top right.
   You should see: It has a light at its top and a soft edge. A flat button: the build is old, do step 4 again.

Result: Pass / Fail / N/A · note:

## Windows

### W-WELCOME — The four welcome screens (a second, empty data folder)  (`artbuild2` · switch: none)

No account is made in this card. The line in `ixian.cfg` sends Spixi to an EMPTY folder; your test account stays where it is. W-START takes the line out again.

1. Close Spixi. Wait 5 seconds. Run this line.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkArt2"); Get-Content $cfg
   ```
   You should see: It prints the file with the line **spixiUserFolder = SpixiWalkArt2**.
2. Wait 5 seconds. Press **Ctrl+F5**.
   You should see: The welcome screen: a full-size picture, a figure (the peek) behind a white bubble with three crossed-out signs. No logo at the top. If your test account opens instead: close Spixi, delete nothing, report it in the main chat.
3. Click the four dots, one after the other. Then click a dot and press the arrow keys ← and →.
   You should see: The land and the things move sideways; the two peeks stay and take a new place. The title stands on the same line on all four screens. Screen 2 = the lock and the new title **Encrypted. Only they can read it.** with one sentence under it, 3 = "25 IXI", 4 = the chess board.
4. Press the mouse button on the text of screen 1 and pull it to the right (past the start). Then go to screen 4 and pull to the left (past the end).
   You should see: At both ends the text gives a little and comes back. The land does NOT move past its end.
5. Touch nothing for 20 seconds.
   You should see: The screens change by themselves. Nothing jumps.

Result: Pass / Fail / N/A · note:

### W-WELSIZE — The welcome in a small window, a wide window and in German  (`artbuild2` · switch: none)

Still in the second data folder.

1. Make the window as small as you can, then very wide and low, then full screen.
   You should see: The picture gets smaller or larger with the window. The text, the dots and the two buttons are never cut and never lie on each other. In a low and wide window the two peeks stand at the left and the right of the text; in a low one of middle width they stand under the text, beside the buttons; in a low and narrow one only the land and the sky stay.
2. Open the language button and choose Deutsch. Look at the four screens in a small window. Then choose English again.
   You should see: The German text is not cut; the picture gives way to it. Screen 2 says **Verschlüsselt. Nur die andere Person kann es lesen.**

Result: Pass / Fail / N/A · note:

### W-START — Create, Restore and back to your own data folder  (`artbuild2` · switch: none)

Create NO account: you only look.

1. Click **Create new account**. Look, then click the Back arrow. Click **Restore existing account**. Look, then go back.
   You should see: Both forms look as before: thin rings in the corners, no land behind them. Restore shows the new picture (a file, a lock, the peek). Back on the welcome the figure does not jump in again.
2. Close Spixi. Wait 5 seconds. Run this line. It takes the folder line out.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }); if ($old.Count) { Set-Content $cfg $old } else { Remove-Item $cfg } }; Test-Path $cfg
   ```
   You should see: **False** when the file is gone, **True** when other lines stay (no error).
3. Press **Ctrl+F5**.
   You should see: Your Windows test account opens on Chats. (The empty folder SpixiWalkArt2 stays in Documents.)

Result: Pass / Fail / N/A · note:

### W-EMPTY — The empty screens: Chats, Contacts, Apps, Wallet  (`artbuild2` · switch: none)

The page of the build in Edge with phone rules: no account and no data. Your own account is not empty.

1. Run this line in PowerShell. Make the Edge window as narrow as you can.
   ```
   Start-Process msedge "file:///C:/Users/Damir/Claude/Projects/Spixi%20Rework%20Of%20Frontend/Spixi/Spixi/Resources/Raw/html/index.html?mobile=1"
   ```
   You should see: Edge shows a Spixi page.
2. In that Edge page press **F12** › Console (if it refuses the paste, type **allow pasting**, press Enter, paste again). Run this line.
   ```
   ['clearChats','clearChatsDone','clearContacts','clearPaymentActivity','clearApps','clearAppsDone'].forEach(f=>window[f]&&window[f]())
   ```
   You should see: Chats: a drop-shaped picture with the peek and a speech bubble, "No chats yet", the button "Start a chat".
3. Click Apps, Wallet, and on Chats the contacts sign at the top right.
   You should see: Apps: the peek with three app tiles. Wallet: payment rows, a coin and the peek. Contacts: the peek and a dashed place with a plus. Each picture comes in one time and is then still.
4. In the Console run this line. Look at the same screens in the light theme. Then close Edge.
   ```
   document.documentElement.dataset.theme = 'light'
   ```
   You should see: The same pictures; they read well on the light page.

Result: Pass / Fail / N/A · note:

### W-UPDATE — Chats: the update card  (`artbuild2` · switch: none)

The card is shown by hand: this build is not older than the server version.

1. On Chats press **F12** › Console. Run this line (if it refuses the paste, type **allow pasting**, press Enter, paste again).
   ```
   showWarning('New version of Spixi (0.9.30) is available. Please update for best experience.')
   ```
   You should see: ABOVE the search: a card "Spixi 0.9.30 is available" with a dusk land and a large peek at the lower right. It comes in one time; nothing on it moves or blinks after that.
2. Read the three lines. Make the window narrow, then wide.
   You should see: The text never lies on the peek. In a wide window the peek keeps its size and the land goes on to the left.
3. Go to Wallet, then Chats. Click the X of the card.
   You should see: The card does not play its entrance again. The X closes it.
4. The place on a phone: run this line in PowerShell and make the window as narrow as you can.
   ```
   Start-Process msedge "file:///C:/Users/Damir/Claude/Projects/Spixi%20Rework%20Of%20Frontend/Spixi/Spixi/Resources/Raw/html/index.html?mobile=1"
   ```
   You should see: Edge shows a Spixi page.
5. In that Edge page press **F12** › Console and run this line.
   ```
   setCaps('updateHelp,hints'); showWarning('New version of Spixi (0.9.30) is available. Please update for best experience.')
   ```
   You should see: On the phone layout too the card stands ABOVE the search. Close Edge.

Result: Pass / Fail / N/A · note:

### W-SHEETS — The sheets: one size for all  (`artbuild2` · switch: none)

Each line only shows a sheet: its buttons do nothing here.

1. Run this line in PowerShell. Make the Edge window as narrow as you can.
   ```
   Start-Process msedge "file:///C:/Users/Damir/Claude/Projects/Spixi%20Rework%20Of%20Frontend/Spixi/Spixi/Resources/Raw/html/index.html?mobile=1"
   ```
   You should see: Edge shows a Spixi page.
2. In that Edge page press **F12** › Console (if it refuses the paste, type **allow pasting**, press Enter, paste again). Run this line. It shows seven sheets, one each 4 seconds: Download photos, Waiting, Your first IXI, Voice, Before you pay, How people find you, Rating.
   ```
   ['autodl','offline','firstixi','mic','pay','addrhelp',0].forEach((id,i)=>setTimeout(()=>{Spixi.dismissTopOverlay();setTimeout(()=>id?Spixi.showMomentSheet({id,host:document.body,strings:SL,ctx:{name:'Mia'}}):Spixi.showRatingNudge({host:document.body,illustration:'rating'}),450)},i*4000))
   ```
   You should see: The picture has the same height in all seven and fills the top from edge to edge. The sheet has the same height each time. The title and the text stand in the middle between the picture and the button.
3. Run this line: "Translated with AI" and "Before you open".
   ```
   ['lang','app'].forEach((id,i)=>setTimeout(()=>{Spixi.dismissTopOverlay();setTimeout(()=>Spixi.showMomentSheet({id,host:document.body,strings:SL,ctx:{app:'Blitz Chess',caps:'Storage,MultiUser'}}),450)},i*5000))
   ```
   You should see: Two bubbles "Hello" in the first one, and NO white star beside them (they are out). The second one is higher: it lists what the app may do.
4. Close Edge. The same on the desktop: in Spixi press F12 › Console and run the line of step 2.
   You should see: The same seven pictures in the middle of the window, one size. Esc closes the last one.

Result: Pass / Fail / N/A · note:

### W-BACKUP — Backup: the screen and the reminder have two pictures  (`artbuild2` · switch: none)

1. Account › Backup.
   You should see: A drop-shaped picture: a file with a lock, no figure.
2. Go to Chats, press **F12** › Console and run this line. Do not press "Back up now".
   ```
   Spixi.showBackupNudge({ host: document.body, illustration: 'backup', strings: SL })
   ```
   You should see: A sheet "Don’t forget to back up". Its picture is wide, from edge to edge: the file with the lock in a night land. "Not now" closes it.

Result: Pass / Fail / N/A · note:

### W-WHATSNEW — What’s new: six pages  (`artbuild2` · switch: none)

1. Account › About › What’s new. Go through the six pages, in dark and in light.
   You should see: The things in front are the ones you know. Behind them is a new land for each page (dusk, night, day). The text and the button read well.
2. Wait 5 seconds on page 1.
   You should see: The land is still. Only the things in front move a little, as before.
3. Close What’s new and open it again with the keyboard (Enter on the row). Touch no mouse. Look for the blue ring, then press **Tab** three times.
   You should see: The ring is on a BUTTON at once, and each Tab goes to the next button. It never disappears into the picture.

Result: Pass / Fail / N/A · note:

### W-HOWTO — How to use Spixi: six steps  (`artbuild2` · switch: none)

1. Account › How to use Spixi. Open the six steps one after the other.
   You should see: One picture each, all of one family. Step 3 "Send IXI in a chat" shows a bubble with a coin and 25. Step 6 "Stay private" shows the peek behind the crossed-out signs.
2. Open step 2, then Contacts › Add contact.
   You should see: The same picture: the peek with a QR card.

Result: Pass / Fail / N/A · note:

### W-BUTTON — The tonal button: rest, pointer, pressed  (`artbuild2` · switch: none)

The pale blue button, for example **Add app** on Apps.

1. Apps, theme Dark: look at **Add app**. Put the pointer on it. Press and hold it, then slide off.
   You should see: At rest a light at the top and a soft edge. Under the pointer the colour changes. Pressed: it looks pushed in. The text reads well in all three.
2. Theme Light: the same.
   You should see: The same three states.

Result: Pass / Fail / N/A · note:

### W-DOWNLOADS — Downloads without files  (`artbuild2` · switch: none)

Only when your Downloads list is empty. Else write N/A.

1. Account › Downloads.
   You should see: A picture with the peek, photos and a blue arrow; then the line "Files you receive in chats appear here."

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

### W-CONTOURS — Contours and Waves, in light and in dark  (`artbuild` + `artbatch2` · switch: none)

1. Account › Chat appearance › Background › Contours. Open a chat, in light and in dark.
   You should see: Thin, smooth rings like a map. No edges and no seam between the tiles. The text reads well on it. **In dark** the lines have the colours of the canvas, and a soft light stands in two corners.
2. Theme Dark. Background › Waves. Look at a chat on Mist, Aurora and Dusk.
   You should see: The waves have colours too (blue to violet on Mist, green to violet on Aurora, pink on Dusk). In light nothing is new.
3. In dark on Aurora, Ocean and Meadow scroll until a WIDE received message stands at the top, near the light in the upper right corner.
   You should see: There the grey bubble is about as bright as the ground; only its grey, its edge and its shadow keep it apart. **Can you see its shape well?** Write yes or no in the note: this is a point for you to decide.
4. Make the window very wide, then narrow.
   You should see: The pattern stays even. No line is cut.
5. Background › None, look at the preview and at a chat. Then put your own background back.
   You should see: None: no lines and no corner light, in the preview and in the chat. Then your own background is back.

Result: Pass / Fail / N/A · note:

### W-CHAT — A chat: the notice and the code  (`artbuild` · switch: none)

Use a chat with your own second account.

1. Send this text: `` Use `git pull` first ``. Then send a message with three back-ticks, a new line, `node a.mjs`, a new line and three back-ticks.
   You should see: The short code is a small filled tile. The block is a panel with a thin strip on top and a code sign. The other side shows the same in its own colours.
2. Open a chat that has the encryption notice at the top. Click "How it works".
   You should see: The notice is a glass card with a violet tile. The link opens its sheet.

Result: Pass / Fail / N/A · note:

### W-FORMAT — The format bar opens when you select text  (`artbatch2` · switch: none)

Any chat with your own second account. Send nothing.

1. Type `Hello brave new world`. Double-click the word **brave**.
   You should see: The format bar comes by itself: one full row ABOVE the field with four big buttons. The field does not move. The last message moves up; the bar does not cover it.
2. Click **B**. Look at the B button. Click **B** again.
   You should see: `*brave*`, the word stays selected and the B button is filled with the colour of your sent bubble. The second click takes the marks out and the button is pale again.
3. Click one time in the text (nothing is selected).
   You should see: The bar goes away and the messages come down.
4. Pull the mouse over some words. Then select with **Shift + ←**. Then press **Ctrl+A**. Then triple-click.
   You should see: Each time the bar comes when the selection is done. No click puts marks in the text by itself.
5. With text selected press **Esc**. Then click in the text and select a word again.
   You should see: Esc closes the bar; the text stays. The new selection opens it again.
6. Click in the text, then click **Aa**. Type some letters. Click **Aa** again.
   You should see: The bar that Aa opened stays while nothing is selected. The second click closes it.

Result: Pass / Fail / N/A · note:

### W-DUNES — Dunes, the third background  (`artbatch2` · switch: none)

1. Account › Chat appearance. Look at **Background** and touch nothing.
   You should see: Four tiles: None, Contours, Waves, Dunes. The one that you had is still chosen (Waves when you never chose one).
2. Click **Dunes**. Look at the preview. Open a chat.
   You should see: Wide soft folds in the colours of the canvas, no lines.
3. Make the window as wide as the screen, then narrow.
   You should see: You do not see the same fold two times side by side. The text and the bubbles read well.
4. Theme Dark and Light, and the canvases Mist, Iris, Aurora and Ocean.
   You should see: The folds take the colours of each canvas. In dark the received bubbles stay clear on the brightest fold.
5. Close Spixi, wait 5 seconds, press **Ctrl+F5**, open the same chat.
   You should see: Dunes at once. No other pattern shows first.
6. Put your own background and canvas back.
   You should see: They are back.

Result: Pass / Fail / N/A · note:

### W-GROUP — A group chat: names, links, the Owner badge, a file name  (`artbatch2` · switch: none)

A group with messages of other people. Send only in step 3, in a group of your own test accounts.

1. Open the group, in dark and in light. Look at the names.
   You should see: Each name is bold and goes from one tone to a second tone of the colour of the picture of this person. Every name reads well.
2. Look at the owner of the group and at a message with a link.
   You should see: The badge "Owner" and the link are indigo (they were teal). The pointer on the link makes it a little stronger.
3. Send a file with the name `Budget 2027.xlsx` (any small file with this name).
   You should see: The card says **Budget 2027.xlsx**, with the space.

Result: Pass / Fail / N/A · note:

### W-PAY — Send and Receive: the lists  (`artbatch2` · switch: none)

Nothing is sent.

1. Wallet › **Send**, in dark and in light. Then go back.
   You should see: The list of contacts stands on the same soft glass as the groups of Account. "Send to an address" has a violet-blue round sign.
2. Wallet › **Receive**. Choose a contact, take it out again, go back.
   You should see: "Show my address" and the list have the same glass and the same sign. The circles of the list work as before.

Result: Pass / Fail / N/A · note:

### W-TIP — A tip closes smoothly and stands above the search  (`artbatch2` · switch: none)

The tip is shown by hand; nothing is stored in your account by the page in Edge.

1. Run this line in PowerShell.
   ```
   Start-Process msedge "file:///C:/Users/Damir/Claude/Projects/Spixi%20Rework%20Of%20Frontend/Spixi/Spixi/Resources/Raw/html/index.html?desktop=1"
   ```
   You should see: Edge shows a Spixi page with the desktop layout.
2. In that Edge page press **F12** › Console (if it refuses the paste, type **allow pasting**, press Enter, paste again). Run this line and wait 5 seconds.
   ```
   setCaps('hints,updateHelp'); setHints(JSON.stringify({firstSeen:Date.now()-864e6,lastShown:0,done:[],off:false,now:Date.now()})); showWarning('')
   ```
   You should see: The tip "Your backup is your account" comes ABOVE the search.
3. Click in the page beside the tip, then press **Tab** some times.
   You should see: The ring goes to the tip first (Learn more, X), then to the search.
4. Click the X.
   You should see: The tip gets lower and goes; the search and the list move up smoothly, without a jump.
5. Reload the page. Run the line of step 2 again and wait for the tip. Then run this line.
   ```
   showWarning('New version of Spixi (0.9.30) is available. Please update for best experience.')
   ```
   You should see: Only the update card. The tip is gone; two cards never stand together. Close Edge.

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

## Android

### A-MEASURE — A52s: the speed before and after, and the build  (`artbuild2` · switch: none)

The pages are bigger (index 672 → 715 KB, chat 998 → 1,015 KB, the shared script 2,184 → 2,291 KB, the welcome page 280 → 295 KB; each: the base → this build). The cold start fails its budget today (ruling 1517); the budget for a chat open is 120 ms. The first measure is taken on the build that the phone HAS now: the first art build (`work/artbuild` @ `c014a027`), NOT the base. So the two runs show what `artbuild2` and `artbatch2` add. Step 1 reads the version from the phone. App lock is Off, the phone is unlocked on USB, and no card stands above the search on Chats. Run `use-a52s.ps1` first, as always.

1. Run this line. It prints what the phone has.
   ```
   adb -d shell dumpsys package com.ixilabs.spixi.dev | findstr /i "versionName lastUpdateTime"
   ```
   You should see: A version and the day of the last install. Write both in the note. If you installed another build after the first art build, write which one.
2. Run this line. Do not touch the phone.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk.ps1" -Steps coldstart,chat-intent -Repeats 5
   ```
   You should see: The last line is **RESULT: OK**. Write the name of the run folder in the note (`OLD =`).
3. Close Visual Studio. Run this line. It wipes only the Android build folder and `obj`.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
4. Run the build line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\artbatch2-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**.
5. Run this line. It installs the new build over the old one; your data stays.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: **Success**.
6. Open Spixi one time, wait until Chats shows, open one chat, go back. Then run the measure line again.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk.ps1" -Steps coldstart,chat-intent -Repeats 5
   ```
   You should see: **RESULT: OK**. Write the name of the second run folder in the note (`NEW =`). Compare the two `summary.md`: `coldstart` (both numbers) and `chat-intent`. The colour map of the script does not know the new look: a step with "no data" is written in the note as "no data", it is not a Fail.

Result: Pass / Fail / N/A · note:

### A-WELCOME — A52s: the four welcome screens with the finger  (`artbuild2` · switch: none)

The welcome of the app itself needs a new account, and the test phone keeps its account: **never** Delete account. So the phone opens the welcome PAGE of this build in Chrome, over USB, from your PC. Chrome is the same engine as the app’s page. No account, no data.

1. Open a NEW PowerShell window and run this line. Leave the window open.
   ```
   $h = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\Resources\Raw\html"; adb -d reverse tcp:8099 tcp:8099; $l = New-Object Net.HttpListener; $l.Prefixes.Add("http://localhost:8099/"); $l.Start(); adb -d shell am start -a android.intent.action.VIEW -d "http://localhost:8099/intro.html"; while ($l.IsListening) { $c = $l.GetContext(); $f = ""; try { $f = [IO.Path]::GetFullPath((Join-Path $h ($c.Request.Url.LocalPath.TrimStart("/")))) } catch { }; if ($f -and $f.StartsWith($h + "\") -and (Test-Path -LiteralPath $f -PathType Leaf)) { $b = [IO.File]::ReadAllBytes($f); if ($f -like "*.html") { $c.Response.ContentType = "text/html; charset=utf-8"; $b = [Text.Encoding]::UTF8.GetBytes([Text.Encoding]::UTF8.GetString($b).Replace("window.location.href = outbox.shift();", "outbox.shift();")) } elseif ($f -like "*.js") { $c.Response.ContentType = "text/javascript; charset=utf-8" } elseif ($f -like "*.css") { $c.Response.ContentType = "text/css; charset=utf-8" }; $c.Response.OutputStream.Write($b, 0, $b.Length) } else { $c.Response.StatusCode = 404 }; $c.Response.Close() }
   ```
   You should see: Chrome on the phone shows the welcome with the peek. If it shows an error page: tap reload one time.
2. Swipe slowly with the finger from screen 1 to 4 and back. Stop in the middle of a swipe and go back.
   You should see: The land and the text follow the finger. The peeks take their new places when you let go.
3. Swipe fast, ten times.
   You should see: **Is it smooth?** Write in the note what you see: smooth, small jumps, or late. This is the most important mark of the card.
4. On screen 1 swipe to the right. On screen 4 swipe to the left.
   You should see: The land does NOT move past its end. The text gives a little and comes back.
5. Tap the dots, the language button, then the two buttons one after the other (and Back).
   You should see: Every tap works the first time, also directly after a swipe.
6. Auto rotate on: turn the phone sideways, swipe, turn it back.
   You should see: Sideways the two peeks stand at the left and the right, beside the text or the buttons. Nothing is cut.
7. Phone Settings › Accessibility › turn "Remove animations" on. Reload the page. Touch nothing for 20 seconds. Then swipe. Then turn the phone setting back.
   You should see: No screen changes by itself. A swipe changes the screen without a movement, after you let go.
8. Close the tab. Close the PowerShell window. Run this line in another window.
   ```
   adb -d reverse --remove tcp:8099
   ```
   You should see: No red text.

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

### A-CHAT — A52s: a chat with code and the notice  (`artbuild` · switch: none)

1. Open the chat of W-CHAT. Look at the short code and the code block.
   You should see: The tile and the panel look as on Windows. A long code line wraps inside the bubble; no sideways scroll.
2. Scroll the chat up and down fast.
   You should see: Smooth, as before.

Result: Pass / Fail / N/A · note:

### A-FORMAT — A52s: the format bar and the menu of the phone  (`artbatch2` · switch: none)

★ The most important card of batch 2. Any chat with your own second account. Send nothing.

1. Type `Hello brave new world ` (with a space at the end). Touch and hold the word **brave** until it is selected, then let go.
   You should see: The menu of the phone (Cut, Copy, …) above the word. The format bar with four big buttons UNDER the field, between the field and the keyboard. **Every one of the four buttons can be seen**; the blue handles do not lie on their signs.
2. Tap **B**. Tap **I**. Then tap **I** and **B** again.
   You should see: Each tap works the first time. The marks come and go round the word, the word stays selected, and the button of the active format is filled.
3. With the word selected tap **Copy** in the menu of the phone. Select another word and tap **Cut**. Touch and hold in the field and tap **Paste**.
   You should see: Copy, Cut and Paste can be reached and work as always.
4. Go to the end of the chat. Select a word in the field and look at the newest message.
   You should see: The newest message moves up with the field. Nothing covers it.
5. Tap behind the last letter (nothing is selected).
   You should see: The format bar goes away and the messages come down.
6. Type a new word and select it AT ONCE (no space after it).
   You should see: The bar comes too. If it does not: Fail, and write the name of your keyboard in the note.
7. Select a word and pull a blue handle over more words. Then choose **Select all** in the menu of the phone.
   You should see: The text does not jump away from the finger. The bar stays under the field.
8. Tap in the text, then tap **Aa**, type a letter, tap **Aa** again. In a group: tap **Aa** and type `@`. Then record a voice message for 2 seconds and discard it.
   You should see: The bar of Aa stays with nothing selected and closes on the second tap. The list of names and the recording bar are never covered by the format bar.

Result: Pass / Fail / N/A · note:

### A-DUNES — A52s: Dunes, and Contours and Waves in dark  (`artbatch2` · switch: none)

1. Account › Chat appearance › Background › **Dunes**. Open a long chat and scroll fast, in dark and in light.
   You should see: Wide soft folds in the colours of the canvas. The scroll is as smooth as before.
2. Close Spixi from the app switcher, open it, open the same chat.
   You should see: Dunes at once; no other pattern shows first.
3. Theme Dark: Background › Contours, then Waves, on Mist, Aurora and Ocean.
   You should see: The lines have the colours of the canvas, with a soft light in two corners. The scroll is smooth. On Aurora and Ocean a wide received bubble at the upper right is about as bright as the ground: write in the note if you see its shape well.
4. Put your own background, canvas and theme back.
   You should see: They are back.

Result: Pass / Fail / N/A · note:

### A-GROUP — A52s: a long group chat with the new names  (`artbatch2` · switch: none)

The names are painted in a way that is new in the app; the A52s is the slow phone.

1. Open your longest group chat. Scroll up and down fast for 20 seconds.
   You should see: **Is it smooth?** Write in the note: smooth, small jumps, or late. No name is missing or comes late.
2. Look at the names, the "Owner" badge, a link and a file.
   You should see: Two tones in each name; badge and link are indigo; a file name with a space keeps its space.
3. Wallet › **Send**, go back, **Receive**, go back.
   You should see: The lists stand on soft glass; the address sign is violet-blue.

Result: Pass / Fail / N/A · note:

### A-TIP — A52s: a tip closes smoothly  (`artbatch2` · switch: none)

A real tip comes at most one time in 7 days. So the phone opens the page of this build in Chrome over USB, as in A-WELCOME. No account, no data.

1. Open a NEW PowerShell window and run this line. Leave the window open.
   ```
   $h = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\Resources\Raw\html"; adb -d reverse tcp:8099 tcp:8099; $l = New-Object Net.HttpListener; $l.Prefixes.Add("http://localhost:8099/"); $l.Start(); adb -d shell am start -a android.intent.action.VIEW -d "http://localhost:8099/index.html"; while ($l.IsListening) { $c = $l.GetContext(); $f = ""; try { $f = [IO.Path]::GetFullPath((Join-Path $h ($c.Request.Url.LocalPath.TrimStart("/")))) } catch { }; if ($f -and $f.StartsWith($h + "\") -and (Test-Path -LiteralPath $f -PathType Leaf)) { $b = [IO.File]::ReadAllBytes($f); if ($f -like "*.html") { $c.Response.ContentType = "text/html; charset=utf-8"; $b = [Text.Encoding]::UTF8.GetBytes([Text.Encoding]::UTF8.GetString($b).Replace("window.location.href = outbox.shift();", "outbox.shift();").Replace("</body>", '<script>setTimeout(function(){setCaps("hints,updateHelp");setHints(JSON.stringify({firstSeen:Date.now()-864e6,lastShown:0,done:[],off:false,now:Date.now()}));showWarning("")},1500)</script></body>')) } elseif ($f -like "*.js") { $c.Response.ContentType = "text/javascript; charset=utf-8"; $b = [Text.Encoding]::UTF8.GetBytes([Text.Encoding]::UTF8.GetString($b).Replace(" w.location.href = outbox.shift();", " outbox.shift();")) } elseif ($f -like "*.css") { $c.Response.ContentType = "text/css; charset=utf-8" }; $c.Response.OutputStream.Write($b, 0, $b.Length) } else { $c.Response.StatusCode = 404 }; $c.Response.Close() }
   ```
   You should see: Chrome on the phone shows a Spixi page. After about 6 seconds the tip "Your backup is your account" stands above the search.
2. Tap the X of the tip.
   You should see: The tip gets lower and goes; the search moves up smoothly, without a jump.
3. Close the tab. Close the PowerShell window. Run this line in another window.
   ```
   adb -d reverse --remove tcp:8099
   ```
   You should see: No red text.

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
2. Open Backup, How to use Spixi (six steps), About › What’s new, and Downloads.
   You should see: New pictures of one family. Each comes in one time and is then still. Downloads shows its picture only when the list is empty.

Result: Pass / Fail / N/A · note:

### A-TEXT — A52s: the text of the phone at 130 %  (`artbuild2` · switch: none)

Phone Settings › Display › Font size and style. Note your own value first.

1. Set the text size to about 130 % (two or three steps up). Open Spixi: Chats, Apps, Account, a chat.
   You should see: All text is there. No text runs over a drawing, the X or a button. The banner grows and does not cut its text.
2. Open the recording bar for some seconds, select a word in the field (the format bar), and open Add contact.
   You should see: The time fits in the bar. All four format buttons can be seen.
3. The welcome at this text size: do steps 1 and 2 of A-WELCOME again (Chrome follows the text size of the phone).
   You should see: The picture is smaller, the text is larger. Nothing is cut and nothing lies on the buttons.
4. Put the text size back.
   You should see: The phone has its own text size again.

Result: Pass / Fail / N/A · note:

### A-LOCK — A52s: the Lock screen and reduced motion  (`artbuild` · switch: none)

1. Account › Security & privacy › App lock On. Close Spixi from the app switcher and open it.
   You should see: The Lock screen: rings in two corners, a soft light, the logo. The unlock works. Then put App lock back as it was.
2. Phone Settings › Accessibility › turn "Remove animations" on. Open Apps in Spixi.
   You should see: The banner is still: no light, no confetti. Turn the phone setting back.

Result: Pass / Fail / N/A · note:

## Apple (later)

### I-BUILD — Mac and iPhone: the build with the new pages  (`artbuild2` · switch: none)

After the Windows and Android part. The html changed: the wipe is needed.

1. On the Mac: quit Spixi with Cmd+Q. Run this line in Terminal.
   ```
   cd ~/Documents/GitHub/Spixi; git --no-optional-locks status --short && git fetch -q origin && git switch -q work/artbatch2 && git pull -q --ff-only && git log -1 --oneline && echo "core: $(git -C ../Ixian-Core log --oneline -1)"
   ```
   You should see: No file name first (a file name = a local change: stop and ask in the main chat). Then one commit line and **core: 097341a**.
2. Run this line. It wipes and builds the Mac app; the build text goes into a file on the Desktop.
   ```
   cd ~/Documents/GitHub/Spixi; rm -rf Spixi/obj Spixi/bin Spixi-PushService/obj Spixi-PushService/bin; dotnet build Spixi/Spixi.csproj -f net10.0-maccatalyst -c Debug > ~/Desktop/artbatch2-build.txt 2>&1; echo "exit=$?"; grep -E ': error ' ~/Desktop/artbatch2-build.txt | head -3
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

### I-WELCOME — iPhone: the welcome with the finger  (`artbuild2` · switch: none)

The same idea as A-WELCOME: Safari on the iPhone opens the welcome page from the Mac. Both are in the same Wi-Fi.

1. On the Mac run this line in Terminal. Leave it open. It prints an address.
   ```
   cd ~/Documents/GitHub/Spixi; T=$(mktemp -d); cp -R Spixi/Resources/Raw/html/ "$T"; sed -i "" "s/window.location.href = outbox.shift();/outbox.shift();/" "$T/intro.html"; IP=$(ipconfig getifaddr en0); echo "http://$IP:8099/intro.html"; cd "$T"; python3 -m http.server 8099 --bind "$IP"
   ```
   You should see: An address that starts with **http://** and ends with **/intro.html**. (macOS may ask about incoming connections: Allow.)
2. Type that address in Safari on the iPhone. Do A-WELCOME 2 to 6.
   You should see: The same results; the swipe is smooth. Then press Ctrl+C in the Terminal.

Result: Pass / Fail / N/A · note:

### I-FORMAT — iPhone: the format bar and the menu of the phone  (`artbatch2` · switch: none)

1. In a chat type `Hello brave new world `. Double-tap the word **brave**.
   You should see: The menu of the phone (Cut, Copy, …) above the word. The format bar UNDER the field, over the keyboard. Every one of the four buttons can be seen and tapped.
2. Do A-FORMAT 2 to 8.
   You should see: The same results: the filled button, Cut, Copy and Paste, the newest message, the bar closes.

Result: Pass / Fail / N/A · note:

### I-LOOK — iPhone: the screens of the Android part  (`artbuild` · switch: none)

1. Do A-CHATS 1, A-APPS, A-CANVAS, A-ACCOUNT, A-DUNES and A-GROUP on the iPhone, in light and in dark.
   You should see: The same looks as on the A52s (Dunes, the coloured lines, the names in two tones). The banner and the scroll are smooth. No drawing is missing.
2. Do A-REC and A-CHAT 1 on the iPhone.
   You should see: The same results. The signs in the bar and the code panel are sharp.
3. Lock screen: turn App lock On, close and open Spixi, then put it back.
   You should see: The rings and the light show; the unlock works.

Result: Pass / Fail / N/A · note:

### I-MAC — Mac: a short look  (`artbuild` · switch: none)

1. Chats, Apps (pointer on the banner and a tile), Wallet, Account, a chat, in light and in dark.
   You should see: The same looks as on Windows. The pointer answers on the tiles and the banner.
2. Do W-FORMAT 1 to 4 and W-DUNES 2 and 3 on the Mac.
   You should see: The bar stands above the field and does not cover the last message. Dunes shows no repeat in a wide window.

Result: Pass / Fail / N/A · note:
