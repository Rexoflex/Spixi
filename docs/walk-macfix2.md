# Walk — macfix2 (three Mac faults: the share, the password store, the scan)

The same cards are the page "Spixi walk — macfix2" (https://claude.ai/artifact/WQcw363CyZBKgqoQ7ZCiSV). This file and the page are made from ONE row list.

Batch `macfix2` (`work/macfix2` on the merge of pull request 47). Three Mac faults: (1) Spixi quits when a share completes, (2) the secure password store cannot write, (3) Scan QR has no camera. Mac only: Windows, Android and iPhone owe no card.

★ **L149 — your account and its data stay.** S-COPY comes first. **Never** Delete account. The walk sends no IXI and no message.

★ **The order matters.** PC-COMPILE, the captures on the OLD build, the profile, the new build, the cards. The wipe of M-BUILD removes the old build.

zsh in Terminal: paste one line at a time. If a paste shows `[200~`, run `printf '\e[?2004l'`. One card is open at a time. Do each numbered step, compare with the line under it, tap the number to tick it, then mark the card. At the end press **Copy results** and paste them in the main chat. About 2 hours 30 minutes, 39 cards.

## 0 · PC first

About 5 minutes on the Windows PC. A compile error here stops the walk: it needs a fix first.

### PC-BRANCH — Get the branch work/macfix2 on the PC  (`macfix2 set-up` · switch: none)

1. Run this line (no changed file may show; else save it first).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: **##** and the current branch, with no changed file listed.
2. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git switch work/macfix2; git pull --ff-only; git rev-parse HEAD origin/work/macfix2; "scanner=" + (Test-Path "Spixi\Platforms\MacCatalyst\SMacQrScanner.cs")
   ```
   You should see: Two equal hashes, then **scanner=True**.

Result: Pass / Fail / N/A · note:

### PC-COMPILE — The first compile of the new Mac code (compile only, about 1 minute)  (`macfix2 items 1 and 3` · switch: none)

The Mac code of this batch was never compiled. Your PC can compile it (no link, no signing, no start). Its Apple pack is newer than the one on the Mac, so the Mac build stays the last word.

1. Close Visual Studio. Run this line. The build text goes into a file in the transfer folder; the line prints six values.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\macfix2-mac-compile.txt"; $d = "Spixi\obj\Debug\net10.0-maccatalyst\maccatalyst-arm64\Spixi.dll"; $t0 = Get-Date; (Get-Item Spixi\Platforms\MacCatalyst\SMacQrScanner.cs).LastWriteTime = $t0; dotnet build Spixi\Spixi.csproj -f net10.0-maccatalyst -c Debug -t:Compile -p:RuntimeIdentifier=maccatalyst-arm64 -p:EnableCodeSigning=false 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "succeeded=" + (Select-String -Path $f -SimpleMatch "Build succeeded").Count; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count; "otherErrors=" + (Select-String -Path $f -Pattern ": error (?!CS)").Count; "macWarnings=" + (Select-String -Path $f -Pattern "Platforms\\MacCatalyst.*warning").Count; "dll=" + ((Test-Path $d) -and ((Get-Item $d).LastWriteTime -ge $t0))
   ```
   You should see: **exit=0**, **succeeded=1**, **csErrors=0**, **otherErrors=0**, **macWarnings=** more than 0 (the proof that the Mac files were compiled) and **dll=True**. If not: STOP, do not go to the Mac; say in the main chat that `macfix2-mac-compile.txt` is there.

Result: Pass / Fail / N/A · note:

## 1 · Mac set-up

About 5 minutes. The data copy FIRST (L149), then the branch. Do NOT build.

### S-COPY — Copy the data folder FIRST (Spixi closed)  (`macfix2 set-up` · switch: none)

L149: your account and its data stay. The folder holds the wallet. The copy stays on this Mac.

1. Quit Spixi with **Cmd+Q**. Open Terminal. Run this line. It checks first and overwrites nothing.
   ```
   S=~/Documents/Spixi; T=~/Documents/Spixi-copy-macfix2-$(date +%Y%m%d-%H%M); if [ ! -f "$S/wallet.ixi" ]; then echo "STOP: no wallet.ixi in $S"; elif [ -e "$T" ]; then echo "STOP: $T exists already"; else cp -Rp "$S" "$T" && echo "COPIED" && ls -l "$T/wallet.ixi" && du -sh "$S" "$T"; fi
   ```
   You should see: **COPIED**, one line with wallet.ixi, and two sizes that are almost the same. **STOP**: paste the output in the main chat.

Result: Pass / Fail / N/A · note:

### S-BRANCH — Get the branch work/macfix2 on the Mac (do NOT build yet)  (`macfix2 set-up` · switch: none)

The captures need the OLD build that is on the Mac now: no build and no wipe before P-PROFILE is done.

1. Run this line.
   ```
   cd ~/Documents/GitHub/Spixi; git --no-optional-locks status --short && git fetch -q origin && git switch -q work/macfix2 && git pull -q --ff-only && git log -1 --oneline && ls ../Ixian-Core/IXICore.projitems && echo "core: $(git -C ../Ixian-Core log --oneline -1)" && dotnet --version
   ```
   You should see: No file name first (a file name = a local change: stop and ask in the main chat). Then one commit line, **../Ixian-Core/IXICore.projitems**, **core: 097341a** and the SDK version (10.0.302 on 2026-12-15; another one: write it in the note).
2. Run this line. It shows the old build.
   ```
   cd ~/Documents/GitHub/Spixi; find "$PWD/Spixi/bin/Debug/net10.0-maccatalyst" -maxdepth 2 -name Spixi.app
   ```
   You should see: One path that ends with **Spixi.app**. No line: there is no old build; mark K-10 and K-11 N/A.

Result: Pass / Fail / N/A · note:

## 2 · Captures (OLD build)

About 35 minutes, with the build that is on the Mac now. ONE second Terminal tab. K-10 to K-12 stop and start Spixi: take K-13 and K-14 before them if you like.

### K-1 — The path of the running app  (`capture · first` · switch: none)

All K cards use ONE second Terminal tab: the lines use `$APP` of this card.

1. Start the OLD build (this line). Unlock it if it asks.
   ```
   cd ~/Documents/GitHub/Spixi; open "$(find "$PWD/Spixi/bin/Debug/net10.0-maccatalyst" -maxdepth 2 -name Spixi.app | head -1)"
   ```
   You should see: Spixi opens with your account.
2. Press **Cmd+T** for a second Terminal tab. Run this line there.
   ```
   APP="$(ps -axo comm= | grep -m1 'Spixi.app/Contents/MacOS/Spixi$' | sed 's#/Contents/MacOS/Spixi$##')"; echo "$APP"
   ```
   You should see: The path of the running app. **An empty line**: Spixi does not run; do step 1 and this step again.

Result: Pass / Fail / N/A · note:

### K-2 — The versions  (`capture · any time` · switch: none)

1. Run this line. Copy the output into the note.
   ```
   sw_vers; xcodebuild -version; dotnet --version; dotnet workload list
   ```
   You should see: The versions of macOS, Xcode, .NET and the workloads.

Result: Pass / Fail / N/A · note:

### K-3 — The signature of the old build  (`capture · any time` · switch: none)

Item 2: why the password store cannot write.

1. Run this line.
   ```
   codesign -dvv --entitlements - "$APP" 2>&1
   ```
   You should see: **Signature=adhoc**, **TeamIdentifier=not set**, and no entitlement.

Result: Pass / Fail / N/A · note:

### K-4 — The signing identities  (`capture · before the signed build` · switch: none)

1. Run this line. Write the names of the kinds in the note (not the long numbers).
   ```
   security find-identity -v
   ```
   You should see: At least one line with **Apple Development**. We also look for "Apple Distribution" and "3rd Party Mac Developer Installer" (for the store build).

Result: Pass / Fail / N/A · note:

### K-5 — The Provisioning UDID and the profiles on this Mac  (`capture · before the signed build` · switch: none)

P-PROFILE needs the UDID. Do not paste the UDID in a public place.

1. Run this line.
   ```
   system_profiler SPHardwareDataType | grep 'Provisioning UDID'; find "$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles" "$HOME/Library/MobileDevice/Provisioning Profiles" -type f 2>/dev/null | while read -r f; do echo "== $f"; security cms -D -i "$f" 2>/dev/null | plutil -p - | grep -E '"(Name|ExpirationDate|Platform|application-identifier|com.apple.application-identifier|keychain-access-groups)"|"OSX"|"iOS"'; done
   ```
   You should see: One line with the **Provisioning UDID**, then a block for each profile. A Mac profile shows **OSX**, com.apple.application-identifier and keychain-access-groups. If one is there with the name **Spixi Mac Development**, P-PROFILE is done already.

Result: Pass / Fail / N/A · note:

### K-6 — What the Keychain says when the write is refused  (`capture · before the signed build` · switch: none)

Item 2. The switch must be OFF again at the end: with it ON this old build cannot make a backup (K-11).

1. In Spixi: Account › Developer › **Wallet password in secure storage** ON. Quit with Cmd+Q. Open Spixi again with this line. Sign in.
   ```
   open "$APP"
   ```
   You should see: Spixi asks for the password and opens.
2. Run this line in the next 10 minutes.
   ```
   /usr/bin/log show --last 10m --info --style compact --predicate 'process == "Spixi" OR process == "secd"' | grep -iE '34018|entitlement|SecItem' | tail -20
   ```
   You should see: Lines with **34018** or the word entitlement. No line proves nothing: write "no line".
3. Turn the switch **Wallet password in secure storage** OFF again. Quit with Cmd+Q, open Spixi with the line of step 1, sign in if it asks.
   You should see: The row shows off. Spixi may ask for the password one time.

Result: Pass / Fail / N/A · note:

### K-7 — The page has no camera interface  (`capture · before the scan cards` · switch: none)

Item 3: the proof of the mechanism.

1. Run this line. It puts a text on the clipboard and prints nothing.
   ```
   printf '%s' 'JSON.stringify({md: typeof navigator.mediaDevices, sec: isSecureContext, p: location.protocol})' | pbcopy
   ```
   You should see: Nothing prints.
2. In Spixi open **Scan QR**. In Safari: Develop › this Mac › the scan page › Console. Paste. Press Return. Copy the answer into the note.
   You should see: **"md":"undefined"**.

Result: Pass / Fail / N/A · note:

### K-8 — A picture of the scan page  (`capture · before the scan cards` · switch: none)

1. Run this line and go to Scan QR in Spixi in the 8 seconds.
   ```
   sleep 8; screencapture -x "$HOME/Desktop/spixi-scan.png"
   ```
   You should see: **spixi-scan.png** on the Desktop shows the page with its card. If Spixi is not in the picture: Cmd+Shift+4, Space, click the window.

Result: Pass / Fail / N/A · note:

### K-9 — Does the page get the Tab key?  (`capture · for a later batch; take it now` · switch: none)

1. Run this line. It prints a number and puts a text on the clipboard.
   ```
   defaults read -g AppleKeyboardUIMode; printf '%s' 'addEventListener("keydown", e => console.log("KEY", e.key, "alt=" + e.altKey, document.activeElement.tagName), true)' | pbcopy
   ```
   You should see: A number, or "does not exist" (= Keyboard navigation is off). Write it in the note.
2. Open a chat in Spixi. In Safari: Develop › this Mac › the chat page › Console. Paste, Return. Click the text field of the chat; press Tab, then Option+Tab. Look at the Console.
   You should see: Write which **KEY** lines came. No `KEY Tab alt=false` line = macOS takes plain Tab before the page.
3. Change System Settings › Keyboard › Keyboard navigation. Press Tab again. Set it back.
   You should see: Expected: no change. Write what you saw.

Result: Pass / Fail / N/A · note:

### K-10 — The crash text: Send log (OLD build)  (`capture · needs the OLD build` · switch: none)

It must show the crash and its exception text: the item is closed only with that text.

1. Quit Spixi with **Cmd+Q** (never with a kill command). Run this line.
   ```
   "$APP/Contents/MacOS/Spixi" > "$HOME/Desktop/spixi-share-1.txt" 2>&1 &
   ```
   You should see: Spixi starts. The Terminal tab stays free.
2. Account › Developer › **Send log** › choose **Notes** › finish the share.
   You should see: Spixi quits. Write down the target that you chose.
3. Run this line. Copy the output into the note.
   ```
   grep -n -iE -A8 'unhandled|InvalidCast|Unable to cast' "$HOME/Desktop/spixi-share-1.txt" | head -40
   ```
   You should see: The exception text. We expect **InvalidCastException: Unable to cast object of type …**. Another text: copy it all the same.

Result: Pass / Fail / N/A · note:

### K-11 — The crash text: backup (OLD build)  (`capture · needs the OLD build` · switch: none)

No quit here does not clear the path: the fault can hide.

1. Run this line.
   ```
   "$APP/Contents/MacOS/Spixi" > "$HOME/Desktop/spixi-share-2.txt" 2>&1 &
   ```
   You should see: Spixi starts.
2. Account › Backup › **Back up now** › Share File › **Notes** › finish the share.
   You should see: Spixi quits, or it stays open: write which.
3. Run this line. Copy the output into the note.
   ```
   grep -n -iE -A8 'unhandled|InvalidCast|Unable to cast' "$HOME/Desktop/spixi-share-2.txt" | head -40
   ```
   You should see: The exception text, or no line if Spixi stayed open.

Result: Pass / Fail / N/A · note:

### K-12 — Which app asks for the microphone  (`capture · last capture with a start` · switch: none)

It tells how the camera cards must start Spixi.

1. Quit Spixi with Cmd+Q. Run this line.
   ```
   tccutil reset Microphone com.ixilabs.spixi; open "$APP"
   ```
   You should see: One reset line, then Spixi starts.
2. Record a voice message in a chat. Do not send it.
   You should see: macOS asks for the microphone with the name **Spixi**. Another name: write it. Allow it; delete the recording.

Result: Pass / Fail / N/A · note:

### K-13 — Where the data is  (`capture · for a later batch; take it now` · switch: none)

1. Run this line.
   ```
   ls -ld "$HOME/Documents/Spixi" "$HOME/Library/Containers/com.ixilabs.spixi"; ls -d "$HOME/Library/Mobile Documents/com~apple~CloudDocs/Documents"
   ```
   You should see: The folder Documents/Spixi. "No such file" for the other two is normal. The last path exists only if Documents is in iCloud: write it.

Result: Pass / Fail / N/A · note:

### K-14 — The processors and the RocksDB signature  (`capture · for a later batch; take it now` · switch: none)

1. Run this line.
   ```
   file "$APP/Contents/MacOS/Spixi"; find "$APP" -name 'librocksdb*' -exec file {} \; -exec codesign -dv {} \;
   ```
   You should see: The kind of each file (arm64) and its signature.

Result: Pass / Fail / N/A · note:

## 3 · The profile

About 15 minutes in the Apple developer portal.

### P-PROFILE — Make the Mac development profile in the Apple developer portal  (`macfix2 item 2` · switch: none)

Ruling 2551 (1): you make it. From two pages, read on 2026-12-17: Apple "Create a development provisioning profile" (needed role: Account Holder or Admin) and Microsoft "Publish a Mac Catalyst app for ad-hoc distribution" / "… for Mac App Store distribution" (the names of the choices). Nobody of us saw the portal: if a word is different, take the nearest one and write it. ★ **If a step says that you do not have the right: stop this card and tell the main chat** (then question 3 goes to Ixi Labs). The M-SIGN cards are then N/A; all other cards go on.

1. In the browser: developer.apple.com/account › **Certificates, Identifiers & Profiles** › **Identifiers** › **com.ixilabs.spixi**. Scroll to the capability **Mac Catalyst**. Is it on?
   You should see: Off: turn it on, click **Configure**, choose **Use existing Mac App ID** and the same App ID com.ixilabs.spixi, Save, Confirm. On: change nothing. ★ The iPhone profiles of this App ID can show "Invalid" after a change here: then generate them again (note which).
2. **Devices**: is this Mac in the list (its Provisioning UDID is in K-5)?
   You should see: Yes: go on. No: **+** › Platform **macOS** › a name › paste the Provisioning UDID › Continue › Register.
3. **Profiles** › **+** › Development: **macOS App Development** (Apple's page says "Mac App Development") › Continue. If it asks for the type, choose **Mac Catalyst** (not Mac).
   You should see: The page asks for the App ID.
4. App ID **com.ixilabs.spixi** (not a wildcard) › Continue › your **Apple Development** certificate (the one of K-4) › Continue › this Mac › Continue.
   You should see: The page asks for the profile name.
5. Type this name (Copy button) › **Generate** › **Download**.
   ```
   Spixi Mac Development
   ```
   You should see: A file that ends with **.provisionprofile** is in Downloads.
6. Run this line. It shows the newest downloaded profile and copies it to the folder that Xcode 16 and later use. (Not checked by us: that the .NET SDK reads this folder for a Mac profile. The other way: Xcode › Settings › Accounts › **Download Manual Profiles**.)
   ```
   P="$(ls -t ~/Downloads/*.provisionprofile 2>/dev/null | head -1)"; D="$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles"; if [ -z "$P" ]; then echo "STOP: no .provisionprofile in Downloads"; else echo "$P"; security cms -D -i "$P" 2>/dev/null | plutil -p - | grep -E '"(Name|ExpirationDate|com.apple.application-identifier|keychain-access-groups)"|"OSX"'; mkdir -p "$D" && cp "$P" "$D/" && echo COPIED; fi
   ```
   You should see: Name **Spixi Mac Development**, **OSX**, an application-identifier that ends with com.ixilabs.spixi, keychain-access-groups, then **COPIED**. No keychain-access-groups: write it, and go on.

Result: Pass / Fail / N/A · note:

## 4 · Build and share

About 35 minutes, one build in it. Finish each share; only C4-5 cancels.

### M-BUILD — Wipe, build and start the new build (plain, not signed)  (`macfix2 items 1 to 3` · switch: both ON)

K-10 and K-11 must be done: the wipe removes the old build.

1. Quit Spixi with Cmd+Q. Run this line. It takes some minutes; the build text goes into a file on the Desktop.
   ```
   cd ~/Documents/GitHub/Spixi; rm -rf Spixi/obj Spixi/bin Spixi-PushService/obj Spixi-PushService/bin; dotnet build Spixi/Spixi.csproj -f net10.0-maccatalyst -c Debug > ~/Desktop/macfix2-build.txt 2>&1; echo "exit=$?"; echo "csErrors=$(grep -cE 'error CS[0-9]+' ~/Desktop/macfix2-build.txt)"; grep -E ': error ' ~/Desktop/macfix2-build.txt | head -3
   ```
   You should see: **exit=0** and **csErrors=0**. An error in `SMacQrScanner.cs`, `SFileOperations.cs`, `ScanPage.xaml.cs`, `WalletPassStore.cs` or `DevPage.xaml.cs` is a fault of this batch: stop and tell the main chat.
2. Run this line. It starts Spixi with `open`. ★ From here on never start Spixi by its path in Terminal: macOS would ask for the camera with the name Terminal.
   ```
   cd ~/Documents/GitHub/Spixi; NEW="$PWD/$(find Spixi/bin/Debug/net10.0-maccatalyst -maxdepth 2 -name Spixi.app | head -1)"; open "$NEW"
   ```
   You should see: Spixi opens with your account (it can ask for the password one time).
3. Run this line.
   ```
   cd ~/Documents/GitHub/Spixi; NEW="$PWD/$(find Spixi/bin/Debug/net10.0-maccatalyst -maxdepth 2 -name Spixi.app | head -1)"; codesign -dvv --entitlements - "$NEW" 2>&1 | grep -E "Signature|TeamIdentifier|keychain"
   ```
   You should see: **Signature=adhoc**, **TeamIdentifier=not set**: without the property the build is signed as before.

Result: Pass / Fail / N/A · note:

### C4-1 — Send log to Notes: Spixi stays open  (`macfix2 item 1` · switch: flagMacShareNoItems ON)

Each share must be COMPLETED, not cancelled. The switch lines come at the first use, so they are read here and in C2-1, not at the start.

1. Account › Developer › **Send log** › Share File › **Notes** › finish the share (Save).
   You should see: The small dialog **Choose Action** comes first (Save File, Share File, Cancel). The note is made and **Spixi stays open**.
2. Run this line.
   ```
   grep -E 'FLAGS. macshare|MACSAVE' ~/Documents/Spixi/ixian.log | tail -3
   ```
   You should see: **[FLAGS] macshare noitems=1** and **[MACSAVE] choice=share r=done**. (r=done also comes for a cancelled share: known.)

Result: Pass / Fail / N/A · note:

### C4-2 — Share address: there is no Share button on the Mac  (`macfix2 item 1` · switch: flagMacShareNoItems ON)

The two C# places are changed too, but the desktop pages show no Share button (as card M-7 of macfixa), so nothing can reach them today. This card only proves that.

1. Home › the wallet › **Receive** › **Show my address**.
   You should see: The address, the QR code and Copy. **No Share address button.** If there is one: click it, choose Notes, finish; the note holds your address and Spixi stays open. Write it.
2. Account › **My address**.
   You should see: The same: Copy, and no **Share address** button.

Result: Pass / Fail / N/A · note:

### C4-3 — Back up now › Share File, five times in a row  (`macfix2 item 1` · switch: flagMacShareNoItems ON)

The old fault could hide: one good share proves nothing. The switch **Wallet password in secure storage** must be OFF (K-6 step 3).

1. Account › Backup › **Back up now** › Share File › **Notes** › finish. Answer the question that follows. Do it **five times**.
   You should see: Spixi stays open five times. The question "Did you save the backup?" comes each time, never on top of the menu.
2. In Notes: delete EVERY note with a backup file (the five, and the one of K-11), and empty "Recently Deleted".
   You should see: No note holds a backup file.

Result: Pass / Fail / N/A · note:

### C4-4 — A photo  (`macfix2 item 1` · switch: flagMacShareNoItems ON)

1. Open a received photo in a chat › Save › Share File › **Notes** › finish.
   You should see: The note holds the photo. Spixi stays open.

Result: Pass / Fail / N/A · note:

### C4-5 — Cancel, and a click outside  (`macfix2 item 1` · switch: flagMacShareNoItems ON)

1. Account › Developer › Send log › **Cancel**.
   You should see: The dialog closes. Nothing else happens.
2. Send log › Share File › click outside the menu. Do it one more time.
   You should see: The menu closes. Spixi stays open and reacts to a click.

Result: Pass / Fail / N/A · note:

## 5 · Scan

About 20 minutes. Have a phone with a contact's QR code.

### C2-1 — The first Scan QR asks for the camera with the name Spixi  (`macfix2 item 3` · switch: flagMacNativeScan ON)

Spixi must be started with `open` (M-BUILD step 2). Behind the question the page can show its own card: normal.

1. On Home open **Scan QR**. Answer **Allow** (macOS can call it OK).
   You should see: macOS asks "**Spixi** would like to access the camera". Then the view is black with the camera picture and a round **close button** at the top left. The camera light is on.
2. Run this line.
   ```
   grep -E 'FLAGS. macscan|MACSCAN' ~/Documents/Spixi/ixian.log | tail -3
   ```
   You should see: **[FLAGS] macscan native=1**, and no **[MACSCAN]** line.

Result: Pass / Fail / N/A · note:

### C2-2 — A contact's code opens the add-contact page  (`macfix2 item 3` · switch: flagMacNativeScan ON)

1. Scan QR. Hold the code of a contact (on a phone) in front of the camera.
   You should see: The code is read in about 2 seconds. The light goes off. The page to add that contact opens with the address. Go back: add nothing.

Result: Pass / Fail / N/A · note:

### C2-3 — Close  (`macfix2 item 3` · switch: flagMacNativeScan ON)

1. Scan QR. Click the close button.
   You should see: The camera light goes off in about 1 second. Home is back and reacts to a click.
2. Scan QR again, close it again. Do it three times, quickly.
   You should see: Each time the picture comes and goes. No black window stays.

Result: Pass / Fail / N/A · note:

### C2-4 — Access refused: the card, no crash  (`macfix2 item 3` · switch: flagMacNativeScan ON)

1. System Settings › Privacy & Security › Camera › Spixi **off**. Let macOS quit Spixi if it asks; start it with the line of M-BUILD step 2. Open Scan QR.
   You should see: No camera view. The scan page shows its own card (it asks for the camera; after a click on its button: **Camera access is off**). Spixi does not quit.
2. Run this line.
   ```
   grep MACSCAN ~/Documents/Spixi/ixian.log | tail -2
   ```
   You should see: **[MACSCAN] denied**.
3. Turn Spixi **on** again in System Settings. Start Spixi again. Scan QR.
   You should see: The camera picture is there.

Result: Pass / Fail / N/A · note:

### C2-5 — The three other entries  (`macfix2 item 3` · switch: flagMacNativeScan ON)

1. Contacts › Add contact › the scan button. Read a contact's code.
   You should see: The address stands in the field of Add contact.
2. Apps › Add app › the scan button. Show the same code (it is not an app).
   You should see: The camera view opens, the code is read and the view closes. The text stands in the field or the page says that it is not an app. Go back.
3. Home › Send › the scan button. Read a contact's code.
   You should see: The address stands in the send form. Send nothing: go back.

Result: Pass / Fail / N/A · note:

### C2-6 — The app lock and a call come over the camera  (`macfix2 item 3` · switch: flagMacNativeScan ON)

Not in the plan: the review of the design found it. The camera view lies inside the scan page, so that the lock covers it.

1. Account › Security & privacy › **App lock** on. Open Scan QR. Press **Cmd+H** (hide Spixi). While it is hidden, hold a contact's code in front of the camera for 5 seconds. Wait 70 seconds in all. Open Spixi again.
   You should see: The lock page covers the whole window. No camera picture on top of it. Write if the camera light was on while Spixi was hidden, and if it is on under the lock. **No lock page comes**: do the same from Home, without the scan. No lock there either: the lock is not a fault of this batch; mark the card N/A, and write if the add-contact page was open (= the code was taken while Spixi was hidden).
2. Unlock. Then hold the code in front of the camera.
   You should see: The scan page is still open (the code was not taken while Spixi was hidden) and the camera picture runs. Now the code is read: the add-contact page opens. Go back.
3. If the TEST contact is online: open Scan QR and let it call you.
   You should see: The ring covers the camera view. Decline: the camera view is there again. No contact: write N/A for this step.
4. Set App lock back as it was.
   You should see: As before.

Result: Pass / Fail / N/A · note:

## 6 · Signed build

About 25 minutes, one build in it.

### M-SIGN — The signed build  (`macfix2 item 2` · switch: build property SpixiMacSign=dev)

Only after P-PROFILE. No profile: mark the seven cards of this part N/A.

1. Quit Spixi with Cmd+Q. Run this line. macOS can ask to use your key: type the Mac password, **Always Allow**.
   ```
   cd ~/Documents/GitHub/Spixi; rm -rf Spixi/obj Spixi/bin Spixi-PushService/obj Spixi-PushService/bin; dotnet build Spixi/Spixi.csproj -f net10.0-maccatalyst -c Debug -p:SpixiMacSign=dev > ~/Desktop/macfix2-sign.txt 2>&1; echo "exit=$?"; echo "noEntitlementInProfile=$(grep -cE 'M[A-Z]71(39|40)' ~/Desktop/macfix2-sign.txt)"; echo "noProfile=$(grep -c "provisioning profile 'Spixi Mac Development' could not be found" ~/Desktop/macfix2-sign.txt)"; grep -E ': error |error :' ~/Desktop/macfix2-sign.txt | head -3
   ```
   You should see: **exit=0**, **noEntitlementInProfile=0**, **noProfile=0**. noProfile above 0: the profile is not where the SDK looks (P-PROFILE step 6, the Xcode way). noEntitlementInProfile above 0: do NOT start the build; macOS would refuse it. Tell the main chat.
2. Run this line.
   ```
   cd ~/Documents/GitHub/Spixi; NEW="$PWD/$(find Spixi/bin/Debug/net10.0-maccatalyst -maxdepth 2 -name Spixi.app | head -1)"; open "$NEW"
   ```
   You should see: Spixi opens with your account. It does not open, or macOS says it is damaged: write the words.

Result: Pass / Fail / N/A · note:

### C1-1 — The signature has the group and a team  (`macfix2 item 2` · switch: none)

1. Run this line.
   ```
   cd ~/Documents/GitHub/Spixi; NEW="$PWD/$(find Spixi/bin/Debug/net10.0-maccatalyst -maxdepth 2 -name Spixi.app | head -1)"; codesign -dvv --entitlements - "$NEW" 2>&1 | grep -E -A3 "Authority|TeamIdentifier|keychain-access-groups"
   ```
   You should see: **TeamIdentifier=3D663HCNTU** and **keychain-access-groups** with a value that ends with com.ixilabs.spixi.

Result: Pass / Fail / N/A · note:

### C1-2 — The password is stored  (`macfix2 item 2` · switch: Wallet password in secure storage ON)

1. Account › Developer › **Wallet password in secure storage** ON. Quit with Cmd+Q. Start with the line of M-SIGN step 2. Sign in if it asks.
   You should see: One password question at most.
2. Quit with Cmd+Q. Start it again (the second cold start).
   You should see: **No password question** (App lock off).

Result: Pass / Fail / N/A · note:

### C1-3 — The log has no "write failed"  (`macfix2 item 2` · switch: Wallet password in secure storage ON)

1. Run this line.
   ```
   grep -E '.L8.' ~/Documents/Spixi/ixian.log | tail -8
   ```
   You should see: The last lines say **store=secure read=hit**, with no **write failed** after the start of this build. If there is one: the word in brackets is the finding (for example **MissingEntitlement**). An old line of the old build says (Exception): normal.

Result: Pass / Fail / N/A · note:

### C1-4 — Back up now makes the file  (`macfix2 item 2` · switch: Wallet password in secure storage ON)

1. Account › Backup › **Back up now** › Save File › the Desktop › Save.
   You should see: The file is on the Desktop; the question comes; no error dialog.
2. Put the backup file in a safe place or delete it. If C1-2 to C1-4 are Pass, leave the switch ON. If not, turn it OFF.
   You should see: Your choice is in the note.

Result: Pass / Fail / N/A · note:

### C4-1S — Send log to Notes, on the signed build  (`macfix2 items 1 and 2` · switch: flagMacShareNoItems ON)

1. Account › Developer › **Send log** › Share File › **Notes** › finish the share (Save).
   You should see: The small dialog **Choose Action** comes first (Save File, Share File, Cancel). The note is made and **Spixi stays open**.

Result: Pass / Fail / N/A · note:

### C2-1S — Scan QR on the signed build  (`macfix2 items 2 and 3` · switch: flagMacNativeScan ON)

The signature changed, so macOS can ask for the camera again: allow it.

1. Scan QR. Read a contact's code.
   You should see: The camera picture shows, the code is read, the add-contact page opens. Go back.

Result: Pass / Fail / N/A · note:

## 7 · I-DEV

About 5 minutes, on the build that runs.

### I-DEV — The Mac half: the Developer screen is as before in a developer build  (`s1devscreen item 1` · switch: New-word tips off, then on again)

From `docs/walk-s1devscreen.md`; the iPhone half stays owed. Step 5 is changed: on the Mac Send log now opens Choose Action first.

1. Account › Developer.
   You should see: The card **Chat open on Android (flash probe)**, the card **Release flags (a change acts after a restart)** with its switches and **Reset moment sheets**, the line "The Spixi log on this device. Read-only.", the log, **Copy log** and **Send log**. No overlay container card.
2. In the card **Release flags (a change acts after a restart)**: turn the row **New-word tips (V1A)** off. Do not close Spixi.
   You should see: The row shows off.
3. Go back to Account (the back arrow). Open Developer again.
   You should see: The row **New-word tips (V1A)** is still off; every other row is as before.
4. Turn the row on again. Go back, and open Developer once more.
   You should see: The row is on.
5. Click **Send log**.
   You should see: The dialog **Choose Action** opens. Click **Cancel**: send nothing.

Result: Pass / Fail / N/A · note:
