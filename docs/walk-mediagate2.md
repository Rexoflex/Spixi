# Walk — mediagate2

The same cards are the page "Spixi walk — mediagate2" (one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

The batch `mediagate2` (`work/mediagate2` on `redesign/frontend`): the Settings page shows Spixi's own copy of "Load pictures and GIFs" (switch flagMediaSettingsWord), Spixi tells an open chat when that copy changes (switch flagMediaWordResend), and six Developer rows turn the media and memory switches OFF and ON (the switch door of the walks; Android refuses run-as on the Release walk build). Its Android part holds the OFF / ON memory tour pair of memlean and the avatar part of card A-PIC. Each card names its item and its switch. Time: set-up about 20 minutes, Windows about 60, the Android build about 20, the Android rows about 70 — about 3 hours (the Apple part is later). ★ L149 — your test account and its data stay. Copy the data folder first (S-COPY). **Never** Delete account on the test account, never `adb uninstall`, never `pm clear`, never `run-as`; every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. The walk sends no IXI. ★ Windows = Ctrl+F5 (#1844 (1)), never `dotnet build` for a run (#663); after a close, wait 5 seconds before the next start. `adb install` does not start the app: open Spixi on the phone by hand. An extract goes only to a file in `Claude outputs\_transfer\`; the card asks only for the count it prints. On the phone each count line runs at once after its steps (the log buffer holds about 4 minutes). A switch row acts at the NEXT start: every card restarts Spixi after a row changes. One card is open at a time. Do each numbered step, compare with the blue line under it, tap the number to tick it. Then mark the card: it opens the next one. At the end press **Copy results** and paste them in the main chat.

Made from ONE row list (this page and docs/walk-mediagate2.md). The Android tour cards are the cards A-TOUR-OFF, A-TOUR-ON and A-CMP of docs/walk-train4.md without their run-as lines (the Developer rows set the switches; the tour's own restart makes them act); the avatar card is the avatar part of card A-PIC. The empty page store on Windows is route (3) of card W-GATE of docs/walk-train4.md, made by a RENAME of the id file (nothing is deleted).

## 0 · Set-up (Windows)

About 20 minutes.

### S-COPY — Copy the data folder and the page stores FIRST (Spixi closed)  (`set-up` · switch: none)

L149: your test account and its data stay. The copies stay on this PC. Never Delete account on the test account; the walk sends no IXI. No card of this walk deletes a page store: W-EMPTY sets the store's id file ASIDE by a rename and W-BACK puts it back.

1. Close Spixi.
   You should see: Spixi is closed.
2. Run this line.
   ```
   Copy-Item -Recurse "$env:USERPROFILE\Documents\Spixi" ("$env:USERPROFILE\Documents\Spixi-copy-mediagate2-" + (Get-Date -Format yyyyMMdd-HHmm))
   ```
   You should see: A folder **Spixi-copy-mediagate2-…** is in Documents.
3. Run this line. It copies the page stores (the build of winstore keeps them under local app data).
   ```
   $s = "$env:LOCALAPPDATA\Spixi\WebView2"; if (Test-Path $s) { Copy-Item -Recurse $s ("$env:USERPROFILE\Documents\Spixi-webview2-copy-mediagate2-" + (Get-Date -Format yyyyMMdd-HHmm)); 'copied' } else { 'none' }
   ```
   You should see: It prints **copied**. No error.

Result: Pass / Fail / N/A · note:

### S-NOTE — Note four settings (the build you have now)  (`set-up` · switch: none)

W-END and A-END set them back to these values.

1. Start the Spixi you have now (**Ctrl+F5**, no wipe). Go to Account › Privacy. Write in the note: "Load pictures and GIFs" (On or Off), "Download photos automatically" (Off, Wi-Fi only or Always), App lock (On or Off). Look for Account › Developer: write whether Developer mode is ON.
   You should see: The four values are in the note.
2. If Account › Developer is not there, turn Developer mode on the way you always do (the 10 taps). A stored switch 0 acts only in Developer mode.
   You should see: Account › Developer is there.
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### S-0 — A chat with a GIF tile  (`set-up` · switch: none)

The rows need ONE chat between the phone and the Windows test account that holds a GIF as a picture TILE (a GIPHY link). The chat of the walks of mediagate and train 4 has one. The keyboard's GIF button sends a Tenor PAGE link (a blue link, never a tile): it does not count.

1. Look for that chat on Windows (start Spixi with **Ctrl+F5**, then close it again).
   You should see: A chat with a GIF tile. Write its contact name in the note.
2. There is none: on the phone, open giphy.com in the browser (not the GIPHY app). Open any GIF. Tap Share, then Copy link (it starts with `https://giphy.com/gifs/`). Open the chat with the Windows test account in Spixi on the phone. Paste the link as the WHOLE message. Send it.
   You should see: The message shows as a GIF tile on the phone. Within a minute it shows on Windows too.

Result: Pass / Fail / N/A · note:

### S-BRANCH — Get the branch work/mediagate2  (`set-up` · switch: none)

1. Run the first line (no changed file may show; else save it first).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: **##** and the current branch, with no changed file listed.
2. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
   ```
   You should see: It ends without an error.
3. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/mediagate2
   ```
   You should see: **Switched to branch 'work/mediagate2'** (or a new branch set up to track origin/work/mediagate2).
4. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/mediagate2
   ```
   You should see: The two hashes are **equal**.

Result: Pass / Fail / N/A · note:

### S-WIN — The Windows build (wipe, then Ctrl+F5)  (`set-up` · switch: none)

C# and the html changed: wipe, then Ctrl+F5. Never dotnet build for Windows (#663). The wipe line deletes long paths too (a plain Remove-Item can leave a folder whose path is longer than 260 characters). The page store is NOT in the build folder (winstore): the wipe does not touch it.

1. Close Visual Studio and Spixi. Run this line.
   ```
   $r = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Spixi"; foreach ($x in @("bin", "obj")) { if (Test-Path "$r\$x") { cmd /c rd /s /q ("\\?\" + "$r\$x") } }; if ((Test-Path "$r\bin") -or (Test-Path "$r\obj")) { 'NOT wiped' } else { 'wiped' }
   ```
   You should see: It prints **wiped**. **NOT wiped**: close every Spixi and Visual Studio window and run it again.
2. Open SPIXI.sln, select the **Debug** configuration and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your test account. A build error: paste it in the main chat (the first compile of this C#: SettingsPage.MediaWord.cs, SingleChatPage.MediaWord.cs, SwitchRowRules.cs, the MediaWordFlags block of SpixiFlags.cs, three changed lines of SettingsPage.xaml.cs, the reader of SAutoDownload.cs, DevPage.xaml.cs; redesign-ci compiles them first on the pull request).
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

## 1 · Windows

About 60 minutes. Do the cards in this order: W-EMPTY → W-PICK → W-SETOFF → W-AUTOOFF use the empty store, and W-BACK puts your store back.

### W-BUILD — Is this the new build?  (`item B + item A` · switch: MediaWordFlags (both), the six rows)

Only this build shows the six new rows and writes the [FLAGS] mediaword line. The line goes into a file; you give only the count.

1. Wait 5 seconds. Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: At the end of the card, six new rows, each ON: **Load pictures word to chats — flagMediaAutoWord** · **Settings row shows the Load pictures value of C# — flagMediaSettingsWord** · **Load pictures change re-sent to open chats — flagMediaWordResend** · **Android: collect memory when the app goes to the background — flagMemCollect** · **Shared items keep no preview copies; Android: trim caches in the background — flagCacheTrim** · **Keep announced blocks above the last accepted height and the network height out of the inventory — flagInvSkipBlock** (each label ends with "(next start)"). The older row "Voice and paste only in the open chat" (its verb name is mediagate) is a DIFFERENT switch: no card of this walk touches it.
2. Open Account › Privacy. Look at "Load pictures and GIFs". Close Spixi.
   You should see: It shows the value S-NOTE noted (this build shows Spixi's own copy). One exception is not a fail: if Spixi's copy and the page store disagreed before this build (an Off set under an old build), the row now shows Spixi's copy — write both values in the note.
3. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\mediagate2-win-build.txt"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[FLAGS] mediaword settings=1 resend=1").Count
   ```
   You should see: A number of **1 or more** (the line `[FLAGS] mediaword settings=1 resend=1`). 0 = the old build: do S-WIN again.

Result: Pass / Fail / N/A · note:

### W-OFF — Set "Load pictures and GIFs" Off  (`item A` · switch: SettingsWord)

Spixi's own copy must be Off for the next cards.

1. Wait 5 seconds. Press **Ctrl+F5**. Account › Privacy. Set "Load pictures and GIFs" **Off**. If it already shows Off, tap it twice (On, then Off).
   You should see: The switch shows Off.
2. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### W-EMPTY — An EMPTY page store shows Off (the empty-store route 3 of W-GATE)  (`item A` · switch: SettingsWord)

The route: card W-GATE of docs/walk-train4.md, route (3), "an id file that is lost — a NEW id and an empty folder". This card sets the id file ASIDE by a rename (nothing is deleted); W-BACK puts it back and your page store (pins, drafts) comes back with it. Before this batch an empty store showed "Load pictures and GIFs" On.

1. Spixi is closed. Run this line.
   ```
   $d = "$env:USERPROFILE\Documents\Spixi"; if (Test-Path "$d\webview-store.id.walk-aside") { throw 'a set-aside id is already there: run W-BACK first' }; Rename-Item "$d\webview-store.id" "webview-store.id.walk-aside"; Test-Path "$d\webview-store.id.walk-aside"
   ```
   You should see: **True**. An error "a set-aside id is already there": run W-BACK first, then this card again.
2. Wait 5 seconds. Press **Ctrl+F5**. Look at the chats list.
   You should see: No chat is pinned (an empty page store; your pins come back in W-BACK). If you had no pinned chat, this step proves nothing: W-SETOFF step 2 proves the empty store later.
3. Open Account › Privacy.
   You should see: "Load pictures and GIFs" shows **Off** (the store is empty: before this batch it showed On).

Result: Pass / Fail / N/A · note:

### W-PICK — A pick of "Download photos automatically" does not turn Spixi's copy On  (`item A` · switch: SettingsWord)

Same run as W-EMPTY (the empty store). Before this batch the pick sent the page's value On, and the chat word turned On.

1. Account › Privacy › "Download photos automatically": pick another value than S-NOTE noted (for example Wi-Fi only).
   You should see: The row shows the new value.
2. Go to Chats. Open the chat of S-0. Wait 10 seconds.
   You should see: The GIF is a tile with a play button. It does **not** load by itself.
3. Close Spixi. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Open Account › Privacy.
   You should see: "Load pictures and GIFs" still shows **Off**.
4. Set "Download photos automatically" back to the value S-NOTE noted.
   You should see: The row shows the noted value.

Result: Pass / Fail / N/A · note:

### W-SETOFF — The Settings switch OFF: the old path  (`item A` · switch: SettingsWord (this card turns it OFF and back ON))

Still the empty store of W-EMPTY. With flagMediaSettingsWord OFF the row reads the page store again, as before this batch. ★ Do NOT tap anything on Account › Privacy while this switch is OFF: a pick or a flip there would turn Spixi's copy On (the old fault).

1. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Settings row shows the Load pictures value of C# — flagMediaSettingsWord** **OFF**.
   You should see: The row shows OFF.
2. Close Spixi. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Open Account › Privacy. Look only.
   You should see: "Load pictures and GIFs" shows **On** (the old path: the empty store reads On).
3. Close Spixi. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\mediagate2-win-setoff.txt"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[FLAGS] mediaword settings=0 resend=1").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] mediaword settings=0 resend=1`).
4. Wait 5 seconds. Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Settings row shows the Load pictures value of C# — flagMediaSettingsWord** **ON**. Close Spixi. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Open Account › Privacy.
   You should see: "Load pictures and GIFs" shows **Off** again.

Result: Pass / Fail / N/A · note:

### W-AUTOOFF — The chat word switch OFF: the old path  (`item B (the card W-6 of mediagate)` · switch: AutoWord (this card turns it OFF and back ON))

Still the empty store of W-EMPTY. With flagMediaAutoWord OFF the chat reads only the page store, as before mediagate: the empty store reads On, so the GIF loads by itself (the old fault, here on purpose). This is the card W-6 of mediagate that was N/A.

1. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Load pictures word to chats — flagMediaAutoWord** **OFF**.
   You should see: The row shows OFF.
2. Close Spixi. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Open the chat of S-0. Wait 10 seconds.
   You should see: The GIF **loads and plays by itself** (the old path).
3. Close Spixi. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\mediagate2-win-autooff.txt"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[FLAGS] mediagate autoword=0").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] mediagate autoword=0`).
4. Wait 5 seconds. Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Load pictures word to chats — flagMediaAutoWord** **ON**. Close Spixi. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Open the chat of S-0. Wait 10 seconds.
   You should see: The GIF is a tile with a play button and does **not** load by itself.
5. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### W-BACK — Put the page store back (the id file)  (`item A` · switch: none)

Spixi is closed. The empty store folder that W-EMPTY made stays under %LOCALAPPDATA%\Spixi\WebView2 (it is not used again; nothing is deleted).

1. Run this line.
   ```
   $d = "$env:USERPROFILE\Documents\Spixi"; if (-not (Test-Path "$d\webview-store.id.walk-aside")) { throw 'no set-aside id: nothing to put back' }; Move-Item -Force "$d\webview-store.id.walk-aside" "$d\webview-store.id"; Get-Content "$d\webview-store.id"
   ```
   You should see: 32 letters and digits (your store's id, as before W-EMPTY). An error "no set-aside id": W-EMPTY did not run, or W-BACK already ran — nothing to do.
2. Wait 5 seconds. Press **Ctrl+F5**. Look at the chats list.
   You should see: Your pinned chats are pinned again (your page store is back).
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### W-OPEN — An open chat: On without a reopen; Off keeps new GIFs closed  (`item A` · switch: Resend, S20G (this card turns S20G OFF))

With the switch S20G ON (the default) opening Account CLOSES the open chat, so no chat is open when the setting changes. This card turns S20G OFF (the older path: the chat stays under Account) to test the re-send; W-S20G turns it back ON.

1. Wait 5 seconds. Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Restore keeps contacts, Account closes the chat (S20G)** **OFF**.
   You should see: The row shows OFF.
2. Close Spixi. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Open the chat of S-0 ("Load pictures and GIFs" is Off since W-OFF).
   You should see: The GIF is a tile with a play button and does not load.
3. Keep the chat open. Open Account (the rail) › Privacy. Set "Load pictures and GIFs" **On**. Close Account (back): the chat is under it.
   You should see: The chat is still open. The GIF **loads and plays by itself**, with no reopen (before this batch it waited until the chat was opened again).
4. Keep the chat open. Open Account › Privacy. Set "Load pictures and GIFs" **Off**. Close Account. On the phone, send a NEW GIPHY link in this chat (S-0 step 2).
   You should see: On Windows the NEW GIF arrives as a tile with a play button and does not load. (The GIF that already played may keep playing: a picture that loaded stays, as before.) The old path passes this step too (the flip writes the page key Off and the chat reads it); only step 3 proves the re-send on a device — the Off re-send is proven by pin a-chat c1.
5. Close Spixi. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\mediagate2-win-open.txt"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[FLAGS] mediaword settings=1 resend=1").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] mediaword settings=1 resend=1`).

Result: Pass / Fail / N/A · note:

### W-RESEND — The re-send switch OFF: the old path  (`item A` · switch: Resend (this card turns it OFF and back ON))

S20G is still OFF (W-OPEN).

1. Wait 5 seconds. Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Load pictures change re-sent to open chats — flagMediaWordResend** **OFF**.
   You should see: The row shows OFF.
2. Close Spixi. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Open the chat of S-0.
   You should see: The GIFs are tiles with a play button ("Load pictures and GIFs" is Off).
3. Keep the chat open. Account › Privacy: set "Load pictures and GIFs" **On**. Close Account.
   You should see: The GIFs still wait as tiles (the old path: the chat hears the change only when it is opened again).
4. Go back to Chats. Open the chat of S-0 again.
   You should see: The GIFs load by themselves now.
5. Account › Privacy: set "Load pictures and GIFs" **Off** again. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Load pictures change re-sent to open chats — flagMediaWordResend** **ON**. Close Spixi. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\mediagate2-win-resend.txt"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[FLAGS] mediaword settings=1 resend=0").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] mediaword settings=1 resend=0`: the run of this card).

Result: Pass / Fail / N/A · note:

### W-S20G — S20G back ON  (`item A` · switch: S20G (back ON))

1. Wait 5 seconds. Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Restore keeps contacts, Account closes the chat (S20G)** **ON**.
   You should see: The row shows ON.
2. Close Spixi. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Open any chat, then open Account.
   You should see: Account opens and the chat closes (as before the walk).
3. Close Spixi.
   You should see: Spixi is closed.

Result: Pass / Fail / N/A · note:

### W-MEM — The three memory rows OFF, then ON (the state line)  (`item B` · switch: MemCollect, CacheTrim, InvSkipBlock (this card turns them OFF and back ON))

The Windows build is a Debug build (a dev build): it writes the state line of the three switches to ixian.log once per start, at the first use of a switch.

1. Wait 5 seconds. Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Android: collect memory when the app goes to the background — flagMemCollect**, the row **Shared items keep no preview copies; Android: trim caches in the background — flagCacheTrim** and the row **Keep announced blocks above the last accepted height and the network height out of the inventory — flagInvSkipBlock** **OFF**.
   You should see: The three rows show OFF.
2. Close Spixi. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Open a chat with photos, then its chat info. Wait 1 minute. Close Spixi. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\mediagate2-win-mem-off.txt"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[P1] flags memlean memcollect=0 cachetrim=0 invskipblock=0").Count
   ```
   You should see: A number of **1 or more**.
3. Wait 5 seconds. Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the three rows **ON**. Close Spixi. Wait 5 seconds (a start right after a close can leave Spixi with no window). Press **Ctrl+F5**. Open a chat with photos, then its chat info. Wait 1 minute. Close Spixi. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\mediagate2-win-mem-on.txt"; Copy-Item "$env:USERPROFILE\Documents\Spixi\ixian.log" $f -Force; (Select-String -Path $f -SimpleMatch "[P1] flags memlean memcollect=1 cachetrim=1 invskipblock=1").Count
   ```
   You should see: A number of **1 or more**.

Result: Pass / Fail / N/A · note:

### W-END — As before  (`set-up` · switch: none)

1. Wait 5 seconds. Press **Ctrl+F5**. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The six new rows and the S20G row are ON.
2. Account › Privacy: set "Load pictures and GIFs" and "Download photos automatically" as S-NOTE noted (if "Load pictures and GIFs" already shows that value, tap it twice). Developer mode as S-NOTE noted. Close Spixi.
   You should see: The settings are as before the walk.

Result: Pass / Fail / N/A · note:

## 2 · Android: the build

About 20 minutes.

### T-A0 — Save the backup, App lock Off, Developer mode On  (`set-up` · switch: none)

L149: never Delete account, never adb uninstall, never pm clear.

1. On the phone: Account › Backup › save the backup file.
   You should see: The backup file is saved.
2. Account › Privacy: write in the note "Load pictures and GIFs", "Download photos automatically" and App lock. Set App lock Off.
   You should see: The three values are in the note; App lock is Off (the adb walk needs it).
3. Look for Account › Developer. If it is not there, turn Developer mode on the way you always do (the 10 taps). Write in the note whether it was on.
   You should see: Account › Developer is there.

Result: Pass / Fail / N/A · note:

### T-ABUILD — The dev Release build of work/mediagate2 on the phone  (`set-up` · switch: none)

The data stays (adb -d install -r). The first Android compile of this C#. Do not wipe Spixi\bin\x64 (the Windows build). S-BRANCH must be Pass. The Galaxy A52s keeps at most about 5 MB of log (about 4 minutes): each count line runs AT ONCE after its steps.

1. Close Visual Studio. Run this line (it wipes ONLY the Android build folder and `Spixi\obj`).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; foreach ($x in @("Spixi\bin\Release\net10.0-android", "Spixi\obj")) { if (Test-Path $x) { Remove-Item -Recurse -Force $x } }; "wiped"
   ```
   You should see: **wiped**, and no red text.
2. Run the build line. It takes several minutes. The build text goes into a file in the transfer folder.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\mediagate2-android-build.txt"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true 2>&1 | Out-File $f; "exit=" + $LASTEXITCODE; "csErrors=" + (Select-String -Path $f -Pattern "error CS[0-9]+").Count
   ```
   You should see: **exit=0** and **csErrors=0**. If not: the file mediagate2-android-build.txt holds the text; write in the note which file the `CS` error names.
3. Run this line. It empties the log buffer, then installs.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d logcat -G 16M; adb -d logcat -c; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.
4. Run this line.
   ```
   adb -d shell dumpsys package com.ixilabs.spixi.dev | findstr lastUpdateTime
   ```
   You should see: **lastUpdateTime=** with today's date and a time of the last minutes.
5. Open Spixi on the phone by hand (adb install does not start it). Unlock it if it asks.
   You should see: Spixi opens with your test account.

Result: Pass / Fail / N/A · note:

### A-BUILD — Is this the new build? (phone)  (`item B + item A` · switch: MediaWordFlags (both), the six rows)

1. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The six new rows of W-BUILD step 1, each ON.
2. Open Account › Privacy. Then run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\mediagate2-android-build-log.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[FLAGS] mediaword settings=1 resend=1").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] mediaword settings=1 resend=1`).

Result: Pass / Fail / N/A · note:

## 3 · Android rows

About 70 minutes (the two tours take about 17 minutes each; do them in one sitting).

### A-ROW — The Settings row shows Spixi's copy; a pick does not turn it On  (`item A` · switch: SettingsWord)

The phone has no walk route to an EMPTY page store (it would need pm clear, which the walk never uses): the empty store is proven on Windows (W-EMPTY, W-PICK) and by the pins. This card proves the same rules on the phone's own store.

1. Account › Privacy. Set "Load pictures and GIFs" **Off** (if it already shows Off, tap it twice).
   You should see: The switch shows Off.
2. "Download photos automatically": pick another value than T-A0 noted.
   You should see: The row shows the new value.
3. Open the chat of S-0. Wait 10 seconds.
   You should see: The GIF is a tile with a play button and does not load.
4. Run this line. It stops Spixi on the phone. Then open Spixi on the phone by hand. Open Account › Privacy.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev
   ```
   You should see: "Load pictures and GIFs" shows **Off**.
5. Set "Download photos automatically" back to the value T-A0 noted.
   You should see: The row shows the noted value.

Result: Pass / Fail / N/A · note:

### A-OPEN — An open chat: On without a reopen; Off keeps new GIFs closed (phone, landscape)  (`item A` · switch: Resend, S20G (this card turns S20G OFF and back ON))

With S20G ON (the default) opening Account closes the chat. The phone reaches Account while a chat stays open only in the wide layout (landscape, the rail at the side). If your phone shows no rail in landscape: mark N/A with that note (W-OPEN proves it on Windows).

1. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Restore keeps contacts, Account closes the chat (S20G)** **OFF**.
   You should see: The row shows OFF.
2. Run this line. It stops Spixi on the phone. Then open Spixi on the phone by hand.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev
   ```
   You should see: Spixi is open.
3. Turn auto-rotate on and turn the phone to landscape. Open the chat of S-0 ("Load pictures and GIFs" is Off since A-ROW).
   You should see: The chats list and the chat show side by side, with the rail. The GIF is a tile and does not load. No rail: mark N/A, then do step 6.
4. Keep the chat open. Tap Account on the rail › Privacy. Set "Load pictures and GIFs" **On**. Go back: the chat is under Account.
   You should see: The GIF **loads and plays by itself**, with no reopen.
5. Account › Privacy: set it **Off**. Go back to the chat. On Windows, send a NEW GIPHY link in this chat.
   You should see: On the phone the NEW GIF arrives as a tile and does not load. (The old path passes this step too; only step 4 proves the re-send on a device — the Off re-send is proven by pin a-chat c1.)
6. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Restore keeps contacts, Account closes the chat (S20G)** **ON**. Run the stop line; open Spixi by hand. Turn the phone back to portrait.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev
   ```
   You should see: Spixi is open; the row is ON.

Result: Pass / Fail / N/A · note:

### A-SW — The three media rows OFF, then ON (the state lines)  (`item B` · switch: AutoWord, SettingsWord, Resend (this card turns them OFF and back ON))

Each switch is read once per start: the state lines prove the stored state after the restart. Each count line runs AT ONCE after its steps (the small log buffer).

1. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Load pictures word to chats — flagMediaAutoWord**, the row **Settings row shows the Load pictures value of C# — flagMediaSettingsWord** and the row **Load pictures change re-sent to open chats — flagMediaWordResend** **OFF**.
   You should see: The three rows show OFF.
2. Run this line. It stops Spixi and empties the log.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d logcat -c
   ```
   You should see: It ends without an error.
3. Open Spixi by hand. Open the chat of S-0. Go back. Open Account › Privacy. Then run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\mediagate2-android-sw-off-a.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[FLAGS] mediagate autoword=0").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] mediagate autoword=0`).
4. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\mediagate2-android-sw-off-b.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[FLAGS] mediaword settings=0 resend=0").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] mediaword settings=0 resend=0`).
5. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the three rows **ON**. Run the stop line of step 2 again. Open Spixi by hand. Open the chat of S-0. Go back. Open Account › Privacy. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\mediagate2-android-sw-on-a.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[FLAGS] mediagate autoword=1").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] mediagate autoword=1`).
6. Run this line at once.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\mediagate2-android-sw-on-b.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[FLAGS] mediaword settings=1 resend=1").Count
   ```
   You should see: A number of **1 or more** (`[FLAGS] mediaword settings=1 resend=1`).

Result: Pass / Fail / N/A · note:

### A-TOUR-OFF — The memory tour with the three switches OFF  (`memlean pair` · switch: MemCollect, CacheTrim, InvSkipBlock = OFF)

About 17 minutes. The phone stays on USB with the screen on. Do not touch the phone while it runs. Do A-TOUR-ON right after this card, in the same sitting, on the same build. The tour restarts Spixi itself (its step s0), so the rows act in the tour.

1. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the row **Android: collect memory when the app goes to the background — flagMemCollect**, the row **Shared items keep no preview copies; Android: trim caches in the background — flagCacheTrim** and the row **Keep announced blocks above the last accepted height and the network height out of the inventory — flagInvSkipBlock** **OFF**. Go back to Chats.
   You should see: The three rows showed OFF.
2. Run the tour line. The console also goes into a file.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk.ps1" -Steps mem-tour 2>&1 | Tee-Object -FilePath "$T\mediagate2-tour-off-console.txt"
   ```
   You should see: Lines **[mem-tour s0] ok, 3 reads** … **[mem-tour s5] ok, 3 reads**, then **[mem-tour] ok**, and the parser's line that names summary.md. A stop line: write its first words in the note.
3. Run this line. It names the run folder, copies its summary as mediagate2-off-summary.md, and prints the verdict and the switch state that the run's own logs hold.
   ```
   $run = (Get-ChildItem "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\adbwalk" -Directory | Where-Object { $_.Name -match '^[0-9]{8}-[0-9]{4}' } | Sort-Object Name | Select-Object -Last 1).FullName; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; Copy-Item (Join-Path $run 'summary.md') (Join-Path $T 'mediagate2-off-summary.md'); Set-Content (Join-Path $T 'mediagate2-off-run.txt') $run; $run; Select-String -Path (Join-Path $run 'summary.md') -Pattern '^Tour:' | ForEach-Object { $_.Line }; (Get-ChildItem $run -Filter 'android-walk-mem-tour-*.txt' | Select-String -SimpleMatch 'flags memlean memcollect=0 cachetrim=0 invskipblock=0').Count
   ```
   You should see: The run folder, **Tour: VALID**, and a number of **1 or more** (the OFF state in the tour's own log). Write the folder name and the number into the note.

Result: Pass / Fail / N/A · note:

### A-TOUR-ON — The memory tour with the three switches ON  (`memlean pair` · switch: MemCollect, CacheTrim, InvSkipBlock = ON)

About 17 minutes, right after A-TOUR-OFF, same build, same sitting.

1. Open Spixi by hand. Open Account › Developer › the card "Release flags (a change acts after a restart)". Turn the three memory rows **ON**. Go back to Chats.
   You should see: The three rows showed ON.
2. Run the tour line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk.ps1" -Steps mem-tour 2>&1 | Tee-Object -FilePath "$T\mediagate2-tour-on-console.txt"
   ```
   You should see: **[mem-tour] ok** and the parser's line that names summary.md.
3. Run this line. It copies the summary as mediagate2-on-summary.md and prints the verdict, the ON state and the counts of the L1 collections and of the trims.
   ```
   $run = (Get-ChildItem "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\adbwalk" -Directory | Where-Object { $_.Name -match '^[0-9]{8}-[0-9]{4}' } | Sort-Object Name | Select-Object -Last 1).FullName; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; Copy-Item (Join-Path $run 'summary.md') (Join-Path $T 'mediagate2-on-summary.md'); Set-Content (Join-Path $T 'mediagate2-on-run.txt') $run; $run; Select-String -Path (Join-Path $run 'summary.md') -Pattern '^Tour:' | ForEach-Object { $_.Line }; (Get-ChildItem $run -Filter 'android-walk-mem-tour-*.txt' | Select-String -SimpleMatch 'flags memlean memcollect=1 cachetrim=1 invskipblock=1').Count; (Get-ChildItem $run -Filter 'android-walk-mem-tour-*.txt' | Select-String -SimpleMatch '[P1] memgc why=').Count; (Get-ChildItem $run -Filter 'android-walk-mem-tour-*.txt' | Select-String -SimpleMatch '[P1] cachetrim level=').Count
   ```
   You should see: The run folder, **Tour: VALID**, a number of **1 or more** (the ON state), the count of `memgc` lines (1 or more) and the count of `cachetrim` lines (0 or more). Write the folder name and the three numbers into the note.

Result: Pass / Fail / N/A · note:

### A-CMP — Compare ON with OFF  (`memlean pair` · switch: MemCollect, CacheTrim, InvSkipBlock)

The parser reads both runs with the same rules and adds the section "Difference (this run - the other run)". The main chat reads the numbers and judges.

1. Run this line.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $on = (Get-Content (Join-Path $T 'mediagate2-on-run.txt')).Trim(); $off = (Get-Content (Join-Path $T 'mediagate2-off-run.txt')).Trim(); powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk-parse.ps1" -RunDir $on -Compare $off; Copy-Item (Join-Path $on 'summary.md') (Join-Path $T 'mediagate2-compare-summary.md'); (Select-String -Path (Join-Path $T 'mediagate2-compare-summary.md') -SimpleMatch 'Difference (this run - the other run)').Count
   ```
   You should see: A number of **1** (the difference section is there). Tell the main chat that mediagate2-on-summary.md, mediagate2-off-summary.md and mediagate2-compare-summary.md are in _transfer.

Result: Pass / Fail / N/A · note:

### A-AVATAR — Profile photos after a background trim  (`memlean (card A-PIC, the avatar part)` · switch: CacheTrim, MemCollect)

The test phone showed letters for every contact (walk of train 4). First one contact gets a profile photo: the Windows test account. The trim empties the avatar cache; the photos must come back. The three memory rows are ON (A-TOUR-ON).

1. On Windows: start Spixi (**Ctrl+F5**). Account › tap your picture › choose a picture file (any photo) › Save (or leave Account: the save runs on exit). If your account already has a photo, keep it. Write in the note whether it had one. Keep Spixi running on Windows.
   You should see: Your Windows account shows the photo.
2. On the phone: open the chat with the Windows test account (the chat of S-0). Go back to Chats. Wait up to 5 minutes; open the chat once more if the photo has not come.
   You should see: That contact shows the photo in Chats. No photo after 5 minutes: write it in the note and mark N/A.
3. Look at Chats, then Contacts. Open that contact's page.
   You should see: The photo shows in Chats, in Contacts and on the contact page.
4. Run this line. It empties the log buffer.
   ```
   adb -d logcat -c
   ```
   You should see: It ends without an error.
5. Press Home on the phone. Wait 10 seconds. Run this line.
   ```
   adb -d shell am send-trim-memory com.ixilabs.spixi.dev BACKGROUND
   ```
   You should see: It ends without an error.
6. Wait 10 seconds. Run this line at once (the count of the trim line).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\mediagate2-avatar-log.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -Pattern '\[P1\] cachetrim level=40 drops=[1-9]').Count
   ```
   You should see: **1 or more**.
7. Open Spixi from the app list. Look at Chats, then Contacts. Open that contact's page.
   You should see: The photo shows again in Chats, in Contacts and on the contact page (a short re-load is fine; no letters in its place).

Result: Pass / Fail / N/A · note:

### A-END — As before  (`set-up` · switch: none)

1. Open Account › Developer › the card "Release flags (a change acts after a restart)".
   You should see: The six new rows and the S20G row are ON.
2. Account › Privacy: "Load pictures and GIFs", "Download photos automatically" and App lock as T-A0 noted. Developer mode as T-A0 noted.
   You should see: The settings are as before the walk.
3. On Windows: if A-AVATAR step 1 noted that your account had NO photo, Account › your picture › Remove. Close Spixi.
   You should see: Your Windows account is as before.

Result: Pass / Fail / N/A · note:

## 4 · Apple walk (later)

Not today.

### I-1 — iPhone and Mac: later  (`item A` · switch: SettingsWord, Resend)

The Apple rows come with the next Apple walk: on the iPhone and the Mac, the cards W-BUILD (the [FLAGS] mediaword line), A-ROW, and W-OPEN on the Mac (S20G OFF, the chat stays under Account). Mark N/A today.


Result: Pass / Fail / N/A · note:

### I-2 — iPhone and Mac: later  (`item B` · switch: the six rows)

The Developer rows on the iPhone and the Mac: each row OFF, a restart, the state line, then ON. Mark N/A today.


Result: Pass / Fail / N/A · note:
