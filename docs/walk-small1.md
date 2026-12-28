# Walk — small1 (the theme after a start with no screen; an ordinary sync)

The same cards are the private page "Spixi walk · small1" (https://claude.ai/artifact/RiEVvaTHmKDSrCRgm3X1W4). One card per row; a green "You should see" and an "If it is different" under each step.

★ **NOT YET: this needs the joined build.** The branch work/small1 is one batch of a train. The main chat tells you when the build with it is there. There is no build card here. The script `small1-theme.ps1` lies in `Claude outputs\_transfer` on the PC; it is not in the repo.

New here: (1) Android: Spixi with the theme "System" has the theme of the phone also when the phone changed while Spixi ran with no screen. (2) A proof packet of the sync with a wrong shape is dropped; an ordinary sync is as before. No switch.

- Only TEST accounts: never your own account, never **Delete account**, never `adb uninstall`, never `pm clear`.
- Windows = Visual Studio and **Ctrl+F5**, never `dotnet build` for Windows.
- Spixi is set to **English** on both devices.
- Run `use-a52s.ps1` as you always do before the first line that uses the phone.

## THEME — The theme "System" after a start with no screen

You need: A52s, Windows. Time: about 8 minutes. From small1 item 1 · switch: none.
- A push can start Spixi at night with no screen. When the phone was light in the morning, Spixi was still dark. The script does the same in one minute, two times.
- The script changes the dark mode of the phone and puts it back at the end.

1. **A52s:** Connect the A52s by USB and unlock it. Open Spixi, go to **Account** › **Theme**. Write down what is chosen there. Choose **System**. If **App lock** is on (**Account** › **Security & privacy**), turn it off for this card and write that down.
   You should see: **System** has the mark. Spixi opens with no lock.
2. **Windows:** Run this line. It stops Spixi, starts it with no screen, changes the dark mode and opens Spixi. It does this two times.
   **A52s:** Do not touch the phone until the window says **NOW LOOK AT THE PHONE**. The blue or dark picture at the start is not a fault: look at the chats after it.
   **Windows:** Answer the two questions of the window, each time: **d** or **l**, then **y** or **n**.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\small1-theme.ps1" -Step system
   ```
   You should see: First: the phone is light, and your chats are **light** from the first moment. Then: the phone is dark, and your chats are **dark** from the first moment. The last line in the window is **RESULT=OK**.
   If it is different: **RESULT=WRONG**: copy all lines of the window into the note. Red text: do what it says. The same red text a second time: copy it into the note and mark Fail.
3. **A52s:** In Spixi go to **Account** › **Theme** and choose **Light**.
   **Windows:** Run this line. Answer the two questions.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\small1-theme.ps1" -Step own
   ```
   You should see: The phone is dark, and your chats stay **light**. **RESULT=OK**.
   If it is different: **RESULT=WRONG**: copy all lines into the note.
4. **A52s:** In Spixi go to **Account** › **Theme** and choose again what you wrote down in step 1. If you turned **App lock** off in step 1, turn it on again. Look at the phone itself. If the dark mode of the phone has a schedule, turn the screen off and on one time first.
   You should see: Spixi has your theme again. The dark mode of the phone is as it was before this card.
   If it is different: The dark mode of the phone is another one: set it by hand and write it in the note.

Result: Pass / Fail / N/A · note:

## SYNC — An ordinary sync still ends

You need: Windows, A52s. Time: about 10 minutes, most of it waiting. From small1 item 2 · switch: none (flagProofStart as it is).
**Careful:** One payment of 0.01 IXI and its fee, between your own two test accounts. You can use a payment of the card PAY of the train in its place.
- Do this card when Spixi on Windows was closed for an hour or longer, for example in the morning. Then it has something to catch up.

1. **Windows:** Press **Ctrl+F5**. Click **Wallet**. Wait until the line **Checking for your transactions** is gone. It can be so short that you do not see it.
   You should see: The line goes away after some minutes at most. The payments that you had are all there.
   If it is different: It is still there after 15 minutes: write the time in the note and mark Fail.
2. **A52s:** Open the chat with your Windows account. Send **0.01 IXI**. Confirm it.
   You should see: After some minutes **Completed** in both chats.
   If it is different: Not after 15 minutes: do steps 3 and 4 and mark Fail.
3. **Windows:** Leave Spixi open. Run this line. It only reads the log file of this start.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\small1-theme.ps1" -Step sync-win
   ```
   You should see: **dropped=0** and **RESULT=OK**.
   If it is different: **NO PROOF YET**: wait some minutes and run the line again. **RESULT=WRONG**: copy the lines into the note. Red text: do what it says.
4. **A52s:** Leave Spixi open, with the cable in.
   **Windows:** Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\small1-theme.ps1" -Step sync-phone
   ```
   You should see: **dropped=0** and **RESULT=OK**.
   If it is different: **NO PROOF YET**: wait some minutes and run the line again. **RESULT=WRONG**: copy the lines into the note. Red text: do what it says.

Result: Pass / Fail / N/A · note:
