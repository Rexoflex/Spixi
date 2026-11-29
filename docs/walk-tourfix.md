# Walk — tourfix (the memory tour's log pull)

Batch `tourfix` (branch `work/tourfix`; DECISIONS #2218–#2229). Android only: Damir's Galaxy A52s on USB. The same cards are
published as the page "Spixi walk — tourfix" (link in `claude/session-tourfix-status.md`). One card at a time: do each
numbered step, compare with "You should see", then mark the card Pass / Fail / N/A with a note. Output the main chat must
read goes into a FILE under `C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\`.

NO build and NO install in this walk. The phone keeps the dev build of train 3 (it has the `[P1] mem` line that the tour
reads). This batch changes only the walk scripts on the PC.

★ L149: your test account and its data stay. Never Delete account, never `adb uninstall`, never `pm clear`. The walk script
refuses these commands too; it sends no IXI and types no text.

What this walk proves: (1) the numbers that tell WHICH cause stopped the tour on 2026-11-29 (T-2); (2) ONE tour of the step
`mem-tour` runs to its end with the new log pull, and its `summary.md` says `Tour: VALID` (T-3, T-4).

Three rules of WALK #2163 hold on every card: no step needs the clipboard after a Copy button of an earlier step; a read
takes whole output (never "the lines after a mark"); a line that makes a folder prints no error when it is there already.

## T-0 — Get the branch on the PC  (`tourfix` · switch: none)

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
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git switch work/tourfix
   ```
   You should see: `Switched to a new branch 'work/tourfix'` and `set up to track 'origin/work/tourfix'` (or: already on it).
4. Run the next line. It prints two hashes.
   ```
   cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git pull --ff-only; git rev-parse HEAD origin/work/tourfix
   ```
   You should see: The two hashes are equal.

Result: Pass / Fail / N/A · note:

## T-1 — The two scripts parse in Windows PowerShell 5.1  (`tourfix` · switch: none)

The cloud ran the by-hand pins with PowerShell 7.4.6. Your PC runs the walk with Windows PowerShell 5.1. This card checks
that 5.1 reads both changed scripts without a syntax error. It runs nothing on the phone.

1. Run this line. It writes the result to a file and prints it.
   ```
   $t = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $t | Out-Null; $o = foreach ($f in @('adb-walk.ps1', 'adb-walk-parse.ps1')) { $e = $null; [void][System.Management.Automation.Language.Parser]::ParseFile((Join-Path "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device" $f), [ref]$null, [ref]$e); $f + ' errors=' + $e.Count }; $o | Out-File -Encoding ascii (Join-Path $t 'tourfix-ps51-parse.txt'); $o; $PSVersionTable.PSVersion.ToString()
   ```
   You should see: `adb-walk.ps1 errors=0`, `adb-walk-parse.ps1 errors=0`, and a version that starts with `5.1`.

Result: Pass / Fail / N/A · note:

## T-2 — MEASURE: what 30 chat opens write, and how long the filter takes  (`tourfix` · switch: none)

This card tells us afterwards which cause stopped the tour (the log volume, the cost of the long filter in the phone's
grep, or a `logcat` that did not end). It prints numbers only: no log line leaves the phone. The phone stays on USB.

1. Open Spixi on the phone. Unlock it if it asks. Go to Chats.
   You should see: Chats with your test account.
2. Run this line. It sets the phone's log buffer to 16 MB (as the tour does) and empties it. If the first command prints
   that it failed: write the line into the note and go on (the counts can then be cut by a smaller buffer).
   ```
   adb -d logcat -G 16M; adb -d logcat -c
   ```
   You should see: It returns with no text.
3. On the phone, open 30 chats by hand, one after the other: tap a chat, wait until its messages show, press BACK. Use the
   seed chats ("Seed 01" … "Seed 30"; scroll down for more). About 4 minutes.
   You should see: After each BACK, Chats is in front again. After 30 opens, Chats is in front.
4. Spixi must be open (step 1). Run this line. It reads the filter text from the script, then takes the numbers on the phone
   one after the other. It prints each value and adds it to the file at once. The step with the old filter can take 10
   minutes or more. Do not touch the phone while it runs.
   ```
   $s = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk.ps1"; $re = (Get-Content $s | Where-Object { $_.StartsWith('$script:LogRe = ') } | Select-Object -First 1); $re = $re.Substring($re.IndexOf("'") + 1); $re = $re.Substring(0, $re.LastIndexOf("'")); $fx = " | grep -F -e '[P1]' -e '[CDPERF]' -e 'Starting Spixi ' -e 'Network client connected to ' -e 'Received Hello: Node version ' -e '[FLAGS] warmidle='"; $t = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $t | Out-Null; $f = Join-Path $t 'tourfix-measure.txt'; Set-Content -Encoding ascii $f 'tourfix T-2'; function W($v) { Add-Content -Encoding ascii $f $v; $v }; $p = "$(adb -d shell pidof com.ixilabs.spixi.dev)".Trim(); W ("pid=" + $p); W ("timeout_rc=" + "$(adb -d shell 'timeout -s 9 5 sleep 1; echo $?')".Trim()); W ("timeout_plain_bad20=" + "$(adb -d shell 'n=0; for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do timeout -s 9 5 true || n=$((n+1)); done; echo $n')".Trim()); W ("grep_a_rc=" + "$(adb -d shell 'echo x | grep -a -F -e x > /dev/null; echo $?')".Trim()); W ("umask=" + "$(adb -d shell 'umask')".Trim()); $lc = "logcat -d --pid=" + $p + " -v threadtime -s DOTNET:I"; W ("lines=" + "$(adb -d shell ($lc + ' | wc -l'))".Trim()); W ("candidates=" + "$(adb -d shell ($lc + $fx + ' | wc -l'))".Trim()); W ("logcat_ms=" + [int](Measure-Command { adb -d shell ($lc + " > /dev/null") }).TotalMilliseconds); W ("new_filter_ms=" + [int](Measure-Command { adb -d shell ($lc + $fx + " | grep -E '" + $re + "' > /dev/null") }).TotalMilliseconds); W ("old_filter_ms=" + [int](Measure-Command { adb -d shell ($lc + " | grep -E '" + $re + "' > /dev/null") }).TotalMilliseconds)
   ```
   You should see: Ten lines, one after the other: `pid=…`, `timeout_rc=0`, `timeout_plain_bad20=…`, `grep_a_rc=0`, `umask=…`,
   `lines=…`, `candidates=…`, `logcat_ms=…`, `new_filter_ms=…`, `old_filter_ms=…`. All values are numbers. `timeout_rc=0` and
   `grep_a_rc=0` mean the phone has the `timeout` command and the `grep -a` option that the new pull needs.
   `timeout_plain_bad20` counts the wrong exits of 20 plain `timeout` runs of a command that ends at once (the race that the
   new pull avoids; any number is information, not a fail). If `pid=` shows no number: open Spixi and run this step again.
   If no new line shows for 15 minutes: press Ctrl+C. The file keeps every value taken so far. Write the last line it
   shows into the note: the last line `umask=`, `lines=` or `candidates=` = the read of the log did not end (cause c); the
   last line `logcat_ms=` = the new filter did not end; the last line `new_filter_ms=` = the old filter did not end (cause b).

Result: Pass / Fail / N/A · note:

## T-3 — The tour, once, no switches  (`tourfix` · switch: none)

About 17 minutes. The phone stays on USB with the screen on. Do not touch the phone or the PC mouse on the phone window while
it runs. The script restarts Spixi, opens 30 seed chats, opens the photo chat (Seed 56) and 10 photos, sends the app to the
background for about 1.5 minutes, and brings it back. New in this batch: inside s1 and s2 the script pulls the log in parts
(a line `mem-tour s1 part 1: … lines on the phone, … candidates, … pulled; logcat … ms, prefilter … ms, filter … ms` after
every 8 chat opens and after every 4 photo opens). Every log pull prints such a line: 12 in all (s0 1; s1 3 parts and the
last pull; s2 the open pull, 2 parts and the last pull; s3 1; s4 1; s5 1).

1. Run the tour line. It also writes the whole console to a file.
   ```
   $t = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $t | Out-Null; powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk.ps1" -Steps mem-tour 2>&1 | Tee-Object -FilePath (Join-Path $t 'tourfix-tour-console.txt')
   ```
   You should see: per state its pull lines, then its line `[mem-tour s0] ok, 3 reads` … `[mem-tour s5] ok, 3 reads` (12 pull
   lines in all), then `[mem-tour] ok`,
   and at the end the parser's line that names `summary.md`, then the `RESULT:` line. A stop line (for example
   `mem-tour s1 part 2: FAILED (…)`): write it into the note (the whole console is in `tourfix-tour-console.txt`).
