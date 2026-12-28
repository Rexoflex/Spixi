# Walk — pushfix (the push package 6.2.3 with our own fixes; Delete account; the permission question)

The same cards are the private page "Spixi walk · pushfix" (https://claude.ai/artifact/G45V2tKqQUpS7cemyeGGV7; one card open at a time, a Copy button per command, "Copy results"). This file and the page are made from ONE card list.

★ **NOT YET: this needs the joined build.** The main chat tells you when.

Only TEST accounts (L149), never your own account. **Never Delete account on a test account:** only in the second copy **SpixiProbe**. Never `adb uninstall`, never `pm clear`, never "Force stop".

Spixi is set to **English**. Do the cards in this order; you can stop after each part.

## Part 1 · The test account on the A52s — about 25 minutes

### A-ASK — A52s: Spixi asks for notifications itself, one time  (step 2 point 5 · switch: none)

- The A52s has the joined build and is on the USB cable. Run `use-a52s.ps1` first.
- No command of this card touches your data.

1. **Windows:** Run this line · `adb -d shell pm revoke com.ixilabs.spixi.dev android.permission.POST_NOTIFICATIONS; adb -d shell pm clear-permission-flags com.ixilabs.spixi.dev android.permission.POST_NOTIFICATIONS user-set; adb -d shell pm clear-permission-flags com.ixilabs.spixi.dev android.permission.POST_NOTIFICATIONS user-fixed` · (It takes back only the permission for notifications, so that Spixi asks again.)
   You should see: No text.
   If it is different: Red text: open Settings of Android, Apps, Spixi Dev, Notifications, turn them on, and mark this card N/A.
2. **A52s:** Open Spixi and unlock it · Wait about 10 seconds
   You should see: Android asks ONE time if Spixi may send you notifications. Nothing else lies over the page before or after the question.
   If it is different: No question: open Settings of Android, Apps, Spixi Dev, Notifications, turn them on; mark Fail. A dialog of another look that sends you to the settings: Fail, write its words.
   Then: Tap **Don't allow**.
3. **A52s:** Tap a chat, go back, tap **Wallet**, go back to the chats · Wait 30 seconds
   You should see: Every tap works at once. No second question.
4. **A52s:** Go to the Home screen (do not swipe Spixi away) · Wait one minute **Windows:** Run this line · `adb -d shell am kill com.ixilabs.spixi.dev; $r = "$(adb -d shell pidof com.ixilabs.spixi.dev)".Trim(); if ($r) { "still there: wait one minute and run it again" } else { "killed" }` · (It ends the process of the app the way Android does it) **A52s:** Open Spixi and unlock it
   You should see: Windows says **killed**. Spixi asks again, one time.
   If it is different: No question: open the settings of Android, Apps, Spixi Dev, Notifications, and turn them on.
   Then: Tap **Allow**.

Result: Pass / Fail / N/A · note:

### A-PUSH — A52s: a push comes to the killed, the closed and the open app; the tap; mute  (steps 1 and 2 · switch: none)

- Do A-ASK first. The Motorola has a second test account that is a contact of the account on the A52s. Never "Force stop" (a phone gets no push for an app that was stopped so).

1. **Killed app.** **A52s:** Go to the Home screen (do not swipe Spixi away) · Wait one minute **Windows:** Run this line · `adb -d shell am kill com.ixilabs.spixi.dev; $r = "$(adb -d shell pidof com.ixilabs.spixi.dev)".Trim(); if ($r) { "still there: wait one minute and run it again" } else { "killed" }` **Motorola:** Send the message **one** to the A52s · Wait up to one minute
   You should see: Windows says **killed**. The A52s shows one notification of Spixi (the name of the contact, or New Message; no second one for the same message).
   If it is different: No notification after two minutes: Fail.
2. **A52s:** Tap the notification · Unlock if it asks
   You should see: The chat with that contact opens, and the message **one** is there.
3. **Closed app.** **A52s:** Go to the Home screen and turn the screen off **Motorola:** Send **two**
   You should see: One notification within one minute.
4. **Open app.** **A52s:** Open Spixi and stay on the list of chats **Motorola:** Send **three**
   You should see: The chat goes to the top with **three**. No second row for it.
5. **Mute.** **A52s:** Open the chat, tap its name, tap **Mute** · Go to the Home screen **Motorola:** Send **four**
   You should see: No notification. In Spixi the message **four** is there.
   Then: Tap **Unmute**.

Result: Pass / Fail / N/A · note:

### A-ICON — A52s: the number on the icon follows the notifications  (step 2 point 3 · switch: none)

- On the A52s: the settings of Android, Notifications, "App icon badges" is on.

1. **A52s:** Open Spixi, read every chat · Go to the Home screen
   You should see: No number and no dot on the icon of Spixi.
   If it is different: A number that stays although no notification is there: write it in the note, restart the phone, look again.
2. **Motorola:** Send **five**, wait one minute, send **six**
   You should see: The icon has a dot or a number.
3. **A52s:** Open the chat from the notification · Go to the Home screen
   You should see: The notification is gone, and the dot or the number is gone.

Result: Pass / Fail / N/A · note:

## Part 2 · Delete account, in a second copy of the app — about 45 minutes, 20 of them are waiting

### P-BUILD — A second copy of Spixi on the A52s, with a throw-away account  (step 3, the set-up · switch: none)

- ★ **Delete account is walked ONLY in this second copy, never in Spixi Dev.** The copy has its own data; in Settings › Apps its name is **SpixiProbe**. Your test account is not touched.
- The build empties a build folder: do this part last, or build the Windows app again after it.
- If the build or the install fails: mark this part N/A and write "needs a spare phone".

1. **Build it.** **Windows:** Close Visual Studio · Run this line. It takes some minutes · `cd "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Debug -p:ApplicationId=com.ixilabs.spixi.probe -p:ApplicationTitle=SpixiProbe -p:EmbedAssembliesIntoApk=true`
   You should see: **Build succeeded**.
   If it is different: Red text: mark this part N/A, "needs a spare phone".
2. **Install it.** **Windows:** Run this line · `cd "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Debug\net10.0-android\com.ixilabs.spixi.probe-Signed.apk`
   You should see: **Success**. On the A52s: Settings › Apps shows **SpixiProbe**. The two icons can look the same and have the same name: so never open the second copy by its icon.
   If it is different: "No such file": the build took another name; mark N/A, "needs a spare phone".
3. **The first account.** **Windows:** Run this line. It opens the second copy · `adb -d shell monkey -p com.ixilabs.spixi.probe -c android.intent.category.LAUNCHER 1` **A52s:** If it asks for the camera: allow or refuse, both are right · **Create new account**, name **Old One**, a password that you write down for this part · Tap **Allow** when Android asks for notifications
   You should see: The list of chats.
   If it is different: The account of your test phone is there: STOP, you are in the wrong app.
4. **A contact.** **A52s:** Show the QR code of **Old One** (Account) **Motorola:** Contacts › **Add contact**, scan the code **A52s:** Accept the request
   You should see: The chat is there on both phones.
5. **It gets a push.** **A52s:** Go to the Home screen, wait one minute **Windows:** Run this line · `adb -d shell am kill com.ixilabs.spixi.probe; $r = "$(adb -d shell pidof com.ixilabs.spixi.probe)".Trim(); if ($r) { "still there: wait one minute and run it again" } else { "killed" }` **Motorola:** Send **old 1** to **Old One**
   You should see: Windows says **killed**. One notification of SpixiProbe within one minute.
   If it is different: No notification: the second copy gets no push on this phone. Mark this part N/A and write it.

Result: Pass / Fail / N/A · note:

### P-DEL — After Delete account no notification comes; the next account gets its pushes  (step 3 (a), (b), (c) · switch: none)

- Only in **SpixiProbe**. Do P-BUILD first.

1. **Delete it.** **Windows:** Run this line · `adb -d shell monkey -p com.ixilabs.spixi.probe -c android.intent.category.LAUNCHER 1` **A52s:** ★ Look at the name in Account: it must be **Old One** · Account › **Delete data…** › **Delete account**, and confirm
   You should see: The welcome screen. No notification of SpixiProbe is left.
   If it is different: Another name than **Old One**: STOP, do not delete.
2. **Nothing comes.** **A52s:** Stay on the welcome screen for one minute · Go to the Home screen, wait one minute **Windows:** Run this line · `adb -d shell am kill com.ixilabs.spixi.probe; $r = "$(adb -d shell pidof com.ixilabs.spixi.probe)".Trim(); if ($r) { "still there: wait one minute and run it again" } else { "killed" }` **Motorola:** Send **old 2** to **Old One** · Wait three minutes
   You should see: No notification of SpixiProbe, and no number on its icon.
   If it is different: A notification: Fail, write its words.
3. **A new account.** **Windows:** Run this line · `adb -d shell monkey -p com.ixilabs.spixi.probe -c android.intent.category.LAUNCHER 1` **A52s:** **Create new account**, name **New Two** · Show its QR code **Motorola:** **Add contact**, scan the code **A52s:** Accept the request
   You should see: The chat is there on both phones.
4. **It gets its push.** **A52s:** Go to the Home screen, wait one minute **Windows:** Run this line · `adb -d shell am kill com.ixilabs.spixi.probe; $r = "$(adb -d shell pidof com.ixilabs.spixi.probe)".Trim(); if ($r) { "still there: wait one minute and run it again" } else { "killed" }` **Motorola:** Send **new 1** to **New Two** · Send **old 3** to **Old One**
   You should see: One notification, for **new 1**. Nothing for **old 3**.
   If it is different: No notification for **new 1** after three minutes: Fail.

Result: Pass / Fail / N/A · note:

### P-OFF — Delete account with no network, a new account in the same run  (step 3 (a), (b) · switch: none)

- Only in **SpixiProbe**. Do P-DEL first. Do not close the app between step 1 and step 3.

1. **Windows:** Run this line · `adb -d shell monkey -p com.ixilabs.spixi.probe -c android.intent.category.LAUNCHER 1` **A52s:** ★ Look at the name in Account: it must be **New Two** · Turn the **flight mode** on · Account › **Delete data…** › **Delete account**, and confirm
   You should see: The welcome screen comes as fast as with a network.
   If it is different: Another name than **New Two**: STOP, do not delete.
2. **A52s:** Turn the flight mode off, wait 20 seconds · **Create new account**, name **New Three** · Show its QR code **Motorola:** **Add contact**, scan the code **A52s:** Accept the request
   You should see: The chat is there on both phones.
3. **A52s:** Wait two minutes, go to the Home screen, wait one minute **Windows:** Run this line · `adb -d shell am kill com.ixilabs.spixi.probe; $r = "$(adb -d shell pidof com.ixilabs.spixi.probe)".Trim(); if ($r) { "still there: wait one minute and run it again" } else { "killed" }` **Motorola:** Send **three 1** to **New Three**
   You should see: One notification of SpixiProbe.
   If it is different: Nothing after three minutes: Fail.
4. **Clean up.** **A52s:** Open Settings › Apps › **SpixiProbe** · ★ Read the name at the top. It must be **SpixiProbe** · Tap **Uninstall**. Do NOT use the icon on the Home screen for this
   You should see: Settings › Apps shows no SpixiProbe. Spixi Dev is there, with your account.
   If it is different: The page shows another name: STOP, go back.

Result: Pass / Fail / N/A · note:

## Later, on the iPhone — about 20 minutes, with the Apple walk

### I-PUSH — iPhone: a push comes as before; the tap; mute  (steps 1 and 2 · switch: none)

- The joined build on the iPhone, with your TEST account. A contact on another device sends.

1. **iPhone:** Swipe Spixi away **Motorola:** Send **one**
   You should see: One notification with the name of the contact.
2. **iPhone:** Tap it
   You should see: The chat opens, and **one** is there.
3. **iPhone:** **Mute** the contact, go to the Home screen **Motorola:** Send **two**
   You should see: No notification, or one with only general words, as before.
   Then: Tap **Unmute**.

Result: Pass / Fail / N/A · note:

### I-DEL — iPhone: after Delete account no notification with a name; the next account gets its pushes  (step 3 (b), (c) · switch: none)

- ★ **Needs a spare iPhone with a throw-away account.** There is no second copy of the app on the iPhone. Without a spare iPhone: N/A.

1. **Motorola:** Send **old 1**, so that a notification is there **iPhone:** Open Spixi from its icon, **Delete account** of the throw-away account
   You should see: The welcome screen. The notification and the number on the icon are gone.
2. **iPhone:** Swipe Spixi away **Motorola:** Send **old 2** to the old account, wait three minutes
   You should see: No number on the icon. No notification, or one with only general words (Spixi, New message).
   If it is different: A row with the name of a contact: Fail.
3. **iPhone:** **Create new account**, be a contact of the Motorola, swipe Spixi away **Motorola:** Send **new 1** to the new account
   You should see: One notification.
   If it is different: Nothing after three minutes: Fail.

Result: Pass / Fail / N/A · note:

## What no card can show

- The order of the requests of a sign-off, a sign-off with no line, an end of the process in the middle, the same account that comes back: `scripts/pins-pushfix/account-run.mjs` (105 checks over a stand-in SDK).
- A push with no readable sender: the same run and the C# harness.
- What the provider holds after Delete account: only its dashboard shows it.
