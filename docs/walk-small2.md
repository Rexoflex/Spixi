# Walk — small2 (leaving the app, a push that wakes it, Save in the photo viewer, the theme, "Requested")

**NOT YET: these cards are for the next join.** They get no page of their own. The join takes them into its sheet, behind its card BUILD, and puts its own script name in place of "the line of the join".

- Only TEST accounts. **Never Delete account on a test account** (card DELETE uses the second copy), never `adb uninstall`, never `pm clear`.
- **No card sends IXI.** Windows starts with **Ctrl+F5**. Spixi is set to **English**.
- 6 cards, about 25 minutes (an estimate). Later, on Apple: SAVE on the Mac and the iPhone.

### LEAVE — Go out at once, and no message is lost  (A52s, Windows)  · 3 min

1. **A52s:** Close Spixi: swipe it away in the list of open apps.
   **Windows:** Send **one**, **two** and **three** to the A52s.
2. **A52s:** Open Spixi by hand. As soon as you see the chats, go to the Home screen. Do this three times, one after the other.
   You should see: Each time the Home screen is there at once.
   If it is different: It stands still for a second or more, or Android says that Spixi does not respond: Fail, write how long.
3. **A52s:** Wait one minute. Open Spixi, open the chat.
   You should see: **one**, **two**, **three**, each one time.
   If it is different: One is not there, or is there two times: Fail, write which one.

Result: Pass / Fail / N/A · note:

### WAKE — A message wakes the closed app  (A52s, Windows)  · 4 min

1. **A52s:** Go to the Home screen (do not swipe Spixi away). Wait one minute.
   **Windows:** Run this line:

   ```
   adb -d shell am kill com.ixilabs.spixi.dev; $r = "$(adb -d shell pidof com.ixilabs.spixi.dev)".Trim(); if ($r) { "still there: wait one minute and run it again" } else { "killed" }
   ```
2. **Windows:** In Spixi send **wake 1** to the A52s, wait five seconds, then close Spixi on Windows. Leave it closed to the end of the card.
   **A52s:** You should see: One notification within one minute.
   If it is different: None after two minutes, or two: Fail, write how many.
3. **A52s:** Tap the notification. The chat opens.
   You should see: **wake 1**, one time, with Windows still closed.
   If it is different: It is not there: Fail; wait one minute more and write if it comes.

Result: Pass / Fail / N/A · note:

### DELETE — Delete account right after the start  (A52s, the second copy)  · 5 min

- ★ Only in the second copy, **SpixiProbe**. The two icons look the same: open it only with the line of the join. No second copy on the phone: N/A.

1. **A52s:** In SpixiProbe make an account **Old One** and be in contact with your Windows account, as the card P-NEW of the walk of train 10 says. Close SpixiProbe: swipe it away.
   **Windows:** Send **old 1** and **old 2** to **Old One**.
2. **A52s:** Open SpixiProbe with the line of the join. ★ Look at the name in Account: it must be **Old One**. Go at once to Account › **Delete data…** › **Delete account**, and confirm.
   You should see: The welcome screen, after some seconds.
   If it is different: Another name than **Old One**: STOP, do not delete. More than ten seconds: Fail, write how long.
3. **A52s:** **Create new account**, name **New Two**. Wait one minute.
   You should see: No chat and no contact. Nothing of **old 1** or **old 2**.
   If it is different: Something of the old account is there: Fail, make a photo.

Result: Pass / Fail / N/A · note:

### SAVE — Save says when it fails  (Windows, A52s)  · 4 min

1. **A52s:** Send a photo to the Windows account.
   **Windows:** Download it in the chat: the round button with the arrow down. Click the photo: it opens large.
   **Windows:** Click the button with the arrow down into a bar, at the top right.
   You should see: The Windows window "Save as".
   If it is different: Nothing opens and no words come: Fail.
2. **Windows:** Press **Cancel** in that window.
   You should see: The photo, and no words.
3. **Windows:** Leave the photo open in Spixi. In Explorer open **Documents › Spixi › Downloads** and give the photo another name. Click the same button in Spixi.
   You should see: **The photo could not be saved.** at the bottom.
   If it is different: Nothing, or an English note of Windows beside it: Fail.
   Then: Give the photo its old name back.
4. **A52s:** Open a photo in a chat, tap the same button, choose a folder, save.
   You should see: No words. The photo is in the folder.
   If it is different: **The photo could not be saved.** and the photo is there: Fail.

Result: Pass / Fail / N/A · note:

### THEME — The theme is the same on each page  (Windows, A52s)  · 6 min

1. **Windows:** In Spixi: Account › **Theme** › **System**. Go to Chats.
2. **Windows:** In the Windows settings (Personalisation › Colours) change the mode from light to dark, or from dark to light. Open **Account** in Spixi.
   You should see: The bar on the left side and the page have the same theme. No flash of the other one.
   If it is different: One is light and one is dark: Fail, make a picture.
3. **Windows:** Set **Theme** to **Light**, go to Chats, open Account. The same with **Dark**.
   You should see: The theme that you picked.
   Then: Take your own theme and mode back.
4. **A52s:** In Spixi: Account › **Theme** › **System**. In the Android settings: Developer options › **Don't keep activities**: on.
5. **A52s:** Open Spixi, open a chat. Pull down the bar from the top and tap **Dark mode** while Spixi is in front.
   You should see: The chat changes its theme.
6. **A52s:** Go to the Home screen, wait ten seconds, open Spixi. Look at Chats, Wallet and Account.
   You should see: Each page in the new theme.
   If it is different: One page is in the old theme: Fail, write which one.
   Then: **Don't keep activities**: off. Take your own mode back.

Result: Pass / Fail / N/A · note:

### REQUEST — "Requested" after the request is out  (Windows, A52s)  · 3 min

1. **Windows:** In the chat with the A52s: the button with the plus › **Request**, amount **1**, then the large button at the bottom.
   You should see: **Requested**, then the sheet closes and the card of the request is in the chat, one time.
   **A52s:** You should see: The request, one time.
   If it is different: The button keeps turning: Fail.
2. **Windows:** Click the name at the top of the chat, then **Request** in the page that opens. Amount **2**.
   You should see: The same.
   **A52s:** Tap **Decline** on both.

Result: Pass / Fail / N/A · note:
