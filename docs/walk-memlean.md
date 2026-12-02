# Walk — memlean (memory levers L1 + L2 + L5)

The same cards are the page "Spixi walk — memlean" (one card per row, numbered steps, a Copy button per command, Pass / Fail / N/A, a note, "Copy results"). This file and the page are made from ONE row list.

The batch `memlean` (`work/memlean`) adds three switches, one per change, absent = ON, a stored 0 acts only in Developer mode: **MemCollect** (L1: one full collection off the UI thread about 3 s after the app goes to the background, or in the trim hook after its drops; once per entry into the background), **CacheTrim** (L2: chat info keeps no previews after its push; at a BACKGROUND trim the caches that refill on demand are emptied — shared-item previews, chat previews, avatars, the localized documents of the shells other than chat and home) and **InvSkipBlock** (L5: an announced block above the last accepted height AND above the network height is not put into the inventory cache, where it stayed pending until its header came; the memory gain is expected only against block hashes that never become a header — a fork tip, a wrong announce — so card A-INV checks that the header flow is unchanged). It rides merge train 4 (ruling 1979 (2)): the main chat says when to walk it.

★ L149 — your test account and its data stay. Never Delete account, never `adb uninstall`, never `pm clear`; every install is `adb -d install -r` of `com.ixilabs.spixi.dev`. ★ Windows = Ctrl+F5, never `dotnet build`. `adb install` does not start the app: open Spixi on the phone by hand. A log read takes the WHOLE log of that run into a file in `Claude outputs\_transfer\` and counts in that file; the card asks only for the count. A remove line prints no error when the folder is absent.

★ **The tour of this walk needs the fix of `tourfix`** (the log pull of state s1 in parts). Until `tourfix` is merged into the branch you build, the tour runs from a second folder that holds `work/tourfix` (card M-2). The app itself is built from `work/memlean`.

How the switches reach the phone: `adb-walk.ps1 -Flags` sets only the four switches of speed batch 1a, so this walk sets the three memlean switches with a small script that runs as the app on the phone (`scripts/pins-memlean/walk-switches.sh`, card A-SW): the dev build is debuggable, so `run-as` may write its own preference file. The script changes only the file of the app's ordinary preferences (`com.ixilabs.spixi.dev_preferences.xml`) and never opens the secure store. If `run-as` is refused on your phone, card A-SW says so and the main chat gives the other way (OFF = the build of the base, ON = this build, as the imgurl walk did).

## 0 · Set-up

### M-0 — Save the backup, App lock Off, Developer mode On  (`memlean set-up` · switch: none)

L149: never Delete account, never adb uninstall, never pm clear.

1. On the phone: Account › Backup › save the backup file.
   You should see: The backup file is saved.
2. Account › Privacy: App lock Off.
   You should see: App lock is Off (the adb walk needs it).
3. Look for Account › Developer. If it is not there, turn Developer mode on the way you always do (the 10 taps).
   You should see: Account › Developer is there (a stored switch 0 acts only in Developer mode).

Result: Pass / Fail / N/A · note:

### M-1 — Get the branch work/memlean  (`memlean set-up` · switch: none)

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
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/memlean
   ```
   You should see: **Switched to branch 'work/memlean'** (or a new branch set up to track origin/work/memlean).
4. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only
   ```
   You should see: It ends without an error.
5. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git rev-parse HEAD origin/work/memlean
   ```
   You should see: The two hashes are **equal**.

Result: Pass / Fail / N/A · note:

### M-2 — The tour scripts of tourfix in a second folder  (`memlean set-up` · switch: none)

The tour (cards A-TOUR-OFF / A-TOUR-ON) needs the log pull of `tourfix`. This card puts `work/tourfix` into the folder `Spixi-tourfix` beside your clone (a git worktree: no second download, your clone stays on work/memlean). If the branch you build already holds tourfix (step 1 says **True**), skip steps 2–3 and use the tour lines with `Spixi` in place of `Spixi-tourfix` — the main chat gives them.

1. Run this line. It prints True when your branch already holds tourfix.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git merge-base --is-ancestor b6fbc07647fbb8dfa198de249fecfdcdc28346f4 HEAD; $?
   ```
   You should see: **False** (work/memlean does not hold tourfix) — go on with step 2. **True**: skip steps 2–3.
2. Run this line. It makes the folder, or moves it to the newest work/tourfix if it is there already.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; $w = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi-tourfix"; if (Test-Path $w) { git -C $w checkout --detach origin/work/tourfix } else { git worktree add --detach $w origin/work/tourfix }
   ```
   You should see: It ends without an error (**HEAD is now at b6fbc076 …** or **Preparing worktree**).
3. Run this line.
   ```
   git -C "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi-tourfix" rev-parse HEAD
   ```
   You should see: **b6fbc07647fbb8dfa198de249fecfdcdc28346f4** (or a newer tourfix head the main chat named).

Result: Pass / Fail / N/A · note:

## 1 · Android (A52s)

### A-BUILD — The dev Release build of work/memlean on the phone  (`memlean` · switch: MemCollect, CacheTrim, InvSkipBlock)

The data stays (adb -d install -r). This is the FIRST compile of the Android C# of this batch (BackgroundMemory.cs, MemoryFlagsLine.cs, MemCollectRules.cs, CacheTrimRules.cs, InvSkipRules.cs, SpixiContentPage.Life.cs, SingleChatPage.Trim.cs, SharedItems.cs, Utils.cs, NetworkProtocol.cs, MauiProgram.cs, MainApplication.cs, SpixiFlags.cs): a build error is this batch's bug — paste it. Do not wipe Spixi\bin\x64 (the Windows build and its page store).

1. Run this line (it wipes ONLY the Android build folders; no error when they are absent).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; Remove-Item -Recurse -Force -ErrorAction SilentlyContinue Spixi\bin\Release\net10.0-android, Spixi\obj
   ```
   You should see: It ends without an error.
2. Run the build line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true
   ```
   You should see: The end of the output says **0 Error(s)**.
3. Run this line. It makes the log buffer 16 MB and empties it, then installs.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d logcat -G 16M; adb -d logcat -c; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints **Success**.
4. Open Spixi on the phone by hand (adb install does not start it). Open a chat with photos, then its chat info (the name at the top). Go back to Chats. Press Home, wait 5 seconds, open Spixi again. Wait 1 minute.
   You should see: Chats is in front. (Chat info and the trip to the background make the app read its switches.)
5. Run this line. It writes the WHOLE log of this run into a file and counts the state line of the three switches (only this build logs it).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\memlean-build-log.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[P1] flags memlean memcollect=1 cachetrim=1 invskipblock=1").Count
   ```
   You should see: **1** (the line is written once per process, at the first use of a switch). 0: wait 1 more minute and run the line again; still 0 → Fail, with the count.

Result: Pass / Fail / N/A · note:

### A-SEED — Seed 56 has its photos (no new seed)  (`memlean set-up` · switch: none)

The tour counts only with photos in Seed 56. Do NOT press the seed button if Seed 56 shows photos (the seed is slow; press it once only, and only when this card says so).

1. Open the chat "Seed 56 Maja Debeljak".
   You should see: Photos (thumbnails, not empty boxes).
2. Only if Seed 56 is missing or empty: Account › About › the dev card › press "Seed 50 · heavy" ONCE and wait until the card sentence changes. Else skip this step.
   You should see: The card sentence names the seeded chats, or you skipped the step.
3. Go back to Chats.
   You should see: Chats is in front.

Result: Pass / Fail / N/A · note:

### A-SW — The switch door: all three OFF, then back ON  (`memlean` · switch: MemCollect, CacheTrim, InvSkipBlock)

The script runs as the app and changes only the three switch lines of the app's preference file. The app must be stopped; the switches act at the next start.

1. Run this line. It lists the app's preference files (the script changes only com.ixilabs.spixi.dev_preferences.xml).
   ```
   adb -d shell run-as com.ixilabs.spixi.dev ls shared_prefs
   ```
   You should see: The list holds **com.ixilabs.spixi.dev_preferences.xml**. Not there, or "run-as: package not debuggable": Fail — write the line into the note and stop this card (the main chat gives the other way for the tour).
2. Run this line. It copies the script to the phone.
   ```
   adb -d push "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\pins-memlean\walk-switches.sh" /data/local/tmp/memlean-switches.sh
   ```
   You should see: **1 file pushed**.
3. Run this line. It stops the app and sets the three switches OFF.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d shell "run-as com.ixilabs.spixi.dev sh -s 0 < /data/local/tmp/memlean-switches.sh"
   ```
   You should see: **memlean-switches: OK set=0 count=3**. "run-as: package not debuggable" or another error: Fail — write the line into the note and stop this card (the main chat gives the other way for the tour).
4. Run this line. It makes the log buffer 16 MB (a small buffer can lose the line) and empties it.
   ```
   adb -d logcat -G 16M; adb -d logcat -c
   ```
   You should see: It ends without an error.
5. Open Spixi on the phone by hand. Open a chat with photos, then its chat info (the name at the top). Go back to Chats. Press Home, wait 5 seconds, open Spixi again. Wait 1 minute. Run this line (the whole log into a file, then the count).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\memlean-sw-off-log.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[P1] flags memlean memcollect=0 cachetrim=0 invskipblock=0").Count
   ```
   You should see: **1**.
6. Run this line. It stops the app and sets the three switches ON again.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d shell "run-as com.ixilabs.spixi.dev sh -s 1 < /data/local/tmp/memlean-switches.sh"
   ```
   You should see: **memlean-switches: OK set=1 count=3**.
7. Open Spixi on the phone by hand. Go to Chats.
   You should see: Spixi works as before.

Result: Pass / Fail / N/A · note:

### A-TOUR-OFF — The memory tour with the three switches OFF  (`memlean` · switch: MemCollect, CacheTrim, InvSkipBlock = OFF)

About 17 minutes. The phone stays on USB with the screen on. Do not touch the phone while it runs. Do A-TOUR-ON right after this card, in the same sitting, on the same build.

1. Run this line. It stops the app and sets the three switches OFF.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d shell "run-as com.ixilabs.spixi.dev sh -s 0 < /data/local/tmp/memlean-switches.sh"
   ```
   You should see: **memlean-switches: OK set=0 count=3**.
2. Run the tour line (the tourfix scripts of card M-2). The console also goes into a file.
   ```
   New-Item -ItemType Directory -Force "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer" | Out-Null; powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi-tourfix\scripts\device\adb-walk.ps1" -Steps mem-tour 2>&1 | Tee-Object -FilePath "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\memlean-tour-off-console.txt"
   ```
   You should see: Lines **[mem-tour s0] ok, 3 reads** … **[mem-tour s5] ok, 3 reads**, then **[mem-tour] ok**, and the parser's line that names summary.md. A stop line: write its first words in the note.
3. Run this line. It names the run folder, copies its summary to the transfer folder as memlean-off-summary.md, and prints the verdict and the switch state that the run's own logs hold.
   ```
   $run = (Get-ChildItem "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi-tourfix\Claude outputs\adbwalk" -Directory | Where-Object { $_.Name -match '^[0-9]{8}-[0-9]{4}' } | Sort-Object Name | Select-Object -Last 1).FullName; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; Copy-Item (Join-Path $run 'summary.md') (Join-Path $T 'memlean-off-summary.md'); Set-Content (Join-Path $T 'memlean-off-run.txt') $run; $run; Select-String -Path (Join-Path $run 'summary.md') -Pattern '^Tour:' | ForEach-Object { $_.Line }; (Get-ChildItem $run -Filter 'android-walk-mem-tour-*.txt' | Select-String -SimpleMatch 'flags memlean memcollect=0 cachetrim=0 invskipblock=0').Count
   ```
   You should see: The run folder, **Tour: VALID**, and a number of **1 or more** (the OFF state in the tour's own log). Write the folder name and the number into the note. NOT VALID: copy the Tour line into the note.

Result: Pass / Fail / N/A · note:

### A-TOUR-ON — The memory tour with the three switches ON  (`memlean` · switch: MemCollect, CacheTrim, InvSkipBlock = ON)

About 17 minutes, right after A-TOUR-OFF, same build.

1. Run this line. It stops the app and sets the three switches ON.
   ```
   adb -d shell am force-stop com.ixilabs.spixi.dev; adb -d shell "run-as com.ixilabs.spixi.dev sh -s 1 < /data/local/tmp/memlean-switches.sh"
   ```
   You should see: **memlean-switches: OK set=1 count=3**.
2. Run the tour line. The console also goes into a file.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi-tourfix\scripts\device\adb-walk.ps1" -Steps mem-tour 2>&1 | Tee-Object -FilePath "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\memlean-tour-on-console.txt"
   ```
   You should see: **[mem-tour] ok** and the parser's line that names summary.md.
3. Run this line. It copies the summary as memlean-on-summary.md and prints the verdict, the ON state and the count of collections that L1 ran during the tour (the dev line `[P1] memgc`).
   ```
   $run = (Get-ChildItem "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi-tourfix\Claude outputs\adbwalk" -Directory | Where-Object { $_.Name -match '^[0-9]{8}-[0-9]{4}' } | Sort-Object Name | Select-Object -Last 1).FullName; $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; Copy-Item (Join-Path $run 'summary.md') (Join-Path $T 'memlean-on-summary.md'); Set-Content (Join-Path $T 'memlean-on-run.txt') $run; $run; Select-String -Path (Join-Path $run 'summary.md') -Pattern '^Tour:' | ForEach-Object { $_.Line }; (Get-ChildItem $run -Filter 'android-walk-mem-tour-*.txt' | Select-String -SimpleMatch 'flags memlean memcollect=1 cachetrim=1 invskipblock=1').Count; (Get-ChildItem $run -Filter 'android-walk-mem-tour-*.txt' | Select-String -SimpleMatch '[P1] memgc why=').Count; (Get-ChildItem $run -Filter 'android-walk-mem-tour-*.txt' | Select-String -SimpleMatch '[P1] cachetrim level=').Count
   ```
   You should see: The run folder, **Tour: VALID**, a number of **1 or more** (the ON state), the count of `memgc` lines (1 or more: the tour's s4 sends the app to the background for 60 s) and the count of `cachetrim` lines (0 or more: Android may send its own BACKGROUND trim during s4). Write the folder name and the three numbers into the note.

Result: Pass / Fail / N/A · note:

### A-CMP — Compare ON with OFF  (`memlean` · switch: MemCollect, CacheTrim, InvSkipBlock)

The parser reads both runs with the same rules and adds the section "Difference (this run - the other run)". The tour never sends BACKGROUND and never opens chat info, so CacheTrim (L2) acts in the ON tour only when Android itself sends BACKGROUND during s4 (the third number of A-TOUR-ON step 3 above 0); else the difference measures L1 (and L5), and L2 is checked by A-PIC and W-1. The main chat reads the numbers and judges (a difference under 30 MB counts only when three tours per switch state agree: then it asks for the cards A-MORE).

1. Run this line. It compares the ON run with the OFF run and copies the result to the transfer folder as memlean-compare-summary.md.
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; $on = (Get-Content (Join-Path $T 'memlean-on-run.txt')).Trim(); $off = (Get-Content (Join-Path $T 'memlean-off-run.txt')).Trim(); powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi-tourfix\scripts\device\adb-walk-parse.ps1" -RunDir $on -Compare $off; Copy-Item (Join-Path $on 'summary.md') (Join-Path $T 'memlean-compare-summary.md'); (Select-String -Path (Join-Path $T 'memlean-compare-summary.md') -SimpleMatch 'Difference (this run - the other run)').Count
   ```
   You should see: A number of **1** (the difference section is there). Tell the main chat that memlean-on-summary.md, memlean-off-summary.md and memlean-compare-summary.md are in _transfer.

Result: Pass / Fail / N/A · note:

### A-INV — The block headers still come with InvSkipBlock ON  (`memlean` · switch: InvSkipBlock)

L5 changes how an announced block is handled. The app gets its block headers as before: this card counts the header lines of 3 minutes in front, with the three switches ON (as A-TOUR-ON left them). Limit: TIV's own 30 s poll also writes both lines, so this card shows that headers still arrive; it cannot tell the inventory-driven request from the poll. The proof of the unchanged request is the code read (P131) and the csh grid.

1. Run this line. It makes the log buffer 16 MB (a small buffer can lose the line) and empties it.
   ```
   adb -d logcat -G 16M; adb -d logcat -c
   ```
   You should see: It ends without an error.
2. Open Spixi and stay on Chats for 3 minutes (the screen on). Then run this line (the whole log into a file, then two counts).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\memlean-inv-log.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch 'Requesting block headers from').Count; (Select-String -Path $f -Pattern 'Processed [1-9][0-9]* block headers').Count
   ```
   You should see: Two numbers, each **1 or more** (the app asked for headers and received some in these 3 minutes). Write both into the note.

Result: Pass / Fail / N/A · note:

### A-PIC — No picture missing after a background trim  (`memlean` · switch: CacheTrim, MemCollect)

The trim empties the preview, avatar and document caches; each refills on demand. Nothing may be missing after it.

1. Run this line. It makes the log buffer 16 MB (a small buffer can lose the line) and empties it.
   ```
   adb -d logcat -G 16M; adb -d logcat -c
   ```
   You should see: It ends without an error.
2. Open Spixi. Open Seed 56 and scroll up through 20 photos. Open its chat info (the name at the top): look at the shared photos. Go back to Chats.
   You should see: Every tile shows its picture.
3. Press Home on the phone. Wait 10 seconds. Run this line (the app is in the background now).
   ```
   adb -d shell am send-trim-memory com.ixilabs.spixi.dev BACKGROUND
   ```
   You should see: It ends without an error.
4. Wait 10 seconds. Run this line (the whole log into a file, then the count of the trim line of this batch).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\memlean-pic-log.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -Pattern '\[P1\] cachetrim level=40 drops=[1-9]').Count
   ```
   You should see: **1 or more**.
5. Open Spixi from the app list. Open Seed 56 and scroll through the same photos.
   You should see: Every tile shows its picture (a short re-load is fine; no broken-picture icon; no tile stays empty).
6. Open its chat info. Tap a shared photo. Close it. Tap "Show in chat" on a shared photo (if your chat info offers it).
   You should see: The shared tiles show their pictures; the photo opens; Show in chat jumps to it. No "no such item" or empty answer.
7. Go to Chats, then Contacts. Open one contact with a photo.
   You should see: The avatars in Chats and Contacts and on the contact page show their pictures.

Result: Pass / Fail / N/A · note:

### A-STALL — No stall at the return: ten background and return cycles  (`memlean` · switch: MemCollect)

Five quick returns (inside 3 s: no collection runs) and five slow ones (after 5 s: one collection each, in the background).

1. Run this line. It makes the log buffer 16 MB (a small buffer can lose the line) and empties it.
   ```
   adb -d logcat -G 16M; adb -d logcat -c
   ```
   You should see: It ends without an error.
2. Chats in front. Five times: press Home, then within 2 seconds tap Spixi in Recents (or its icon).
   You should see: Each time Chats shows at once and scrolls at once (no freeze, no black screen).
3. Five times: press Home, count 5 seconds, tap Spixi again.
   You should see: Each time Chats shows at once and scrolls at once.
4. Run this line (the whole log into a file, then the count of collections).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\memlean-stall-log.txt"; adb -d logcat -d | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch '[P1] memgc why=').Count; (Select-String -Path $f -SimpleMatch '[P1] memgc why=trim').Count
   ```
   You should see: Two numbers. The first is **5** (one collection per slow return, by the timer or by a trim that Android sent first; none for the quick ones); 4 or 6 is a Pass when one return was close to 3 s: say so. The second (the trim ones) is information. Write both numbers into the note.

Result: Pass / Fail / N/A · note:

### A-MORE — Two more OFF / ON pairs (ONLY if the main chat asks)  (`memlean` · switch: MemCollect, CacheTrim, InvSkipBlock)

N/A unless the main chat asks: by the research a difference under 30 MB counts only when three tours per switch state agree.

1. Do A-TOUR-OFF, A-TOUR-ON and A-CMP again, two times, in one sitting. Before each copy step, rename the files of the earlier pair in _transfer (add -2 or -3 to their names), so nothing is overwritten.
   You should see: Two more pairs, each Tour: VALID.

Result: Pass / Fail / N/A · note:

### A-END — App lock and Developer mode as before  (`memlean` · switch: none)

1. Run this line. It removes the script from the phone and a temporary copy the script may have left (no error when they are absent).
   ```
   adb -d shell rm -f /data/local/tmp/memlean-switches.sh; adb -d shell run-as com.ixilabs.spixi.dev rm -f /data/data/com.ixilabs.spixi.dev/shared_prefs/com.ixilabs.spixi.dev_preferences.xml.memlean
   ```
   You should see: It ends without an error. (If A-SW failed with "run-as: package not debuggable", the second command prints that same line here: that is fine.)
2. On the phone: Account › Privacy: App lock as before. Developer mode as before.
   You should see: The settings are as before the walk. The three switches are ON (A-TOUR-ON set them).

Result: Pass / Fail / N/A · note:

## 2 · Windows (short)

### W-BUILD — Is this the new build?  (`memlean` · switch: CacheTrim)

The Windows build is a Debug build (a dev build): it writes the state line of the three switches to ixian.log. The cap of L2 (chat info keeps no previews after its push) is on every platform.

1. Close Visual Studio. Run this line (no error when the folders are absent).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; Remove-Item -Recurse -Force -ErrorAction SilentlyContinue Spixi\bin\x64, Spixi\obj
   ```
   You should see: It ends without an error.
2. Open SPIXI.sln, select **Debug** and the Windows target. Press **Ctrl+F5**.
   You should see: Spixi starts with your test account. A build error: paste it in the main chat.
3. Open a chat with photos, then its chat info. Wait 1 minute. Run this line (the whole log of this run into a file, then the count).
   ```
   $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; $f = "$T\memlean-win-log.txt"; Get-Content "$env:USERPROFILE\Documents\Spixi\ixian.log" | Out-File -Encoding utf8 $f; (Select-String -Path $f -SimpleMatch "[P1] flags memlean memcollect=1 cachetrim=1 invskipblock=1").Count
   ```
   You should see: **1 or more**.

Result: Pass / Fail / N/A · note:

### W-1 — Shared items and avatars with the cap  (`memlean` · switch: CacheTrim)

1. Open a chat with photos and files. Open its chat info.
   You should see: The shared photos show their pictures; the files are listed.
2. Tap a shared photo; close it. Tap a shared file's row (Open or Show in folder, as the row offers).
   You should see: The photo opens; the file action works.
3. Close chat info and open it again. Tap the same photo.
   You should see: The tiles show again; the photo opens.
4. Look at Chats and Contacts.
   You should see: Every avatar shows its picture.

Result: Pass / Fail / N/A · note:

## 3 · Apple (later)

### AP-1 — Apple later  (`memlean` · switch: CacheTrim, InvSkipBlock)

CI compiles Windows only; the Apple sitting compiles the batch first (MemoryFlags, SharedItems.cs, CacheTrimRules.cs, InvSkipRules.cs, NetworkProtocol.cs; BackgroundMemory.cs and the trim are Android only).

1. iPhone and Mac: open a chat with photos, then its chat info. Tap a shared photo; Show in chat.
   You should see: The tiles show their pictures; the photo opens; Show in chat jumps to it.
2. Mac: the dev log (ixian.log) holds **[P1] flags memlean memcollect=1 cachetrim=1 invskipblock=1** once.
   You should see: The line is there.

Result: Pass / Fail / N/A · note:
