# Walk — winsetup (one file that installs Spixi Next on Windows)

★ **NOT YET: this walk comes with the last code.** The main chat says when it is its turn, and which branch stands in step 2 of WS-MAKE.

4 cards, about 20 minutes. You can stop after each card.

- You need your PC and a virtual machine with Windows that **never had Spixi**. Has yours had one: go back to a clean snapshot, or take a new machine.
- **Spixi Next** has the ORANGE icon. Each account on these cards is a new throw-away account in Spixi Next. ★ Never restore your own account or a test account into it.
- ★ Never uninstall and never delete your normal Spixi. **No card sends IXI.**
- The installer is not signed. Windows can show a blue window about an unknown publisher: click **More info**, then **Run anyway**.
- Your Spixi on the PC is set to **English**.

### WS-MAKE — The tool, and the installer  (about 7 minutes, 5 of them waiting)

You need: your PC. Your Spixi can stay open.

1. **Windows:** Open https://jrsoftware.org/isdl.php and download **Inno Setup 7** (7.1.1 or a newer 7). Install it with the choices that it shows.
   You should see: **Inno Setup 7** in the start menu.
2. **Windows:** Close Visual Studio. Get the branch. Run this line.
   ```
   cd "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git switch work/winsetup; git pull --ff-only; git status --short --branch -- Spixi scripts installer
   ```
   You should see: The last line is `## work/winsetup...origin/work/winsetup`, and nothing under it.
   If it is different: Stop and tell the main chat.
3. **Windows:** Make the installer. Run this line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\spixi-next.ps1" -Step windows-setup
   ```
   Hint: It takes some minutes and shows no text while it works. The first time it also gets the .NET runtime.
   You should see: `RESULT=PASS Spixi-Next-` … `-Setup.exe - not signed`. A NOTE about Ixian-Core can stand behind it: that is right on your PC.
   If it is different: Text about Inno Setup: do step 1 again. Other red text: stop. The main chat reads `spixi-next-windows-setup.txt` and `spixi-next-windows-setup-build.txt`.

Result: Pass / Fail / N/A · note:

### WS-NEW — The first start on a PC that never had Spixi  (about 5 minutes)

You need: the virtual machine, and the file `Spixi-Next-` … `-Setup.exe` from `Claude outputs\_transfer`. Copy it to the desktop of the virtual machine.

1. **Virtual machine:** Double-click the file. Click **Next**, then **Install**.
   You should see: No question for an administrator. A last page with **Start Spixi Next**.
   If it is different: The last page says that the PC has no Microsoft Edge WebView2: do what it says, start Spixi Next from the start menu, and write a note.
2. **Virtual machine:** Leave **Start Spixi Next** picked and click **Finish**.
   You should see: The welcome of a new user, in a window with the title **Spixi Next**. Nothing asks for .NET. Is it not in English: choose English with the button for the language first.
   If it is different: No window, or it closes again: mark Fail, write down the text of each message, tell the main chat.
3. **Spixi Next:** Click **Create new account**. Nickname **Setup test**, then **Continue**. A password that you write down, two times, then **Create my account**.
   You should see: An empty list of chats.
4. **Virtual machine:** Look at the start menu, at the desktop, and at **Settings** › **Apps** › **Installed apps** (Windows 10: **Apps & features**).
   You should see: **Spixi Next** with the orange icon in the start menu and in the list of apps. No icon on the desktop.

Result: Pass / Fail / N/A · note:

### WS-AGAIN — The same file again over it, and then the uninstall  (about 5 minutes)

You need: the virtual machine, after WS-NEW. Spixi Next is still open.

1. **Virtual machine:** Double-click the installer again. Click **Next**, then **Install**.
   You should see: **Spixi Next is open. Close its window, wait a moment, then try again.** The app is still open.
2. **Virtual machine:** Close the window of Spixi Next, wait 5 seconds and click **Retry** (the first button; Windows writes its name in the language of the PC). Then click **Finish**.
   You should see: The installer goes on. Spixi Next opens with the account **Setup test**, not with the welcome.
   If it is different: The welcome of a new user: STOP, mark Fail, tell the main chat.
3. **Virtual machine:** Leave Spixi Next open. In the list of installed apps uninstall **Spixi Next**. A question says that your account stays: click **Yes** (the first button). The uninstaller says that Spixi Next is open: close its window, wait 5 seconds and click **Retry** (the first button).
   You should see: The app was not closed for you. At the end: **Spixi Next was removed.**, and that the account is still in your Documents, in the folder "Spixi Next". Click **OK**.
4. **Virtual machine:** Look into **Documents**, and into the start menu.
   You should see: The folder **Spixi Next** is there, with files in it. Spixi Next is gone from the start menu.
5. **Virtual machine:** Double-click the installer once more, install, and let it start.
   You should see: The account **Setup test** again.

Result: Pass / Fail / N/A · note:

### WS-PC — Beside your own Spixi  (about 3 minutes)

You need: your PC. Your normal Spixi is open.

1. **Windows:** Double-click `Spixi-Next-` … `-Setup.exe` in `Claude outputs\_transfer`. Pick **Put an icon on the desktop**. Click **Next**, **Install**, **Finish**.
   You should see: Nothing asks you to close your Spixi. A second window opens with the title **Spixi Next**. An orange icon is on the desktop.
   If it is different: Your own chats in the new window: STOP, close both, mark Fail, tell the main chat. Did you make an account in Spixi Next on this PC before: that one opens, and that is right.
2. **Windows:** Close Spixi Next and uninstall **Spixi Next** in the list of installed apps. ★ Look at the name: not **Spixi**. Click **Yes**, and at the end **OK**.
   You should see: The orange icon is gone from the desktop. Your Spixi is still open, with your chats.
3. **Windows:** Close your Spixi, wait 5 seconds and start it as you always do.
   You should see: It opens with your account.

Result: Pass / Fail / N/A · note:
