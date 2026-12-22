# Walk — artbatch3 (only the changed cards)

The same cards are the page "Spixi walk — artbatch3" (https://claude.ai/artifact/VqBkDcohB8aFXrS58NaVKa; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

The branch is **`work/artbatch3`**, made on `work/artbatch2`. It changes the look only: a flat tonal button, a weaker glass, Chat info on glass, the dark chats, the update card on a very narrow page, a new title on welcome screen 2 and a lighter swipe on the welcome. No C#, no bridge change, no switch. This sheet has ONLY the changed cards, and two cards of the sheet `docs/walk-winstore.md` (W-GATE8 and W-GATE9: W-8 and W-9 there, word for word, with a screenshot; ruling 2699).

Your test accounts and their data stay (L149): **never** Delete account on a test account, never `adb uninstall`, never `pm clear`; on the A52s every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The walk sends no message and no IXI, and makes no account.

★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. After a close, **wait 5 seconds** before the next start. The label texts are the English ones.

A matter of taste is a note, not a Fail: write what you do not like in the note.

Do each numbered step and compare it with the line "You should see". Then mark the card. At the end press **Copy results** and paste them in the main chat. Windows first, then Android. iPhone and Mac come later.

## Set-up

### S-BUILD — The branch work/artbatch3, wipe, build for Windows  (`set-up` · switch: none)

Your PC clone is on `work/artbatch2`. The A52s and the Windows Debug build hold the build of `work/artbatch2` too. Step 2 goes to the new branch. The phone gets its build in A-BUILD.

1. Close Visual Studio and Spixi. Run this line (no changed file may show; else save it first).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: **##** and the branch **work/artbatch2**, with no changed file listed.
2. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git switch work/artbatch3; git pull --ff-only
   ```
   You should see: **Switched to branch 'work/artbatch3'** (or a new branch that tracks origin/work/artbatch3) and no error.
3. Run this line. It checks that artbatch2 is inside, that you have the pushed branch, and that the new update card is in the built page. Only this branch has it.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git merge-base --is-ancestor af7224fd27836373091076799c25b3e06b1dfd31 HEAD; $b = $LASTEXITCODE; "base=" + ($b -eq 0) + " same=" + ((git rev-parse HEAD) -eq (git rev-parse origin/work/artbatch3)) + " look=" + [bool](Select-String -Path "Spixi\Resources\Raw\html\index.html" -SimpleMatch "--upd-art" -Quiet)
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
   You should see: A flat button in one pale blue. It has a light at its top and a soft edge: the build is old, do step 4 again.

Result: Pass / Fail / N/A · note:

## Windows

### W-BUTTON — The tonal button is flat  (`artbatch3` · switch: none)

The pale blue button, for example **Add app** on Apps.

1. Press **Ctrl+F5**. Theme Dark. Open Apps and look at **Add app**.
   You should see: One flat colour, like the other buttons. No light at the top, no edge, no shadow.
2. Put the pointer on it. Then press and hold it, slide off and let go.
   You should see: The colour changes under the pointer, and again when pressed. It stays flat. The text reads well in all three.
3. Theme Light: do steps 1 and 2 again.
   You should see: The same three flat states.

Result: Pass / Fail / N/A · note:

### W-GLASS — The glass, in light and in dark  (`artbatch3` · switch: none)

Your pick for the glass: **step 2, with half of its light ("2 middle. And less glassy")**. Nothing is sent and nothing is saved in this card.

1. Press **Ctrl+F5**. Account › Theme › **Light**. Look at Account and scroll to its end.
   You should see: Every group of rows is a glass card. You can tell it from the ground at once. All text reads well.
2. Open Apps, the grid and the list. Then open Account › Contacts.
   You should see: The apps and the list of contacts have the same glass as Account.
3. Wallet › **Send**, then go back. Wallet › **Receive**, then go back.
   You should see: The lists stand on the same glass. "Send to an address" and "Show my address" read well.
4. Account › Security & privacy › **Change Spixi password**. Type nothing; go back.
   You should see: The fields stand on a glass card. The edge of each field can be seen.
5. Account › Theme › **Dark**. Do steps 1 to 4 again.
   You should see: The same screens on dark glass. You can tell each card from the ground, and all text reads well.

Result: Pass / Fail / N/A · note:

### W-INFO — Chat info: a person, a group, a bot  (`artbatch3` · switch: none)

Change nothing here. If a question opens, choose Cancel.

1. Press **Ctrl+F5**. Theme Light. Open a chat with a person. Click the info sign (an i in a circle) at the top right of the chat.
   You should see: Chat info. Its groups of rows (for example Delete chat history and Remove contact) are glass cards like those of Account.
2. Put the pointer on **Delete chat history**, then on the tiles under the name (for example **Mute**). Press and hold the row, slide off the card and let go.
   You should see: The row and the tiles change their colour under the pointer, and the row again when pressed. The colour stays inside the round corners of the card. No question opens.
3. Open a group and click its info sign. Put the pointer on a member and on **Leave group**. Do not click.
   You should see: The members and the other rows are on glass. Each row answers the pointer.
4. Open a chat with a bot and click its info sign. You have no bot: write "no bot" in the note.
   You should see: The same glass as in the group.
5. Theme Dark. Do steps 1 to 4 again.
   You should see: Dark glass. You can tell the cards from the ground, all text reads well, and the rows answer the pointer.

Result: Pass / Fail / N/A · note:

### W-CANVAS — Dark: the seven canvases with Contours, Waves and Dunes  (`artbatch3` · switch: none)

Your picks: the received bubble **3 (strong)**, the ground **3 (strong)**. Use a chat that has a WIDE received message (three lines or more).

1. Press **Ctrl+F5**. Theme Dark. Account › Chat appearance: Bubble colour **Auto**, Background **Contours**. Click each canvas: Mist, Iris, Spixi, Meadow, Aurora, Dusk, Ocean. Look at the preview each time.
   You should see: On all seven you see the shape of the received bubble at once. The sent bubble has a clear colour of its own. Name and time read well.
2. Take the seven canvases one by one. Open the chat each time and scroll until the wide received message stands at the top, near the upper right corner.
   You should see: The bubble does not melt into the light of the corner. You see its shape well on all seven. If not: write the name of the canvas in the note.
3. Background **Waves**. Do steps 1 and 2 again.
   You should see: The same: the shape of the bubble is clear.
4. Background **Dunes**. Do steps 1 and 2 again.
   You should see: The shape is clear on the brightest fold too.
5. Put your own canvas, background, bubble colour and theme back.
   You should see: They are back.

Result: Pass / Fail / N/A · note:

### W-UPDATE — The update card: normal and very narrow  (`artbatch3` · switch: none)

The card is shown by hand. It has a second form for a page under 360 px. The window of Spixi stops at 384 px, but in a wide window the list of chats can go down to 280 px.

1. Press **Ctrl+F5**. Make the window wide, so that the list and a chat stand side by side. Double-click the line between them.
   You should see: The list has its normal width.
2. Click in the list on Chats and press **F12** › Console. Run this line (if it refuses the paste, type **allow pasting**, press Enter, paste again).
   ```
   showWarning('New version of Spixi (0.9.30) is available. Please update for best experience.')
   ```
   You should see: Above the search: the card "Spixi 0.9.30 is available" with the dusk land and a LARGE peek at the lower right. The text does not lie on the peek.
3. Pull the line between the list and the chat to the left, as far as it goes.
   You should see: The peek gets SMALL and stands at the lower right. The text uses the width above it. No word lies on the peek or on the X, and nothing is cut.
4. Double-click the line. Then click the X of the card.
   You should see: First the normal card with the large peek comes back. Then the X closes it.
5. Now the layout of a phone. Run this line in PowerShell.
   ```
   Start-Process msedge "file:///C:/Users/Damir/Claude/Projects/Spixi%20Rework%20Of%20Frontend/Spixi/Spixi/Resources/Raw/html/index.html?mobile=1"
   ```
   You should see: Edge shows a Spixi page.
6. In that Edge page press **F12** and click in the panel that opens. Press **Ctrl+Shift+M**: a bar with the size comes above the page. Type **340** as the width. Then run this line in the Console.
   ```
   setCaps('updateHelp,hints'); showWarning('New version of Spixi (0.9.30) is available. Please update for best experience.')
   ```
   You should see: The card above the search in its narrow form: the text in the full width, a small peek at the lower right.
7. Type **420** as the width.
   You should see: The normal card with the large peek. Then close Edge.

Result: Pass / Fail / N/A · note:

### W-WELCOME — The welcome with the mouse (a second, empty data folder)  (`artbatch3` · switch: none)

No account is made. The line in `ixian.cfg` sends Spixi to an EMPTY folder; your test account stays where it is. W-TITLE takes the line out again.

1. Close Spixi. Wait 5 seconds. Run this line.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; $old = @(); if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }) }; Set-Content $cfg ($old + "spixiUserFolder = SpixiWalkArt3"); Get-Content $cfg
   ```
   You should see: It prints the file with the line **spixiUserFolder = SpixiWalkArt3**.
2. Wait 5 seconds. Press **Ctrl+F5**.
   You should see: The welcome with the peek. If your test account opens instead: close Spixi, delete nothing, report it in the main chat.
3. Press the mouse button on the text and pull slowly to the left. Stop in the middle, pull back, let go. Then pull from screen 1 to 4 and back.
   You should see: The land and the text follow the mouse. The peeks take their new places when you let go. Nothing jumps when you let go.
4. Pull fast, ten times.
   You should see: No freeze that you can see. Each pull changes the screen.
5. On screen 1 pull to the right. On screen 4 pull to the left.
   You should see: The text gives a little and comes back. The land does NOT move past its end.
6. Click the four dots. Click a dot and press the arrow keys ← and →. Then touch nothing for 20 seconds.
   You should see: Each click and each key changes the screen. Then the screens change by themselves.

Result: Pass / Fail / N/A · note:

### W-TITLE — Welcome screen 2: the new title, in English and German  (`artbatch3` · switch: none)

Still in the second data folder. Steps 4 and 5 go back to your own.

1. Go to screen 2 (the lock).
   You should see: The title **Encrypted chats.** with one sentence under it.
2. Make the window as small as you can, then normal again.
   You should see: The title is not cut. It does not lie on the picture, the dots or the buttons.
3. Open the language button and choose **Deutsch**. Look at screen 2 in a normal and in a small window. Then choose English again.
   You should see: The title **Verschlüsselte Chats.**. It is not cut in the small window.
4. Close Spixi. Wait 5 seconds. Run this line. It takes the folder line out.
   ```
   $cfg = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg"; if (Test-Path $cfg) { $old = @(Get-Content $cfg | Where-Object { $_ -notmatch '^\s*spixiUserFolder' }); if ($old.Count) { Set-Content $cfg $old } else { Remove-Item $cfg } }; Test-Path $cfg
   ```
   You should see: **False** when the file is gone, **True** when other lines stay (no error).
5. Press **Ctrl+F5**.
   You should see: Your Windows test account opens on Chats. (The empty folder SpixiWalkArt3 stays in Documents.)

Result: Pass / Fail / N/A · note:

## Windows, two gate cards of the winstore sheet

Before W-GATE8: open Process Explorer. Spixi.exe › Properties › Environment must show WEBVIEW2_USER_DATA_FOLDER; else write that in the note. Leave Process Explorer open for both cards, before you click.

### W-GATE8 — A web link does not hand the variable on  (`winstore` · switch: WinStoreFolder (launch route: web link))

Route Utils.openExternal, web (Windows Launcher). This build does NOT remove the variable on this route (the external-open method is frozen); this card decides whether it must. Close every browser window first, so the click starts the browser. Edge "Startup boost" keeps Edge running with no window: in Task Manager end every Microsoft Edge process first, or note N/A.

1. Close every browser window. In Spixi: Account › About › Links › **Website**.
   You should see: The browser opens spixi.io.
2. In Process Explorer find the process that started at your click (a green row). Right-click › Properties › tab **Environment** — in every case, also when it is not under Spixi.exe in the tree (note its parent).
   You should see: **No WEBVIEW2_USER_DATA_FOLDER** line in its Environment tab. No new process started (the browser was already running): N/A with that note.
3. Take a screenshot of the Environment tab with the process name and its parent in the picture, and save it as Claude outputs\_transfer\gate-w8.png
   You should see: The file **gate-w8.png** is in that folder.

Result: Pass / Fail / N/A · note:

### W-GATE9 — A mail link does not hand the variable on  (`winstore` · switch: WinStoreFolder (launch route: mail link))

Route Utils.openExternal, mail (Windows Launcher). This build does NOT remove the variable on this route; this card decides whether it must. If no mail app is set up, Windows asks for one: N/A with that note.

1. In Spixi: Account › Language › **Report a translation problem**.
   You should see: The mail app opens with a new mail (do not send it).
2. In Process Explorer find the process that started at your click (a green row). Right-click › Properties › tab **Environment** — in every case, also when it is not under Spixi.exe in the tree (note its parent).
   You should see: **No WEBVIEW2_USER_DATA_FOLDER** line in its Environment tab. Close the mail without sending.
3. Take a screenshot of the Environment tab with the process name and its parent in the picture, and save it as Claude outputs\_transfer\gate-w9.png
   You should see: The file **gate-w9.png** is in that folder.

Result: Pass / Fail / N/A · note:

## Android

### A-BUILD — A52s: build and install  (`artbatch3` · switch: none)

The phone holds the build of `work/artbatch2`. The new build goes over it; your data stays. The phone is unlocked and on USB. Run `use-a52s.ps1` first, as always.

1. Close Visual Studio. Run this line. It wipes only the Android build folder and `obj`.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\artbatch3-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**.
3. Run this line. It installs the new build over the old one.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: **Success**.
4. Open Spixi on the phone. Look at Chats, then at Apps.
   You should see: Your chats are there. The button **Add app** is flat.

Result: Pass / Fail / N/A · note:

### A-WELCOME — A52s: the welcome with the finger  (`artbatch3` · switch: none)

The welcome needs a new account, and the test phone keeps its account: **never** Delete account. So the phone opens the welcome PAGE of this build in Chrome, over USB, from your PC. No account, no data.

1. Open a NEW PowerShell window and run this line. Leave the window open.
   ```
   $h = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\Resources\Raw\html"; adb -d reverse tcp:8099 tcp:8099; $l = New-Object Net.HttpListener; $l.Prefixes.Add("http://localhost:8099/"); $l.Start(); adb -d shell am start -a android.intent.action.VIEW -d "http://localhost:8099/intro.html"; while ($l.IsListening) { $c = $l.GetContext(); $f = ""; try { $f = [IO.Path]::GetFullPath((Join-Path $h ($c.Request.Url.LocalPath.TrimStart("/")))) } catch { }; if ($f -and $f.StartsWith($h + "\") -and (Test-Path -LiteralPath $f -PathType Leaf)) { $b = [IO.File]::ReadAllBytes($f); if ($f -like "*.html") { $c.Response.ContentType = "text/html; charset=utf-8"; $b = [Text.Encoding]::UTF8.GetBytes([Text.Encoding]::UTF8.GetString($b).Replace("window.location.href = outbox.shift();", "outbox.shift();")) } elseif ($f -like "*.js") { $c.Response.ContentType = "text/javascript; charset=utf-8" } elseif ($f -like "*.css") { $c.Response.ContentType = "text/css; charset=utf-8" }; $c.Response.OutputStream.Write($b, 0, $b.Length) } else { $c.Response.StatusCode = 404 }; $c.Response.Close() }
   ```
   You should see: Chrome on the phone shows the welcome with the peek. Tap reload one time: then it is surely the page of this build.
2. Swipe slowly with the finger from screen 1 to 4 and back. Stop in the middle of a swipe and go back.
   You should see: The land and the text follow the finger. Screen 2 has the title **Encrypted chats.**
3. Swipe fast, ten times.
   You should see: **No freeze that you can see.** You see a freeze: Fail. Small jumps: write them in the note.
4. On screen 1 swipe to the right. On screen 4 swipe to the left.
   You should see: The land does NOT move past its end. The text gives a little and comes back.
5. Swipe, and tap a dot at once. Then tap **Restore existing account** and go back.
   You should see: Every tap works the first time. If a tap in the first half second after a very fast swipe does nothing, write it in the note: Chrome itself can drop that tap.
6. Close the tab. Close the PowerShell window. Run this line in another window.
   ```
   adb -d reverse --remove tcp:8099
   ```
   You should see: No red text.

Result: Pass / Fail / N/A · note:

### A-CANVAS — A52s: dark, the seven canvases  (`artbatch3` · switch: none)

Theme is Dark. Use a chat that has a WIDE received message.

1. Account › Chat appearance: Bubble colour **Auto**, Background **Contours**. Tap each of the seven canvases and look at the preview.
   You should see: On all seven you see the shape of the received bubble at once (your picks: bubble **3 (strong)**, ground **3 (strong)**).
2. On Aurora, Ocean and Meadow open the chat and scroll until the wide received message stands at the upper right.
   You should see: The bubble does not melt into the light of the corner.
3. Do steps 1 and 2 with **Waves**, then with **Dunes**.
   You should see: The same. The scroll is as smooth as before.
4. Put your own canvas, background, bubble colour and theme back.
   You should see: They are back.

Result: Pass / Fail / N/A · note:

### A-LOOK — A52s: Account and Chat info, in light and in dark  (`artbatch3` · switch: none)

Change nothing here. If a question opens, choose Cancel.

1. Theme Light. Scroll Account from the top to the end.
   You should see: Glass cards that you can tell from the ground at once (your pick: **step 2, with half of its light ("2 middle. And less glassy")**). The scroll is smooth.
2. Open a chat with a person and tap the info sign (an i in a circle) at the top right. Do the same in a group, and with a bot if you have one.
   You should see: Chat info has the same glass cards. All rows read well.
3. Press the row **Delete chat history** in the chat info of the person, hold it, slide off and let go.
   You should see: The row changes its colour while you hold it, inside the round corners of the card.
4. Theme Dark. Do steps 1 to 3 again.
   You should see: The same on dark glass.
5. Still Dark: Account › Contacts › **Add contact**. Look at the two choices, then close the sheet. Then Wallet: tap a payment, tap **See details**, and close it. Put your own theme back.
   You should see: The two choices, and the details of the payment, stand on cards that you can tell from the sheet.

Result: Pass / Fail / N/A · note:

### A-PRESS — A52s: a long press selects one word  (`artbatch3` · switch: none)

This card looks for a fault that is not explained yet: a long press that selects a whole sentence. Send nothing.

1. Open a chat. Type `Hello brave new world ` (with a space at the end). Touch and hold the word **brave** until it is selected, then let go.
   You should see: ONE word is selected, and the format bar comes under the field.
2. Tap behind the last letter, so that nothing is selected. Touch and hold a word again. Do this until you have five tries.
   You should see: Five times ONE word, and five times the format bar.
3. Delete the text. Open a SECOND chat and do steps 1 and 2 there. Then delete the text.
   You should see: The same, five times.
4. A whole sentence was selected, one time or more: mark Fail. Write in the note the chat, the text in the field, each step that you did before it, and the name of your keyboard.
   You should see: Your steps are in the note. It never came: write "10 of 10".

Result: Pass / Fail / N/A · note:

## iPhone and Mac, later

### I-LOOK — iPhone: the build and the look  (`artbatch3` · switch: none)

After the Windows and Android part. The pages changed: the wipe is needed.

1. On the Mac: quit Spixi with Cmd+Q. Run this line in Terminal.
   ```
   cd ~/Documents/GitHub/Spixi; git --no-optional-locks status --short && git fetch -q origin && git switch -q work/artbatch3 && git pull -q --ff-only && git log -1 --oneline && echo "core: $(git -C ../Ixian-Core log --oneline -1)"
   ```
   You should see: No file name first (a file name = a local change: stop and ask in the main chat). Then one commit line and **core: 097341a**.
2. Run this line. It wipes the build folders.
   ```
   cd ~/Documents/GitHub/Spixi; rm -rf Spixi/obj Spixi/bin Spixi-PushService/obj Spixi-PushService/bin; echo wiped
   ```
   You should see: **wiped**.
3. Build and run on the iPhone the way you always do.
   You should see: Spixi opens with your account. On Apps the button **Add app** is flat.
4. Do A-LOOK and A-CANVAS on the iPhone.
   You should see: The same results as on the A52s.

Result: Pass / Fail / N/A · note:

### I-WELCOME — iPhone: the welcome with the finger  (`artbatch3` · switch: none)

Safari on the iPhone opens the welcome page from the Mac. Both are in the same Wi-Fi. Do I-LOOK 1 first.

1. On the Mac run this line in Terminal. Leave it open. It prints an address.
   ```
   cd ~/Documents/GitHub/Spixi; T=$(mktemp -d); cp -R Spixi/Resources/Raw/html/ "$T"; sed -i "" "s/window.location.href = outbox.shift();/outbox.shift();/" "$T/intro.html"; IP=$(ipconfig getifaddr en0); echo "http://$IP:8099/intro.html"; cd "$T"; python3 -m http.server 8099 --bind "$IP"
   ```
   You should see: An address that starts with **http://** and ends with **/intro.html**. (macOS may ask about incoming connections: Allow.)
2. Type that address in Safari on the iPhone. Do A-WELCOME 2 to 5.
   You should see: The same results, and no freeze that you can see. Then press Ctrl+C in the Terminal.

Result: Pass / Fail / N/A · note:

### I-MAC — Mac: a short look  (`artbatch3` · switch: none)

Do I-LOOK 1 and 2 first.

1. Run this line. It builds the Mac app; the build text goes into a file on the Desktop.
   ```
   cd ~/Documents/GitHub/Spixi; dotnet build Spixi/Spixi.csproj -f net10.0-maccatalyst -c Debug > ~/Desktop/artbatch3-build.txt 2>&1; echo "exit=$?"; grep -E ': error ' ~/Desktop/artbatch3-build.txt | head -3
   ```
   You should see: **exit=0** and no error line.
2. Run this line. It starts Spixi.
   ```
   cd ~/Documents/GitHub/Spixi; NEW="$PWD/$(find Spixi/bin/Debug/net10.0-maccatalyst -maxdepth 2 -name Spixi.app | head -1)"; open "$NEW"
   ```
   You should see: Spixi opens.
3. Look at Account, Apps, Chat info and a chat, in light and in dark. Put the pointer on **Add app** and on some rows.
   You should see: The same looks as on Windows. The button is flat. The rows answer the pointer.

Result: Pass / Fail / N/A · note:
