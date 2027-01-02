# Walk — final1 (the measuring tools are out of the app)

**NOT YET.** This sheet has no build of its own. The cards are walked with the next join: its build card comes first, then these.

Windows and the A52s. Four cards, about 12 minutes. Nothing looks different: these cards prove that chat, payment, lock and log work as before.

Your test accounts stay (L149): **never** Delete account, never `adb uninstall`, never `pm clear`; on the A52s every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. After a close, **wait 5 seconds** before the next start. The label texts are the English ones.

★ **Do step 1 of F-START on the OLD build, before the build card of the join.** The new build has no switches on the Developer page. A switch that you left Off there stays Off on this device.

## Cards

### F-START — The old switches are put back, then a start and a chat with photos  (`final1` · Windows and A52s · switch: all at their default)

1. BEFORE the new build, on Windows and on the A52s: turn Developer mode **off**, and **on** again, the way you always do (the 10 taps). Then Account › **Developer**. On the card **Release flags (a change acts after a restart)** every row is **On**, but the two rows that say **default OFF** (flagNetPause, flagPushRow) are **Off**. Change what is different. On the A52s too: on the card **Chat open on Android (flash probe)** all three rows are **On**, and on the card **Overlay container (Android)** the first row is chosen. Close Spixi and open it one time.
   You should see: every row as above, on both devices.
2. Do the build card of the join. Open Spixi on Windows and on the A52s.
   You should see: both open with the test accounts. Chats, Contacts, Apps and Wallet open one after the other.
3. On both devices open a chat with photos. Scroll up until older messages come, then down to the end. Open one photo and close it.
   You should see: the photos are there, older messages come in, and the photo opens and closes as before.
4. Send a photo and a voice message from the A52s to Windows. Play the voice message there.
   You should see: both arrive, and the voice message plays.

Result: Pass / Fail / N/A · note:

### F-PAY — A payment page is opened and left: nothing is sent  (`final1` · Windows and A52s)

1. On the A52s: Wallet › **Send**. Choose a contact and type 1 as the amount (the account must hold more than 1 IXI). Press **Review**. ⚠ **Never press Confirm & send.** Go back until Wallet shows.
   You should see: the page **Review payment** with the contact, the amount and the fee. After Back the balance is the same, and there is no new payment in the list.
2. The same on Windows.
   You should see: the same.

Result: Pass / Fail / N/A · note:

### F-LOCK — Away and back, with the app lock  (`final1` · Windows and A52s)

1. On both devices: Account › **Security & privacy**. Write down if **App lock** is on. Turn it on where it is off.
   You should see: App lock is on.
2. A52s: open a chat. Press the Home key. Wait 2 minutes. Open Spixi again.
   You should see: the lock page, never the chat. After the fingerprint or the password the same chat shows, and you can type.
3. A52s: open a chat, press the Home key and come back at once.
   You should see: the chat, at the same place.
4. Windows: close Spixi, wait 5 seconds, start it with **Ctrl+F5**.
   You should see: the lock page. After the password Spixi opens.
5. Put App lock back to what you wrote down.
   You should see: the old setting, on both devices.

Result: Pass / Fail / N/A · note:

### F-LOG — The Developer page shows the log and sends it  (`final1` · Windows and A52s)

1. On both devices: Account › **Developer**.
   You should see: the page has the text of the log, **Copy log** and **Send log**, and nothing else: no switches and no test data.
2. Windows: press **Send log** and save the file in Downloads. Open it.
   You should see: a zip with **ixian.log**, and with **ixian.0.log** when Spixi was started before; never more than these two.
3. In **ixian.log** search for **[FLAGS]**. Then look at the same lines near the top of the log on the page of the A52s.
   You should see: the values are 1 (**lockdelay=60** is right). These values 0 are right: **applock=0**, **pushrow on=0**, **netpause pause=0**, and on Windows **thumbstore=0 voicestore=0**. Another value 0: write its name in the note.
4. A52s: press **Send log**, then close the share window.
   You should see: the share window of the phone with one zip file. Spixi is as before after you close it.

Result: Pass / Fail / N/A · note:

## Apple walk (later)
F-START step 3, F-LOCK step 2 and F-LOG step 4 on the iPhone; F-LOG step 1 on the Mac.

## Harness proof (not a card)
- One build for developers and stores, no mark, the Developer page: `scripts/pins-final1/a-same.mjs`.
- The code is the code of before without the marks: `docs/review-brief-final1.md` § 2.