2. Only if the tour stopped because the USB link was lost: connect the phone again and run this line. It removes the three
   phone files that the tour uses for a moment (the next run of the script also removes them).
   ```
   adb -d shell rm -f /data/local/tmp/adbwalk-raw.txt /data/local/tmp/adbwalk-cand.txt /data/local/tmp/adbwalk-log.txt
   ```
   You should see: It returns with no text. (The link stayed: skip this step.)

Result: Pass / Fail / N/A · note:

## T-4 — Is the tour VALID?  (`tourfix` · switch: none)

1. Run this line. It prints the verdict, the gate rows and the log-pull rows of the newest walk run, and copies its two
   summaries to the transfer folder.
   ```
   $run = (Get-ChildItem "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\adbwalk" -Directory | Where-Object { $_.Name -match '^[0-9]{8}-[0-9]{4}' } | Sort-Object Name | Select-Object -Last 1).FullName; $t = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $t | Out-Null; Copy-Item (Join-Path $run 'summary.md') (Join-Path $t 'tourfix-summary.md'); Copy-Item (Join-Path $run 'summary.csv') (Join-Path $t 'tourfix-summary.csv'); $run; Select-String -Path (Join-Path $run 'summary.md') -Pattern '^RESULT','^Tour:','^\| `mem-tour s[12]` \| (chat opens|read rows|media thumbs|page requests|viewer opens) \|','^### Log pulls','^\| `s[0-5]` \| `android-walk-mem-tour-' | ForEach-Object { $_.Line }
   ```
   You should see: `Tour: VALID`; the rows `chat opens` 30, `read rows` above 0, `media thumbs` above 0, `page requests` 1 or
   more, `viewer opens` 10; under "Log pulls" one row per pull: s0 1, s1 4 (`-p1`, `-p2`, `-p3`, the last pull), s2 4 (the
   open pull, `-p1`, `-p2`, the last pull), s3 1, s4 1, s5 1. `Tour: NOT VALID — …`: write the line into the note (it names the
   reason). The main chat reads `tourfix-summary.md`.

Result: Pass / Fail / N/A · note:

## T-5 — Where the files are  (`tourfix` · switch: none)

1. Run this line. It lists the files of this walk in the transfer folder.
   ```
   Get-ChildItem "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer" -Filter 'tourfix-*' | ForEach-Object { $_.Name + '  ' + $_.Length }
   ```
   You should see: `tourfix-ps51-parse.txt`, `tourfix-measure.txt`, `tourfix-tour-console.txt`, `tourfix-summary.md`,
   `tourfix-summary.csv`, each with a size above 0. Write the newest run folder name (printed by T-4) into the note.

Result: Pass / Fail / N/A · note:

## Reading the numbers (for the main chat)
- T-2: the cloud measured about 6.5 ms per line of the long filter on bionic's regex engine, built from its sources.
  `old_filter_ms` far above 60,000 with `logcat_ms` small = the filter's cost
  (cause b); `logcat_ms` itself above 60,000 = the read did not end in time (cause c); `lines` alone tells the volume (cause a).
  Both filter times include the read (in a pipe the read and the filter overlap): `old_filter_ms` is at most `logcat_ms` +
  `lines` × the per-line cost (the cloud: about 6.5 ms; the phone's own ≈ `old_filter_ms` / `lines` when the filter dominates);
  `new_filter_ms` likewise with `candidates` (the cloud: about 7 ms per candidate) (`docs/contract-tourfix.md` § 0): the difference is the prefilter's gain. The same numbers come
  per pull in the "Log pulls" rows.
- The first part of s2 is the largest unit of the tour: the open, every swipe to the top and the first 4 photo opens. If a
  tour stops there on a time limit, `timing.memTourPullSec` in `a52s.json` is the dial.
- T-2 uses the tour's 16 MB log buffer (step 2), so its counts are not cut by a smaller buffer after a reboot.
- A part loses the lines that the app writes between its read and its `logcat -c` (a few seconds at a quiet point, after a
  BACK settled; no gate line and no state line `[P1] mem tag=s<n>` is written in that window; a 60 s `tag=tick` line can
  fall there, and the tour does not read it).
- The rest as `docs/walk-memtour.md` "Reading the numbers".
