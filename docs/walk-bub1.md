# Walk — bub1 (the look of the chat bubbles, and three dots beside a message)

The same cards are the page "Spixi walk — bub1" (one card per row, numbered steps, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

You need Windows and the A52s, each with its own test account, and the two are contacts of each other. Spixi is set to **English** on both. Start Spixi on Windows with **Ctrl+F5**. Never `adb uninstall`, never `pm clear`, never Delete account. **No card sends IXI.** If the main chat gave you ONE build for several batches, that build is the right one and the card B-BUILD is N/A.

Do each numbered step and compare it with the line "You should see". Then mark the card. At the end press **Copy results** and paste them in the main chat.

## Cards

### B-BUILD — The build of work/bub1 on Windows and on the A52s  (`set-up` · switch: none)

1. Close Visual Studio and Spixi. Run this line.
   ```
   cd "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git switch work/bub1; git pull --ff-only; "same=" + ((git rev-parse HEAD) -eq (git rev-parse origin/work/bub1)) + $(if (Select-String -Path "Spixi\Resources\Raw\html\spixi.bundle.js" -Pattern "c-round" -Quiet) { " build=NEW" } else { " build=OLD" })
   ```
   You should see: no error, and **same=True build=NEW**.
2. Run this line. It wipes the build folders.
   ```
   $r = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { "NOT wiped" } else { "wiped" }
   ```
   You should see: **wiped**. NOT wiped: close every Spixi and Visual Studio window and run it again.
3. The A52s is unlocked and on USB (run `use-a52s.ps1` first, as always). Run this line. It builds and installs the phone build over the old one; it takes several minutes.
   ```
   cd "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $f = "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\bub1-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; if ($LASTEXITCODE -eq 0) { adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk }
   ```
   You should see: **exit=0** and **Success**. Open Spixi on the phone: your chats are there.
4. Open SPIXI.sln, the **Debug** configuration, the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your Windows test account and your chats.

Result: Pass / Fail / N/A · note:

### W-FILE — Needs both devices: a file on its way  (`bub1` · switch: none)

Take a file of 20 MB or more that is no picture (a PDF or a ZIP file).

1. On Windows send the file to the phone. Look at once at your own message, before the phone takes the file.
   You should see, on Windows: the name of the file, and one line under it: **Waiting · keep Spixi open**. On the left a round button with a cross.
2. Look at the message on the phone.
   You should see: a round button with an arrow down, the name, and one line with the size and **Tap to load**. If the phone loads it by itself, go on.
3. Tap the message on the phone.
   You should see, on the phone: a ring runs around the arrow, and the line says for example **42% · keep Spixi open**. On Windows: the same, with an arrow up and to the right, and the cross is gone.
4. Wait for the end.
   You should see, on both: the sign of the file (for example PDF) in place of the round button, and its type and size. The bubble did not grow and did not shrink.
5. Click the message on Windows, then tap it on the phone.
   You should see: the file opens, on each device.

Result: Pass / Fail / N/A · note:

### B-STOP — Needs both devices: a file is stopped and goes on  (`bub1` · switch: none)

1. On Windows send another file of 20 MB or more. On the phone tap it, and wait until the line shows about 20 %.
   You should see: the ring and the per cent run.
2. Close Spixi on Windows. On the phone go back to the list of chats, wait 30 seconds, and open the chat again.
   You should see: the line says **Paused** and the per cent. The bubble does not say "Tap to load".
3. Start Spixi on Windows with Ctrl+F5 and open the chat. Wait up to two minutes.
   You should see, on the phone: the per cent runs again, and at the end the sign of the file. If it does not go on, write how long you waited.
4. On Windows send one more file and at once click the cross in the round button, before the phone takes it.
   You should see: the message goes, as before (if Spixi asks first, confirm). The phone does not load this file.

Result: Pass / Fail / N/A · note:

### B-PAY — Needs both devices: the payment cards  (`bub1` · switch: none · no IXI)

1. Open a chat that has payments, on Windows and on the phone.
   You should see: on the left the face of the other person with a small circle: a green arrow down for money that came, an arrow up for money that went. Then the label, the amount and the time. A payment that is done has a small tick beside the time.
2. Click the face on one payment that is done.
   You should see: its details, as before. Close them.
3. On the phone open the chat with Windows. Tap + › **Request** and ask for **0.01**.
   You should see, on Windows: the request with the buttons **Decline** and **Pay 0.01 IXI**, side by side. On the phone: **You requested · Pending** with a small clock, and **Cancel request**.
4. On Windows click **Decline**, and confirm if Spixi asks.
   You should see, on Windows: **You declined**, the amount is struck through, a small cross, and no buttons. On the phone: **Request declined**.

Result: Pass / Fail / N/A · note:

### B-CALL — Needs both devices: the call cards  (`bub1` · switch: none)

1. Call Windows from the phone. Do not answer on Windows; end the call on the phone after some seconds.
   You should see, on Windows: a card with the face and a small red telephone sign, the words **Missed call** in red, the time, and one round button with a telephone.
2. On Windows click the round button. Answer on the phone, wait 5 seconds and end the call.
   You should see, on both: a card with the kind of the call, and under it how long it was and the time in one line. No red.

Result: Pass / Fail / N/A · note:

### B-APP — Needs both devices: an app invite  (`bub1` · switch: none)

1. On Windows invite the phone to a mini app that both have: + › **App invite**.
   You should see, on the phone: a card with a coloured picture area on top, the sign of the app in it, the name of the app, **Invited you to join**, and the buttons **Decline** and **Join**. On Windows: a small card with the sign of the app, **Invite sent** and a small clock, with **Cancel** and **Launch app**.
2. On the phone tap **Decline**.
   You should see, on the phone: the card is small now: **You declined this invite**. No picture area, no buttons.
3. Invite again, and tap **Join**. Close the app and go back to the chat.
   You should see: the small card says **You joined this app** and has one round button. The button opens the app again.

Result: Pass / Fail / N/A · note:

### B-QUOTE — Windows and the A52s: quotes in light and dark  (`bub1` · switch: none)

1. In a chat reply to a text, to a photo and to a file: one time on Windows, one time on the phone.
   You should see: each quote is a box with round corners, with a straight line on its left side. In a bubble of the other side the box and the line have the colour of the person that is quoted; in your own bubble the line is white. A long text has two lines and then three points. While you write the reply, the line over the field is as thick.
2. Change the theme of Spixi (Light / Dark) and look again.
   You should see: every quote reads well. No quote is a black box.
3. Open Chat appearance and try three or four bubble colours. Look at a quote in one of your own bubbles each time.
   You should see: the name and the text in the quote read well on each colour.

Result: Pass / Fail / N/A · note:

### B-WAIT — Needs both devices: a photo, a GIF and a voice message that wait  (`bub1` · switch: none)

1. On the phone open Account › Privacy and set **Load pictures and GIFs** to off. From Windows send a photo, and then a GIF (paste a link of a GIF from tenor.com that ends with .gif).
   You should see, on the phone: the photo is a calm square with one round button with an arrow and its size. The GIF is a clear tile with an edge, a round button, and the words **Tap to load · tenor.com**.
2. Tap the photo, then the GIF.
   You should see: both load. The photo comes in the same square; the messages under it do not move.
3. In a group with both devices record a voice message on Windows and send it. Look at it on the phone before you tap it.
   You should see: if the voice message is not on the phone yet, the round button has an arrow down, and the line says **Tap to load** with a size. If it has a play sign and a length, it is loaded already: write that in the note.
4. Tap the round button.
   You should see: it loads and plays, and then it shows its length.
5. Set **Load pictures and GIFs** back to what it was.

Result: Pass / Fail / N/A · note:

### W-DOTS — Windows, with the mouse and the keyboard: three dots beside a message  (`bub1` · switch: none)

1. Point with the mouse at a message of the other side, at one of yours, at a file and at a payment.
   You should see: a round button with three dots beside each one (on the left of your own messages). There is no reply arrow. A call card has no button.
2. Click the three dots of a short message. Wait one second, then click the same place again.
   You should see: the same menu as with the right mouse button, beside the message, with **Reply** on top; the page does not go dark. The second click closes it. Open it again and click **Reply**: the quote stands over the field. Press Escape.
3. Double-click on the empty place beside a message.
   You should see: the quote stands over the field, as before. Press Escape.
4. Click into the field and press **Shift+Tab** until a message has a frame. Go with the arrow up to a plain text message of the other side, then press **Tab**.
   You should see: the frame goes from message to message; after Tab the three dots of this message have the frame.
5. Press **Enter**, look, then press **Escape**.
   You should see: the menu opens (press Tab: a sign in it has a frame). After Escape the menu is gone and the three dots have the frame again.

Result: Pass / Fail / N/A · note:

## iPhone, later

### I-LOOK — iPhone: the look of the bubbles  (`bub1` · switch: none)

Do this on the next iPhone build that has this batch; the pages changed, so `obj` and `bin` are wiped before it.

1. Open a chat that has a payment, a call, a file, a photo, a voice message and a quote. Look at it in light and in dark.
   You should see: the same look as on the A52s. No text runs out of its bubble, no round button is cut, and nothing has a blue or grey frame that the A52s does not have.
2. Press long on a message.
   You should see: the menu as before. There are no three dots beside a message on a phone.

Result: Pass / Fail / N/A · note:

## Harness proof (not a card)
These need a state that the app shows rarely, or a value that the eye cannot measure, so they stand on the tests in `scripts/pins-bub1/` (their deliberate breaks: `breaks.mjs`):
- Two fast taps load, cancel, call or join one time (F1, F4, C1, A1). No GIF asks a server before the tap (F5).
- The names for a screen reader, for each state (F1 to F5, P1, C1, R3). The contrast of a quote for 12 colours of persons and 25 bubble colours, and of the round button (Q2, R2).
- The size of a card does not change with its state at 390 px in English: measured in Chrome (`docs/review-brief-bub1.md` § 3).
