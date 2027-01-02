# Walk — next1 (Spixi Next, the test app beside Spixi: Windows and Android)

★ **NOT YET: this walk comes with the last code.** The main chat says when it is its turn: after the walk of train 16, not in the middle of another walk. Spixi Next stands in `work/train16`; a later branch has it too, and then the main chat puts its name into step 1 of NX-WIN.

7 cards, about 45 minutes. Two of the builds run alone while you do a card. Each card is one sitting; you can stop after each.

- **Spixi Next** is the app with the ORANGE icon. Your Spixi, or the test build that you have, has the blue one. Every account that you make on these cards is a new throw-away account in Spixi Next.
- ★ **Never restore your own account or a test account into Spixi Next:** one account in two apps at one time loses messages.
- ★ **Delete account only in Spixi Next** (card NX-DEL). Never in your Spixi, never in Spixi Dev. Never `pm clear`. Never `adb uninstall` of another app than Spixi Next.
- **No card sends IXI.**
- Run `use-a52s.ps1` as always before the first `adb` line. Connect only one phone by USB.
- TalkBack and VoiceOver stay off: no card needs them.
- Spixi is set to **English** everywhere.

### NX-WIN — The branch, the Windows build, the first start  (about 8 minutes, 5 of them waiting)

You need: Windows. Your Windows Spixi can stay open.

1. **Windows:** Close Visual Studio. Get the branch `work/train16`.
   Run these lines.
   ```
   cd "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git switch work/train16; git pull --ff-only; git status --short --branch -- Spixi scripts
   ```
   You should see: The last line is `## work/train16...origin/work/train16`, and nothing under it.
   If it is different: Stop and tell the main chat.
2. **Windows:** Make the build.
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\spixi-next.ps1" -Step windows
   ```
   Hint: It takes some minutes and shows no text while it works.
   You should see: `RESULT=PASS Spixi-Next-` … `-Win.zip`. A NOTE about Ixian-Core can stand behind it: that is right on your PC.
   If it is different: Red text: stop. The main chat reads `spixi-next-windows.txt` and `spixi-next-windows-build.txt`.
3. **Windows:** Is your Windows Spixi open: leave it open. Is it closed: start it with the start line that you use now (`-Step start` of the newest walk script) and unlock it. Then run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\spixi-next.ps1" -Step windows-start
   ```
   You should see: `started Spixi-Next-` …, then a SECOND window with the welcome of a new user. Your Spixi is still open behind it, with your chats.
   If it is different: Your own chats in the new window, or only the old window comes to the front: STOP, close both, mark Fail, tell the main chat. A window of Windows about an unknown publisher: click **More info**, then **Run anyway**.

Result: Pass / Fail / N/A · note:

### NX-PC — Two apps at one time on Windows  (about 7 minutes)

You need: Windows, both windows open.

1. **Windows:** Look at the taskbar and at the top of both windows.
   You should see: Two icons, one blue and one orange. The title of the new window is **Spixi Next**, the one of the other is **Spixi**.
   If it is different: The same icon two times: Windows can show an old picture. Look at the title and write a note.
2. **Spixi Next:** Click **Create new account**. Name **Next PC**, a password that you write down. Click **Create my account**.
   You should see: An empty list of chats. No card says that there is an update.
3. **Spixi Next:** Go to **Account** › **About**.
   You should see: **Version Spixi-Next-0.9.22**.
4. **Windows:** In the other Spixi go to **Account** › **About**.
   You should see: **Version 0.9.22**, as before.
5. **Windows:** Open your folder **Documents** in the Explorer.
   You should see: Two folders, **Spixi** and **Spixi Next**.
6. **Windows:** In your Spixi go to **Account** › **My address** and copy the address. **Spixi Next:** **Account** › **Contacts** › **Add contact**, paste it, **Send request**. Accept it in your Spixi. Send one message in each direction.
   You should see: Both messages arrive, each in the other window.
7. **Windows:** Close both windows. Wait 5 seconds. Start your Spixi with the same start line as in NX-WIN 3, then Spixi Next with the line of NX-WIN 3.
   You should see: Each app opens with its own account. Neither asks for a new account.

Result: Pass / Fail / N/A · note:

### NX-DEL — Delete account in Spixi Next leaves your Spixi as it was  (about 4 minutes)

You need: Windows, both windows open. ★ Only in the window with the title **Spixi Next**.

1. **Spixi Next:** ★ Look at the name in **Account**: it must be **Next PC**. Click **Delete data…** › **Delete account**, and confirm.
   You should see: The welcome of a new user, in this window only.
   If it is different: Another name than Next PC: STOP, do not delete.
2. **Windows:** Look at your Spixi: open two chats and the wallet.
   You should see: All as before: the chats, the balance, your name.
3. **Windows:** Close your Spixi, wait 5 seconds and start it again.
   You should see: It opens as it always does, with your account: no welcome of a new user, and no page that asks for the password of the wallet when it did not ask before.
   If it is different: STOP, mark Fail, start neither app again, tell the main chat.

Result: Pass / Fail / N/A · note:

### NX-KEY — The key and the Android build  (about 8 minutes, 6 of them waiting)

★ **First the word of the main chat: which of the ways of signing is chosen.** You make the key yourself. Nobody else gets it or its password: not Claude, not a chat, not a file in the project folder.
You need: Windows, the A52s.

1. **Windows:** Make the key file, only if you have none for Spixi Next.
   Choose a folder that is there, outside the project folder. Run this line. It asks first for the full path and name of the new file, without quotes. Then it asks for a password two times, then for a name: you can press Enter for each question, and type **yes** at the last one.
   ```
   $key = Read-Host "Full path of the new key file"; & (Get-ChildItem "$env:ProgramFiles\Android\openjdk" -Recurse -Filter keytool.exe | Select-Object -Last 1).FullName -genkeypair -storetype PKCS12 -keystore $key -alias spixi-next -keyalg RSA -keysize 4096 -validity 10000
   ```
   You should see: No red text. The file is in the folder that you chose. Tell its place to nobody.
   Then: Keep a copy of the file and the password in a safe place that is not this PC. Without them nobody can make an update.
2. **Windows:** Tell the script where the key is. It asks for the same path once more.
   Run this line.
   ```
   $key = Read-Host "Full path of the key file"; Set-Content -Encoding UTF8 "$env:USERPROFILE\spixi-next-signing.txt" @("keystore=$key", "alias=spixi-next")
   ```
3. **Windows:** Make the build. It asks for the password of the key; you see nothing while you type.
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\spixi-next.ps1" -Step android
   ```
   You should see: `RESULT=PASS Spixi-Next-` … `.apk`, and the same NOTE as on Windows.
   If it is different: `NO KEY` or `the key did not open`: do what the text says. Other red text: stop, the main chat reads `spixi-next-android.txt`.
4. **Windows:** Connect the A52s.
   Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\spixi-next.ps1" -Step android-install
   ```
   You should see: `installed Spixi-Next-` … `.apk`.

Result: Pass / Fail / N/A · note:

### NX-A52S — The second app on the phone, and a push with the app closed  (about 8 minutes)

You need: the A52s, Windows with your Spixi.

1. **A52s:** Look at the list of all apps.
   You should see: An orange icon with the name **Spixi Next**, beside the blue one.
2. **A52s:** Open Spixi Next. Allow the camera and the notifications. **Create new account**, name **Next Phone**, a password that you write down.
   You should see: An empty list of chats. No question for a rating, no update card.
3. **A52s:** **Account** › **About**.
   You should see: **Version Spixi-Next-0.9.22**.
   Then: Tap **Rate Spixi**. The Play Store opens and says that the app was not found: that is right, it is not there yet. Go back.
4. **Windows:** In your Spixi: **Account** › **My address**. **A52s:** Spixi Next › **Account** › **Contacts** › **Add contact** › **Scan QR code**, scan the code, **Send request**. **Windows:** Accept it.
   You should see: The chat is there on both.
5. **A52s:** Swipe Spixi Next away from the list of open apps. Wait one minute. **Windows:** Send **push 1** to **Next Phone**.
   You should see: One notification within one minute, with the name **Spixi Next** in its head. None of Spixi Dev.
   If it is different: None after three minutes: mark Fail and write the time. That can be a list of app names at the push provider (the status doc).
6. **A52s:** Tap the notification.
   You should see: Spixi Next opens this chat.

Result: Pass / Fail / N/A · note:

### NX-USE — A photo, a voice message, a call, a mini app, the payment page  (about 8 minutes)

★ **Nothing is paid.** You need: the A52s with Spixi Next, Windows with your Spixi, the chat of NX-A52S.

1. **A52s:** In the chat tap the plus button, take a photo from the gallery and send it. **Windows:** Send a photo back.
   You should see: Both photos on both sides.
2. **A52s:** Hold the microphone, speak some seconds, let go. **Windows:** Play it.
   You should see: The voice message plays with sound.
3. **A52s:** Call Windows from the chat. Accept, speak on both sides for half a minute, end the call.
   You should see: Sound in both directions.
4. **Windows:** In the chat click the plus sign › **App invite** and choose a mini app. **A52s:** Tap the card of the app, install it, open it and use it for a moment.
   You should see: The app opens and answers to taps.
   If it is different: Windows has no mini app: write N/A for this step.
5. **A52s:** **Wallet** › **Send**, choose the contact, type 0.05.
   You should see: A red line **More than your** … **IXI**, and **Review** is grey: this account holds nothing.
   Then: Go back. The page after Review needs an account with IXI: it is not on this card.

Result: Pass / Fail / N/A · note:

### NX-END — The other app on the phone is as it was  (about 2 minutes)

1. **A52s:** Open Spixi Dev.
   You should see: Your test account with its chats, as before. **Account** › **About** says **Version 0.9.22**.
2. **A52s:** Hold the orange icon, tap **App info** of the phone.
   You should see: The name **Spixi Next**. Your Spixi Dev has an entry of its own in the list of apps.
   Then: Spixi Next can stay on the phone. To take it off, use the phone itself: hold the orange icon › **Uninstall**. ★ Look at the name first.

Result: Pass / Fail / N/A · note:

## Not on a card, and why
| What | Why |
|---|---|
| The page **Review payment** | a new account holds nothing, and no card sends IXI |
| Each refusal of the gate; Spixi without the property | run by MSBuild (`scripts/pins-next1/eval.mjs`) |
| The AAB for the Play Console | needs the Play entry; the step `android-aab` makes it |
| iPhone | `docs/walk-next2.md` |
| Mac | there is no Spixi Next for the Mac |
