# Walk — fixb9 (two small faults of the chat page)

The same cards are the page "Spixi walk — fixb9" (https://claude.ai/artifact/KhjbdM59yvTN9ybCRaLJvi; one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). The page is made from this file.

The branch is **`work/fixb9`**, made on `work/artbatch3`. It changes two things of the chat page: (1) a person who is in your contacts gets no button **Send contact request** when you click the round picture beside a photo in a group; (2) the message you read stays in its place when older messages load. No C#, no bridge change, no switch, no new text.

Your test accounts and their data stay (L149): **never** Delete account on a test account, never `adb uninstall`, never `pm clear`; on the A52s every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The walk sends two photos in your own test group and no IXI, and it makes no contact. **Do not click Send contact request** if you see it: mark the card Fail.

★ Windows = Visual Studio and **Ctrl+F5**, never `dotnet build`. After a close, **wait 5 seconds** before the next start. The label texts are the English ones.

Do each numbered step and compare it with the line "You should see". Then mark the card. At the end press **Copy results** and paste them in the main chat. Windows first, then Android. The two iPhone cards wait for the Apple sitting.

## Set-up

### S-BUILD — The branch work/fixb9, wipe, build for Windows  (`set-up` · switch: none)

Your PC clone is on `work/artbatch3` or on `work/artbatch4`. The steps work from both. The phone gets its build in A-BUILD.

1. Close Visual Studio and Spixi. Run this line (no changed file may show; else save it first).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: **##** and the branch **work/artbatch3** or **work/artbatch4**, with no changed file listed.
2. Run this line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git switch work/fixb9; git pull --ff-only
   ```
   You should see: **Switched to branch 'work/fixb9'** (or a new branch that tracks origin/work/fixb9) and no error.
3. Run this line. It checks that artbatch3 is inside, that you have the pushed branch, and that the fix is in the built page.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git merge-base --is-ancestor 8e15505a7e967a5211c105a84f3a7af2c5507fe1 HEAD; $b = $LASTEXITCODE; "base=" + ($b -eq 0) + " same=" + ((git rev-parse HEAD) -eq (git rev-parse origin/work/fixb9)) + " fix=" + [bool](Select-String -Path "Spixi\Resources\Raw\html\chat.html" -SimpleMatch "groupRoster.get(rec.senderAddress) || {}).relation" -Quiet)
   ```
   You should see: **base=True same=True fix=True**.
4. Run this line (Visual Studio and Spixi are closed). It wipes the two build folders. It also deletes `ixian.cfg` in the build folder; without it Spixi opens your normal data folder.
   ```
   $r = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { "NOT wiped" } else { "wiped" }
   ```
   You should see: **wiped**. NOT wiped: close every Spixi and Visual Studio window and run it again.
5. Open SPIXI.sln, the **Debug** configuration, the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your Windows test account.

Result: Pass / Fail / N/A · note:

## Windows

### W-MEMBER — A contact in a group: no button on a photo row  (`fixb9` · switch: none)

You need a private group (not a blind one) that holds your Windows account and your phone account. The two accounts are contacts of each other.

1. On the phone open that group and send one photo. No such group: on Windows, New chat › Create group, pick your phone account, and accept it on the phone.
   You should see: The photo in the group on the phone.
2. On Windows press **Ctrl+F5** and open the group. The photo does not come after a minute: use an older photo or file of the phone account in this group. None is there: mark N/A and write it in the note.
   You should see: The photo of the phone account, with its round picture at the left.
3. Click the round picture beside the PHOTO. (A photo always has its own picture. You can also click the name above the photo.)
   You should see: The sheet of the person with the green mark **In your contacts** and the button **View profile**. There is NO button **Send contact request**, and no "Request sent".
4. Close the sheet. Click the round picture beside a TEXT message of the same person. (In a row of text messages from one person only the FIRST one has the picture.)
   You should see: The same sheet.

Result: Pass / Fail / N/A · note:

### W-OLDER — The message you read stays when older messages load  (`fixb9` · switch: none)

**Seed 05** is the test chat with 1000 text messages. No Seed 05 in your list: use your longest chat, with more than 150 messages.

1. Press **Ctrl+F5**. Open **Seed 05**. Scroll up with the mouse wheel, one notch at a time. Keep your eyes on ONE message in the middle.
   You should see: The message moves only when you turn the wheel. Near the top older messages load; a small turning ring can show at the top.
2. Stop the wheel at the moment when the ring shows or the scroll bar gets shorter.
   You should see: The message you look at stays. It does not jump up by about the height of one short message.
3. Go on up and do steps 1 and 2 two more times (three loads).
   You should see: The same, three times. No message is missing and none shows twice.
4. Scroll down to the newest message.
   You should see: You get to the end, and the list does not jump back up.

Result: Pass / Fail / N/A · note:

## Android (the A52s)

### A-BUILD — A52s: build and install  (`set-up` · switch: none)

The new build goes over the old one; your data stays. The phone is unlocked and on USB. Run `use-a52s.ps1` first, as always.

1. Close Visual Studio. Run this line. It wipes only the Android build folder and `obj`.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\fixb9-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**.
3. Run this line. It installs the new build over the old one.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: **Success**.
4. Open Spixi on the phone.
   You should see: Your chats are there.

Result: Pass / Fail / N/A · note:

### A-MEMBER — A52s: a contact in a group, no button on a photo row  (`fixb9` · switch: none)

1. On Windows open the group of W-MEMBER and send one photo.
   You should see: The photo in the group on Windows.
2. On the phone open the group. The photo does not come after a minute: use an older photo or file of the Windows account. None is there: mark N/A and write it in the note.
   You should see: The photo of the Windows account, with its round picture at the left.
3. Tap the round picture beside the PHOTO.
   You should see: The sheet of the person with the green mark **In your contacts** and the button **View profile**. There is NO button **Send contact request**, and no "Request sent".

Result: Pass / Fail / N/A · note:

### A-OLDER — A52s: the message you read stays when older messages load  (`fixb9` · switch: none)

1. Open **Seed 05** (or your longest chat). Pull down slowly with the finger, a little at a time. Keep your eyes on ONE message in the middle.
   You should see: The message moves only with your finger. Near the top older messages load; a small turning ring can show at the top.
2. Hold the finger still at the moment when the ring shows. Then go on. Do this for three loads.
   You should see: The message stays under your finger. It does not jump up. No message is missing and none shows twice.
3. Now fling to the top three times.
   You should see: The list runs on when older messages come. It does not jump.
4. Go down to the newest message.
   You should see: You get to the end, and the list does not jump back up.

Result: Pass / Fail / N/A · note:

## Later: the Apple sitting (not part of this walk)

### I-MEMBER — iPhone: a contact in a group, no button on a photo row  (`fixb9` · switch: none)

1. In the group of W-MEMBER, tap the round picture beside a photo of a person who is in your contacts.
   You should see: **In your contacts** and **View profile**. No button **Send contact request**.

Result: Pass / Fail / N/A · note:

### I-OLDER — iPhone: the message you read stays when older messages load  (`fixb9` · switch: none)

This card is the only proof on WebKit. Write the iOS version in the note.

1. Open a chat with more than 150 messages. Pull down slowly with the finger. Keep your eyes on ONE message in the middle, through three loads.
   You should see: The message stays under your finger when older messages load. It does not jump.
2. Fling to the top three times.
   You should see: Older messages come and the message you see at that moment does not jump. If the fling stops by itself when they come, write it in the note: that is an older point, not a Fail.

Result: Pass / Fail / N/A · note:
