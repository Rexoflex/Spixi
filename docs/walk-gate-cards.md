# Walk — the two gate cards (Windows: a link does not hand the variable on)

Two cards for a later walk page (batch `toolsgate`, ruling 2755). They replace W-GATE8 and W-GATE9 of `docs/walk-artbatch3.md` (on `work/artbatch3`) and W-8 and W-9 of `docs/walk-winstore.md`: one line and one click per card, no Process Explorer, no picture. The script is `scripts/device/gate-env.ps1`; the clone on the PC must hold it (a branch with `work/toolsgate` merged in).

What they prove: Spixi sets the variable `WEBVIEW2_USER_DATA_FOLDER` for its own web view. A browser or a mail app that Spixi opens (`Utils.openExternal`) must not get it. The evidence is the file, not the mark on the card: the main chat reads the two files.

★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. Do not start Visual Studio, Spixi or PowerShell as administrator. The label texts are the English ones, but card W-GATE9 needs German. Close other work first: the file names every program that starts during the watch. Keep this page open in a browser that is NOT your default browser, or on the phone.

## W-GATE8 — A web link does not hand the variable on  (switch: WinStoreFolder ON, the default · route: web link)

1. Start Spixi and wait for the chats. Close every window of your default browser. Edge and Chrome can stay in the background with no window: in Task Manager end every process of your default browser.
   You should see: No window of your browser is open.
2. Open Windows PowerShell and run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\gate-env.ps1" -Card w8
   ```
   You should see: **control: yes**, then **NOW click ONE time in Spixi**. A line `RESULT: NOT PROVED` in place of it names what to do first.
3. Within 60 seconds, in Spixi: Account › About › Links › **Website**.
   You should see: The browser opens spixi.io, and a few seconds later the PowerShell window shows **RESULT: PASS** and the file **gate-w8.txt** (in Claude outputs\_transfer).

Pass = `RESULT: PASS`. Fail = `RESULT: FAIL`. `RESULT: NOT PROVED` = do what the reason says and run the card one time again; the same again = N/A, with the reason in the note.

Result: Pass / Fail / N/A · note:

## W-GATE9 — A mail link does not hand the variable on  (switch: WinStoreFolder ON, the default · route: mail link)

If no mail app is set up, Windows asks for one: N/A with that note. If your browser opens mail links, it is the "mail app" of this card.

1. In Spixi: Account › Language › **Deutsch**. (English does not show the report link.) If a sheet **Mit KI übersetzt** opens, close it.
   You should see: Spixi is in German.
2. Open **Konto** › **Sprache** (again, if the list closed). Leave it open.
   You should see: A note at the top with the link **Übersetzungsfehler melden**. Do not click it yet.
3. Close your mail app and every window of it (Task Manager: end its processes; the new Outlook is `olk.exe`).
   You should see: No window of the mail app is open.
4. In Windows PowerShell run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\gate-env.ps1" -Card w9
   ```
   You should see: **control: yes**, then **NOW click ONE time in Spixi**.
5. Within 60 seconds, in Spixi: click **Übersetzungsfehler melden**.
   You should see: A new mail opens (close it, do not send it), and a few seconds later the PowerShell window shows **RESULT: PASS** and the file **gate-w9.txt** (in Claude outputs\_transfer).
6. In Spixi set the language back to **English**.
   You should see: Spixi is in English.

A mail app from the Microsoft Store can open the mail with no link in its command line. Then the result is `RESULT: NOT PROVED` each time (no process with the link of this card): mark N/A; the lines "new" in the file still show the mail app and its variable, and the main chat decides.

Pass = `RESULT: PASS`. Fail = `RESULT: FAIL`. `RESULT: NOT PROVED` = do what the reason says and run the card one time again; the same again = N/A, with the reason in the note.

Result: Pass / Fail / N/A · note:
