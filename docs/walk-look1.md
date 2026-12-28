# Walk — look1 (Android: the font of the phone; the new colours of welcome screen 1)

The same cards are the private page "Spixi walk · look1" (https://claude.ai/artifact/V14zp9vRTEVBZVWZSuytfY): one card open at a time, "Do" by device, "You should see", "If it is different". This file and the page are made from ONE card list.

★ **NOT YET: this needs the joined build.** The branch `work/look1` is one batch of a train. The main chat tells you when the build with it is there. There is no build card here.

New here: (1) Android: Spixi shows the font that the phone uses for its text, as WhatsApp does. The switch `flagPhoneFont` is ON; OFF = Roboto, as before. (2) The first welcome screen has the picked colours. No switch.

6 cards, about 22 minutes (an estimate): five on the phones, one on Windows and the A52s.

- Only TEST accounts: never your own account.
- **Never Delete account**, never `adb uninstall`, never `pm clear`. No payment in this walk.
- After a close, wait 5 seconds before the next start.
- Spixi is set to **English** on every device.
- Connect only one phone at a time for a line with `adb`.

## Part 1 · The font of the phone · about 17 minutes

### M-FONT — Motorola: the same chat with the old font and with the font of the phone

You need: Motorola. Time: about 6 minutes. Part 1 · switch: phonefont (its row in Developer).
- "Spixi" on the Motorola = the **test** Spixi of the new build, with a test account and one chat with some messages.
- The font is found one time at the start of Spixi. So after each change you close Spixi and start it again.

1. **Motorola:** Open **WhatsApp**, open a chat. Look at the letters **a**, **g**, **t** and at the numbers of the time. Take a screenshot.
   You should see: This is the font of the phone. You compare with it.
2. **Motorola:** Open the test **Spixi**. Go to **Account** › **Developer**, the card "Release flags (a change acts after a restart)". Switch the last row OFF: **Android: the font of the phone in Spixi**. Close Spixi (swipe it out of the open apps), wait 5 seconds, start it again. Open the chat with some messages and take a screenshot.
   You should see: The letters are **not** those of WhatsApp: this is Spixi as it was before.
   If it is different: The row is not there: this is an old build. Stop. No **Developer** in Account: tap the Spixi logo at the top of Chats ten times, fast. Still the letters of WhatsApp: look if the row is OFF, restart the phone and look again. Still the same: mark Fail.
3. **Motorola:** Go to the same row and switch it ON. Close Spixi, wait 5 seconds, start it again. Open the same chat and take a screenshot. Look at the three screenshots one after the other.
   You should see: Spixi has the letters of WhatsApp now. The names in the chat list are a bit bolder than before. This is right: the font of the phone has no middle step.
   If it is different: Spixi looks as in step 2: restart the phone and look again. Still the old font: connect the Motorola to the PC, only this phone. Run the line, copy the result into the note and mark Fail.
   ```
   adb -d logcat -d | Select-String "\[FONT\]|phonefont"
   ```

Result: Pass / Fail / N/A · note:

### M-LOOK — Motorola: nothing is cut, nothing is covered

You need: Motorola. Time: about 4 minutes. Part 1 · switch: phonefont ON.

1. **Motorola:** Look at the list of the chats. Open a chat. Look at short and long messages, and at the time at the end of a bubble. Write a message of three lines. Do not send it, or send it to your other test account.
   You should see: No word is cut in the middle of its height. The time does not lie on the text. Long names end with "…".
   If it is different: Take a screenshot and write in the note where it is.
2. **Motorola:** Go to **Wallet**, tap **Send**, choose a contact. Type **1234567** with the keys of Spixi. Look, then go back. **Send nothing**.
   You should see: The amount is on one line and whole. All keys are in their rows.
   If it is different: Take a screenshot and mark Fail.
3. **Motorola:** Go through **Apps** and **Account**, open **Theme**, **Language** and **Chat appearance**. Look at the titles at the top: is the lower end of a **g** or a **p** cut?
   You should see: Titles, rows and buttons are whole.
   If it is different: The lower end of a letter is cut: take a screenshot. It is a small thing that can be mended.

Result: Pass / Fail / N/A · note:

### M-START — Motorola: the start, no jump and no empty text

You need: Motorola. Time: about 2 minutes. Part 1 · switch: phonefont ON.

1. **Motorola:** Close Spixi and start it again, five times. Look at the first moment when the chats come. Open a chat each time and look at its first moment.
   You should see: The text is there at once, in the right font. It does not change its letters or its place after it came.
   If it is different: The letters change after a moment, or a place stays empty: how often of five? Write it in the note and mark Fail. One page has the old font until you open it again: write how often. This is the way out when the phone is slow. One time of the five is no Fail; two or more: Fail.

Result: Pass / Fail / N/A · note:

### M-PICK — Motorola: another font in the settings of the phone

You need: Motorola. Time: about 3 minutes. Part 1 · switch: phonefont ON.

1. **Motorola:** Open the **Settings** of the phone and search for **Font**. Write down the name of your font. Pick one that looks very different. Close Spixi, wait 5 seconds, start it again.
   You should see: Spixi has the new font too.
   If it is different: Spixi has the font from before: restart the phone and look again. Spixi has the plain Android font (Roboto): write the name of the font in the note. This is allowed: the phone gave no file that Spixi may take.
2. **Motorola:** Pick your own font again. Close Spixi, wait 5 seconds, start it again.
   You should see: Phone and Spixi are as before this card.

Result: Pass / Fail / N/A · note:

### A-SAME — A52s: nothing changed

You need: A52s. Time: about 2 minutes. Part 1 · switch: phonefont ON.

1. **A52s:** Open Spixi, go to **Account** › **Developer**, the card "Release flags (a change acts after a restart)".
   You should see: The last row is ON: **Android: the font of the phone in Spixi**.
   If it is different: The row is not there: this is an old build. Stop. No **Developer** in Account: tap the Spixi logo at the top of Chats ten times, fast.
2. **A52s:** Look at the chats, a chat, **Wallet** and **Account**.
   You should see: Everything looks as before: the same letters, the same places. The A52s names Roboto as its font, and Spixi has Roboto already.
   If it is different: Other letters: take a screenshot and mark Fail.

Result: Pass / Fail / N/A · note:

## Part 2 · The welcome · about 5 minutes

### WELCOME — The first welcome screen: a blue bubble, a warm moon, signs with a dark badge

You need: Windows, A52s. Time: about 5 minutes. Part 2 · switch: none.
**Careful:** **Never Delete account** to see the welcome. You see the welcome PAGE of this build in a browser: no account, no data. Edge has the engine of Spixi on Windows, Chrome the engine of Spixi on Android.
- The screens change by themselves after 7 seconds. You want another one: use the dots under the text.

1. **Windows:** Connect only the A52s by cable. Unlock it. Open a NEW PowerShell window, run this line and leave the window open. Open **Edge** and go to this address.
   ```
   $h = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi\Resources\Raw\html"; adb -d reverse tcp:8099 tcp:8099; $l = New-Object Net.HttpListener; $l.Prefixes.Add("http://localhost:8099/"); $l.Start(); adb -d shell am start -a android.intent.action.VIEW -d "http://localhost:8099/intro.html"; while ($l.IsListening) { $c = $l.GetContext(); $f = ""; try { $f = [IO.Path]::GetFullPath((Join-Path $h ($c.Request.Url.LocalPath.TrimStart("/")))) } catch { }; if ($f -and $f.StartsWith($h + "\") -and (Test-Path -LiteralPath $f -PathType Leaf)) { $b = [IO.File]::ReadAllBytes($f); if ($f -like "*.html") { $c.Response.ContentType = "text/html; charset=utf-8"; $b = [Text.Encoding]::UTF8.GetBytes([Text.Encoding]::UTF8.GetString($b).Replace("window.location.href = outbox.shift();", "outbox.shift();")) } elseif ($f -like "*.js") { $c.Response.ContentType = "text/javascript; charset=utf-8" } elseif ($f -like "*.css") { $c.Response.ContentType = "text/css; charset=utf-8" }; $c.Response.OutputStream.Write($b, 0, $b.Length) } else { $c.Response.StatusCode = 404 }; $c.Response.Close() }
   ```
   ```
   http://localhost:8099/intro.html
   ```
   You should see: The bubble is **blue**, the three signs in it are **white** and whole. Each sign has a **dark badge** with a **golden line**. The moon is **warm** (yellow to orange), higher and to the right of the figure.
   If it is different: A white bubble with red lines: reload the page one time. Still white: the folder has an old build, stop.
2. **Windows:** Make the window narrow, then wide. Pull slowly from screen 1 to screen 2, stop in the middle, go on. Look at the screens 2, 3 and 4.
   You should see: The bubble, the signs and the moon stay together. Screens 2 to 4 look as before.
   If it is different: In a wide and low window the top of the moon is cut a little: write it in the note if you do not like it.
   Then: Close the tab.
3. **A52s:** Chrome shows the same page. Tap reload one time, or tap the first dot. Look at screen 1, then swipe slowly to screen 2 and back.
   You should see: The same picture. The golden lines are easy to see on the phone. No jump when you let go.
   If it is different: Chrome shows an error page: tap reload one time.
4. **A52s:** Close the tab in Chrome.
   **Windows:** Close the PowerShell window. Run this line in another one.
   ```
   adb -d reverse --remove tcp:8099
   ```
   You should see: No red text.

Result: Pass / Fail / N/A · note:
