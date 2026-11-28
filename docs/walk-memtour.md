# Walk — memtour (the adb walk step `mem-tour` and the dev line `[P1] mem`)

Batch `memtour` (branch `work/memtour`; DECISIONS #2150–#2159). Android only: Damir's Galaxy A52s on USB. The same cards
are published as the page "Spixi walk — memtour" (link in `claude/session-memtour-status.md`). One card at a time: do each
numbered step, compare with "You should see", then mark the card Pass / Fail / N/A with a note. Output the main chat must
read goes into a FILE under `C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\`.

★ L149: your test account and its data stay. Never Delete account, never `adb uninstall`, never `pm clear`. The walk script
refuses these commands too; it sends no IXI and types no text.

What this walk proves: the dev Release build of `work/memtour` installs; the photo chat Seed 56 is seeded; ONE tour of the
step `mem-tour` runs to its end and its `summary.md` says `Tour: VALID` (the gates the run of 2026-11-26 lacked: the photo
chat is not empty, the viewer opened 10 times out of 10). It does not judge the numbers (they are the first tour; the A / B
of `imgurl` comes later, three tours per switch state).

## MT-0 — Get the branch  (`memtour` · switch: none)

1. Run the first line (no changed file may show; else save it first).
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git status -sb
   ```
   You should see: `## ` and the current branch, with no changed file listed.
2. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
   ```
   You should see: It ends without an error.
3. Run the next line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/memtour
   ```
   You should see: `Switched to branch 'work/memtour'` (or: already on it).
4. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only; git rev-parse HEAD origin/work/memtour
   ```
   You should see: The two hashes are equal.

Result: Pass / Fail / N/A · note:

## MT-1 — The dev Release build on the phone  (`memtour` · switch: none)

C# changed: wipe `Spixi\obj` and `Spixi\bin` first (#320, #449). Never uninstall, never clear data (L149).

1. On the phone: Account › Backup › save the backup file.
   You should see: The backup file is saved.
2. Run the wipe line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; Remove-Item -Recurse -Force Spixi\bin, Spixi\obj
   ```
   You should see: It ends without an error (a "cannot find path" message is fine when a folder is already gone).
3. Run the build line. It takes several minutes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; dotnet build Spixi\Spixi.csproj -f net10.0-android -c Release -p:SpixiDevCoexist=true
   ```
   You should see: The end of the output says `0 Error(s)`. An error: paste it in the main chat (the Android half of
   `Spixi/Utils/MemProbe.cs` and the one line in `MainActivity.cs` are compiled here for the first time).
4. Run the install line.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; adb -d install -r Spixi\bin\Release\net10.0-android\com.ixilabs.spixi.dev-Signed.apk
   ```
   You should see: It prints `Success`.
5. Open Spixi on the phone by hand. Unlock it if it asks.
   You should see: Spixi shows Chats with your test account.

Result: Pass / Fail / N/A · note:

## MT-2 — The seed: Seed 56 has its photos  (`memtour` · switch: none)

The run of 2026-11-26 had empty seed chats. Seed again ONCE, then look.

1. On the phone: Account › About › the dev card › press "Seed 50 · heavy" ONCE. Wait until the card sentence changes.
   You should see: The card sentence names the seeded chats (for example "… added, …").
2. Go back to Chats. Open "Seed 56 Maja Debeljak".
   You should see: The chat shows photos (thumbnails, not empty boxes).
3. Go back to Chats.
   You should see: Chats is in front.

Result: Pass / Fail / N/A · note:

## MT-3 — The tour, once, no switches  (`memtour` · switch: none)

About 16 minutes. The phone stays on USB with the screen on. Do not touch the phone or the PC mouse on the phone window
while it runs. The script opens 30 seed chats, the photo chat (10 photo opens), sends the app to the background for about
1.5 minutes, and brings it back.

1. Run the tour line.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk.ps1" -Steps mem-tour
   ```
   You should see: Lines `[mem-tour s0] ok, 3 reads` … `[mem-tour s5] ok, 3 reads`, then `[mem-tour] ok`, and at the end the
   parser's line that names `summary.md`. A stop line: copy the last 20 lines into the note.

Result: Pass / Fail / N/A · note:

## MT-4 — Is the tour VALID?  (`memtour` · switch: none)

1. Run this line. It prints the verdict and the gate rows of the newest walk run.
   ```
   $run = (Get-ChildItem "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\adbwalk" -Directory | Where-Object { $_.Name -match '^[0-9]{8}-[0-9]{4}' } | Sort-Object Name | Select-Object -Last 1).FullName; $run; Select-String -Path (Join-Path $run 'summary.md') -Pattern '^RESULT','^Tour:','chat opens','read rows','media thumbs','page requests','viewer opens' | ForEach-Object { $_.Line }
   ```
   You should see: `Tour: VALID`, and the rows `chat opens` 30, `read rows` above 0, `media thumbs` above 0, `page requests` 1 or
   more, `viewer opens` 10. `Tour: NOT VALID — …`: copy the line into the note (it names the reason; "viewer" → card MT-5).

Result: Pass / Fail / N/A · note:

## MT-5 — Only if MT-4 named the viewer: a tap point for the photo  (`memtour` · switch: none)

N/A when MT-4 passed. The tour taps the photo at the point `taps.photoTile` of the device map (calibrated on the image chats).
If that point is not on a photo of Seed 56 at its top, the viewer does not open and the tour is NOT VALID. The map then needs
its own point `taps.memPhotoTile`.

1. On the phone: Settings › Developer options › turn on "Pointer location".
   You should see: A line of numbers at the top of the screen.
2. Open Seed 56. Fling up until the oldest message shows (the top). Put a finger on a photo near the middle of the screen.
   Write down X and Y from the top line. Lift the finger WITHOUT a tap (slide off the photo).
   You should see: Two numbers X and Y in your note.
3. Turn "Pointer location" off. Go back to Chats.
   You should see: The top line is gone.
4. Open the device map in Notepad.
   ```
   notepad "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\a52s.json"
   ```
   After the line `"photoTile": { "x": 450, "y": 1560 },` add the line `"memPhotoTile": { "x": 450, "y": 1560 },` with YOUR two
   numbers in place of 450 and 1560. Save.
   You should see: The file is saved. (This is a local change: tell the main chat the two numbers.)
5. Do MT-3 and MT-4 again.
   You should see: MT-4 says `Tour: VALID`.

Result: Pass / Fail / N/A · note:

## MT-6 — Where the files are  (`memtour` · switch: none)

1. Run this line. It copies the two summaries of the newest walk run to the transfer folder.
   ```
   $run = (Get-ChildItem "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\adbwalk" -Directory | Where-Object { $_.Name -match '^[0-9]{8}-[0-9]{4}' } | Sort-Object Name | Select-Object -Last 1).FullName; $t = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $t | Out-Null; Copy-Item (Join-Path $run 'summary.md') (Join-Path $t 'memtour-summary.md'); Copy-Item (Join-Path $run 'summary.csv') (Join-Path $t 'memtour-summary.csv'); $run
   ```
   You should see: It prints the run folder. `_transfer` holds `memtour-summary.md` and `memtour-summary.csv`. Write the run
   folder name into the note.

Result: Pass / Fail / N/A · note:

## MT-H — The 10-minute hand test (optional; any build; an app that has run for hours)

The test of `claude/memory-research-2026-11-28.md` § 3 (H2 → H1 → H4 → H3) with the SAME reads and the SAME parser as the
tour, so today's numbers can be compared with a tour later. Do it on an AGED process (the app ran ≥ 3 h in normal use), Chats
in front, the camera permission granted. Keep ONE PowerShell window open from step 1 to the end (`$p` and `$d` live in it).
The "GC door": on the CURRENT build (no `[P1] mem` line) = on the phone Contacts → Add → Scan, wait 3 s, BACK, wait 15 s; on
the build of this batch = step 2's door line.

1. Run the set-up line. It makes the hand folder and prints the app pid, its age and the count of stream connections (a count only).
   ```
   $p = (adb shell pidof com.ixilabs.spixi.dev).Trim(); $d = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\adbwalk\hand-" + (Get-Date -Format yyyyMMdd-HHmm); New-Item -ItemType Directory -Force $d | Out-Null; function R($n) { adb shell dumpsys meminfo $p | Out-File -Encoding utf8 (Join-Path $d ("meminfo-hand-" + $n + "-app.txt")) }; $p; adb shell ps -o ETIME -p $p; (adb logcat -d | Select-String -SimpleMatch "Attempting to add new stream node").Count
   ```
   You should see: A pid, an age (ELAPSED), and a number. Write the age and the number into the note.
2. Do NOT run this line now. It is the GC door of the build of this batch: copy it each time a later step says "Do the GC door" (on the current build use the Scan door by hand instead).
   ```
   adb shell am start -n com.ixilabs.spixi.dev/crc64e0b33a801f5f9986.MainActivity --es memtag s5 --es gc 1; Start-Sleep 15
   ```
   You should see: (when you run it at a door) the app stays on Chats; the line returns after 15 s.
3. Three reads 30 s apart (R0), the door, a read (R1), 5 minutes, a read (R1b).
   ```
   R r0a; Start-Sleep 30; R r0b; Start-Sleep 30; R r0c
   ```
   You should see: The line returns after about 1 minute. Now do the GC door (step 2's line, or the Scan door by hand). Then:
   ```
   R r1; Start-Sleep 300; R r1b
   ```
   You should see: The line returns after about 5 minutes.
4. Wi-Fi off 30 s, on 60 s, the door, a read (R2).
   ```
   adb shell svc wifi disable; Start-Sleep 30; adb shell svc wifi enable; Start-Sleep 60
   ```
   You should see: Wi-Fi is on again. Do the GC door. Then:
   ```
   R r2
   ```
   You should see: The line returns.
5. The trim in the foreground, a read (R3), the door, a read (R4).
   ```
   adb shell am send-trim-memory com.ixilabs.spixi.dev RUNNING_LOW; Start-Sleep 10; R r3
   ```
   You should see: The line returns. Do the GC door. Then:
   ```
   R r4
   ```
   You should see: The line returns.
6. A fresh start, 60 s, the door, a read (R5).
   ```
   adb shell am force-stop com.ixilabs.spixi.dev; adb shell am start -W -n com.ixilabs.spixi.dev/crc64e0b33a801f5f9986.MainActivity; Start-Sleep 60; $p = (adb shell pidof com.ixilabs.spixi.dev).Trim(); $p
   ```
   You should see: A NEW pid. Unlock the app if it asks; Chats in front. Do the GC door. Then:
   ```
   R r5
   ```
   You should see: The line returns.
7. The parser (the same rows as the tour, one per read), then the copy to the transfer folder.
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk-parse.ps1" -RunDir $d -Hand; $t = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $t | Out-Null; Copy-Item (Join-Path $d 'summary.md') (Join-Path $t 'memhand-summary.md'); $d
   ```
   You should see: `_transfer` holds `memhand-summary.md` with rows `mem-hand r0a` … `mem-hand r5`. If R1 shows no drop of
   `Unknown Pss` against R0, the door did not fire: write that into the note.

Result: Pass / Fail / N/A · note:

## Reading the numbers (for the main chat)
- `TOTAL PSS` includes the zram swap: compare rows (Unknown, Native Heap, EGL / GL), not TOTAL.
- A difference under 30 MB (30,720 kB) counts only if all tours agree (three tours per switch state).
- S2 counts only with its gates (`read rows` > 0, `media thumbs` > 0, `viewer opens` = 10).
- Two runs: the parser with `-RunDir` set to one run folder and `-Compare` set to the other adds the section "Difference (this run − the other run)".
- `Unknown Pss − dev commitkb` = the non-managed tenants (WebView browser side, H4); `dev fragkb` = SGen's reserve + fragmentation (H3).
- The `memtag` door of a developer build takes an intent from any app on the phone: another app that sends `gc 1` less than
  5 s before the tour's S0 or S5 door removes the tour's own collection, and a foreign `memtag` adds a true but mistimed
  `tag=sN` line. On the test phone (no such app) this does not happen; a `dev gc1` that does not grow at S5 is the sign.
