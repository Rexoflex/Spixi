# Walk — next2 (Spixi Next on the iPhone, beside the old Spixi)

★ **NOT YET: this walk comes with the last code.** The main chat says when it is its turn and gives the branch for step 1 of NI-BUILD. Before it, the steps at Apple must be done one time: the ids, the group, the certificate, the two profiles, the app entry and the group of testers. The list is in the project: `next-apple-clicks.md`.

5 cards, about 30 minutes, at the Mac with the iPhone. Apple also works on the package for some time after step 4 of the first card: do something else until its mail comes. You can stop after each card.

- **Spixi Next** is the app with the ORANGE icon. Your old Spixi has the blue one. Every account that you make on these cards is a new throw-away account in Spixi Next.
- ★ **Never restore your own account or a test account into Spixi Next:** one account in two apps at one time loses messages.
- ★ **Delete account only in Spixi Next** (last steps of the last card), never in your old Spixi. Have the password of your old Spixi at hand.
- **No card sends IXI.** VoiceOver stays off: no card needs it.
- Spixi is set to **English** everywhere.

### NI-BUILD — The package, and the app on the iPhone  (about 9 minutes, 5 of them waiting)

You need: the Mac, the iPhone with your old Spixi on it and the app **TestFlight**, on the Mac the app **Transporter** from the Mac App Store.

1. **Mac:** Open **Terminal**. Run this line. The main chat puts the name of the branch in.
   ```
   cd ~/Documents/GitHub/Spixi && git fetch origin && git switch work/next2 && git pull --ff-only && git status --short --branch
   ```
   You should see: One line that starts with `## work/next2...origin/work/next2`, and nothing under it.
   If it is different: Stop and tell the main chat.
2. **Mac:** Look if all is there. Run this line.
   ```
   zsh scripts/device/spixi-next-ios.zsh look
   ```
   You should see: `RESULT=PASS all is there`. A NOTE about Ixian-Core can stand behind it.
   If it is different: The line `RESULT=FAIL` names what is missing: do it as in the list of the Apple steps, then run the line again. Something else: stop, tell the main chat.
3. **Mac:** Make the package. Run this line. It shows no text while it works. macOS can ask if `codesign` may use your key: type the password of your Mac there and choose **Always Allow**.
   ```
   zsh scripts/device/spixi-next-ios.zsh build
   ```
   You should see: `RESULT=PASS Spixi-Next-` … `.ipa`, and the folder where it lies. A NOTE can stand behind it: copy it for the main chat.
   If it is different: `RESULT=FAIL`: stop. The main chat reads `spixi-next-ios-build.txt` and `spixi-next-ios-build-log.txt` in that folder.
4. **Mac:** Open **Transporter** and sign in. Drag the `.ipa` file into the window and click **Deliver**.
   You should see: The package is delivered, with no error. Later a mail of Apple says that it is ready. Is there a mail about a problem (a word like `ITMS-90683`): copy it for the main chat.
   If it is different: Copy the text of the error for the main chat. Do not send the same file again.
5. **Mac:** In App Store Connect open the app, then **TestFlight**. Is there **Missing Compliance** at the build: answer as the main chat told you. Then open your group of testers › **Add Builds** › choose the build › **Next** › **Add**.
6. **iPhone:** Open the mail of TestFlight with the invitation, tap **View in TestFlight**, then **Accept** and **Install**. Only the first time; later **Install** or **Update** in the app TestFlight is enough.
   You should see: A second icon, orange, with the name **Spixi Next**. The blue one is still there.
   If it is different: No mail: look in App Store Connect if you are in the group and if the build is in it.

Result: Pass / Fail / N/A · note:

### NI-NEW — A new account  (about 3 minutes)

1. **iPhone:** Open Spixi Next. Allow the notifications when iOS asks.
   You should see: The welcome of a new user. None of your chats.
   If it is different: Your own chats, or a question for the password of your account: STOP, close the app, mark Fail, tell the main chat.
2. **Spixi Next:** Tap **Create new account**. Name **Next iPhone**, a password that you write down. Tap **Create my account**.
   You should see: An empty list of chats. No card about an update, no question for a rating.
3. **Spixi Next:** Go to **Account** › **About**.
   You should see: **Version Spixi-Next-0.9.22**.

Result: Pass / Fail / N/A · note:

### NI-CHAT — A message, a photo and a call  (about 7 minutes)

You need: a second device with a Spixi that has a test account (the PC or the A52s). It is called "the other one" here.

1. **The other one:** **Account** › **My address**. **Spixi Next:** **Account** › **Contacts** › **Add contact** › **Scan QR code**, scan the code, **Send request**. Accept it on the other one.
   You should see: The chat is there on both.
2. **Both:** Send one message in each direction.
   You should see: Both arrive.
3. **Spixi Next:** Tap the plus button and send a photo. **The other one:** Send a photo back.
   You should see: Both photos on both sides.
4. **Spixi Next:** Open the photo that came, tap **Share**, then **Save Image**. iOS can ask for the photos: allow it.
   You should see: The photo is in the app **Photos**.
5. **Spixi Next:** Call the other one from the chat. Accept, speak on both sides for half a minute, end the call.
   You should see: Sound in both directions.

Result: Pass / Fail / N/A · note:

### NI-PUSH — What a notification does  (about 5 minutes)

★ Spixi Next on the iPhone has **no push while it is closed**: that is known, and this card only shows that nothing else breaks.

1. **Spixi Next:** Stay in the list of chats. **The other one:** Send **one**.
   You should see: The message comes into the list within some seconds.
2. **iPhone:** Go to the Home Screen. **The other one:** Send **two** at once.
   You should see: Write down what you see: a notification, or none. Both are right: iOS stops the app after a short time.
3. **iPhone:** Swipe Spixi Next away. Wait one minute. **The other one:** Send **three**. Wait two minutes.
   You should see: No notification of Spixi Next. None of the old Spixi about this message either.
4. **iPhone:** Open Spixi Next.
   You should see: **two** and **three** are in the chat, each one time.
   If it is different: A message is missing after one minute: mark Fail and write its number.

Result: Pass / Fail / N/A · note:

### NI-BOTH — Two apps, nothing shared  (about 6 minutes)

1. **iPhone:** Open your old Spixi.
   You should see: Your account with your chats, as before. Nothing of **Next iPhone**.
2. **iPhone:** Change between the two apps some times.
   You should see: Each one keeps its own account and its own page.
3. **iPhone:** Close both apps: swipe them away. Open the old Spixi, then Spixi Next.
   You should see: Each opens with its own account, as it did before. Neither asks for a new account.
4. **iPhone:** **Settings** of the phone › **Apps**.
   You should see: **Spixi** and **Spixi Next**, each with permissions of its own.
5. **Spixi Next:** ★ This step ends the account: the other cards must be done. Look at the name in **Account**: it must be **Next iPhone**. Tap **Delete data…** › **Delete account**, and confirm.
   You should see: The welcome of a new user.
   If it is different: Another name than Next iPhone: STOP, do not delete.
6. **iPhone:** Open your old Spixi.
   You should see: All as before: the chats, the balance, your name. It does not ask for the password when it did not ask before.
   If it is different: STOP, mark Fail, tell the main chat.

Result: Pass / Fail / N/A · note:

## Not on a card, and why
| What | Why |
|---|---|
| A push while the app is closed | needs a second app at the push provider and the push server (P189 § 3) |
| The ids, the group, the signature, the number of the build | the script reads them in the package |
| Each refusal of the gate; Spixi without the property | run by MSBuild (`scripts/pins-next2/eval.mjs`, `scripts/pins-next1/eval.mjs`) |
| **Rate Spixi** in About | opens the page of the old Spixi in the App Store: the new app has no page there yet |
