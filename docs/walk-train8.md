# Walk — train 8 (ten finished review fixes: one build, one walk)

The same cards are the private page "Spixi walk · train 8" (https://claude.ai/artifact/Khwt3ijQwDJWM614kU8K5p; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE card list. **The steps of the cards of `revfix2` and of the mini app cards of `revfix7` are private: this file gives their ids only.** The long commands are in one script on the PC, `Claude outputs\_transfer\train8.ps1` (not in the repo).

★ **FIRST, BEFORE THE NEW BUILD: PART 0, the card A-OLD, on the old build of the A52s. Done before on the page of pushfreeze? Then mark it N/A, "done before".**

★ **NOT YET: this needs the build of `work/train8`,** and the pull request of that branch. The main chat tells you when. Only PART 0 (card A-OLD) is for the build that is on the A52s today.

Ten finished review fixes, ONE build, ONE walk. 22 cards for Windows and the A52s in eight parts; **you can stop after each part.** It is about 3 and a half hours in all, more than one sitting: the time stands at each part. The Apple cards are for later.

Only TEST accounts (L149): never your own account, **never Delete account on a test account**, never `adb uninstall`, never `pm clear`. ★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build` for Windows. After a close, **wait 5 seconds** before the next start. Spixi is set to **English** on every device. Run `use-a52s.ps1` as you always do before the first `adb` line.

Not on the page: T-LARGE of `syncfix` (only the tester with the large wallet; `docs/walk-syncfix.md`) and W-LOCK-OLD of `revfix2` (done).

## PART 0 · BEFORE the new build — about 10 minutes

★ This card needs the OLD build that is on the A52s now. Do it before you install anything. **Did you do A-OLD already on the page "Spixi walk — pushfreeze"? Then mark it N/A and write "done before".** (W-LOCK-OLD of revfix2 is done since 25 December: not on this page.)

### A-OLD — Android, the OLD build: how long does it stand still?  (`pushfreeze` A-OLD · switch: none)

This card measures the fault. It has no Fail: if the app does not stand still, mark N/A.

1. The A52s is on the USB cable. On the A52s: open Spixi, Account › Developer. Tap **Send log**. Look at the name of the file, then close the list of apps: send nothing.
   You should see: **spixi-log.txt** = the old build. **spixi-log.zip** = the new build: mark this card N/A and go on with PART 1.
2. Make the Wi-Fi with no way out. On the Motorola: turn **Mobile data** off and its Wi-Fi off, then turn its **hotspot** on. On the A52s: turn **Mobile data** off, turn Wi-Fi on and join the hotspot of the Motorola. In the Wi-Fi list of the A52s open the settings of your home Wi-Fi and turn **Auto reconnect** off (else the phone goes back to it by itself; turn it on again after card A-NET, or at the end of this card if you stop here). If the A52s asks to stay on a Wi-Fi with no internet: stay.
   You should see: The A52s shows the Wi-Fi of the Motorola, and Chrome opens no page (it says that there is no internet).
3. On the A52s: close Spixi from the list of open apps (swipe it away). Run this line. It empties the log of the phone.
   ```
   adb -d logcat -c
   ```
   You should see: No text.
4. Tap the icon of Spixi and count the seconds until the lock or the chats show. Unlock if it asks. Then tap a chat at once, and count again until it opens.
   You should see: Write both numbers in the note. The fault: a white or a frozen screen for about 10 seconds or longer, or "Spixi isn't responding".
5. Run this line.
   ```
   adb -d logcat -d -s ActivityTaskManager | findstr /C:"Displayed com.ixilabs.spixi.dev"
   ```
   You should see: One line that ends with a time, for example **+1s250ms**. Write it in the note.
6. Put the network back: on the Motorola turn the hotspot off; on both phones turn Wi-Fi (your home Wi-Fi) or **Mobile data** on again.
   You should see: Chrome on the A52s opens a page.

Result: Pass / Fail / N/A · note:

## PART 1 · One set-up — about 40 minutes: 15 of work, 25 of builds that run alone

The copy of your data comes FIRST. Then one Windows build and one Android build for all cards. The long commands are in one script on this PC, `train8.ps1`; each line names one step of it.

### S-WIN — The copy, the branch, the Windows build, and "Send log"  (new: copy, branch, build · `pushfreeze` S-LOG (steps 2 to 4) · the build check of every Windows card · switch: none)

The files of "Send log" hold your log: keep them on this PC, send them to nobody.

1. Have three things ready: the password of your Windows TEST account (PARTS 6 and 7 ask for it), the USB cable of the A52s, and the Motorola with its test account.
   You should see: You have them. You do not know the password: stop here and tell the main chat.
2. Close Spixi and Visual Studio on Windows. Wait 5 seconds. Run this line. It copies your data folder, the page stores and the native settings to Documents. It can take some minutes.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step copy
   ```
   You should see: **copied=True leftOfAnEarlierWalk=0**. Another number than 0: stop and tell the main chat.
3. Run this line. It gets the branch `work/train8`.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step branch
   ```
   You should see: The last line says **same=True batches=10 of 10**. Red text: stop and tell the main chat.
4. Run this line. It deletes the old build folders (not your data).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step wipe
   ```
   You should see: **wiped**
5. Open SPIXI.sln, choose **Debug** and the Windows target, and press **Ctrl+F5**. Unlock.
   You should see: Spixi starts with your Windows test account. A build error: stop and paste it in the main chat (it is the first compile of the ten batches together).
6. How you see that this is the new build: leave Spixi open and run this line. It looks for the code and the texts of all ten batches in the build.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step win-check
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop, mark no Windows card.
7. Account › Developer. Click **Send log**. In the window **Save as** choose the folder Documents and click **Save**.
   You should see: The name is **spixi-log** or **spixi-log.zip**, and the type below it is **.zip**. No error. (**.txt** = the old build: stop.)
8. Run this line. It lists what is in the zip.
   ```
   Add-Type -AssemblyName System.IO.Compression.FileSystem; $z = [IO.Compression.ZipFile]::OpenRead("$env:USERPROFILE\Documents\spixi-log.zip"); $z.Entries | ForEach-Object { $_.Name + "  " + $_.Length }; "parts=" + $z.Entries.Count; $z.Dispose()
   ```
   You should see: **ixian.log**, **ixian.0.log** and more names of this form, each with a size of more than 0, and **parts=** 2 or more. (Only one part: start Spixi one more time and do step 7 again, over the same file.)
9. Run this line. It deletes this one file.
   ```
   Remove-Item "$env:USERPROFILE\Documents\spixi-log.zip"; "left=" + (Test-Path "$env:USERPROFILE\Documents\spixi-log.zip")
   ```
   You should see: **left=False**.

Result: Pass / Fail / N/A · note:

### S-AND — The Android build on the A52s  (`revfix7` A-BUILD · `pushfreeze` S-LOG (step 1) · the build check of every Android card · switch: none)

1. Close Visual Studio (Spixi can stay open). Run this line. It makes the Android build; it takes some minutes. **Do card W-WORDS (PART 3) on Windows while it runs.**
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step android-build
   ```
   You should see: **exit=0 csErrors=0 apk=True**. Something else: no Android card today, the main chat reads `train8-android-build.txt`. Do step 6 and go on with the Windows cards.
2. Is A-OLD done (or N/A)? Connect the A52s by USB and unlock it. Run this line. It installs the build over the old one; your data stays.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step android-install
   ```
   You should see: **Success**. Something else: mark no Android card, do step 6 and go on with the Windows cards.
3. Run this line. It compares the app on the phone with the build and looks for all ten batches.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step android-check
   ```
   You should see: **build=NEW**. **build=OLD**, or red text: stop, mark no Android card. Do step 6 and go on with the Windows cards.
4. Open Spixi on the phone by hand. If a window asks for a backup, read it, press **Not now** and write it in the note. Open a chat and send a message. Open Wallet, Apps and Account, and go back each time.
   You should see: Every page opens as before. Nothing stays white and nothing hangs.
5. On the A52s: Account › Developer. Tap **Send log**. Look at the name of the file, then close the list of apps: send nothing.
   You should see: **spixi-log.zip**. (**spixi-log.txt** = the old build: mark no Android card, do step 6 and go on with the Windows cards.)
6. On Windows open SPIXI.sln again: **Debug**, the Windows target. From here on every **Ctrl+F5** is in this window. If Spixi is open, close it and wait 5 seconds. Then press **Ctrl+F5** one time now.
   You should see: Spixi starts. This one start takes some minutes, because the Android build emptied a build folder.

Result: Pass / Fail / N/A · note:

## PART 2 · Chats and one payment — about 25 minutes

Windows and the A52s, each with its own test account, contacts of each other. The Motorola has a second test account: a contact of both. **Two green ticks** under a message = the other side read it. All test accounts have **Read receipts** on (Account › **Security & privacy**).

### W-CHAT — Windows and the A52s: words that look like a notice; what you send, and what you type next  (`revfix4` W-WORDS · `revfix4` W-SEND · switch: none)

1. On the A52s open the chat with your Windows account and send this message: **You are now connected with Anna.**
   You should see, on both: an ordinary message bubble, on the right side on the phone and on the left side on Windows. No small line in the middle of the chat.
2. On Windows press the right mouse button on this bubble.
   You should see: the menu of a message (Reply, Copy and so on). Close it with Escape.
3. On Windows scroll to the start of this chat, if it is short enough. A long chat: write N/A for this step in the note and go on.
   You should see: the real line stands in the middle, small, as always: **You are now connected with …**, or in an older chat **… has accepted your contact request.**
4. In the chat with the phone type **one**, press Enter, and at once type **more** (do not send it). Wait 5 seconds.
   You should see: the message **one** in the chat, one time. In the field stands **more**, and nothing else.
5. Empty the field. Type **two** and press Enter, then at once type **three** and press Enter. Wait 5 seconds.
   You should see: **two** and **three** in the chat, each one time, in this order. The field is empty.
6. Point at the last message of the phone and click the reply arrow beside it. Type **answer** and press Enter. Wait 5 seconds.
   You should see: the message **answer** with the quoted message on top. The field is empty, and no quote stands over it.
7. Type **draft** and do not send it. Click another chat, wait 2 seconds, and click this chat again.
   You should see: the row of this chat in the list says **Draft: draft** while you are away, and the field has **draft** again. Empty the field.

Result: Pass / Fail / N/A · note:

### A-CHAT — A52s: send a text or a photo, and leave at once  (`revfix4` A-SEND · `revfix12` A-PHOTO · switch: none)

1. In the chat with your Windows account type **four** and tap Send, then at once type **more**. Wait 5 seconds. Then empty the field.
   You should see: the message **four** one time. The field held **more**, and nothing else.
2. Type **five**, tap Send, and at once tap the back arrow. Wait 5 seconds and look at the row of this chat in the list. Open the chat again.
   You should see: the row shows **five** (not "Draft"). In the chat stands **five** one time, and the field is empty.
3. Type **six**, tap Send, and at once press the Home button of the phone. Wait 5 seconds and open Spixi again.
   You should see: the message **six** one time. The field is empty.
4. In the same chat tap the ⊕ button beside the message field, choose two photos. Send them.
   You should see: Both photos are in the chat and arrive on Windows.
5. Choose two other photos in the same chat. Do NOT send them. Go back until you see the list of chats (the first Back closes the photos, the second one the chat). Then open the chat again.
   You should see: The two photos of step 4 are there. The two that you did not send are gone, and no empty tile stays.
6. Choose one of the photos of step 5 again and send it. At once, before it is done, go back to the list. Wait 20 seconds and open the chat.
   You should see: The photo is in the chat, and it arrives on Windows. Tap it: it opens.

Result: Pass / Fail / N/A · note:

### A-READ — A chat that you open is read, one that you skip is not  (`revfix12` A-READ · switch: none)

The A52s has two contacts for this card: your Windows test account (chat **W**) and the test account of the Motorola (chat **M**).

1. On the A52s open Spixi and stay on the list of chats. On Windows send **w1** to the A52s. On Windows, look at the message.
   You should see: On the A52s the chat W has a number (1) in the list. On Windows **w1** has no green ticks.
2. On the A52s open the chat W.
   You should see: The message **w1**, with the line for new messages above it. On Windows **w1** gets **two green ticks** within some seconds.
3. Go back to the list. Send **w2** and **w3** from Windows and **m1** from the Motorola. Wait until both chats have a number on the A52s.
   You should see: 2 at the chat W, 1 at the chat M.
4. On the A52s tap the chat W and at once, as fast as you can, tap the chat M. (Did the chat W show itself for a moment? Then it counts as read, and that is right. Go back, send again, try again.)
   You should see: Only the chat M opens. The Motorola gets two green ticks at **m1**. Windows gets NO green ticks at **w2** and **w3**. Back in the list the chat W still has its number.
5. Open the chat W.
   You should see: The line for new messages is above **w2**. **w2** and **w3** get two green ticks on Windows.

Result: Pass / Fail / N/A · note:

### W-NAME — Windows: a name and back again; chats right after a start; a name with an emoji  (`revfix4` W-NAME · `revfix12` W-SMALL · switch: none)

1. On Windows click **Account** and click the pencil beside your name. Write down your name; the card calls it A. Add the number 2 at its end and press Enter.
   You should see: **Settings saved**, and the name with the 2.
2. Stay on Account. Wait 5 seconds. Click the pencil again, take the 2 away and press Enter.
   You should see: **Settings saved** a second time, and the name A.
3. Click **Chats**. On the A52s open the list of chats and wait up to one minute.
   You should see: the row of your Windows account has the name A, with no 2. (If you gave this contact a name of your own on the phone, that one stands there: write N/A.)
4. Close Spixi on Windows, wait 5 seconds, press **Ctrl+F5** and click **Account**.
   You should see: the name A.
5. Right after this start: open the chat with the A52s. Send **s1** from the A52s to this open chat.
   You should see: **s1** is there at once, and the A52s gets two green ticks.
6. Click two other chats one after the other, slowly. Then open a group that you have and write one message.
   You should see: Each chat opens with its messages in the right pane. The group works as before.
7. On the Motorola: Account › the pencil beside your name › change the name to **Ana 👩‍👩‍👧 Test** (copy it from this line). Wait until Windows shows the new name.
   You should see: The name with the emoji in the list of Windows.
8. On Windows open that contact's page › **Remove contact** › confirm on the page. A question of Windows comes.
   You should see: The title **Remove Ana 👩‍👩‍👧 Test?**, with the emoji as one picture (or as its parts, as Windows draws it), no empty box and no missing letters. Click **Cancel**. The contact is still there.
9. Put the name on the Motorola back.
   You should see: The old name.

Result: Pass / Fail / N/A · note:

### PAY — One payment of 0.01 IXI: the notification, the state, and the switch OFF  (`revfix4` A-NOTE · `syncfix` S-PAY · `syncfix` S-OFF · switch: flagProofStart ON, then OFF, then ON)

Three payments of 0.01 IXI and their fees, only between your own two test accounts.

1. Spixi runs on Windows. Run this line. It reads the log file of this start.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step proof-log
   ```
   You should see: **[FLAGS] proofstart on=1**. Another text: stop and tell the main chat.
2. On the A52s press the Home button, so that Spixi is in the background, with notifications on for this chat.
   You should see: the home screen of the phone.
3. On Windows open the chat with the phone. Click + (attach) › **Pay**, type **0.01**, click **Review** and confirm. It goes to your own phone account, and it costs the fee.
   You should see: the payment stands in the chat on Windows.
4. Look at the notification on the phone.
   You should see: the name of your Windows account and **New payment message**. "Payment received" is a Fail. Only "New message", or no notification at all: that is another part of the app; mark N/A and write the exact words in the note.
5. Tap the notification.
   You should see: the chat opens with one card for this payment, with its amount. For some seconds it can show "?" and **Declined**, until the app has found the payment. After some minutes the payment shows **Completed** in both chats.
6. On the A52s open the chat with the Windows account. Send **0.01 IXI** and confirm it.
   You should see: The same: **Completed** in both chats after some minutes.
7. Close Spixi on both devices. Open it again on both. Open the Wallet tab.
   You should see: Both payments are in the list. Tap each: it says **Confirmed**, not **Pending**.
8. Close Spixi on Windows again. Wait 5 seconds. Run this line. It turns the new search of syncfix off, in the native settings file (Developer mode must be **On**: Account › Developer is there).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step proof-off
   ```
   You should see: **off**. Red text: stop and copy it into the note.
9. Press **Ctrl+F5**. When the chats show, run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step proof-log
   ```
   You should see: **[FLAGS] proofstart on=0**
10. From the A52s send **0.01 IXI** to the Windows account.
   You should see: After some minutes **Completed** in both chats, as in step 6.
11. Close Spixi. Wait 5 seconds. Run this line. It takes the switch out again. **Do this step also when you stop before the end.**
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step proof-on
   ```
   You should see: **on again**
12. Press **Ctrl+F5**. When the chats show, run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step proof-log
   ```
   You should see: **[FLAGS] proofstart on=1**

Result: Pass / Fail / N/A · note:

## PART 3 · The words — about 15 minutes

You do not have to read the languages: compare the shape of the text with the printed one, most of all the word for **wallet**. ★ After you choose a language, a small window about the AI translation opens (once per language): press its one button.

### W-WORDS — Windows: Delete account in five languages; Italian and Indonesian texts  (`revfix1` W-WORDS · `texts1` W-TEXTS · switch: none)

In English every card says: "Removes everything from this device: wallet, contacts, chats, files and settings." and the confirm says: "**Delete this account?**" and "Your wallet, contacts, chat history, files and settings are removed from this device. Without your backup file AND your password nobody can recover the account. Spixi asks you to confirm with your PIN, then shows the welcome screen." ★ **No step of this card deletes anything. The red button deletes this account AND its wallet: in every language press the OTHER button (its word is printed at the step).** Red one pressed by mistake: a password or fingerprint window opens, and one touch of the sensor is enough to delete. Do not touch the fingerprint sensor, type nothing, draw no pattern. On the phone press **Back**, then close Spixi from the list of open apps (an alert and a password form can show before that: type nothing there). On Windows close the Spixi window. Then start Spixi again (on Windows: is step 6 of S-AND not done yet? Wait for the end of the Android build, do step 6, then go on here). ★ The steps with a group open **Delete chat?** only to read it: take a TEST group, tick nothing. Its red button deletes the chat of that group from this device at once, with no second question. No test group: write it in the note and go on.

1. Click **Account**.
   You should see: Account, in English. The row with the globe is **Language**, the row with the red bin (lower down) is **Delete data…**.
2. Click the row with the globe (**Language**) and choose **Italiano** (Italian). Press **Ho capito** in the small window. Go back to Account if the list of languages stays open. Then click the row with the red bin (**Elimina dati…**), then the red card **Elimina Account**. Read, then press **Annulla** (the button that is not red), and go back to Account.
   You should see, on the card **Elimina Account**: "Rimuove tutto da questo dispositivo: portafoglio, contatti, chat, file e impostazioni."
   In the confirm: "**Eliminare questo account?**" and "Portafoglio, contatti, cronologia delle chat, file e impostazioni vengono rimossi da questo dispositivo. Senza il file di backup E la password nessuno può recuperare l’account. Spixi ti chiede di confermare con il PIN, poi mostra la schermata di benvenuto."
3. Still in Italian: read the row with the key, **Cambia la password di Spixi**.
   You should see, under the name of the row: "Sblocca Spixi e il tuo portafoglio" (Unlocks Spixi and your wallet)
4. Open the chat of a contact, open its chat info and click the address under the name. Read, then close the window.
   You should see: "Questo è l’indirizzo di questo contatto sulla rete Ixian. Scansiona il codice o copia l’indirizzo per inviare IXI." (This is their address on the Ixian network. Scan the code or copy the address to send IXI.)
5. In the list of chats, right-click a test group and click **Elimina chat**. Read the text under the three lines. Tick nothing. Press **Annulla** (the button that is not red).
   You should see, under the three lines: "Tutti i membri del gruppo vengono avvisati che lo hai lasciato, anche se in questo momento sono offline." (Everyone in the group is told you left, even if they are offline right now.) The group is still in the list.
6. Click **Account**. Click the row with the globe (**Lingua**) and choose **Bahasa Indonesia** (Indonesian). Press **Saya mengerti** in the small window. Go back to Account if the list of languages stays open. Then click the row with the red bin (**Hapus data…**), then the red card **Hapus akun saya**. Read, then press **Batalkan** (the button that is not red), and go back to Account.
   You should see, on the card **Hapus akun saya**: "Menghapus semuanya dari perangkat ini: dompet, kontak, obrolan, file, dan pengaturan."
   In the confirm: "**Hapus akun ini?**" and "Dompet, kontak, riwayat obrolan, file, dan pengaturan Anda akan dihapus dari perangkat ini. Tanpa file cadangan DAN kata sandi Anda, tidak ada yang dapat memulihkan akun ini. Spixi meminta Anda mengonfirmasi dengan PIN, lalu menampilkan layar selamat datang."
7. Still in Indonesian: click the row with the key, **Ubah kata sandi Spixi**. Read the names of the first two fields. Type nothing. Go back.
   You should see: "Kata sandi saat ini" (Current password) and "Kata sandi baru" (New password)
8. In the list of chats, right-click the test group and click **Hapus obrolan**. Read the text under the three lines. Tick nothing. Press **Batalkan** (the button that is not red).
   You should see, under the three lines: "Semua orang di grup diberi tahu bahwa Anda keluar, meskipun saat ini mereka sedang offline." (Everyone in the group is told you left, even if they are offline right now.) The group is still in the list.
9. Click **Akun**. Click the row with the globe (**Bahasa**) and choose **Lietuvių** (Lithuanian). Press **Supratau** in the small window. Go back to Account if the list of languages stays open. Then click the row with the red bin (**Ištrinti duomenis…**), then the red card **Ištrinti paskyrą**. Read, then press **Atšaukti** (the button that is not red), and go back to Account.
   You should see, on the card **Ištrinti paskyrą**: "Pašalina viską iš šio įrenginio: piniginę, kontaktus, pokalbius, failus ir nustatymus."
   In the confirm: "**Ištrinti šią paskyrą?**" and "Jūsų piniginė, kontaktai, pokalbių istorija, failai ir nustatymai bus pašalinti iš šio įrenginio. Be atsarginės kopijos failo IR slaptažodžio niekas negalės atkurti paskyros. Spixi paprašys patvirtinti PIN kodu, tada parodys pasveikinimo ekraną."
10. Click the row with the globe (**Kalba**) and choose **中文** (Chinese). Press **我知道了** in the small window. Go back to Account if the list of languages stays open. Then click the row with the red bin (**删除数据…**), then the red card **永久删除账户**. Read, then press **取消** (the button that is not red), and go back to Account.
   You should see, on the card **永久删除账户**: "从此设备中删除所有内容：钱包、联系人、聊天、文件和设置。"
   In the confirm: "**删除此账户？**" and "您的钱包、联系人、聊天记录、文件和设置将从此设备中删除。如果没有您的备份文件以及密码（两者缺一不可），任何人都无法恢复此账户。Spixi 会要求您输入 PIN 码确认，然后显示欢迎界面。"
11. Click the row with the globe (**语言**) and choose **日本語** (Japanese). Press **了解しました** in the small window. Go back to Account if the list of languages stays open. Then click the row with the red bin (**データを削除…**), then the red card **アカウントを完全に削除**. Read, then press **キャンセル** (the button that is not red), and go back to Account.
   You should see, on the card **アカウントを完全に削除**: "このデバイスからすべてを削除します：ウォレット、連絡先、チャット、ファイル、設定。"
   In the confirm: "**このアカウントを削除しますか？**" and "ウォレット、連絡先、チャット履歴、ファイル、設定がこのデバイスから削除されます。バックアップファイルとパスワードの両方がそろっていないと、誰もアカウントを復元できません。Spixi は PIN での確認を求め、その後ようこそ画面を表示します。"
12. Click the row with the globe (**言語**) and choose **English**.
   You should see: Account is in English again. The account, its chats and its wallet are still there.

Result: Pass / Fail / N/A · note:

### A-WORDS — A52s: Delete account in five languages; Slovenian and Lithuanian texts  (`revfix1` A-WORDS · `texts1` A-TEXTS · switch: none)

In English every card says: "Removes everything from this device: wallet, contacts, chats, files and settings." and the confirm says: "**Delete this account?**" and "Your wallet, contacts, chat history, files and settings are removed from this device. Without your backup file AND your password nobody can recover the account. Spixi asks you to confirm with your PIN, then shows the welcome screen." ★ **No step of this card deletes anything. The red button deletes this account AND its wallet: in every language press the OTHER button (its word is printed at the step).** Red one pressed by mistake: a password or fingerprint window opens, and one touch of the sensor is enough to delete. Do not touch the fingerprint sensor, type nothing, draw no pattern. On the phone press **Back**, then close Spixi from the list of open apps (an alert and a password form can show before that: type nothing there). On Windows close the Spixi window. Then start Spixi again (on Windows: is step 6 of S-AND not done yet? Wait for the end of the Android build, do step 6, then go on here). ★ The steps with a group open **Delete chat?** only to read it: take a TEST group, tick nothing. Its red button deletes the chat of that group from this device at once, with no second question. No test group: write it in the note and go on.

1. Open Spixi on the A52s. If a window asks for a backup, press **Not now** and write it in the note. Tap **Account**.
   You should see: Account, in English. The row with the globe is **Language**, the row with the red bin (lower down) is **Delete data…**.
2. Tap the row with the globe (**Language**) and choose **Italiano** (Italian). Press **Ho capito** in the small window. Go back to Account if the list of languages stays open. Then tap the row with the red bin (**Elimina dati…**), then the red card **Elimina Account**. Read, then press **Annulla** (the button that is not red), and go back to Account.
   You should see, on the card **Elimina Account**: "Rimuove tutto da questo dispositivo: portafoglio, contatti, chat, file e impostazioni."
   In the confirm: "**Eliminare questo account?**" and "Portafoglio, contatti, cronologia delle chat, file e impostazioni vengono rimossi da questo dispositivo. Senza il file di backup E la password nessuno può recuperare l’account. Spixi ti chiede di confermare con il PIN, poi mostra la schermata di benvenuto."
3. Tap the row with the globe (**Lingua**) and choose **Bahasa Indonesia** (Indonesian). Press **Saya mengerti** in the small window. Go back to Account if the list of languages stays open. Then tap the row with the red bin (**Hapus data…**), then the red card **Hapus akun saya**. Read, then press **Batalkan** (the button that is not red), and go back to Account.
   You should see, on the card **Hapus akun saya**: "Menghapus semuanya dari perangkat ini: dompet, kontak, obrolan, file, dan pengaturan."
   In the confirm: "**Hapus akun ini?**" and "Dompet, kontak, riwayat obrolan, file, dan pengaturan Anda akan dihapus dari perangkat ini. Tanpa file cadangan DAN kata sandi Anda, tidak ada yang dapat memulihkan akun ini. Spixi meminta Anda mengonfirmasi dengan PIN, lalu menampilkan layar selamat datang."
4. Tap the row with the globe (**Bahasa**) and choose **Slovenščina** (Slovenian). The list closes by itself. Press **Razumem** in the small window. Stay on Account.
   You should see: Account is in Slovenian.
5. Open **Denarnica** and tap **Pošlji**. Read the line above the list of contacts. Choose nobody. Go back.
   You should see, above the list: "Pošlji prejemniku" (Send to)
6. In **Denarnica**, tap a payment that you sent to a contact. Read the small line above the name, then close it.
   You should see, above the name: "Poslano prejemniku" (Sent to)
7. Open **Klepeti** (the list of chats) and wait 10 seconds. Only if the window that asks for a backup comes up: read its text, then press **Ne zdaj** (Not now). It comes at most once in 30 days, mostly right after Spixi opens. It came up in English earlier today (card S-AND), or it does not come now: write that in the note and go on.
   You should see: "Spixi je popolnoma decentraliziran. Vaši podatki ostanejo samo na vaši napravi. Da bodo vaši stiki na varnem in boste pozneje lahko obnovili vse, zdaj ustvarite varnostno kopijo." (Spixi is fully decentralized - your data stays on your device only. To keep your contacts safe and restore everything later, create a backup now.)
8. Tap **Račun**, the row with the globe (**Jezik**), and choose **Lietuvių** (Lithuanian). The list closes by itself. Press **Supratau** in the small window. Read the row with the book, **Kaip naudotis Spixi**.
   You should see, under the name of the row: "Pokalbiai, mokėjimai ir programėlės" (Chats, payments and apps)
9. Still in Lithuanian. Go back to Account. Then tap the row with the red bin (**Ištrinti duomenis…**), then the red card **Ištrinti paskyrą**. Read, then press **Atšaukti** (the button that is not red), and go back to Account.
   You should see, on the card **Ištrinti paskyrą**: "Pašalina viską iš šio įrenginio: piniginę, kontaktus, pokalbius, failus ir nustatymus."
   In the confirm: "**Ištrinti šią paskyrą?**" and "Jūsų piniginė, kontaktai, pokalbių istorija, failai ir nustatymai bus pašalinti iš šio įrenginio. Be atsarginės kopijos failo IR slaptažodžio niekas negalės atkurti paskyros. Spixi paprašys patvirtinti PIN kodu, tada parodys pasveikinimo ekraną."
10. Open **Piniginė** and tap **Gauti** (Receive, the arrow that points down). Tick one contact in the list and tap **Tęsti (1)**: this sends nothing. Read the small line under the amount. Type no amount. Go back two times.
   You should see, under the amount: "Prašymas yra žinutė. IXI nepervedami, kol nesumokama." (A request is a message. Nothing moves until they pay.)
11. In the list of chats, press and hold a test group and tap **Ištrinti pokalbį**. Read the text under the three lines. Tick nothing. Press **Atšaukti** (the button that is not red).
   You should see, under the three lines: "Visiems grupės nariams pranešama, kad išėjote, net jei jie šiuo metu neprisijungę." (Everyone in the group is told you left, even if they are offline right now.) The group is still in the list.
12. Tap **Paskyra**. Tap the row with the globe (**Kalba**) and choose **中文** (Chinese). Press **我知道了** in the small window. Go back to Account if the list of languages stays open. Then tap the row with the red bin (**删除数据…**), then the red card **永久删除账户**. Read, then press **取消** (the button that is not red), and go back to Account.
   You should see, on the card **永久删除账户**: "从此设备中删除所有内容：钱包、联系人、聊天、文件和设置。"
   In the confirm: "**删除此账户？**" and "您的钱包、联系人、聊天记录、文件和设置将从此设备中删除。如果没有您的备份文件以及密码（两者缺一不可），任何人都无法恢复此账户。Spixi 会要求您输入 PIN 码确认，然后显示欢迎界面。"
13. Tap the row with the globe (**语言**) and choose **日本語** (Japanese). Press **了解しました** in the small window. Go back to Account if the list of languages stays open. Then tap the row with the red bin (**データを削除…**), then the red card **アカウントを完全に削除**. Read, then press **キャンセル** (the button that is not red), and go back to Account.
   You should see, on the card **アカウントを完全に削除**: "このデバイスからすべてを削除します：ウォレット、連絡先、チャット、ファイル、設定。"
   In the confirm: "**このアカウントを削除しますか？**" and "ウォレット、連絡先、チャット履歴、ファイル、設定がこのデバイスから削除されます。バックアップファイルとパスワードの両方がそろっていないと、誰もアカウントを復元できません。Spixi は PIN での確認を求め、その後ようこそ画面を表示します。"
14. Tap the row with the globe (**言語**) and choose **English**.
   You should see: Account is in English again. The account, its chats and its wallet are still there.

Result: Pass / Fail / N/A · note:

## PART 4 · Mini apps — about 10 minutes

### A-FRAME — A mini app with a frame: only its main page is heard  (`revfix7` A-FRAME · switch: none)

Steps: private (4 steps, on the page).

Result: Pass / Fail / N/A · note:

### GAME — Tic-Tac-Toe, started on the A52s and then on Windows  (`revfix7` A-APP · `revfix7` W-APP · switch: none)

Steps: private (7 steps, on the page).

Result: Pass / Fail / N/A · note:

## PART 5 · Android: the network and push — about 30 minutes, 10 of them are waiting

The A52s is on the USB cable. The Motorola has a second test account that is a contact of the account on the A52s. Never "Force stop" (a phone gets no push for an app that was stopped so). Do the three cards in this order.

### A-NEW — Android, the new build: the app opens at once on a Wi-Fi with no way out  (`pushfreeze` A-NEW · switch: none)

1. Make the Wi-Fi with no way out. On the Motorola: turn **Mobile data** off and its Wi-Fi off, then turn its **hotspot** on. On the A52s: turn **Mobile data** off, turn Wi-Fi on and join the hotspot of the Motorola. In the Wi-Fi list of the A52s open the settings of your home Wi-Fi and turn **Auto reconnect** off (else the phone goes back to it by itself; turn it on again after card A-NET). If the A52s asks to stay on a Wi-Fi with no internet: stay.
   You should see: The A52s shows the Wi-Fi of the Motorola, and Chrome opens no page (it says that there is no internet).
2. On the A52s: close Spixi from the list of open apps (swipe it away). Run this line. It empties the log of the phone.
   ```
   adb -d logcat -c
   ```
   You should see: No text.
3. Tap the icon of Spixi and count the seconds until the lock or the chats show. Unlock if it asks. Then open a chat, go back, and open Account.
   You should see: The app opens as on a good network, your chats are there, and each tap has its answer at once. No white screen that stays, no "Spixi isn't responding". (Was A-OLD N/A? Then a Pass here shows only that nothing broke. Write that in the note.)
4. Run this line.
   ```
   adb -d logcat -d -s ActivityTaskManager | findstr /C:"Displayed com.ixilabs.spixi.dev"
   ```
   You should see: One line that ends with a time. It is not longer than on a good network (about 1 to 4 seconds). Write it in the note.
5. Wait one minute with Spixi open. Then run this line.
   ```
   adb -d logcat -d | findstr /C:"push waits" /C:"push goes on"
   ```
   You should see: Nothing, or a line **push waits: …** (then the push service waits, and the app went on without it). Both are good. Copy the lines into the note.
6. Go to the Home screen and leave the phone alone for 10 minutes, on the same Wi-Fi. Then run this line. It lists why Android ended Spixi the last times.
   ```
   adb -d shell dumpsys activity exit-info com.ixilabs.spixi.dev | findstr /C:"timestamp=" /C:"reason="
   ```
   You should see: The lines come in pairs: first the time, below it the reason. No pair with **(ANR)** whose time is after the start of this card. (Other reasons do not count here; write them in the note.)
7. This step only looks at a known point; it makes no Fail. Still on the same Wi-Fi, run this line. It takes back only the permission for notifications (card A-PUSH gives it again) and ends Spixi.
   ```
   adb -d shell pm revoke com.ixilabs.spixi.dev android.permission.POST_NOTIFICATIONS
   ```
   You should see: No text. Then open Spixi, unlock it and tap a chat at once. Does the app take the tap? If not: count the seconds, then press **Back**. Write in the note: "takes taps", or "covered for … seconds, Back helped / did not help". (If Android ASKS if Spixi may send notifications, that is not the fault: write after how many seconds it came, and tap **Allow**.)

Result: Pass / Fail / N/A · note:

### A-PUSH — Android: a push comes to the killed, the closed and the open app; mute; the tap  (`pushfreeze` A-PUSH · switch: none)

1. Both phones on a good network (turn the hotspot off; turn **Mobile data** or Wi-Fi on again on both). Run this line. It takes back only the permission for notifications, so that Spixi asks again.
   ```
   adb -d shell pm revoke com.ixilabs.spixi.dev android.permission.POST_NOTIFICATIONS; adb -d shell pm clear-permission-flags com.ixilabs.spixi.dev android.permission.POST_NOTIFICATIONS user-set; adb -d shell pm clear-permission-flags com.ixilabs.spixi.dev android.permission.POST_NOTIFICATIONS user-fixed
   ```
   You should see: No text. (Red text: go on, and in the next step the question does not come.)
2. On the A52s open Spixi and unlock it.
   You should see: Within about 10 seconds the question of Android if Spixi may send you notifications, ONE time. Tap **Allow**.
3. Wait 30 seconds, then go to the Home screen (do not swipe Spixi away). Wait one minute. Run this line. It ends the process of the app the way Android does it.
   ```
   adb -d shell am kill com.ixilabs.spixi.dev; $r = "$(adb -d shell pidof com.ixilabs.spixi.dev)".Trim(); if ($r) { "still there: wait one minute and run it again" } else { "killed" }
   ```
   You should see: **killed**.
4. **Killed app.** From the Motorola send the message **one** to the A52s. Wait up to one minute.
   You should see: One notification from Spixi on the A52s, with its name for the contact as before (no second one for the same message).
5. Tap the notification. Unlock if it asks.
   You should see: The chat with that contact opens, and the message **one** is there.
6. **Closed app.** Go to the Home screen and turn the screen off. Send **two** from the Motorola.
   You should see: One notification within one minute.
7. **Open app.** Open Spixi and stay on the list of chats. Send **three**.
   You should see: The chat goes to the top with **three**. No notification of a second app or a second row for it.
8. **Mute.** Open the chat, tap its name, tap **Mute**. Go to the Home screen. Send **four**.
   You should see: No notification. In Spixi the message **four** is there. Tap **Unmute** at the end.

Result: Pass / Fail / N/A · note:

### A-NET — Android: a missed message comes when the network is back  (`pushfreeze` A-BACK · switch: none)

A-NEW comes first: it shows how to make the Wi-Fi with no way out.

1. Make the Wi-Fi with no way out. On the Motorola: turn **Mobile data** off and its Wi-Fi off, then turn its **hotspot** on. On the A52s: turn **Mobile data** off, turn Wi-Fi on and join the hotspot of the Motorola. In the Wi-Fi list of the A52s open the settings of your home Wi-Fi and turn **Auto reconnect** off (else the phone goes back to it by itself; turn it on again after this card). If the A52s asks to stay on a Wi-Fi with no internet: stay.
   You should see: The A52s shows the Wi-Fi of the Motorola, and Chrome opens no page (it says that there is no internet).
2. On the A52s: close Spixi from the list of open apps, open it again and unlock it. Leave it open. On the Motorola: turn the hotspot off and **Mobile data** on. Then send the message **five** to the A52s at once. (The A52s has no network now.)
   You should see: The A52s shows no Wi-Fi (it joined another one: turn its Wi-Fi off). Spixi still answers each tap.
3. On the A52s turn **Mobile data** on. Go to the Home screen. Wait up to two minutes. Then open Spixi.
   You should see: The message **five** is there (with or without a notification before).
4. Go to the Home screen again and wait two minutes (the push service first gives up its old tries). Send **six** from the Motorola.
   You should see: One notification within one minute: push works again without a new start of the app.
5. Put the network back: turn **Auto reconnect** of your home Wi-Fi on again on the A52s, and Wi-Fi on the two phones.
   You should see: The A52s is on your home Wi-Fi.

Result: Pass / Fail / N/A · note:

## PART 6 · The backup on the phone, and the app lock — about 25 minutes

### A-BACKUP — Android: Save and back; Save; Share  (`revfix10` A-BACK · `revfix10` A-SAVE · `revfix10` A-SHARE · switch: none)

1. On the A52s, in the test account: Account › **Backup**. Read the line directly above the button **Back up now** and write it in the note.
   You should see: **Not backed up yet**, or **Backed up** with a date.
2. Run this line. It lists the backup files in Download on the phone.
   ```
   adb -d shell "ls -l /sdcard/Download/" | findstr spixi.account.backup
   ```
   You should see: Nothing, or files of an earlier walk. Write how many lines.
3. Tap **Back up now** › **Save File**. The window of the phone to save a file opens. Do NOT save: go back until you see Spixi again.
   You should see: The Backup screen, with the button **Back up now**. NO question **Did you save the backup?** and no message. (For about one second after your tap the button says **Backed up**: that is known, a question about it is with you.)
4. Read the line again. Run the line of step 2 again.
   ```
   adb -d shell "ls -l /sdcard/Download/" | findstr spixi.account.backup
   ```
   You should see: The same line as in step 1 and the same number of files as in step 2.
5. Account › **Backup** › **Back up now** › **Save File**. In the window of the phone: open the menu, choose **Downloads**, then **Save**.
   You should see: The Backup screen comes back. NO question **Did you save the backup?**. The line says **Backed up** with the date of today. (Did step 1 already show the date of today? Then the line cannot tell; look only at the file.)
6. Run this line.
   ```
   adb -d shell "ls -l /sdcard/Download/" | findstr spixi.account.backup
   ```
   You should see: One line more than in step 2. The number before the date is the size of the file: it is **more than 1000**, not 0.
7. On the phone: **My Files** › Download. Delete the file that you just made. Then run the line of step 2 again.
   ```
   adb -d shell "ls -l /sdcard/Download/" | findstr spixi.account.backup
   ```
   You should see: The number of lines of step 2 again.
8. Account › **Backup**. Read the line directly above the button **Back up now**. Then **Back up now** › **Share File**. The list of apps opens. Choose no app: go back.
   You should see: The question **Did you save the backup?** with **Yes** and **No**. (The app cannot know what another app did with the file.)
9. Tap **No**.
   You should see: The Backup screen with the same line as before.

Result: Pass / Fail / N/A · note:

### W-LOCK — Windows: the lock has the keyboard; a wrong password, a call, a Settings lock  (`revfix2` W-LOCK · `revfix2` W-LOCK-2 · switch: none)

Steps: private (13 steps, on the page).

Result: Pass / Fail / N/A · note:

### A-LOCK — A52s: a notification under the lock; the lock at the pause, biometrics, TalkBack  (`revfix12` A-LOCK · `revfix2` A-LOCK · switch: none)

1. Is Spixi open on Windows? Leave it open. Not open: press **Ctrl+F5**. Open the chat with the A52s there. On the A52s: Account › **Security & privacy** › **App lock**: turn it on. (Was it on already? Write that in the note.) Then close the settings.
   You should see: App lock is **On**.
2. Go to the Home screen (do not swipe Spixi away). Wait two minutes. From Windows send **n1** to the A52s.
   You should see: One notification from Spixi on the A52s.
3. Tap the notification. Do NOT unlock. Wait 30 seconds. Look at **n1** on Windows.
   You should see: The A52s shows only the lock of Spixi (the window of the phone for the fingerprint or the pattern can stand over it), no part of a chat. On Windows **n1** has NO green ticks.
4. Unlock.
   You should see: The chat with your Windows account opens within some seconds and shows **n1**. On Windows **n1** gets two green ticks within some seconds more.
5. Steps 5 to 10 (`revfix2` A-LOCK): private, on the page.

Result: Pass / Fail / N/A · note:

## PART 7 · Windows: other data folders — about 60 minutes (one sync of unknown length)

★ These cards use other data folders in Documents (`SpixiWalkSyncFix`, `SpixiWalkRF3A`, `SpixiWalkRF3B`), never the folder of your test account. ★ The ONE stored password on this PC is replaced: have the password of your Windows test account ready. You do not know it: stop here and tell the main chat. ★ **The last step of card W-PASS (put-back) brings your test account back. Do that step also when you stop in this part after step 5 of S-CLOSE.** After it, Spixi asks for the password of the test account one time. After each close wait 5 seconds.

### S-CLOSE — Windows: Cancel and Save of a backup; then close the app in the middle of a sync, ten times  (`revfix10` W-SAVE · `syncfix` S-CLOSE · switch: none)

Step 6 to 8: a copy of the test account syncs from the start in its own data folder. You need the password of the Windows test account.

1. Account › **Backup**. Write the line directly above the button **Back up now** in the note. Then **Back up now**. In the window to save the file click **Cancel**.
   You should see: No message, no question. The same line as before.
2. **Back up now** again. Save the file in Documents with the name **train8-win**.
   You should see: No question. The line says **Backed up** with the date of today.
3. Run this line. It shows the size of the file. The file stays: step 6 needs it.
   ```
   $f = @(Get-ChildItem "$env:USERPROFILE\Documents" -Filter "train8-win*" -File); "files=" + $f.Count + " size=" + ($f | Measure-Object Length -Sum).Sum
   ```
   You should see: **files=1** and a size of **more than 1000**.
4. Open the Wallet tab. Write in the note how many payments the list shows for the last weeks, and the date of the oldest of them that you count.
   You should see: The list of payments.
5. Close Spixi. Wait 5 seconds. Run this line. It copies the native settings file and sets a new data folder.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step second-start
   ```
   You should see: The line **spixiUserFolder = SpixiWalkSyncFix**, and no red text.
6. Press **Ctrl+F5**. Choose **Restore existing account**, pick the file **train8-win**, type its password. Turn **App lock** off if it is on (Account). Open the Wallet tab.
   You should see: The account opens. The Wallet tab says that the app is checking for your transactions.
7. While it says so: close the window with the **X**. Wait until Spixi is gone (some seconds). Press **Ctrl+F5**. Do this **ten times**, each time after about 10 to 30 seconds.
   You should see: Each time the window closes within some seconds, and at the next start the check goes on; it does not begin again.
8. Leave Spixi open until the Wallet tab says no more that it is checking.
   You should see: The list has the same payments as in step 4 for the same weeks. None is missing. (A payment that is older than the start of the check is not there: that is as before.)

Result: Pass / Fail / N/A · note:

### W-ASK — Create over an account that is not opened: Cancel changes nothing  (`revfix3` W-ASK · switch: none)

When an account is on the device and is not opened, Create and Restore ask first. This card shows that Cancel changes nothing. S-CLOSE comes first (it copies the settings).

1. Close Spixi. Wait 5 seconds. Run this line. It sets the data folder of the first of two NEW accounts.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step folder-B
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3B**, and no red text.
2. Press **Ctrl+F5**. **Create new account**: name **RF Two**, a password that you write down for this walk only. Then copy its address (Account, the screen with the QR code) and paste it into Notepad.
   You should see: The new account opens with no chats. If your own test account opens: close Spixi and tell the main chat.
3. Close Spixi. Wait 5 seconds. Run this line. Press **Ctrl+F5**. **Create new account**: name **RF One**, choose a photo, another password (write it down).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step folder-A
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3A**. The welcome screen, then the new account RF One with its photo.
4. In RF One: Contacts › **Add contact** › paste the address from Notepad › **Send request**. Then Account › **Backup** › **Back up now**. Save the file in Documents with the name **rf3-one**.
   You should see: RF Two is in the contacts. The file is saved.
5. Make the account locked again: close Spixi, wait 5 seconds, run this line, press **Ctrl+F5**, type the password of RF Two (button **Unlock**). Then close Spixi and wait 5 seconds.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step folder-B
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3B**. RF Two asks for its password and opens.
6. Spixi is closed. Run this line. Press **Ctrl+F5**.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step folder-A
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3A**. Then the screen **Unlock your wallet**.
7. Click **Back**. On the welcome screen: **Create new account**, name **RF New**, a third password, **Create my account**.
   You should see: The question **An account is already on this device**, with the buttons **Create new** and **Cancel**. The text says that the old account is put aside.
8. Click **Cancel**. Then run this line (Spixi may stay open).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step state
   ```
   You should see: The form is there and its button works again. The line says **wallet=True aside=0 walletsAside=0 contactsAside=0 contactsNow=1 sidefile=False**.
9. Close Spixi. Wait 5 seconds. Press **Ctrl+F5**. Type the password of RF One.
   You should see: RF One opens, with its photo and with RF Two in the contacts.

Result: Pass / Fail / N/A · note:

### W-NEW — Create new, then Restore: the old account goes aside  (`revfix3` W-NEW · `revfix3` W-RESTORE · switch: none)

W-ASK comes first.

1. Make the account locked again: close Spixi, wait 5 seconds, run this line, press **Ctrl+F5**, type the password of RF Two (button **Unlock**). Then close Spixi and wait 5 seconds.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step folder-B
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3B**. RF Two asks for its password and opens.
2. Spixi is closed. Run this line. Press **Ctrl+F5**.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step folder-A
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3A**. Then the screen **Unlock your wallet**.
3. Click **Back**. **Create new account**: name **RF New**, choose ANOTHER photo, a third password (write it down), **Create my account**. In the question click **Create new**.
   You should see: RF New opens, with the new name and the new photo. Contacts is empty: RF Two is NOT there.
4. Run this line (Spixi may stay open).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step state
   ```
   You should see: **wallet=True aside=1 walletsAside=1 contactsAside=1 contactsNow=0 sidefile=False**: the old wallet file and the old contact are in the folder restore-previous.
5. Close Spixi. Wait 5 seconds. Press **Ctrl+F5**.
   You should see: RF New opens by itself. No question, no password.
6. Make the account locked again: close Spixi, wait 5 seconds, run this line, press **Ctrl+F5**, type the password of RF Two (button **Unlock**). Then close Spixi and wait 5 seconds.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step folder-B
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3B**. RF Two asks for its password and opens.
7. Spixi is closed. Run this line. Press **Ctrl+F5**.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step folder-A
   ```
   You should see: The line **spixiUserFolder = SpixiWalkRF3A**. Then the screen **Unlock your wallet**.
8. Click **Back**. **Restore existing account**, pick the file **rf3-one**, type a WRONG password, **Restore account**.
   You should see: The message about the wrong password. NO question about an account on this device.
9. Type the password of RF One, **Restore account**.
   You should see: The question **An account is already on this device**, with the buttons **Restore** and **Cancel**. No second question about contacts.
10. Click **Cancel**, then **Restore account** again, then **Restore** in the question.
   You should see: After Cancel the form works again and the question comes again. After Restore: RF One opens with its photo, and RF Two is in the contacts.
11. Run this line (Spixi may stay open).
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step state
   ```
   You should see: **wallet=True aside=2 walletsAside=2 contactsAside=1 contactsNow=1 sidefile=False**.

Result: Pass / Fail / N/A · note:

### W-PASS — Change the password; delete a walk account, create, back up; PUT BACK  (`revfix3` W-PASS · `revfix3` W-BACKUP · `syncfix` S-CLOSE (step 7) · switch: none)

RF One is open (W-NEW). ★ Only the walk account in SpixiWalkRF3A is deleted here; step 4 checks the folder. Never do this on your own account and never on the test account.

1. Account › **Change Spixi password** (Security). Type a WRONG current password and a new one of 10 characters or more, two times. **Change password**.
   You should see: The message that the current password is not right.
2. Type the right current password and the new one two times (write it down). **Change password**. Then run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step state
   ```
   You should see: **Password changed**. The line ends with **sidefile=False**.
3. Close Spixi. Wait 5 seconds. Press **Ctrl+F5**.
   You should see: The account opens by itself, with its contacts. No password is asked.
4. Look at Account: the name must be **RF One** (or RF New). Then run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step which-folder
   ```
   You should see: **spixiUserFolder = SpixiWalkRF3A** and the name of a walk account. Anything else: stop, do the last step.
5. Account › **Delete data…** › **Delete account**, and confirm. Do NOT close Spixi. **Create new account**: name **RF Three**, a password that you write down.
   You should see: The welcome screen, then RF Three opens. No question about an old account.
6. Still with no restart: Account › **Backup** › **Back up now**. Save the file in Documents with the name **rf3-three**.
   You should see: The window to save the file COMES. After it the button says **Backed up**, and there is no message **Backup not made**.
7. Run these two lines.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step state
   ```
   ```
   "backup=" + [bool](Get-ChildItem "$env:USERPROFILE\Documents" -Filter "rf3-three*" -File | Where-Object { $_.Length -gt 1000 })
   ```
   You should see: **wallet=True aside=0 walletsAside=0 contactsAside=0 contactsNow=0 sidefile=False** and **backup=True**: Delete account also removed what was put aside.
8. **PUT BACK.** Close Spixi. Wait 5 seconds. Run this line, then press **Ctrl+F5**.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\train8.ps1" -Step put-back
   ```
   You should see: **put back**. Your Windows test account opens; it asks for its password once. The walk folders, the copies and the files train8-win, rf3-one and rf3-three stay in Documents until the main chat says that they may go.

Result: Pass / Fail / N/A · note:

## Later, on the Mac and the iPhone — not today

Seven cards for the next Apple walk. A build of `work/train8`, or of `redesign/frontend` after its merge (wipe `obj` and `bin` first). Look at the branch in the terminal before you build: `git log --oneline -60 | grep "work/train8"` gives at least one line.

### I-LOCK — iPhone: the keyboard goes with the chat  (`revfix2` I-LOCK · switch: none · Apple later)

Steps: private (2 steps, on the page).

Result: Pass / Fail / N/A · note:

### M-LOCK — Mac: the keys stay in the lock  (`revfix2` M-LOCK · switch: none · Apple later)

Steps: private (2 steps, on the page).

Result: Pass / Fail / N/A · note:

### I-FRAME — iPhone and Mac: the same test  (`revfix7` I-FRAME · switch: none · Apple later)

Steps: private (4 steps, on the page).

Result: Pass / Fail / N/A · note:

### M-SAVE — Mac: Cancel in the save panel asks nothing; what the system backup leaves out  (`revfix10` M-SAVE · switch: none · Apple later)

A test account. Not your own account.

1. Build and start Spixi from this branch. Account › **Backup** › **Back up now**.
   You should see: The window **Choose Action** with **Save File**, **Share File**, **Cancel**.
2. **Save File**, then **Cancel** in the panel.
   You should see: NO question **Did you save the backup?**. (The build of before asked it here: then the build is old, stop.) The line directly above the button **Back up now** is as before.
3. **Back up now** › **Save File** › save it on the Desktop.
   You should see: The question **Did you save the backup?** comes. **Yes**: the line says **Backed up** with the date of today. Delete the file from the Desktop at the end.
4. Open Terminal. Run this line. It reads which files of Spixi the system backup leaves out; it changes nothing. (The iPhone runs the same code.)
   ```
   cd ~/Documents/Spixi && tmutil isexcluded Chats Downloads ixian.log wallet.ixi Acc
   ```
   You should see: **[Excluded]** for Chats, Downloads and ixian.log. **[Included]** for wallet.ixi and Acc. (A name that is not there gives an error line: skip it.)

Result: Pass / Fail / N/A · note:

### I-SCAN — iPhone and Mac: the scanner still works, a photo still has its picture  (`revfix12` I-SCAN · switch: none · Apple later)

1. On the iPhone: Contacts › **Add contact** › the scanner. Point it at the QR code of another test account.
   You should see: The picture of the camera, and the code is read. (The first time: the question of iOS for the camera.)
2. The same on the Mac (its scanner is another one; this step looks that nothing broke).
   You should see: The picture of the camera, and the code is read.
3. On each of the two: send a normal photo, and receive one.
   You should see: Both photos show their picture in the chat and open with a tap.
4. On the Mac: click the window of another app beside Spixi and wait 15 seconds.
   You should see: The window of Spixi still shows its page, not a plain cover. A plain cover: write in the note how long it stays.

Result: Pass / Fail / N/A · note:

### I-LOG — iPhone: "Send log" gives the zip  (`pushfreeze` I-LOG · switch: none · Apple later)

A test account.

1. Build and start Spixi from this branch on the iPhone. Account › Developer. Tap **Send log**.
   You should see: The share sheet opens with **spixi-log.zip**. (**spixi-log.txt** = the old build: stop.)
2. Choose **Save to Files** and save it. Open the app Files and tap the file.
   You should see: A folder with **ixian.log** and, after some starts, **ixian.0.log** and more. Delete the zip and the folder at the end.

Result: Pass / Fail / N/A · note:

### I-CLOSE — iPhone: swipe the app away in the middle of a sync  (`syncfix` I-CLOSE · switch: none · Apple later)

1. Restore a test account that has payments on the iPhone. Open the Wallet tab.
   You should see: The Wallet tab says that the app is checking for your transactions.
2. While it says so: swipe Spixi away from the list of open apps. Open it again. Do this ten times, each time after about 10 to 30 seconds.
   You should see: Spixi opens each time, and the check goes on; it does not begin again.
3. Leave Spixi open until the check is done.
   You should see: The same payments as on the other device with this account.

Result: Pass / Fail / N/A · note:

## Which card of a batch is in which card here

| Card before | Card now |
|---|---|
| revfix1 W-WORDS | W-WORDS (steps 1, 2, 6, 9, 10, 11, 12) |
| revfix1 A-WORDS | A-WORDS (steps 1, 2, 3, 9, 12, 13, 14) |
| texts1 W-TEXTS | W-WORDS (steps 1, 3, 4, 5, 7, 8) |
| texts1 A-TEXTS | A-WORDS (steps 4, 5, 6, 7, 8, 10, 11) |
| revfix2 W-LOCK-OLD | not here: done 2026-12-25 |
| revfix2 W-LOCK | S-WIN (step 6) · W-LOCK (steps 1, 2, 3, 4, 5, 6, 7, 8) |
| revfix2 W-LOCK-2 | W-LOCK (steps 9, 10, 11, 12, 13) |
| revfix2 A-LOCK | A-LOCK (steps 5, 6, 7, 8, 9, 10) |
| revfix2 I-LOCK | I-LOCK (steps 1, 2) |
| revfix2 M-LOCK | M-LOCK (steps 1, 2) |
| revfix3 W-ASK | S-WIN (step 6) · W-ASK (steps 1, 2, 3, 4, 5, 6, 7, 8, 9) |
| revfix3 W-NEW | S-WIN (step 6) · W-NEW (steps 1, 2, 3, 4, 5) |
| revfix3 W-RESTORE | S-WIN (step 6) · W-NEW (steps 6, 7, 8, 9, 10, 11) |
| revfix3 W-PASS | S-WIN (step 6) · W-PASS (steps 1, 2, 3) |
| revfix3 W-BACKUP | S-WIN (step 6) · W-PASS (steps 4, 5, 6, 7, 8) |
| revfix4 W-WORDS | W-CHAT (steps 1, 2, 3) |
| revfix4 W-SEND | W-CHAT (steps 4, 5, 6, 7) |
| revfix4 A-SEND | A-CHAT (steps 1, 2, 3) |
| revfix4 W-NAME | W-NAME (steps 1, 2, 3, 4) |
| revfix4 A-NOTE | PAY (steps 2, 3, 4, 5) |
| revfix7 A-BUILD | S-AND (steps 1, 2, 3, 4) |
| revfix7 A-FRAME | S-AND (step 3) · A-FRAME (steps 1, 2, 3, 4) |
| revfix7 A-APP | S-AND (step 3) · GAME (steps 1, 2, 3, 4) |
| revfix7 W-APP | S-WIN (step 6) · GAME (steps 5, 6, 7) |
| revfix7 I-FRAME | I-FRAME (steps 1, 2, 3, 4) |
| revfix10 A-BACK | S-AND (step 3) · A-BACKUP (steps 1, 2, 3, 4) |
| revfix10 A-SAVE | S-AND (step 3) · A-BACKUP (steps 5, 6, 7) |
| revfix10 A-SHARE | S-AND (step 3) · A-BACKUP (steps 8, 9) |
| revfix10 W-SAVE | S-WIN (step 6) · S-CLOSE (steps 1, 2, 3) |
| revfix10 M-SAVE | M-SAVE (steps 1, 2, 3, 4) |
| pushfreeze A-OLD | A-OLD (steps 1, 2, 3, 4, 5) |
| pushfreeze A-NEW | S-AND (step 5) · A-NEW (steps 1, 2, 3, 4, 5, 6, 7) |
| pushfreeze A-PUSH | S-AND (step 5) · A-PUSH (steps 1, 2, 3, 4, 5, 6, 7, 8) |
| pushfreeze A-BACK | S-AND (step 5) · A-NET (steps 1, 2, 3, 4) |
| pushfreeze S-LOG | S-WIN (steps 7, 8, 9) · S-AND (step 5) |
| pushfreeze I-LOG | I-LOG (steps 1, 2) |
| revfix12 A-READ | S-AND (step 3) · A-READ (steps 1, 2, 3, 4, 5) |
| revfix12 A-LOCK | S-AND (step 3) · A-LOCK (steps 1, 2, 3, 4) |
| revfix12 A-PHOTO | S-AND (step 3) · A-CHAT (steps 4, 5, 6) |
| revfix12 W-SMALL | S-WIN (step 6) · W-NAME (steps 5, 6, 7, 8, 9) |
| revfix12 I-SCAN | I-SCAN (steps 1, 2, 3, 4) |
| syncfix S-PAY | PAY (steps 1, 6, 7) |
| syncfix S-CLOSE | S-CLOSE (steps 3, 4, 5, 6, 7, 8) |
| syncfix S-OFF | PAY (steps 8, 9, 10, 11, 12) |
| syncfix T-LARGE | not here: the tester, not Damir |
| syncfix I-CLOSE | I-CLOSE (steps 1, 2, 3) |

## Harness proof (not a card)

What no card can show stands in the "Harness proof" list of each batch's own sheet: `docs/walk-revfix1.md`, `-texts1`, `-revfix2`, `-revfix3`, `-revfix4`, `-revfix7`, `-revfix10`, `-pushfreeze`, `-revfix12`, `-syncfix`.
