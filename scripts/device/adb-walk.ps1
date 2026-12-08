<#
adb-walk.ps1 - device timing walk of the Spixi Dev app on ONE Android phone over adb.

Usage:
  powershell -ExecutionPolicy Bypass -File scripts\device\adb-walk.ps1 [-Calibrate] [-Steps coldstart,scroll]
             [-Repeats 5] [-Serial <id>] [-Apk <path>] [-KillRenderer]
             [-Flags warmidle=<0|1>,sparerearm=<0|1>,sparekeep=<0|1>,noemptydetail=<0|1>] [-SeedIndex 0,50,51,52,55] [-HistorySeed 55]
  The cold start watch (opt-in, batch walktools2): -Steps coldstart-watch -Repeats 50
  The memory tour (opt-in, batch memtour): -Steps mem-tour (ONE tour per run; may be combined with -Flags)
  The automatic cards (batch walkauto): -Plan <plan.json> [-KeepUiRead] [-Serial <id>]
  The self-test of the automatic cards (batch walkauto): -SelfTest [-KeepUiRead] [-Serial <id>]

Walk: pre-flight, then each step x Repeats (one screenshot + one DOTNET log pull per rep), run.json after
every rep, then adb-walk-parse.ps1 -RunDir <run folder>; the exit code is the parser's.
-Flags (batch perfb1toggle; the developer build, Developer mode ON): sets the four developer switches of speed batch 1a
  before the first step. Exactly the four names in this order, each 0 or 1, no space (51 characters); anything else, or
  -Flags with -Calibrate, is a usage error before any adb command. After the pre-flight: am force-stop, logcat -c, ONE start with the
  string extra perfb1flags (the app stores the four preferences and logs one fixed line; they act at the NEXT start), a
  count of that line on the phone (30 s), a 2 s wait, am force-stop, logcat -c, a cold start (am start -W), a count of the app's own
  state line [FLAGS] warmidle=.. sparerearm=.. sparekeep=.. noemptydetail=.. (45 s), ONE filtered log pull
  (android-walk-flags-00.txt), and the state read back from that file is compared with the asked state. Equal: the
  steps run. The state is proven for ONE app process: every coldstart rep must show its own state line (none = stop,
  no-state-line), every other pull and memory phase must come from that process, and a restart inside the run (a tab
  rep reset) ends the run (unproven-process). Different, no stored line in time, no state line, or a failed start / pull: the run STOPS (a reason on the
  console and in walk.log, run.json flags.stop, exit 1), NO step runs and no number row is written. A coldstart rep
  whose pulled log shows a different state line ends the run the same way (that rep is recorded as an error). Without -Flags no
  extra is sent and no extra start is made. run.json always has a flags object (asked, logged, ok); the parser names
  the state in summary.md and exits 4 when any pulled log holds a state line that differs from the asked one; in a
  run whose asked state is not proven or differs the parser writes NO number (every metric row is "no data").
Steps (default order; the walk-steps-2 steps run after the old ones so the old rows keep their meaning):
  coldstart, mem-home, chat-intent, chat-tap, scroll, resume, resume-long, network, mem-end, mem-trim,
  resume-now, resume-3s (60 s in the background, then the chat tap at once / after 3 s; resume = after 2 s),
  chatinfo (tap on the chat header of seed chat k-1), tab-apps, tab-wallet, tab-account (tap on the tab, then
  Chats), history (seed chat k+4, swipes to older until 3 older pages were asked for; with -HistorySeed: see below).
  scroll-image runs only when named in -Steps: it needs imageChatAddress in walk.local.json. imageChatAddress must be
  the address of a dev-seed chat (Spixi/Utils/SDevSeed.cs), never a real contact; scroll-image keeps no screenshot.
  Batch filewalk - five more opt-in steps, only when named in -Steps, run after scroll-image in this order:
  scroll-files, scroll-voice, scroll-photos (per rep: logcat -c, stamp + the fa intent of the chat of fileChatAddress /
    voiceChatAddress / photoChatAddress = the file seed chats Seed 54 / 55 / 56 (t0), chatSettleMs, the chat check, a
    second stamp (stamp2 in run.json) + swipe chatOlder, swipe chatNewer, a wait (at most 4 s) until two shell scroll
    lines more than before stamp2 are in the log (the open writes its own), the log pull, BACK; a failed chat check sends no swipe and no BACK) - viewer (the chat of
    imageChatAddress = Seed 51, 52 or 53 is opened once; per rep: the chat check,
    logcat -c, stamp + tap taps.photoTile (t0), a gate on the app's own lines (shell send viewimage exactly once and
    shell frames-overlay-open, 6 s), the viewer check (screens.viewer), stamp2 + BACK, a wait (at most 4 s) for the
    frames-overlay-close line, the log pull; a failed gate or check sends no more input in that rep, a foreign window
    (the OS chooser of a tap before the thumbnail) gets none and the app is restarted, the next rep opens the chat
    again) - downloads (from Chats: the home check, the tap on
    tabAccount with the tab-account gates, a focus check, ONE swipe swipes.accountDownloads (batch fixb3: the Downloads row is
    below the first screen of the Account hub; the swipe is a fling that ends at the bottom of the hub, so its end does not
    depend on its speed), scrollSettleMs, the check of the scrolled hub (screens.accountScrolled; its PNG is deleted at once
    in a finally, never kept; a failed check sends NO tap), logcat -c, stamp + tap taps.accountDownloads (t0), a gate (shell send
    loaddownloads exactly once and shell frames-subscreen-open, 6 s), the Downloads check (screens.downloads), stamp2 +
    swipe chatNewer FIRST (the list opens at the top), then swipe chatOlder, the wait for two shell scroll lines, the log pull, BACK with the
    frames-subscreen-close gate, the tap on tabChats with its gates; from the tabAccount tap command on, any failure
    restarts the app at once: no second input on Account).
  Every restart of these steps is PROVEN (the app pid read before the rep's first tap, one different pid after, our app
  in front, then a home check whose PNG is deleted; an unread pid = not proven, no screenshot); a
  proven restart sends no recovery BACK, a restart that is not proven stops the run (no further input).
  The local keys are masked like a seed and must equal the address that the script derives for the seed (addressFor of
  Spixi/Utils/SDevSeed.cs): fileChatAddress = Seed 54, voiceChatAddress = Seed 55, photoChatAddress = Seed 56; for viewer
  imageChatAddress must be Seed 51, 52 or 53 (scroll-image keeps its old check). A missing, invalid or other key, or a missing map key
  (taps.photoTile, screens.viewer, screens.downloads: absent until the calibrate run of the operator block; for downloads
  also swipes.accountDownloads and screens.accountScrolled, batch fixb3, absent until the first calibrate of that batch; the gap
  list of downloads names all four: swipe:accountDownloads, screen:accountScrolled, tap:accountDownloads, screen:downloads),
  makes every rep of that step skipped ("no data", exit 2) with no command sent. No PNG of these
  steps is kept: the checks (also those before the input) photograph our app's screen for the probes, then the PNG is
  deleted (in a finally; a sweep at the end of each step and of the run deletes any shot-<step>-*.png left). The only
  picture of the Account hub is the check of the scrolled hub of downloads (screens.accountScrolled), for its probes
  only, deleted at once (DECISIONS #1739 (3) asks for it; it replaces the old rule "never photograph the Account screen").
  The tap on Downloads follows ONE fixed swipe, so it is safe only when the probes of screens.accountScrolled pin the scroll
  position: at least one probe ON the Downloads row (its icon) at the y of taps.accountDownloads, at least one on a row edge,
  and minMatch = the number of probes. The script refuses (a usage error before any adb command) when both keys are set and no
  probe has a y within 60 px of taps.accountDownloads, or minMatch is less than the number of probes. LIMIT: that rule cannot
  see a fling that stops short by a whole row (the rows of the hub repeat, so a one-row offset passes it). Text only, not enforced
  by the script: put ONE more probe on a feature that does not repeat (the end of the hub or its last row). An invalid
  screens.accountScrolled (present, but a bad probe or minMatch) is a usage error before any adb command; only an absent key
  keeps the calibrate picture cal-17s.
  "send" and "live" are not steps (questions for Damir: DECISIONS #1669, #1670).
  Batch photo1a - two more opt-in steps, only when named in -Steps, run after downloads in this order:
  open-seed (needs -SeedIndex: 1 to 8 whole numbers 0..55 = the dev-seed index, 0 = Seed 01, 50 = Seed 51, 55 = Seed 56; a
    comma list, no repeat; anything else is a usage error before any adb command; without -SeedIndex the step is a gap, "no
    data", no input). Per index k: a PROVEN restart (the pid read before, am force-stop, am start -W, one different pid
    after, our app in front, a home check whose PNG is deleted; not proven = the run halts, no further input), the settle of
    that restart (coldStartSettleSec), then ONE cold rep and then -Repeats warm reps; each rep: logcat -c, stamp + the fa
    intent with the address that THIS script derives for index k (Get-DevSeedAddress: never read from a file, never typed;
    walk.local.json gets no new key; masked as <seed-index k>) (t0), chatSettleMs, the chat check (PNG deleted), a wait (at most
    4 s, a count only) for the app's "[P1] chat media" line, the log pull, BACK. A failed rep (from the intent on) restarts
    the app and proves the restart before anything else is sent (fail closed); the next recorded rep of that index then
    follows ONE unrecorded warm-up open (same intent, chat check, BACK; no log pull, no row), so a new process is never
    counted as a warm open; a failed warm-up = the proven restart again and the rest of that index is skipped. A build without the new lines gives the
    old rows only (the new rows say n/a). -Flags cannot be combined with open-seed (every index restarts the app: the
    switch state of the new process would not be proven). The steps keep the AllSteps order whatever the order in
    -Steps: coldstart, mem-home, chat-intent, ..., mem-end, ..., scroll-files, scroll-voice, scroll-photos, viewer,
    downloads, open-seed, mem-photos.
  Batch fixb3 - -HistorySeed <k> (ONE whole number 0..55 = the dev-seed index, as -SeedIndex: 55 = Seed 56, the photo chat with
  100 messages and ONE older page): the step history runs as the step history-seed-kNN (NN = k, two digits) instead of history.
  Usage error before any adb command: with -Flags, with -Calibrate, without history named in -Steps, with a value that is not
  exactly one whole number 0..55 ("5,6", "56", "-1", text). Per rep: a PROVEN restart first (the pid read before, am force-stop,
  am start -W, one different pid after, our app in front, a home check whose PNG is deleted; not proven = the run halts, no
  further input), logcat -c, the fa intent with the address that THIS script derives for k (Get-DevSeedAddress: never read from
  a file, never typed; masked as <seed-index k>), chatSettleMs, the chat check, then swipes historyOlder until ONE page request
  is counted (the count of "shell send loadmore" lines) or historyMaxSwipes (t0 = the first swipe, as history), the settle, the
  chat check, the log pull, BACK. No page request after historyMaxSwipes = the rep is "no data" with a note (a chat with no older
  page cannot measure it). run.json gets the integer historySeed; the parser gives history-seed-kNN the rows of history, with
  the page rows for the first page (older pages loaded, first swipe -> 1st page). Without -HistorySeed history and every old
  step send the same commands and give a byte-identical summary.csv.
  mem-photos (the app + renderer PSS, the shape of mem-end, files meminfo-photos-app.txt / -renderer.txt): runs LAST of the
  photo1a steps (only the opt-in coldstart-watch of batch walktools2 comes after it).
  New steps take a screenshot before the input too (shot-<step>-NN-pre.png): no input when that check fails
  (except resume-now, resume-3s and scroll-image: a focus check only, as the old resume). A pre-check PNG that fails is
  deleted. The tab steps wait for the app's own frames log lines (a count only): the first tab tap is gated by the
  pre-check; the Chats tap by the tab's frames line (and for Account the SettingsPage line); the screenshot by the Chats
  frames line (and for Account the SettingsPage close line). It is taken on Chats only and is deleted when its home
  check fails: Wallet and Account data stay out of files. A tab rep that fails after its tab tap, or whose home check
  fails, restarts the app (force-stop, am start -W: a cold start lands on Chats) so no later step meets Wallet or
  Account; the same restart follows a failed cal-11. resume-now and resume-3s also delete a chat PNG that fails its check.
-Calibrate: pre-flight, device.txt, cal-*.png, tries.txt (renderer lookup), calibrate.json (no numbers); exit 0.
            It also tries each tap point of the new steps once (cal-08..13; no screenshot on Apps, Wallet, Account;
            cal-11 and cal-12 use the same frames-line gates and screen checks; a cal-11, cal-12 or cal-13 PNG that is not
            the expected screen is deleted; when cal-11 failed or was not confirmed, cal-12..13 are skipped).
            Batch filewalk (nothing at all after a failed cal-11): cal-14 (the image chat, no tap, so the photoTile
            point can be read; deleted when it is not the chat screen) whenever imageChatAddress is an image seed and
            screens.chat exists; only with taps.photoTile: cal-15 (the viewer with a dev-seed photo, only after its gate
            passed; a failed gate sends no BACK), then cal-16 (home); with tabAccount and tabChats (batch fixb3: no
            longer only with taps.accountDownloads): cal-17a (a fresh home check right before the tabAccount tap), cal-17s
            (below), cal-17 (the Downloads list, only after its gate passed; no PNG of the Account hub but cal-17s; it shows
            the newest downloads: take it right after "Remove the seed, then Seed"), cal-18 (home). A cal-15 or cal-17 PNG is kept while its screen is not
            calibrated and deleted when it fails its probes; a failure after an Account tap, or a foreign window after
            the photo tap, restarts the app and the restart is proven (not proven: no further input).
            Batch fixb3: the Downloads steps need no taps.accountDownloads to start: after cal-17a and the tabAccount tap (and its
            gates) ONE swipe (swipes.accountDownloads of the map when valid, else the fixed calibrate default
            $script:CalHubSwipe = input swipe 540 2000 540 400 150, printed in calibrate.json and walk.log: a fling over 1600 px
            that ends at the bottom of a hub about 1300 CSS px tall), scrollSettleMs, cal-17s (the scrolled hub: the one Account
            picture the calibrate keeps, ONLY while screens.accountScrolled is not set; once that key is set cal-17s is deleted at
            once, after a pass ("confirmed, not kept") and after a fail). ONLY when screens.accountScrolled passes AND
            taps.accountDownloads is set: the tap, cal-17 and cal-18 as above; otherwise the way back without the tap (tabChats, the
            two frames lines, cal-18). A failure after the Account tap restarts the app, proven. So the FIRST calibrate gives the
            keys to read from cal-17s (taps.accountDownloads, screens.accountScrolled, and the swipe if the default is changed) and a
            SECOND calibrate (the proof run) gives screens.downloads (cal-17); the second calibrate keeps no cal-17s once the
            screen key is set (to read the Downloads point again, make a calibrate run with screens.accountScrolled removed from
            a52s.json, or use the picture of the first calibrate). The probes of screens.accountScrolled must pin the scroll
            position, because the tap follows ONE fixed swipe: at least one probe ON the Downloads row (its icon) at the y of
            taps.accountDownloads, at least one on a row edge, and minMatch = the number of probes (the script refuses a map with
            both keys set where no probe is within 60 px of that y or minMatch is lower, before any adb command). That rule cannot
            see a fling that stops short by a whole row (the rows repeat): also put ONE probe on a feature that does not repeat, the
            end of the hub or its last row (text only, not enforced). Once screens.accountScrolled is set, cal-17s is deleted even
            after an error (a finally; the sweep of the run deletes it too); only an absent key keeps it.
Batch walktools (item 2) - the screen map has a second form, ONLY for screens.chat and screens.viewer. A screen of a52s.json is
  EITHER { "probes": [ {x, y, rgb, tol}, ... ], "minMatch": n }   (today's form, every screen; unchanged)
  OR     { "sets": [ { "name": "light" | "dark", "probes": [ ... ], "minMatch": n }, ... ] }   (chat and viewer only)
  The chat and the viewer are drawn with the chat appearance (the colour of the sent bubble, the ground) and in a light or a dark
  theme, so one list of probes cannot fit every appearance: put the probes on the parts that do NOT follow the appearance (the pill
  of the composer, the top bar, the close button of the viewer) and give one set per theme. 1 or 2 sets (the names are unique and one
  of light, dark); every set follows the rules of the old form (1 to 16 probes, each with x, y, rgb "#RRGGBB" and tol 0..255, on the
  screen, not the placeholder, minMatch 1..the number of ITS probes). A key that holds both forms (sets and probes or minMatch) is
  invalid (the screen is a gap: "no data"); sets on any other screen is a usage error before any adb command (accountScrolled keeps
  its own rule and its own old form); "sets" must be a list (null or an object is invalid: "screens.<name>.sets must be a list of 1 or 2
  sets"). A screen passes when AT LEAST ONE set passes. The calibrate names the set that passed in calibrate.json (probes: "ok (set
  light)", sets: one line per set with its counts, probeDetail: every probe with the set it belongs to); the rep notes of a walk do NOT
  name the passing set (a rep note is cut at 120 characters), and when none passes the note is "no set matches: light 2/4 (4), dark
  0/4 (4)" (every set: probes matched / probes in the set, then its minMatch in brackets; a pre-check says "<screen> check failed: light 2/4
  (4), dark 0/4 (4)"). Example, the chat: { "sets": [ { "name": "light", "probes": [ pill, pill, pill, Aa ], "minMatch": 4 }, { "name":
  "dark", "probes": [ pill, pill, pill, Aa ], "minMatch": 4 } ] }. The chat set holds THREE probes inside the pill of the
  composer AND ONE probe on the "Aa" glyph of the message field: the glyph is a chat-only chrome feature, the pill alone is a white strip
  that a settings or Downloads card could match. The viewer is calibrated only AFTER the chat check passes (cal-14 must confirm the chat,
  then cal-15 taps the photo), so the chat sets must be in the map BEFORE the calibrate that reads the viewer. No new step, no new adb
  command, no typed input: only the way a PNG is judged changes. The values of the sets are filled by ONE calibrate run of the operator
  block (read the pixels from cal-14 / cal-15 in each theme), never by hand from a guess.
  Batch walktools2 (item 3): screens.home may take the sets form too (since then: screens.home, screens.chat and screens.viewer; sets
  on any other screen is still a usage error before any adb command, "only screens.home, screens.chat and screens.viewer may use
  sets"). The rules of a set are the same; a home check passes when one set passes (light = the probes of the old form, dark = the
  values of the dark home). Every reader of screens.home takes both forms (the coldstart check, the tab steps, the proven restarts,
  the calibrate shots that expect home); a home in the old form keeps its behaviour and its notes byte for byte. The calibrate names
  the set that passed in the probes entry of each home shot ("ok (set light)") and adds one note when home holds sets.
Batch walktools2 (item 2) - the step coldstart-watch: opt-in (never in the default list), only when named in -Steps; it runs after
  every other step. Usage error before any adb command: with -Calibrate, with -Flags (every rep restarts the app). -Repeats 1..50.
  Per rep: am force-stop, coldStartIdleSec, logcat -c, the stamp + am start -W (t0), pidof at once (the pid P: exactly one pid of
  digits), a FIXED wait of $script:WatchWaitSec = 10 s (a script constant, run.json coldstartWatch.waitSec), the stamp + pidof (stamp2),
  the focus check (Test-AppFront). The start is PROVEN when exactly one pid is there after the wait and it is P AND our app is in
  front. A start that is NOT proven keeps its evidence BEFORE any later command that can clear a buffer (the next rep's logcat -c):
  (1) the system events by ONE new command shape, matched as a whole string:
      logcat -d -b events -v threadtime | grep -o -E '<the fixed pattern $script:WatchEventRe>' > /data/local/tmp/adbwalk-log.txt
      pulled to android-walk-coldstart-watch-NN-events.txt, then rm -f. grep -o keeps ONLY the line's time, the pid / tid columns, the
      priority letter, the tag and the numeric fields of am_proc_start, am_proc_died, am_kill, am_crash, am_anr, am_wtf of the pinned
      package (the numeric fields before it and the numeric fields right after it) and the numeric fields of killinfo: no message, no
      kill reason, no exception text and no other package name leaves the phone. logcat -c does not clear the events buffer: the
      parser counts an event only when its own time is at or after the rep's t0 (and at most 60 s after stamp2).
  (2) the app log of the pid P by the existing filtered pull (Get-LogPullCmd P, the emitter shapes of the log filter below), pulled to
      android-walk-coldstart-watch-NN.txt; when no single pid was read right after the start there is no app log pull.
  No screenshot, no tap, no key in this step. A failed evidence pull (or a failed stamp / am start / pidof) makes the rep an error:
  the parser says "no data" (exit 2). A pidof answer counts only with no timeout, no stderr text and exit 0 with pids of digits or
  exit 1 with no output; the first pidof is read once more when it cannot be read (#46 r1 F-1). Everything after the start is in a
  try / finally: an error there (an IO error of walk.log, Ctrl+C in the wait) still saves the evidence once before the error goes on
  (F-4; a second Ctrl+C, a killed process or a walk.log that stays broken can still lose it). run.json: the rep's watch object (pid,
  pidsAtStart, pidsAfter, pidInAfter, samePid, front, proven, eventsPull, events, logPull). The parser rows: starts, in front after <n> s, ends with no kill, ends with a kill, not in front, process alive;
  one facts line per start that was not proven in summary.md (numbers and fixed words only, never a raw line). Time: t0 / stamp2 come
  from the phone's date +%m-%dT%H:%M:%S.%N and the events from the threadtime stamp of logcat, both the phone's local clock and both
  without a year; the parser puts t0 into a year by the parse time and each event within 180 days of t0, so a run over New Year
  keeps its order; an event dated more than 180 days before t0 would land a year later, past the 60 s bound, and is not counted. A
  phone clock that is set (NTP, by hand) between t0 and the events can move an event out of or into the window.
Batch memtour - the step mem-tour: opt-in (never in the default list), only when named in -Steps; it runs after mem-photos and before
  coldstart-watch. ONE tour per run (-Repeats does not change it). Usage error before any adb command: with -Calibrate; with mem-tour in
  -Steps, a timing key of the tour that is PRESENT but not a whole number in its range (memTourSettleSec 0..900, memTourReadGapSec 0..60,
  memTourTrimSec 0..300, memTourBackgroundSec 0..900, memTourOpens 1..50 (at most the 50 text seed chats), memTourViewerOpens 1..20,
  memTourTopSwipes 0..40). An ABSENT key, a missing screen (home, chat, viewer), the photo tap (taps.memPhotoTile when the key is present,
  else taps.photoTile; run.json memTour.tap names the one used), swipes.historyOlder or timing.historyMaxSwipes 0 make the step a gap:
  memTour.status skipped, every state skipped ("no data"), no command sent. It combines with -Flags: the restart of s0 makes a new
  process, the s0 pull must hold its own switch state line equal to the asked state (none = stop no-state-line, another = stop
  state-differs), and that pid becomes the proven process; every later read and pull must be of it (else stop unproven-process).
  Seven states in a fixed order; each state: logcat -c at its start, its action, its settle, 3 reads memTourReadGapSec apart (Find-Renderer,
  dumpsys meminfo of the app pid and of the renderer when it is CONFIRMED; files meminfo-tour-<state>-<1|2|3>-app.txt / -renderer.txt), then
  its filtered log pull android-walk-mem-tour-<state>.txt. A read or a pull whose app pid is not the tour pid ENDS the tour.
    s0  the PROVEN restart (the pid read before = exactly one, am force-stop, am start -W, coldStartSettleSec, exactly one different pid
        after, our app in front, a home check whose PNG is deleted; not proven = the tour stops and the run sends no further input), then
        the door am start -n <comp> --es memtag s0 --es gc 1 (the dev build logs one [P1] mem line and runs a forced collection),
        memTourSettleSec, the reads, the pull.
    s1  memTourOpens times: the fa intent of the text seed chat of index k = 0, 1, ... (the address THIS script derives, Get-DevSeedAddress;
        masked as <seed-index k>), chatSettleMs, the chat check (PNG deleted), BACK, backSettleMs; a failed check sends no BACK at the check
        and recovers by Invoke-EnsureHome (one recovery BACK, focus-guarded, only when our app is in front; else am start -W); the opens
        whose check passed are counted (memTour.s1 asked / opened); memQuietSec; --es memtag s1; the reads.
    s2  the fa intent of Seed 56 (index 55), chatSettleMs, the chat check, a wait (at most 4 s) for the [P1] chat media line, the pull
        android-walk-mem-tour-s2-open.txt; readRows = rows= of its last [P1] chat read line, mediaThumbs = thumbs= of its last [P1] chat
        media line (absent line = absent field). Gate 1: both present and > 0, else NO swipe and NO tap (gate empty). Then swipes
        historyOlder (historySwipeMs apart) until ONE page request is counted (the shell send loadmore lines) or historyMaxSwipes (none =
        gate nopage, no tap), then memTourTopSwipes more swipes; then memTourViewerOpens times: the chat check, the counts of the viewer
        lines, the photo tap, the gate viewimage = one more and frames-overlay-open at least one more than before the tap, the viewer check
        (screens.viewer, PNG deleted), BACK, backSettleMs, a bounded wait (4 s) for one more frames-overlay-close line. Gate 2: the first
        failed open stops the taps (gate viewer); a foreign window after a tap gets no input: the app is restarted and the restart proven
        (Invoke-FileReset; not proven = the run halts) and the tour ENDS (status stopped; with -Flags the run stops unproven-process). Then
        home: the chat check (a failed one with our app in front: ONE BACK and the chat check again), BACK, the home check; memQuietSec;
        --es memtag s2; the reads. Seed 56 has 100 messages and ONE older page, so ONE page request is the rule.
    s3  the home check, am send-trim-memory <pkg> RUNNING_LOW (the existing shape), --es memtag s3, memTourTrimSec, the reads.
    s4  the focus check, input keyevent 3 (HOME), memTourBackgroundSec, the reads (s4); then ONLY on POSITIVE proof that a window of
        another app is in front (Get-MemTourFocus: the focus command exits 0 in time, the lines that are exactly mCurrentFocus=null (a
        display with no focus) are skipped, at least one line is left, and every line left is a well-formed Window{<hex> u<n> <pkg>/<cls>}
        of another package): am send-trim-memory <pkg> HIDDEN; when the trim succeeded (exit 0, no Exception or Error text) s4t is ok,
        memTourTrimSec, the reads (s4t, no logcat -c, no dev tag of its own). Our app in front, a focus that cannot be proven or a failed
        or refused trim = s4t is error with no reads (no trim is sent when the focus is not proven), and the tour goes on; the s4t note
        names the cause by ONE fixed word, "could not be proven (<word>)": timeout, exit (a non-zero exit), shape (a line of any other
        shape: the shade, a window without a package), noline (no line but null lines); never text from the phone. Then the return
        am start -n <comp> --es memtag s4 (an am answer "brought to the front" is not a failure: MainActivity is SingleInstance, and the
        s4 dev line in the s4 pull shows whether the extra arrived), the focus check (at most 5 s), the s4 pull (it holds the s4 and the
        s4t lines; both states name it).
    s5  the home check, am start -n <comp> --es memtag s5 --es gc 1, memTourTrimSec, the reads, the pull. The app stays on Chats.
  Any other failure in a state (a failed command, a failed check where no recovery is defined, a pid change, an app dumpsys meminfo read
  that gives no MEMINFO) makes that state error and ENDS the tour: the later states are skipped and the phone is left as the old steps leave it (Invoke-EnsureHome). run.json memTour
  (only in a run whose tour started): status ok | error | skipped | stopped, note, pid (the tour pid), tap, states (s0, s1, s2, s3, s4, s4t,
  s5: state, status, note, log, reads [ n, appPid, appFile, rendererPid, rendererFile ]), s1 { asked, opened }, s2 { openLog, readRows,
  mediaThumbs, pageRequests, swipes, viewerAsked, viewerOpened, gate }; a value that was not read is absent, never 0. No PNG is kept
  (shot-mem-tour-*.png are deleted at once and swept). It sends the two memtag shapes (gc 1 only with s0 and s5) and the HIDDEN trim, and
  no other new command. Left changed on the phone: the app was force-stopped and cold-started once; two forced collections ran; the
  trim levels RUNNING_LOW and HIDDEN were sent; the dev build's 60 s [P1] mem tick line runs for the rest of that app process (until
  the next force-stop); the text seed chats 1..memTourOpens and Seed 56 were opened (their unread state changes), its photo viewer up
  to memTourViewerOpens times.
Batch walkauto - the automatic cards (-Plan, -SelfTest): the script sets rows of the Developer card "Release flags (a change acts after a
  restart)" of the dev build and proves each state by the app's own state lines. Developer mode must be ON (set by hand), the app language
  English (the script looks for the English texts) and Do not disturb ON (in mode auto the pre-flight STOPS, exit 1 before any input, when
  zen_mode is 0 or cannot be read: a notification can take a tap; it is read again at the start of each card: 0 = that card fails "Do not
  disturb is off", a failed, timed-out or unknown read = "the Do not disturb state could not be read", and the run stops). Mode auto: no step, no run.json, no parser. Usage error (exit 1,
  one line, before any adb command): -Plan with -SelfTest; either with -Calibrate, -Flags, -Steps, -SeedIndex, -HistorySeed,
  -KillRenderer, -Apk or -Repeats; -KeepUiRead without one of them; any fault of the plan; a
  gap in a map key the cards use (taps.tabAccount, swipes.chatOlder, swipes.chatNewer, screens.home; taps.chatRow1 and screens.chat when
  a card needs a chat). -Serial is allowed.
  The plan file (at most 64 KB, UTF-8, read by a strict JSON reader: a duplicate key is refused): { "schema": 1, "batch": "<a-z0-9, 2 to
  24>", "cards": [ { "id": "<A-Z, then A-Z 0-9 -, at most 24>", "rows": { "<row>": 0 | 1, ... }, "expect": [ "<state line>", ... ] } ] }
  with exactly these keys, 1 to 20 cards, unique ids. A row is a name of $script:AutoRows (the 20 rows of the card); its value is the
  JSON number 0 or 1 (not "0", not true, not 0.0). An expect line (1 to 11 per card) is exactly one state line of $script:AutoShapes with
  0 or 1 in each field, each state line at most once per card; every row of rows has its state line in expect with the same value. The
  plan is data: no coordinate, no shell text, no navigation text, no step name. -SelfTest runs the built-in plan "selftest": ST-OFF
  (v1hints 0, expect [FLAGS] v1hints=0) and ST-ON (v1hints 1, expect [FLAGS] v1hints=1); its RESULT is PASS only when both cards pass and
  no row differs from the start.
  One card: (1) a PROVEN restart (the pid before; none is allowed only before the first proven restart of the run; am force-stop,
  logcat -c, am start -W, coldStartSettleSec, exactly one different pid after, our app in front, a home check whose PNG is deleted; not
  proven = the card fails and the run sends no further input); (2) the triggers of the card's state lines: chat = the focus check, the tap
  taps.chatRow1, chatSettleMs, the chat check (PNG deleted), BACK, backSettleMs, the home check; background = the focus check (our app in
  front, else no key), input keyevent 3 (HOME),
  3 s, am start -n <comp>, our app in front within 5 s, the home check; always the Account tab (the focus check, the tap taps.tabAccount,
  one more frames-tab-account line and one more SettingsPage line within 3 x tabSettleMs); then a count poll per trigger (15 s, a count
  only); (3) the Developer page: a screen read of the Account hub (the hub is there when a node's text or content-desc STARTS WITH "How
  to use Spixi", the exact text included, no space needed: it is only looked for, never tapped (on the phone each hub row is ONE leaf
  Button whose text is the label and its sub-line); the entry and the page box are searched only inside the WebView of the hub marker,
  the rows and their page box only inside the WebView of the card title (another WebView of the dump is never searched; hub markers, or
  card titles, in more than one WebView = the card fails: the Account hub / the Developer page is ambiguous; the entry is only a
  clickable android.widget.Button with the whole text "Developer", the hub row's own Button);
  absent = the card fails; the entry is a node whose WHOLE text or content-desc is "Developer" (that row has no sub-line); absent = the
  run STOPS with one line: Developer mode is off (or the app language is not English: the script looks for the English texts), turn it on
  by hand, this script never does the 10 taps; two such nodes that are not nested = the card fails, ambiguous), the entry scrolled into
  the page box and tapped at its centre, screen reads (at most 3, 3 s apart) until the page title "Developer", the
  card title and a Switch node with exactly the label of every row of the card are there (else the card fails and no row is tapped);
  (4) the state pull a of the restart pid (another pid = the card fails) to android-walk-auto-<id>-a.txt; each state line is re-built from
  its digits, the last line of each state line counts, a state line of the card that is missing fails the card, the start state of each
  row is the first value read in the run; (5) a tap ONLY on each row of rows whose logged value differs from the wanted one (each tap after
  a fresh screen read; the row scrolled into the page box, its old state kept, the row marked "not proven", the provisional results.md
  written (a run-folder file that cannot be written = the card fails with NO tap), the focus checked (a foreign window: the old state back,
  no tap) and the tap at the centre of its Switch node AT ONCE, 1500 ms after it); (6) the screenshot shot-auto-<id>.png of the
  Developer page (its own sequence: the focus check, umask 077; rm -f of the phone shot file; screencap to it, the focus check (a foreign
  window: the phone file removed, NO pull, screenshot none), the pull, rm -f, the focus check again; a PNG that is not verified is
  deleted in a finally); (7) when a row
  was tapped: a proven restart, the triggers, the state pull b (android-walk-auto-<id>-b.txt); without a tap the pull a is the proof; (8)
  Pass only when every expect line equals the re-built last line of its state line in the
  proof pull; no second try. A Fail stops the run (the later cards are Not run). The last action of a run that is not halted: am
  force-stop, am start -W (the app on Chats).
  The screen read: the focus check, ONE command umask 077; rm -f /data/local/tmp/adbwalk-ui.xml; uiautomator dump
  /data/local/tmp/adbwalk-ui.xml (the phone file is mode 0600, and a stale file can never be pulled as a new read), the focus check again
  (a foreign window: the phone file is removed, nothing is pulled, the card fails), the pull to ui-NN.xml in the run folder, rm -f of the
  phone file; the XML is read with DTD processing prohibited, no resolver, at most 8 MB; a node of another package refuses the whole read;
  only class, bounds, scrollable, clickable and the text / content-desc that equal a navigation text or a row label are kept in memory (a
  text that starts with "How to use Spixi" is kept as the fixed word "How to use Spixi" alone, never the rest of the node text); the
  local file is deleted at once, in a finally that starts before the pull (kept only with -KeepUiRead, a debug switch, and only a read that
  was parsed: the raw read then holds the text of the page, the Account hub data and the app log of the Developer page; the run says so in
  one WARNING line at its start, writes the marker keep-ui.txt into its run folder and gives the count of the kept files at its end). A
  killed window (not Ctrl+C) between the pull of a read and its delete can leave one ui-NN.xml in that run folder: at its start an auto
  run deletes, in the older run folders of its kind in the adbwalk folder (auto-<stamp> of a device run, hook-auto-<stamp> of a hook run),
  the ui-[0-9]{2,4}.xml direct children of a folder that holds no keep-ui.txt and the shot-autochk-[0-9]{2,4}.png direct children of
  every such folder; a folder or file that is a link is skipped; nothing else is touched. A read with no node below the WebView is read again
  after 3 s (at most 3 reads). The page box = the scrollable node with the largest area; a node is in view when it is at least 40 x 40 px,
  wholly inside the box, its top at least 150 px below the top of the box (the band where a heads-up notification can sit), its centre (the
  tap point) not above the floor y = 450 px of the screen whatever the box (a One UI heads-up), and its centre is not covered by another
  scroller; a node above the box, in that band or with its centre above the floor gets swipes.chatOlder (the swipe brings it lower), any
  other swipes.chatNewer; every auto swipe is input swipe x y1 x y2 ms with x = the page box left + 20 and y1, y2, ms of that swipe in the
  map (a y1 or y2 outside the page box, in its band or above the floor = the card fails: the swipe of the map is outside the page box);
  then scrollSettleMs, a new read, at most 12 swipes per node; two swipes in a row that do not move the page = the card fails at once (row
  not reachable by scrolling); a swipe did not move the page when the node has a positive height and the same bounds, or, for a node
  clamped to zero height, when every labelled Switch node with a positive height inside the box has the same bounds as before (no such
  node: it counts as a move).
  Output: Claude outputs\adbwalk\auto-<yyyyMMdd-HHmm>\ (hook: hook-auto-...): walk.log, results.md, shot-auto-<id>.png (KEPT: it shows
  the Developer page with its log box; it stays on the PC), android-walk-auto-<id>-a.txt / -b.txt (the state lines only), ui-NN.xml only
  with -KeepUiRead; the home and chat checks photograph to shot-autochk-NN.png (a name no card id can make), deleted at once and swept.
  The copy of results.md: <the folder above the repo>\Claude outputs\_transfer\<batch>-auto-results.md, written only when that Claude
  outputs folder exists (else one note line: no transfer copy) (hook run: <adbwalk folder>\_transfer-hook\); after the lock and before the
  pre-flight an existing FILE of that name is deleted (a failed delete = exit 1 with one line), so a run that ends before the cards
  leaves no results file for its batch; a temp file of the same name + .tmp can exist only while a write runs or after a killed one: the
  next run of the batch deletes it the same way. A row tap needs the provisional results.md AND, when the transfer base folder exists, its
  copy written (each with one retry after 300 ms); when neither the run-folder file nor the copy got the FINAL text the exit is 1. The script writes ONLY <batch>-auto-results.md into the transfer folder; the command of the walk
  page tees the console (its masked lines) into _transfer\<batch>-auto-console.txt, a file this script never deletes (Tee-Object holds it
  open). A PROVISIONAL results.md and copy (RESULT: FAIL (the run did not finish: <n> of <m> cards passed so far)) are written before and
  after each row tap, after each state pull and after a card passes, so a killed run still names the rows it changed; the end of the run
  overwrites them; on a stop path the finally writes the results BEFORE the phone restore. The final results.md and the copy are written
  through a temp file and a move (the run-folder file with one retry; the copy whatever that result), then the console lines; a failed
  phone restore after them appends ONE line to both: "RESTORE FAILED: the phone is still changed (stay_on / Wi-Fi); the next run
  applies restore-pending.json first." results.md: the card lines (Pass with the proof lines, Fail with the reason, the
  wanted and the logged lines - "logged (pull a, before the tap)" when the card tapped a row and its proof pull b is missing -, Not run),
  "stopped at" = the first card that did not pass (Fail or Not run), the fixed line "The screenshots shot-auto-*.png show the
  app log of the Developer page: they stay on this PC.", the rows that now differ from the start state (and the rows tapped but not
  proven), a WARNING line when a safety row (securepass, mediagate, safeappid, safestorage, safepick, nativeconfirm, historylock,
  winappmarker) ends at 0 or not proven, the RESULT line; the plan file name only when it matches [A-Za-z0-9._-]{1,80}, else the fixed
  words "(a plan file)"; the same screenshot, rows, WARNING and RESULT lines on the console, on every stop path. Exit: 0 = RESULT PASS,
  5 = a card failed or did not run, 1 = usage, driver failure, lock, pre-flight. Left changed on the phone: the rows the plan sets STAY
  changed (the next start of the app, by any means, runs with them; the self-test ends with v1hints ON); the app was force-stopped and
  cold-started at least twice per card that taps a row; the first chat of the list was opened when a card needs a chat (its unread state
  changes); the app was sent to the background when a card needs the memory line; the Account hub and the Developer page were opened;
  each screen read connects the UI automation service for a moment (accessibility services pause during a dump).
Inputs: a52s.json next to this script (timing, taps, swipes, screen probes or, for chat and viewer, probe sets; the package is pinned below);
        <repo>\Claude outputs\adbwalk\walk.local.json (optional, never in git): { "seedAddresses": [...],
        "imageChatAddress": "...", "fileChatAddress": "...", "voiceChatAddress": "...", "photoChatAddress": "..."
        (each optional) }; all are masked in everything the script writes.
Output: <repo>\Claude outputs\adbwalk\<yyyyMMdd-HHmm>\ (walk) or calibrate-<yyyyMMdd-HHmm>\.
Exit:   0 ok - 1 driver failure (bad arguments, pre-flight, crash, a -Flags stop) - else the parser's code (2 no data,
        3 no run.json, 4 the switch state in a pulled log differs from the one asked with -Flags).

Safety rules (Assert-AdbCommand is an allowlist of every command shape this script can send):
- the only app this tool may drive is the pinned package com.ixilabs.spixi.dev (a52s.json must say the same)
- the pre-flight checks the phone model (getprop ro.product.model) against a52s.json device.model (SM-A528B) before any input: a phone of
  another model is refused (every mode, the automatic cards too)
- never uninstall, pm clear, root, reboot, rm -r, input text (no PIN or password is ever typed)
- install only with "install -r", and only an APK whose file name starts with the pinned package id
- phone files only /data/local/tmp/adbwalk-shot.png, /data/local/tmp/adbwalk-log.txt, /data/local/tmp/adbwalk-raw.txt,
  /data/local/tmp/adbwalk-cand.txt and /data/local/tmp/adbwalk-ui.xml (batch walkauto: the screen read) (rm -f only these five). The raw
  and candidate files hold unfiltered app lines on the phone only, are
  mode 0600 (umask 077), are never pulled, and are removed by the tour pull command itself, by its EXIT trap, on every fail path, in the
  pre-flight and in the finally (Restore-Phone)
- input events (tap, swipe, BACK) and screencap are sent only when our activity has the focus, checked in a
  separate adb call just before (a window that takes the focus in that gap can still receive one event).
  All other commands (am, svc, settings, logcat, dumpsys, kill of the confirmed renderer, HOME, the wake key)
  do not depend on the focus. After a screencap the focus is read again; a foreign result deletes the PNG.
- coldstart-watch: the events buffer is cut ON THE PHONE by grep -o to times, pids, the six am_* tags of the pinned package with
  their numeric fields, and the numeric fields of killinfo (one exact command string; see the step above)
- mem-tour: the memtag intent has exactly the shapes am start -n <comp> --es memtag s<0-5> and the same with --es gc 1 (the script sends gc 1
  only with s0 and s5); the trim am send-trim-memory <pkg> HIDDEN is sent only after Get-MemTourFocus PROVED a window of another package in
  front (any other answer of it = no trim; RUNNING_LOW stays the only trim sent in the foreground); no other trim level is allowed
- the log pull is filtered ON THE PHONE by the app pid, the Core log stamp and the app's own token grammar
  ([P1] / [CDPERF] lines, "Starting Spixi", "Network client connected to <host:port>", "Received Hello: ...", and the
  ONE exact state line "[FLAGS] warmidle=<0|1> sparerearm=<0|1> sparekeep=<0|1> noemptydetail=<0|1>": no other
  [FLAGS] line passes).
  Contact addresses and other Core lines do not match; tokens of [a-z0-9_.=-] could in theory still carry
  lower-case text, and the connect line carries the node host:port.
- Batch tourfix: every pull of mem-tour sends ONE exact command (Get-TourPullCmd, matched by exact string equality) in three stages:
  logcat of the app pid to the phone file /data/local/tmp/adbwalk-raw.txt, the fixed-string prefilter (grep -F of the six literals that
  every branch of the filter needs) to /data/local/tmp/adbwalk-cand.txt, then the same filter as grep -a -E to adbwalk-log.txt. Both
  greps read a file and run with -a (toybox grep checks the first 256 bytes of a file it can seek and, for a NUL or a bad UTF-8 byte,
  prints "Binary file <name> matches" in place of each matching line; -a turns that check off; a grep without -a exits 2). Each stage
  runs under the phone's own timeout -s 9 <memTourPullSec> as sh -c 'sleep 0.05; exec "$0" "$@"' <command> (so toybox timeout reports
  the stage's own exit code); the command starts with umask 077 and the traps that remove the raw and candidate files at its exit and
  on SIGHUP or SIGPIPE; the local limit is 3 x memTourPullSec + 20 s; the one answer line (three exit codes, two line counts, the phone
  clock) is checked, also for consistency, and any other answer ends the tour with one FAILED line and the three phone files removed;
  after the pull every pulled line must pass the filter's pattern on the PC too (else the local file is removed and the tour ends). The
  raw and candidate files are removed inside the command, by its trap, in the pre-flight and in the finally (rm -f of exactly these two
  names) and are never pulled.
  s1 pulls a part after every memTourPartOpens opens and s2 after every memTourPartViewer viewer opens
  (android-walk-mem-tour-<state>-p<k>.txt, then logcat -c). What leaves the phone: only lines that the filter passes.
- a notification of another app does not take the focus and can appear in a screenshot: run.json records
  device.dnd (Do not disturb) and the script warns when it is off or unknown; in mode auto (-Plan, -SelfTest) the pre-flight STOPS
  instead (exit 1 before any input), because such a notification can take a tap
- the only "settings put" restores stay_on_while_plugged_in to the value read at the start
- Batch walkauto, the screen read: ONE phone file /data/local/tmp/adbwalk-ui.xml (umask 077; rm -f of it; uiautomator dump to it, as one
  command: mode 0600 and never a stale read; its pull to ui-NN.xml of the run folder only, rm -f after every read, in the pre-flight and
  in the finally of an auto run); the focus is checked before and after the dump (a
  foreign window: no pull, the phone file removed); any node of another package refuses the read; the local file is deleted at once
  unless -KeepUiRead; no text of a node is written to a file or the console except the fixed navigation texts and the row labels
- Batch walkauto, the navigation: the script looks for and taps ONLY the three fixed texts of $script:AutoNav ("How to use Spixi" is
  only looked for; "Developer" is tapped on the Account hub; the card title is only looked for) and the Switch node of a row named in the
  card's rows; every other tap is taps.chatRow1 or taps.tabAccount; no text of a plan is ever tapped or searched, no text is typed
- Batch walkauto, the state pull: logcat -d --pid=<the proven pid> -v threadtime -s DOTNET:I | grep -E '<$script:AutoRe>' to the phone log
  file, one exact command (Get-AutoPullCmd, matched by exact string equality); the filter passes only the Core stamp and the 11 state lines
  of fixed words with 0 or 1 in each field; every pulled line must pass it on the PC too (else the file is deleted and the card fails)
- Batch walkauto: Developer mode off (no Developer entry on the Account hub) = the run stops with one line; the script never does the
  10 taps that turn Developer mode on
- Batch walkauto, the tap band: a node is tapped only when its top is at least 150 px below the top of the page box and its tap point is
  not above y = 450 px of the screen (a heads-up notification sits there and does not take the focus); no swipe point lies there either;
  the screenshot of the Developer page has its own command umask 077; rm -f /data/local/tmp/adbwalk-shot.png; screencap -p
  /data/local/tmp/adbwalk-shot.png (mode 0600 on the phone, never an old file)
- finally: stay_on restored; Wi-Fi re-enabled when this run turned it off (the network step only runs when
  Wi-Fi was enabled at its start and adb is on USB, so the restore target is always "enabled"); the phone
  files are removed with rm -f (the four of every mode, and the fifth, the ui file, in an auto run; the result is not checked); the lock
  removed. The pending restore is kept in restore-pending.json (it holds an unsalted,
  truncated SHA-256 of the serial, not the serial itself) until it succeeded; the next run on THAT phone applies it first (closing the
  window skips the finally block). Hook runs use their own .lock.hook, restore-pending.hook.json and
  adb-walk-refused.hook.log.
- left changed on the phone after a run: the dev app stays running in front with the keyguard dismissed (it
  was force-stopped and cold-started when the coldstart step or -Calibrate ran); the tabs Apps, Wallet and
  Account were opened when a tab step ran; the dev-seed chats were opened (their unread state changes); logcat buffer size 16M until reboot and a cleared
  log buffer; with mem-tour see its paragraph above (a cold start, two forced collections, the trims, the dev tick line for the rest of
  that process); with -Apk the build is replaced; with -KillRenderer the renderer may be killed; with -Flags the four
  developer preferences of the dev app are changed and STAY changed after the run (the next start of the app, by any
  means, runs with them), and the app was force-stopped twice and cold-started twice before the first step.
- no seed address and no serial in the files the SCRIPT writes (walk.log, run.json, calibrate.json, device.txt,
  tries.txt) and on the console (masked as <seed k> (list position) / <seed-index k> (open-seed, dev-seed index) / <serial>, "seed k" / "seed-index k" / "serial" in notes); device text
  reaches them only through a strict capture or Get-SafeNote. meminfo files, pulled logs and screenshots are
  stored as the phone returns them.
- local folders (run folder, output root, repo, APK folder, profile, local app data, temp; only when the value
  is an absolute path) are replaced by <path> in every file this script writes and every line it prints (the
  parser's own console line names the summary.md path); adb's own text of a failed pull or install
  is never shown (only the exit code and a strict capture); a failed restore ends with exit 1
- a value adb did not print is absent from run.json, never 0

Test hook: environment variable ADBWALK_ADB = full path of an adb executable to use instead of adb on PATH.
Hook runs are marked: folder prefix hook-, "adbHook": true in run.json / calibrate.json, a console banner.
#>
[CmdletBinding()]
param(
    [string]$Serial = '',
    [string]$Apk = '',
    [string[]]$Steps = @(),
    [int]$Repeats = 5,
    [switch]$Calibrate,
    [switch]$KillRenderer,
    [string[]]$Flags,
    [string[]]$SeedIndex,
    [string[]]$HistorySeed,
    [string]$Plan,
    [switch]$SelfTest,
    [switch]$KeepUiRead
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Off

# ---------------------------------------------------------------- constants and state
# Safety rule from the security review: the only app this tool may drive. a52s.json must carry the same id.
$script:PinnedPackage = 'com.ixilabs.spixi.dev'
$script:Inv = [System.Globalization.CultureInfo]::InvariantCulture
$script:Utf8 = New-Object System.Text.UTF8Encoding($false)
$script:Ws = [char[]]@(32, 9, 13, 10)
$script:AllSteps = @('coldstart', 'mem-home', 'chat-intent', 'chat-tap', 'scroll', 'resume', 'resume-long', 'network', 'mem-end', 'mem-trim',
    'resume-now', 'resume-3s', 'chatinfo', 'tab-apps', 'tab-wallet', 'tab-account', 'history', 'scroll-image',
    'scroll-files', 'scroll-voice', 'scroll-photos', 'viewer', 'downloads', 'open-seed', 'mem-photos', 'mem-tour', 'coldstart-watch')
# Walk steps 2: the new steps run AFTER the old ones, so every old row keeps its place and its meaning. scroll-image
# runs only when it is named in -Steps (it needs the local key imageChatAddress, the image seed of speed batch 1a).
# Batch filewalk: the five file-walk steps run after scroll-image and are opt-in too (local keys and new map keys).
# Batch walktools2 (item 2): coldstart-watch is opt-in and comes last (it force-stops and cold-starts the app in every rep).
# Batch memtour: mem-tour is opt-in, after mem-photos and before coldstart-watch (ONE tour of seven states per run).
$script:OptInSteps = @('scroll-image', 'scroll-files', 'scroll-voice', 'scroll-photos', 'viewer', 'downloads', 'open-seed', 'mem-photos', 'mem-tour', 'coldstart-watch')
$script:DefaultSteps = @($script:AllSteps | Where-Object { $script:OptInSteps -cnotcontains $_ })
# Batch filewalk: the local key of each file chat step (walk.local.json) and its index in $script:Seeds (-1 = no valid key).
$script:FileChatKeys = @{ 'scroll-files' = 'fileChatAddress'; 'scroll-voice' = 'voiceChatAddress'; 'scroll-photos' = 'photoChatAddress' }
$script:FileSeed = @{ 'fileChatAddress' = -1; 'voiceChatAddress' = -1; 'photoChatAddress' = -1 }
# Batch filewalk: the fixed time of the viewer and downloads gates (no a52s.json key: the file stays unchanged).
$script:FileGateMs = 6000
$script:ViewerReopen = $false
# #46 r1 (B1-3): the bounded wait before the log pull of a file-walk rep (the logcat mirror can lag the app's lines).
$script:FilePullWaitMs = 4000
# #46 r1 (S-W-1): set by Invoke-FileReset when the restart after a failed rep is PROVEN; Complete-Rep then clears the
# recovery flags so no BACK follows. A restart that is not proven halts the run (no further input).
$script:FileResetOk = $false
$script:FileResetN = 0
# #46 r2 (B2-2): the app pid read while adb is healthy, BEFORE the first tap command of a viewer / downloads rep (and of
# the calibrate tries); the restart proof needs a pid that differs from it. '' = not read: no tap is sent.
$script:FileRepPid = ''
# #46 r1 (S-W-4): the dev-seed addresses are derived here (Spixi/Utils/SDevSeed.cs addressFor) and a local key that is
# not the expected one is refused. $script:ImageViewerOk: imageChatAddress is one of the image seeds (Seed 51-53).
$script:FileSeedIndex = @{ 'fileChatAddress' = 53; 'voiceChatAddress' = 54; 'photoChatAddress' = 55 }
$script:FileKeyNote = @{}
$script:ImageViewerOk = $false
# Batch photo1a (open-seed): the checked -SeedIndex values (dev-seed index, 0-based), the addresses this script derives for them
# (index text -> address; masked as <seed-index k> in everything the script writes).
$script:SeedIdx = @()
$script:OpenSeedAddr = @{}
# Round 1 F1 / round 2: "<app pid>:<index>" of the last successful open (recorded or warm-up) of the current index, '' = none. A recorded
# warm rep runs after a warm-up unless the pid read before it and its index are the remembered pair (so a process that was
# restarted by anything, or an index that has no open yet, is never counted as warm); $script:OpenSeedSkipIdx: the warm-up
# open of an index failed, its remaining reps are skipped.
$script:OpenSeedWarmKey = ''
$script:OpenSeedSkipIdx = $false
# Batch fixb3 (item 4): -HistorySeed = the dev-seed index (0..55) the step history runs on (-1 = not asked) and the step name its reps
# get (history-seed-kNN, NN = the two-digit index). The address is derived by Get-DevSeedAddress and masked <seed-index k>.
$script:HistSeedIdx = -1
$script:HistorySeedStep = ''
# Batch fixb3 (item 3): the fixed swipe of -Calibrate on the Account hub (a fling from the lower part of the hub to the upper part, 150 ms;
# the hub scroller is about 1300 CSS px tall, 1 CSS px = 2.8125 px, so this fling ends at the bottom of the hub whatever its speed). It is
# used ONLY while a52s.json has no valid swipes.accountDownloads, and it is printed in calibrate.json and walk.log.
$script:CalHubSwipe = 'input swipe 540 2000 540 400 150'
$script:CalHubReady = $false
$script:CalSkip12 = ''
$script:TabNames = @{ 'tab-apps' = 'tabApps'; 'tab-wallet' = 'tabWallet'; 'tab-account' = 'tabAccount' }
$script:TabFrames = @{ 'tab-apps' = 'apps'; 'tab-wallet' = 'wallet'; 'tab-account' = 'account' }
$script:ImageSeed = -1
$script:SeedAddrCount = 0
$script:TimingKeys = @('coldStartIdleSec', 'coldStartTimeoutSec', 'coldStartSettleSec', 'chatSettleMs', 'backSettleMs',
    'scrollSettleMs', 'resumeWaitSec', 'resumeLongWaitSec', 'memQuietSec', 'wifiOffSec',
    'tabSettleMs', 'historySwipeMs', 'historyMaxSwipes', 'resumeLateTapMs')
$script:PhoneShot = '/data/local/tmp/adbwalk-shot.png'
$script:PhoneLog = '/data/local/tmp/adbwalk-log.txt'
$script:PhoneFiles = @($script:PhoneShot, $script:PhoneLog)
# Batch tourfix (contract I1): the two phone files of the tour pull command (mode 0600: the command sets umask 077). They are NOT in
# PhoneFiles: they are never pulled; the command removes them itself and in its EXIT trap, and the fail-closed path, the pre-flight and the
# finally remove them with rm -f.
$script:PhoneRaw = '/data/local/tmp/adbwalk-raw.txt'
$script:PhoneCand = '/data/local/tmp/adbwalk-cand.txt'
# No space and no quote in the stamp format: the stamped shell commands stay quote-free.
$script:StampCmd = 'date +%m-%dT%H:%M:%S.%N'
$script:LogCmd = 'logcat -d -v threadtime -s DOTNET:I'
$script:PollCmd = $script:LogCmd + ' | grep -c -e P1..boot.hold -e P1..shell.boot'
# Walk steps 2: the number of history pages the chat shell asked for (a count only, no line leaves the phone).
$script:LoadPollCmd = $script:LogCmd + ' | grep -c -e P1..shell.send.loadmore'
# Walk steps 2, tab steps: the frames lines of the app's own log (a count only, no line leaves the phone). The tab steps
# tap and photograph only after the matching line shows that the view really changed.
$script:FramePoll = @{
    apps = ($script:LogCmd + ' | grep -c -e P1..shell.frames-tab-apps')
    wallet = ($script:LogCmd + ' | grep -c -e P1..shell.frames-tab-wallet')
    account = ($script:LogCmd + ' | grep -c -e P1..shell.frames-tab-account')
    chats = ($script:LogCmd + ' | grep -c -e P1..shell.frames-tab-chats')
    settings = ($script:LogCmd + ' | grep -c -e P1..frames.open-settingspage')
    settingsclosed = ($script:LogCmd + ' | grep -c -e P1..close.settingspage.done')
    # Batch perfb1toggle (-Flags): the app's fixed "stored" line and its own start-up state line (a count only).
    flagsstored = ($script:LogCmd + ' | grep -c -e FLAGS..perfb1.extra.stored')
    flagsstate = ($script:LogCmd + ' | grep -c -e FLAGS..warmidle=')
    # Batch filewalk (viewer, downloads): the gate lines of the photo viewer and of the Downloads list (a count only).
    viewimage = ($script:LogCmd + ' | grep -c -e P1..shell.send.viewimage')
    overlayopen = ($script:LogCmd + ' | grep -c -e P1..shell.frames-overlay-open')
    loaddownloads = ($script:LogCmd + ' | grep -c -e P1..shell.send.loaddownloads')
    subscreenopen = ($script:LogCmd + ' | grep -c -e P1..shell.frames-subscreen-open')
    subscreenclose = ($script:LogCmd + ' | grep -c -e P1..shell.frames-subscreen-close')
    # #46 r1 (B1-3): the lines a file-walk rep waits for before its log pull (a count only).
    scrolllines = ($script:LogCmd + ' | grep -c -e P1..shell.scroll')
    overlayclose = ($script:LogCmd + ' | grep -c -e P1..shell.frames-overlay-close')
    # Batch photo1a (open-seed): the app's "[P1] chat media" line, which the app writes 2 s after the present (a count only).
    chatmedia = ($script:LogCmd + ' | grep -c -e P1..chat.media')
    # Batch walkauto: the state lines that a card waits for before its state pull (a count only).
    autostart = ($script:LogCmd + ' | grep -c -e FLAGS..s20g=')
    autoword = ($script:LogCmd + ' | grep -c -e FLAGS..mediagate.autoword=')
    automediaword = ($script:LogCmd + ' | grep -c -e FLAGS..mediaword.settings=')
    automemlean = ($script:LogCmd + ' | grep -c -e P1..flags.memlean')
}
# The ONE command that may hold quotes, brackets and a redirect: matched by exact string equality.
$script:LogRe = '^[0-9]{2}-[0-9]{2} [0-9:.]{12} +[0-9]+ +[0-9]+ [A-Z] DOTNET *: [0-9]{2}-[0-9]{2} [0-9:.]{8,16}\|[A-Za-z]{1,10}\|[0-9]{1,6}: ((\[WEBVIEW\] [A-Z]{1,12} )?\[(P1|CDPERF)\] [a-z0-9_.=-]{1,40}( [a-z0-9_.=-]{1,40}){0,15}( \(file:///android_asset/html/[a-z.]{0,24}:[0-9]{1,6}\))?$|Starting Spixi [a-z0-9.-]{1,24} \([a-z0-9.-]{1,24}\)$|Network client connected to [A-Za-z0-9-]{1,24}(\.[A-Za-z0-9-]{1,24}){0,7}:[0-9]{1,5}$|Received Hello: Node version [0-9]{1,6}$|\[FLAGS\] warmidle=[01] sparerearm=[01] sparekeep=[01] noemptydetail=[01]$)'
$script:LogPullPrefix = 'logcat -d --pid='
$script:LogPullSuffix = ' -v threadtime -s DOTNET:I | grep -E ''' + $script:LogRe + ''' > /data/local/tmp/adbwalk-log.txt'
# Batch tourfix (contract I1): the fixed-string prefilter of the tour pull. Every branch of $script:LogRe needs one of these six literals in
# the message, so the prefilter only drops lines that the filter drops too. -a: no binary check (the input is a file; see Get-TourPullCmd).
$script:TourPrefilter = 'grep -a -F -e ''[P1]'' -e ''[CDPERF]'' -e ''Starting Spixi '' -e ''Network client connected to '' -e ''Received Hello: Node version '' -e ''[FLAGS] warmidle='''
# The wrap of each stage of the tour pull (Get-TourPullCmd): the stage's command and its arguments follow it, exec keeps the pid.
$script:TourStageWrap = 'sh -c ''sleep 0.05; exec "$0" "$@"'''
# The answer line of the tour pull: nine whole numbers.
$script:TourAnswerRe = '^tourpull ([0-9]{1,3}) ([0-9]{1,3}) ([0-9]{1,3}) ([0-9]{1,9}) ([0-9]{1,9}) ([0-9]{1,20}) ([0-9]{1,20}) ([0-9]{1,20}) ([0-9]{1,20})\z'
# Batch perfb1toggle (-Flags): time limits, the one pull name, the state line as the app logs it, the fixed stop texts.
$script:FlagsStoredWaitSec = 30
$script:FlagsStateWaitSec = 45
$script:FlagsStoreSettleMs = 2000
$script:FlagsPull = 'android-walk-flags-00.txt'
$script:FlagLineRe = '^[0-9]{2}-[0-9]{2} [0-9:.]{12} +[0-9]+ +[0-9]+ [A-Z] DOTNET *: [0-9]{2}-[0-9]{2} [0-9:.]{8,16}\|[A-Za-z]{1,10}\|[0-9]{1,6}: \[FLAGS\] warmidle=([01]) sparerearm=([01]) sparekeep=([01]) noemptydetail=([01])\z'
$script:FlagsStopText = @{
    'start-failed' = 'the start with the perfb1flags extra failed (am start gave an error)'
    'not-stored' = 'the app did not store the switch state (Developer mode off, or the build on the phone does not have this batch)'
    'no-state-line' = 'the app logged no switch state line after the cold start (or the log pull gave none)'
    'pull-failed' = 'the log pull of the switch state failed'
    'state-differs' = 'the app logged a switch state that differs from the asked state'
    'unproven-process' = 'the app process changed after the switch state was proven (a restart inside the run): the state of the new process is not proven'
}
# Batch walktools2 (item 2, coldstart-watch): the FIXED wait between the start (am start -W + pidof) and the proof (one pid = the pid of
# the start AND our app in front). A script constant, written to run.json as coldstartWatch.waitSec. F-1 (2026-11-23): the process
# ended 3 s after am start -W returned.
$script:WatchWaitSec = 10
# The ONE events pull of a start that was not proven: the events buffer, cut ON THE PHONE by grep -o to the time, the pid / tid
# columns, the priority letter, the tag and the leading numeric fields of six am_* tags of the pinned package (and the numeric
# fields that follow the package), plus the numeric fields of killinfo. Nothing else of a line can pass: no message, no reason,
# no exception text, no other package name. Matched by exact string equality (PipedCmds), written to the existing phone file.
$script:WatchEventRe = '^[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3} +[0-9]+ +[0-9]+ [A-Z] ((am_proc_start|am_proc_died|am_kill|am_crash|am_anr|am_wtf) *: \[[0-9]+(,[0-9]+)*,com\.ixilabs\.spixi\.dev(,-?[0-9]+)*[],]|killinfo *: \[-?[0-9]+(,-?[0-9]+)*)'
$script:WatchEventsCmd = 'logcat -d -b events -v threadtime | grep -o -E ''' + $script:WatchEventRe + ''' > /data/local/tmp/adbwalk-log.txt'
# Batch memtour (contract I4) and batch tourfix (contract I4): the ten timing keys of the step mem-tour and their ranges (whole numbers). They
# are NOT in TimingKeys: an absent key makes the step a gap ("no data", no input), a present key outside its range is a usage error when
# mem-tour is named in -Steps.
$script:MemTourKeys = [ordered]@{ memTourSettleSec = @(0, 900); memTourReadGapSec = @(0, 60); memTourTrimSec = @(0, 300); memTourBackgroundSec = @(0, 900);
    memTourOpens = @(1, 50); memTourViewerOpens = @(1, 20); memTourTopSwipes = @(0, 40); memTourPullSec = @(5, 300); memTourPartOpens = @(1, 50);
    memTourPartViewer = @(1, 20) }
# The text seed chats of the dev seed (Spixi/Utils/SDevSeed.cs Count = 50: index 0..49); s1 opens index 0..memTourOpens-1 of them.
$script:MemTourTextSeeds = 50
# The photo chat of s2: Seed 56 (index 55; 100 messages, ONE older page).
$script:MemTourPhotoSeed = 55
# The states of run.json memTour.states, in this order (s4t has no dev tag of its own: the memtag list is s0 .. s5).
$script:MemTourStates = @('s0', 's1', 's2', 's3', 's4', 's4t', 's5')
# The two dev lines s2 reads from its LOCAL open pull: rows= of "[P1] chat read" and thumbs= of "[P1] chat media" (the line shape of the pull filter).
$script:MemTourLinePrefix = '^[0-9]{2}-[0-9]{2} [0-9:.]{12} +[0-9]+ +[0-9]+ [A-Z] DOTNET *: [0-9]{2}-[0-9]{2} [0-9:.]{8,16}\|[A-Za-z]{1,10}\|[0-9]{1,6}: '
$script:MemTourReadRe = $script:MemTourLinePrefix + '\[P1\] chat read rows=([0-9]{1,9})( |\z)'
$script:MemTourMediaRe = $script:MemTourLinePrefix + '\[P1\] chat media thumbs=([0-9]{1,9})( |\z)'
# The bound of the focus check after the s4 return (polled once a second, fails closed at the end).
$script:MemTourFrontWaitSec = 5
# Batch walkauto (-Plan, -SelfTest): the 20 rows of the Developer card "Release flags (a change acts after a restart)" in the card's
# order (src/shells/dev.html), each with its exact English label, the key of its state line and its field in that line. The em dash
# (U+2014) and the curly apostrophe (U+2019) are written as [char] values: this file has no BOM, and Windows PowerShell 5.1 reads a
# file without a BOM as ANSI.
$script:AutoRows = [ordered]@{
    securepass = @{ Label = 'Wallet password in secure storage'; Shape = 'start16'; Field = 'securepass' }
    mediagate = @{ Label = 'Voice and paste only in the open chat'; Shape = 'start16'; Field = 'mediagate' }
    s17 = @{ Label = ('What' + [char]0x2019 + 's new and the About bar ink (S17)'); Shape = 's17bridge'; Field = 's17bridge' }
    s17m = @{ Label = 'Moment sheets (S17)'; Shape = 's17moments'; Field = 's17moments' }
    s20size = @{ Label = 'File size on sent files (S20)'; Shape = 's20filesize'; Field = 's20filesize' }
    s20g = @{ Label = 'Restore keeps contacts, Account closes the chat (S20G)'; Shape = 's20g'; Field = 's20g' }
    v1ixihelp = @{ Label = 'What is IXI moment (V1A)'; Shape = 'v1ixihelp'; Field = 'v1ixihelp' }
    v1hints = @{ Label = 'New-word tips (V1A)'; Shape = 'v1hints'; Field = 'v1hints' }
    safeappid = @{ Label = 'Mini app id check (Safety S-2)'; Shape = 'safety'; Field = 'safeappid' }
    safestorage = @{ Label = 'Mini app storage stays in its folder (Safety S-1)'; Shape = 'safety'; Field = 'safestorage' }
    safepick = @{ Label = 'Picked file name is a base name (Safety S-3)'; Shape = 'safety'; Field = 'safepick' }
    nativeconfirm = @{ Label = 'System confirm before remove, leave, kick, ban (Safety S-5)'; Shape = 'safety'; Field = 'nativeconfirm' }
    historylock = @{ Label = 'Delete all history or downloads asks to unlock (Safety S-6)'; Shape = 'safety'; Field = 'historylock' }
    winappmarker = @{ Label = 'Windows mini app: no DevTools, no permissions (Safety O-02)'; Shape = 'safety'; Field = 'winappmarker' }
    mediaautoword = @{ Label = ('Load pictures word to chats ' + [char]0x2014 + ' flagMediaAutoWord (not the voice and paste row; next start)'); Shape = 'autoword'; Field = 'autoword' }
    mediasettings = @{ Label = ('Settings row shows the Load pictures value of C# ' + [char]0x2014 + ' flagMediaSettingsWord (next start)'); Shape = 'mediaword'; Field = 'settings' }
    mediaresend = @{ Label = ('Load pictures change re-sent to open chats ' + [char]0x2014 + ' flagMediaWordResend (next start)'); Shape = 'mediaword'; Field = 'resend' }
    memcollect = @{ Label = ('Android: collect memory when the app goes to the background ' + [char]0x2014 + ' flagMemCollect (next start)'); Shape = 'memlean'; Field = 'memcollect' }
    cachetrim = @{ Label = ('Shared items keep no preview copies; Android: trim caches in the background ' + [char]0x2014 + ' flagCacheTrim (next start)'); Shape = 'memlean'; Field = 'cachetrim' }
    invskipblock = @{ Label = ('Keep announced blocks above the last accepted height and the network height out of the inventory ' + [char]0x2014 + ' flagInvSkipBlock (next start)'); Shape = 'memlean'; Field = 'invskipblock' }
}
# The 11 state lines of these rows as the app logs them ({field} = 0 or 1) and what makes the app write each one: start = every start
# (SpixiFlags.init), chat = the first chat opened in the process, account = the Account page loaded, background = the app sent to the background.
$script:AutoShapes = [ordered]@{
    start16 = @{ Text = '[FLAGS] securepass={securepass} mediagate={mediagate}'; Trigger = 'start' }
    s17bridge = @{ Text = '[FLAGS] s17bridge={s17bridge}'; Trigger = 'start' }
    s17moments = @{ Text = '[FLAGS] s17moments={s17moments}'; Trigger = 'start' }
    s20filesize = @{ Text = '[FLAGS] s20filesize={s20filesize}'; Trigger = 'start' }
    s20g = @{ Text = '[FLAGS] s20g={s20g}'; Trigger = 'start' }
    v1ixihelp = @{ Text = '[FLAGS] v1ixihelp={v1ixihelp}'; Trigger = 'start' }
    v1hints = @{ Text = '[FLAGS] v1hints={v1hints}'; Trigger = 'start' }
    safety = @{ Text = '[FLAGS] safeappid={safeappid} safestorage={safestorage} safepick={safepick} nativeconfirm={nativeconfirm} historylock={historylock} winappmarker={winappmarker}'; Trigger = 'start' }
    autoword = @{ Text = '[FLAGS] mediagate autoword={autoword}'; Trigger = 'chat' }
    mediaword = @{ Text = '[FLAGS] mediaword settings={settings} resend={resend}'; Trigger = 'account' }
    memlean = @{ Text = '[P1] flags memlean memcollect={memcollect} cachetrim={cachetrim} invskipblock={invskipblock}'; Trigger = 'background' }
}
# The fixed navigation texts: the ONLY texts the script looks for to tap (the Account hub, its Developer entry, the card title). No text
# of a plan file is ever tapped or searched.
$script:AutoNav = @{ Hub = 'How to use Spixi'; Entry = 'Developer'; Card = 'Release flags (a change acts after a restart)' }
# The filter of the state pull: the Core log stamp and the 11 state lines, each field 0 or 1; no other class, no other line. The load
# block checks that it equals the text built from $script:AutoShapes. Matched as a whole command string (Get-AutoPullCmd).
$script:AutoRe = '^[0-9]{2}-[0-9]{2} [0-9:.]{12} +[0-9]+ +[0-9]+ [A-Z] DOTNET *: [0-9]{2}-[0-9]{2} [0-9:.]{8,16}\|[A-Za-z]{1,10}\|[0-9]{1,6}: (\[FLAGS\] securepass=[01] mediagate=[01]|\[FLAGS\] s17bridge=[01]|\[FLAGS\] s17moments=[01]|\[FLAGS\] s20filesize=[01]|\[FLAGS\] s20g=[01]|\[FLAGS\] v1ixihelp=[01]|\[FLAGS\] v1hints=[01]|\[FLAGS\] safeappid=[01] safestorage=[01] safepick=[01] nativeconfirm=[01] historylock=[01] winappmarker=[01]|\[FLAGS\] mediagate autoword=[01]|\[FLAGS\] mediaword settings=[01] resend=[01]|\[P1\] flags memlean memcollect=[01] cachetrim=[01] invskipblock=[01])$'
$script:AutoPullSuffix = ' -v threadtime -s DOTNET:I | grep -E ''' + $script:AutoRe + ''' > /data/local/tmp/adbwalk-log.txt'
# The count poll of each trigger (a key of $script:FramePoll) and its bound.
$script:AutoPollKey = @{ start = 'autostart'; chat = 'autoword'; account = 'automediaword'; background = 'automemlean' }
$script:AutoPollMs = 15000
# The one phone file of the screen read, the read limits, the scroll limit, the wait after a row tap.
$script:PhoneUi = '/data/local/tmp/adbwalk-ui.xml'
$script:AutoUiMaxBytes = 8388608
$script:AutoReadTries = 3
$script:AutoReadGapSec = 3
$script:AutoMaxSwipes = 12
$script:AutoTapSettleMs = 1500
$script:AutoMinSide = 40
# The band below the top of the page box where a heads-up notification can sit (it does not take the focus): no tap there. The x of every
# auto swipe: the page box left + this inset (y and time of the map's swipe), away from the boxes inside the page.
$script:AutoTapBandPx = 150
$script:AutoSwipeInsetPx = 20
# The floor of every tap point and swipe point in screen coordinates (a One UI heads-up can sit above it), whatever the page box.
$script:AutoTapFloorPx = 450
# The marker of a run with -KeepUiRead: the sweep of older auto run folders leaves their ui-NN.xml alone.
$script:AutoKeepMarker = 'keep-ui.txt'
# The rows whose 0 at the end of a run gets the WARNING line (the safety rows of the card), the fixed screenshot line, the plan file name rule.
$script:AutoSafetyRows = @('securepass', 'mediagate', 'safeappid', 'safestorage', 'safepick', 'nativeconfirm', 'historylock', 'winappmarker')
$script:AutoShotLine = 'The screenshots shot-auto-*.png show the app log of the Developer page: they stay on this PC.'
$script:AutoPlanNameRe = '^[A-Za-z0-9._-]{1,80}\z'
# The built-in self-test plan (-SelfTest): it is read and checked by the same code as a plan file.
$script:AutoSelfTestJson = '{ "schema": 1, "batch": "selftest", "cards": [ { "id": "ST-OFF", "rows": { "v1hints": 0 }, "expect": [ "[FLAGS] v1hints=0" ] }, { "id": "ST-ON", "rows": { "v1hints": 1 }, "expect": [ "[FLAGS] v1hints=1" ] } ] }'
# The auto run: the plan, the proven pid, the counters, the start state and the state now of each row, the card results.
$script:AutoPlan = $null
$script:AutoPlanName = ''
$script:AutoPid = ''
$script:AutoRestartN = 0
$script:AutoUiN = 0
$script:AutoCheckN = 0
$script:AutoStart = @{}
$script:AutoNow = @{}
$script:AutoResults = New-Object System.Collections.Generic.List[object]
$script:AutoCurrent = $null
$script:AutoStarted = $false
$script:AutoWritten = $false
$script:AutoFailWhy = ''
$script:AutoExit = 1
$script:AutoShapeRe = @{}
$script:AutoKeep = $null

$script:Mode = 'walk'
$script:Hook = $false
$script:DevSerial = ''
$script:AdbPath = ''
$script:Root = ''
$script:RepoPath = ''
$script:RunDir = ''
$script:RunName = ''
$script:WalkLog = ''
$script:Cfg = $null
$script:Pkg = ''
$script:Comp = ''
$script:W = 0
$script:H = 0
$script:Tm = @{}
$script:RepeatsN = 1
$script:StepsReq = @()
$script:Seeds = New-Object System.Collections.Generic.List[object]
$script:SeedNote = @{}
$script:ShellAllow = @()
$script:LockPath = ''
$script:LockOwned = $false
$script:PendingPath = ''
$script:PendingWritten = $false
$script:StartedIso = ''
$script:StayOld = $null
$script:WifiTouched = $false
$script:WalkStarted = $false
$script:DevInfo = [ordered]@{}
$script:AppInfo = [ordered]@{}
$script:Reps = New-Object System.Collections.Generic.List[object]
$script:Mem = New-Object System.Collections.Generic.List[object]
$script:NeedRecover = $true
$script:LastFailed = $false
$script:ErrStreak = 0
$script:Halted = $false
$script:HaltNote = 'run stopped after 3 failed reps (error or no-screen) in a row'
$script:ScrollOpen = ''
$script:ScrollWhat = ''
$script:DrawingState = 0
$script:CalShots = New-Object System.Collections.Generic.List[object]
$script:TriesFile = ''
$script:ApkFull = ''
$script:ApkDir = ''
$script:RestoreFailed = $false
$script:Dnd = ''
$script:LockSuffix = ''
$script:FlagsAsked = ''
$script:FlagsAskedState = ''
$script:FlagsLogged = ''
$script:FlagsOk = $true
$script:FlagsStop = ''
$script:FlagsPid = ''
$script:LastPullPid = ''
$script:FlagsStopAfter = ''
# Batch memtour: the tour record (run.json memTour; $null = the step did not start), the end flag, the recovery kind after an end ('ui' = one
# bounded recovery with a BACK, 'front' = only bring the app to the front, '' = none: a proven restart or a halted run), the PNG counter.
$script:MemTour = $null
$script:MemTourEnded = $false
$script:MemTourRecover = ''
$script:MemTourShotN = 0

# ---------------------------------------------------------------- text, log, console
function Protect-Text([string]$Text) {
    # Every string that leaves the script passes here: serial and seed addresses never reach a file or the console.
    # Only long values are replaced (serial >= 6, seeds 30..60 base58), so numbers in the text stay intact.
    if ($null -eq $Text) { return '' }
    $t = $Text
    # FIRST, on the raw text: local folders (both separators, case-insensitive) -> <path>; then serial, then seeds.
    $dirs = New-Object System.Collections.Generic.List[string]
    foreach ($d in @($script:RunDir, $script:Root, $script:RepoPath, $script:ApkDir, $env:USERPROFILE, $env:LOCALAPPDATA, $env:TEMP)) {
        if ($d) { $d2 = $d.TrimEnd([char]92, [char]47) } else { $d2 = '' }
        # r6-1: only an absolute folder (drive letter, UNC, or a POSIX root) is replaced: a bare word (a relative TEMP,
        # a provider-qualified -Apk) inside a seed address or the serial would cut the masks below.
        if ($d2.Length -ge 4 -and (Test-RootedDir $d2)) {
            foreach ($v in @($d2, $d2.Replace([char]92, [char]47), $d2.Replace([char]47, [char]92))) { if (-not $dirs.Contains($v)) { $dirs.Add($v) } }
        }
    }
    foreach ($v in @($dirs | Sort-Object -Property Length -Descending)) {
        $t = [regex]::Replace($t, [regex]::Escape($v), '<path>', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)
    }
    if ($script:DevSerial -and (Test-SerialMaskable $script:DevSerial)) { $t = $t.Replace($script:DevSerial, '<serial>') }
    if ($Serial -and (Test-SerialMaskable $Serial)) { $t = $t.Replace($Serial, '<serial>') }
    # Batch photo1a: the addresses of the open-seed indexes, derived by this script (k = the dev-seed index, not a list position).
    # Round 1 F3: their own label <seed-index k>, so "<seed i>" always means a list position and never a dev-seed index.
    # Round 2: this loop runs FIRST, so an address that is also in the walk.local.json list still gets <seed-index k>; with no
    # open-seed index the table is empty and the output is the old one.
    foreach ($sk in @($script:OpenSeedAddr.Keys)) {
        $sa = [string]$script:OpenSeedAddr[$sk]
        if ($sa) { $t = $t.Replace($sa, '<seed-index ' + $sk + '>') }
    }
    for ($i = 0; $i -lt $script:Seeds.Count; $i++) {
        $s = $script:Seeds[$i]
        if ($s) { $t = $t.Replace([string]$s, '<seed ' + $i + '>') }
    }
    return $t
}

function Test-RootedDir([string]$D) {
    return ($D -cmatch '^[A-Za-z]:[\\/]' -or $D -cmatch '^[\\/]{2}[^\\/]' -or $D -cmatch '^[\\/][^\\/]')
}

function Remove-LocalFile([string]$Path) {
    # Returns $false when the file is still there after one retry.
    for ($i = 0; $i -lt 2; $i++) {
        try { if (Test-Path -LiteralPath $Path) { Remove-Item -LiteralPath $Path -Force }; return $true } catch { Start-Sleep -Milliseconds 200 }
    }
    return $false
}

function Get-Cut([string]$Text, [int]$Max) {
    # Mask first, then cut: a cut must never leave half an address behind.
    if ($null -eq $Text) { return '' }
    $t = ((Protect-Text $Text) -replace '\s+', ' ').Trim($script:Ws)
    if ($t.Length -gt $Max) { $t = $t.Substring(0, $Max) + '...' }
    return $t
}

function Get-SafeNote([string]$Text, [int]$Max = 120) {
    # Notes in the json files and adb error text: a fixed character set, at most 120 characters, no links.
    $t = Protect-Text $Text
    $t = [regex]::Replace($t, '<seed ([0-9]{1,2})>', 'seed $1')
    $t = [regex]::Replace($t, '<seed-index ([0-9]{1,2})>', 'seed-index $1')
    $t = $t.Replace('<serial>', 'serial')
    if ($t -match '[A-Za-z][A-Za-z0-9+.-]{1,15}:/' -or $t -match '(?i)www\.|data:') { return '(removed)' }
    $t = [regex]::Replace($t, '[^A-Za-z0-9 _.,:=/()%+-]', '?')
    if ($t.Length -gt $Max) { $t = $t.Substring(0, $Max) }
    return $t
}

function Get-ErrText($Err) {
    # Our own ADBWALK-* texts through Get-SafeNote; a .NET exception only as its type name + script line.
    $m = [string]$Err.Exception.Message
    if ($m -cmatch '^ADBWALK-[A-Z]+:') { return (Get-SafeNote ($m -replace '^ADBWALK-[A-Z]+:\s*', '') 300) }
    return ('driver: ' + $Err.Exception.GetType().Name + ' (line ' + $Err.InvocationInfo.ScriptLineNumber + ')')
}

function ConvertTo-MaskedObject($Obj) {
    # Mask string VALUES before serializing: masking the JSON text could rewrite numbers and names.
    if ($null -eq $Obj) { return $null }
    if ($Obj -is [string]) { return (Protect-Text $Obj) }
    if ($Obj -is [System.Collections.IDictionary]) {
        $o = [ordered]@{}
        foreach ($k in $Obj.Keys) { $o[$k] = ConvertTo-MaskedObject $Obj[$k] }
        return $o
    }
    if ($Obj -is [System.Collections.IList]) {
        $l = New-Object System.Collections.Generic.List[object]
        foreach ($x in $Obj) { $l.Add((ConvertTo-MaskedObject $x)) }
        return ,$l
    }
    return $Obj
}

function Write-JsonFile([string]$Path, $Obj) {
    $json = ConvertTo-Json -InputObject (ConvertTo-MaskedObject $Obj) -Depth 8
    [System.IO.File]::WriteAllText($Path, $json, $script:Utf8)
}

function Write-WalkLog([string]$Line) {
    if (-not $script:WalkLog) { return }
    $t = Protect-Text $Line
    # Local paths appear as file names only (no user name, no folder).
    if ($script:RunDir) { $t = $t.Replace($script:RunDir + [System.IO.Path]::DirectorySeparatorChar, '') }
    if ($script:RepoPath) { $t = $t.Replace($script:RepoPath, '<repo>') }
    $stamp = [DateTime]::Now.ToString('HH:mm:ss.fff', $script:Inv)
    [System.IO.File]::AppendAllText($script:WalkLog, ($stamp + ' ' + $t + "`r`n"), $script:Utf8)
}

function Say([string]$Line) { Write-Host ([regex]::Replace((Protect-Text $Line), '[^\x20-\x7E]', '?')) }

function Say-Log([string]$Line) {
    Say $Line
    Write-WalkLog $Line
}

function Write-TextFile([string]$Path, [string]$Text) {
    [System.IO.File]::WriteAllText($Path, (Protect-Text $Text), $script:Utf8)
}

function Write-RawFile([string]$Path, [string]$Text) {
    # Machine-read numbers (meminfo): written as returned, never masked.
    [System.IO.File]::WriteAllText($Path, $Text, $script:Utf8)
}

function Split-Lines([string]$Text) {
    if (-not $Text) { return @() }
    return @($Text -split "\r?\n")
}

function Get-FirstLine([string]$Text) {
    foreach ($l in (Split-Lines $Text)) { $c = $l.Trim($script:Ws); if ($c) { return $c } }
    return ''
}

function Get-Clean([string]$Text) {
    if ($null -eq $Text) { return '' }
    return $Text.Trim($script:Ws)
}

function Get-Pids([string]$Text) {
    return @(((Get-Clean $Text) -split '[ \t\r\n]+') | Where-Object { $_ -cmatch '^[0-9]{1,9}\z' })
}

function Test-SerialMaskable([string]$S) {
    # Masking a short or all-digit serial would rewrite numbers (a run name, a pid): such serials are refused.
    if ($S.Length -lt 6) { return $false }
    if ($S -cmatch '^[0-9]+\z' -and $S.Length -lt 10) { return $false }
    return $true
}

function Stop-Walk([string]$Why) { throw ('ADBWALK-STOP: ' + $Why) }

# ---------------------------------------------------------------- the one native-command wrapper
function ConvertTo-ArgString([string]$Arg) {
    # Windows command-line quoting (CommandLineToArgvW rules), so a path with spaces stays ONE argument.
    if ($Arg.Length -gt 0 -and $Arg -notmatch '[\s"]') { return $Arg }
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.Append([char]34)
    $bs = 0
    foreach ($ch in $Arg.ToCharArray()) {
        if ($ch -eq [char]92) { $bs++; continue }
        if ($ch -eq [char]34) {
            [void]$sb.Append([char]92, (2 * $bs + 1))
            [void]$sb.Append([char]34)
            $bs = 0
            continue
        }
        if ($bs -gt 0) { [void]$sb.Append([char]92, $bs); $bs = 0 }
        [void]$sb.Append($ch)
    }
    if ($bs -gt 0) { [void]$sb.Append([char]92, (2 * $bs)) }
    [void]$sb.Append([char]34)
    return $sb.ToString()
}

function Invoke-Native([string]$File, [string]$ArgText, [int]$TimeoutSec) {
    # Process API instead of "& adb ... 2>&1": PowerShell 5.1 turns native stderr into errors under 'Stop'.
    $res = [ordered]@{ ExitCode = -1; StdOut = ''; StdErr = ''; TimedOut = $false; Command = ''; Verb = '' }
    $p = $null
    try {
        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = $File
        $psi.Arguments = $ArgText
        $psi.UseShellExecute = $false
        $psi.RedirectStandardOutput = $true
        $psi.RedirectStandardError = $true
        $psi.RedirectStandardInput = $true
        $psi.CreateNoWindow = $true
        $psi.StandardOutputEncoding = $script:Utf8
        $psi.StandardErrorEncoding = $script:Utf8
        $p = New-Object System.Diagnostics.Process
        $p.StartInfo = $psi
        [void]$p.Start()
        # stdin closed at once = "adb shell -n": adb never waits on the console.
        $p.StandardInput.Close()
        # Both streams read asynchronously: a full stderr pipe cannot block a process that writes stdout.
        $outTask = $p.StandardOutput.ReadToEndAsync()
        $errTask = $p.StandardError.ReadToEndAsync()
        if ($p.WaitForExit($TimeoutSec * 1000)) {
            $p.WaitForExit()
            $res.ExitCode = $p.ExitCode
        } else {
            $res.TimedOut = $true
            try { $p.Kill() } catch { }
            [void]$p.WaitForExit(5000)
        }
        # Bounded waits: a server process that inherited the pipe must not hang the walk.
        if ($outTask.Wait(5000)) { $res.StdOut = [string]$outTask.Result }
        if ($errTask.Wait(5000)) { $res.StdErr = [string]$errTask.Result }
    } catch {
        $res.StdErr = 'cannot run adb: ' + $_.Exception.GetType().Name
    } finally {
        if ($p) { $p.Dispose() }
    }
    return (New-Object PSObject -Property $res)
}

function Get-LogPullCmd([string]$ProcId) { return ($script:LogPullPrefix + $ProcId + $script:LogPullSuffix) }

function Get-AutoPullCmd([string]$ProcId) {
    # Batch walkauto: the state pull of one pid, filtered ON THE PHONE by $script:AutoRe. '' (never equal to a sent command) for a pid that
    # is not 1..9 digits.
    if ($ProcId -cnotmatch '^[0-9]{1,9}\z') { return '' }
    return ($script:LogPullPrefix + $ProcId + $script:AutoPullSuffix)
}

function Get-TourPullCmd([string]$ProcId) {
    # Batch tourfix (contract I1): the ONE tour pull command for this pid and N = timing.memTourPullSec, one line: umask 077 (adbd starts the
    # shell with umask 0: every file the command writes is then mode 0600, readable by the shell user only); an EXIT trap that removes the raw
    # and candidate files and a HUP / PIPE trap that exits (adbd sends SIGHUP when the link ends: the EXIT trap still runs); logcat of the pid
    # to the raw file, the fixed-string prefilter to the candidate file, the filter of the old pull ($script:LogRe unchanged) to the phone log;
    # both greps with -a (toybox grep runs its binary check only on a file it can seek: a NUL or a bad UTF-8 byte in the first 256 bytes
    # would turn each match into "Binary file <name> matches"; the old pull read a pipe, so -a gives the old output); each
    # stage under the phone's own timeout -s 9 N, its exit code and the phone clock kept; the line counts; the raw and candidate files removed;
    # one answer line. Each stage runs as sh -c 'sleep 0.05; exec "$0" "$@"' <command> <args>: toybox timeout gives a wrong exit code when its
    # child ends before its SIGCHLD handler is set; the short sleep lets the handler be set first, and exec keeps the pid, so the kill of a stage
    # still reaches the command itself. '' (never equal to a sent command) when the pid is not 1..9 digits or N is not a whole number in its
    # range.
    if ($ProcId -cnotmatch '^[0-9]{1,9}\z') { return '' }
    $nv = $script:Tm['memTourPullSec']
    $nr = $script:MemTourKeys['memTourPullSec']
    if (-not (Test-IsInt $nv) -or $nv -lt $nr[0] -or $nv -gt $nr[1]) { return '' }
    $to = 'timeout -s 9 ' + ([int]$nv).ToString($script:Inv) + ' ' + $script:TourStageWrap + ' '
    $raw = $script:PhoneRaw
    $cand = $script:PhoneCand
    $c = 'p=' + $ProcId + '; umask 077; trap ''rm -f ' + $raw + ' ' + $cand + ''' EXIT; trap ''exit 129'' HUP PIPE; t0=$(date +%s%N); '
    $c += $to + 'logcat -d --pid=$p -v threadtime -s DOTNET:I > ' + $raw + '; a=$?; t1=$(date +%s%N); '
    $c += $to + $script:TourPrefilter + ' ' + $raw + ' > ' + $cand + '; b=$?; t2=$(date +%s%N); '
    $c += $to + 'grep -a -E ''' + $script:LogRe + ''' ' + $cand + ' > ' + $script:PhoneLog + '; c=$?; t3=$(date +%s%N); '
    $c += 'r=$(wc -l < ' + $raw + '); k=$(wc -l < ' + $cand + '); rm -f ' + $raw + ' ' + $cand + '; echo tourpull $a $b $c $r $k $t0 $t1 $t2 $t3'
    return $c
}

function Initialize-Allowlist {
    # Every piped command the script sends, as a whole string; nothing else may hold a "|".
    $script:PipedCmds = @(
        $script:PollCmd,
        $script:LoadPollCmd,
        $script:FramePoll['apps'],
        $script:FramePoll['wallet'],
        $script:FramePoll['account'],
        $script:FramePoll['chats'],
        $script:FramePoll['settings'],
        $script:FramePoll['settingsclosed'],
        $script:FramePoll['flagsstored'],
        $script:FramePoll['flagsstate'],
        $script:FramePoll['viewimage'],
        $script:FramePoll['overlayopen'],
        $script:FramePoll['loaddownloads'],
        $script:FramePoll['subscreenopen'],
        $script:FramePoll['subscreenclose'],
        $script:FramePoll['scrolllines'],
        $script:FramePoll['overlayclose'],
        $script:FramePoll['chatmedia'],
        $script:FramePoll['autostart'],
        $script:FramePoll['autoword'],
        $script:FramePoll['automediaword'],
        $script:FramePoll['automemlean'],
        $script:WatchEventsCmd,
        'dumpsys window | grep -e mCurrentFocus=',
        'dumpsys window | grep -e mDreamingLockscreen= -e isKeyguardShowing= -e mShowingLockscreen= -e mKeyguardShowing= -e mCurrentFocus=',
        'dumpsys activity activities | grep -e mKeyguardShowing=',
        'dumpsys power | grep -e mWakefulness=',
        ('dumpsys package ' + $script:Pkg + ' | grep -e versionName= -e versionCode= -e lastUpdateTime='),
        'dumpsys display | grep -i -e framerate',
        'ps -A | grep -e sandboxed',
        'dumpsys wifi | grep -e Wi-Fi.is'
    )
    $pe = [regex]::Escape($script:Pkg)
    $ce = $pe + '/[A-Za-z0-9_.]+'
    $script:ShellAllow = @(
        '^date \+%m-%dT%H:%M:%S\.%N\z',
        ('^am force-stop ' + $pe + '\z'),
        ('^am start -W -n ' + $ce + '\z'),
        ('^am start -n ' + $ce + '\z'),
        ('^am start -n ' + $ce + ' --es fa [1-9A-HJ-NP-Za-km-z]{30,60}\z'),
        ('^am start -n ' + $ce + ' --es perfb1flags warmidle=[01],sparerearm=[01],sparekeep=[01],noemptydetail=[01]\z'),
        ('^am start -n ' + $ce + ' --es memtag s[0-5]( --es gc 1)?\z'),
        ('^am send-trim-memory ' + $pe + ' RUNNING_LOW\z'),
        ('^am send-trim-memory ' + $pe + ' HIDDEN\z'),
        '^logcat -c\z',
        '^logcat -G 16M\z',
        '^input tap [0-9]{1,5} [0-9]{1,5}\z',
        '^input swipe [0-9]{1,5} [0-9]{1,5} [0-9]{1,5} [0-9]{1,5} [0-9]{1,5}\z',
        '^input keyevent (3|4|KEYCODE_WAKEUP)\z',
        '^wm dismiss-keyguard\z',
        '^wm size\z',
        '^wm density\z',
        '^getprop ro\.(product\.model|build\.version\.release|build\.version\.sdk)\z',
        '^dumpsys battery\z',
        '^dumpsys activity activities\z',
        '^dumpsys activity services [A-Za-z0-9_]+(\.[A-Za-z0-9_]+)+\z',
        ('^dumpsys package ' + $pe + '\z'),
        '^dumpsys meminfo [0-9]{1,9}\z',
        ('^pm path ' + $pe + '\z'),
        ('^cmd package resolve-activity --brief -c android\.intent\.category\.LAUNCHER ' + $pe + '\z'),
        '^settings get global (stay_on_while_plugged_in|zen_mode)\z',
        '^settings put global stay_on_while_plugged_in ([0-9]|1[0-5])\z',
        '^svc power stayon usb\z',
        '^svc wifi (enable|disable)\z',
        '^screencap -p /data/local/tmp/adbwalk-shot\.png\z',
        '^rm -f /data/local/tmp/adbwalk-(shot\.png|log\.txt)\z',
        '^rm -f /data/local/tmp/adbwalk-(raw|cand)\.txt\z',
        '^uiautomator dump /data/local/tmp/adbwalk-ui\.xml\z',
        '^rm -f /data/local/tmp/adbwalk-ui\.xml\z',
        '^umask 077\z',
        ('^pidof ' + $pe + '\z'),
        '^kill [0-9]{1,9}\z'
    )
}

function Test-Ordinal([string]$A, [string]$B) { return [string]::Equals($A, $B, [System.StringComparison]::Ordinal) }

function Test-ShellAllowed([string]$Cmd) {
    if ($script:ShellAllow.Count -eq 0) { return $false }
    # Printable ASCII only: no zero-width, soft hyphen, NUL or other look-alike in a shell string.
    if ($Cmd -cmatch '[^\x20-\x7E]') { return $false }
    # The tour pull (batch tourfix, contract I1): built again from the pid of its head and compared as a whole string; any other command
    # that starts with p= is refused.
    if ($Cmd.StartsWith('p=', [System.StringComparison]::Ordinal)) {
        if ($Cmd -cmatch '^p=([0-9]{1,9}); ') {
            $tp = Get-TourPullCmd $Matches[1]
            if (-not $tp) { return $false }
            return (Test-Ordinal $Cmd $tp)
        }
        return $false
    }
    # The filtered log pull and the state pull of batch walkauto (the same prefix): both built again from the validated pid and compared
    # as a whole string.
    if ($Cmd.StartsWith($script:LogPullPrefix, [System.StringComparison]::Ordinal)) {
        $rest = $Cmd.Substring($script:LogPullPrefix.Length)
        if ($rest -cmatch '^([0-9]{1,9}) ') {
            $pullPid = $Matches[1]
            return ((Test-Ordinal $Cmd (Get-LogPullCmd $pullPid)) -or (Test-Ordinal $Cmd (Get-AutoPullCmd $pullPid)))
        }
        return $false
    }
    if ($Cmd.Contains('|')) {
        foreach ($pc in $script:PipedCmds) { if (Test-Ordinal $Cmd $pc) { return $true } }
        return $false
    }
    # Everything else: no quoting, expansion, globbing, subshell, redirect, background or newline.
    if ($Cmd -match '[`$\\''"&(){}<>\[\]*?\r\n]') { return $false }
    foreach ($raw in ($Cmd -split '[;|]')) {
        $piece = $raw.Trim(' ')
        $hit = $false
        foreach ($re in $script:ShellAllow) { if ($piece -cmatch $re) { $hit = $true; break } }
        if (-not $hit) { return $false }
    }
    return $true
}

function Test-LocalPullTarget([string]$Path) {
    # A pull writes only a direct child of the current run folder with one of the known names.
    if (-not $script:RunDir) { return $false }
    try {
        $full = [System.IO.Path]::GetFullPath($Path)
        $rd = [System.IO.Path]::GetFullPath($script:RunDir)
    } catch { return $false }
    $parent = [System.IO.Path]::GetDirectoryName($full)
    if (-not [string]::Equals($parent, $rd, [System.StringComparison]::OrdinalIgnoreCase)) { return $false }
    return ([System.IO.Path]::GetFileName($full) -cmatch '^(shot|android-walk|cal)-[A-Za-z0-9-]{1,60}\.(png|txt)\z')
}

function Test-UiPullTarget([string]$Path) {
    # Batch walkauto: the screen read is pulled only to ui-NN.xml (2 to 4 digits), a direct child of the current run folder.
    if (-not $script:RunDir) { return $false }
    try {
        $full = [System.IO.Path]::GetFullPath($Path)
        $rd = [System.IO.Path]::GetFullPath($script:RunDir)
    } catch { return $false }
    $parent = [System.IO.Path]::GetDirectoryName($full)
    if (-not [string]::Equals($parent, $rd, [System.StringComparison]::OrdinalIgnoreCase)) { return $false }
    return ([System.IO.Path]::GetFileName($full) -cmatch '^ui-[0-9]{2,4}\.xml\z')
}

function Test-ApkName([string]$Path) {
    $name = [System.IO.Path]::GetFileName($Path)
    return ($name -cmatch ('^' + [regex]::Escape($script:PinnedPackage) + '(-|_|\.apk\z)') -and $name -cmatch '\.apk\z')
}

function Assert-AdbCommand([string[]]$A) {
    $ok = $false
    if ($A.Count -ge 1) {
        $verb = $A[0]
        if ((Test-Ordinal $verb 'devices') -or (Test-Ordinal $verb 'start-server')) { $ok = ($A.Count -eq 1) }
        elseif (Test-Ordinal $verb 'install') { $ok = ($A.Count -eq 3 -and (Test-Ordinal $A[1] '-r') -and (Test-ApkName $A[2])) }
        elseif (Test-Ordinal $verb 'pull') {
            $known = $false
            foreach ($pf in $script:PhoneFiles) { if (Test-Ordinal $pf $A[1]) { $known = $true } }
            # Batch walkauto: the screen read goes ONLY to a ui-NN.xml name; the old phone files ONLY to the old names (Test-LocalPullTarget).
            if (Test-Ordinal $A[1] $script:PhoneUi) { $ok = ($A.Count -eq 3 -and (Test-UiPullTarget $A[2])) }
            else { $ok = ($A.Count -eq 3 -and $known -and (Test-LocalPullTarget $A[2])) }
        }
        elseif (Test-Ordinal $verb 'shell') { $ok = ($A.Count -eq 2 -and (Test-ShellAllowed $A[1])) }
    }
    if (-not $ok) { Stop-Walk ('refused adb command (not in the allowlist): ' + ($A -join ' ')) }
}

function Invoke-Adb {
    param([string[]]$AdbArgs, [int]$TimeoutSec = 60, [switch]$NoSerial)
    Assert-AdbCommand $AdbArgs
    $all = New-Object System.Collections.Generic.List[string]
    $shown = New-Object System.Collections.Generic.List[string]
    if ((-not $NoSerial) -and $script:DevSerial) { $all.Add('-s'); $all.Add($script:DevSerial); $shown.Add('-s'); $shown.Add('<serial>') }
    for ($i = 0; $i -lt $AdbArgs.Count; $i++) {
        $a = $AdbArgs[$i]
        $all.Add($a)
        # Local paths (pull target, APK) are logged as file names only.
        if ($i -eq 2 -and ($AdbArgs[0] -ceq 'pull' -or $AdbArgs[0] -ceq 'install')) { $shown.Add([System.IO.Path]::GetFileName($a)) }
        else { $shown.Add($a) }
    }
    $parts = New-Object System.Collections.Generic.List[string]
    foreach ($a in $all) { $parts.Add((ConvertTo-ArgString $a)) }
    $argText = $parts -join ' '
    $shownParts = New-Object System.Collections.Generic.List[string]
    foreach ($a in $shown) { $shownParts.Add((ConvertTo-ArgString $a)) }
    $shownText = $shownParts -join ' '
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $r = Invoke-Native $script:AdbPath $argText $TimeoutSec
    $sw.Stop()
    $r.Command = 'adb ' + $shownText
    $r.Verb = [string]$AdbArgs[0]
    $line = 'adb ' + $shownText + ' -> exit ' + $r.ExitCode + ' (' + $sw.ElapsedMilliseconds + ' ms)'
    if ($r.TimedOut) { $line += ' TIMEOUT after ' + $TimeoutSec + ' s' }
    if ($r.ExitCode -ne 0) { $line += ' : ' + (Get-AdbWhy $r) }
    Write-WalkLog $line
    return $r
}

function Invoke-Shell([string]$Cmd, [int]$TimeoutSec = 60) {
    return (Invoke-Adb -AdbArgs @('shell', $Cmd) -TimeoutSec $TimeoutSec)
}

function Get-AdbWhy($R) {
    # pull / install: adb's own text names local paths: only the exit, a fixed word and a strict capture.
    if ($R.Verb -ceq 'pull') {
        if ($R.TimedOut) { return 'pull failed timeout' }
        return 'pull failed'
    }
    if ($R.Verb -ceq 'install') {
        $why = 'install failed'
        if (($R.StdOut + "`n" + $R.StdErr) -cmatch 'Failure \[([A-Z_]{1,60})') { $why = 'install failed: ' + $Matches[1] }
        if ($R.TimedOut) { $why += ' timeout' }
        return $why
    }
    # Other commands: stderr's first line (reduced); of stdout only its length: grep'd dumpsys / ps may name other apps.
    $why = Get-SafeNote (Get-FirstLine $R.StdErr)
    if (-not $why) { $why = 'stdout ' + $R.StdOut.Length + ' chars' }
    if ($R.TimedOut) { $why = 'timeout ' + $why }
    return $why
}

function Invoke-ShellReq([string]$Cmd, [int]$TimeoutSec = 60) {
    # A REQUIRED command: a non-zero exit stops this rep (status error), not the run.
    $r = Invoke-Shell $Cmd $TimeoutSec
    if ($r.ExitCode -ne 0 -or $r.TimedOut) {
        $short = ($Cmd -split ';')[-1].Trim(' ')
        throw ('ADBWALK-REP: "' + (Get-Cut $short 60) + '" failed (exit ' + $r.ExitCode + '): ' + (Get-AdbWhy $r))
    }
    return $r
}

function Wait-Ms([int]$Ms, [string]$Why) {
    if ($Ms -le 0) { return }
    Write-WalkLog ('wait ' + $Ms + ' ms (' + $Why + ')')
    Start-Sleep -Milliseconds $Ms
}

function Wait-Sec([int]$Sec, [string]$Why) {
    if ($Sec -le 0) { return }
    Write-WalkLog ('wait ' + $Sec + ' s (' + $Why + ')')
    Start-Sleep -Seconds $Sec
}

# ---------------------------------------------------------------- config
function Read-JsonFile([string]$Path) {
    # ReadAllText strips a BOM and reads UTF-8; ConvertFrom-Json accepts CRLF.
    $text = [System.IO.File]::ReadAllText($Path)
    return ($text | ConvertFrom-Json)
}

function Get-Field($Obj, [string]$Name) {
    if ($null -eq $Obj) { return $null }
    if ($Obj -isnot [System.Management.Automation.PSCustomObject]) { return $null }
    $p = $Obj.PSObject.Properties[$Name]
    if ($null -eq $p) { return $null }
    return $p.Value
}

function Test-HasField($Obj, [string]$Name) {
    # Batch walktools (item 2): is the key PRESENT (Get-Field gives $null for an absent key and for a JSON null alike).
    if ($null -eq $Obj) { return $false }
    if ($Obj -isnot [System.Management.Automation.PSCustomObject]) { return $false }
    return ($null -ne $Obj.PSObject.Properties[$Name])
}

function Test-IsInt($V) {
    if ($null -eq $V) { return $false }
    if (-not ($V -is [int] -or $V -is [long] -or $V -is [double] -or $V -is [decimal])) { return $false }
    return ([double]$V -eq [math]::Floor([double]$V))
}

function Get-Seed([int]$K) {
    if ($K -lt 0 -or $K -ge $script:Seeds.Count) { return $null }
    return $script:Seeds[$K]
}

function Get-SeedGap([int]$K) {
    # Only the seedAddresses list counts here: the image chat address (after it in $script:Seeds) is no seed chat.
    if ($K -ge $script:SeedAddrCount) { return ('walk.local.json has no seed address ' + $K) }
    if ($script:SeedNote.ContainsKey($K)) { return $script:SeedNote[$K] }
    if (-not (Get-Seed $K)) { return 'walk.local.json has no seed address' }
    return ''
}

function Test-OnScreen([int]$X, [int]$Y) {
    return ($X -ge 0 -and $Y -ge 0 -and $X -le ($script:W - 1) -and $Y -le ($script:H - 1))
}

function Get-TapGap([string]$Name) {
    $tap = Get-Field (Get-Field $script:Cfg 'taps') $Name
    if ($null -eq $tap) { return ('a52s.json has no taps.' + $Name) }
    $x = Get-Field $tap 'x'
    $y = Get-Field $tap 'y'
    if (-not (Test-IsInt $x) -or -not (Test-IsInt $y)) { return ('a52s.json taps.' + $Name + ' is not two integers') }
    if ($x -eq 0 -and $y -eq 0) { return ('taps.' + $Name + ' not calibrated') }
    if (-not (Test-OnScreen $x $y)) { return ('taps.' + $Name + ' is off the screen') }
    return ''
}

function Get-SwipeGap([string]$Name) {
    $sw = Get-Field (Get-Field $script:Cfg 'swipes') $Name
    if ($null -eq $sw) { return ('a52s.json has no swipes.' + $Name) }
    $v = @()
    foreach ($k in @('x1', 'y1', 'x2', 'y2', 'ms')) {
        $f = Get-Field $sw $k
        if (-not (Test-IsInt $f)) { return ('a52s.json swipes.' + $Name + '.' + $k + ' is not an integer') }
        $v += [int]$f
    }
    if ($v[0] -eq 0 -and $v[1] -eq 0 -and $v[2] -eq 0 -and $v[3] -eq 0) { return ('swipes.' + $Name + ' not calibrated') }
    if (-not (Test-OnScreen $v[0] $v[1]) -or -not (Test-OnScreen $v[2] $v[3])) { return ('swipes.' + $Name + ' is off the screen') }
    $dx = $v[2] - $v[0]
    $dy = $v[3] - $v[1]
    if ([math]::Sqrt($dx * $dx + $dy * $dy) -lt 200) { return ('swipes.' + $Name + ' is shorter than 200 px') }
    if ($v[4] -lt 100 -or $v[4] -gt 2000) { return ('swipes.' + $Name + '.ms is not 100..2000') }
    return ''
}

function Get-ProbeListGap([string]$Label, $Probes, $Min) {
    # Batch walktools (item 2): the checks of the old Get-ScreenGap, unchanged (the same order and the same texts), taken out so that a
    # set of the new form is validated by exactly the same rules. $Label = 'screens.<name>' (the old form: the texts are byte-equal to
    # the old ones) or 'screens.<name>.sets[<set name>]'. Returns '' when the list is valid.
    $probes = @($Probes)
    if ($probes.Count -eq 0) { return ($Label + ' not calibrated (no probes)') }
    $i = 0
    $placeholder = 0
    foreach ($pr in $probes) {
        $i++
        $x = Get-Field $pr 'x'
        $y = Get-Field $pr 'y'
        $rgb = [string](Get-Field $pr 'rgb')
        $tol = Get-Field $pr 'tol'
        if (-not (Test-IsInt $x) -or -not (Test-IsInt $y) -or -not (Test-IsInt $tol) -or $rgb -cnotmatch '^#[0-9A-Fa-f]{6}\z') {
            return ($Label + ' probe ' + $i + ' is invalid')
        }
        if (-not (Test-OnScreen $x $y) -or $tol -lt 0 -or $tol -gt 255) {
            return ($Label + ' probe ' + $i + ' is off the screen or tol is not 0..255')
        }
        # The contract's sample probe {0,0,#000000} is a placeholder, not a calibration.
        if ($x -eq 0 -and $y -eq 0 -and $rgb -eq '#000000') { $placeholder++ }
    }
    if ($placeholder -eq $probes.Count) { return ($Label + ' not calibrated (placeholder probe)') }
    if (-not (Test-IsInt $Min) -or $Min -lt 1 -or $Min -gt $probes.Count) { return ($Label + '.minMatch is not 1..' + $probes.Count) }
    return ''
}

function Get-ScreenGap([string]$Name) {
    # Batch walktools (item 2): a screen is EITHER { probes, minMatch } (the old form: the checks and texts are unchanged, they now
    # live in Get-ProbeListGap) OR, for chat and viewer ONLY (batch walktools2 item 3: and home), { sets: [ { name, probes, minMatch } ] }: 1 or 2 sets, the names unique and
    # light or dark, each set checked by Get-ProbeListGap. A key with both forms, and sets on another screen, are gaps (invalid).
    $scr = Get-Field (Get-Field $script:Cfg 'screens') $Name
    if ($null -eq $scr) { return ('a52s.json has no screens.' + $Name) }
    if (Test-HasField $scr 'sets') {
        if (@('home', 'chat', 'viewer') -cnotcontains $Name) { return ('screens.' + $Name + ' may not use sets (only home, chat and viewer)') }
        if ((Test-HasField $scr 'probes') -or (Test-HasField $scr 'minMatch')) { return ('screens.' + $Name + ' holds sets and probes / minMatch (one form only)') }
        # The raw property value (Get-Field would unroll a one-element list): null and an object are no list.
        $rawSets = $scr.PSObject.Properties['sets'].Value
        if ($rawSets -isnot [System.Array]) { return ('screens.' + $Name + '.sets must be a list of 1 or 2 sets') }
        $sets = @($rawSets)
        if ($sets.Count -lt 1 -or $sets.Count -gt 2) { return ('screens.' + $Name + '.sets must be a list of 1 or 2 sets') }
        $seen = @{}
        foreach ($st in $sets) {
            $sn = [string](Get-Field $st 'name')
            if ($sn -cnotmatch '\A(light|dark)\z') { return ('screens.' + $Name + '.sets has a set whose name is not light or dark') }
            if ($seen.ContainsKey($sn)) { return ('screens.' + $Name + '.sets has the name ' + $sn + ' twice') }
            $seen[$sn] = $true
            $gap = Get-ProbeListGap ('screens.' + $Name + '.sets[' + $sn + ']') @(Get-Field $st 'probes') (Get-Field $st 'minMatch')
            if ($gap) { return $gap }
        }
        return ''
    }
    return (Get-ProbeListGap ('screens.' + $Name) @(Get-Field $scr 'probes') (Get-Field $scr 'minMatch'))
}

function Get-StepGap([string]$Step) {
    $need = @()
    if ($Step -eq 'coldstart') { $need = @('screen:home') }
    elseif ($Step -eq 'chat-intent') { $need = @('screen:chat') }
    elseif ($Step -eq 'chat-tap' -or $Step -eq 'resume' -or $Step -eq 'resume-long') { $need = @('tap:chatRow1', 'screen:chat') }
    elseif ($Step -eq 'scroll') { $need = @('swipe:chatOlder', 'swipe:chatNewer', 'screen:chat', 'seed:0') }
    elseif ($Step -eq 'resume-now' -or $Step -eq 'resume-3s') { $need = @('tap:chatRow1', 'screen:chat') }
    elseif ($Step -eq 'chatinfo') { $need = @('tap:chatHeader', 'screen:chat', 'screen:chatinfo') }
    elseif ($script:TabNames.ContainsKey($Step)) { $need = @(('tap:' + $script:TabNames[$Step]), 'tap:tabChats', 'screen:home') }
    elseif ($Step -eq 'history') { $need = @('swipe:historyOlder', 'screen:chat', 'count:historyMaxSwipes') }
    elseif ($Step -eq 'scroll-image') { $need = @('swipe:chatOlder', 'swipe:chatNewer', 'screen:chat', 'image:') }
    # Batch filewalk: the new map keys (taps.photoTile, taps.accountDownloads, screens.viewer, screens.downloads) are absent
    # until the calibrate run of the operator block fills them: their absence is a gap, never a tap at a guessed point.
    elseif ($script:FileChatKeys.ContainsKey($Step)) { $need = @('swipe:chatOlder', 'swipe:chatNewer', 'screen:chat', ('key:' + $script:FileChatKeys[$Step])) }
    elseif ($Step -eq 'viewer') { $need = @('tap:photoTile', 'screen:chat', 'screen:viewer', 'image:', 'vimage:') }
    elseif ($Step -eq 'downloads') { $need = @('tap:tabAccount', 'tap:accountDownloads', 'tap:tabChats', 'swipe:chatOlder', 'swipe:chatNewer', 'screen:home', 'screen:downloads') }
    # Batch photo1a: open-seed needs the home check of the proven restart, the chat check and -SeedIndex (no map key is new).
    elseif ($Step -eq 'open-seed') { $need = @('screen:home', 'screen:chat', 'seedidx:') }
    # Batch fixb3 (item 3): downloads also needs the scroll of the Account hub and the check of the scrolled hub (appended, so the old
    # gaps keep their order and text). Item 4: history-seed-kNN needs the keys of history and the home check of the proven restart.
    if ($Step -eq 'downloads') { $need = @($need) + @('swipe:accountDownloads', 'screen:accountScrolled') }
    if ($Step -cmatch '\Ahistory-seed-k[0-9]{2}\z') { $need = @('swipe:historyOlder', 'screen:chat', 'screen:home', 'count:historyMaxSwipes') }
    # Batch memtour (I4): the timing keys of the tour ($script:MemTourKeys) (an absent key is a gap), the three screens, the photo tap (taps.memPhotoTile when
    # the key is present, else taps.photoTile), the history swipe and its count.
    if ($Step -ceq 'mem-tour') { $need = @('mtime:', 'screen:home', 'screen:chat', 'screen:viewer', ('tap:' + (Get-MemTourTapName)), 'swipe:historyOlder', 'count:historyMaxSwipes') }
    foreach ($n in $need) {
        $kind, $name = $n -split ':', 2
        $gap = ''
        if ($kind -eq 'screen') { $gap = Get-ScreenGap $name }
        elseif ($kind -eq 'tap') { $gap = Get-TapGap $name }
        elseif ($kind -eq 'swipe') { $gap = Get-SwipeGap $name }
        elseif ($kind -eq 'seed') { $gap = Get-SeedGap ([int]$name) }
        elseif ($kind -eq 'count') { if ($script:Tm[$name] -lt 1) { $gap = ('a52s.json timing.' + $name + ' is 0') } }
        elseif ($kind -eq 'image') { if ($script:ImageSeed -lt 0) { $gap = 'walk.local.json has no valid imageChatAddress (the image seed of speed batch 1a)' } }
        elseif ($kind -eq 'key') {
            if ($script:FileSeed[$name] -lt 0) {
                if ($script:FileKeyNote.ContainsKey($name)) { $gap = $script:FileKeyNote[$name] }
                else { $gap = ('walk.local.json has no valid ' + $name + ' (the file seed of batch filewalk)') }
            }
        }
        elseif ($kind -eq 'vimage') { if (-not $script:ImageViewerOk) { $gap = 'walk.local.json imageChatAddress is not the address of an image seed (Seed 51-53): viewer refused' } }
        elseif ($kind -eq 'seedidx') { if ($script:SeedIdx.Count -lt 1) { $gap = 'no -SeedIndex was given (open-seed needs the dev-seed indexes, 0-55)' } }
        elseif ($kind -eq 'mtime') { foreach ($mk in @($script:MemTourKeys.Keys)) { if (-not $script:Tm.ContainsKey($mk)) { $gap = ('a52s.json has no timing.' + $mk); break } } }
        if ($gap) { return $gap }
    }
    return ''
}

function Get-TapText([string]$Name) {
    $tap = Get-Field (Get-Field $script:Cfg 'taps') $Name
    return ('input tap ' + [int](Get-Field $tap 'x') + ' ' + [int](Get-Field $tap 'y'))
}

function Get-SwipeText([string]$Name) {
    $sw = Get-Field (Get-Field $script:Cfg 'swipes') $Name
    return ('input swipe ' + [int](Get-Field $sw 'x1') + ' ' + [int](Get-Field $sw 'y1') + ' ' + [int](Get-Field $sw 'x2') + ' ' +
        [int](Get-Field $sw 'y2') + ' ' + [int](Get-Field $sw 'ms'))
}

# ---------------------------------------------------------------- phone output readers
function Read-Stamp([string]$Text) {
    # First line of the shell output = the phone clock, e.g. 11-12T17:45:10.123456789 -> 11-12T17:45:10.123
    $first = Get-FirstLine $Text
    $o = @{ T0 = $null; Note = '' }
    if ($first -cmatch '^([0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2})\.([0-9]{3})[0-9]*\z') { $o.T0 = $Matches[1] + '.' + $Matches[2] }
    elseif ($first -match '%N|\.N\z|:[0-9]{2}\z') { $o.Note = 'phone date has no %N' }
    else { $o.Note = 'no phone clock stamp in the shell output' }
    return $o
}

function Set-RepStamp($Rec, [string]$Text) {
    $s = Read-Stamp $Text
    if ($s.T0) { $Rec['t0'] = $s.T0 }
    else { throw ('ADBWALK-REP: ' + $s.Note) }
}

function Set-RepStamp2($Rec, [string]$Text) {
    # Batch filewalk: the second stamp of a rep (before the first swipe / the BACK), same phone-clock format as t0.
    $s = Read-Stamp $Text
    if ($s.T0) { $Rec['stamp2'] = $s.T0 }
    else { throw ('ADBWALK-REP: ' + $s.Note + ' (stamp2)') }
}

function Read-AmOutput([string]$Text) {
    $o = @{ Am = [ordered]@{}; Notes = (New-Object System.Collections.Generic.List[string]); Error = '' }
    $total = $null; $wait = $null; $state = $null
    foreach ($l in (Split-Lines $Text)) {
        $t = Get-Clean $l
        if ($t -cmatch '^TotalTime:\s*([0-9]{1,9})\z') { $total = [int]$Matches[1] }
        elseif ($t -cmatch '^WaitTime:\s*([0-9]{1,9})\z') { $wait = [int]$Matches[1] }
        elseif ($t -cmatch '^LaunchState:\s*([A-Z]{1,10})\z') { $state = $Matches[1] }
        elseif ($t.StartsWith('Status:', [System.StringComparison]::Ordinal)) {
            if ($t -cmatch '^Status:\s*([A-Za-z_]{1,20})\z') { if ($Matches[1] -cne 'ok') { $o.Notes.Add('am Status: ' + $Matches[1]) } }
            else { $o.Notes.Add('am Status: (unreadable)') }
        }
        elseif ($t -match 'current task has been brought to the front') { $o.Notes.Add('am: task brought to the front (intent not delivered)') }
        elseif ($t -match 'delivered to currently running top-most instance') { $o.Notes.Add('am: intent delivered to the running instance') }
        elseif ($t -match '^Error' -or $t -match 'Exception') { if (-not $o.Error) { $o.Error = Get-SafeNote $t } }
    }
    if ($null -ne $total) { $o.Am['totalTime'] = $total }
    if ($null -ne $wait) { $o.Am['waitTime'] = $wait }
    if ($null -ne $state) { $o.Am['launchState'] = $state }
    return $o
}

function Test-AppFront {
    # The focus line itself never leaves this function: it may name another app.
    # Exact shape only, e.g. mCurrentFocus=Window{8db8463 u0 com.ixilabs.spixi.dev/crc64e0b33a801f5f9986.MainActivity}
    $r = Invoke-Shell 'dumpsys window | grep -e mCurrentFocus='
    $re = '^mCurrentFocus=Window\{[0-9a-f]{1,16} u[0-9]{1,3} ' + [regex]::Escape($script:Pkg) + '/[A-Za-z0-9_.]{1,200}\}\z'
    foreach ($l in (Split-Lines $r.StdOut)) {
        $t = Get-Clean $l
        if ($t.StartsWith('mCurrentFocus=', [System.StringComparison]::Ordinal) -and -not $t.StartsWith('mCurrentFocus=null', [System.StringComparison]::Ordinal)) {
            return [bool]($t -cmatch $re)
        }
    }
    return $false
}

function Invoke-Back {
    # BACK only while our app has the focus; a foreign window gets no key at all. Returns: BACK sent.
    if (-not (Test-AppFront)) { return $false }
    [void](Invoke-Shell 'input keyevent 4')
    return $true
}

function Invoke-BackReq {
    if (-not (Invoke-Back)) { throw 'ADBWALK-NOSCREEN: foreign window in front (BACK not sent)' }
}

function Assert-AppFront {
    if (-not (Test-AppFront)) { throw 'ADBWALK-NOSCREEN: foreign window in front (input skipped)' }
}

function Get-ScreenState {
    $o = @{ Awake = $false; Locked = $false; Why = '' }
    $p = Invoke-Shell 'dumpsys power | grep -e mWakefulness='
    $o.Awake = ($p.StdOut -cmatch 'mWakefulness=Awake')
    $w = Invoke-Shell 'dumpsys window | grep -e mDreamingLockscreen= -e isKeyguardShowing= -e mShowingLockscreen= -e mKeyguardShowing= -e mCurrentFocus='
    $a = Invoke-Shell 'dumpsys activity activities | grep -e mKeyguardShowing='
    $txt = $w.StdOut + "`n" + $a.StdOut
    if ($txt -cmatch '(mDreamingLockscreen|isKeyguardShowing|mShowingLockscreen|mKeyguardShowing)=true') {
        $o.Locked = $true; $o.Why = $Matches[0]
    } elseif ($w.StdOut -cmatch 'mCurrentFocus=[^\r\n]*(NotificationShade|Keyguard|Bouncer)') {
        $o.Locked = $true; $o.Why = 'a system window has the focus'
    }
    return $o
}

# ---------------------------------------------------------------- screenshots and probes
function Initialize-Drawing {
    if ($script:DrawingState -eq 0) {
        # Loading the assembly is not enough (on Linux it loads, then fails on first use): make one bitmap.
        try {
            Add-Type -AssemblyName System.Drawing
            $probe = New-Object System.Drawing.Bitmap(1, 1)
            $probe.Dispose()
            $script:DrawingState = 1
        } catch { $script:DrawingState = 2 }
    }
    return ($script:DrawingState -eq 1)
}

function Get-PngSize([string]$Path) {
    # Read the IHDR chunk directly: the size check needs no System.Drawing and decodes nothing.
    if (-not $Path -or -not (Test-Path -LiteralPath $Path)) { return $null }
    $buf = New-Object byte[] 24
    $fs = [System.IO.File]::OpenRead($Path)
    try { $n = $fs.Read($buf, 0, 24) } finally { $fs.Dispose() }
    if ($n -lt 24) { return $null }
    $sig = @(137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82)
    for ($i = 0; $i -lt 16; $i++) { if ($i -lt 8 -or $i -ge 12) { if ($buf[$i] -ne $sig[$i]) { return $null } } }
    $w = ([long]$buf[16] * 16777216) + ([long]$buf[17] * 65536) + ([long]$buf[18] * 256) + [long]$buf[19]
    $h = ([long]$buf[20] * 16777216) + ([long]$buf[21] * 65536) + ([long]$buf[22] * 256) + [long]$buf[23]
    return @{ W = $w; H = $h }
}

function Get-ScreenProbeSets($Scr) {
    # Batch walktools (item 2): the probe sets of a screen as a list of @{ Name; Probes; Min; IsSets }: the old form is ONE entry (Name '',
    # IsSets $false, its own probes and minMatch), the sets form is its sets in the order of the file. Min is the raw value (the caller casts
    # it inside its try, as the old Test-Probes did). The screen was validated by Get-ScreenGap.
    $list = New-Object System.Collections.Generic.List[object]
    if (Test-HasField $Scr 'sets') {
        foreach ($st in @(Get-Field $Scr 'sets')) { $list.Add(@{ Name = [string](Get-Field $st 'name'); Probes = @(Get-Field $st 'probes'); Min = (Get-Field $st 'minMatch'); IsSets = $true }) }
    } else {
        $list.Add(@{ Name = ''; Probes = @(Get-Field $Scr 'probes'); Min = (Get-Field $Scr 'minMatch'); IsSets = $false })
    }
    return ,$list
}

function Test-ProbeSetPixels($Probes, [int]$Min, $Pixels) {
    # Batch walktools (item 2): the pure decision "does this probe set match these pixels", taken out of Test-Probes: no System.Drawing, so
    # it runs on Linux too. $Pixels[i] = @(R, G, B) = the pixel read at the point of $Probes[i]. The arithmetic is the old inline loop's.
    $r = @{ Ok = $false; Matched = 0; Of = @($Probes).Count; Detail = (New-Object System.Collections.Generic.List[object]) }
    $i = 0
    foreach ($pr in $Probes) {
        $x = [int](Get-Field $pr 'x'); $y = [int](Get-Field $pr 'y'); $tol = [int](Get-Field $pr 'tol')
        $hex = ([string](Get-Field $pr 'rgb')).Substring(1)
        $wr = [Convert]::ToInt32($hex.Substring(0, 2), 16)
        $wg = [Convert]::ToInt32($hex.Substring(2, 2), 16)
        $wb = [Convert]::ToInt32($hex.Substring(4, 2), 16)
        $c = $Pixels[$i]
        $i++
        $hit = ([math]::Abs([int]$c[0] - $wr) -le $tol) -and ([math]::Abs([int]$c[1] - $wg) -le $tol) -and ([math]::Abs([int]$c[2] - $wb) -le $tol)
        if ($hit) { $r.Matched++ }
        $r.Detail.Add([ordered]@{ x = $x; y = $y; want = ('#' + $hex.ToUpperInvariant()); actual = ('#{0:X2}{1:X2}{2:X2}' -f [int]$c[0], [int]$c[1], [int]$c[2]); tol = $tol; match = [bool]$hit })
    }
    $r.Ok = ($r.Matched -ge $Min)
    return $r
}

function Get-ProbeVerdict($Sets, $PixelLists) {
    # Batch walktools (item 2): the verdict of a screen from its sets ($Sets of Get-ScreenProbeSets) and the pixels of each set
    # ($PixelLists[k] = the pixels of $Sets[k], as Test-ProbeSetPixels takes them). Pure, no System.Drawing.
    # The old form (one entry, IsSets $false): the old result, byte for byte (Note 'probes m of n match (minMatch k)' when it fails).
    # The sets form: Ok when AT LEAST ONE set passes; Set = the first passing set in file order, Matched / Of = that set's; when none
    # passes Matched / Of stay $null (no number of a set that was not the one) and Note names EVERY set's count in the compact form
    # 'no set matches: light 2/4 (4), dark 0/4 (4)' (matched/of, then the minMatch in brackets; a rep note is cut at 120 characters by Get-SafeNote). Sets = one line per set.
    $v = @{ Ok = $false; Note = ''; Matched = 0; Of = 0; Set = ''; Sets = (New-Object System.Collections.Generic.List[object]); Detail = (New-Object System.Collections.Generic.List[object]) }
    if (-not $Sets[0].IsSets) {
        $res = Test-ProbeSetPixels $Sets[0].Probes ([int]$Sets[0].Min) $PixelLists[0]
        $v.Ok = $res.Ok; $v.Matched = $res.Matched; $v.Of = $res.Of; $v.Detail = $res.Detail
        if (-not $v.Ok) { $v.Note = 'probes ' + $v.Matched + ' of ' + $v.Of + ' match (minMatch ' + [int]$Sets[0].Min + ')' }
        return $v
    }
    $parts = New-Object System.Collections.Generic.List[string]
    for ($k = 0; $k -lt $Sets.Count; $k++) {
        $min = [int]$Sets[$k].Min
        $res = Test-ProbeSetPixels $Sets[$k].Probes $min $PixelLists[$k]
        $v.Sets.Add([ordered]@{ set = $Sets[$k].Name; matched = $res.Matched; of = $res.Of; minMatch = $min; ok = [bool]$res.Ok })
        foreach ($d in $res.Detail) { $d['set'] = $Sets[$k].Name; $v.Detail.Add($d) }
        $parts.Add($Sets[$k].Name + ' ' + $res.Matched + '/' + $res.Of + ' (' + $min + ')')
        if ($res.Ok -and -not $v.Ok) { $v.Ok = $true; $v.Set = $Sets[$k].Name; $v.Matched = $res.Matched; $v.Of = $res.Of }
    }
    if (-not $v.Ok) { $v.Matched = $null; $v.Of = $null; $v.Note = 'no set matches: ' + ($parts -join ', ') }
    return $v
}

function Test-Probes([string]$Path, [string]$Name) {
    # Batch walktools (item 2): the PNG reading stays here (System.Drawing); the pixel of every probe of every set is read, the decision is
    # Get-ProbeVerdict. The old form gives the old result; the sets form adds Set, Sets and (in Detail) the set of each probe.
    $o = @{ Ok = $false; Note = ''; Matched = 0; Of = 0; Set = ''; Sets = (New-Object System.Collections.Generic.List[object]); Detail = (New-Object System.Collections.Generic.List[object]) }
    $scr = Get-Field (Get-Field $script:Cfg 'screens') $Name
    $sets = Get-ScreenProbeSets $scr
    if (-not $sets[0].IsSets) { $o.Of = $sets[0].Probes.Count } else { $o.Matched = $null; $o.Of = $null }
    if (-not (Initialize-Drawing)) { $o.Note = 'cannot read PNG'; return $o }
    $ms = $null
    $bmp = $null
    try {
        # A memory copy: the PNG on disk is never locked.
        $bytes = [System.IO.File]::ReadAllBytes($Path)
        $ms = New-Object System.IO.MemoryStream(, $bytes)
        $bmp = New-Object System.Drawing.Bitmap($ms)
        $lists = New-Object System.Collections.Generic.List[object]
        foreach ($st in $sets) {
            $pix = New-Object System.Collections.Generic.List[object]
            foreach ($pr in $st.Probes) {
                $c = $bmp.GetPixel([int](Get-Field $pr 'x'), [int](Get-Field $pr 'y'))
                $pix.Add(@([int]$c.R, [int]$c.G, [int]$c.B))
            }
            $lists.Add($pix)
        }
        $o = Get-ProbeVerdict $sets $lists
    } catch {
        $o.Ok = $false
        $o.Note = 'cannot read PNG'
        $o.Detail.Clear()
    } finally {
        if ($bmp) { $bmp.Dispose() }
        if ($ms) { $ms.Dispose() }
    }
    return $o
}

function Test-Screen([string]$Png, [string]$Name) {
    # Focus was checked before the screenshot; here: (2) the PNG size, then (3) at least minMatch probes.
    # Batch walktools (item 2): a pass of the sets form also carries Set = the name of the set that passed ('' for the old form); a failure carries
    # Sets = the number of sets that were judged (0 for the old form and for a PNG that could not be read). The walk's rep notes do NOT name the passing set
    # (a rep note is cut at 120 characters: the success note would eat the room of a failure note); calibrate.json keeps the set of each check.
    $size = Get-PngSize $Png
    if ($null -eq $size) { return @{ Ok = $false; Note = 'screenshot is not a PNG' } }
    if ($size.W -ne $script:W -or $size.H -ne $script:H) {
        return @{ Ok = $false; Note = ('screenshot is ' + $size.W + 'x' + $size.H + ', a52s.json wants ' + $script:W + 'x' + $script:H) }
    }
    $pr = Test-Probes $Png $Name
    if (-not $pr.Ok) { return @{ Ok = $false; Note = $pr.Note; Sets = [int]$pr.Sets.Count } }
    return @{ Ok = $true; Note = ''; Set = $pr.Set }
}

function Save-Shot([string]$LocalName) {
    $local = Join-Path $script:RunDir $LocalName
    if (Test-Path -LiteralPath $local) { throw ('ADBWALK-REP: ' + $LocalName + ' exists already') }
    [void](Invoke-ShellReq ('screencap -p ' + $script:PhoneShot))
    $r = Invoke-Adb -AdbArgs @('pull', $script:PhoneShot, $local) -TimeoutSec 120
    [void](Invoke-Shell ('rm -f ' + $script:PhoneShot))
    if ($r.ExitCode -ne 0 -or $r.TimedOut -or -not (Test-Path -LiteralPath $local)) {
        $left = ''
        if (-not (Remove-LocalFile $local)) { $left = ', local file not deleted' }
        throw ('ADBWALK-REP: screenshot ' + (Get-AdbWhy $r) + $left)
    }
    return $local
}

function Save-Log([string]$LocalName) {
    # Filtered ON THE PHONE (app pid + emitter shapes), then pulled byte-exact. Returns a note ('' = pulled).
    $local = Join-Path $script:RunDir $LocalName
    if (Test-Path -LiteralPath $local) { throw ('ADBWALK-REP: ' + $LocalName + ' exists already') }
    $script:LastPullPid = ''
    $p = Invoke-Shell ('pidof ' + $script:Pkg)
    $ids = @(Get-Pids $p.StdOut)
    if ($ids.Count -eq 1) { $script:LastPullPid = [string]$ids[0] }
    if ($ids.Count -ne 1) {
        [System.IO.File]::WriteAllBytes($local, (New-Object byte[] 0))
        if ($ids.Count -eq 0) { return 'app not running at pull' }
        return 'several app pids at pull'
    }
    $w = Invoke-Shell (Get-LogPullCmd $ids[0])
    # The shell returns grep's status: 1 = no matching line (an empty file, the parser says no data), not an error.
    if ($w.TimedOut -or ($w.ExitCode -ne 0 -and $w.ExitCode -ne 1)) {
        [void](Invoke-Shell ('rm -f ' + $script:PhoneLog))
        throw ('ADBWALK-REP: filtered log write failed (exit ' + $w.ExitCode + '): ' + (Get-AdbWhy $w))
    }
    $r = Invoke-Adb -AdbArgs @('pull', $script:PhoneLog, $local) -TimeoutSec 120
    [void](Invoke-Shell ('rm -f ' + $script:PhoneLog))
    if ($r.ExitCode -ne 0 -or $r.TimedOut -or -not (Test-Path -LiteralPath $local)) {
        $left = ''
        if (-not (Remove-LocalFile $local)) { $left = ', local file not deleted' }
        throw ('ADBWALK-REP: log ' + (Get-AdbWhy $r) + $left)
    }
    return ''
}

function Write-TourFail($St, [string]$Part, [string]$Reason, $Num) {
    # Batch tourfix (contract I2): the ONE console + walk.log line of a failed tour pull, `  mem-tour <state> <part>: FAILED (<reason>)`, and
    # when the answer was parsed ($Num not $null) `; exits <a> <b> <c>, <r> lines on the phone, <k> candidates` and, when the phone clock rose,
    # `, logcat <ms> ms, prefilter <ms> ms, filter <ms> ms`. $Reason is a fixed text with whole numbers only, never phone text; $Num holds only
    # whole numbers. The recovery after the end, set before the line is written (a failed write keeps no old kind): 'ui' (one bounded
    # recovery with a BACK) for the s2 pulls in the photo chat (the open pull and the parts), else 'front' (only the app brought to the
    # front: no input was in flight).
    $line = '  mem-tour ' + $St.Name + ' ' + $Part + ': FAILED (' + $Reason + ')'
    if ($null -ne $Num) {
        $line += '; exits ' + $Num.A + ' ' + $Num.B + ' ' + $Num.C + ', ' + $Num.R + ' lines on the phone, ' + $Num.K + ' candidates'
        if ($null -ne $Num.Lm) { $line += ', logcat ' + $Num.Lm + ' ms, prefilter ' + $Num.Pm + ' ms, filter ' + $Num.Fm + ' ms' }
    }
    if (($St.Name -ceq 's2') -and ($Part -cne 'final pull')) { $script:MemTourRecover = 'ui' } else { $script:MemTourRecover = 'front' }
    Say-Log $line
}

function Stop-TourLog($St, [string]$Part, [string]$Reason, $Num = $null) {
    # Batch tourfix (contract I2): a failed tour pull writes its FAILED line (Write-TourFail), removes the three phone files (each its own
    # rm -f) and ends the tour.
    Write-TourFail $St $Part $Reason $Num
    [void](Invoke-Shell ('rm -f ' + $script:PhoneLog))
    [void](Invoke-Shell ('rm -f ' + $script:PhoneRaw))
    [void](Invoke-Shell ('rm -f ' + $script:PhoneCand))
    throw ('ADBWALK-REP: ' + $St.Name + ' ' + $Part + ': the filtered log write failed (' + $Reason + '): the tour ends')
}

function Save-TourLog([string]$LocalName, $St, [string]$Part) {
    # Batch tourfix (contract I2): the filtered log pull of the tour. The pid as Save-Log reads it; the command of Get-TourPullCmd with a local
    # limit of 3 x N + 20 s (longer than the phone's worst case 3 x N, so every stage on the phone has ended by its own timeout); its one answer
    # line checked in a fixed order (fail closed: Stop-TourLog, with the parsed numbers once they are read); the pull of the phone log as
    # Save-Log does it (a failed pull ends the tour); the answer checked against the pulled line count, and every pulled line checked against
    # $script:LogRe; one pulls entry for the state and one
    # console + walk.log line. Only fixed words and whole numbers reach a note, the console and walk.log. Returns a note ('' = pulled).
    $local = Join-Path $script:RunDir $LocalName
    if (Test-Path -LiteralPath $local) {
        # The recovery kind of this end: the rule of Write-TourFail.
        if (($St.Name -ceq 's2') -and ($Part -cne 'final pull')) { $script:MemTourRecover = 'ui' } else { $script:MemTourRecover = 'front' }
        throw ('ADBWALK-REP: ' + $LocalName + ' exists already')
    }
    $script:LastPullPid = ''
    $p = Invoke-Shell ('pidof ' + $script:Pkg)
    $ids = @(Get-Pids $p.StdOut)
    if ($ids.Count -eq 1) { $script:LastPullPid = [string]$ids[0] }
    if ($ids.Count -ne 1) {
        [System.IO.File]::WriteAllBytes($local, (New-Object byte[] 0))
        if ($ids.Count -eq 0) { return 'app not running at pull' }
        return 'several app pids at pull'
    }
    $cmd = Get-TourPullCmd ([string]$ids[0])
    if (-not $cmd) { Stop-TourLog $St $Part 'no pull command' }
    $n = [int]$script:Tm['memTourPullSec']
    $lim = 3 * $n + 20
    $w = Invoke-Shell $cmd $lim
    if ($w.TimedOut) { Stop-TourLog $St $Part ('no answer in ' + $lim + ' s') }
    # Exactly one line: the answer with one line end (LF, or CR LF), nothing before or after it; adb itself exits 0.
    $ans = [string]$w.StdOut
    if ($ans.EndsWith("`r`n", [System.StringComparison]::Ordinal)) { $ans = $ans.Substring(0, $ans.Length - 2) }
    elseif ($ans.EndsWith("`n", [System.StringComparison]::Ordinal)) { $ans = $ans.Substring(0, $ans.Length - 1) }
    else { $ans = '' }
    $m = [regex]::Match($ans, $script:TourAnswerRe)
    if ($w.ExitCode -ne 0 -or -not $m.Success) { Stop-TourLog $St $Part 'answer not readable' }
    $ns = [System.Globalization.NumberStyles]::None
    $a = [int]::Parse($m.Groups[1].Value, $ns, $script:Inv)
    $b = [int]::Parse($m.Groups[2].Value, $ns, $script:Inv)
    $c = [int]::Parse($m.Groups[3].Value, $ns, $script:Inv)
    $rc = [int]::Parse($m.Groups[4].Value, $ns, $script:Inv)
    $kc = [int]::Parse($m.Groups[5].Value, $ns, $script:Inv)
    $t0 = [decimal]::Parse($m.Groups[6].Value, $ns, $script:Inv)
    $t1 = [decimal]::Parse($m.Groups[7].Value, $ns, $script:Inv)
    $t2 = [decimal]::Parse($m.Groups[8].Value, $ns, $script:Inv)
    $t3 = [decimal]::Parse($m.Groups[9].Value, $ns, $script:Inv)
    # The parsed numbers for the FAILED line; the three times (whole ms) only when the phone clock rose.
    $num = @{ A = $a; B = $b; C = $c; R = $rc; K = $kc; Lm = $null; Pm = $null; Fm = $null }
    if ($t0 -le $t1 -and $t1 -le $t2 -and $t2 -le $t3) {
        $num.Lm = [long][decimal]::Floor(($t1 - $t0) / 1000000)
        $num.Pm = [long][decimal]::Floor(($t2 - $t1) / 1000000)
        $num.Fm = [long][decimal]::Floor(($t3 - $t2) / 1000000)
    }
    # toybox timeout: 137 = killed by signal 9, 124 = timed out otherwise, 127 = no such command.
    if ($a -eq 127) { Stop-TourLog $St $Part 'the phone has no timeout command' $num }
    if ($a -eq 124 -or $a -eq 137) { Stop-TourLog $St $Part ('logcat did not end in ' + $n + ' s') $num }
    if ($a -ne 0) { Stop-TourLog $St $Part ('logcat exit ' + $a) $num }
    if ($b -eq 124 -or $b -eq 137) { Stop-TourLog $St $Part ('the prefilter did not end in ' + $n + ' s') $num }
    if ($c -eq 124 -or $c -eq 137) { Stop-TourLog $St $Part ('the filter did not end in ' + $n + ' s') $num }
    if ($b -ne 0 -and $b -ne 1) { Stop-TourLog $St $Part ('prefilter exit ' + $b) $num }
    if ($c -ne 0 -and $c -ne 1) { Stop-TourLog $St $Part ('filter exit ' + $c) $num }
    if ($b -eq 1 -and $c -eq 0) { Stop-TourLog $St $Part 'filter matched with no candidate' $num }
    if (-not ($t0 -le $t1 -and $t1 -le $t2 -and $t2 -le $t3)) { Stop-TourLog $St $Part 'phone clock not readable' $num }
    # grep exits 0 exactly when it wrote a line: the candidates are a subset of the raw lines, and b = 0 exactly when there is a candidate.
    if (($kc -gt $rc) -or (($b -eq 0) -ne ($kc -ge 1))) { Stop-TourLog $St $Part 'answer not consistent' $num }
    $r = Invoke-Adb -AdbArgs @('pull', $script:PhoneLog, $local) -TimeoutSec 120
    [void](Invoke-Shell ('rm -f ' + $script:PhoneLog))
    if ($r.ExitCode -ne 0 -or $r.TimedOut -or -not (Test-Path -LiteralPath $local)) {
        $left = ''
        if (-not (Remove-LocalFile $local)) { $left = ', local file not deleted' }
        $why = 'log ' + (Get-AdbWhy $r) + $left
        Write-TourFail $St $Part $why $num
        throw ('ADBWALK-REP: ' + $St.Name + ' ' + $Part + ': ' + $why + ': the tour ends')
    }
    # The pulled lines: the LF bytes of the local file (ISO-8859-1 maps each byte to one char; an empty file = 0).
    # Every pulled line passes $script:LogRe as a .NET regex ([regex]::IsMatch: case-sensitive; a line is the text before its LF, so the $ of
    # $script:LogRe matches only at the end of the line, as grep matches a line without its LF), and the file is empty or ends with a LF. A
    # line the filter did not pass (for example "Binary file <name> matches" of a grep that ran its binary check) or a cut last line counts.
    # A local file that cannot be read (an exception of the read or of the check, for example a sharing violation on Windows) counts as one
    # refused line: the check below removes the local file and ends the tour.
    $nl = 0
    $nb = 0
    try {
        $txt = [System.Text.Encoding]::GetEncoding(28591).GetString([System.IO.File]::ReadAllBytes($local))
        $nl = $txt.Length - $txt.Replace("`n", '').Length
        $pl = $txt.Split([char]10)
        for ($q = 0; $q -lt ($pl.Length - 1); $q++) { if (-not [regex]::IsMatch($pl[$q], $script:LogRe)) { $nb++ } }
        if ($pl[$pl.Length - 1].Length -ne 0) { $nb++ }
    } catch { $nb = 1 }
    # The pulled lines are a subset of the candidates, c = 0 exactly when the filter wrote a line, and every pulled line passes the filter;
    # else the local file goes.
    if (($nl -gt $kc) -or (($c -eq 0) -ne ($nl -ge 1)) -or ($nb -ne 0)) {
        $left = ''
        if (-not (Remove-LocalFile $local)) { $left = ', local file not deleted' }
        Stop-TourLog $St $Part ('answer not consistent' + $left) $num
    }
    $lm = $num.Lm
    $pm = $num.Pm
    $fm = $num.Fm
    $St.Pulls.Add([ordered]@{ file = $LocalName; phoneLines = $rc; candidates = $kc; lines = [int]$nl; logcatMs = $lm; prefilterMs = $pm; filterMs = $fm })
    Say-Log ('  mem-tour ' + $St.Name + ' ' + $Part + ': ' + $rc + ' lines on the phone, ' + $kc + ' candidates, ' + $nl + ' pulled; logcat ' + $lm + ' ms, prefilter ' + $pm + ' ms, filter ' + $fm + ' ms')
    return ''
}

# ---------------------------------------------------------------- processes and memory
function Get-ServiceBlocks([string]$Text) {
    # A block starts at a line containing "ServiceRecord{".
    $blocks = New-Object System.Collections.Generic.List[string]
    $cur = $null
    foreach ($l in (Split-Lines $Text)) {
        if ($l.Contains('ServiceRecord{')) {
            if ($null -ne $cur) { $blocks.Add($cur.ToString()) }
            $cur = New-Object System.Text.StringBuilder
        }
        if ($null -ne $cur) { [void]$cur.AppendLine($l) }
    }
    if ($null -ne $cur) { $blocks.Add($cur.ToString()) }
    return $blocks
}

function Find-Renderer {
    # Only a CONFIRMED renderer is returned: RendererPid stays empty otherwise (never a guess).
    $o = @{ AppPid = $null; RendererPid = $null; Confirmed = $false; Note = ''; CandCount = 0
        OwnPsLines = (New-Object System.Collections.Generic.List[string]); RawLines = (New-Object System.Collections.Generic.List[string]) }
    $r = Invoke-Shell ('pidof ' + $script:Pkg)
    $ids = @(Get-Pids $r.StdOut)
    if ($ids.Count -eq 0) { $o.Note = 'app not running (pidof gave no pid)'; return $o }
    if ($ids.Count -gt 1) { $o.Note = 'pidof gave several pids'; return $o }
    $o.AppPid = [int]$ids[0]
    $ps = Invoke-Shell 'ps -A | grep -e sandboxed'
    if ($ps.TimedOut -or ($ps.ExitCode -ne 0 -and $ps.ExitCode -ne 1)) { $o.Note = 'ps -A failed (exit ' + $ps.ExitCode + ')'; return $o }
    $cands = @{}
    $providers = @{}
    foreach ($l in (Split-Lines $ps.StdOut)) {
        $tok = @((Get-Clean $l) -split '[ \t]+')
        if ($tok.Count -lt 3) { continue }
        $name = $tok[$tok.Count - 1]
        if ($tok[1] -cmatch '^[0-9]{1,9}\z' -and $name -cmatch '^([A-Za-z0-9_]+(\.[A-Za-z0-9_]+)+):sandboxed_process' -and $Matches[1].Length -le 100) {
            $cands[[int]$tok[1]] = (Get-Clean $l)
            $providers[$Matches[1]] = $true
        }
    }
    $o.CandCount = $cands.Count
    if ($cands.Count -eq 0) { $o.Note = 'no :sandboxed_process renderer found'; return $o }

    # 1) AOSP files an external isolated service under the CLIENT package: <our pkg>/...SandboxedProcessService0:0.
    $s = Invoke-Shell ('dumpsys activity services ' + $script:Pkg)
    if ($s.TimedOut -or $s.ExitCode -ne 0) { $o.Note = 'dumpsys activity services ' + $script:Pkg + ' failed (exit ' + $s.ExitCode + ')'; return $o }
    foreach ($l in (Split-Lines $s.StdOut)) {
        if ($l.Contains('ServiceRecord{') -or $l.Contains('app=ProcessRecord') -or $l.Contains('processName=') -or $l.Contains('packageName=')) { $o.RawLines.Add((Get-SafeNote (Get-Clean $l) 300)) }
    }
    $own = @{}
    foreach ($bl in (Get-ServiceBlocks $s.StdOut)) {
        $first = @(Split-Lines $bl)[0]
        if (-not $first.Contains('SandboxedProcessService')) { continue }
        if ($bl -cmatch 'app=ProcessRecord\{[0-9a-f]+ ([0-9]{1,9}):') {
            $rp = [int]$Matches[1]
            if ($cands.ContainsKey($rp)) { $own[$rp] = $true }
        }
    }
    foreach ($k in $own.Keys) { $o.OwnPsLines.Add((Get-SafeNote $cands[$k] 300)) }
    if ($own.Count -eq 1) {
        foreach ($k in $own.Keys) { $o.RendererPid = [int]$k }
        $o.Confirmed = $true
        return $o
    }
    if ($own.Count -gt 1) { $o.Note = [string]$own.Count + ' renderers filed under the app: cannot tell apart'; return $o }

    # 2) Fallback: blocks of the WebView provider package that name our pid or package as a client.
    $pe = [regex]::Escape($script:Pkg)
    $usRe = '(?<![A-Za-z0-9_.])(' + $o.AppPid + ':)?' + $pe + '(?![A-Za-z0-9_.])'
    $ours = @{}
    foreach ($prov in $providers.Keys) {
        $s2 = Invoke-Shell ('dumpsys activity services ' + $prov)
        if ($s2.TimedOut -or $s2.ExitCode -ne 0) { $o.Note = 'dumpsys activity services ' + $prov + ' failed (exit ' + $s2.ExitCode + ')'; return $o }
        foreach ($bl in (Get-ServiceBlocks $s2.StdOut)) {
            if ($bl -cnotmatch 'app=ProcessRecord\{[0-9a-f]+ ([0-9]{1,9}):') { continue }
            $rp = [int]$Matches[1]
            if ($cands.ContainsKey($rp) -and $bl -cmatch $usRe) { $ours[$rp] = $true }
        }
    }
    if ($ours.Count -eq 1) {
        foreach ($k in $ours.Keys) { $o.RendererPid = [int]$k }
        $o.Confirmed = $true
    } elseif ($ours.Count -gt 1) {
        $o.Note = [string]$ours.Count + ' renderers name the app: cannot tell apart'
    } else {
        $o.Note = 'renderer cannot be told apart (' + $cands.Count + ' sandboxed processes)'
    }
    return $o
}

function Save-Meminfo([int]$ProcId, [string]$LocalName) {
    $r = Invoke-Shell ('dumpsys meminfo ' + $ProcId)
    if ($r.ExitCode -ne 0 -or $r.TimedOut -or $r.StdOut -cnotmatch ('MEMINFO in pid ' + $ProcId + '[^0-9]')) {
        return ('dumpsys meminfo ' + $ProcId + ' gave no MEMINFO: ' + (Get-AdbWhy $r))
    }
    Write-RawFile (Join-Path $script:RunDir $LocalName) $r.StdOut
    return ''
}

# ---------------------------------------------------------------- restore state (survives a killed run)
function Get-DeviceFingerprint {
    # 16 hex chars of SHA-256 of the serial: ties a pending restore to one phone without storing the serial.
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try { $h = $sha.ComputeHash($script:Utf8.GetBytes($script:DevSerial)) } finally { $sha.Dispose() }
    return (([System.BitConverter]::ToString($h)).Replace('-', '').Substring(0, 16).ToLowerInvariant())
}

function Write-Pending {
    $d = [ordered]@{ device = (Get-DeviceFingerprint); stayOld = $script:StayOld; wifiTouched = [bool]$script:WifiTouched; pid = $PID; started = $script:StartedIso }
    # Temp file + move: a crash mid-write never leaves a half file.
    $tmp = $script:PendingPath + '.tmp'
    [System.IO.File]::WriteAllText($tmp, (ConvertTo-Json -InputObject $d -Depth 8), $script:Utf8)
    if ([System.IO.File]::Exists($script:PendingPath)) { [System.IO.File]::Replace($tmp, $script:PendingPath, [NullString]::Value) }
    else { [System.IO.File]::Move($tmp, $script:PendingPath) }
    $script:PendingWritten = $true
}

function Invoke-PendingRestore {
    if (-not [System.IO.File]::Exists($script:PendingPath)) { return }
    Say-Log 'pending restore file found: an interrupted run left the phone changed'
    try { $pd = Read-JsonFile $script:PendingPath } catch { Stop-Walk 'the pending restore file is unreadable: restore the phone by hand, then delete the file' }
    # A file of another phone (or an older file without a fingerprint) is never applied here.
    if (-not (Test-Ordinal ([string](Get-Field $pd 'device')) (Get-DeviceFingerprint))) {
        Stop-Walk ([System.IO.Path]::GetFileName($script:PendingPath) + ' belongs to another phone: attach that phone, or delete the file')
    }
    $so = [string](Get-Field $pd 'stayOld')
    $wt = (Get-Field $pd 'wifiTouched') -eq $true
    if ($so -cnotmatch '^([0-9]|1[0-5])\z') {
        if ($wt) { [void](Invoke-Shell 'svc wifi enable') }
        Stop-Walk 'the pending restore file has a stayOld outside 0..15 (file kept): fix or delete the file'
    }
    $ok = $true
    if ($wt) { $ok = ((Invoke-Shell 'svc wifi enable').ExitCode -eq 0) -and $ok }
    $ok = ((Invoke-Shell ('settings put global stay_on_while_plugged_in ' + $so)).ExitCode -eq 0) -and $ok
    if (-not $ok) { Stop-Walk 'cannot apply the pending restore file (kept): check the phone' }
    [System.IO.File]::Delete($script:PendingPath)
    Say-Log 'restored the phone state left by an interrupted run'
}

function Restore-Phone {
    # Phone commands first, console output last: on Ctrl+C a console write must not skip a restore.
    if (-not $script:PendingWritten) { return }
    $msgs = New-Object System.Collections.Generic.List[string]
    $allOk = $true
    if ($script:WifiTouched) {
        $ok1 = $false
        try { $ok1 = ((Invoke-Shell 'svc wifi enable').ExitCode -eq 0) } catch { }
        if ($ok1) { $msgs.Add('finally: Wi-Fi enabled') } else { $allOk = $false; $msgs.Add('finally: WARNING svc wifi enable failed: turn Wi-Fi on by hand') }
    }
    if ($null -ne $script:StayOld) {
        $cmd = 'settings put global stay_on_while_plugged_in ' + $script:StayOld
        $ok2 = $false
        try { $ok2 = ((Invoke-Shell $cmd).ExitCode -eq 0) } catch { }
        if ($ok2) { $msgs.Add('finally: stay_on_while_plugged_in restored to ' + $script:StayOld) }
        else { $allOk = $false; $msgs.Add('finally: WARNING restore failed: run "adb shell ' + $cmd + '" by hand') }
    }
    try { [void](Invoke-Shell ('rm -f ' + $script:PhoneShot)) } catch { }
    try { [void](Invoke-Shell ('rm -f ' + $script:PhoneLog)) } catch { }
    try { [void](Invoke-Shell ('rm -f ' + $script:PhoneRaw)) } catch { }
    try { [void](Invoke-Shell ('rm -f ' + $script:PhoneCand)) } catch { }
    # Batch walkauto: the phone file of the screen read (only an auto run writes it).
    if ($script:Mode -eq 'auto') { try { [void](Invoke-Shell ('rm -f ' + $script:PhoneUi)) } catch { } }
    if ($allOk) { try { [System.IO.File]::Delete($script:PendingPath) } catch { } }
    else { $script:RestoreFailed = $true; $msgs.Add('finally: the pending restore file is kept: the next run applies it first') }
    foreach ($m in $msgs) { try { Write-WalkLog $m; Say $m } catch { } }
}

# ---------------------------------------------------------------- reps
function New-Rep([string]$Step, [int]$Rep) {
    return @{ step = $Step; rep = $Rep; status = 'ok'; notes = (New-Object System.Collections.Generic.List[string]) }
}

function Add-Note($Rec, [string]$Text) {
    if ($Text) { $Rec.notes.Add((Protect-Text $Text)) }
}

function Get-Nn([int]$Rep) { return $Rep.ToString('00', $script:Inv) }

function Save-RunJson([bool]$Finished) {
    if ($script:Mode -ne 'walk' -or -not $script:RunDir -or -not $script:WalkStarted) { return }
    $doc = [ordered]@{ schema = 1; tool = 'adb-walk'; run = $script:RunName; mode = 'walk' }
    if ($script:Hook) { $doc['adbHook'] = $true }
    $doc['device'] = $script:DevInfo
    $doc['app'] = $script:AppInfo
    $flg = [ordered]@{ asked = $null; logged = 'not read'; ok = $true }
    if ($script:FlagsAsked) { $flg['asked'] = $script:FlagsAsked }
    if ($script:FlagsLogged) { $flg['logged'] = $script:FlagsLogged }
    $flg['ok'] = [bool]$script:FlagsOk
    if ($script:FlagsStop) { $flg['stop'] = $script:FlagsStop }
    $doc['flags'] = $flg
    $doc['repeats'] = $script:RepeatsN
    $doc['stepsRequested'] = [string[]]$script:StepsReq
    if ($script:SeedIdx.Count -gt 0) { $doc['seedIndex'] = [int[]]$script:SeedIdx }
    if ($script:HistSeedIdx -ge 0) { $doc['historySeed'] = [int]$script:HistSeedIdx }
    # Batch walktools2 (item 2): the fixed wait of coldstart-watch, only in a run that asked for the step (an old run.json is unchanged).
    if ($script:StepsReq -contains 'coldstart-watch') { $doc['coldstartWatch'] = [ordered]@{ waitSec = [int]$script:WatchWaitSec } }
    $doc['reps'] = $script:Reps
    $doc['memory'] = $script:Mem
    # Batch memtour (I3): the tour object, only in a run whose tour started (every old run.json is unchanged).
    if ($null -ne $script:MemTour) { $doc['memTour'] = Get-MemTourDoc }
    $doc['finished'] = $Finished
    Write-JsonFile (Join-Path $script:RunDir 'run.json') $doc
}

function Complete-Rep($Rec, [int]$Of) {
    $out = [ordered]@{ step = $Rec.step; rep = $Rec.rep; status = $Rec.status }
    foreach ($k in @('t0', 'stamp2', 'log', 'shot', 'shotPre', 'screen', 'screenOk', 'swipes', 'am')) { if ($Rec.ContainsKey($k)) { $out[$k] = $Rec[$k] } }
    # Batch fixb3 (item 4): the page requests of a history-seed rep (a whole number; 0 = no older page: the parser says "no data").
    if ($Rec.ContainsKey('pages')) { $out['pages'] = [int]$Rec['pages'] }
    # Batch walktools2 (item 2): the proof facts of a coldstart-watch rep (pids, front, the evidence pulls); no other rep has the key.
    if ($Rec.ContainsKey('watch')) { $out['watch'] = $Rec['watch'] }
    $full = ($Rec.notes -join ', ')
    $out['note'] = Get-SafeNote $full
    $script:Reps.Add($out)
    # error and no-screen both count toward the halt; only ok resets it.
    if ($Rec.status -eq 'error' -or $Rec.status -eq 'no-screen') {
        $script:ErrStreak++
        $script:NeedRecover = $true; $script:LastFailed = $true
    } elseif ($Rec.status -eq 'ok') {
        $script:ErrStreak = 0
        $script:NeedRecover = $false; $script:LastFailed = $false
    }
    # #46 r1 (S-W-1): a file-walk rep whose restart was PROVEN (the app is new and on Chats): no recovery BACK follows.
    if ($script:FileResetOk) { $script:FileResetOk = $false; $script:NeedRecover = $false; $script:LastFailed = $false }
    Save-RunJson $false
    $line = '[' + $Rec.step + ' ' + $Rec.rep + '/' + $Of + '] ' + $Rec.status
    if ($Rec.ContainsKey('am') -and $Rec['am'].Contains('totalTime')) { $line += ' TotalTime=' + $Rec['am']['totalTime'] }
    if ($full) { $line += ' - ' + (Get-SafeNote $full) }
    Say-Log $line
    if ($script:ErrStreak -ge 3 -and -not $script:Halted) {
        $script:Halted = $true
        Say-Log 'three failed reps in a row: the walk stops here (is the phone still attached, unlocked, the app in front?)'
    }
}

function Invoke-EnsureHome {
    # Bounded recovery. Focus FIRST: our app in front after a failure -> one BACK; a foreign window gets no key,
    # only the single "am start -W -n" that brings our app to the front. Returns: app in front.
    if (-not $script:NeedRecover) { return $true }
    $script:NeedRecover = $false
    $front = Test-AppFront
    if ($front -and $script:LastFailed) {
        Write-WalkLog 'recover: back once'
        if (Invoke-Back) { Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs' }
        $front = Test-AppFront
    }
    $script:LastFailed = $false
    if ($front) { return $true }
    Say-Log '  recover: the app is not in front: am start'
    [void](Invoke-Shell ('am start -W -n ' + $script:Comp) 60)
    Wait-Sec $script:Tm['coldStartSettleSec'] 'coldStartSettleSec'
    if (Test-AppFront) { return $true }
    $script:NeedRecover = $true
    return $false
}

function Reset-AppToChats {
    # After a tab rep that failed past its tab tap (or a cal-11 that failed): Wallet, Account or Apps may be in front,
    # and the recovery BACK would only move the task to the back (am start -W then resumes the same view). A cold start
    # always boots on the Chats tab. The coldstart pair of commands; Invoke-Shell, so this never throws on a failed exit.
    [void](Invoke-Shell ('am force-stop ' + $script:Pkg))
    [void](Invoke-Shell ('am start -W -n ' + $script:Comp) 60)
    Wait-Sec $script:Tm['coldStartSettleSec'] 'coldStartSettleSec'
    Say-Log '  tab step: the app was restarted after a failed tab rep (a cold start lands on Chats)'
    # -Flags: the new process has no proven switch state: the run ends here (no re-proof).
    if ($script:FlagsAsked) { Stop-Flags 'unproven-process' }
}

function Invoke-ShotCheck($Rec, [string]$Expect, [switch]$DropOnFail) {
    # -DropOnFail (tab steps): a PNG whose probe check fails is deleted and not recorded (it may show Wallet or Account).
    if ($Expect) { $Rec['screen'] = $Expect }
    # Focus BEFORE screencap: a foreign window is never photographed.
    if (-not (Test-AppFront)) {
        if ($Expect) { $Rec['screenOk'] = $false }
        if ($Rec.status -eq 'ok') { $Rec.status = 'no-screen' }
        Add-Note $Rec 'foreign window in front (no screenshot)'
        return
    }
    $name = 'shot-' + $Rec.step + '-' + (Get-Nn $Rec.rep) + '.png'
    $local = Save-Shot $name
    if (-not (Test-AppFront)) {
        $gone = Remove-LocalFile $local
        if ($Expect) { $Rec['screenOk'] = $false }
        if ($Rec.status -eq 'ok') { $Rec.status = 'no-screen' }
        if ($gone) { Add-Note $Rec 'foreign window during the screenshot (PNG deleted)' }
        else { Add-Note $Rec 'foreign window during the screenshot, local file not deleted' }
        return
    }
    $dropped = $false
    if (-not $DropOnFail) { $Rec['shot'] = $name }
    if ($Expect) {
        $chk = Test-Screen $local $Expect
        $Rec['screenOk'] = [bool]$chk.Ok
        if (-not $chk.Ok) {
            if ($Rec.status -eq 'ok') { $Rec.status = 'no-screen' }
            if ($DropOnFail) {
                $dropped = $true
                if (Remove-LocalFile $local) { Add-Note $Rec ('PNG deleted: ' + $chk.Note) }
                else { Add-Note $Rec ($chk.Note + ', local file not deleted') }
            } else {
                Add-Note $Rec $chk.Note
            }
        }
    }
    if ($DropOnFail -and -not $dropped) { $Rec['shot'] = $name }
}

function Invoke-LogPull($Rec) {
    $name = 'android-walk-' + $Rec.step + '-' + (Get-Nn $Rec.rep) + '.txt'
    $n = Save-Log $name
    $Rec['log'] = $name
    if ($n) { Add-Note $Rec $n }
    # -Flags: every other rep must come from the process whose state line was read (a coldstart rep proves its own).
    if ($script:FlagsAsked -and $Rec.step -cne 'coldstart') { Assert-FlagsPid $Rec }
}

function Assert-FlagsPid($Rec) {
    if ($script:LastPullPid -and $script:FlagsPid -and (Test-Ordinal $script:LastPullPid $script:FlagsPid)) { return }
    Add-Note $Rec 'app process changed after the switch state was proven'
    $Rec.status = 'error'
    Complete-Rep $Rec $script:RepeatsN
    Stop-Flags 'unproven-process'
}

function Add-AmResult($Rec, $Am) {
    if ($Am.Am.Count -gt 0) { $Rec['am'] = $Am.Am }
    foreach ($n in $Am.Notes) { Add-Note $Rec $n }
}

function Get-FlagStates([string]$Path) {
    # The state lines of one pulled log (anchored, case-sensitive); each is RE-BUILT from its four captured digits
    # (warmidle=N sparerearm=N sparekeep=N noemptydetail=N). No raw line is kept. Unreadable = no state line.
    $out = New-Object System.Collections.Generic.List[string]
    try {
        if ((Test-Path -LiteralPath $Path -PathType Leaf) -and (New-Object System.IO.FileInfo($Path)).Length -le 4194304) {
            foreach ($line in ([regex]::Split([System.IO.File]::ReadAllText($Path), '\r\n|\n|\r'))) {
                if ($line.Length -gt 1000) { continue }
                $m = [regex]::Match($line, $script:FlagLineRe)
                if ($m.Success) {
                    $out.Add('warmidle=' + $m.Groups[1].Value + ' sparerearm=' + $m.Groups[2].Value + ' sparekeep=' + $m.Groups[3].Value + ' noemptydetail=' + $m.Groups[4].Value)
                }
            }
        }
    } catch { return @() }
    return $out.ToArray()
}

function Update-FlagsLogged($Rec) {
    # After a coldstart rep's log pull: run.json flags.logged = the last state line of that start. With -Flags a
    # different state line ENDS THE RUN: the rep is recorded as an error, then Stop-Flags (Stop-Walk throws
    # ADBWALK-STOP, which Invoke-Step rethrows and the main catch / finally handle: restore, run.json, exit 1).
    # Without -Flags this only records the state.
    if (-not $Rec.ContainsKey('log')) { return }
    $states = @(Get-FlagStates (Join-Path $script:RunDir $Rec['log']))
    if ($states.Count -eq 0) {
        # -Flags: a coldstart rep is a NEW process: its own log must hold its state line (none, an unreadable or an
        # oversized file = not proven).
        if ($script:FlagsAsked) {
            Add-Note $Rec 'no switch state line in the log of this start'
            $Rec.status = 'error'
            Complete-Rep $Rec $script:RepeatsN
            Stop-Flags 'no-state-line'
        }
        return
    }
    $script:FlagsLogged = $states[$states.Count - 1]
    if ($script:FlagsAsked) {
        foreach ($st in $states) {
            if (-not (Test-Ordinal $st $script:FlagsAskedState)) {
                $script:FlagsLogged = $st
                Add-Note $Rec 'switch state differs from the asked state'
                $Rec.status = 'error'
                Complete-Rep $Rec $script:RepeatsN
                Stop-Flags 'state-differs'
            }
        }
        $script:FlagsPid = $script:LastPullPid
    }
}

function Stop-Flags([string]$Code) {
    # A -Flags stop: fixed words on the console and in walk.log (STOP: ...), flags.stop in run.json, exit 1, no step.
    $script:FlagsOk = $false
    $script:FlagsStop = $Code
    $text = [string]$script:FlagsStopText[$Code]
    if ($Code -ceq 'state-differs') { $text += ': asked ' + $script:FlagsAskedState + ', logged ' + $script:FlagsLogged }
    Stop-Walk $text
}

function Invoke-FlagsSetup {
    # Batch perfb1toggle. Called only from Invoke-Walk, only when -Flags was given; the ONE place that builds the
    # perfb1flags start. The app STORES the state at the extra start and acts at the NEXT start (cold start below).
    if (-not $script:FlagsAsked) { return }
    Say-Log ('flags: asking the app for ' + $script:FlagsAskedState + ' (the four developer preferences stay changed after the run)')
    # The extra always arrives at a fresh launch: force-stop first.
    [void](Invoke-ShellReq ('am force-stop ' + $script:Pkg))
    [void](Invoke-ShellReq 'logcat -c')
    $r = Invoke-Shell ('am start -n ' + $script:Comp + ' --es perfb1flags ' + $script:FlagsAsked) 60
    $am = Read-AmOutput ($r.StdOut + "`n" + $r.StdErr)
    if ($r.ExitCode -ne 0 -or $r.TimedOut -or $am.Error) { Stop-Flags 'start-failed' }
    foreach ($amNote in $am.Notes) { if ($amNote.Contains('intent not delivered')) { Stop-Flags 'start-failed' } }
    if (-not (Wait-LogCount 'flagsstored' ($script:FlagsStoredWaitSec * 1000))) { Stop-Flags 'not-stored' }
    Say-Log '  flags: a stored line was seen (the count is not pid-scoped; the proof is the read-back below)'
    # The app writes its preferences asynchronously: a short wait before the force-stop.
    Wait-Ms $script:FlagsStoreSettleMs 'FlagsStoreSettleMs'
    [void](Invoke-ShellReq ('am force-stop ' + $script:Pkg))
    [void](Invoke-ShellReq 'logcat -c')
    [void](Invoke-ShellReq ('am start -W -n ' + $script:Comp) 60)
    if (-not (Wait-LogCount 'flagsstate' ($script:FlagsStateWaitSec * 1000))) { Stop-Flags 'no-state-line' }
    Wait-Sec $script:Tm['coldStartSettleSec'] 'coldStartSettleSec'
    $note = ''
    try { $note = Save-Log $script:FlagsPull } catch { Stop-Flags 'pull-failed' }
    if ($note) { Stop-Flags 'no-state-line' }
    $states = @(Get-FlagStates (Join-Path $script:RunDir $script:FlagsPull))
    if ($states.Count -eq 0) { Stop-Flags 'no-state-line' }
    $script:FlagsLogged = $states[$states.Count - 1]
    foreach ($st in $states) {
        if (-not (Test-Ordinal $st $script:FlagsAskedState)) { $script:FlagsLogged = $st; Stop-Flags 'state-differs' }
    }
    $script:FlagsPid = $script:LastPullPid
    $script:FlagsOk = $true
    Save-RunJson $false
    Say-Log ('  flags: the app logged ' + $script:FlagsLogged + ' - equal to the asked state')
}

function Invoke-ColdstartRep($Rec) {
    [void](Invoke-ShellReq ('am force-stop ' + $script:Pkg))
    Wait-Sec $script:Tm['coldStartIdleSec'] 'coldStartIdleSec'
    [void](Invoke-ShellReq 'logcat -c')
    $r = Invoke-ShellReq ($script:StampCmd + '; am start -W -n ' + $script:Comp) 60
    $am = Read-AmOutput ($r.StdOut + "`n" + $r.StdErr)
    Add-AmResult $Rec $am
    Set-RepStamp $Rec $r.StdOut
    if ($am.Error) { throw ('ADBWALK-REP: am: ' + $am.Error) }
    $limit = $script:Tm['coldStartTimeoutSec']
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $seen = $false
    while ($sw.Elapsed.TotalSeconds -lt $limit) {
        $p = Invoke-Shell $script:PollCmd
        if ((Get-Clean $p.StdOut) -cmatch '^([0-9]{1,9})' -and [int]$Matches[1] -gt 0) { $seen = $true; break }
        Start-Sleep -Seconds 1
    }
    if ($seen) { Write-WalkLog ('boot line after ' + [int]$sw.Elapsed.TotalSeconds + ' s') }
    else { Add-Note $Rec ('no boot line within ' + $limit + ' s') }
    Wait-Sec $script:Tm['coldStartSettleSec'] 'coldStartSettleSec'
    Invoke-ShotCheck $Rec 'home'
    Invoke-LogPull $Rec
    Update-FlagsLogged $Rec
}

function Save-WatchPull([string]$Cmd, [string]$LocalName) {
    # Batch walktools2 (item 2): one filtered write on the phone (an allowlisted whole string: the events pull, or Get-LogPullCmd of the
    # pid of the start), the pull to the run folder, rm -f. Returns '' when the file was pulled, else fixed words (never throws on a
    # failed command: the caller records the failure; a refused command still stops the run in Assert-AdbCommand).
    $local = Join-Path $script:RunDir $LocalName
    if (Test-Path -LiteralPath $local) { return ($LocalName + ' exists already') }
    $w = Invoke-Shell $Cmd
    # grep's status: 1 = no matching line (an empty file), not an error. #46 r1 F-7: only with an empty stderr (adb itself also exits 1,
    # with its own text on stderr: that is a failed write).
    if ($w.TimedOut -or ($w.ExitCode -ne 0 -and -not ($w.ExitCode -eq 1 -and [string]::IsNullOrWhiteSpace([string]$w.StdErr)))) {
        [void](Invoke-Shell ('rm -f ' + $script:PhoneLog))
        return ('filtered write failed (exit ' + $w.ExitCode + ')')
    }
    $r = Invoke-Adb -AdbArgs @('pull', $script:PhoneLog, $local) -TimeoutSec 120
    [void](Invoke-Shell ('rm -f ' + $script:PhoneLog))
    if ($r.ExitCode -ne 0 -or $r.TimedOut -or -not (Test-Path -LiteralPath $local)) {
        $left = ''
        if (-not (Remove-LocalFile $local)) { $left = ', local file not deleted' }
        return ((Get-AdbWhy $r) + $left)
    }
    return ''
}

function Save-WatchEvidence($Rec) {
    # Batch walktools2 (item 2): a start that was NOT proven. BEFORE any command that can clear a buffer (the next rep's logcat -c):
    # (1) the system events (the ONE events pull, android-walk-coldstart-watch-NN-events.txt), (2) the app log of the pid of the start
    # (the existing filtered pull Get-LogPullCmd, android-walk-coldstart-watch-NN.txt; no pid read = not pulled). A failed pull = the rep
    # is an error (the parser: "no data", exit 2). No screenshot, no tap, no key.
    $w = $Rec['watch']
    $nn = Get-Nn $Rec.rep
    $evName = 'android-walk-coldstart-watch-' + $nn + '-events.txt'
    $e1 = Save-WatchPull $script:WatchEventsCmd $evName
    if ($e1) { $w['eventsPull'] = 'failed'; Add-Note $Rec ('events pull: ' + $e1) }
    else { $w['eventsPull'] = 'ok'; $w['events'] = $evName }
    if ($w.Contains('pid')) {
        $lgName = 'android-walk-coldstart-watch-' + $nn + '.txt'
        $e2 = Save-WatchPull (Get-LogPullCmd ([string]$w['pid'])) $lgName
        if ($e2) { $w['logPull'] = 'failed'; Add-Note $Rec ('app log pull: ' + $e2) }
        else { $w['logPull'] = 'ok'; $Rec['log'] = $lgName }
    } else {
        $w['logPull'] = 'nopid'
    }
    if ($w['eventsPull'] -ne 'ok' -or $w['logPull'] -eq 'failed') { $Rec.status = 'error' }
}

function Test-WatchPidof($R, [bool]$Stamped) {
    # Batch walktools2 (#46 r1 F-1): a pidof answer that can be read: no timeout, no stderr text, exit 0 with pids of digits only, or
    # exit 1 with no output (no process). $Stamped: the first line is the phone stamp (stamp2 + pidof), the pids follow it.
    if ($R.TimedOut -or -not [string]::IsNullOrWhiteSpace([string]$R.StdErr)) { return $false }
    $t = Get-Clean $R.StdOut
    if ($Stamped) {
        $i = $t.IndexOf([char]10)
        if ($i -lt 0) { $t = '' } else { $t = Get-Clean $t.Substring($i + 1) }
    }
    if ($R.ExitCode -eq 1) { return ($t -eq '') }
    if ($R.ExitCode -eq 0) { return ($t -cmatch '^[0-9]{1,9}([ \t]+[0-9]{1,9})*\z') }
    return $false
}

function Invoke-ColdWatchRep($Rec) {
    # Batch walktools2 (item 2): one cold start that keeps its evidence. am force-stop, coldStartIdleSec, logcat -c, the stamp + am
    # start -W (t0), pidof at once (pid P: exactly one pid of digits), the FIXED wait $script:WatchWaitSec, the stamp + pidof (stamp2),
    # the focus check. Proven = ONE pid after the wait and it is P, AND our app in front. Not proven = Save-WatchEvidence at once.
    # A failed command after the start is a note (the rep is an error after the evidence). #46 r1 F-1: a pidof answer that cannot be
    # read (timeout, stderr text, another exit, a token that is no pid) is read ONCE more, then the rep is an error. F-2: pidInAfter =
    # P is among the pids after the wait (the parser gives no "ends" class while P lives). F-4: everything after the start sits in a
    # try / finally: when anything throws there (an IO error of the walk log, Ctrl+C) the finally saves the evidence ONCE, unless proven.
    $w = [ordered]@{ proven = $false }
    $Rec['watch'] = $w
    [void](Invoke-ShellReq ('am force-stop ' + $script:Pkg))
    Wait-Sec $script:Tm['coldStartIdleSec'] 'coldStartIdleSec'
    [void](Invoke-ShellReq 'logcat -c')
    $bad = $false
    $saved = $false
    try {
        $r = Invoke-Shell ($script:StampCmd + '; am start -W -n ' + $script:Comp) 60
        $p = Invoke-Shell ('pidof ' + $script:Pkg)
        if (-not (Test-WatchPidof $p $false)) {
            Add-Note $Rec ('pidof after the start not readable (exit ' + $p.ExitCode + '), read again')
            $p = Invoke-Shell ('pidof ' + $script:Pkg)
        }
        $pOk = Test-WatchPidof $p $false
        if (-not $pOk) { Add-Note $Rec ('pidof after the start failed (exit ' + $p.ExitCode + ')'); $bad = $true }
        $am = Read-AmOutput ($r.StdOut + "`n" + $r.StdErr)
        Add-AmResult $Rec $am
        $s = Read-Stamp $r.StdOut
        if ($s.T0) { $Rec['t0'] = $s.T0 } else { Add-Note $Rec $s.Note; $bad = $true }
        if ($r.ExitCode -ne 0 -or $r.TimedOut) { Add-Note $Rec ('am start -W failed (exit ' + $r.ExitCode + ')'); $bad = $true }
        if ($am.Error) { Add-Note $Rec ('am: ' + $am.Error); $bad = $true }
        $ids = @()
        if ($pOk) { $ids = @(Get-Pids $p.StdOut) }
        $w['pidsAtStart'] = $ids.Count
        if ($ids.Count -eq 1) { $w['pid'] = [int]$ids[0] }
        Wait-Sec $script:WatchWaitSec 'coldstart-watch fixed wait'
        $r2 = Invoke-Shell ($script:StampCmd + '; pidof ' + $script:Pkg)
        $s2 = Read-Stamp $r2.StdOut
        if ($s2.T0) { $Rec['stamp2'] = $s2.T0 } else { Add-Note $Rec ($s2.Note + ' (stamp2)'); $bad = $true }
        $after = @()
        if (Test-WatchPidof $r2 $true) { $after = @(Get-Pids $r2.StdOut) }
        else { Add-Note $Rec ('pidof after the wait failed (exit ' + $r2.ExitCode + ')'); $bad = $true }
        $w['pidsAfter'] = $after.Count
        $w['pidInAfter'] = [bool]($w.Contains('pid') -and (@($after) -ccontains ([string]$w['pid'])))
        $w['samePid'] = [bool]($w.Contains('pid') -and $after.Count -eq 1 -and (Test-Ordinal ([string]$after[0]) ([string]$w['pid'])))
        $w['front'] = [bool](Test-AppFront)
        $w['proven'] = [bool]($w['samePid'] -and $w['front'])
        if (-not $w['proven']) {
            if (-not $w.Contains('pid')) { Add-Note $Rec ('not proven: no single pid right after the start (' + $ids.Count + ' pids)') }
            elseif ($w['samePid']) { Add-Note $Rec 'not proven: the process is alive, our app is not in front' }
            elseif ($after.Count -eq 0) { Add-Note $Rec 'not proven: the process of the start is gone' }
            elseif ($w['pidInAfter']) { Add-Note $Rec 'not proven: more than one pid after the wait' }
            else { Add-Note $Rec 'not proven: another pid after the wait' }
            $saved = $true
            Save-WatchEvidence $Rec
        }
    } finally {
        # F-4: reached with $saved false and not proven only when something threw after the start. ONE evidence save; its own error
        # is a note (the first error goes on to Invoke-Step, which makes the rep an error).
        if ((-not $saved) -and (-not $w['proven'])) {
            $saved = $true
            $Rec.status = 'error'
            try { Save-WatchEvidence $Rec } catch { Add-Note $Rec ('evidence after an error: ' + $_.Exception.GetType().Name) }
        }
    }
    if ($bad) { $Rec.status = 'error' }
}

function Invoke-ChatRep($Rec, [string]$How) {
    [void](Invoke-ShellReq 'logcat -c')
    if ($How -eq 'intent') {
        $r = Invoke-ShellReq ($script:StampCmd + '; am start -n ' + $script:Comp + ' --es fa ' + (Get-Seed ($Rec.rep - 1)))
        $am = Read-AmOutput ($r.StdOut + "`n" + $r.StdErr)
        Add-AmResult $Rec $am
        Set-RepStamp $Rec $r.StdOut
        if ($am.Error) { throw ('ADBWALK-REP: am: ' + $am.Error) }
    } else {
        Assert-AppFront
        $r = Invoke-ShellReq ($script:StampCmd + '; ' + (Get-TapText 'chatRow1'))
        Set-RepStamp $Rec $r.StdOut
    }
    Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
    Invoke-ShotCheck $Rec 'chat'
    Invoke-LogPull $Rec
    Invoke-BackReq
    Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs'
}

function Invoke-ScrollRep($Rec) {
    if ($script:ScrollOpen) {
        if ($Rec.rep -eq 1) { throw ('ADBWALK-REP: ' + $script:ScrollOpen) }
        throw ('ADBWALK-SKIP: ' + $script:ScrollWhat + ' did not open (see rep 1)')
    }
    [void](Invoke-ShellReq 'logcat -c')
    Assert-AppFront
    $r = Invoke-ShellReq ($script:StampCmd + '; ' + (Get-SwipeText 'chatOlder'))
    Set-RepStamp $Rec $r.StdOut
    Wait-Ms $script:Tm['scrollSettleMs'] 'scrollSettleMs'
    Assert-AppFront
    [void](Invoke-ShellReq (Get-SwipeText 'chatNewer'))
    Wait-Ms $script:Tm['scrollSettleMs'] 'scrollSettleMs'
    Invoke-ShotCheck $Rec 'chat'
    if ($Rec.step -ceq 'scroll-image' -and $Rec.ContainsKey('shot')) {
        # The image chat must be a dev-seed chat, but a wrong address would photograph a real contact: no PNG is kept.
        $png = Join-Path $script:RunDir ([string]$Rec['shot'])
        $Rec.Remove('shot')
        if (Remove-LocalFile $png) { Add-Note $Rec 'PNG deleted (scroll-image keeps no screenshot until the image seed exists)' }
        else { Add-Note $Rec 'PNG not deleted: local file not deleted' }
    }
    Invoke-LogPull $Rec
}

function Invoke-ResumeRep($Rec, [int]$WaitSec, [int]$TapWaitMs, [switch]$DropOnFail) {
    # $TapWaitMs: the wait between the resume and the chat tap; -1 = the old 2 s of the resume rows (unchanged).
    # -DropOnFail (resume-now, resume-3s only): a chat PNG whose probe check fails is deleted (the tap may have hit Wallet).
    [void](Invoke-ShellReq 'input keyevent 3')
    Wait-Sec $WaitSec 'resume wait'
    [void](Invoke-ShellReq 'logcat -c')
    $r = Invoke-ShellReq ('am start -W -n ' + $script:Comp) 60
    $am = Read-AmOutput ($r.StdOut + "`n" + $r.StdErr)
    Add-AmResult $Rec $am
    if ($am.Error) { throw ('ADBWALK-REP: am: ' + $am.Error) }
    if ($TapWaitMs -lt 0) { Wait-Sec 2 'after resume' } else { Wait-Ms $TapWaitMs 'after resume' }
    Assert-AppFront
    $r2 = Invoke-ShellReq ($script:StampCmd + '; ' + (Get-TapText 'chatRow1'))
    Set-RepStamp $Rec $r2.StdOut
    Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
    Invoke-ShotCheck $Rec 'chat' -DropOnFail:$DropOnFail
    Invoke-LogPull $Rec
    Invoke-BackReq
    Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs'
}

function Get-PreCheckText([string]$Expect, $Chk, [string]$Left) {
    # Batch walktools (item 2): the text of the pre-check failure. The old form keeps the old words byte for byte. The sets form is shorter
    # (no "before the input the ... screen", no "no set matches: ") so that the counts of EVERY set fit the 120 characters of a rep note after
    # the two notes a -HistorySeed rep already holds: "PNG deleted (home check), restart proven before this rep, " (24 + 2 + 30 + 2 = 58) + "chat check
    # failed: " (19) + "light 2/4 (4), dark 0/4 (4)" (27, two sets of 4 probes) + " (PNG deleted)" (14) = 118. With the longer tail " (local file not
    # deleted)" (25) the total is 129 and Get-SafeNote cuts the END: the last 9 characters of the tail, the counts stay whole.
    if ($Chk.Sets -gt 0) { return ('ADBWALK-NOSCREEN: ' + $Expect + ' check failed: ' + ($Chk.Note -replace '^no set matches: ', '') + $Left) }
    return ('ADBWALK-NOSCREEN: before the input the ' + $Expect + ' screen check failed: ' + $Chk.Note + $Left)
}

function Invoke-PreCheck($Rec, [string]$Expect) {
    # The screen check BEFORE the input: focus first, then one screenshot (shot-<step>-NN-pre.png) and its probes.
    # A failed check stops the rep before any input (no-screen) and DELETES the PNG: the screen may be Wallet or
    # Account. Only a PNG that passed is kept (shotPre). A failed check is re-calibrated with -Calibrate.
    if (-not (Test-AppFront)) { throw 'ADBWALK-NOSCREEN: foreign window in front (no screenshot, input skipped)' }
    $name = 'shot-' + $Rec.step + '-' + (Get-Nn $Rec.rep) + '-pre.png'
    $local = Save-Shot $name
    if (-not (Test-AppFront)) {
        if (Remove-LocalFile $local) { throw 'ADBWALK-NOSCREEN: foreign window during the screenshot (PNG deleted)' }
        throw 'ADBWALK-NOSCREEN: foreign window during the screenshot, local file not deleted'
    }
    $chk = Test-Screen $local $Expect
    if (-not $chk.Ok) {
        $left = ' (PNG deleted)'
        if (-not (Remove-LocalFile $local)) { $left = ' (local file not deleted)' }
        throw (Get-PreCheckText $Expect $chk $left)
    }
    $Rec['shotPre'] = $name
}

function Invoke-OpenSeedChat([int]$K) {
    # A seed chat by the notification intent fa (the only entry besides a tap, DECISIONS 1521).
    $r = Invoke-ShellReq ('am start -n ' + $script:Comp + ' --es fa ' + (Get-Seed $K))
    $am = Read-AmOutput ($r.StdOut + "`n" + $r.StdErr)
    if ($am.Error) { throw ('ADBWALK-REP: am: ' + $am.Error) }
    Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
}

function Invoke-ChatInfoRep($Rec) {
    # Seed chat k-1 by fa, the chat check, then the tap on the chat header: Chat info opens. Then BACK twice.
    [void](Invoke-ShellReq 'logcat -c')
    Invoke-OpenSeedChat ($Rec.rep - 1)
    Invoke-PreCheck $Rec 'chat'
    Assert-AppFront
    $r = Invoke-ShellReq ($script:StampCmd + '; ' + (Get-TapText 'chatHeader'))
    Set-RepStamp $Rec $r.StdOut
    Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
    Invoke-ShotCheck $Rec 'chatinfo'
    Invoke-LogPull $Rec
    # A Chat info page that did not open gets no BACK of its own (a second BACK on home would leave the app).
    if ($Rec['screenOk']) {
        Invoke-BackReq
        Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs'
    }
    Invoke-BackReq
    Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs'
}

function Invoke-TabRep($Rec) {
    # From Chats: the tap on one bottom tab (t0), then the tap on Chats. The screenshot is taken on Chats only:
    # the tabs Apps, Wallet and Account show TEST account data. Each view change is confirmed by the app's own
    # frames log line (no timer alone): the Chats tap goes out only after the tab (and for Account the SettingsPage)
    # showed, the screenshot only after Chats came back, and a screenshot that fails the home check is deleted.
    $tap = $script:TabNames[$Rec.step]
    $key = $script:TabFrames[$Rec.step]
    $to = 3 * $script:Tm['tabSettleMs']
    [void](Invoke-ShellReq 'logcat -c')
    Invoke-PreCheck $Rec 'home'
    Assert-AppFront
    $r = Invoke-ShellReq ($script:StampCmd + '; ' + (Get-TapText $tap))
    # From here on the tab may be in front: a failure of any kind restarts the app (it boots on Chats), then rethrows.
    $tapped = $true
    $reset = $false
    try {
        Set-RepStamp $Rec $r.StdOut
        if (-not (Wait-LogCount $key $to)) { throw ('ADBWALK-REP: the ' + $key + ' tab did not show (no frames line): no tap back, no screenshot') }
        if ($key -eq 'account') {
            if (-not (Wait-LogCount 'settings' $to)) { throw 'ADBWALK-REP: the account settings page did not show (no frames line): no tap back, no screenshot' }
        }
        Assert-AppFront
        [void](Invoke-ShellReq (Get-TapText 'tabChats'))
        if ($key -eq 'account') {
            if (-not (Wait-LogCount 'settingsclosed' $to)) { throw 'ADBWALK-REP: the account settings page did not close (no close line): no screenshot' }
        }
        if (-not (Wait-LogCount 'chats' $to)) { throw 'ADBWALK-REP: Chats did not come back (no frames line): no screenshot' }
        Wait-Ms 300 'after the Chats frames line'
        Invoke-ShotCheck $Rec 'home' -DropOnFail
        Invoke-LogPull $Rec
        # The home check failed (the PNG is deleted, the rep is no-screen): the view is unknown, restart on Chats.
        if ($Rec['screenOk'] -ne $true) { $reset = $true; Reset-AppToChats }
    } catch {
        if ($tapped -and -not $reset -and -not ([string]$_.Exception.Message).StartsWith('ADBWALK-STOP:')) { Reset-AppToChats }
        throw
    }
}

function Invoke-HistoryRep($Rec) {
    # Seed chat k+4 (seeds 5..9: no other step opens them, so each rep starts at the newest page) by fa, the chat check,
    # then swipes to older messages until the chat shell asked for 3 older pages or historyMaxSwipes is reached.
    # t0 = the first swipe. The rep ends with BACK: the chat is closed after the rep.
    [void](Invoke-ShellReq 'logcat -c')
    Invoke-OpenSeedChat ($Rec.rep + 4)
    Invoke-PreCheck $Rec 'chat'
    $c0 = Get-LoadMoreCount
    if ($null -eq $c0) { throw 'ADBWALK-REP: cannot count the page requests in the phone log' }
    $k = 0
    $got = 0
    while ($k -lt $script:Tm['historyMaxSwipes']) {
        Assert-AppFront
        if ($k -eq 0) {
            $r = Invoke-ShellReq ($script:StampCmd + '; ' + (Get-SwipeText 'historyOlder'))
            Set-RepStamp $Rec $r.StdOut
        } else {
            [void](Invoke-ShellReq (Get-SwipeText 'historyOlder'))
        }
        $k++
        $Rec['swipes'] = $k
        Wait-Ms $script:Tm['historySwipeMs'] 'historySwipeMs'
        $c = Get-LoadMoreCount
        if ($null -eq $c) { throw 'ADBWALK-REP: cannot count the page requests in the phone log' }
        $got = $c - $c0
        if ($got -ge 3) { break }
    }
    if ($got -lt 3) { Add-Note $Rec ('only ' + $got + ' page requests after ' + $k + ' swipes') }
    Wait-Ms $script:Tm['scrollSettleMs'] 'scrollSettleMs'
    Invoke-ShotCheck $Rec 'chat'
    Invoke-LogPull $Rec
    Invoke-BackReq
    Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs'
}

function Invoke-HistorySeedStep {
    # Batch fixb3 (item 4): the step history on ONE named dev-seed chat (-HistorySeed k), reps named history-seed-kNN. Like history: after a
    # failed rep, one bounded recovery.
    Invoke-Step $script:HistorySeedStep $script:RepeatsN $true
    if ($script:NeedRecover -and -not $script:Halted) { [void](Invoke-EnsureHome) }
    # Review round 2 (NIT 5): no reset PNG of the proven restarts stays in the run folder (as open-seed and the file steps).
    Clear-FileStepPngs
}

function Invoke-HistorySeedRestart($Rec, [int]$K) {
    # Batch fixb3 (item 4): the PROVEN restart before each rep (each rep starts at the newest page in a new process): the app pid is read
    # BEFORE (exactly one), then Invoke-FileReset (force-stop, am start -W, the settle, exactly one different pid after, our app in front, a
    # home check whose PNG is deleted). Not proven: Invoke-FileReset has halted the run (no further input) and this throws; no single pid
    # before = the same halt (as Invoke-OpenSeedRestart). First, as open-seed: the app in front on Chats (a bounded recovery).
    if (-not (Invoke-EnsureHome)) { throw 'ADBWALK-NOSCREEN: foreign window in front (the app did not come back)' }
    if (-not (Save-FileRepPid)) {
        $script:Halted = $true
        $script:HaltNote = 'run stopped: an app restart was not proven (no further input)'
        Add-Note $Rec 'restart not proven: no app pid was stored before the restart: the run stops'
        Say-Log '  restart NOT proven (no app pid was stored before the restart): the run sends no further input'
        throw 'ADBWALK-REP: cannot read the app pid before the restart: no restart, no input'
    }
    Say-Log ('  history-seed k=' + $K + ': planned restart before the rep (the "tab step" line below is the shared helper text, no tab rep ran)')
    if (-not (Invoke-FileReset $Rec ('history-seed k=' + $K + ': the restart before the rep'))) {
        throw 'ADBWALK-REP: no restart proof, so no further input'
    }
    # The restart is proven and consumed here: the rep that follows judges its own end state.
    $script:FileResetOk = $false; $script:NeedRecover = $false; $script:LastFailed = $false
    Add-Note $Rec 'restart proven before this rep'
}

function Invoke-HistorySeedRep($Rec) {
    # Batch fixb3 (item 4): the seed chat of -HistorySeed (the address THIS script derives, never read from a file or typed; masked as
    # <seed-index k>) after a proven restart, the chat check, then swipes to older messages until ONE page request is counted or
    # historyMaxSwipes. t0 = the first swipe (as history). No page request = a chat with no older page cannot measure this: the rep
    # still ends (settle, shot check, log pull, BACK) and the parser says "no data" for the missing page lines. The rep ends with BACK.
    $K = $script:HistSeedIdx
    $addr = Get-DevSeedAddress $K
    $script:OpenSeedAddr[[string]$K] = $addr
    Invoke-HistorySeedRestart $Rec $K
    [void](Invoke-ShellReq 'logcat -c')
    $r = Invoke-ShellReq ('am start -n ' + $script:Comp + ' --es fa ' + $addr)
    $am = Read-AmOutput ($r.StdOut + "`n" + $r.StdErr)
    if ($am.Error) { throw ('ADBWALK-REP: am: ' + $am.Error) }
    Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
    Invoke-PreCheck $Rec 'chat'
    $c0 = Get-LoadMoreCount
    if ($null -eq $c0) { throw 'ADBWALK-REP: cannot count the page requests in the phone log' }
    $sw = 0
    $got = 0
    while ($sw -lt $script:Tm['historyMaxSwipes']) {
        Assert-AppFront
        if ($sw -eq 0) {
            $r = Invoke-ShellReq ($script:StampCmd + '; ' + (Get-SwipeText 'historyOlder'))
            Set-RepStamp $Rec $r.StdOut
        } else {
            [void](Invoke-ShellReq (Get-SwipeText 'historyOlder'))
        }
        $sw++
        $Rec['swipes'] = $sw
        Wait-Ms $script:Tm['historySwipeMs'] 'historySwipeMs'
        $c = Get-LoadMoreCount
        if ($null -eq $c) { throw 'ADBWALK-REP: cannot count the page requests in the phone log' }
        $got = $c - $c0
        if ($got -ge 1) { break }
    }
    $Rec['pages'] = [int]$got
    if ($got -lt 1) { Add-Note $Rec ('no page request after ' + $sw + ' swipes: a chat with no older page cannot measure this') }
    Wait-Ms $script:Tm['scrollSettleMs'] 'scrollSettleMs'
    Invoke-ShotCheck $Rec 'chat'
    Invoke-LogPull $Rec
    Invoke-BackReq
    Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs'
}

# ---------------------------------------------------------------- batch filewalk: the file chats, the viewer, Downloads
function ConvertTo-Base58([byte[]]$Bytes) {
    # #46 r1 (S-W-4): base58 (Bitcoin alphabet) by long division of the byte array; one '1' per leading zero byte.
    $alpha = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
    $digits = New-Object System.Collections.Generic.List[int]
    foreach ($b in $Bytes) {
        $carry = [int]$b
        for ($j = 0; $j -lt $digits.Count; $j++) {
            $carry += $digits[$j] * 256
            $digits[$j] = $carry % 58
            $carry = [math]::Floor($carry / 58)
        }
        while ($carry -gt 0) { $digits.Add($carry % 58); $carry = [math]::Floor($carry / 58) }
    }
    $sb = New-Object System.Text.StringBuilder
    foreach ($b in $Bytes) { if ($b -eq 0) { [void]$sb.Append('1') } else { break } }
    for ($j = $digits.Count - 1; $j -ge 0; $j--) { [void]$sb.Append($alpha[$digits[$j]]) }
    return $sb.ToString()
}

function Get-DevSeedAddress([int]$Index) {
    # #46 r1 (S-W-4): the address of dev-seed contact $Index as Spixi/Utils/SDevSeed.cs addressFor makes it:
    # base58( raw33 + checksum3 ), raw33 = 0x00 + SHA-256(UTF-8 "spixi-dev-seed:" + i), checksum3 = the first 3 bytes of
    # SHA-512(SHA-512(raw33)). Only compared, never printed.
    $sha256 = [System.Security.Cryptography.SHA256]::Create()
    $sha512 = [System.Security.Cryptography.SHA512]::Create()
    try {
        $h = $sha256.ComputeHash($script:Utf8.GetBytes('spixi-dev-seed:' + $Index.ToString($script:Inv)))
        $raw = New-Object byte[] 33
        [System.Array]::Copy($h, 0, $raw, 1, 32)
        $ck = $sha512.ComputeHash($sha512.ComputeHash($raw))
        $all = New-Object byte[] 36
        [System.Array]::Copy($raw, 0, $all, 0, 33)
        [System.Array]::Copy($ck, 0, $all, 33, 3)
    } finally { $sha256.Dispose(); $sha512.Dispose() }
    return (ConvertTo-Base58 $all)
}

function Clear-FileStepPngs {
    # #46 r1 (S-W-3): no PNG of the file-walk steps stays in the run folder (end of each new step and the main finally);
    # #46 r2 (B2-2): also the restart checks of -Calibrate (cal-reset-NN.png).
    if (-not $script:RunDir -or -not (Test-Path -LiteralPath $script:RunDir)) { return }
    foreach ($f in @(Get-ChildItem -LiteralPath $script:RunDir -File -ErrorAction SilentlyContinue)) {
        if ($f.Name -cmatch '^shot-(scroll-files|scroll-voice|scroll-photos|viewer|downloads|open-seed|mem-tour)-[A-Za-z0-9-]{1,40}\.png\z' -or $f.Name -cmatch '^cal-reset-[0-9]{2,4}\.png\z' -or $f.Name -cmatch '^shot-history-seed-k[0-9]{2}-reset-[0-9]{2,4}\.png\z') {
            if (Remove-LocalFile $f.FullName) { Write-WalkLog ('sweep: ' + $f.Name + ' deleted') }
            else { Say-Log ('  WARNING: a PNG of a file-walk step could not be deleted: ' + $f.Name + ' (delete it by hand)') }
        }
    }
    Clear-CalAccountPng
}

function Clear-CalAccountPng {
    # Batch fixb3 (item 3, review round 2 m2): the calibrate picture of the scrolled Account hub (cal-17s-account-scrolled.png) is deleted by
    # the sweep too, whenever screens.accountScrolled is set (an exception or Ctrl+C in Invoke-CalAccountScroll must not leave it). While the
    # key is absent it is KEPT: it is the one picture the lead reads. (A key that is present but invalid is a usage error at load time.)
    if (-not $script:RunDir -or -not (Test-Path -LiteralPath $script:RunDir)) { return }
    if (Get-ScreenGap 'accountScrolled') { return }
    foreach ($f in @(Get-ChildItem -LiteralPath $script:RunDir -File -ErrorAction SilentlyContinue)) {
        if ($f.Name -cmatch '^cal-17s-account-scrolled\.png\z') {
            if (Remove-LocalFile $f.FullName) { Write-WalkLog ('sweep: ' + $f.Name + ' deleted') }
            else { Say-Log ('  WARNING: the picture of the scrolled Account hub could not be deleted: ' + $f.Name + ' (delete it by hand)') }
        }
    }
}

function Invoke-FileShot($Rec, [string]$Expect, [string]$LocalName) {
    # #46 r1 (S-W-3): focus, screenshot, focus, the probe check, and the PNG deleted in a finally (a probe read that throws
    # leaves no PNG). Returns $true when the screen is $Expect. Never records the file in the rep.
    if (-not (Test-AppFront)) { Add-Note $Rec 'foreign window in front (no screenshot)'; return $false }
    $local = Save-Shot $LocalName
    $ok = $false
    try {
        if (-not (Test-AppFront)) { Add-Note $Rec 'foreign window during the screenshot'; return $false }
        $chk = Test-Screen $local $Expect
        $ok = [bool]$chk.Ok
        if (-not $ok) { Add-Note $Rec ($Expect + ' check failed: ' + $chk.Note) }
    } finally {
        if (Remove-LocalFile $local) { Add-Note $Rec ('PNG deleted (' + $Expect + ' check)') }
        else { Add-Note $Rec 'PNG not deleted: local file not deleted'; $ok = $false }
    }
    return $ok
}

function Invoke-FileShotCheck($Rec, [string]$Expect) {
    # The screen check AFTER an input (the rep's own check): screen + screenOk in the rep, no-screen when it fails.
    $Rec['screen'] = $Expect
    $ok = Invoke-FileShot $Rec $Expect ('shot-' + $Rec.step + '-' + (Get-Nn $Rec.rep) + '.png')
    $Rec['screenOk'] = $ok
    if (-not $ok -and $Rec.status -eq 'ok') { $Rec.status = 'no-screen' }
    return $ok
}

function Invoke-FilePreCheck($Rec, [string]$Expect) {
    # The check BEFORE the first input of a rep: a failure throws (no input, no-screen).
    if (-not (Invoke-FileShot $Rec $Expect ('shot-' + $Rec.step + '-' + (Get-Nn $Rec.rep) + '-pre.png'))) {
        throw ('ADBWALK-NOSCREEN: before the input the ' + $Expect + ' screen check failed: no input')
    }
}

function Invoke-FileReset($Rec, [string]$Why) {
    # #46 r1 (S-W-1, S-W-5) and r2 (B2-2): Reset-AppToChats (force-stop, am start -W; it reports nothing), then the
    # restart is PROVEN: the pid stored at the rep start (Save-FileRepPid, read while adb was healthy, before the first tap
    # command) exists, exactly one app pid is read after the restart and it differs from the stored one, our app has the
    # focus, and a fresh home check passes (the cold start lands on Chats; the PNG is deleted in a finally). The screenshot
    # comes only after the pid and focus proof: a missing stored pid or an unreadable pid after = NOT proven with NO
    # screenshot, so a restart that failed with Account in front (an adb outage too) is never photographed. Proven:
    # $script:FileResetOk (Complete-Rep then clears the recovery flags: no BACK follows). Not proven: the run is halted,
    # no further input. Returns: proven.
    Say-Log ('  ' + $Why + ': the app is restarted (am force-stop, am start -W)')
    $before = $script:FileRepPid
    $script:FileRepPid = ''
    Reset-AppToChats
    $after = @(Get-Pids (Invoke-Shell ('pidof ' + $script:Pkg)).StdOut)
    $why = ''
    if (-not $before) { $why = 'no app pid was stored before the tap' }
    elseif ($after.Count -ne 1) { $why = 'no single app pid after the restart' }
    elseif (Test-Ordinal ([string]$before) ([string]$after[0])) { $why = 'the app pid did not change' }
    elseif (-not (Test-AppFront)) { $why = 'the app is not in front after the restart' }
    else {
        $script:FileResetN++
        $name = 'shot-' + $Rec.step + '-reset-' + $script:FileResetN.ToString('00', $script:Inv) + '.png'
        if ($script:Mode -eq 'calibrate') { $name = 'cal-reset-' + $script:FileResetN.ToString('00', $script:Inv) + '.png' }
        try { if (-not (Invoke-FileShot $Rec 'home' $name)) { $why = 'the home check after the restart failed' } }
        catch {
            if (([string]$_.Exception.Message).StartsWith('ADBWALK-STOP:')) { throw }
            $why = 'the home check after the restart failed'
        }
    }
    if (-not $why) {
        $script:FileResetOk = $true
        Say-Log '  restart proven: a new app process, Chats in front'
        return $true
    }
    $script:Halted = $true
    $script:HaltNote = 'run stopped: an app restart was not proven (no further input)'
    Add-Note $Rec ('restart not proven: ' + $why + ': the run stops')
    Say-Log ('  restart NOT proven (' + $why + '): the run sends no further input')
    return $false
}

function Save-FileRepPid {
    # #46 r2 (B2-2): the app pid while adb is healthy, before the first tap command; none or several = no tap at all.
    $script:FileRepPid = ''
    $ids = @(Get-Pids (Invoke-Shell ('pidof ' + $script:Pkg)).StdOut)
    if ($ids.Count -eq 1) { $script:FileRepPid = [string]$ids[0]; return $true }
    return $false
}

function Get-ScrollBase($Rec) {
    # #46 r2 (B2-3): every chat open writes its own shell scroll line (ms=0): the count right BEFORE the stamp2 command is
    # the base, and the pull waits for base + 2 (the two swipes). Unreadable = the full bound is waited.
    $c = Get-LogCount 'scrolllines'
    if ($null -eq $c) { Add-Note $Rec 'scroll line count unreadable before the swipes'; return 999999 }
    return $c
}

function Wait-FilePull($Rec, [string]$Key, [int]$Above) {
    # #46 r1 (B1-3): the logcat mirror can lag the app's lines: wait (bounded) for the rep's own lines, then pull anyway.
    if (-not (Wait-LogCount $Key $script:FilePullWaitMs $Above)) { Add-Note $Rec ('pulled before all ' + $Key + ' lines were in the log') }
}

function Wait-FileGate([string]$OneKey, [string]$AnyKey, [int]$TimeoutMs, [int]$BaseOne = 0, [int]$BaseAny = 0) {
    # The gate of the viewer and of the Downloads list (a count only, no line leaves the phone): the count of $OneKey
    # must be EXACTLY one above $BaseOne and the count of $AnyKey at least one above $BaseAny (the walk: 0 after its
    # logcat -c; the calibrate run: the counts read before the tap). A second $OneKey line fails at once; a count that
    # cannot be read never passes; $false at the timeout (at least one poll). The gate never frees itself on a timer.
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    while ($true) {
        $a = Get-LogCount $OneKey
        $b = Get-LogCount $AnyKey
        if ($null -ne $a -and ($a - $BaseOne) -gt 1) { Write-WalkLog ('gate ' + $OneKey + ': ' + ($a - $BaseOne) + ' lines, 1 expected'); return $false }
        if ($null -ne $a -and $null -ne $b -and ($a - $BaseOne) -eq 1 -and ($b - $BaseAny) -ge 1) {
            Write-WalkLog ('gate ' + $OneKey + ' + ' + $AnyKey + ' after ' + $sw.ElapsedMilliseconds + ' ms')
            return $true
        }
        if ($sw.ElapsedMilliseconds -ge $TimeoutMs) { Write-WalkLog ('no gate ' + $OneKey + ' + ' + $AnyKey + ' within ' + $TimeoutMs + ' ms'); return $false }
        Start-Sleep -Milliseconds 300
    }
}

function Invoke-FileChatRep($Rec) {
    # scroll-files / scroll-voice / scroll-photos: the seed chat of the step's local key by fa (t0), the chat check (PNG
    # deleted), stamp2 + the two swipes, the wait for the scroll lines, the log pull, BACK. A failed chat check sends no
    # swipe and no BACK: the rep is no-screen and the next rep (or the step end) recovers by Invoke-EnsureHome.
    $addr = Get-Seed $script:FileSeed[$script:FileChatKeys[$Rec.step]]
    [void](Invoke-ShellReq 'logcat -c')
    $r = Invoke-ShellReq ($script:StampCmd + '; am start -n ' + $script:Comp + ' --es fa ' + $addr)
    $am = Read-AmOutput ($r.StdOut + "`n" + $r.StdErr)
    Add-AmResult $Rec $am
    Set-RepStamp $Rec $r.StdOut
    if ($am.Error) { throw ('ADBWALK-REP: am: ' + $am.Error) }
    Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
    # The key names a dev-seed chat (checked against the derived address); still no PNG is kept.
    if (-not (Invoke-FileShotCheck $Rec 'chat')) {
        Invoke-LogPull $Rec
        throw 'ADBWALK-NOSCREEN: the chat screen check failed: no swipe, no BACK'
    }
    $sbase = Get-ScrollBase $Rec
    Assert-AppFront
    $r2 = Invoke-ShellReq ($script:StampCmd + '; ' + (Get-SwipeText 'chatOlder'))
    Set-RepStamp2 $Rec $r2.StdOut
    Wait-Ms $script:Tm['scrollSettleMs'] 'scrollSettleMs'
    Assert-AppFront
    [void](Invoke-ShellReq (Get-SwipeText 'chatNewer'))
    Wait-Ms $script:Tm['scrollSettleMs'] 'scrollSettleMs'
    Wait-FilePull $Rec 'scrolllines' ($sbase + 1)
    Invoke-LogPull $Rec
    Invoke-BackReq
    Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs'
}

function Invoke-ViewerRep($Rec) {
    # The image chat is open (Invoke-ViewerStep). Per rep: the chat check before the tap (PNG deleted), logcat -c, stamp +
    # tap photoTile (t0), the gate (viewimage = 1 and frames-overlay-open >= 1), the viewer check (PNG deleted), stamp2 +
    # BACK, the wait for the close line, the log pull. A failed gate or check: no more input in this rep; a foreign window
    # (the OS chooser that a tap before the thumbnail opens) gets no input: the app is restarted and the restart proven
    # (Invoke-FileReset); the next rep opens the image chat again by fa before its chat check.
    if ($script:ScrollOpen) {
        if ($Rec.rep -eq 1) { throw ('ADBWALK-REP: ' + $script:ScrollOpen) }
        throw ('ADBWALK-SKIP: ' + $script:ScrollWhat + ' did not open (see rep 1)')
    }
    if ($script:ViewerReopen) {
        if (-not (Invoke-EnsureHome)) { throw 'ADBWALK-NOSCREEN: foreign window in front (the app did not come back)' }
        Invoke-OpenSeedChat $script:ImageSeed
        $script:ViewerReopen = $false
        Add-Note $Rec 'the image chat was opened again after a failed rep'
    }
    [void](Invoke-ShellReq 'logcat -c')
    Invoke-FilePreCheck $Rec 'chat'
    if (-not (Save-FileRepPid)) { throw 'ADBWALK-REP: cannot read the app pid before the tap: no input' }
    Assert-AppFront
    # From the tap command on the screen may not be the chat: any failure re-opens the chat at the next rep.
    $script:ViewerReopen = $true
    try {
        $r = Invoke-ShellReq ($script:StampCmd + '; ' + (Get-TapText 'photoTile'))
        Set-RepStamp $Rec $r.StdOut
        if (-not (Wait-FileGate 'viewimage' 'overlayopen' $script:FileGateMs)) {
            throw 'ADBWALK-REP: the viewer did not open (gate viewimage = 1 and frames-overlay-open): no more input in this rep'
        }
        if (-not (Invoke-FileShotCheck $Rec 'viewer')) { throw 'ADBWALK-NOSCREEN: the viewer screen check failed: no more input in this rep' }
        Assert-AppFront
        $r2 = Invoke-ShellReq ($script:StampCmd + '; input keyevent 4')
        Set-RepStamp2 $Rec $r2.StdOut
        Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs'
        Wait-FilePull $Rec 'overlayclose' 0
        Invoke-LogPull $Rec
        $script:ViewerReopen = $false
    } catch {
        if (-not ([string]$_.Exception.Message).StartsWith('ADBWALK-STOP:') -and -not (Test-AppFront)) {
            [void](Invoke-FileReset $Rec 'viewer: a foreign window is in front after the tap (the OS chooser?), no input to it')
        }
        throw
    }
}

function Invoke-ViewerStep {
    # viewer: the image chat (imageChatAddress, one of Seed 51-53) is opened ONCE by fa, as in Invoke-ScrollStep; after the
    # reps BACK closes it (or, after a failed last rep, one bounded recovery).
    $script:ScrollOpen = ''
    $script:ScrollWhat = 'the image chat'
    $script:ViewerReopen = $false
    $opened = $false
    if (-not (Get-StepGap 'viewer') -and -not $script:Halted) {
        if (-not (Invoke-EnsureHome)) {
            $script:ScrollOpen = 'the app is not in front: the image chat was not opened'
        } else {
            $r = Invoke-Shell ('am start -n ' + $script:Comp + ' --es fa ' + (Get-Seed $script:ImageSeed))
            $am = Read-AmOutput ($r.StdOut + "`n" + $r.StdErr)
            if ($r.ExitCode -ne 0 -or $r.TimedOut -or $am.Error) {
                $why = $am.Error
                if (-not $why) { $why = Get-AdbWhy $r }
                $script:ScrollOpen = 'the image chat did not open: ' + $why
                $script:NeedRecover = $true; $script:LastFailed = $true
            } else {
                $opened = $true
                # chatSettleMs: the thumbnails must have arrived (a tap before that opens the OS chooser).
                Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
            }
        }
    }
    Invoke-Step 'viewer' $script:RepeatsN $false
    if ($opened -and -not $script:Halted) {
        if ($script:NeedRecover -or $script:ViewerReopen) { [void](Invoke-EnsureHome) }
        elseif (Invoke-Back) { Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs' }
        else { Say-Log '  viewer: foreign window in front, BACK not sent'; $script:NeedRecover = $true; $script:LastFailed = $true }
    }
    $script:ViewerReopen = $false
    Clear-FileStepPngs
}

function Invoke-DownloadsRep($Rec) {
    # From Chats: the home check (PNG deleted), the tap on tabAccount with the gates of tab-account, a focus check, ONE swipe
    # (swipes.accountDownloads), scrollSettleMs, the check of the scrolled hub (screens.accountScrolled: the ONE picture of the
    # Account hub, deleted at once, a failed check sends no tap), logcat -c, stamp + tap accountDownloads (t0), the gate
    # (loaddownloads = 1 and frames-subscreen-open >= 1), the Downloads check (PNG deleted at once: it shows file names and
    # senders), stamp2 + the two swipes, the wait for the scroll lines, the log pull, BACK with the subscreen-close gate, the tap
    # on Chats with its gates. No other screenshot while the Account screen is in front.
    # From the tabAccount tap command on, any failure restarts the app at once and proves the restart (Invoke-FileReset):
    # a wrong tap on the Account screen never gets a second input.
    $to = 3 * $script:Tm['tabSettleMs']
    [void](Invoke-ShellReq 'logcat -c')
    Invoke-FilePreCheck $Rec 'home'
    if (-not (Save-FileRepPid)) { throw 'ADBWALK-REP: cannot read the app pid before the tap: no input' }
    Assert-AppFront
    try {
        [void](Invoke-ShellReq (Get-TapText 'tabAccount'))
        if (-not (Wait-LogCount 'account' $to)) { throw 'ADBWALK-REP: the account tab did not show (no frames line): no further input' }
        if (-not (Wait-LogCount 'settings' $to)) { throw 'ADBWALK-REP: the account settings page did not show (no frames line): no further input' }
        # Batch fixb3 (item 3): the Downloads row is below the first screen of the Account hub. After the gates and a focus check: ONE swipe
        # (swipes.accountDownloads: a fling that ends at the bottom of the hub), scrollSettleMs, the check of the scrolled hub
        # (screens.accountScrolled; its PNG is deleted in a finally inside Invoke-FileShot, never kept). A failed check sends no tap: it
        # throws into the catch below (the app is restarted and the restart proven). The tap goes out only after a passed check.
        Assert-AppFront
        [void](Invoke-ShellReq (Get-SwipeText 'accountDownloads'))
        Wait-Ms $script:Tm['scrollSettleMs'] 'scrollSettleMs'
        if (-not (Invoke-FileShot $Rec 'accountScrolled' ('shot-' + $Rec.step + '-' + (Get-Nn $Rec.rep) + '-scrolled.png'))) { throw 'ADBWALK-NOSCREEN: the scrolled Account hub check failed: no tap' }
        [void](Invoke-ShellReq 'logcat -c')
        Assert-AppFront
        $r = Invoke-ShellReq ($script:StampCmd + '; ' + (Get-TapText 'accountDownloads'))
        Set-RepStamp $Rec $r.StdOut
        if (-not (Wait-FileGate 'loaddownloads' 'subscreenopen' $script:FileGateMs)) {
            throw 'ADBWALK-REP: the Downloads list did not show (gate loaddownloads = 1 and frames-subscreen-open): no further input'
        }
        if (-not (Invoke-FileShotCheck $Rec 'downloads')) { throw 'ADBWALK-NOSCREEN: the downloads screen check failed: no further input' }
        # #46 r2 (B2-3): the list opens at the TOP: chatNewer first (finger up, the list moves), then chatOlder.
        $sbase = Get-ScrollBase $Rec
        Assert-AppFront
        $r2 = Invoke-ShellReq ($script:StampCmd + '; ' + (Get-SwipeText 'chatNewer'))
        Set-RepStamp2 $Rec $r2.StdOut
        Wait-Ms $script:Tm['scrollSettleMs'] 'scrollSettleMs'
        Assert-AppFront
        [void](Invoke-ShellReq (Get-SwipeText 'chatOlder'))
        Wait-Ms $script:Tm['scrollSettleMs'] 'scrollSettleMs'
        Wait-FilePull $Rec 'scrolllines' ($sbase + 1)
        Invoke-LogPull $Rec
        Invoke-BackReq
        if (-not (Wait-LogCount 'subscreenclose' $to)) { throw 'ADBWALK-REP: the Downloads list did not close (no frames line): no tap on Chats' }
        Assert-AppFront
        [void](Invoke-ShellReq (Get-TapText 'tabChats'))
        if (-not (Wait-LogCount 'settingsclosed' $to)) { throw 'ADBWALK-REP: the account settings page did not close (no close line)' }
        if (-not (Wait-LogCount 'chats' $to)) { throw 'ADBWALK-REP: Chats did not come back (no frames line)' }
        Wait-Ms 300 'after the Chats frames line'
    } catch {
        if (-not ([string]$_.Exception.Message).StartsWith('ADBWALK-STOP:')) { [void](Invoke-FileReset $Rec 'downloads: a failed rep after the Account tap') }
        throw
    }
}

function Invoke-OpenSeedRestart($Rec, [int]$K) {
    # Batch photo1a: the proven restart before the cold rep of the index $K (the filewalk method, Invoke-FileReset): the app
    # pid is read BEFORE (exactly one), force-stop + am start -W + the settle (Reset-AppToChats), exactly one different pid
    # after, our app in front, a home check (the PNG is deleted). Not proven: Invoke-FileReset has halted the run (no
    # further input) and this throws. Round 1 F2: no single pid before = the restart cannot be proven = the SAME halt as
    # Invoke-FileReset (Halted + HaltNote: no restart, no further input in this run), then this throws.
    if (-not (Invoke-EnsureHome)) { throw 'ADBWALK-NOSCREEN: foreign window in front (the app did not come back)' }
    if (-not (Save-FileRepPid)) {
        $script:Halted = $true
        $script:HaltNote = 'run stopped: an app restart was not proven (no further input)'
        Add-Note $Rec 'restart not proven: no app pid was stored before the restart: the run stops'
        Say-Log '  restart NOT proven (no app pid was stored before the restart): the run sends no further input'
        throw 'ADBWALK-REP: cannot read the app pid before the restart: no restart, no input'
    }
    # Round 1 F5: the shared restart helper prints its own fixed "tab step" text; this line says what this restart is.
    Say-Log ('  open-seed k=' + $K + ': planned restart before the cold rep (the "tab step" line below is the shared helper text, no tab rep ran)')
    if (-not (Invoke-FileReset $Rec ('open-seed k=' + $K + ': the restart before the cold rep'))) {
        throw 'ADBWALK-REP: no restart proof, so no further input'
    }
    # The restart is proven and consumed here: the rep that follows judges its own end state.
    $script:FileResetOk = $false; $script:NeedRecover = $false; $script:LastFailed = $false
    # Round 1 F1: a new process: no chat of this index was opened in it yet.
    $script:OpenSeedWarmKey = ''
    Add-Note $Rec 'restart proven before this rep'
}

function Invoke-OpenSeedRep($Rec, [int]$K, [bool]$Warmup = $false) {
    # One rep (cold or warm): logcat -c, stamp + the fa intent of the dev-seed address THIS script derives for the index
    # (t0), chatSettleMs, the chat check (PNG deleted), the wait (bounded, a count only) for the "[P1] chat media" line,
    # the log pull, BACK. The address is derived (Get-DevSeedAddress), never read from a file or typed; no input text.
    # From the intent command on, any failure restarts the app and proves the restart (Invoke-FileReset): fail closed.
    # Round 1 F1: $Warmup = the unrecorded warm-up open (the same shape, but no log pull; its $Rec is a scratch record).
    $addr = Get-DevSeedAddress $K
    $script:OpenSeedAddr[[string]$K] = $addr
    if (-not (Save-FileRepPid)) { throw 'ADBWALK-REP: cannot read the app pid before the intent: no input' }
    [void](Invoke-ShellReq 'logcat -c')
    try {
        $r = Invoke-ShellReq ($script:StampCmd + '; am start -n ' + $script:Comp + ' --es fa ' + $addr)
        $am = Read-AmOutput ($r.StdOut + "`n" + $r.StdErr)
        Add-AmResult $Rec $am
        Set-RepStamp $Rec $r.StdOut
        if ($am.Error) { throw ('ADBWALK-REP: am: ' + $am.Error) }
        Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
        if (-not (Invoke-FileShotCheck $Rec 'chat')) {
            if (-not $Warmup) { Invoke-LogPull $Rec }
            throw 'ADBWALK-NOSCREEN: the chat screen check failed: no BACK'
        }
        Wait-FilePull $Rec 'chatmedia' 0
        if (-not $Warmup) { Invoke-LogPull $Rec }
        Invoke-BackReq
        Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs'
        # Round 1 F1 / round 2: this process (the pid read before the intent) has now opened the chat of this index.
        $script:OpenSeedWarmKey = $script:FileRepPid + ':' + $K
    } catch {
        if (-not ([string]$_.Exception.Message).StartsWith('ADBWALK-STOP:')) {
            # Round 1 F1: the restart makes a new process (the next open is a first open); F5: the neutral line comes first.
            $script:OpenSeedWarmKey = ''
            Say-Log '  open-seed: a failed rep, the app is restarted (the "tab step" line below is the shared helper text, no tab rep ran)'
            [void](Invoke-FileReset $Rec 'open-seed: a failed rep after the intent')
        }
        throw
    }
}

function Invoke-OpenSeedWarmup($Rec, [int]$K) {
    # Round 1 F1: ONE unrecorded warm-up open of the index $K before a recorded warm rep whose app process or index differs from the last successful open (a restart, a
    # relaunch after the app died, a cold rep that failed): the same intent, the chat check, BACK (Invoke-OpenSeedRep
    # with $Warmup: no log pull, no row; a scratch record). A failed warm-up has already run the proven restart again
    # (Invoke-FileReset in Invoke-OpenSeedRep): the remaining reps of the index are skipped (fail closed) and this throws a SKIP.
    $w = New-Rep ($Rec.step + '-warmup') 0
    Say-Log ('  open-seed k=' + $K + ': one unrecorded warm-up open (the app process is new)')
    try {
        Invoke-OpenSeedRep $w $K $true
    } catch {
        $msg = [string]$_.Exception.Message
        if ($msg.StartsWith('ADBWALK-STOP:')) { throw }
        $script:OpenSeedSkipIdx = $true
        Add-Note $Rec 'warm-up open failed, rest of index skipped'
        foreach ($n in $w.notes) { $Rec.notes.Add($n) }
        throw 'ADBWALK-SKIP: the warm-up open failed'
    }
    Add-Note $Rec 'warm-up open before this rep'
}

function Invoke-OpenSeedOne($Rec, [int]$K, [bool]$Cold, [int]$Of) {
    # One recorded rep of open-seed (the status mapping of Invoke-Step). A halted run skips it.
    if ($script:Halted) {
        $Rec.status = 'skipped'
        Add-Note $Rec $script:HaltNote
    } else {
        try {
            if ($script:OpenSeedSkipIdx) { throw 'ADBWALK-SKIP: the warm-up open of this index failed, rep skipped' }
            if ($Cold) { Invoke-OpenSeedRestart $Rec $K }
            elseif (-not (Invoke-EnsureHome)) { throw 'ADBWALK-NOSCREEN: foreign window in front (the app did not come back)' }
            if ((-not $Cold) -and (Save-FileRepPid) -and ($script:OpenSeedWarmKey -cne ($script:FileRepPid + ':' + $K))) { Invoke-OpenSeedWarmup $Rec $K }
            Invoke-OpenSeedRep $Rec $K
        } catch {
            $msg = [string]$_.Exception.Message
            if ($msg.StartsWith('ADBWALK-STOP:')) { throw }
            if ($msg.StartsWith('ADBWALK-SKIP:')) { $Rec.status = 'skipped' }
            elseif ($msg.StartsWith('ADBWALK-NOSCREEN:')) { $Rec.status = 'no-screen' }
            else { $Rec.status = 'error' }
            Add-Note $Rec (Get-ErrText $_)
        }
    }
    Complete-Rep $Rec $Of
}

function Invoke-OpenSeedStep {
    # open-seed: per index (-SeedIndex, in the order given) the steps open-seed-kNN-cold (one rep, after a proven restart) and
    # open-seed-kNN (-Repeats reps). Calibration or -SeedIndex missing = ONE skipped rep "open-seed" with the gap, no input.
    $gap = Get-StepGap 'open-seed'
    if ($gap) {
        $rec = New-Rep 'open-seed' 1
        $rec.status = 'skipped'
        Add-Note $rec $gap
        Complete-Rep $rec 1
        return
    }
    foreach ($k in $script:SeedIdx) {
        $script:OpenSeedSkipIdx = $false
        $script:OpenSeedWarmKey = ''
        $nn = ([int]$k).ToString('00', $script:Inv)
        Invoke-OpenSeedOne (New-Rep ('open-seed-k' + $nn + '-cold') 1) ([int]$k) $true 1
        for ($i = 1; $i -le $script:RepeatsN; $i++) {
            Invoke-OpenSeedOne (New-Rep ('open-seed-k' + $nn) $i) ([int]$k) $false $script:RepeatsN
        }
    }
    # The step leaves Chats in front; after a failed rep, one bounded recovery.
    if ($script:NeedRecover -and -not $script:Halted) { [void](Invoke-EnsureHome) }
    # Round 1 F6: no PNG of this step stays in the run folder (the file steps sweep at their end too).
    Clear-FileStepPngs
}

function Test-TcpSerial {
    return ($script:DevSerial -cmatch ':[0-9]+\z' -or $script:DevSerial.Contains('_adb-tls-connect'))
}

function Invoke-NetworkRep($Rec) {
    # Wi-Fi off would cut a TCP adb link; and a Wi-Fi that was off must stay off: refuse both cases.
    if (Test-TcpSerial) { throw 'ADBWALK-SKIP: network step refused: adb runs over TCP (Wi-Fi), use USB' }
    $ws = Invoke-Shell 'dumpsys wifi | grep -e Wi-Fi.is'
    if ($ws.StdOut -cnotmatch '(?m)^Wi-Fi is enabled') { throw 'ADBWALK-SKIP: network step refused: Wi-Fi is not enabled at the start of the step' }
    [void](Invoke-ShellReq 'logcat -c')
    # Flag and pending file before the command: the restore happens even when this process dies right after.
    $script:WifiTouched = $true
    Write-Pending
    [void](Invoke-ShellReq 'svc wifi disable')
    Wait-Sec $script:Tm['wifiOffSec'] 'wifiOffSec'
    $r = Invoke-ShellReq ($script:StampCmd + '; svc wifi enable')
    Set-RepStamp $Rec $r.StdOut
    Wait-Sec 30 'after wifi enable'
    Invoke-LogPull $Rec
}

function Invoke-KillRendererRep($Rec) {
    $f = Find-Renderer
    if (-not $f.Confirmed -or -not $f.RendererPid) {
        $why = $f.Note
        if (-not $why) { $why = 'renderer not confirmed' }
        throw ('ADBWALK-SKIP: no confirmed renderer pid: ' + $why)
    }
    [void](Invoke-ShellReq 'logcat -c')
    $r = Invoke-Shell ($script:StampCmd + '; kill ' + $f.RendererPid)
    $s = Read-Stamp $r.StdOut
    if ($s.T0) { $Rec['t0'] = $s.T0 }
    $answer = (($r.StdOut -split "\r?\n" | Select-Object -Skip 1) -join ' ') + ' ' + $r.StdErr
    if ($r.ExitCode -ne 0 -or $r.TimedOut -or $answer -match '(?i)not permitted|denied|no such process') {
        throw ('ADBWALK-REP: kill refused (exit ' + $r.ExitCode + '): ' + (Get-SafeNote (Get-Clean $answer)))
    }
    if (-not $s.T0) { throw ('ADBWALK-REP: ' + $s.Note) }
    Wait-Sec 3 'after kill'
    $p = Invoke-Shell ('pidof ' + $script:Pkg)
    $now = @(Get-Pids $p.StdOut)
    if ($now -contains [string]$f.AppPid) { Add-Note $Rec 'app pid alive after 3 s' }
    elseif ($now.Count -gt 0) { Add-Note $Rec 'app pid changed within 3 s (restarted)' }
    else { Add-Note $Rec 'app pid gone after 3 s' }
    Invoke-ShotCheck $Rec ''
    Invoke-LogPull $Rec
}

function Invoke-RepBody($Rec) {
    $s = $Rec.step
    if ($s -eq 'coldstart') { Invoke-ColdstartRep $Rec }
    elseif ($s -eq 'chat-intent') { Invoke-ChatRep $Rec 'intent' }
    elseif ($s -eq 'chat-tap') { Invoke-ChatRep $Rec 'tap' }
    elseif ($s -eq 'scroll') { Invoke-ScrollRep $Rec }
    elseif ($s -eq 'resume') { Invoke-ResumeRep $Rec $script:Tm['resumeWaitSec'] (-1) }
    elseif ($s -eq 'resume-long') { Invoke-ResumeRep $Rec $script:Tm['resumeLongWaitSec'] (-1) }
    elseif ($s -eq 'resume-now') { Invoke-ResumeRep $Rec $script:Tm['resumeWaitSec'] 0 -DropOnFail }
    elseif ($s -eq 'resume-3s') { Invoke-ResumeRep $Rec $script:Tm['resumeWaitSec'] $script:Tm['resumeLateTapMs'] -DropOnFail }
    elseif ($s -eq 'chatinfo') { Invoke-ChatInfoRep $Rec }
    elseif ($script:TabNames.ContainsKey($s)) { Invoke-TabRep $Rec }
    elseif ($s -eq 'history') { Invoke-HistoryRep $Rec }
    elseif ($s -cmatch '\Ahistory-seed-k[0-9]{2}\z') { Invoke-HistorySeedRep $Rec }
    elseif ($s -eq 'scroll-image') { Invoke-ScrollRep $Rec }
    elseif ($script:FileChatKeys.ContainsKey($s)) { Invoke-FileChatRep $Rec }
    elseif ($s -eq 'viewer') { Invoke-ViewerRep $Rec }
    elseif ($s -eq 'downloads') { Invoke-DownloadsRep $Rec }
    elseif ($s -eq 'network') { Invoke-NetworkRep $Rec }
    elseif ($s -eq 'killrenderer') { Invoke-KillRendererRep $Rec }
    elseif ($s -eq 'coldstart-watch') { Invoke-ColdWatchRep $Rec }
}

function Invoke-Step([string]$Step, [int]$Count, [bool]$NeedsHome) {
    # Calibration is checked up front: a step whose taps or screens are missing never touches the phone.
    $gap = Get-StepGap $Step
    for ($i = 1; $i -le $Count; $i++) {
        $rec = New-Rep $Step $i
        $skip = ''
        if ($script:Halted) { $skip = $script:HaltNote }
        elseif ($gap) { $skip = $gap }
        elseif ($Step -eq 'chat-intent' -or $Step -eq 'chatinfo') { $skip = Get-SeedGap ($i - 1) }
        elseif ($Step -eq 'history') { $skip = Get-SeedGap ($i + 4) }
        if ($skip) {
            $rec.status = 'skipped'
            Add-Note $rec $skip
        } else {
            try {
                if ($NeedsHome -and -not (Invoke-EnsureHome)) { throw 'ADBWALK-NOSCREEN: foreign window in front (the app did not come back)' }
                Invoke-RepBody $rec
            } catch {
                $msg = [string]$_.Exception.Message
                if ($msg.StartsWith('ADBWALK-STOP:')) { throw }
                if ($msg.StartsWith('ADBWALK-SKIP:')) { $rec.status = 'skipped' }
                elseif ($msg.StartsWith('ADBWALK-NOSCREEN:')) { $rec.status = 'no-screen' }
                else { $rec.status = 'error' }
                Add-Note $rec (Get-ErrText $_)
            }
        }
        Complete-Rep $rec $Count
    }
}

function Invoke-ScrollStep([string]$Step, [int]$SeedK, [string]$What) {
    # scroll: seed 0 (a 1000-message text chat); scroll-image: the local imageChatAddress (walk steps 2).
    $script:ScrollOpen = ''
    $script:ScrollWhat = $What
    $opened = $false
    if (-not (Get-StepGap $Step) -and -not $script:Halted) {
        if (-not (Invoke-EnsureHome)) {
            $script:ScrollOpen = 'the app is not in front: ' + $What + ' was not opened'
        } else {
            $r = Invoke-Shell ('am start -n ' + $script:Comp + ' --es fa ' + (Get-Seed $SeedK))
            $am = Read-AmOutput ($r.StdOut + "`n" + $r.StdErr)
            if ($r.ExitCode -ne 0 -or $r.TimedOut -or $am.Error) {
                $why = $am.Error
                if (-not $why) { $why = Get-AdbWhy $r }
                $script:ScrollOpen = $What + ' did not open: ' + $why
                $script:NeedRecover = $true; $script:LastFailed = $true
            } else {
                $opened = $true
                Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
            }
        }
    }
    Invoke-Step $Step $script:RepeatsN $false
    if ($opened) {
        if (Invoke-Back) { Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs' }
        else { Say-Log ('  ' + $Step + ': foreign window in front, BACK not sent'); $script:NeedRecover = $true; $script:LastFailed = $true }
    }
}

function Invoke-MemPhase([string]$Phase) {
    $rec = [ordered]@{ phase = $Phase; status = 'ok' }
    $notes = New-Object System.Collections.Generic.List[string]
    if ($script:Halted) {
        $rec.status = 'skipped'; $notes.Add($script:HaltNote)
    } else {
        try {
            if (-not (Invoke-EnsureHome)) { $notes.Add('the app is not in front') }
            if ($Phase -eq 'trim') {
                [void](Invoke-ShellReq ('am send-trim-memory ' + $script:Pkg + ' RUNNING_LOW'))
                Wait-Sec 5 'after send-trim-memory'
            } else {
                Wait-Sec $script:Tm['memQuietSec'] 'memQuietSec'
            }
            $f = Find-Renderer
            if (-not $f.AppPid) { throw ('ADBWALK-REP: ' + $f.Note) }
            if ($script:FlagsAsked -and -not (Test-Ordinal ([string]$f.AppPid) $script:FlagsPid)) {
                $script:FlagsStopAfter = 'unproven-process'
                throw 'ADBWALK-REP: app process changed after the switch state was proven'
            }
            $rec['appPid'] = $f.AppPid
            $appFile = 'meminfo-' + $Phase + '-app.txt'
            $e = Save-Meminfo $f.AppPid $appFile
            if ($e) { throw ('ADBWALK-REP: ' + $e) }
            $rec['appFile'] = $appFile
            # Renderer data only for a CONFIRMED renderer.
            if ($f.Confirmed -and $f.RendererPid) {
                $rFile = 'meminfo-' + $Phase + '-renderer.txt'
                $e2 = Save-Meminfo $f.RendererPid $rFile
                if ($e2) { $notes.Add('renderer: ' + $e2) }
                else { $rec['rendererPid'] = $f.RendererPid; $rec['rendererFile'] = $rFile }
            }
            if ($f.Note) { $notes.Add('renderer: ' + $f.Note) }
        } catch {
            $msg = [string]$_.Exception.Message
            if ($msg.StartsWith('ADBWALK-STOP:')) { throw }
            $rec.status = 'error'
            $notes.Add((Get-ErrText $_))
        }
    }
    $full = $notes -join ', '
    $rec['note'] = Get-SafeNote $full
    $script:Mem.Add($rec)
    Save-RunJson $false
    $line = '[mem-' + $Phase + '] ' + $rec.status
    if ($rec.Contains('appPid')) { $line += ' app pid ' + $rec['appPid'] }
    if ($rec.Contains('rendererPid')) { $line += ', renderer pid ' + $rec['rendererPid'] }
    if ($full) { $line += ' - ' + (Get-SafeNote $full) }
    Say-Log $line
    if ($script:FlagsStopAfter) { Stop-Flags $script:FlagsStopAfter }
}

# ---------------------------------------------------------------- batch memtour: the step mem-tour
function Get-MemTourTapName {
    # I4: taps.memPhotoTile when the key is PRESENT (it is then the only tap: an invalid one is a gap), else taps.photoTile.
    if (Test-HasField (Get-Field $script:Cfg 'taps') 'memPhotoTile') { return 'memPhotoTile' }
    return 'photoTile'
}

function Get-MemTourDoorCmd([string]$Tag) {
    # I2: the ONE place that builds the memtag intent. Each shape is written out with its literal tag (the text of $Tag never reaches the
    # command); gc 1 only with s0 and s5.
    if ($Tag -ceq 's0') { return ('am start -n ' + $script:Comp + ' --es memtag s0 --es gc 1') }
    if ($Tag -ceq 's1') { return ('am start -n ' + $script:Comp + ' --es memtag s1') }
    if ($Tag -ceq 's2') { return ('am start -n ' + $script:Comp + ' --es memtag s2') }
    if ($Tag -ceq 's3') { return ('am start -n ' + $script:Comp + ' --es memtag s3') }
    if ($Tag -ceq 's4') { return ('am start -n ' + $script:Comp + ' --es memtag s4') }
    if ($Tag -ceq 's5') { return ('am start -n ' + $script:Comp + ' --es memtag s5 --es gc 1') }
    throw 'ADBWALK-REP: no intent shape for this state'
}

function Get-MemTourStepsText {
    # The step list of the "walk:" console line: mem-tour runs ONE tour, so it is named "mem-tour (one tour)", and a run of mem-tour alone
    # has no " x <repeats>". Without mem-tour the text is the old one, byte for byte.
    $names = New-Object System.Collections.Generic.List[string]
    foreach ($s in $script:StepsReq) {
        if ($s -ceq 'mem-tour') { $names.Add('mem-tour (one tour)') } else { $names.Add([string]$s) }
    }
    $text = $names -join ', '
    if ($script:StepsReq.Count -eq 1 -and $script:StepsReq[0] -ceq 'mem-tour') { return $text }
    return ($text + ' x ' + $script:RepeatsN)
}

function Get-MemTourFocus {
    # The background trim's own focus read. 'foreign' ONLY on positive proof: the allowlisted focus command exits 0 in time, it gives at
    # least ONE well-formed, non-null mCurrentFocus=Window{<hex> u<n> <pkg>/<cls>} line, EVERY non-null line has that shape, and NONE names
    # our package. A line that is exactly mCurrentFocus=null (a display with no focus, e.g. a second display) is skipped, as Test-AppFront
    # skips it. Any other answer is ONE fixed reason word, checked in this order: 'timeout', 'exit' (a non-zero exit), 'shape' (a non-null
    # line of any other shape: the shade or any window without a package), 'noline' (no non-null line), 'ours' (a line of our package).
    # Only these fixed words leave this function, never the line: it may name another app.
    $r = Invoke-Shell 'dumpsys window | grep -e mCurrentFocus='
    if ($r.TimedOut) { return 'timeout' }
    if ($r.ExitCode -ne 0) { return 'exit' }
    $re = '^mCurrentFocus=Window\{[0-9a-f]{1,16} u[0-9]{1,3} ([A-Za-z0-9_.]{1,200})/[A-Za-z0-9_.]{1,200}\}\z'
    $seen = 0
    $ours = $false
    foreach ($l in (Split-Lines $r.StdOut)) {
        $t = Get-Clean $l
        if (-not $t) { continue }
        if ($t -ceq 'mCurrentFocus=null') { continue }
        if (-not ($t -cmatch $re)) { return 'shape' }
        $seen++
        if (Test-Ordinal $Matches[1] $script:Pkg) { $ours = $true }
    }
    if ($seen -eq 0) { return 'noline' }
    if ($ours) { return 'ours' }
    return 'foreign'
}

function New-MemTour {
    # The tour record. Get-MemTourDoc writes it in the order and with the field names of contract I3.
    $t = @{ Status = 'ok'; Notes = (New-Object System.Collections.Generic.List[string]); AppPid = $null; Tap = (Get-MemTourTapName)
        States = (New-Object System.Collections.Generic.List[object]); StateOf = @{}; S1 = $null; S2 = $null }
    foreach ($sn in $script:MemTourStates) {
        $st = @{ Name = $sn; Status = 'skipped'; Notes = (New-Object System.Collections.Generic.List[string]); Log = ''; Reads = (New-Object System.Collections.Generic.List[object])
            Parts = (New-Object System.Collections.Generic.List[string]); Pulls = (New-Object System.Collections.Generic.List[object]) }
        $t.States.Add($st)
        $t.StateOf[$sn] = $st
    }
    return $t
}

function Get-MemTourDoc {
    # run.json memTour (I3): integers as numbers; a value that was not read is absent, never 0.
    $t = $script:MemTour
    $o = [ordered]@{ status = $t.Status; note = (Get-SafeNote ($t.Notes -join ', ')) }
    if ($null -ne $t.AppPid) { $o['pid'] = [int]$t.AppPid }
    $o['tap'] = $t.Tap
    # Batch tourfix (I4): the two part sizes of the tour (each only when read: a value not read is absent, never 0).
    if ($script:Tm.ContainsKey('memTourPartOpens')) { $o['partOpens'] = [int]$script:Tm['memTourPartOpens'] }
    if ($script:Tm.ContainsKey('memTourPartViewer')) { $o['partViewer'] = [int]$script:Tm['memTourPartViewer'] }
    $sl = New-Object System.Collections.Generic.List[object]
    foreach ($st in $t.States) {
        $e = [ordered]@{ state = $st.Name; status = $st.Status; note = (Get-SafeNote ($st.Notes -join ', ')) }
        if ($st.Log) { $e['log'] = $st.Log }
        if ($st.Parts.Count -ge 1) { $e['parts'] = $st.Parts }
        if ($st.Pulls.Count -ge 1) { $e['pulls'] = $st.Pulls }
        $e['reads'] = $st.Reads
        $sl.Add($e)
    }
    $o['states'] = $sl
    if ($null -ne $t.S1) { $o['s1'] = [ordered]@{ asked = [int]$t.S1['asked']; opened = [int]$t.S1['opened'] } }
    if ($null -ne $t.S2) {
        $s2 = [ordered]@{}
        foreach ($k in @('openLog', 'readRows', 'mediaThumbs', 'pageRequests', 'swipes', 'viewerAsked', 'viewerOpened', 'gate')) {
            if ($t.S2.ContainsKey($k)) { $s2[$k] = $t.S2[$k] }
        }
        $o['s2'] = $s2
    }
    return $o
}

function Add-MemTourNote($St, [string]$Text) {
    if ($Text) { $St.Notes.Add((Protect-Text $Text)) }
}

function Get-MemTourEstimateSec {
    # About one tour: the reads (about 5 s each) and pulls of seven states, plus each state's own waits.
    if (Get-StepGap 'mem-tour') { return 5 }
    $t = $script:Tm
    $sum = 7 * (2 * $t['memTourReadGapSec'] + 15 + 3)
    $sum += $t['coldStartSettleSec'] + 15 + $t['memTourSettleSec']
    $sum += $t['memTourOpens'] * (($t['chatSettleMs'] + $t['backSettleMs']) / 1000 + 6) + $t['memQuietSec']
    $sum += $t['chatSettleMs'] / 1000 + 15 + ($t['memTourTopSwipes'] + 4) * ($t['historySwipeMs'] / 1000 + 1) + $t['memTourViewerOpens'] * ($t['backSettleMs'] / 1000 + 12) + $t['memQuietSec']
    $sum += 8 + $t['memTourTrimSec']
    $sum += $t['memTourBackgroundSec'] + $t['memTourTrimSec'] + 8
    $sum += 8 + $t['memTourTrimSec']
    # Batch tourfix (I3): about 5 s per planned part of s1 and of s2.
    $sum += 5 * [math]::Floor(($t['memTourOpens'] - 1) / $t['memTourPartOpens'])
    $sum += 5 * [math]::Floor(($t['memTourViewerOpens'] - 1) / $t['memTourPartViewer'])
    return [int]$sum
}

function Invoke-MemTourShot($St, [string]$Expect) {
    # One screen check (focus, screenshot, focus, probes; the PNG is deleted in a finally by Invoke-FileShot, never kept). A failure adds its
    # notes to the state; a pass adds none. Returns: the screen is $Expect.
    $script:MemTourShotN++
    $name = 'shot-mem-tour-' + $St.Name + '-' + $script:MemTourShotN.ToString('000', $script:Inv) + '.png'
    $rec = New-Rep 'mem-tour' 0
    $ok = Invoke-FileShot $rec $Expect $name
    if (-not $ok) { foreach ($n in $rec.notes) { if ($n -cnotmatch '^PNG deleted \(') { Add-MemTourNote $St $n } } }
    return [bool]$ok
}

function Stop-MemTourFlags($St, [string]$Code, [string]$Why) {
    # -Flags: the state is recorded (error, the tour stopped, run.json written), then the run stops with the existing code.
    $St.Status = 'error'
    Add-MemTourNote $St $Why
    $script:MemTourEnded = $true
    $script:MemTour.Status = 'stopped'
    Save-RunJson $false
    Stop-Flags $Code
}

function Assert-MemTourPid($St, [string]$AppId, [string]$What) {
    # Every read and every pull of the tour must be of the tour pid (the process proven by s0). Else the tour ENDS; with -Flags the run stops.
    $tp = ''
    if ($null -ne $script:MemTour.AppPid) { $tp = [string]$script:MemTour.AppPid }
    if ($AppId -and $tp -and (Test-Ordinal $AppId $tp)) { return }
    $script:MemTourRecover = 'front'
    if ($script:FlagsAsked) { Stop-MemTourFlags $St 'unproven-process' ($What + ': the app process is not the proven process') }
    throw ('ADBWALK-REP: ' + $What + ': the app process is not the process of the tour: the tour ends')
}

function Invoke-MemTourReads($St) {
    # 3 reads memTourReadGapSec apart: Find-Renderer, the app meminfo, the renderer meminfo only when CONFIRMED.
    for ($n = 1; $n -le 3; $n++) {
        if ($n -gt 1) { Wait-Sec $script:Tm['memTourReadGapSec'] 'memTourReadGapSec' }
        $f = Find-Renderer
        $appId = ''
        if ($f.AppPid) { $appId = [string]$f.AppPid }
        else { Add-MemTourNote $St ('read ' + $n + ': ' + $f.Note) }
        Assert-MemTourPid $St $appId ('read ' + $n)
        $rd = [ordered]@{ n = $n; appPid = [int]$f.AppPid }
        $St.Reads.Add($rd)
        $appFile = 'meminfo-tour-' + $St.Name + '-' + $n + '-app.txt'
        $e = Save-Meminfo $f.AppPid $appFile
        if ($e) {
            # A failed app read ENDS the tour (fail closed: the later states would carry a state that has no reads). No UI was touched, so
            # the end only brings our app to the front (no recovery BACK).
            $St.Status = 'error'
            $script:MemTourRecover = 'front'
            throw ('ADBWALK-REP: read ' + $n + ': ' + $e + ': the tour ends')
        }
        $rd['appFile'] = $appFile
        if ($f.Confirmed -and $f.RendererPid) {
            $rFile = 'meminfo-tour-' + $St.Name + '-' + $n + '-renderer.txt'
            $e2 = Save-Meminfo $f.RendererPid $rFile
            if ($e2) { Add-MemTourNote $St ('read ' + $n + ' renderer: ' + $e2) }
            else { $rd['rendererPid'] = [int]$f.RendererPid; $rd['rendererFile'] = $rFile }
        } elseif ($n -eq 1 -and $f.Note) {
            Add-MemTourNote $St ('renderer: ' + $f.Note)
        }
        Save-RunJson $false
    }
}

function Invoke-MemTourPull($St, [string]$LocalName, [string]$Part) {
    # The filtered log pull of the tour (Save-TourLog: the three-stage command, the same filter), which must be of the tour pid. $Part names
    # the pull in its notes: 'final pull', 'open pull' or 'part <k>'.
    $n = Save-TourLog $LocalName $St $Part
    if ($n) { Add-MemTourNote $St $n }
    Assert-MemTourPid $St $script:LastPullPid 'the log pull'
}

function Invoke-MemTourPart($St) {
    # Batch tourfix (I3): one part of s1 or s2 at a quiet point: the pull android-walk-mem-tour-<state>-p<k>.txt (k = 1, 2, ...), its name in
    # the state's parts list, then logcat -c (the next part or the final pull holds only lines written after it).
    $pk = $St.Parts.Count + 1
    $name = 'android-walk-mem-tour-' + $St.Name + '-p' + $pk.ToString($script:Inv) + '.txt'
    Invoke-MemTourPull $St $name ('part ' + $pk)
    $St.Parts.Add($name)
    # A failed logcat -c ends the tour with the recovery kind of the Write-TourFail rule for a part ('ui' in s2, else 'front'); after it the
    # kind of the state is back.
    $rk = $script:MemTourRecover
    if ($St.Name -ceq 's2') { $script:MemTourRecover = 'ui' } else { $script:MemTourRecover = 'front' }
    [void](Invoke-ShellReq 'logcat -c')
    $script:MemTourRecover = $rk
    Save-RunJson $false
}

function Invoke-MemTourDoor($St, [string]$Tag) {
    # The memtag intent of the state (Get-MemTourDoorCmd: only the two allowlisted shapes, the literal tags).
    $r = Invoke-Shell (Get-MemTourDoorCmd $Tag) 60
    $am = Read-AmOutput ($r.StdOut + "`n" + $r.StdErr)
    # The usual answer for the running app ("delivered to the running instance") is no news. MainActivity is SingleInstance: for the task
    # in the background (the s4 return) am may answer "brought to the front" although OnNewIntent runs; that is not a failure, and the
    # state's dev line in its pull shows whether the extra arrived (a fixed note). Every other am note is kept.
    foreach ($an in $am.Notes) {
        if ($an.Contains('delivered to the running instance')) { continue }
        if ($an.Contains('task brought to the front')) { Add-MemTourNote $St ('am: task brought to the front (the ' + $Tag + ' dev line in the ' + $Tag + ' pull shows whether the extra arrived)'); continue }
        Add-MemTourNote $St $an
    }
    if ($r.ExitCode -ne 0 -or $r.TimedOut -or $am.Error) { throw ('ADBWALK-REP: the intent of the state failed (exit ' + $r.ExitCode + ') ' + $am.Error) }
}

function Invoke-MemTourFa($St, [int]$Index, [string]$What) {
    # The fa intent of a dev-seed chat with the address THIS script derives (Get-DevSeedAddress; masked as <seed-index k>), then chatSettleMs.
    $addr = Get-DevSeedAddress $Index
    $script:OpenSeedAddr[[string]$Index] = $addr
    $r = Invoke-Shell ('am start -n ' + $script:Comp + ' --es fa ' + $addr)
    $am = Read-AmOutput ($r.StdOut + "`n" + $r.StdErr)
    if ($r.ExitCode -ne 0 -or $r.TimedOut -or $am.Error) { throw ('ADBWALK-REP: ' + $What + ': the fa intent failed (exit ' + $r.ExitCode + ') ' + $am.Error) }
    Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
}

function Invoke-MemTourHome($St) {
    # The start of s3 and s5: the app in front (a bounded recovery), then a home check (PNG deleted). A failed check sends no input.
    if (-not (Invoke-EnsureHome)) { throw 'ADBWALK-NOSCREEN: foreign window in front (the app did not come back)' }
    if (-not (Invoke-MemTourShot $St 'home')) { throw 'ADBWALK-NOSCREEN: the home check failed: no input' }
}

function Stop-MemTourUnproven($St, [string]$Why) {
    # s0: a restart that is not proven halts the run (no further input), as Invoke-FileReset does.
    $script:Halted = $true
    $script:HaltNote = 'run stopped: an app restart was not proven (no further input)'
    $script:MemTourRecover = ''
    Say-Log ('  mem-tour s0: restart NOT proven (' + $Why + '): the run sends no further input')
    throw ('ADBWALK-REP: restart not proven: ' + $Why + ': the run stops')
}

function Invoke-MemTourS0($St) {
    # The PROVEN restart: the pid read before (exactly one), logcat -c, am force-stop, am start -W, coldStartSettleSec, exactly one different
    # pid after, our app in front, a home check whose PNG is deleted. It is written here and not through Reset-AppToChats, because that
    # helper stops a -Flags run; with -Flags the s0 pull proves the switch state of the new process instead.
    if (-not (Invoke-EnsureHome)) { throw 'ADBWALK-NOSCREEN: foreign window in front (the app did not come back)' }
    $before = @(Get-Pids (Invoke-Shell ('pidof ' + $script:Pkg)).StdOut)
    if ($before.Count -ne 1) { Stop-MemTourUnproven $St 'no single app pid before the restart' }
    [void](Invoke-ShellReq 'logcat -c')
    Say-Log '  mem-tour s0: planned restart (am force-stop, am start -W)'
    [void](Invoke-Shell ('am force-stop ' + $script:Pkg))
    [void](Invoke-Shell ('am start -W -n ' + $script:Comp) 60)
    Wait-Sec $script:Tm['coldStartSettleSec'] 'coldStartSettleSec'
    $after = @(Get-Pids (Invoke-Shell ('pidof ' + $script:Pkg)).StdOut)
    $why = ''
    if ($after.Count -ne 1) { $why = 'no single app pid after the restart' }
    elseif (Test-Ordinal ([string]$before[0]) ([string]$after[0])) { $why = 'the app pid did not change' }
    elseif (-not (Test-AppFront)) { $why = 'the app is not in front after the restart' }
    else {
        try { if (-not (Invoke-MemTourShot $St 'home')) { $why = 'the home check after the restart failed' } }
        catch {
            if (([string]$_.Exception.Message).StartsWith('ADBWALK-STOP:')) { throw }
            $why = 'the home check after the restart failed'
        }
    }
    if ($why) { Stop-MemTourUnproven $St $why }
    $script:MemTour.AppPid = [int]$after[0]
    Add-MemTourNote $St 'restart proven'
    Say-Log '  mem-tour s0: restart proven: a new app process, Chats in front'
    Invoke-MemTourDoor $St 's0'
    Wait-Sec $script:Tm['memTourSettleSec'] 'memTourSettleSec'
    Invoke-MemTourReads $St
    Invoke-MemTourPull $St 'android-walk-mem-tour-s0.txt' 'final pull'
    $St.Log = 'android-walk-mem-tour-s0.txt'
    if ($script:FlagsAsked) {
        # -Flags: the new process must log its own state line, equal to the asked state; it then becomes the proven process.
        $states = @(Get-FlagStates (Join-Path $script:RunDir 'android-walk-mem-tour-s0.txt'))
        if ($states.Count -eq 0) { Stop-MemTourFlags $St 'no-state-line' 'no switch state line in the log of this start' }
        $script:FlagsLogged = $states[$states.Count - 1]
        foreach ($fs in $states) {
            if (-not (Test-Ordinal $fs $script:FlagsAskedState)) { $script:FlagsLogged = $fs; Stop-MemTourFlags $St 'state-differs' 'switch state differs from the asked state' }
        }
        $script:FlagsPid = $script:LastPullPid
    }
}

function Invoke-MemTourS1($St) {
    # memTourOpens text seed chats (index 0, 1, ...): the fa intent, the chat check, BACK. A failed check sends no BACK at the check and
    # recovers by Invoke-EnsureHome (one recovery BACK only when our app is in front); only the opens whose check passed are counted.
    [void](Invoke-ShellReq 'logcat -c')
    $asked = [int]$script:Tm['memTourOpens']
    $script:MemTour.S1 = @{ asked = $asked; opened = 0 }
    for ($k = 0; $k -lt $asked; $k++) {
        Invoke-MemTourFa $St $k ('open ' + ($k + 1))
        if (Invoke-MemTourShot $St 'chat') {
            $script:MemTour.S1['opened'] = [int]$script:MemTour.S1['opened'] + 1
            Invoke-BackReq
            Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs'
        } else {
            Add-MemTourNote $St ('open ' + ($k + 1) + ': no BACK at the check (one recovery BACK only when our app is in front)')
            $script:NeedRecover = $true; $script:LastFailed = $true
            if (-not (Invoke-EnsureHome)) { throw 'ADBWALK-NOSCREEN: the app did not come back after a failed chat check' }
        }
        # Batch tourfix (I3): a part after every memTourPartOpens opens (the last BACK settled or the recovery done), never after the last open.
        if ((($k + 1) % $script:Tm['memTourPartOpens']) -eq 0 -and ($k + 1) -lt $asked) { Invoke-MemTourPart $St }
    }
    Save-RunJson $false
    Wait-Sec $script:Tm['memQuietSec'] 'memQuietSec'
    Invoke-MemTourDoor $St 's1'
    Invoke-MemTourReads $St
    Invoke-MemTourPull $St 'android-walk-mem-tour-s1.txt' 'final pull'
    $St.Log = 'android-walk-mem-tour-s1.txt'
}

function Read-MemTourOpenLog([string]$Path) {
    # The LOCAL open pull of s2: rows= of the LAST "[P1] chat read" line and thumbs= of the LAST "[P1] chat media" line ($null = no such line).
    $o = @{ Rows = $null; Thumbs = $null }
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf) -or (New-Object System.IO.FileInfo($Path)).Length -gt 4194304) { return $o }
    foreach ($line in ([regex]::Split([System.IO.File]::ReadAllText($Path), '\r\n|\n|\r'))) {
        if ($line.Length -gt 1000) { continue }
        $m = [regex]::Match($line, $script:MemTourReadRe)
        if ($m.Success) { $o.Rows = [int]::Parse($m.Groups[1].Value, $script:Inv) }
        $m2 = [regex]::Match($line, $script:MemTourMediaRe)
        if ($m2.Success) { $o.Thumbs = [int]::Parse($m2.Groups[1].Value, $script:Inv) }
    }
    return $o
}

function Invoke-MemTourTop($St, $S2) {
    # Swipes historyOlder until ONE page request is counted (or historyMaxSwipes: 'nopage'), then memTourTopSwipes more. Returns the gate word.
    $c0 = Get-LoadMoreCount
    if ($null -eq $c0) { throw 'ADBWALK-REP: cannot count the page requests in the phone log' }
    $sw = 0
    $got = 0
    while ($sw -lt $script:Tm['historyMaxSwipes']) {
        Assert-AppFront
        [void](Invoke-ShellReq (Get-SwipeText 'historyOlder'))
        $sw++
        $S2['swipes'] = $sw
        Wait-Ms $script:Tm['historySwipeMs'] 'historySwipeMs'
        $c = Get-LoadMoreCount
        if ($null -eq $c) { throw 'ADBWALK-REP: cannot count the page requests in the phone log' }
        $got = $c - $c0
        if ($got -ge 1) { break }
    }
    $S2['pageRequests'] = [int]$got
    if ($got -lt 1) { return 'nopage' }
    for ($i = 0; $i -lt $script:Tm['memTourTopSwipes']; $i++) {
        Assert-AppFront
        [void](Invoke-ShellReq (Get-SwipeText 'historyOlder'))
        $sw++
        $S2['swipes'] = $sw
        Wait-Ms $script:Tm['historySwipeMs'] 'historySwipeMs'
    }
    $c = Get-LoadMoreCount
    if ($null -ne $c) { $S2['pageRequests'] = [int]($c - $c0) }
    return 'ok'
}

function Invoke-MemTourViewer($St, $S2) {
    # memTourViewerOpens times: the chat check, the pid before the tap (the restart proof), the counts of the viewer lines, the photo tap, the
    # gate (viewimage = ONE more, frames-overlay-open at least one more, the counts before the tap as the base), the viewer check, BACK,
    # backSettleMs, a bounded wait for one more frames-overlay-close line. The first failed open stops the taps ('viewer'). A foreign window
    # after a tap gets no input: the app is restarted and the restart proven (Invoke-FileReset), and the tour ends.
    $asked = [int]$S2['viewerAsked']
    $S2['viewerOpened'] = 0
    $tap = $script:MemTour.Tap
    for ($i = 1; $i -le $asked; $i++) {
        if (-not (Invoke-MemTourShot $St 'chat')) { Add-MemTourNote $St ('viewer open ' + $i + ': the chat check before the tap failed'); return 'viewer' }
        if (-not (Save-FileRepPid)) { Add-MemTourNote $St ('viewer open ' + $i + ': cannot read the app pid before the tap'); return 'viewer' }
        Assert-MemTourPid $St $script:FileRepPid ('viewer open ' + $i)
        $b1 = Get-LogCount 'viewimage'
        $b2 = Get-LogCount 'overlayopen'
        if ($null -eq $b1 -or $null -eq $b2) { Add-MemTourNote $St ('viewer open ' + $i + ': cannot count the viewer lines'); return 'viewer' }
        Assert-AppFront
        [void](Invoke-ShellReq (Get-TapText $tap))
        $opened = $false
        try {
            if (-not (Wait-FileGate 'viewimage' 'overlayopen' $script:FileGateMs $b1 $b2)) { Add-MemTourNote $St ('viewer open ' + $i + ': the viewer did not open (gate)') }
            elseif (-not (Invoke-MemTourShot $St 'viewer')) { Add-MemTourNote $St ('viewer open ' + $i + ': the viewer check failed') }
            else {
                $bc = Get-LogCount 'overlayclose'
                if ($null -eq $bc) { Add-MemTourNote $St ('viewer open ' + $i + ': cannot count the close lines') }
                else {
                    Invoke-BackReq
                    Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs'
                    if (Wait-LogCount 'overlayclose' $script:FilePullWaitMs $bc) { $opened = $true }
                    else { Add-MemTourNote $St ('viewer open ' + $i + ': no close line') }
                }
            }
        } catch {
            if (([string]$_.Exception.Message).StartsWith('ADBWALK-STOP:')) { throw }
            Add-MemTourNote $St ('viewer open ' + $i + ': ' + (Get-ErrText $_))
        }
        if (-not $opened) {
            if (-not (Test-AppFront)) {
                $S2['gate'] = 'viewer'
                $script:MemTourRecover = ''
                $rec = New-Rep 'mem-tour' 0
                $proven = Invoke-FileReset $rec 'mem-tour s2: a foreign window is in front after the tap (the OS chooser?), no input to it'
                foreach ($rn in $rec.notes) { Add-MemTourNote $St $rn }
                # The proven restart is consumed here (no recovery BACK); not proven = Invoke-FileReset halted the run.
                $script:FileResetOk = $false; $script:NeedRecover = $false; $script:LastFailed = $false
                if ($proven) { throw 'ADBWALK-REP: the app was restarted after a tap: the tour ends' }
                throw 'ADBWALK-REP: the restart after a tap is not proven: the run stops'
            }
            return 'viewer'
        }
        $S2['viewerOpened'] = [int]$S2['viewerOpened'] + 1
        # Batch tourfix (I3): a part after every memTourPartViewer successful opens (the close line seen, BACK settled), never after the last.
        if (($i % $script:Tm['memTourPartViewer']) -eq 0 -and $i -lt $asked) { Invoke-MemTourPart $St }
    }
    return 'ok'
}

function Invoke-MemTourChatHome($St) {
    # The end of s2: BACK from the chat, checked. A failed chat check with our app in front (the viewer may still be open after a failed open):
    # ONE BACK and the chat check again; still not the chat = no BACK (the state is an error).
    if (-not (Invoke-MemTourShot $St 'chat')) {
        Invoke-BackReq
        Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs'
        if (-not (Invoke-MemTourShot $St 'chat')) { throw 'ADBWALK-NOSCREEN: the photo chat is not in front: no BACK' }
    }
    Invoke-BackReq
    Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs'
    if (-not (Invoke-MemTourShot $St 'home')) { throw 'ADBWALK-NOSCREEN: the home check after the photo chat failed' }
}

function Invoke-MemTourS2($St) {
    # Seed 56: the open, the open pull and Gate 1, the swipes to the top, the viewer opens and Gate 2, home, memQuietSec, the door, the reads.
    [void](Invoke-ShellReq 'logcat -c')
    $s2 = @{ viewerAsked = [int]$script:Tm['memTourViewerOpens'] }
    $script:MemTour.S2 = $s2
    Invoke-MemTourFa $St $script:MemTourPhotoSeed 'the photo chat'
    if (-not (Invoke-MemTourShot $St 'chat')) { $s2['gate'] = 'chat'; throw 'ADBWALK-NOSCREEN: the photo chat check failed: no swipe, no tap' }
    if (-not (Wait-LogCount 'chatmedia' $script:FilePullWaitMs)) { Add-MemTourNote $St 'no chat media line within 4 s' }
    Invoke-MemTourPull $St 'android-walk-mem-tour-s2-open.txt' 'open pull'
    $s2['openLog'] = 'android-walk-mem-tour-s2-open.txt'
    $cnt = Read-MemTourOpenLog (Join-Path $script:RunDir 'android-walk-mem-tour-s2-open.txt')
    if ($null -ne $cnt.Rows) { $s2['readRows'] = [int]$cnt.Rows }
    if ($null -ne $cnt.Thumbs) { $s2['mediaThumbs'] = [int]$cnt.Thumbs }
    Save-RunJson $false
    # Gate 1: the open read rows and made thumbnails, else no swipe and no tap.
    if ($null -eq $cnt.Rows -or $null -eq $cnt.Thumbs -or $cnt.Rows -lt 1 -or $cnt.Thumbs -lt 1) { $gate = 'empty'; $s2['viewerOpened'] = 0 }
    else {
        $gate = Invoke-MemTourTop $St $s2
        if ($gate -ceq 'ok') { $gate = Invoke-MemTourViewer $St $s2 }
        else { $s2['viewerOpened'] = 0 }
    }
    $s2['gate'] = $gate
    if ($gate -cne 'ok') { Add-MemTourNote $St ('gate ' + $gate) }
    Save-RunJson $false
    Invoke-MemTourChatHome $St
    Wait-Sec $script:Tm['memQuietSec'] 'memQuietSec'
    Invoke-MemTourDoor $St 's2'
    Invoke-MemTourReads $St
    Invoke-MemTourPull $St 'android-walk-mem-tour-s2.txt' 'final pull'
    $St.Log = 'android-walk-mem-tour-s2.txt'
}

function Invoke-MemTourS3($St) {
    # Home, the foreground trim RUNNING_LOW (the existing shape), the door, memTourTrimSec, the reads.
    [void](Invoke-ShellReq 'logcat -c')
    Invoke-MemTourHome $St
    [void](Invoke-ShellReq ('am send-trim-memory ' + $script:Pkg + ' RUNNING_LOW'))
    Invoke-MemTourDoor $St 's3'
    Wait-Sec $script:Tm['memTourTrimSec'] 'memTourTrimSec'
    Invoke-MemTourReads $St
    Invoke-MemTourPull $St 'android-walk-mem-tour-s3.txt' 'final pull'
    $St.Log = 'android-walk-mem-tour-s3.txt'
}

function Invoke-MemTourS4($St, $Tt) {
    # The focus check, HOME, memTourBackgroundSec, the reads (s4); the background trim only on POSITIVE proof of a foreign window
    # (Get-MemTourFocus), memTourTrimSec, the reads (s4t; no logcat -c); the return (the s4 door), the focus check, the s4 pull (it holds the
    # s4 and the s4t lines).
    [void](Invoke-ShellReq 'logcat -c')
    Assert-AppFront
    [void](Invoke-ShellReq 'input keyevent 3')
    Wait-Sec $script:Tm['memTourBackgroundSec'] 'memTourBackgroundSec'
    Invoke-MemTourReads $St
    # HIDDEN tells the app that its UI is hidden: it is sent ONLY after Get-MemTourFocus PROVED a window of another app in front (RUNNING_LOW
    # stays the only trim sent in the foreground). Our app in front or a focus that cannot be proven = s4t is an error and no trim is sent.
    $fc = Get-MemTourFocus
    if ($fc -cne 'foreign') {
        $Tt.Status = 'error'
        if ($fc -ceq 'ours') { Add-MemTourNote $Tt 'our app is in front after the background wait: no background trim sent' }
        else { Add-MemTourNote $Tt ('the focus after the background wait could not be proven (' + $fc + '): no background trim sent') }
    } else {
        $tr = Invoke-Shell ('am send-trim-memory ' + $script:Pkg + ' HIDDEN')
        $ta = [string]$tr.StdOut + "`n" + [string]$tr.StdErr
        # s4t is ok only after the trim succeeded. A non-zero exit (am exits 255 on an Exception), or an Exception or Error text with exit
        # 0 (a process that is still in the foreground) = s4t is an error with no reads; the tour goes on to the return and s5.
        if ($tr.ExitCode -ne 0 -or $tr.TimedOut) { $Tt.Status = 'error'; Add-MemTourNote $Tt ('the background trim failed (exit ' + $tr.ExitCode + ')') }
        elseif ($ta -match 'Exception' -or $ta -match 'Error') { $Tt.Status = 'error'; Add-MemTourNote $Tt 'am refused the background trim' }
        else {
            $Tt.Status = 'ok'
            Wait-Sec $script:Tm['memTourTrimSec'] 'memTourTrimSec'
            try { Invoke-MemTourReads $Tt }
            catch { $Tt.Status = 'error'; Add-MemTourNote $Tt (Get-ErrText $_); throw }
        }
    }
    Save-RunJson $false
    Invoke-MemTourDoor $St 's4'
    $front = $false
    for ($w = 0; $w -le $script:MemTourFrontWaitSec; $w++) {
        if (Test-AppFront) { $front = $true; break }
        if ($w -lt $script:MemTourFrontWaitSec) { Start-Sleep -Seconds 1 }
    }
    if (-not $front) { throw 'ADBWALK-NOSCREEN: our app did not come back to the front after the return' }
    Invoke-MemTourPull $St 'android-walk-mem-tour-s4.txt' 'final pull'
    $St.Log = 'android-walk-mem-tour-s4.txt'
    if ($Tt.Status -cne 'skipped') { $Tt.Log = 'android-walk-mem-tour-s4.txt' }
}

function Invoke-MemTourS5($St) {
    # Home, the forced collection (the s5 door with gc 1), memTourTrimSec, the reads. The app stays on Chats.
    [void](Invoke-ShellReq 'logcat -c')
    Invoke-MemTourHome $St
    Invoke-MemTourDoor $St 's5'
    Wait-Sec $script:Tm['memTourTrimSec'] 'memTourTrimSec'
    Invoke-MemTourReads $St
    Invoke-MemTourPull $St 'android-walk-mem-tour-s5.txt' 'final pull'
    $St.Log = 'android-walk-mem-tour-s5.txt'
}

function Invoke-MemTourState([string]$Name) {
    # One state of the tour. An exception ends the tour (the state is an error); a -Flags stop or a refused command (ADBWALK-STOP) is recorded
    # and goes on to the main catch.
    $st = $script:MemTour.StateOf[$Name]
    $st.Status = 'ok'
    try {
        if ($Name -ceq 's0') { Invoke-MemTourS0 $st }
        elseif ($Name -ceq 's1') { Invoke-MemTourS1 $st }
        elseif ($Name -ceq 's2') { Invoke-MemTourS2 $st }
        elseif ($Name -ceq 's3') { Invoke-MemTourS3 $st }
        elseif ($Name -ceq 's4') { Invoke-MemTourS4 $st $script:MemTour.StateOf['s4t'] }
        elseif ($Name -ceq 's5') { Invoke-MemTourS5 $st }
    } catch {
        $msg = [string]$_.Exception.Message
        $st.Status = 'error'
        $script:MemTourEnded = $true
        if (-not $script:MemTour.Notes.Contains('the tour ended in ' + $Name)) { $script:MemTour.Notes.Add('the tour ended in ' + $Name) }
        if ($msg.StartsWith('ADBWALK-STOP:')) {
            $script:MemTour.Status = 'stopped'
            Save-RunJson $false
            throw
        }
        Add-MemTourNote $st (Get-ErrText $_)
    }
    Save-RunJson $false
    $line = '[mem-tour ' + $Name + '] ' + $st.Status + ', ' + $st.Reads.Count + ' reads'
    if ($st.Notes.Count -gt 0) { $line += ' - ' + (Get-SafeNote ($st.Notes -join ', ')) }
    Say-Log $line
    if ($Name -ceq 's4') {
        $tt = $script:MemTour.StateOf['s4t']
        $line2 = '[mem-tour s4t] ' + $tt.Status + ', ' + $tt.Reads.Count + ' reads'
        if ($tt.Notes.Count -gt 0) { $line2 += ' - ' + (Get-SafeNote ($tt.Notes -join ', ')) }
        Say-Log $line2
    }
}

function Invoke-MemTourStep {
    # Batch memtour: ONE tour of the states s0 .. s5 (s4t inside s4). A gap or a halted run = every state skipped, no command sent. A tour that
    # ended early leaves the phone as the old steps do (Invoke-EnsureHome), unless the run is halted or the app was just restarted and proven.
    $script:MemTour = New-MemTour
    $script:MemTourEnded = $false
    $script:MemTourRecover = 'ui'
    $why = ''
    if ($script:Halted) { $why = $script:HaltNote }
    else { $why = Get-StepGap 'mem-tour' }
    if ($why) {
        $script:MemTour.Status = 'skipped'
        $script:MemTour.Notes.Add((Protect-Text $why))
        foreach ($st in $script:MemTour.States) { Add-MemTourNote $st $why }
        Save-RunJson $false
        Say-Log ('[mem-tour] skipped - ' + (Get-SafeNote $why))
        return
    }
    Say-Log ('[mem-tour] the tour starts (tap ' + $script:MemTour.Tap + ')')
    foreach ($sn in @('s0', 's1', 's2', 's3', 's4', 's5')) {
        if ($script:MemTourEnded -or $script:Halted) {
            foreach ($skn in @($sn, 's4t')) {
                $sk = $script:MemTour.StateOf[$skn]
                if ($sk.Status -ceq 'skipped' -and $sk.Notes.Count -eq 0) { Add-MemTourNote $sk 'the tour ended before this state' }
            }
            continue
        }
        Invoke-MemTourState $sn
    }
    if ($script:MemTourEnded) { $script:MemTour.Status = 'stopped' }
    else {
        foreach ($st in $script:MemTour.States) { if ($st.Status -cne 'ok') { $script:MemTour.Status = 'error' } }
    }
    Save-RunJson $false
    Say-Log ('[mem-tour] ' + $script:MemTour.Status)
    if ($script:MemTourEnded -and -not $script:Halted -and $script:MemTourRecover) {
        $script:NeedRecover = $true
        $script:LastFailed = ($script:MemTourRecover -ceq 'ui')
        [void](Invoke-EnsureHome)
    }
    Clear-FileStepPngs
}

# ---------------------------------------------------------------- pre-flight
function Get-PackageInfo {
    $r = Invoke-Shell ('dumpsys package ' + $script:Pkg + ' | grep -e versionName= -e versionCode= -e lastUpdateTime=')
    $o = @{ VersionName = ''; VersionCode = ''; LastUpdate = '' }
    foreach ($l in (Split-Lines $r.StdOut)) {
        $t = Get-Clean $l
        if (-not $t) { continue }
        if (-not $o.VersionName -and $t -cmatch 'versionName=([0-9A-Za-z._-]{1,40})(\s|\z)') { $o.VersionName = $Matches[1] }
        if (-not $o.VersionCode -and $t -cmatch 'versionCode=([0-9]{1,12})(\s|\z)') { $o.VersionCode = $Matches[1] }
        if (-not $o.LastUpdate -and $t -cmatch 'lastUpdateTime=([0-9: -]{1,40})') { $o.LastUpdate = Get-Clean $Matches[1] }
    }
    return $o
}

function Test-PackageInstalled {
    $r = Invoke-Shell ('pm path ' + $script:Pkg)
    return ($r.ExitCode -eq 0 -and $r.StdOut -cmatch '(?m)^package:')
}

function Get-DeviceFacts {
    $f = @{}
    $rel = Get-Clean (Invoke-Shell 'getprop ro.build.version.release').StdOut
    $f.Release = ''
    if ($rel -cmatch '^[0-9A-Za-z._-]{1,20}\z') { $f.Release = $rel }
    $sdk = Get-Clean (Invoke-Shell 'getprop ro.build.version.sdk').StdOut
    $f.Sdk = ''
    if ($sdk -cmatch '^[0-9]{1,3}\z') { $f.Sdk = $sdk }
    $f.Width = $null; $f.Height = $null; $f.Density = $null
    $ws = (Invoke-Shell 'wm size').StdOut
    if ($ws -cmatch 'Physical size:\s*([0-9]{1,5})x([0-9]{1,5})') { $f.Width = [int]$Matches[1]; $f.Height = [int]$Matches[2] }
    $f.Override = ($ws -cmatch 'Override size:\s*([0-9]{1,5}x[0-9]{1,5})')
    $f.OverrideText = ''
    if ($f.Override) { $f.OverrideText = $Matches[1] }
    $wd = (Invoke-Shell 'wm density').StdOut
    if ($wd -cmatch 'Physical density:\s*([0-9]{1,4})') { $f.Density = [int]$Matches[1] }
    # The refresh rate as one rounded number; no raw dumpsys text leaves the phone.
    $disp = (Invoke-Shell 'dumpsys display | grep -i -e framerate').StdOut
    $f.Refresh = ''
    $num = $null
    if ($disp -cmatch 'mActiveRenderFrameRate=([0-9]{1,4}(\.[0-9]{1,9})?)') { $num = $Matches[1] }
    elseif ($disp -cmatch 'renderFrameRate ([0-9]{1,4}(\.[0-9]{1,9})?)') { $num = $Matches[1] }
    if ($num) { $f.Refresh = 'renderFrameRate=' + [math]::Round([double]::Parse($num, $script:Inv)) }
    return $f
}

function Select-Device {
    [void](Invoke-Adb -AdbArgs @('start-server') -NoSerial -TimeoutSec 30)
    $r = Invoke-Adb -AdbArgs @('devices') -NoSerial -TimeoutSec 30
    if ($r.ExitCode -ne 0) { Stop-Walk ('adb devices failed: ' + (Get-AdbWhy $r)) }
    $rows = New-Object System.Collections.Generic.List[object]
    foreach ($l in (Split-Lines $r.StdOut)) {
        $t = Get-Clean $l
        if (-not $t -or $t.StartsWith('List of devices') -or $t.StartsWith('*')) { continue }
        # adb prints <serial><TAB><state>; any other row is "other" and never selected. States from a fixed set only.
        $cells = $l.TrimEnd([char]13).Split([char]9)
        if ($cells.Count -ne 2 -or -not $cells[0]) { $rows.Add(@{ Id = $null; State = 'other' }); continue }
        $st = 'other'
        foreach ($known in @('device', 'unauthorized', 'offline', 'recovery', 'sideload', 'bootloader', 'host')) { if (Test-Ordinal $cells[1] $known) { $st = $known } }
        if ($cells[1].StartsWith('no permissions', [System.StringComparison]::Ordinal)) { $st = 'no permissions' }
        $rows.Add(@{ Id = $cells[0]; State = $st })
    }
    $states = @($rows | ForEach-Object { $_.State }) -join ', '
    if (-not $states) { $states = 'none' }
    Say ('  adb devices: ' + $rows.Count + ' attached (' + $states + ')')
    if ($Serial) {
        $hit = @($rows | Where-Object { $_.Id -and (Test-Ordinal $_.Id $Serial) })
        if ($hit.Count -eq 0) { Stop-Walk 'the -Serial device is not attached' }
        if ($hit[0].State -ne 'device') { Stop-Walk ('the -Serial device is in state ' + $hit[0].State) }
        $sel = $Serial
    } else {
        $ready = @($rows | Where-Object { $_.Id -and $_.State -ceq 'device' })
        if ($ready.Count -eq 0) { Stop-Walk ('no phone in state device (seen: ' + $states + '); unauthorized = accept the USB debugging prompt') }
        if ($ready.Count -gt 1) { Stop-Walk ([string]$ready.Count + ' phones in state device: pass -Serial') }
        $sel = $ready[0].Id
    }
    # A short serial cannot be masked without corrupting numbers in the output.
    if (-not (Test-SerialMaskable $sel)) { Stop-Walk 'serial too short to mask safely: pass none / use USB' }
    $sl = $sel.ToLowerInvariant()
    foreach ($word in (@($script:AllSteps) + @('killrenderer', $script:Pkg, 'shot', 'android-walk', 'meminfo', 'cal', 'summary', 'run'))) {
        if ($word.Contains($sl) -or $sl.Contains($word)) { Stop-Walk 'serial collides with an output word: masking it would rewrite file names' }
    }
    $script:DevSerial = $sel
}

function Invoke-Preflight {
    Say-Log ('pre-flight (adb: ' + [System.IO.Path]::GetFileName($script:AdbPath) + ')')
    Select-Device
    $model = Get-Clean (Invoke-Shell 'getprop ro.product.model').StdOut
    $want = [string](Get-Field (Get-Field $script:Cfg 'device') 'model')
    if (-not $model) { Stop-Walk 'cannot read ro.product.model' }
    if (-not (Test-Ordinal $model $want)) { Stop-Walk ('wrong phone: model ' + (Get-SafeNote $model) + ', a52s.json wants ' + $want) }
    # A run that was killed left its restore behind: apply it before any other gate, and before reading the "old" value.
    Invoke-PendingRestore
    # The phone log, the raw and the candidate file of a tour pull that an earlier run left on the phone (a link lost before the command's
    # trap or the walk's rm ran): rm -f of exactly these three names; the result is not read (as in Restore-Phone).
    try { [void](Invoke-Shell ('rm -f ' + $script:PhoneLog)) } catch { }
    try { [void](Invoke-Shell ('rm -f ' + $script:PhoneRaw)) } catch { }
    try { [void](Invoke-Shell ('rm -f ' + $script:PhoneCand)) } catch { }
    # Batch walkauto: the screen read that an earlier auto run left on the phone.
    if ($script:Mode -eq 'auto') { try { [void](Invoke-Shell ('rm -f ' + $script:PhoneUi)) } catch { } }
    $b = Invoke-Shell 'dumpsys battery'
    if ($b.StdOut -cnotmatch '(?m)^\s*level:\s*([0-9]{1,3})') { Stop-Walk 'cannot read the battery level' }
    $level = [int]$Matches[1]
    if ($level -le 50) { Stop-Walk ('battery ' + $level + '% (needs more than 50%): charge the phone') }
    $script:BatteryLevel = $level
    Say ('  phone ' + (Get-SafeNote $model) + ', battery ' + $level + '%')
    if ($Apk) {
        $before = $null
        if (Test-PackageInstalled) { $before = Get-PackageInfo }
        Say '  install -r (this can take a minute)'
        $ir = Invoke-Adb -AdbArgs @('install', '-r', $script:ApkFull) -TimeoutSec 300
        if ($ir.ExitCode -ne 0 -or $ir.StdOut -cnotmatch '(?m)^Success') {
            Stop-Walk ('install -r failed (exit ' + $ir.ExitCode + '): ' + (Get-AdbWhy $ir))
        }
        if (-not (Test-PackageInstalled)) { Stop-Walk ('after install -r ' + $script:Pkg + ' is still missing: the APK is not the dev build') }
        $after = Get-PackageInfo
        if ($before -and $before.LastUpdate -and $after.LastUpdate -eq $before.LastUpdate) {
            Stop-Walk ('install -r did not update ' + $script:Pkg + ' (lastUpdateTime unchanged): is the APK the dev build?')
        }
        Say-Log '  installed'
    }
    if (-not (Test-PackageInstalled)) { Stop-Walk ('package ' + $script:Pkg + ' is not installed') }
    $ra = Invoke-Shell ('cmd package resolve-activity --brief -c android.intent.category.LAUNCHER ' + $script:Pkg)
    $lastLine = ''
    foreach ($l in (Split-Lines $ra.StdOut)) { $c = Get-Clean $l; if ($c) { $lastLine = $c } }
    if ($lastLine -cnotmatch ('^' + [regex]::Escape($script:Pkg) + '/([A-Za-z0-9_.]{1,120})\z')) {
        Stop-Walk 'cannot resolve the launcher activity'
    }
    $script:Comp = $lastLine
    $activity = $Matches[1]
    $pi = Get-PackageInfo
    $facts = Get-DeviceFacts
    $script:Facts = $facts
    $script:PkgInfo = $pi
    $stay = Get-Clean (Invoke-Shell 'settings get global stay_on_while_plugged_in').StdOut
    if ($stay -cnotmatch '^([0-9]|1[0-5])\z') { Stop-Walk 'cannot read stay_on_while_plugged_in (not 0..15)' }
    $script:StayOld = [int]$stay
    $zen = Get-Clean (Invoke-Shell 'settings get global zen_mode').StdOut
    $script:Dnd = ''
    if ($zen -cmatch '^[1-3]\z') { $script:Dnd = 'on' } elseif ($zen -cmatch '^0\z') { $script:Dnd = 'off' }
    # Batch walkauto: a heads-up notification does not take the focus and can take a tap; the automatic cards need Do not disturb ON.
    if ($script:Mode -eq 'auto' -and $script:Dnd -cne 'on') { Stop-Walk 'Do not disturb is off: turn it on for the automatic cards (a notification can take a tap)' }
    if ($script:Dnd -eq 'off') { Say-Log 'WARNING: Do not disturb is off: a notification of another app can appear in a screenshot (turn it on for unattended runs)' }
    elseif (-not $script:Dnd) { Say-Log 'WARNING: Do not disturb state unknown: a notification of another app can appear in a screenshot (turn it on for unattended runs)' }

    # From here on the script changes phone state: the restore is persisted FIRST.
    Write-Pending
    [void](Invoke-Shell 'input keyevent KEYCODE_WAKEUP')
    Start-Sleep -Milliseconds 500
    [void](Invoke-Shell 'wm dismiss-keyguard')
    Start-Sleep -Milliseconds 1500
    $st = Get-ScreenState
    if (-not $st.Awake) { Stop-Walk 'the screen did not wake: unlock the phone, keep it on, run again' }
    if ($st.Locked) { Stop-Walk ('unlock the phone (' + $st.Why + ' after wm dismiss-keyguard); the script never types a PIN') }
    $sr = Invoke-Shell 'svc power stayon usb'
    if ($sr.ExitCode -ne 0) { Say-Log ('  warning: svc power stayon usb failed: ' + (Get-AdbWhy $sr)) }
    $g = Invoke-Shell 'logcat -G 16M'
    if ($g.ExitCode -ne 0) { Say-Log ('  warning: logcat -G 16M failed (the log buffer may be small): ' + (Get-AdbWhy $g)) }
    $c = Invoke-Shell 'logcat -c'
    if ($c.ExitCode -ne 0) { Stop-Walk ('logcat -c failed: ' + (Get-AdbWhy $c)) }

    $dev = [ordered]@{ model = (Get-SafeNote $model) }
    if ($facts.Release) { $dev['release'] = $facts.Release }
    if ($facts.Sdk) { $dev['sdk'] = $facts.Sdk }
    if ($null -ne $facts.Width) { $dev['width'] = $facts.Width; $dev['height'] = $facts.Height }
    if ($null -ne $facts.Density) { $dev['density'] = $facts.Density }
    $dev['refresh'] = $facts.Refresh
    if ($script:Dnd) { $dev['dnd'] = $script:Dnd }
    $script:DevInfo = $dev
    $script:AppInfo = [ordered]@{ package = $script:Pkg; activity = $activity; versionName = $pi.VersionName; versionCode = $pi.VersionCode }
    Say-Log ('pre-flight ok: ' + (Get-SafeNote $model) + ' Android ' + $facts.Release + ', ' + $script:Pkg + ' ' + $pi.VersionName + ' (' + $pi.VersionCode + ')')
}

# ---------------------------------------------------------------- walk and calibrate
function Get-EstimateSec {
    $t = $script:Tm
    $n = $script:RepeatsN
    $sum = 30
    if ($script:FlagsAsked) { $sum += 60 }
    foreach ($s in $script:StepsReq) {
        if ($s -eq 'coldstart') { $sum += $n * ($t['coldStartIdleSec'] + $t['coldStartSettleSec'] + 10) }
        elseif ($s -eq 'chat-intent' -or $s -eq 'chat-tap') { $sum += $n * (($t['chatSettleMs'] + $t['backSettleMs']) / 1000 + 6) }
        elseif ($s -eq 'scroll') { $sum += 5 + $n * (2 * $t['scrollSettleMs'] / 1000 + 6) }
        elseif ($s -eq 'resume') { $sum += $n * ($t['resumeWaitSec'] + ($t['chatSettleMs'] + $t['backSettleMs']) / 1000 + 10) }
        elseif ($s -eq 'resume-long') { $sum += $t['resumeLongWaitSec'] + ($t['chatSettleMs'] + $t['backSettleMs']) / 1000 + 10 }
        elseif ($s -eq 'mem-home' -or $s -eq 'mem-end') { $sum += $t['memQuietSec'] + 6 }
        elseif ($s -eq 'mem-trim') { $sum += 11 }
        elseif ($s -eq 'network') { $sum += $t['wifiOffSec'] + 36 }
        elseif ($s -eq 'killrenderer') { $sum += 12 }
        elseif ($s -eq 'resume-now') { $sum += $n * ($t['resumeWaitSec'] + ($t['chatSettleMs'] + $t['backSettleMs']) / 1000 + 8) }
        elseif ($s -eq 'resume-3s') { $sum += $n * ($t['resumeWaitSec'] + ($t['resumeLateTapMs'] + $t['chatSettleMs'] + $t['backSettleMs']) / 1000 + 8) }
        elseif ($s -eq 'chatinfo') { $sum += $n * ((2 * $t['chatSettleMs'] + 2 * $t['backSettleMs']) / 1000 + 10) }
        elseif ($script:TabNames.ContainsKey($s)) { $sum += $n * (2 * $t['tabSettleMs'] / 1000 + 7) }
        elseif ($s -eq 'history' -and $script:HistSeedIdx -ge 0) { $sum += $n * ($t['coldStartSettleSec'] + 12 + ($t['chatSettleMs'] + $t['scrollSettleMs'] + $t['backSettleMs']) / 1000 + 6 * ($t['historySwipeMs'] / 1000 + 1) + 8) }
        elseif ($s -eq 'history') { $sum += $n * (($t['chatSettleMs'] + $t['scrollSettleMs'] + $t['backSettleMs']) / 1000 + 10 * ($t['historySwipeMs'] / 1000 + 1) + 8) }
        elseif ($s -eq 'scroll-image') { $sum += 5 + $n * (2 * $t['scrollSettleMs'] / 1000 + 6) }
        elseif ($script:FileChatKeys.ContainsKey($s)) { $sum += $n * (($t['chatSettleMs'] + 2 * $t['scrollSettleMs'] + $t['backSettleMs']) / 1000 + 10) }
        elseif ($s -eq 'viewer') { $sum += 5 + $t['chatSettleMs'] / 1000 + $n * ($t['backSettleMs'] / 1000 + 12) }
        elseif ($s -eq 'downloads') { $sum += $n * ((3 * $t['scrollSettleMs'] + 3 * $t['tabSettleMs']) / 1000 + 19) }
        # Batch photo1a: per index one restart (its own settle + 12 s of proof) and Repeats + 1 reps (the chat settle, the media wait, BACK).
        elseif ($s -eq 'open-seed') { $sum += $script:SeedIdx.Count * ($t['coldStartSettleSec'] + 12 + ($n + 1) * (($t['chatSettleMs'] + $t['backSettleMs']) / 1000 + 10)) }
        elseif ($s -eq 'mem-photos') { $sum += $t['memQuietSec'] + 6 }
        # Batch walktools2 (item 2): per rep the idle, the fixed wait and about 8 s of commands (a start that is not proven adds two pulls).
        elseif ($s -eq 'coldstart-watch') { $sum += $n * ($t['coldStartIdleSec'] + $script:WatchWaitSec + 8) }
        # Batch memtour: ONE tour (not per rep); a gap = a few seconds.
        elseif ($s -eq 'mem-tour') { $sum += Get-MemTourEstimateSec }
    }
    return [int]$sum
}

function Invoke-Walk {
    $script:WalkStarted = $true
    Save-RunJson $false
    $est = Get-EstimateSec
    Say-Log ('walk: ' + (Get-MemTourStepsText) + ' - estimate about ' + [math]::Ceiling($est / 60) + ' min')
    if ($script:FlagsAsked) { Invoke-FlagsSetup }
    foreach ($s in $script:StepsReq) {
        if ($s -eq 'coldstart') { Invoke-Step 'coldstart' $script:RepeatsN $false }
        elseif ($s -eq 'mem-home') { Invoke-MemPhase 'home' }
        elseif ($s -eq 'chat-intent') { Invoke-Step 'chat-intent' $script:RepeatsN $true }
        elseif ($s -eq 'chat-tap') { Invoke-Step 'chat-tap' $script:RepeatsN $true }
        elseif ($s -eq 'scroll') { Invoke-ScrollStep 'scroll' 0 'the chat of seed 0' }
        elseif ($s -eq 'resume-now' -or $s -eq 'resume-3s' -or $s -eq 'chatinfo' -or $script:TabNames.ContainsKey($s)) { Invoke-Step $s $script:RepeatsN $true }
        elseif ($s -eq 'history' -and $script:HistSeedIdx -ge 0) { Invoke-HistorySeedStep }
        elseif ($s -eq 'history') {
            Invoke-Step 'history' $script:RepeatsN $true
            # The step leaves the chat closed: after a failed rep, one bounded recovery.
            if ($script:NeedRecover -and -not $script:Halted) { [void](Invoke-EnsureHome) }
        }
        elseif ($s -eq 'scroll-image') { Invoke-ScrollStep 'scroll-image' $script:ImageSeed 'the image chat' }
        elseif ($script:FileChatKeys.ContainsKey($s) -or $s -eq 'downloads') {
            # Batch filewalk: each rep starts from Chats and leaves the app there; after a failed rep, one bounded recovery.
            Invoke-Step $s $script:RepeatsN $true
            if ($script:NeedRecover -and -not $script:Halted -and -not (Get-StepGap $s)) { [void](Invoke-EnsureHome) }
            Clear-FileStepPngs
        }
        elseif ($s -eq 'viewer') { Invoke-ViewerStep }
        elseif ($s -eq 'open-seed') { Invoke-OpenSeedStep }
        elseif ($s -eq 'mem-photos') { Invoke-MemPhase 'photos' }
        elseif ($s -eq 'mem-tour') { Invoke-MemTourStep }
        elseif ($s -eq 'resume') { Invoke-Step 'resume' $script:RepeatsN $true }
        elseif ($s -eq 'resume-long') { Invoke-Step 'resume-long' 1 $true }
        elseif ($s -eq 'network') { Invoke-Step 'network' 1 $false }
        elseif ($s -eq 'mem-end') { Invoke-MemPhase 'end' }
        elseif ($s -eq 'mem-trim') { Invoke-MemPhase 'trim' }
        elseif ($s -eq 'killrenderer') { Invoke-Step 'killrenderer' 1 $true }
        # Batch walktools2 (item 2): every rep force-stops and cold-starts the app itself (no home check before a rep).
        elseif ($s -eq 'coldstart-watch') { Invoke-Step 'coldstart-watch' $script:RepeatsN $false }
    }
}

function Save-CalShot([string]$Name, [string]$Expect, $Cal) {
    $entry = [ordered]@{ file = $Name; expect = $Expect }
    $local = $null
    try {
        # Focus BEFORE screencap: a foreign window is never photographed.
        if (-not (Test-AppFront)) {
            $entry['error'] = 'foreign window in front (no screenshot)'
            Say ('  ' + $Name + ' not taken: foreign window in front')
        } else {
            $local = Save-Shot $Name
            if (-not (Test-AppFront)) {
                $entry['error'] = 'foreign window during the screenshot (PNG deleted)'
                $gone = Remove-LocalFile $local
                if (-not $gone) { $entry['error'] = 'foreign window during the screenshot, local file not deleted' }
                $local = $null
                if ($gone) { Say ('  ' + $Name + ' deleted: foreign window during the screenshot') }
                else { Say ('  ' + $Name + ' NOT deleted: foreign window during the screenshot') }
            } else {
                $Cal.files.Add($Name)
                Say ('  ' + $Name)
            }
        }
    } catch {
        $m = [string]$_.Exception.Message
        if ($m.StartsWith('ADBWALK-STOP:')) { throw }
        $entry['error'] = Get-ErrText $_
        Say ('  ' + $Name + ' failed: ' + $entry['error'])
    }
    $script:CalShots.Add(@{ Entry = $entry; Path = $local })
}

function Add-CalTry($Cal, [string]$Name, [string]$Result, [string]$Note) {
    $Cal.tries.Add([ordered]@{ name = $Name; result = $Result; note = (Get-SafeNote $Note) })
    Say ('  try ' + $Name + ': ' + $Result)
}

function Invoke-CalInput($Cal, [string]$Cmd, [string]$Label) {
    # Every tap and swipe is gated by the focus; returns $true when the input was sent.
    if (-not (Test-AppFront)) { $Cal.notes.Add($Label + ' skipped: foreign window in front'); return $false }
    [void](Invoke-Shell $Cmd)
    return $true
}

function Get-LoadMoreCount {
    # The number of "[P1] shell send loadmore" lines since the last logcat -c; $null when unreadable.
    $p = Invoke-Shell $script:LoadPollCmd
    if ($p.TimedOut) { return $null }
    if ((Get-Clean $p.StdOut) -cmatch '^([0-9]{1,9})\z') { return [int]$Matches[1] }
    return $null
}

function Get-LogCount([string]$Key) {
    # The number of lines of one frames-poll kind since the last logcat -c (a count only); $null when unreadable.
    $cmd = $script:FramePoll[$Key]
    if (-not $cmd) { return $null }
    $p = Invoke-Shell $cmd
    if ($p.TimedOut) { return $null }
    if ((Get-Clean $p.StdOut) -cmatch '^([0-9]{1,9})\z') { return [int]$Matches[1] }
    return $null
}

function Wait-LogCount([string]$Key, [int]$TimeoutMs, [int]$Above = 0) {
    # Polls every 300 ms until the count is above $Above (0 = at least one line); $false at the timeout.
    # At least one poll is made, also with a timeout of 0.
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    while ($true) {
        $c = Get-LogCount $Key
        if ($null -ne $c -and $c -gt $Above) { Write-WalkLog ('frames line ' + $Key + ' after ' + $sw.ElapsedMilliseconds + ' ms'); return $true }
        if ($sw.ElapsedMilliseconds -ge $TimeoutMs) { Write-WalkLog ('no frames line ' + $Key + ' within ' + $TimeoutMs + ' ms'); return $false }
        Start-Sleep -Milliseconds 300
    }
}

function Get-LastCalShot {
    if ($script:CalShots.Count -eq 0) { return $null }
    return $script:CalShots[$script:CalShots.Count - 1]
}

function Test-CalShotScreen($Shot, [string]$Expect) {
    # The probe check of a calibration PNG at once; a screenshot that was not taken fails.
    if ($null -eq $Shot -or -not $Shot.Path) { return $false }
    # A screen that is not calibrated is never a confirmed screen.
    if (Get-ScreenGap $Expect) { return $false }
    $chk = Test-Screen $Shot.Path $Expect
    return [bool]$chk.Ok
}

function Remove-CalShot($Cal, $Shot, [string]$Why) {
    # A calibration PNG that is not the screen it was meant to be may show Wallet or Account: it is deleted.
    $name = [string]$Shot.Entry['file']
    if (Remove-LocalFile $Shot.Path) {
        $Shot.Entry['error'] = $Why + ': PNG deleted'
        $Shot.Path = $null
        [void]$Cal.files.Remove($name)
        Say ('  ' + $name + ' deleted: ' + $Why)
    } else {
        $Shot.Entry['error'] = $Why + ': local file not deleted'
        Say ('  ' + $name + ' NOT deleted: ' + $Why)
    }
}

function Invoke-CalNewTaps($Cal) {
    # One try of each tap point and swipe of the walk-steps-2 steps; cal-log.txt then holds their log lines.
    # No screenshot while Apps, Wallet or Account is in front: those tabs show TEST account data.
    # The tab taps are gated like the walk (no logcat -c here: cal-log.txt keeps the earlier lines, so the count
    # BEFORE the tap is read and a count above it is awaited), and a screen check comes before each later input.
    $gapSeed0 = Get-SeedGap 0
    if ($gapSeed0) { $Cal.notes.Add('cal-08..10 not taken: ' + $gapSeed0) }
    elseif (Get-TapGap 'chatHeader') { $Cal.notes.Add('cal-08..10 not taken: ' + (Get-TapGap 'chatHeader')) }
    else {
        $seedI = Get-Seed 0
        [void](Invoke-Shell ('am start -n ' + $script:Comp + ' --es fa ' + $seedI))
        Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
        if (Invoke-CalInput $Cal (Get-TapText 'chatHeader') 'cal-08 tap') {
            Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
            Save-CalShot 'cal-08-chatinfo.png' 'chatinfo' $Cal
            if (Invoke-Back) { Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs' } else { $Cal.notes.Add('cal-09 BACK not sent: foreign window in front') }
            Save-CalShot 'cal-09-chat-after-info.png' 'chat' $Cal
        }
        if (Invoke-Back) { Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs' } else { $Cal.notes.Add('cal-10 BACK not sent: foreign window in front') }
        Save-CalShot 'cal-10-home-after-info.png' 'home' $Cal
    }
    # The last screenshot (cal-10, or cal-07 when cal-08..10 were not tried) must be the home screen: no tab tap otherwise.
    $homeUp = Test-CalShotScreen (Get-LastCalShot) 'home'
    # $skip12: why cal-12..13 are not tried. A cal-11 that failed (a tab tap that did not complete, or a PNG that is not
    # home) or that was not tried because home was not confirmed leaves the screen unknown: no further input.
    $skip12 = ''
    if (Get-TapGap 'tabChats') { $Cal.notes.Add('cal-11 not taken: ' + (Get-TapGap 'tabChats')) }
    elseif (-not $homeUp) {
        $Cal.notes.Add('cal-11 not taken: the last screenshot is not a confirmed home screen')
        $skip12 = 'the home screen was not confirmed before cal-11'
    }
    else {
        $tabKeys = @{ 'tabApps' = 'apps'; 'tabWallet' = 'wallet'; 'tabAccount' = 'account' }
        $to = 3 * $script:Tm['tabSettleMs']
        $failed = $false
        foreach ($tn in @('tabApps', 'tabWallet', 'tabAccount')) {
            if (Get-TapGap $tn) { $Cal.notes.Add('cal-11 ' + $tn + ' not tried: ' + (Get-TapGap $tn)); continue }
            $key = $tabKeys[$tn]
            $b = Get-LogCount $key
            $bs = 0
            $bcl = 0
            if ($key -eq 'account') { $bs = Get-LogCount 'settings'; $bcl = Get-LogCount 'settingsclosed' }
            if ($null -eq $b -or $null -eq $bs -or $null -eq $bcl) { $Cal.notes.Add('cal-11 ' + $tn + ' not tried: cannot count the frames lines in the phone log'); $failed = $true; break }
            if (-not (Invoke-CalInput $Cal (Get-TapText $tn) ('cal-11 ' + $tn))) { $failed = $true; break }
            if (-not (Wait-LogCount $key $to $b)) { $Cal.notes.Add('cal-11 ' + $tn + ': no frames line, no tap back'); $failed = $true; break }
            if ($key -eq 'account') {
                if (-not (Wait-LogCount 'settings' $to $bs)) { $Cal.notes.Add('cal-11 ' + $tn + ': no SettingsPage frames line, no tap back'); $failed = $true; break }
            }
            $bc = Get-LogCount 'chats'
            if ($null -eq $bc) { $Cal.notes.Add('cal-11 ' + $tn + ': cannot count the Chats frames lines, no tap back'); $failed = $true; break }
            if (-not (Invoke-CalInput $Cal (Get-TapText 'tabChats') 'cal-11 tabChats')) { $failed = $true; break }
            if ($key -eq 'account') {
                if (-not (Wait-LogCount 'settingsclosed' $to $bcl)) { $Cal.notes.Add('cal-11 ' + $tn + ': the SettingsPage did not close (no close line)'); $failed = $true; break }
            }
            if (-not (Wait-LogCount 'chats' $to $bc)) { $Cal.notes.Add('cal-11 ' + $tn + ': Chats did not come back (no frames line)'); $failed = $true; break }
            Wait-Ms 300 'after the Chats frames line'
        }
        if ($failed) {
            $Cal.notes.Add('cal-11 screenshot not taken: a tab tap did not complete')
            $skip12 = 'cal-11 did not complete'
            # Wallet, Account or Apps may still be in front: restart the app (it boots on Chats) before anything else.
            Reset-AppToChats
            $Cal.notes.Add('cal-11 failed: the app was restarted (a cold start lands on Chats)')
        } else {
            Save-CalShot 'cal-11-home-after-tabs.png' 'home' $Cal
            $s11 = Get-LastCalShot
            if ($s11 -and $s11.Path -and -not (Test-CalShotScreen $s11 'home')) { Remove-CalShot $Cal $s11 'not home' }
            if (-not (Test-CalShotScreen (Get-LastCalShot) 'home')) {
                $skip12 = 'the cal-11 screenshot is not a confirmed home screen'
                Reset-AppToChats
                $Cal.notes.Add('cal-11 screenshot is not home: the app was restarted (a cold start lands on Chats)')
            }
        }
    }
    $gapSeed5 = Get-SeedGap 5
    if ($skip12) { $Cal.notes.Add('cal-12..13 not taken: ' + $skip12) }
    elseif ($gapSeed5) { $Cal.notes.Add('cal-12..13 not taken: ' + $gapSeed5) }
    elseif (Get-SwipeGap 'historyOlder') { $Cal.notes.Add('cal-12..13 not taken: ' + (Get-SwipeGap 'historyOlder')) }
    else {
        $seedH = Get-Seed 5
        [void](Invoke-Shell ('am start -n ' + $script:Comp + ' --es fa ' + $seedH))
        Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
        # The chat screen must be up before any swipe; its PNG is kept (a chat or home screen), unless it is neither.
        Save-CalShot 'cal-12a-history-before.png' 'chat' $Cal
        $s12a = Get-LastCalShot
        if (-not (Test-CalShotScreen $s12a 'chat')) {
            if ($s12a -and $s12a.Path -and -not (Test-CalShotScreen $s12a 'home')) { Remove-CalShot $Cal $s12a 'not chat and not home' }
            $Cal.notes.Add('cal-12..13 not taken: the chat screen was not confirmed before the swipes')
        } else {
            $c0 = Get-LoadMoreCount
            $k = 0
            $got = 0
            if ($null -ne $c0) {
                while ($k -lt $script:Tm['historyMaxSwipes']) {
                    if (-not (Invoke-CalInput $Cal (Get-SwipeText 'historyOlder') 'cal-12 swipe')) { break }
                    $k++
                    Wait-Ms $script:Tm['historySwipeMs'] 'historySwipeMs'
                    $c = Get-LoadMoreCount
                    if ($null -eq $c) { break }
                    $got = $c - $c0
                    if ($got -ge 3) { break }
                }
            }
            Wait-Ms $script:Tm['scrollSettleMs'] 'scrollSettleMs'
            $hres = 'ok'
            if ($got -lt 3) { $hres = 'error' }
            Add-CalTry $Cal 'history' $hres ('loadmore lines ' + $got + ' after ' + $k + ' swipes')
            Save-CalShot 'cal-12-history.png' 'chat' $Cal
            $s12 = Get-LastCalShot
            if ($s12 -and $s12.Path -and -not (Test-CalShotScreen $s12 'chat') -and -not (Test-CalShotScreen $s12 'home')) { Remove-CalShot $Cal $s12 'not chat and not home' }
            if (Invoke-Back) { Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs' } else { $Cal.notes.Add('cal-13 BACK not sent: foreign window in front') }
            Save-CalShot 'cal-13-home-after-history.png' 'home' $Cal
            $s13 = Get-LastCalShot
            if ($s13 -and $s13.Path -and -not (Test-CalShotScreen $s13 'home')) { Remove-CalShot $Cal $s13 'not home' }
        }
    }
    # Batch filewalk (#46 r1 B1-1): Invoke-CalFileTaps honours a failed cal-11 (no further input).
    $script:CalSkip12 = $skip12
}

function Test-CalGateShot($Cal, $Shot, [string]$Expect) {
    # Batch filewalk: a cal PNG taken after its gate passed. While screens.<Expect> is not calibrated the gate is its only
    # check (the PNG is kept, so the probes can be read from it); once it is calibrated a PNG that fails the probes is deleted.
    if ($null -eq $Shot -or -not $Shot.Path) { return $false }
    if (Get-ScreenGap $Expect) { return $true }
    if (Test-CalShotScreen $Shot $Expect) { return $true }
    Remove-CalShot $Cal $Shot ('not ' + $Expect)
    return $false
}

function Invoke-CalReset($Cal, [string]$Why) {
    # #46 r1 (S-W-1): the calibrate form of Invoke-FileReset (the restart is proven, its notes go to calibrate.json).
    # Returns: proven. Not proven = no further input in this calibrate run.
    $rec = New-Rep 'cal' 0
    $ok = Invoke-FileReset $rec $Why
    foreach ($n in $rec.notes) { $Cal.notes.Add($n) }
    if ($ok) { $Cal.notes.Add($Why + ': the app was restarted, the restart is proven') }
    else { $Cal.notes.Add($Why + ': the restart is NOT proven: no further input') }
    return $ok
}

function Invoke-CalAccountScroll($Cal) {
    # Batch fixb3 (item 3): -Calibrate, the Account hub is in front (after the tabAccount gates): ONE swipe (swipes.accountDownloads of the
    # map when it is valid, else the fixed calibrate default $script:CalHubSwipe; a key that is PRESENT but invalid adds its gap text to the
    # note (review round 3 n3: not only "the fixed calibrate default"); the line used is printed in calibrate.json and walk.log),
    # scrollSettleMs, then cal-17s = the scrolled hub. cal-17s is KEPT ONLY while screens.accountScrolled is not set (the lead reads its
    # probes and the Downloads row from it). When the key is set the picture is DELETED at once: after a pass ('confirmed, not kept', before
    # anything else) and after a fail. $script:CalHubReady (the tap may follow) is set ONLY when screens.accountScrolled passes AND
    # taps.accountDownloads is set. Returns: the swipe was sent.
    $script:CalHubReady = $false
    $cmd = $script:CalHubSwipe
    $src = 'the fixed calibrate default'
    if (-not (Get-SwipeGap 'accountDownloads')) { $cmd = Get-SwipeText 'accountDownloads'; $src = 'swipes.accountDownloads of a52s.json' }
    elseif ($null -ne (Get-Field (Get-Field $script:Cfg 'swipes') 'accountDownloads')) { $src = 'the fixed calibrate default; swipes.accountDownloads of a52s.json is present but unusable (' + (Get-SwipeGap 'accountDownloads') + ')' }
    $Cal.notes.Add('cal-17s swipe (' + $src + '): ' + $cmd)
    Say-Log ('  cal-17s swipe (' + $src + '): ' + $cmd)
    if (-not (Invoke-CalInput $Cal $cmd 'cal-17s swipe')) { return $false }
    Wait-Ms $script:Tm['scrollSettleMs'] 'scrollSettleMs'
    Save-CalShot 'cal-17s-account-scrolled.png' 'accountScrolled' $Cal
    $s17s = Get-LastCalShot
    if (-not $s17s -or -not $s17s.Path) { $Cal.notes.Add('cal-17s not taken: no tap on Downloads'); return $true }
    try {
        if (Get-ScreenGap 'accountScrolled') {
            $Cal.notes.Add('cal-17s kept: ' + (Get-ScreenGap 'accountScrolled') + ' (read the probes of the scrolled hub and the Downloads row from it: set at least one probe ON the Downloads row (its icon) at the y of taps.accountDownloads, at least one on a row edge, and minMatch = the number of probes, because the tap follows ONE fixed swipe; the load-time rule cannot see a fling that stops short by a whole row, so also put one probe on a feature that does not repeat: the end of the hub or its last row (text only, not enforced)); no tap on Downloads')
        } elseif (Test-CalShotScreen $s17s 'accountScrolled') {
            Remove-CalShot $Cal $s17s 'confirmed, not kept'
            if (Get-TapGap 'accountDownloads') { $Cal.notes.Add('no tap on Downloads: ' + (Get-TapGap 'accountDownloads') + ' (cal-17s was deleted because screens.accountScrolled is set: read the point from the picture of the first calibrate, or make a calibrate run with screens.accountScrolled removed from a52s.json)') }
            else { $script:CalHubReady = $true }
        } else {
            Remove-CalShot $Cal $s17s 'not the scrolled Account hub'
            $Cal.notes.Add('no tap on Downloads: the scrolled hub was not confirmed')
        }
    } finally {
        # Review round 2 (m2): an exception (an IOException while the probes read the PNG, Ctrl+C) must not leave the picture of the Account hub
        # once screens.accountScrolled is set. A path that deleted it already has no Path left.
        if (-not (Get-ScreenGap 'accountScrolled') -and $s17s.Path) { Remove-CalShot $Cal $s17s 'cleanup after an error: the key is set, the picture is never kept' }
    }
    return $true
}

function Invoke-CalHubBack($Cal, [int]$To, [int]$Bcl, [int]$Bc) {
    # Batch fixb3 (item 3): the way back from the scrolled Account hub when no tap on Downloads follows: the tabChats tap and the two
    # frames-line gates, as the old path ends. Returns '' when Chats is back, else the reason (the caller restarts the app, proven).
    if (-not (Invoke-CalInput $Cal (Get-TapText 'tabChats') 'cal-18 tabChats')) { $why = 'tabChats not sent' }
    elseif (-not (Wait-LogCount 'settingsclosed' $To $Bcl)) { $why = 'the SettingsPage did not close (no close line)' }
    elseif (-not (Wait-LogCount 'chats' $To $Bc)) { $why = 'Chats did not come back (no frames line)' }
    else { $why = '' }
    if ($why) { Add-CalTry $Cal 'account-scroll' 'error' $why }
    else { Add-CalTry $Cal 'account-scroll' 'ok' 'the Account hub was scrolled, no tap on Downloads' }
    return $why
}

function Invoke-CalFileTaps($Cal) {
    # Batch filewalk: cal-14 (the image chat, no tap) whenever imageChatAddress is an image seed and screens.chat exists, so
    # the photoTile point can be read from it; cal-15..16 (one tap of taps.photoTile) only when that key exists; cal-17a..18
    # (batch fixb3: the tabAccount tap, ONE swipe, cal-17s; the one try of taps.accountDownloads only when screens.accountScrolled
    # passes AND that tap key exists). Nothing at all after a failed cal-11 (#46 r1 B1-1). No logcat -c here: the counts before each
    # tap are read and the gates wait for counts above them. The ONE picture of the Account hub is cal-17s (kept only while
    # screens.accountScrolled is not set); a viewer or Downloads PNG only after its gate passed; any failure after an Account tap,
    # or a foreign window after the photo tap, restarts the app and proves the restart.
    $to = 3 * $script:Tm['tabSettleMs']
    if ($script:CalSkip12) { $Cal.notes.Add('cal-14..18 not taken: ' + $script:CalSkip12 + ' (no further input)'); return }
    if (-not $script:ImageViewerOk) { $Cal.notes.Add('cal-14..16 not taken: walk.local.json imageChatAddress is not an image seed (Seed 51-53)') }
    elseif (Get-ScreenGap 'chat') { $Cal.notes.Add('cal-14..16 not taken: ' + (Get-ScreenGap 'chat')) }
    else {
        [void](Invoke-Shell ('am start -n ' + $script:Comp + ' --es fa ' + (Get-Seed $script:ImageSeed)))
        Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
        Save-CalShot 'cal-14-image-chat.png' 'chat' $Cal
        $s14 = Get-LastCalShot
        $reset = $false
        $vOk = $false
        if (-not (Test-CalShotScreen $s14 'chat')) {
            if ($s14 -and $s14.Path) { Remove-CalShot $Cal $s14 'not chat' }
            $Cal.notes.Add('cal-15 not taken: the image chat was not confirmed before the tap')
        } elseif (Get-TapGap 'photoTile') {
            $Cal.notes.Add('cal-15 not taken: ' + (Get-TapGap 'photoTile') + ' (read the point from cal-14)')
            $vOk = $true
        } else {
            $bv = Get-LogCount 'viewimage'
            $bo = Get-LogCount 'overlayopen'
            if ($null -eq $bv -or $null -eq $bo) { $Cal.notes.Add('cal-15 not taken: cannot count the viewer lines in the phone log'); $vOk = $true }
            elseif (-not (Save-FileRepPid)) { $Cal.notes.Add('cal-15 not taken: cannot read the app pid before the tap'); $vOk = $true }
            elseif (Invoke-CalInput $Cal (Get-TapText 'photoTile') 'cal-15 tap') {
                $vOk = Wait-FileGate 'viewimage' 'overlayopen' $script:FileGateMs $bv $bo
                if ($vOk) {
                    Add-CalTry $Cal 'viewer' 'ok' 'viewimage and frames-overlay-open lines seen'
                    Save-CalShot 'cal-15-viewer.png' 'viewer' $Cal
                    [void](Test-CalGateShot $Cal (Get-LastCalShot) 'viewer')
                } else {
                    Add-CalTry $Cal 'viewer' 'error' 'no viewimage / frames-overlay-open gate: no screenshot, no BACK'
                }
                if (-not (Test-AppFront)) {
                    # The OS chooser (a tap before the thumbnail arrived) or another window: no input to it.
                    $reset = $true
                    if (-not (Invoke-CalReset $Cal 'cal-15: a foreign window after the tap')) { return }
                } elseif ($vOk -and (Invoke-Back)) { Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs' }
            } else { $vOk = $true }
        }
        # #46 r1 (S-W-8): after a failed viewer gate no BACK at all: cal-16 decides (deleted unless home).
        if (-not $reset -and $vOk) {
            if (Invoke-Back) { Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs' } else { $Cal.notes.Add('cal-16 BACK not sent: foreign window in front') }
        }
        Save-CalShot 'cal-16-home-after-viewer.png' 'home' $Cal
        $s16 = Get-LastCalShot
        if ($s16 -and $s16.Path -and -not (Test-CalShotScreen $s16 'home')) { Remove-CalShot $Cal $s16 'not home' }
    }
    $gapDl = ''
    foreach ($tn in @('tabAccount', 'tabChats')) { if (-not $gapDl) { $gapDl = Get-TapGap $tn } }
    if ($gapDl) { $Cal.notes.Add('cal-17..18 not taken: ' + $gapDl); return }
    # #46 r1 (B1-1): a FRESH home check right before the tabAccount tap (no stale earlier shot); a home PNG is kept as
    # the old home shots are, and deleted when it is not home.
    Save-CalShot 'cal-17a-home-before.png' 'home' $Cal
    $s17a = Get-LastCalShot
    if (-not (Test-CalShotScreen $s17a 'home')) {
        if ($s17a -and $s17a.Path) { Remove-CalShot $Cal $s17a 'not home' }
        $Cal.notes.Add('cal-17..18 not taken: the home screen was not confirmed right before the tabAccount tap')
        return
    }
    $ba = Get-LogCount 'account'; $bs = Get-LogCount 'settings'; $bcl = Get-LogCount 'settingsclosed'; $bc = Get-LogCount 'chats'
    $bl = Get-LogCount 'loaddownloads'; $bso = Get-LogCount 'subscreenopen'; $bsc = Get-LogCount 'subscreenclose'
    if ($null -eq $ba -or $null -eq $bs -or $null -eq $bcl -or $null -eq $bc -or $null -eq $bl -or $null -eq $bso -or $null -eq $bsc) {
        $Cal.notes.Add('cal-17..18 not taken: cannot count the frames lines in the phone log')
        return
    }
    if (-not (Save-FileRepPid)) { $Cal.notes.Add('cal-17..18 not taken: cannot read the app pid before the tap'); return }
    if (-not (Test-AppFront)) { $Cal.notes.Add('cal-17 tabAccount skipped: foreign window in front'); return }
    # From the tap command on the Account screen may be in front: every failure restarts the app, no second input.
    $why = ''
    $gateOk = $false
    $r = Invoke-Shell (Get-TapText 'tabAccount')
    if ($r.ExitCode -ne 0 -or $r.TimedOut) { $why = 'the tabAccount tap command failed' }
    elseif (-not (Wait-LogCount 'account' $to $ba)) { $why = 'no account frames line' }
    elseif (-not (Wait-LogCount 'settings' $to $bs)) { $why = 'no SettingsPage frames line' }
    # Batch fixb3 (item 3): the swipe and cal-17s first; the tap on Downloads and cal-17 only when screens.accountScrolled passes AND
    # taps.accountDownloads is set; else the way back without the tap.
    elseif (-not (Invoke-CalAccountScroll $Cal)) { $why = 'the accountDownloads swipe was not sent' }
    elseif (-not $script:CalHubReady) { $gateOk = $true; $why = Invoke-CalHubBack $Cal $to $bcl $bc }
    elseif (-not (Invoke-CalInput $Cal (Get-TapText 'accountDownloads') 'cal-17 accountDownloads')) { $why = 'accountDownloads not sent' }
    elseif (-not (Wait-FileGate 'loaddownloads' 'subscreenopen' $script:FileGateMs $bl $bso)) { $why = 'no loaddownloads / frames-subscreen-open gate' }
    else {
        $gateOk = $true
        Add-CalTry $Cal 'downloads' 'ok' 'loaddownloads and frames-subscreen-open lines seen'
        # #46 r1 (S-W-7 / B1-5): the Downloads list shows the newest files first.
        $Cal.notes.Add('cal-17 shows the newest downloads: take it right after Remove the seed, then Seed')
        Say '  cal-17 shows the newest downloads: take it right after Remove the seed, then Seed'
        Save-CalShot 'cal-17-downloads.png' 'downloads' $Cal
        $s17 = Get-LastCalShot
        if (-not $s17.Path) { $why = 'the Downloads screenshot was not taken' }
        elseif (-not (Test-CalGateShot $Cal $s17 'downloads')) { $why = 'the Downloads screenshot is not the Downloads list' }
        elseif (-not (Invoke-Back)) { $why = 'BACK not sent' }
        elseif (-not (Wait-LogCount 'subscreenclose' $to $bsc)) { $why = 'no frames-subscreen-close line' }
        elseif (-not (Invoke-CalInput $Cal (Get-TapText 'tabChats') 'cal-18 tabChats')) { $why = 'tabChats not sent' }
        elseif (-not (Wait-LogCount 'settingsclosed' $to $bcl)) { $why = 'the SettingsPage did not close (no close line)' }
        elseif (-not (Wait-LogCount 'chats' $to $bc)) { $why = 'Chats did not come back (no frames line)' }
    }
    if ($why) {
        if (-not $gateOk) { Add-CalTry $Cal 'downloads' 'error' $why }
        [void](Invoke-CalReset $Cal ('cal-17 failed (' + $why + ')'))
        return
    }
    Wait-Ms 300 'after the Chats frames line'
    Save-CalShot 'cal-18-home-after-downloads.png' 'home' $Cal
    $s18 = Get-LastCalShot
    if ($s18 -and $s18.Path -and -not (Test-CalShotScreen $s18 'home')) {
        Remove-CalShot $Cal $s18 'not home'
        [void](Invoke-CalReset $Cal 'cal-18 screenshot is not home')
    }
}

function Invoke-Calibrate {
    $cal = [ordered]@{ schema = 1; tool = 'adb-walk'; run = $script:RunName; mode = 'calibrate' }
    if ($script:Hook) { $cal['adbHook'] = $true }
    $cal['device'] = $script:DevInfo
    $cal['app'] = $script:AppInfo
    $cal['files'] = (New-Object System.Collections.Generic.List[string])
    $cal['screenshots'] = (New-Object System.Collections.Generic.List[object])
    $cal['tries'] = (New-Object System.Collections.Generic.List[object])
    $cal['notes'] = (New-Object System.Collections.Generic.List[string])
    $script:TriesFile = Join-Path $script:RunDir 'tries.txt'
    $f = $script:Facts
    $pi = $script:PkgInfo
    $d = Invoke-Shell $script:StampCmd
    $st = Read-Stamp $d.StdOut
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.AppendLine('adb-walk calibrate ' + $script:RunName)
    [void]$sb.AppendLine('model: ' + $script:DevInfo['model'])
    [void]$sb.AppendLine('release: ' + $f.Release)
    [void]$sb.AppendLine('sdk: ' + $f.Sdk)
    [void]$sb.AppendLine('wm size (physical): ' + $f.Width + 'x' + $f.Height + '   override: ' + $f.OverrideText)
    [void]$sb.AppendLine('wm density (physical): ' + $f.Density)
    [void]$sb.AppendLine('refresh: ' + $f.Refresh)
    [void]$sb.AppendLine('battery level: ' + $script:BatteryLevel)
    [void]$sb.AppendLine('stay_on_while_plugged_in (before the run): ' + $script:StayOld)
    [void]$sb.AppendLine('resolved component: ' + $script:Comp)
    [void]$sb.AppendLine('versionName: ' + $pi.VersionName)
    [void]$sb.AppendLine('versionCode: ' + $pi.VersionCode)
    if ($st.T0) { [void]$sb.AppendLine('phone date +%m-%dT%H:%M:%S.%N: parses, stamp ' + $st.T0 + ' (exit ' + $d.ExitCode + ')') }
    else { [void]$sb.AppendLine('phone date +%m-%dT%H:%M:%S.%N: ' + $st.Note + ' (exit ' + $d.ExitCode + ')') }
    [void]$sb.AppendLine('PNG probe reader (System.Drawing): ' + (Initialize-Drawing))
    Write-TextFile (Join-Path $script:RunDir 'device.txt') $sb.ToString()
    $cal.files.Add('device.txt')
    Say '  device.txt'

    [void](Invoke-Shell ('am force-stop ' + $script:Pkg))
    [void](Invoke-Shell ('am start -W -n ' + $script:Comp) 60)
    Wait-Sec 12 'calibrate start'
    Save-CalShot 'cal-01-home.png' 'home' $cal
    $seed0 = $null
    if (-not (Get-SeedGap 0)) { $seed0 = Get-Seed 0 }
    if ($seed0) {
        [void](Invoke-Shell ('am start -n ' + $script:Comp + ' --es fa ' + $seed0))
        Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
        Save-CalShot 'cal-02-chat-intent.png' 'chat' $cal
        if (-not (Get-SwipeGap 'chatOlder')) {
            if (Invoke-CalInput $cal (Get-SwipeText 'chatOlder') 'cal-03 swipe') {
                Wait-Ms $script:Tm['scrollSettleMs'] 'scrollSettleMs'
                Save-CalShot 'cal-03-chat-scrolled.png' 'chat' $cal
            }
        } else { $cal.notes.Add('cal-03 not taken: ' + (Get-SwipeGap 'chatOlder')) }
        if (Invoke-Back) { Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs' } else { $cal.notes.Add('cal-04 BACK not sent: foreign window in front') }
        Save-CalShot 'cal-04-home-after-back.png' 'home' $cal
    } else { $cal.notes.Add('cal-02..04 not taken: ' + (Get-SeedGap 0)) }
    if (-not (Get-TapGap 'chatRow1')) {
        if (Invoke-CalInput $cal (Get-TapText 'chatRow1') 'cal-05 tap') {
            Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
            Save-CalShot 'cal-05-chat-tap.png' 'chat' $cal
            if (Invoke-Back) { Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs' } else { $cal.notes.Add('cal-06 BACK not sent: foreign window in front') }
            Save-CalShot 'cal-06-home.png' 'home' $cal
        }
    } else { $cal.notes.Add('cal-05..06 not taken: ' + (Get-TapGap 'chatRow1')) }
    [void](Invoke-Shell 'input keyevent 3')
    Wait-Sec 3 'after home key'
    [void](Invoke-Shell ('am start -n ' + $script:Comp))
    Wait-Sec 3 'after am start'
    Save-CalShot 'cal-07-home-resumed.png' 'home' $cal
    Invoke-CalNewTaps $cal
    Invoke-CalFileTaps $cal
    Clear-FileStepPngs

    Say '  renderer lookup (lines in tries.txt):'
    $fr = Find-Renderer
    $tb = New-Object System.Text.StringBuilder
    [void]$tb.AppendLine('== renderer lookup')
    [void]$tb.AppendLine('app pid: ' + $fr.AppPid)
    [void]$tb.AppendLine('renderer pid: ' + $fr.RendererPid + '  confirmed: ' + $fr.Confirmed)
    [void]$tb.AppendLine('note: ' + (Get-SafeNote $fr.Note))
    if ($fr.OwnPsLines.Count -gt 0) {
        [void]$tb.AppendLine('--- ps -A lines of the pids named under ' + $script:Pkg)
        foreach ($l in $fr.OwnPsLines) { [void]$tb.AppendLine($l) }
    } else {
        [void]$tb.AppendLine('--- sandboxed processes in ps -A: ' + $fr.CandCount)
    }
    [void]$tb.AppendLine('--- dumpsys activity services ' + $script:Pkg + ' (ServiceRecord, app=, processName=, packageName= lines)')
    foreach ($l in $fr.RawLines) { [void]$tb.AppendLine($l) }
    Write-TextFile $script:TriesFile $tb.ToString()
    $rres = 'ok'
    if (-not $fr.Confirmed) { $rres = 'error' }
    Add-CalTry $cal 'renderer-lookup' $rres $fr.Note
    if ($fr.AppPid) {
        $e = Save-Meminfo $fr.AppPid 'meminfo-cal-app.txt'
        if ($e) { Add-CalTry $cal 'meminfo-app' 'error' $e } else { $cal.files.Add('meminfo-cal-app.txt'); Add-CalTry $cal 'meminfo-app' 'ok' '' }
    } else { Add-CalTry $cal 'meminfo-app' 'error' $fr.Note }
    if ($fr.Confirmed -and $fr.RendererPid) {
        $e = Save-Meminfo $fr.RendererPid 'meminfo-cal-renderer.txt'
        if ($e) { Add-CalTry $cal 'meminfo-renderer' 'error' $e } else { $cal.files.Add('meminfo-cal-renderer.txt'); Add-CalTry $cal 'meminfo-renderer' 'ok' '' }
    } else { Add-CalTry $cal 'meminfo-renderer' 'error' 'no confirmed renderer pid' }

    try {
        $ln = Save-Log 'cal-log.txt'
        $cal.files.Add('cal-log.txt')
        if ($ln) { $cal.notes.Add('cal-log.txt: ' + $ln) }
        Say '  cal-log.txt'
    } catch { $cal.notes.Add('cal-log.txt: ' + (Get-ErrText $_)) }
    $cal.files.Add('tries.txt')

    # Batch walktools (item 2): the notes for the sets form of screens.chat and screens.viewer, ONLY when a screen of the map holds sets (a map in
    # the old form gives the same calibrate.json as before). No new step, no new input. Each note is one line inside Get-SafeNote's alphabet.
    if ((Test-HasField (Get-Field (Get-Field $script:Cfg 'screens') 'chat') 'sets') -or (Test-HasField (Get-Field (Get-Field $script:Cfg 'screens') 'viewer') 'sets')) {
        $cal.notes.Add('chat sets: 3 pill probes and 1 on the Aa glyph of the message field (chat only, the pill alone is a white strip)')
        $cal.notes.Add('viewer is checked only after the chat check passes: fill the chat sets before the calibrate that reads the viewer')
    }
    # Batch walktools2 (item 3): screens.home in the sets form: the note says where the passing set is named (a map whose home has the old
    # form gives the calibrate.json of before).
    if (Test-HasField (Get-Field (Get-Field $script:Cfg 'screens') 'home') 'sets') {
        $cal.notes.Add('home sets: every home check names the set that passed in its probes entry, ok (set light) or ok (set dark)')
    }
    foreach ($s in $script:CalShots) {
        $e = $s.Entry
        if ($s.Path) {
            # Size first (IHDR only); a PNG of the wrong size is never decoded.
            $size = Get-PngSize $s.Path
            if ($size) { $e['width'] = $size.W; $e['height'] = $size.H; $e['sizeOk'] = ($size.W -eq $script:W -and $size.H -eq $script:H) }
            else { $e['sizeOk'] = $false }
            $gap = Get-ScreenGap $e.expect
            if (-not $e['sizeOk']) { $e['probes'] = 'not decoded: size mismatch' }
            elseif ($gap) { $e['probes'] = 'not calibrated: ' + $gap }
            else {
                $pr = Test-Probes $s.Path $e.expect
                # Batch walktools (item 2): the sets form: 'ok (set light)', matched / of of the passing set (none: null), one line per set in
                # 'sets', and every probe with its set in probeDetail. The old form writes exactly what it wrote before.
                if ($pr.Ok) { if ($pr.Set) { $e['probes'] = 'ok (set ' + $pr.Set + ')' } else { $e['probes'] = 'ok' } } else { $e['probes'] = $pr.Note }
                $e['matched'] = $pr.Matched
                $e['of'] = $pr.Of
                if ($pr.Sets.Count -gt 0) { $e['sets'] = $pr.Sets }
                $e['probeDetail'] = $pr.Detail
            }
            Say ('  check ' + $e.file + ': size ' + $e['width'] + 'x' + $e['height'] + ', probes: ' + $e['probes'])
        }
        $cal.screenshots.Add($e)
    }
    $safeNotes = New-Object System.Collections.Generic.List[string]
    foreach ($n in $cal.notes) { $safeNotes.Add((Get-SafeNote $n)) }
    $cal['notes'] = $safeNotes
    $cal.files.Add('calibrate.json')
    $cal.files.Add('walk.log')
    Write-JsonFile (Join-Path $script:RunDir 'calibrate.json') $cal
}

# ---------------------------------------------------------------- batch walkauto: the automatic cards (-Plan, -SelfTest)
function Get-AutoShapeParts([string]$Text) {
    # The fixed parts and the field names of one shape text: '[FLAGS] a={a} b={b}' -> parts '[FLAGS] a=', ' b=', '' and fields a, b.
    $lits = New-Object System.Collections.Generic.List[string]
    $fields = New-Object System.Collections.Generic.List[string]
    $pos = 0
    foreach ($m in [regex]::Matches($Text, '\{([a-z0-9]{1,20})\}')) {
        $lits.Add($Text.Substring($pos, $m.Index - $pos))
        $fields.Add($m.Groups[1].Value)
        $pos = $m.Index + $m.Length
    }
    $lits.Add($Text.Substring($pos))
    return @{ Lits = $lits; Fields = $fields }
}

function Initialize-AutoShapes {
    # Per shape: the pattern of an expect line of a plan (each field a group of [01]) and of a pulled log line (the Core stamp first); the
    # texts the screen read may keep. Returns '' or why the tables do not agree (checked before any adb command).
    $alt = New-Object System.Collections.Generic.List[string]
    $script:AutoShapeRe = @{}
    foreach ($key in @($script:AutoShapes.Keys)) {
        $parts = Get-AutoShapeParts ([string]$script:AutoShapes[$key].Text)
        # Every fixed part: letters, digits, space, = and the two brackets only (no quote, no other regex meta); an empty part only at the end.
        for ($i = 0; $i -lt $parts.Lits.Count; $i++) {
            $lt = [string]$parts.Lits[$i]
            if ($lt.Length -eq 0 -and $i -eq $parts.Lits.Count - 1) { continue }
            if ($lt -cnotmatch '^[A-Za-z0-9 =\[\]]+\z') { return ('the state line ' + $key + ' has a fixed part outside A-Z a-z 0-9 space = [ ]') }
        }
        $core = ''
        $grep = ''
        for ($i = 0; $i -lt $parts.Lits.Count; $i++) {
            $core += [regex]::Escape($parts.Lits[$i])
            $grep += $parts.Lits[$i].Replace('[', '\[').Replace(']', '\]')
            if ($i -lt $parts.Fields.Count) { $core += '([01])'; $grep += '[01]' }
        }
        $alt.Add($grep)
        $script:AutoShapeRe[$key] = @{ Lits = $parts.Lits; Fields = $parts.Fields; Plan = ('\A' + $core + '\z'); Line = ($script:MemTourLinePrefix + $core + '\z') }
    }
    $built = $script:MemTourLinePrefix + '(' + ($alt -join '|') + ')$'
    if (-not (Test-Ordinal $built $script:AutoRe)) { return 'the state pull filter is not the one built from the state line table' }
    $seen = @{}
    foreach ($name in @($script:AutoRows.Keys)) {
        $row = $script:AutoRows[$name]
        if (-not $script:AutoShapeRe.ContainsKey([string]$row.Shape)) { return ('the row ' + $name + ' names an unknown state line') }
        if (-not $script:AutoShapeRe[[string]$row.Shape].Fields.Contains([string]$row.Field)) { return ('the row ' + $name + ' names a field that its state line does not have') }
        if ($seen.ContainsKey([string]$row.Field)) { return ('two rows name the field ' + $row.Field) }
        $seen[[string]$row.Field] = $true
    }
    $script:AutoKeep = New-Object 'System.Collections.Generic.HashSet[string]' ([System.StringComparer]::Ordinal)
    foreach ($t in @($script:AutoNav.Hub, $script:AutoNav.Entry, $script:AutoNav.Card)) { [void]$script:AutoKeep.Add($t) }
    foreach ($name in @($script:AutoRows.Keys)) { [void]$script:AutoKeep.Add([string]$script:AutoRows[$name].Label) }
    return ''
}

# ---- the plan: a strict reader for its small JSON grammar (objects, arrays, strings, numbers kept as their raw text; a duplicate key is
# refused), then the plan rules. The plan is data: no coordinate, no shell text, no navigation text, no step name.
function Stop-AutoPlan([string]$Why) { throw ('ADBWALK-PLAN: ' + $Why) }

function Skip-AutoJsonWs {
    while ($script:AjI -lt $script:AjT.Length) {
        $c = [int]$script:AjT[$script:AjI]
        if ($c -eq 32 -or $c -eq 9 -or $c -eq 10 -or $c -eq 13) { $script:AjI++ } else { return }
    }
}

function Read-AutoJsonString {
    # At the opening quote. Escapes: \" \\ \/ \uXXXX only; no raw control character.
    $script:AjI++
    $sb = New-Object System.Text.StringBuilder
    while ($script:AjI -lt $script:AjT.Length) {
        $c = [int]$script:AjT[$script:AjI]
        if ($c -eq 34) { $script:AjI++; return $sb.ToString() }
        if ($c -lt 32) { Stop-AutoPlan ('a control character in a string at position ' + $script:AjI) }
        if ($c -eq 92) {
            if ($script:AjI + 1 -ge $script:AjT.Length) { break }
            $e = [int]$script:AjT[$script:AjI + 1]
            if ($e -eq 34 -or $e -eq 92 -or $e -eq 47) { [void]$sb.Append([char]$e); $script:AjI += 2; continue }
            if ($e -eq 117 -and $script:AjI + 6 -le $script:AjT.Length) {
                $hex = $script:AjT.Substring($script:AjI + 2, 4)
                if ($hex -cmatch '\A[0-9A-Fa-f]{4}\z') { [void]$sb.Append([char][Convert]::ToInt32($hex, 16)); $script:AjI += 6; continue }
            }
            Stop-AutoPlan ('an escape that is not \" \\ \/ or \uXXXX at position ' + $script:AjI)
        }
        [void]$sb.Append([char]$c)
        $script:AjI++
    }
    Stop-AutoPlan 'a string has no end'
}

function Read-AutoJsonValue([int]$Depth) {
    # One value as @{ K = obj | arr | str | num | lit; V = ... }; an object keeps its keys in a case-sensitive dictionary.
    if ($Depth -gt 8) { Stop-AutoPlan 'the JSON is nested too deep' }
    Skip-AutoJsonWs
    if ($script:AjI -ge $script:AjT.Length) { Stop-AutoPlan 'the JSON ends too early' }
    $c = [int]$script:AjT[$script:AjI]
    if ($c -eq 123 -or $c -eq 91) {
        $isObj = ($c -eq 123)
        $close = 93
        if ($isObj) { $close = 125 }
        $script:AjI++
        $d = New-Object 'System.Collections.Generic.Dictionary[string,object]' ([System.StringComparer]::Ordinal)
        $list = New-Object System.Collections.Generic.List[object]
        Skip-AutoJsonWs
        if ($script:AjI -lt $script:AjT.Length -and [int]$script:AjT[$script:AjI] -eq $close) {
            $script:AjI++
            if ($isObj) { return @{ K = 'obj'; V = $d } }
            return @{ K = 'arr'; V = $list }
        }
        while ($true) {
            if ($isObj) {
                Skip-AutoJsonWs
                if ($script:AjI -ge $script:AjT.Length -or [int]$script:AjT[$script:AjI] -ne 34) { Stop-AutoPlan ('a key is expected at position ' + $script:AjI) }
                $k = Read-AutoJsonString
                if ($d.ContainsKey($k)) { Stop-AutoPlan ('a duplicate key at position ' + $script:AjI) }
                Skip-AutoJsonWs
                if ($script:AjI -ge $script:AjT.Length -or [int]$script:AjT[$script:AjI] -ne 58) { Stop-AutoPlan ('a colon is expected at position ' + $script:AjI) }
                $script:AjI++
                $d.Add($k, (Read-AutoJsonValue ($Depth + 1)))
            } else {
                $list.Add((Read-AutoJsonValue ($Depth + 1)))
            }
            Skip-AutoJsonWs
            if ($script:AjI -ge $script:AjT.Length) { Stop-AutoPlan 'the JSON ends too early' }
            $n = [int]$script:AjT[$script:AjI]
            $script:AjI++
            if ($n -eq 44) { continue }
            if ($n -eq $close) {
                if ($isObj) { return @{ K = 'obj'; V = $d } }
                return @{ K = 'arr'; V = $list }
            }
            Stop-AutoPlan ('a comma or the end of a list is expected at position ' + ($script:AjI - 1))
        }
    }
    if ($c -eq 34) { return @{ K = 'str'; V = (Read-AutoJsonString) } }
    if ($c -eq 45 -or ($c -ge 48 -and $c -le 57)) {
        $m = [regex]::Match($script:AjT.Substring($script:AjI), '\A-?(0|[1-9][0-9]{0,30})(\.[0-9]{1,30})?([eE][+-]?[0-9]{1,5})?')
        if (-not $m.Success) { Stop-AutoPlan ('a bad number at position ' + $script:AjI) }
        $script:AjI += $m.Length
        return @{ K = 'num'; V = $m.Value }
    }
    foreach ($lit in @('true', 'false', 'null')) {
        if ($script:AjI + $lit.Length -le $script:AjT.Length -and (Test-Ordinal $script:AjT.Substring($script:AjI, $lit.Length) $lit)) {
            $script:AjI += $lit.Length
            return @{ K = 'lit'; V = $lit }
        }
    }
    Stop-AutoPlan ('an unexpected character at position ' + $script:AjI)
}

function Read-AutoJson([string]$Text) {
    $script:AjT = $Text
    $script:AjI = 0
    $v = Read-AutoJsonValue 0
    Skip-AutoJsonWs
    if ($script:AjI -ne $script:AjT.Length) { Stop-AutoPlan ('text after the end of the JSON at position ' + $script:AjI) }
    return $v
}

function Assert-AutoKeys($Obj, [string[]]$Names, [string]$What) {
    # Exactly these keys (case-sensitive), each once.
    if ($Obj.V.Count -ne $Names.Count) { Stop-AutoPlan ($What + ' must have exactly the keys ' + ($Names -join ', ')) }
    foreach ($nm in $Names) { if (-not $Obj.V.ContainsKey($nm)) { Stop-AutoPlan ($What + ' must have exactly the keys ' + ($Names -join ', ')) } }
}

function ConvertTo-AutoPlan($Root) {
    # The plan rules (contract 3.4). Returns @{ Batch; Cards }; a card = @{ Id; Lower; Rows (row -> '0' | '1'); Expect; Shapes; Want (shape ->
    # line); WantField (field -> '0' | '1') }.
    if ($Root.K -cne 'obj') { Stop-AutoPlan 'the plan is not a JSON object' }
    Assert-AutoKeys $Root @('schema', 'batch', 'cards') 'the plan'
    $sc = $Root.V['schema']
    if ($sc.K -cne 'num' -or $sc.V -cne '1') { Stop-AutoPlan 'schema must be the number 1' }
    $bt = $Root.V['batch']
    if ($bt.K -cne 'str' -or $bt.V -cnotmatch '\A[a-z0-9]{2,24}\z') { Stop-AutoPlan 'batch must be 2 to 24 characters a-z 0-9' }
    $cs = $Root.V['cards']
    if ($cs.K -cne 'arr' -or $cs.V.Count -lt 1 -or $cs.V.Count -gt 20) { Stop-AutoPlan 'cards must be a list of 1 to 20 cards' }
    $rowNames = @($script:AutoRows.Keys)
    $shapeKeys = @($script:AutoShapes.Keys)
    $ids = New-Object 'System.Collections.Generic.HashSet[string]' ([System.StringComparer]::Ordinal)
    $cards = New-Object System.Collections.Generic.List[object]
    $n = 0
    foreach ($cn in $cs.V) {
        $n++
        $w = 'card ' + $n
        if ($cn.K -cne 'obj') { Stop-AutoPlan ($w + ' is not an object') }
        Assert-AutoKeys $cn @('id', 'rows', 'expect') $w
        $idn = $cn.V['id']
        if ($idn.K -cne 'str' -or $idn.V -cnotmatch '\A[A-Z][A-Z0-9-]{0,23}\z') { Stop-AutoPlan ($w + ': id must be A-Z first, then up to 23 characters A-Z 0-9 -') }
        $id = [string]$idn.V
        if (-not $ids.Add($id)) { Stop-AutoPlan ($w + ': the id ' + $id + ' is used twice') }
        $w = 'card ' + $id
        $rn = $cn.V['rows']
        if ($rn.K -cne 'obj') { Stop-AutoPlan ($w + ': rows must be an object') }
        $rows = [ordered]@{}
        foreach ($rk in @($rn.V.Keys)) {
            if ($rowNames -cnotcontains $rk) { Stop-AutoPlan ($w + ': rows names a row that is not on the Developer card') }
            $rv = $rn.V[$rk]
            if ($rv.K -cne 'num' -or ($rv.V -cne '0' -and $rv.V -cne '1')) { Stop-AutoPlan ($w + ': the value of the row ' + $rk + ' must be the number 0 or 1') }
            $rows[$rk] = [string]$rv.V
        }
        $en = $cn.V['expect']
        if ($en.K -cne 'arr' -or $en.V.Count -lt 1 -or $en.V.Count -gt 11) { Stop-AutoPlan ($w + ': expect must be a list of 1 to 11 state lines') }
        $expect = New-Object System.Collections.Generic.List[string]
        $shapes = New-Object System.Collections.Generic.List[string]
        $want = @{}
        $wantField = @{}
        $e = 0
        foreach ($ln in $en.V) {
            $e++
            if ($ln.K -cne 'str') { Stop-AutoPlan ($w + ': expect line ' + $e + ' is not a string') }
            $hitKey = ''
            $hitM = $null
            foreach ($sk in $shapeKeys) {
                $m = [regex]::Match([string]$ln.V, $script:AutoShapeRe[$sk].Plan)
                if ($m.Success) { $hitKey = $sk; $hitM = $m; break }
            }
            if (-not $hitKey) { Stop-AutoPlan ($w + ': expect line ' + $e + ' is not a state line of the Developer card with 0 or 1 in each field') }
            if ($shapes.Contains($hitKey)) { Stop-AutoPlan ($w + ': the state line ' + $hitKey + ' is in expect twice') }
            $shapes.Add($hitKey)
            $expect.Add([string]$ln.V)
            $want[$hitKey] = [string]$ln.V
            $fl = $script:AutoShapeRe[$hitKey].Fields
            for ($i = 0; $i -lt $fl.Count; $i++) { $wantField[$fl[$i]] = $hitM.Groups[$i + 1].Value }
        }
        foreach ($rk in @($rows.Keys)) {
            $row = $script:AutoRows[$rk]
            if (-not $shapes.Contains([string]$row.Shape)) { Stop-AutoPlan ($w + ': the row ' + $rk + ' has no expect line of its state line ' + $row.Shape) }
            if (-not (Test-Ordinal ([string]$wantField[[string]$row.Field]) ([string]$rows[$rk]))) { Stop-AutoPlan ($w + ': the row ' + $rk + ' wants ' + $rows[$rk] + ', its expect line says ' + $wantField[[string]$row.Field]) }
        }
        $cards.Add(@{ Id = $id; Lower = $id.ToLowerInvariant(); Rows = $rows; Expect = $expect; Shapes = $shapes; Want = $want; WantField = $wantField })
    }
    return @{ Batch = [string]$bt.V; Cards = $cards }
}

function Read-AutoPlanText([string]$Text) {
    # Returns the plan or throws ADBWALK-PLAN with a fixed reason (no text of the plan is shown).
    if ($Text.Length -gt 0 -and [int]$Text[0] -eq 0xFEFF) { $Text = $Text.Substring(1) }
    return (ConvertTo-AutoPlan (Read-AutoJson $Text))
}

# ---- the run
function Stop-AutoCard([string]$Why) {
    # A card Fail: the reason is a fixed text with row names, shape keys and file names only.
    $script:AutoFailWhy = $Why
    throw 'ADBWALK-AUTOFAIL: the card failed'
}

function Get-AutoStopLine {
    return ('Developer mode is off (or the app language is not English: the script looks for the English texts): there is no Account ' + [char]0x203A + ' Developer entry. Turn Developer mode on by hand; this script never does the 10 taps.')
}

function Test-AutoDnd {
    # '' when Do not disturb is ON (settings get global zen_mode answers 1, 2 or 3); else why: 0 = "Do not disturb is off"; a failed or
    # timed-out read, or any other answer = "the Do not disturb state could not be read" (fail closed).
    $r = Invoke-Shell 'settings get global zen_mode'
    $z = Get-Clean $r.StdOut
    if ($r.ExitCode -ne 0 -or $r.TimedOut -or $z -cnotmatch '^[0-3]\z') { return 'the Do not disturb state could not be read' }
    if ($z -ceq '0') { return 'Do not disturb is off' }
    return ''
}

function Read-AutoPids {
    # The app pids, or $null when the pidof answer cannot be read.
    $r = Invoke-Shell ('pidof ' + $script:Pkg)
    if (-not (Test-WatchPidof $r $false)) { return $null }
    return ,@(Get-Pids $r.StdOut)
}

function Invoke-AutoCheck([string]$Expect) {
    # A screen check (focus, screenshot, focus, probes); the PNG is deleted at once (Invoke-FileShot). Returns: the screen is $Expect.
    $script:AutoCheckN++
    $rec = New-Rep 'auto' 0
    $ok = $false
    try { $ok = Invoke-FileShot $rec $Expect ('shot-autochk-' + $script:AutoCheckN.ToString('00', $script:Inv) + '.png') }
    catch {
        $m = [string]$_.Exception.Message
        if (-not ($m.StartsWith('ADBWALK-REP:') -or $m.StartsWith('ADBWALK-NOSCREEN:'))) { throw }
        Add-Note $rec (Get-ErrText $_)
        $ok = $false
    }
    foreach ($note in $rec.notes) { Write-WalkLog ('  ' + $Expect + ' check: ' + $note) }
    return [bool]$ok
}

function Invoke-AutoRestart([string]$Why) {
    # A PROVEN restart: the pid before (none only before the first proven restart of the run), am force-stop, logcat -c, am start -W,
    # coldStartSettleSec, exactly one pid after and different from before, our app in front, a home check whose PNG is deleted. Not proven:
    # the run is halted (no further input) and the card fails.
    Say-Log ('  ' + $Why + ': the app is restarted (am force-stop, am start -W)')
    $why = ''
    $before = ''
    $ids = Read-AutoPids
    if ($null -eq $ids) { $why = 'the app pid could not be read before the restart' }
    elseif ($ids.Count -gt 1) { $why = 'several app pids before the restart' }
    elseif ($ids.Count -eq 0 -and $script:AutoRestartN -gt 0) { $why = 'no app pid before the restart' }
    elseif ($ids.Count -eq 1) { $before = [string]$ids[0] }
    if (-not $why) {
        $f = Invoke-Shell ('am force-stop ' + $script:Pkg)
        $lc = Invoke-Shell 'logcat -c'
        if ($f.ExitCode -ne 0 -or $f.TimedOut) { $why = 'am force-stop failed' }
        elseif ($lc.ExitCode -ne 0 -or $lc.TimedOut) { $why = 'logcat -c failed' }
    }
    if (-not $why) {
        $s = Invoke-Shell ('am start -W -n ' + $script:Comp) 60
        $am = Read-AmOutput ($s.StdOut + "`n" + $s.StdErr)
        if ($s.ExitCode -ne 0 -or $s.TimedOut -or $am.Error) { $why = 'am start -W failed' }
    }
    if (-not $why) {
        Wait-Sec $script:Tm['coldStartSettleSec'] 'coldStartSettleSec'
        $after = Read-AutoPids
        if ($null -eq $after -or $after.Count -ne 1) { $why = 'no single app pid after the restart' }
        elseif ($before -and (Test-Ordinal $before ([string]$after[0]))) { $why = 'the app pid did not change' }
        elseif (-not (Test-AppFront)) { $why = 'the app is not in front after the restart' }
        elseif (-not (Invoke-AutoCheck 'home')) { $why = 'the home check after the restart failed' }
        else { $script:AutoPid = [string]$after[0] }
    }
    if ($why) {
        $script:Halted = $true
        $script:HaltNote = 'run stopped: an app restart was not proven (no further input)'
        Say-Log ('  restart NOT proven (' + $why + '): the run sends no further input')
        Stop-AutoCard ('restart not proven: ' + $why)
    }
    $script:AutoRestartN++
    Say-Log '  restart proven: a new app process, Chats in front'
}

function Get-AutoNeeds($Card) {
    # The triggers of the card's state lines (start, chat, account, background).
    $t = @{}
    foreach ($sk in $Card.Shapes) { $t[[string]$script:AutoShapes[$sk].Trigger] = $true }
    return $t
}

function Invoke-AutoTriggers($Card) {
    # From Chats after a proven restart: the chat (the first chat row, the chat check, BACK, the home check), the background (HOME, 3 s,
    # am start -n, our app in front within 5 s, the home check), then always the Account tab (its frames line and the SettingsPage line),
    # then a bounded count poll per trigger (a count only; a missing line is found by the state pull).
    $need = Get-AutoNeeds $Card
    if ($need.ContainsKey('chat')) {
        if (-not (Test-AppFront)) { Stop-AutoCard 'foreign window in front (no tap on the first chat)' }
        [void](Invoke-ShellReq (Get-TapText 'chatRow1'))
        Wait-Ms $script:Tm['chatSettleMs'] 'chatSettleMs'
        if (-not (Invoke-AutoCheck 'chat')) { Stop-AutoCard 'the chat did not open (the chat check failed)' }
        if (-not (Invoke-Back)) { Stop-AutoCard 'foreign window in front (BACK not sent)' }
        Wait-Ms $script:Tm['backSettleMs'] 'backSettleMs'
        if (-not (Invoke-AutoCheck 'home')) { Stop-AutoCard 'the home check after the chat failed' }
    }
    if ($need.ContainsKey('background')) {
        Assert-AppFront
        [void](Invoke-ShellReq 'input keyevent 3')
        Wait-Sec 3 'the app in the background'
        [void](Invoke-ShellReq ('am start -n ' + $script:Comp) 60)
        $front = $false
        for ($i = 0; $i -lt 5 -and -not $front; $i++) { Start-Sleep -Seconds 1; $front = Test-AppFront }
        if (-not $front) { Stop-AutoCard 'the app did not come back to the front within 5 s' }
        if (-not (Invoke-AutoCheck 'home')) { Stop-AutoCard 'the home check after the background failed' }
    }
    $baseTab = Get-LogCount 'account'
    $basePage = Get-LogCount 'settings'
    if ($null -eq $baseTab -or $null -eq $basePage) { Stop-AutoCard 'the frames count could not be read before the Account tab' }
    if (-not (Test-AppFront)) { Stop-AutoCard 'foreign window in front (no tap on the Account tab)' }
    [void](Invoke-ShellReq (Get-TapText 'tabAccount'))
    $to = 3 * $script:Tm['tabSettleMs']
    if (-not (Wait-LogCount 'account' $to $baseTab)) { Stop-AutoCard 'the Account tab did not show (no frames line)' }
    if (-not (Wait-LogCount 'settings' $to $basePage)) { Stop-AutoCard 'the Account page did not show (no frames line)' }
    foreach ($tk in @('start', 'chat', 'account', 'background')) {
        if (-not $need.ContainsKey($tk)) { continue }
        if (-not (Wait-LogCount $script:AutoPollKey[$tk] $script:AutoPollMs)) { Write-WalkLog ('no ' + $tk + ' state line counted within ' + $script:AutoPollMs + ' ms (the state pull decides)') }
    }
}

function Get-AutoKept([string]$Text) {
    # The screen read keeps only the fixed navigation texts and the row labels; every other text is dropped at once. The hub row is ONE leaf
    # node whose text is its label and its sub-line: a text that starts with $script:AutoNav.Hub (no space needed: it is only looked for,
    # never tapped) is kept as that fixed word alone.
    if ($Text -and $script:AutoKeep.Contains($Text)) { return $Text }
    if ($Text -and $Text.StartsWith($script:AutoNav.Hub, [System.StringComparison]::Ordinal)) { return $script:AutoNav.Hub }
    return ''
}

function Read-AutoXml([string]$Path) {
    # The XML of one screen read: DTD processing prohibited, no resolver, at most 8 MB. Returns @{ Why; Nodes; InWv } (Why '' = read).
    # A node of another package refuses the whole read. Per node: class, the kept text and content-desc, bounds, scrollable, clickable, and
    # Wv = the Id of its nearest android.webkit.WebView ancestor (-1: none).
    if ((New-Object System.IO.FileInfo($Path)).Length -gt $script:AutoUiMaxBytes) { return @{ Why = 'larger than 8 MB' } }
    $set = New-Object System.Xml.XmlReaderSettings
    $set.DtdProcessing = [System.Xml.DtdProcessing]::Prohibit
    $set.XmlResolver = $null
    $set.MaxCharactersInDocument = $script:AutoUiMaxBytes
    $set.IgnoreComments = $true
    $set.IgnoreProcessingInstructions = $true
    $set.IgnoreWhitespace = $true
    $nodes = New-Object System.Collections.Generic.List[object]
    $wv = New-Object System.Collections.Generic.List[int]
    $wvId = New-Object System.Collections.Generic.List[int]
    $inWv = 0
    $fs = $null
    $xr = $null
    try {
        $fs = [System.IO.File]::OpenRead($Path)
        $xr = [System.Xml.XmlReader]::Create($fs, $set)
        while ($xr.Read()) {
            if ($xr.NodeType -eq [System.Xml.XmlNodeType]::EndElement) {
                if ($wv.Count -gt 0 -and $wv[$wv.Count - 1] -eq $xr.Depth) { $wv.RemoveAt($wv.Count - 1); $wvId.RemoveAt($wvId.Count - 1) }
                continue
            }
            if ($xr.NodeType -ne [System.Xml.XmlNodeType]::Element) { continue }
            if ($xr.Depth -eq 0) {
                if ($xr.LocalName -cne 'hierarchy') { return @{ Why = 'not a screen read' } }
                continue
            }
            if ($xr.LocalName -cne 'node') { return @{ Why = 'an element that is not a node' } }
            if (-not (Test-Ordinal ([string]$xr.GetAttribute('package')) $script:Pkg)) { return @{ Why = 'a node of another package' } }
            $cls = [string]$xr.GetAttribute('class')
            $n = @{ Cls = $cls; Text = (Get-AutoKept ([string]$xr.GetAttribute('text'))); Desc = (Get-AutoKept ([string]$xr.GetAttribute('content-desc')))
                Scroll = ([string]$xr.GetAttribute('scrollable') -ceq 'true'); Click = ([string]$xr.GetAttribute('clickable') -ceq 'true')
                InWv = ($wv.Count -gt 0); Ok = $false; L = 0; T = 0; R = 0; B = 0; Id = $nodes.Count; Wv = -1 }
            if ($wvId.Count -gt 0) { $n.Wv = $wvId[$wvId.Count - 1] }
            $bm = [regex]::Match([string]$xr.GetAttribute('bounds'), '\A\[(-?[0-9]{1,6}),(-?[0-9]{1,6})\]\[(-?[0-9]{1,6}),(-?[0-9]{1,6})\]\z')
            if ($bm.Success) {
                $n.L = [int]$bm.Groups[1].Value; $n.T = [int]$bm.Groups[2].Value; $n.R = [int]$bm.Groups[3].Value; $n.B = [int]$bm.Groups[4].Value
                $n.Ok = ($n.R -ge $n.L -and $n.B -ge $n.T)
            }
            if ($n.InWv) { $inWv++ }
            $nodes.Add($n)
            if ($nodes.Count -gt 20000) { return @{ Why = 'more than 20000 nodes' } }
            if ((Test-Ordinal $cls 'android.webkit.WebView') -and -not $xr.IsEmptyElement) { $wv.Add($xr.Depth); $wvId.Add($n.Id) }
        }
    } catch {
        return @{ Why = 'not well-formed XML, or a DTD' }
    } finally {
        if ($xr) { $xr.Dispose() }
        if ($fs) { $fs.Dispose() }
    }
    return @{ Why = ''; Nodes = $nodes; InWv = $inWv }
}

function Read-AutoDump {
    # ONE screen read: the focus check, ONE command (umask 077: the phone file is mode 0600; rm -f first: a stale file is never pulled as a
    # new read; uiautomator dump to the one phone file), the focus check again (a foreign window: the phone file is removed, nothing is
    # pulled, the card fails), the pull to ui-NN.xml, rm -f of the phone file, the XML read, and the local file deleted in a finally that
    # starts before the pull (kept only with -KeepUiRead, and only a read that was parsed and not refused). Returns @{ Kind = ok | empty |
    # failed; Nodes }.
    if (-not (Test-AppFront)) { Stop-AutoCard 'foreign window in front (no screen read)' }
    if ($script:AutoUiN -ge 9999) { Stop-AutoCard 'more than 9999 screen reads in one run' }
    $script:AutoUiN++
    $name = 'ui-' + $script:AutoUiN.ToString('00', $script:Inv) + '.xml'
    $local = Join-Path $script:RunDir $name
    if (Test-Path -LiteralPath $local) { Stop-AutoCard ($name + ' exists already') }
    $d = Invoke-Shell ('umask 077; rm -f ' + $script:PhoneUi + '; uiautomator dump ' + $script:PhoneUi) 30
    if (-not (Test-AppFront)) {
        [void](Invoke-Shell ('rm -f ' + $script:PhoneUi))
        Stop-AutoCard 'foreign window during the screen read'
    }
    if ($d.ExitCode -ne 0 -or $d.TimedOut) {
        [void](Invoke-Shell ('rm -f ' + $script:PhoneUi))
        return @{ Kind = 'failed' }
    }
    $keep = $false
    try {
        $p = Invoke-Adb -AdbArgs @('pull', $script:PhoneUi, $local) -TimeoutSec 60
        [void](Invoke-Shell ('rm -f ' + $script:PhoneUi))
        if ($p.ExitCode -ne 0 -or $p.TimedOut -or -not (Test-Path -LiteralPath $local -PathType Leaf)) { return @{ Kind = 'failed' } }
        $x = Read-AutoXml $local
        if ($x.Why) { Stop-AutoCard ('the screen read was refused (' + $x.Why + ')') }
        $keep = [bool]$KeepUiRead
        if ($x.InWv -eq 0) { return @{ Kind = 'empty' } }
        return @{ Kind = 'ok'; Nodes = $x.Nodes }
    } finally {
        if (-not $keep) {
            if (-not (Remove-LocalFile $local)) { Say-Log ('  WARNING: the screen read ' + $name + ' could not be deleted (delete it by hand)') }
        }
    }
}

function Read-AutoScreen {
    # A screen read with content: an empty read (no node below the WebView) or a failed dump is read again after 3 s; at most 3 reads.
    $last = ''
    for ($i = 1; $i -le $script:AutoReadTries; $i++) {
        if ($i -gt 1) { Wait-Sec $script:AutoReadGapSec 'the screen read again' }
        $r = Read-AutoDump
        if ($r.Kind -ceq 'ok') { return ,$r.Nodes }
        $last = [string]$r.Kind
        Write-WalkLog ('screen read ' + $i + ' of ' + $script:AutoReadTries + ': ' + $last)
    }
    if ($last -ceq 'empty') { Stop-AutoCard ('the screen read stayed empty (' + $script:AutoReadTries + ' reads)') }
    Stop-AutoCard ('the screen read failed (' + $script:AutoReadTries + ' reads)')
}

function Find-AutoNodes($Nodes, [string]$Text, [switch]$SwitchOnly, $Scope = $null) {
    # The nodes whose WHOLE text or content-desc is $Text (ordinal); with -SwitchOnly only nodes of the class android.widget.Switch; with
    # -Scope only the nodes inside the WebView of that Id.
    $out = New-Object System.Collections.Generic.List[object]
    foreach ($n in $Nodes) {
        if ($SwitchOnly -and -not (Test-Ordinal $n.Cls 'android.widget.Switch')) { continue }
        if ($null -ne $Scope -and $n.Wv -ne $Scope) { continue }
        if ((Test-Ordinal $n.Text $Text) -or (Test-Ordinal $n.Desc $Text)) { $out.Add($n) }
    }
    return ,$out
}

function Get-AutoArea($N) { return ([long]($N.R - $N.L) * [long]($N.B - $N.T)) }

function Test-AutoHolds($Outer, $Inner) {
    return ($Outer.Ok -and $Inner.Ok -and $Inner.L -ge $Outer.L -and $Inner.T -ge $Outer.T -and $Inner.R -le $Outer.R -and $Inner.B -le $Outer.B)
}

function Get-AutoCentre($N) {
    return @{ X = [int][math]::Floor(($N.L + $N.R) / 2); Y = [int][math]::Floor(($N.T + $N.B) / 2) }
}

function Get-AutoWvOf($Nodes, [string]$Text, [string]$What) {
    # The WebView (its Id) of the nodes whose whole text or content-desc is $Text; $null when there is none (or they are in no WebView).
    # The nodes of that text in more than one WebView (or in a WebView and outside any) = the card fails: "the $What is ambiguous".
    $seen = New-Object System.Collections.Generic.List[int]
    foreach ($n in $Nodes) {
        if (((Test-Ordinal $n.Text $Text) -or (Test-Ordinal $n.Desc $Text)) -and -not $seen.Contains([int]$n.Wv)) { $seen.Add([int]$n.Wv) }
    }
    if ($seen.Count -gt 1) { Stop-AutoCard ('the ' + $What + ' is ambiguous in the screen read') }
    if ($seen.Count -eq 0 -or $seen[0] -lt 0) { return $null }
    return $seen[0]
}

function Get-AutoPageBox($Nodes, $Scope = $null) {
    # The page box = the bounds of the scrollable node with the largest area (with -Scope: among the scrollers of that WebView).
    $best = $null
    $area = [long]0
    foreach ($n in $Nodes) {
        if (-not $n.Scroll -or -not $n.Ok) { continue }
        if ($null -ne $Scope -and $n.Wv -ne $Scope) { continue }
        $a = Get-AutoArea $n
        if ($a -gt $area) { $area = $a; $best = $n }
    }
    return $best
}

function Test-AutoInView($N, $Box, $Nodes) {
    # In view: at least 40 x 40 px, wholly inside the page box, its top at least $script:AutoTapBandPx below the top of the box (the band of
    # a heads-up notification), its centre (the tap point) not above the floor $script:AutoTapFloorPx of the screen whatever the box, and its
    # centre is not covered by another scroller that does not hold it.
    if (-not $N.Ok) { return $false }
    if (($N.B - $N.T) -lt $script:AutoMinSide -or ($N.R - $N.L) -lt $script:AutoMinSide) { return $false }
    if (-not (Test-AutoHolds $Box $N)) { return $false }
    if ($N.T -lt ($Box.T + $script:AutoTapBandPx)) { return $false }
    $c = Get-AutoCentre $N
    if ($c.Y -lt $script:AutoTapFloorPx) { return $false }
    foreach ($s in $Nodes) {
        if (-not $s.Scroll -or -not $s.Ok -or $s.Id -eq $Box.Id) { continue }
        $inside = ($c.X -ge $s.L -and $c.X -lt $s.R -and $c.Y -ge $s.T -and $c.Y -lt $s.B)
        if ($inside -and -not (Test-AutoHolds $s $N)) { return $false }
    }
    return $true
}

function Get-AutoEntryNode($Nodes) {
    # The Developer entry of the Account hub ($script:AutoNav.Entry, the WHOLE text): a clickable android.widget.Button inside the WebView of
    # the hub marker (another WebView of the dump is never searched; hub markers in two WebViews = ambiguous). Several such Buttons: each two
    # of them must be nested, else the read is ambiguous (the card fails); of nested ones the smallest.
    $scope = Get-AutoWvOf $Nodes $script:AutoNav.Hub 'Account hub'
    if ($null -eq $scope) { return $null }
    # Only a CLICKABLE android.widget.Button is the entry (the hub row is one leaf Button); any other class is not the entry.
    $m = New-Object System.Collections.Generic.List[object]
    foreach ($n in (Find-AutoNodes $Nodes $script:AutoNav.Entry -Scope $scope)) { if ($n.Click -and (Test-Ordinal $n.Cls 'android.widget.Button')) { $m.Add($n) } }
    if ($m.Count -eq 0) { return $null }
    if ($m.Count -eq 1) { return $m[0] }
    for ($i = 0; $i -lt $m.Count; $i++) {
        for ($j = $i + 1; $j -lt $m.Count; $j++) {
            if (-not ((Test-AutoHolds $m[$i] $m[$j]) -or (Test-AutoHolds $m[$j] $m[$i]))) { Stop-AutoCard 'the Developer entry is ambiguous in the screen read' }
        }
    }
    $click = New-Object System.Collections.Generic.List[object]
    foreach ($n in $m) { if ($n.Click) { $click.Add($n) } }
    if ($click.Count -eq 1) { return $click[0] }
    $small = $null
    foreach ($n in $m) { if ($n.Ok -and ($null -eq $small -or (Get-AutoArea $n) -lt (Get-AutoArea $small))) { $small = $n } }
    if ($null -eq $small) { Stop-AutoCard 'the Developer entry is ambiguous in the screen read' }
    foreach ($n in $m) { if (-not (Test-AutoHolds $n $small)) { Stop-AutoCard 'the Developer entry is ambiguous in the screen read' } }
    return $small
}

function Get-AutoRowNode($Nodes, [string]$Name) {
    # The Switch node with exactly the label of the row, inside the WebView of the card title; two = the card fails (ambiguous); none = $null.
    $scope = Get-AutoWvOf $Nodes $script:AutoNav.Card 'Developer page'
    if ($null -eq $scope) { return $null }
    $m = Find-AutoNodes $Nodes ([string]$script:AutoRows[$Name].Label) -SwitchOnly -Scope $scope
    if ($m.Count -gt 1) { Stop-AutoCard ('two Switch nodes have the label of the row ' + $Name + ' (ambiguous)') }
    if ($m.Count -eq 1) { return $m[0] }
    return $null
}

function Get-AutoSwipeText([string]$Swipe, $Box) {
    # The auto swipe: input swipe x y1 x y2 ms, x = the page box left + $script:AutoSwipeInsetPx, y1 / y2 / ms of the map's swipe $Swipe.
    # Returns @{ Cmd; Why }: Why when a point is off the screen, or y1 or y2 lies outside the page box, in its band or above the floor.
    $sw = Get-Field (Get-Field $script:Cfg 'swipes') $Swipe
    $x = [int]$Box.L + $script:AutoSwipeInsetPx
    $y1 = [int](Get-Field $sw 'y1')
    $y2 = [int](Get-Field $sw 'y2')
    if (-not (Test-OnScreen $x $y1) -or -not (Test-OnScreen $x $y2)) { return @{ Cmd = ''; Why = 'the swipe x of the page box is off the screen' } }
    $top = [Math]::Max([int]$Box.T + $script:AutoTapBandPx, $script:AutoTapFloorPx)
    foreach ($y in @($y1, $y2)) {
        if ($y -lt $top -or $y -ge [int]$Box.B) { return @{ Cmd = ''; Why = 'the swipe of the map is outside the page box' } }
    }
    return @{ Cmd = ('input swipe ' + $x + ' ' + $y1 + ' ' + $x + ' ' + $y2 + ' ' + [int](Get-Field $sw 'ms')); Why = '' }
}

function Test-AutoPageStill($Old, $New, $Box) {
    # For a target clamped to zero height: the page did not move when every labelled Switch node with a positive height inside the box has
    # the same bounds as the Switch node of that label before the swipe; no such node = $false (the swipe counts as a move).
    $n = 0
    foreach ($s in $New) {
        if (-not (Test-Ordinal $s.Cls 'android.widget.Switch') -or -not $s.Ok -or $s.B -le $s.T -or -not (Test-AutoHolds $Box $s)) { continue }
        $label = $s.Desc
        if (-not $label) { $label = $s.Text }
        if (-not $label) { continue }
        $prev = $null
        foreach ($o in $Old) {
            if ((Test-Ordinal $o.Cls 'android.widget.Switch') -and ((Test-Ordinal $o.Desc $label) -or (Test-Ordinal $o.Text $label))) { $prev = $o; break }
        }
        if ($null -eq $prev -or $prev.L -ne $s.L -or $prev.T -ne $s.T -or $prev.R -ne $s.R -or $prev.B -ne $s.B) { return $false }
        $n++
    }
    return ($n -gt 0)
}

function Find-AutoInView([string]$Kind, [string]$Name, $Nodes) {
    # Scroll the entry ($Kind entry) or the row $Name ($Kind row) into the page box: a node above the box or in the band below its top (its
    # top less than $script:AutoTapBandPx below the box top, so also zero-height bounds at the top edge) -> swipes.chatOlder (it moves lower),
    # or with its centre above the floor -> swipes.chatOlder, else swipes.chatNewer, each at x = the box left + $script:AutoSwipeInsetPx;
    # scrollSettleMs; read again; at most 12 swipes; two swipes in a row that do not move the page = the card fails at once (a swipe does not
    # move the page when the node has a positive height and the same bounds, or, for a node clamped to zero height, when every labelled
    # Switch node with a positive height inside the box has the same bounds as before; no such node = the swipe counts as a move).
    # Returns @{ Node; Nodes } of a node in view.
    $swipes = 0
    $still = 0
    $last = $null
    $lastNodes = $null
    while ($true) {
        if ($Kind -ceq 'entry') { $node = Get-AutoEntryNode $Nodes } else { $node = Get-AutoRowNode $Nodes $Name }
        if ($null -eq $node) {
            if ($Kind -ceq 'entry') { Stop-AutoCard 'the Developer entry left the screen read while scrolling' }
            Stop-AutoCard ('row not on the page: ' + $Name)
        }
        if ($Kind -ceq 'entry') { $scope = Get-AutoWvOf $Nodes $script:AutoNav.Hub 'Account hub' } else { $scope = Get-AutoWvOf $Nodes $script:AutoNav.Card 'Developer page' }
        $box = Get-AutoPageBox $Nodes $scope
        if ($null -eq $box) { Stop-AutoCard 'the screen read has no scrollable page' }
        if (Test-AutoInView $node $box $Nodes) { return @{ Node = $node; Nodes = $Nodes } }
        if ($null -ne $last) {
            if ($node.B -gt $node.T) { $isStill = ($node.L -eq $last.L -and $node.T -eq $last.T -and $node.R -eq $last.R -and $node.B -eq $last.B) }
            else { $isStill = Test-AutoPageStill $lastNodes $Nodes $box }
            if ($isStill) { $still++ } else { $still = 0 }
            if ($still -ge 2) { Stop-AutoCard ('row not reachable by scrolling: ' + $Name) }
        }
        if ($swipes -ge $script:AutoMaxSwipes) { Stop-AutoCard ('row not reachable by scrolling: ' + $Name) }
        $sw = 'chatNewer'
        if ($node.Ok -and ($node.T -lt ($box.T + $script:AutoTapBandPx) -or (Get-AutoCentre $node).Y -lt $script:AutoTapFloorPx)) { $sw = 'chatOlder' }
        $st = Get-AutoSwipeText $sw $box
        if (-not $st.Cmd) { Stop-AutoCard ($st.Why + ' (' + $Name + ')') }
        if (-not (Test-AppFront)) { Stop-AutoCard 'foreign window in front (no swipe)' }
        [void](Invoke-ShellReq $st.Cmd)
        $swipes++
        $last = $node
        $lastNodes = $Nodes
        Wait-Ms $script:Tm['scrollSettleMs'] 'scrollSettleMs'
        $Nodes = Read-AutoScreen
    }
}

function Invoke-AutoTap($Node, [string]$What, [string]$Row = '') {
    # The tap at the centre of a node in view, never above the floor $script:AutoTapFloorPx. A row ($Row): its old state is kept, the row is
    # marked "not proven" (and the card Tapped), the provisional results.md is written (the run-folder file MUST be written, else the card
    # fails with no tap), then the focus check and the input tap AT ONCE, then the second provisional write. A failed focus check puts the
    # old state back (no tap was sent). A tap that reaches the phone while its adb call fails is still named in the rows line.
    $c = Get-AutoCentre $Node
    if (-not (Test-OnScreen $c.X $c.Y)) { Stop-AutoCard ('the tap point of ' + $What + ' is off the screen') }
    if ($c.Y -lt $script:AutoTapFloorPx) { Stop-AutoCard ('the tap point of ' + $What + ' is above the floor of ' + $script:AutoTapFloorPx + ' px') }
    if ($Row) {
        $had = $script:AutoNow.ContainsKey($Row)
        $old = $script:AutoNow[$Row]
        $oldTapped = $false
        if ($script:AutoCurrent) { $oldTapped = [bool]$script:AutoCurrent.Tapped }
        $script:AutoNow[$Row] = 'not proven'
        if ($script:AutoCurrent) { $script:AutoCurrent.Tapped = $true }
        $back = {
            if ($had) { $script:AutoNow[$Row] = $old } else { [void]$script:AutoNow.Remove($Row) }
            if ($script:AutoCurrent) { $script:AutoCurrent.Tapped = $oldTapped }
        }
        if (-not (Write-AutoProvisional)) { & $back; Stop-AutoCard 'the results file could not be written: no tap' }
        if (-not (Test-AppFront)) { & $back; [void](Write-AutoProvisional); Stop-AutoCard ('foreign window in front (no tap on ' + $What + ')') }
    } elseif (-not (Test-AppFront)) { Stop-AutoCard ('foreign window in front (no tap on ' + $What + ')') }
    [void](Invoke-ShellReq ('input tap ' + $c.X + ' ' + $c.Y))
    if ($Row) { [void](Write-AutoProvisional) }
    Write-WalkLog ('tap on ' + $What + ' at ' + $c.X + ',' + $c.Y)
}

function Get-AutoPageRows($Card) {
    # The rows the page must show for this card: the rows of its rows and every row whose field is in one of its expect lines.
    $out = New-Object System.Collections.Generic.List[string]
    foreach ($name in @($script:AutoRows.Keys)) {
        if ($Card.Rows.Contains($name) -or $Card.Shapes.Contains([string]$script:AutoRows[$name].Shape)) { $out.Add($name) }
    }
    return ,$out
}

function Open-AutoDevPage($Card) {
    # The Account hub (AutoNav.Hub) -> its Developer entry (AutoNav.Entry), scrolled into the page box and tapped -> the Developer page with
    # its title and the card title (AutoNav.Card) and every row of the card as a Switch node. No row is tapped here.
    $nodes = $null
    $hub = $false
    $entry = $null
    for ($i = 1; $i -le $script:AutoReadTries; $i++) {
        if ($i -gt 1) { Wait-Sec $script:AutoReadGapSec 'the Account hub' }
        $nodes = Read-AutoScreen
        $hub = ($null -ne (Get-AutoWvOf $nodes $script:AutoNav.Hub 'Account hub'))
        $entry = $null
        if ($hub) { $entry = Get-AutoEntryNode $nodes }
        if ($hub -and $null -ne $entry) { break }
    }
    if (-not $hub) { Stop-AutoCard 'the Account hub is not in the screen read' }
    if ($null -eq $entry) { throw 'ADBWALK-AUTOSTOP: developer mode off' }
    $hit = Find-AutoInView 'entry' $script:AutoNav.Entry $nodes
    Invoke-AutoTap $hit.Node 'the Developer entry'
    $need = Get-AutoPageRows $Card
    $open = $false
    for ($i = 1; $i -le $script:AutoReadTries; $i++) {
        if ($i -gt 1) { Wait-Sec $script:AutoReadGapSec 'the Developer page' }
        $nodes = Read-AutoScreen
        $cardWv = Get-AutoWvOf $nodes $script:AutoNav.Card 'Developer page'
        $open = ($null -ne $cardWv -and (Find-AutoNodes $nodes $script:AutoNav.Entry -Scope $cardWv).Count -gt 0)
        if (-not $open) { continue }
        $all = $true
        foreach ($rn in $need) { if ($null -eq (Get-AutoRowNode $nodes $rn)) { $all = $false } }
        if ($all) { break }
    }
    if (-not $open) { Stop-AutoCard ('the Developer page did not open (no page title and card title in ' + $script:AutoReadTries + ' screen reads)') }
    foreach ($rn in $need) { if ($null -eq (Get-AutoRowNode $nodes $rn)) { Stop-AutoCard ('row not on the page: ' + $rn) } }
    Say-Log ('  the Developer page is open; rows of the card found: ' + $need.Count)
    return ,$nodes
}

function Read-AutoStates([string]$Path) {
    # The state lines of one state pull. Every line must pass $script:AutoRe and one shape on the PC too (else Bad); each line is RE-BUILT
    # from its captured digits (no raw line is kept); the last line of each shape counts. Returns @{ Bad; States (shape -> line); Values
    # (field -> '0' | '1') }.
    $o = @{ Bad = $false; States = @{}; Values = @{} }
    try {
        if (-not (Test-Path -LiteralPath $Path -PathType Leaf) -or (New-Object System.IO.FileInfo($Path)).Length -gt 4194304) { $o.Bad = $true; return $o }
        foreach ($line in [regex]::Split([System.IO.File]::ReadAllText($Path), '\r\n|\n|\r')) {
            if ($line.Length -eq 0) { continue }
            if ($line.Length -gt 1000 -or -not [regex]::IsMatch($line, $script:AutoRe)) { $o.Bad = $true; return $o }
            $hit = $false
            foreach ($sk in @($script:AutoShapes.Keys)) {
                $m = [regex]::Match($line, $script:AutoShapeRe[$sk].Line)
                if (-not $m.Success) { continue }
                $fl = $script:AutoShapeRe[$sk].Fields
                $lits = $script:AutoShapeRe[$sk].Lits
                $txt = $lits[0]
                for ($i = 0; $i -lt $fl.Count; $i++) {
                    $dg = $m.Groups[$i + 1].Value
                    $txt += $dg + $lits[$i + 1]
                    $o.Values[$fl[$i]] = $dg
                }
                $o.States[$sk] = $txt
                $hit = $true
                break
            }
            if (-not $hit) { $o.Bad = $true; return $o }
        }
    } catch { $o.Bad = $true }
    return $o
}

function Update-AutoRowState($Values) {
    # The start state of a row is the first value read in the run; the state now is the last value read.
    foreach ($name in @($script:AutoRows.Keys)) {
        $f = [string]$script:AutoRows[$name].Field
        if (-not $Values.ContainsKey($f)) { continue }
        if (-not $script:AutoStart.ContainsKey($name)) { $script:AutoStart[$name] = [string]$Values[$f] }
        $script:AutoNow[$name] = [string]$Values[$f]
    }
}

function Save-AutoPull($Card, [string]$Part) {
    # The state pull of the proven pid (Get-AutoPullCmd: filtered ON THE PHONE), pulled to android-walk-auto-<id>-<part>.txt. Another pid
    # = the card fails (process changed).
    $name = 'android-walk-auto-' + $Card.Lower + '-' + $Part + '.txt'
    $local = Join-Path $script:RunDir $name
    if (Test-Path -LiteralPath $local) { Stop-AutoCard ($name + ' exists already') }
    $ids = Read-AutoPids
    if ($null -eq $ids -or $ids.Count -ne 1 -or -not (Test-Ordinal ([string]$ids[0]) $script:AutoPid)) { Stop-AutoCard 'process changed' }
    $w = Invoke-Shell (Get-AutoPullCmd $script:AutoPid)
    # grep's status: 1 = no line (an empty file), not an error.
    if ($w.TimedOut -or ($w.ExitCode -ne 0 -and $w.ExitCode -ne 1)) {
        [void](Invoke-Shell ('rm -f ' + $script:PhoneLog))
        Stop-AutoCard ('the state pull failed (the filter on the phone, exit ' + $w.ExitCode + ')')
    }
    $r = Invoke-Adb -AdbArgs @('pull', $script:PhoneLog, $local) -TimeoutSec 120
    [void](Invoke-Shell ('rm -f ' + $script:PhoneLog))
    if ($r.ExitCode -ne 0 -or $r.TimedOut -or -not (Test-Path -LiteralPath $local -PathType Leaf)) {
        [void](Remove-LocalFile $local)
        Stop-AutoCard 'the state pull failed (pull)'
    }
    $st = Read-AutoStates $local
    if ($st.Bad) {
        [void](Remove-LocalFile $local)
        Stop-AutoCard ('the state pull holds a line outside the filter (' + $name + ' deleted)')
    }
    Update-AutoRowState $st.Values
    Write-WalkLog ('state pull ' + $name + ': ' + $st.States.Count + ' state lines')
    return $st
}

function Save-AutoShot($Card) {
    # The screenshot of the Developer page, KEPT in the run folder (it shows the page's log box: it never leaves the PC). Its own sequence:
    # the focus check, umask 077; rm -f; screencap (the phone file is mode 0600 and never an old one), the focus check (a foreign window: no
    # pull), the pull, rm -f of the phone file, the focus check again; a PNG
    # that is not verified (a failed pull, a foreign window after the screencap, anything that throws) is deleted in the finally. Returns the
    # file name, or '' when there is none.
    $name = 'shot-auto-' + $Card.Lower + '.png'
    $local = Join-Path $script:RunDir $name
    if (Test-Path -LiteralPath $local) { Say-Log ('  no screenshot of the Developer page: ' + $name + ' exists already'); return '' }
    if (-not (Test-AppFront)) { Say-Log '  foreign window in front: no screenshot of the Developer page'; return '' }
    $verified = $false
    try {
        $s = Invoke-Shell ('umask 077; rm -f ' + $script:PhoneShot + '; screencap -p ' + $script:PhoneShot)
        if ($s.ExitCode -ne 0 -or $s.TimedOut) { Say-Log ('  no screenshot of the Developer page: screencap failed (exit ' + $s.ExitCode + ')'); return '' }
        # The focus right after the screencap: a foreign window = the phone file removed (in the finally), NO pull.
        if (-not (Test-AppFront)) { Say-Log '  foreign window during the screenshot: no pull'; return '' }
        $r = Invoke-Adb -AdbArgs @('pull', $script:PhoneShot, $local) -TimeoutSec 120
        [void](Invoke-Shell ('rm -f ' + $script:PhoneShot))
        if ($r.ExitCode -ne 0 -or $r.TimedOut -or -not (Test-Path -LiteralPath $local -PathType Leaf)) { Say-Log ('  no screenshot of the Developer page: ' + (Get-AdbWhy $r)); return '' }
        if (-not (Test-AppFront)) { Say-Log '  foreign window during the screenshot: the PNG is deleted'; return '' }
        $verified = $true
        return $name
    } finally {
        if (-not $verified) {
            try { [void](Invoke-Shell ('rm -f ' + $script:PhoneShot)) } catch { }
            if (-not (Remove-LocalFile $local)) { Say-Log ('  WARNING: ' + $name + ' could not be deleted (delete it by hand)') }
        }
    }
}

function Get-AutoLines($Card, $States) {
    # The logged lines of the card's state lines, in the order of its expect list ('' when none was logged).
    $out = New-Object System.Collections.Generic.List[string]
    if ($null -eq $States) { return '' }
    foreach ($sk in $Card.Shapes) { if ($States.ContainsKey($sk)) { $out.Add([string]$States[$sk]) } }
    return ($out -join '; ')
}

function Invoke-AutoCard($Card) {
    # One card (contract 3.6). A Fail throws (Stop-AutoCard); the result is in $script:AutoResults from the start.
    $res = @{ Id = $Card.Id; Status = 'Fail'; Reason = 'the run stopped (a driver failure or Ctrl+C)'; Logged = $null; Shot = ''; Stop = $false; Tapped = $false; PullB = $false }
    $script:AutoCurrent = $res
    $script:AutoResults.Add($res)
    Say-Log ('[auto ' + $Card.Id + '] start')
    # Do not disturb is read again at the start of each card (it can be turned off during the run).
    $dnd = Test-AutoDnd
    if ($dnd) { Stop-AutoCard $dnd }
    Invoke-AutoRestart 'the card starts'
    Invoke-AutoTriggers $Card
    $nodes = Open-AutoDevPage $Card
    $a = Save-AutoPull $Card 'a'
    $res.Logged = $a.States
    [void](Write-AutoProvisional)
    # Every row tap follows a fresh screen read (taken after the state pull).
    $nodes = $null
    foreach ($sk in $Card.Shapes) { if (-not $a.States.ContainsKey($sk)) { Stop-AutoCard ('state line missing: ' + $sk) } }
    $tapped = 0
    foreach ($name in @($script:AutoRows.Keys)) {
        if (-not $Card.Rows.Contains($name)) { continue }
        $f = [string]$script:AutoRows[$name].Field
        if (Test-Ordinal ([string]$a.Values[$f]) ([string]$Card.Rows[$name])) { continue }
        if ($null -eq $nodes) { $nodes = Read-AutoScreen }
        $hit = Find-AutoInView 'row' $name $nodes
        Invoke-AutoTap $hit.Node ('the row ' + $name) $name
        $tapped++
        Say-Log ('  the row ' + $name + ' was tapped (changed, not proven)')
        Wait-Ms $script:AutoTapSettleMs 'after a row tap'
        $nodes = $null
    }
    $res.Shot = Save-AutoShot $Card
    $proof = $a
    if ($tapped -gt 0) {
        Invoke-AutoRestart 'the proof of the card'
        Invoke-AutoTriggers $Card
        $proof = Save-AutoPull $Card 'b'
        $res.Logged = $proof.States
        $res.PullB = $true
        [void](Write-AutoProvisional)
        foreach ($sk in $Card.Shapes) { if (-not $proof.States.ContainsKey($sk)) { Stop-AutoCard ('state line missing: ' + $sk) } }
    } else {
        Say-Log '  no row differs from the wanted value: no tap, the first state pull is the proof'
    }
    foreach ($sk in $Card.Shapes) {
        if (-not (Test-Ordinal ([string]$proof.States[$sk]) ([string]$Card.Want[$sk]))) { Stop-AutoCard 'the logged state differs from the wanted state' }
    }
    $res.Status = 'Pass'
    $res.Reason = ''
    [void](Write-AutoProvisional)
    Say-Log ('[auto ' + $Card.Id + '] Pass')
}

function Get-AutoDiffText {
    # The rows that now differ from the start state (and the rows tapped but not proven), in the card's order.
    $parts = New-Object System.Collections.Generic.List[string]
    foreach ($name in @($script:AutoRows.Keys)) {
        if (-not $script:AutoNow.ContainsKey($name)) { continue }
        $now = [string]$script:AutoNow[$name]
        $start = 'unknown'
        if ($script:AutoStart.ContainsKey($name)) { $start = [string]$script:AutoStart[$name] }
        if (($now -ceq 'not proven') -or -not (Test-Ordinal $start $now)) { $parts.Add($name + ' (start ' + $start + ', now ' + $now + ')') }
    }
    if ($parts.Count -eq 0) { return 'none' }
    return ($parts -join ', ')
}

function Get-AutoResultText([bool]$Provisional) {
    # The lines of results.md. A card line per card (Pass, Fail, Not run), the screenshot line, the rows line, the safety WARNING line,
    # the RESULT line. "stopped at" = the first card whose result is not Pass (Fail or Not run). A Fail line after taps whose proof pull b
    # is missing names its values as those of pull a. $Provisional: the RESULT line says the run did not finish (no exit code is set).
    $dot = ' ' + [char]0x00B7 + ' '
    $cards = $script:AutoPlan.Cards
    $lines = New-Object System.Collections.Generic.List[string]
    $lines.Add('# Automatic cards ' + [char]0x2014 + ' ' + $script:AutoPlan.Batch)
    $lines.Add('Run: ' + $script:RunName + $dot + 'plan: ' + $script:AutoPlanName + $dot + $cards.Count + ' cards')
    $passed = 0
    $stoppedAt = ''
    foreach ($card in $cards) {
        $res = $null
        foreach ($r in $script:AutoResults) { if (Test-Ordinal $r.Id $card.Id) { $res = $r } }
        if ($null -eq $res) {
            if (-not $stoppedAt) { $stoppedAt = $card.Id }
            $lines.Add('- ' + $card.Id + ': Not run')
            continue
        }
        $shot = [string]$res.Shot
        if (-not $shot) { $shot = 'none' }
        if ($res.Status -ceq 'Pass') {
            $passed++
            $lines.Add('- ' + $card.Id + ': Pass' + $dot + 'proof: ' + (Get-AutoLines $card $res.Logged) + $dot + 'screenshot: ' + $shot)
            continue
        }
        if (-not $stoppedAt) { $stoppedAt = $card.Id }
        $logged = Get-AutoLines $card $res.Logged
        if (-not $logged) { $logged = 'none' }
        $from = '; logged: '
        if ($res.Tapped -and -not $res.PullB) { $from = '; logged (pull a, before the tap): ' }
        $lines.Add('- ' + $card.Id + ': Fail' + $dot + $res.Reason + $dot + 'wanted: ' + ($card.Expect -join '; ') + $from + $logged + $dot + 'screenshot: ' + $shot)
    }
    $lines.Add($script:AutoShotLine)
    $diff = Get-AutoDiffText
    $rowsLine = 'Rows that now differ from the start: ' + $diff
    $lines.Add($rowsLine)
    $safeLine = Get-AutoSafetyLine
    if ($safeLine) { $lines.Add($safeLine) }
    $n = $cards.Count
    $exit = 5
    if ($Provisional) {
        $resultLine = 'RESULT: FAIL (the run did not finish: ' + $passed + ' of ' + $n + ' cards passed so far)'
    } elseif ($passed -eq $n -and (-not $SelfTest -or $diff -ceq 'none')) {
        $resultLine = 'RESULT: PASS (' + $n + ' of ' + $n + ' cards)'
        $exit = 0
    } elseif ($passed -eq $n) {
        $resultLine = 'RESULT: FAIL (' + $n + ' of ' + $n + ' cards passed; a row differs from the start)'
    } else {
        $resultLine = 'RESULT: FAIL (' + $passed + ' of ' + $n + ' cards passed; stopped at ' + $stoppedAt + ')'
    }
    $lines.Add($resultLine)
    return @{ Text = (($lines -join "`r`n") + "`r`n"); Rows = $rowsLine; Safe = $safeLine; Result = $resultLine; Exit = $exit }
}

function Write-AutoFile([string]$Path, [string]$Text) {
    # A results file through a temp file + move (as Write-Pending): a crash mid-write never leaves a half file. Returns: written.
    try {
        $tmp = $Path + '.tmp'
        [System.IO.File]::WriteAllText($tmp, (Protect-Text $Text), $script:Utf8)
        if ([System.IO.File]::Exists($Path)) { [System.IO.File]::Replace($tmp, $Path, [NullString]::Value) }
        else { [System.IO.File]::Move($tmp, $Path) }
        return $true
    } catch {
        try { if ([System.IO.File]::Exists($Path + '.tmp')) { [System.IO.File]::Delete($Path + '.tmp') } } catch { }
        Write-WalkLog ('a results file could not be written: ' + [System.IO.Path]::GetFileName($Path) + ' (' + $_.Exception.GetType().Name + ')')
        return $false
    }
}

function Write-AutoProvisional {
    # A PROVISIONAL results.md and transfer copy (the RESULT line: the run did not finish), written before and after each row tap, after each
    # state pull and after a card passes, so a run that is killed (no finally) still leaves the rows it changed. Local writes only, no console
    # line; the final write of Write-AutoResults overwrites it. Each file gets one retry after 300 ms. Returns: the run-folder results.md was
    # written AND, when the transfer base folder exists, the transfer copy too (a row tap needs both).
    if ($script:AutoWritten -or $null -eq $script:AutoPlan -or -not $script:RunDir) { return $false }
    $ok = $false
    try {
        $rt = Get-AutoResultText $true
        $runFile = Join-Path $script:RunDir 'results.md'
        $ok = Write-AutoFile $runFile $rt.Text
        if (-not $ok) { Start-Sleep -Milliseconds 300; $ok = Write-AutoFile $runFile $rt.Text }
        $tr = Get-AutoTransfer
        if ($tr.BaseOk) {
            [void][System.IO.Directory]::CreateDirectory($tr.Dir)
            $copyOk = Write-AutoFile $tr.Path $rt.Text
            if (-not $copyOk) { Start-Sleep -Milliseconds 300; $copyOk = Write-AutoFile $tr.Path $rt.Text }
            $ok = ($ok -and $copyOk)
        }
    } catch { $ok = $false; Write-WalkLog ('the provisional results.md could not be written: ' + $_.Exception.GetType().Name) }
    return $ok
}

function Write-AutoResults {
    # results.md in the run folder and its copy for the transfer folder; the rows line, the RESULT line and the copy's place on the console.
    # Called once: at the end of the run, else in the finally (a STOP, a driver failure, Ctrl+C), there BEFORE the phone restore. The
    # run-folder file (temp + move, one retry) and the transfer copy (temp + move, whatever the first result) are written FIRST, then the
    # console lines; AutoWritten is set once the writes were tried.
    if ($script:AutoWritten -or $null -eq $script:AutoPlan -or -not $script:RunDir) { return }
    $rt = Get-AutoResultText $false
    $script:AutoExit = $rt.Exit
    $text = $rt.Text
    $runFile = Join-Path $script:RunDir 'results.md'
    $runOk = Write-AutoFile $runFile $text
    if (-not $runOk) { Start-Sleep -Milliseconds 300; $runOk = Write-AutoFile $runFile $text }
    $shown = 'the transfer copy'
    $copyLine = ''
    $copyOk = $false
    try {
        $tr = Get-AutoTransfer
        $shown = $tr.Shown
        if (-not $tr.BaseOk) { $copyLine = 'no transfer copy: the folder Claude outputs is not beside the repo' }
        else {
            [void][System.IO.Directory]::CreateDirectory($tr.Dir)
            if (Write-AutoFile $tr.Path $text) { $copyOk = $true; $copyLine = 'results: ' + $shown }
            else { $copyLine = 'WARNING: the copy ' + $shown + ' could not be written: results.md is in the run folder' }
        }
    } catch { $copyLine = 'WARNING: the copy ' + $shown + ' could not be written: results.md is in the run folder' }
    $script:AutoWritten = $true
    # Neither the run-folder file nor the copy holds the final text: exit 1 (a driver failure), not the card result.
    if (-not $runOk -and -not $copyOk) { $script:AutoExit = 1 }
    Say-Log $script:AutoShotLine
    Say-Log $rt.Rows
    if ($rt.Safe) { Say-Log $rt.Safe }
    Say-Log $rt.Result
    if (-not $runOk) { Say-Log 'WARNING: results.md could not be written in the run folder: the lines above are the results' }
    Say-Log $copyLine
}

function Add-AutoRestoreLine {
    # After Restore-Phone of an auto run whose results were written: a failed restore adds ONE fixed line to results.md and the copy.
    if (-not $script:AutoWritten -or -not $script:RestoreFailed) { return }
    $line = 'RESTORE FAILED: the phone is still changed (stay_on / Wi-Fi); the next run applies restore-pending.json first.' + "`r`n"
    try { [System.IO.File]::AppendAllText((Join-Path $script:RunDir 'results.md'), $line, $script:Utf8) } catch { }
    try {
        $tr = Get-AutoTransfer
        if ($tr.BaseOk -and (Test-Path -LiteralPath $tr.Path -PathType Leaf)) { [System.IO.File]::AppendAllText($tr.Path, $line, $script:Utf8) }
    } catch { }
}

function Get-AutoSafetyLine {
    # The WARNING line when a safety row of the card ends at 0 or not proven ('' when none does), the rows in the card's order.
    $off = New-Object System.Collections.Generic.List[string]
    foreach ($name in $script:AutoSafetyRows) {
        if (-not $script:AutoNow.ContainsKey($name)) { continue }
        $now = [string]$script:AutoNow[$name]
        if ($now -ceq '0' -or $now -ceq 'not proven') { $off.Add($name) }
    }
    if ($off.Count -eq 0) { return '' }
    return ('WARNING: a safety row is OFF or not proven at the end: ' + ($off -join ', ') + '. Set it back ON before you use this phone for anything else.')
}

function Get-AutoTransfer {
    # The copy of results.md: <the folder above the repo>\Claude outputs\_transfer\<batch>-auto-results.md (a hook run:
    # <adbwalk folder>\_transfer-hook\). BaseOk: the folder it belongs in exists (<the folder above the repo>\Claude outputs; a hook run:
    # the adbwalk folder).
    $file = $script:AutoPlan.Batch + '-auto-results.md'
    $sep = [string][System.IO.Path]::DirectorySeparatorChar
    if ($script:Hook) {
        $base = $script:Root
        $dir = Join-Path $base '_transfer-hook'
        $shown = 'Claude outputs' + $sep + 'adbwalk' + $sep + '_transfer-hook' + $sep + $file
    } else {
        $base = Join-Path ([System.IO.Path]::GetDirectoryName($script:RepoPath)) 'Claude outputs'
        $dir = Join-Path $base '_transfer'
        $shown = 'Claude outputs' + $sep + '_transfer' + $sep + $file
    }
    return @{ Dir = $dir; Path = (Join-Path $dir $file); Shown = $shown; BaseOk = (Test-Path -LiteralPath $base -PathType Container) }
}

function Clear-AutoTransfer {
    # Before the pre-flight: an existing copy of this batch's results in the transfer folder is deleted, so a run that ends before the
    # cards leaves no results file for its batch. A failed delete stops the run (exit 1, one line).
    # The temp file of a write (the same name + .tmp, left by a killed write) goes too.
    $tr = Get-AutoTransfer
    foreach ($p in @($tr.Path, ($tr.Path + '.tmp'))) {
        if (-not (Test-Path -LiteralPath $p -PathType Leaf)) { continue }
        if (-not (Remove-LocalFile $p) -or (Test-Path -LiteralPath $p)) { Stop-Walk ('the old copy ' + [System.IO.Path]::GetFileName($p) + ' in the transfer folder could not be deleted: delete it by hand') }
        Write-WalkLog ('the old copy ' + [System.IO.Path]::GetFileName($p) + ' in the transfer folder was deleted')
    }
}

function Clear-AutoOldReads {
    # A killed window (not Ctrl+C) between the pull of a read and its delete can leave one ui-NN.xml (or a check picture) in its run folder.
    # At the start of an auto run, in the older run folders of this kind (auto-<stamp> of a device run, hook-auto-<stamp> of a hook run) of
    # the adbwalk folder: ui-[0-9]{2,4}.xml direct children are deleted unless that folder holds the -KeepUiRead marker, and
    # shot-autochk-[0-9]{2,4}.png direct children always. A folder or a file that is a link (LinkType set) is skipped. Nothing else is touched.
    $re = '^auto-[0-9]{8}-[0-9]{4}(-[0-9]{1,4})?\z'
    if ($script:Hook) { $re = '^hook-auto-[0-9]{8}-[0-9]{4}(-[0-9]{1,4})?\z' }
    $n = 0
    foreach ($d in @(Get-ChildItem -LiteralPath $script:Root -Directory -ErrorAction SilentlyContinue)) {
        if ($d.Name -cnotmatch $re -or (Test-Ordinal $d.Name $script:RunName)) { continue }
        if ($d.LinkType) { continue }
        $keep = (Test-Path -LiteralPath (Join-Path $d.FullName $script:AutoKeepMarker))
        foreach ($f in @(Get-ChildItem -LiteralPath $d.FullName -File -ErrorAction SilentlyContinue)) {
            if ($f.LinkType) { continue }
            $isRead = ($f.Name -cmatch '^ui-[0-9]{2,4}\.xml\z')
            $isChk = ($f.Name -cmatch '^shot-autochk-[0-9]{2,4}\.png\z')
            if (-not ($isChk -or ($isRead -and -not $keep))) { continue }
            if (Remove-LocalFile $f.FullName) { $n++ } else { Say-Log ('  WARNING: an old file ' + $d.Name + '/' + $f.Name + ' could not be deleted (delete it by hand)') }
        }
    }
    if ($n -gt 0) { Write-WalkLog ('sweep: ' + $n + ' old files (screen reads, check pictures) of earlier auto runs deleted') }
}

function Clear-AutoFiles {
    # The sweep of an auto run: no check PNG, and no screen read unless -KeepUiRead.
    if (-not $script:RunDir -or -not (Test-Path -LiteralPath $script:RunDir)) { return }
    foreach ($f in @(Get-ChildItem -LiteralPath $script:RunDir -File -ErrorAction SilentlyContinue)) {
        if ($f.Name -cmatch '^shot-autochk-[0-9]{2,4}\.png\z' -or (-not $KeepUiRead -and $f.Name -cmatch '^ui-[0-9]{2,4}\.xml\z')) {
            if (Remove-LocalFile $f.FullName) { Write-WalkLog ('sweep: ' + $f.Name + ' deleted') }
            else { Say-Log ('  WARNING: ' + $f.Name + ' could not be deleted (delete it by hand)') }
        }
    }
}

function Invoke-AutoRun {
    # The cards in plan order. The first Fail (or the Developer mode stop) ends the run: the later cards are Not run. The last action of
    # a run that is not halted: am force-stop, am start -W (the app on Chats). A driver failure goes on to the main catch; the finally
    # writes the results.
    $script:AutoStarted = $true
    $cards = $script:AutoPlan.Cards
    Say-Log ('auto: ' + $cards.Count + ' cards of the batch ' + $script:AutoPlan.Batch + ' (plan: ' + $script:AutoPlanName + ')')
    foreach ($card in $cards) {
        try { Invoke-AutoCard $card }
        catch {
            $m = [string]$_.Exception.Message
            $res = $script:AutoCurrent
            if ($m.StartsWith('ADBWALK-AUTOFAIL:')) { $res.Reason = $script:AutoFailWhy }
            elseif ($m.StartsWith('ADBWALK-AUTOSTOP:')) { $res.Reason = Get-AutoStopLine; $res.Stop = $true }
            elseif ($m.StartsWith('ADBWALK-REP:') -or $m.StartsWith('ADBWALK-NOSCREEN:')) { $res.Reason = Get-ErrText $_ }
            else {
                if ($res) { $res.Reason = 'driver failure: ' + ((Get-ErrText $_) -replace '^driver: ', '') }
                throw
            }
            if ($res.Stop) {
                Write-WalkLog ('STOP: ' + $res.Reason)
                Say ('STOP: ' + $res.Reason.Replace([string][char]0x203A, '>'))
            } else {
                Say-Log ('[auto ' + $card.Id + '] Fail - ' + $res.Reason)
            }
            break
        }
    }
    if (-not $script:Halted) {
        Say-Log 'auto: the app is restarted on Chats (am force-stop, am start -W)'
        [void](Invoke-Shell ('am force-stop ' + $script:Pkg))
        [void](Invoke-Shell ('am start -W -n ' + $script:Comp) 60)
    }
    try { Write-AutoResults } catch { try { Say-Log ('WARNING: results.md could not be written: ' + $_.Exception.GetType().Name) } catch { } }
}

# ---------------------------------------------------------------- lock
function Enter-Lock {
    $script:LockPath = Join-Path $script:Root ('.lock' + $script:LockSuffix)
    $myStart = [System.Diagnostics.Process]::GetCurrentProcess().StartTime.ToUniversalTime().ToString('o', $script:Inv)
    $content = ConvertTo-Json -InputObject ([ordered]@{ pid = $PID; started = $myStart }) -Depth 8
    $bytes = $script:Utf8.GetBytes($content)
    $created = $false
    try {
        # Atomic: CreateNew fails when the file exists.
        $fs = [System.IO.File]::Open($script:LockPath, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::Write, [System.IO.FileShare]::None)
        try { $fs.Write($bytes, 0, $bytes.Length) } finally { $fs.Dispose() }
        $created = $true
    } catch { if (-not [System.IO.File]::Exists($script:LockPath)) { throw } }
    if (-not $created) {
        $live = $false
        $oldId = 0
        try {
            # Read by pattern, not ConvertFrom-Json: PowerShell 7 would turn the ISO time into a DateTime.
            $lt = [System.IO.File]::ReadAllText($script:LockPath)
            $oldStart = ''
            if ($lt -cmatch '"pid":\s*([0-9]{1,9})') { $oldId = [int]$Matches[1] }
            if ($lt -cmatch '"started":\s*"([0-9T:.Z+-]{1,40})"') { $oldStart = $Matches[1] }
            if ($oldId -gt 0 -and $oldId -ne $PID) {
                $proc = Get-Process -Id $oldId -ErrorAction SilentlyContinue
                # Only a PowerShell process can be another adb-walk run; any other live pid is a reused pid.
                if ($proc -and (@('powershell', 'pwsh', 'powershell_ise') -contains $proc.ProcessName.ToLowerInvariant())) {
                    # Same pid AND the same start time (1 s tolerance: Linux derives StartTime from clock ticks).
                    # A start time that cannot be read (either side) fails closed: refuse.
                    try {
                        $was = [DateTime]::Parse($oldStart, $script:Inv, [System.Globalization.DateTimeStyles]::RoundtripKind).ToUniversalTime()
                        $live = ([math]::Abs(($proc.StartTime.ToUniversalTime() - $was).TotalSeconds) -lt 1)
                    } catch { $live = $true }
                }
            }
        } catch { $live = $true }
        if ($live) {
            $why = 'another adb-walk run holds the lock (PID ' + $oldId + ')'
            try {
                $rl = Join-Path $script:Root ('adb-walk-refused' + $script:RefusedSuffix + '.log')
                if ([System.IO.File]::Exists($rl) -and (New-Object System.IO.FileInfo($rl)).Length -gt 65536) {
                    [System.IO.File]::WriteAllText($rl, ([DateTime]::Now.ToString('yyyy-MM-ddTHH:mm:ss', $script:Inv) + " log restarted`r`n"), $script:Utf8)
                }
                [System.IO.File]::AppendAllText($rl, ([DateTime]::Now.ToString('yyyy-MM-ddTHH:mm:ss', $script:Inv) + ' refused: ' + (Protect-Text $why) + "`r`n"), $script:Utf8)
            } catch { }
            Stop-Walk $why
        }
        [System.IO.File]::WriteAllBytes($script:LockPath, $bytes)
        Write-Host 'adb-walk: a stale lock was taken over'
    }
    $script:LockOwned = $true
}

function Exit-Lock {
    if (-not $script:LockOwned) { return }
    try {
        $lt = [System.IO.File]::ReadAllText($script:LockPath)
        if ($lt -cmatch '"pid":\s*([0-9]{1,9})' -and [int]$Matches[1] -eq $PID) { [System.IO.File]::Delete($script:LockPath) }
    } catch { Write-Host 'adb-walk: cannot remove the lock file' }
}

# ---------------------------------------------------------------- main: arguments first, no adb before they pass
function Exit-Usage([string]$Why) {
    Say ('adb-walk: ' + $Why)
    exit 1
}

# Batch walkauto: -Plan / -SelfTest (mode auto). Every usage check of the mode, and the whole check of the plan, come before any adb command.
$autoAsked = ($PSBoundParameters.ContainsKey('Plan') -or $SelfTest)
if ($PSBoundParameters.ContainsKey('Plan') -and $SelfTest) { Exit-Usage '-Plan and -SelfTest cannot be used together' }
if ($KeepUiRead -and -not $autoAsked) { Exit-Usage '-KeepUiRead needs -Plan or -SelfTest' }
if ($autoAsked) {
    foreach ($autoBad in @('Calibrate', 'Flags', 'Steps', 'SeedIndex', 'HistorySeed', 'KillRenderer', 'Apk', 'Repeats')) {
        if ($PSBoundParameters.ContainsKey($autoBad)) { Exit-Usage ('-' + $autoBad + ' cannot be used with -Plan or -SelfTest') }
    }
    $autoTableWhy = Initialize-AutoShapes
    if ($autoTableWhy) { Exit-Usage ('internal: ' + $autoTableWhy) }
    $autoText = ''
    if ($SelfTest) {
        $autoText = $script:AutoSelfTestJson
        $script:AutoPlanName = 'the built-in self-test'
    } else {
        if (-not $Plan) { Exit-Usage '-Plan needs the path of a plan file' }
        $autoPath = ''
        try { $autoPath = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Plan) } catch { Exit-Usage '-Plan is not a valid path' }
        if (-not (Test-Path -LiteralPath $autoPath -PathType Leaf)) { Exit-Usage '-Plan names no file' }
        if ((New-Object System.IO.FileInfo($autoPath)).Length -gt 65536) { Exit-Usage 'the plan file is larger than 64 KB' }
        try { $autoText = (New-Object System.Text.UTF8Encoding($false, $true)).GetString([System.IO.File]::ReadAllBytes($autoPath)) } catch { Exit-Usage 'the plan file is not UTF-8 text' }
        # The plan file name reaches results.md and the console only when it is a plain name; else fixed words.
        $script:AutoPlanName = [System.IO.Path]::GetFileName($autoPath)
        if ($script:AutoPlanName -cnotmatch $script:AutoPlanNameRe) { $script:AutoPlanName = '(a plan file)' }
    }
    try { $script:AutoPlan = Read-AutoPlanText $autoText }
    catch {
        $autoMsg = [string]$_.Exception.Message
        if ($autoMsg.StartsWith('ADBWALK-PLAN: ', [System.StringComparison]::Ordinal)) { Exit-Usage ('plan: ' + $autoMsg.Substring(14)) }
        Exit-Usage ('plan: the plan could not be read (' + $_.Exception.GetType().Name + ')')
    }
    $script:Mode = 'auto'
}
if ($Calibrate) { $script:Mode = 'calibrate' }
if ($PSBoundParameters.ContainsKey('Flags')) {
    # Batch perfb1toggle: exactly the canonical state, anchored and case-sensitive; an array (PowerShell call) is joined.
    if ($Calibrate) { Exit-Usage '-Flags cannot be used with -Calibrate' }
    $flagsText = ($Flags -join ',')
    if ($flagsText -cnotmatch '\Awarmidle=[01],sparerearm=[01],sparekeep=[01],noemptydetail=[01]\z') {
        Exit-Usage '-Flags must be exactly warmidle=<0|1>,sparerearm=<0|1>,sparekeep=<0|1>,noemptydetail=<0|1> (all four names, this order, no space)'
    }
    else {
        # Only a checked text is ever adopted, whatever Exit-Usage does.
        $script:FlagsAsked = $flagsText
        $script:FlagsAskedState = $flagsText.Replace(',', ' ')
        # Not proven until the state line of the cold start has been read back and compared.
        $script:FlagsOk = $false
    }
}
if ($Repeats -lt 1 -or $Repeats -gt 50) { Exit-Usage '-Repeats must be 1..50' }
$script:RepeatsN = $Repeats
if ($Serial -and -not (Test-SerialMaskable $Serial)) { Exit-Usage 'serial too short to mask safely: pass none / use USB' }
$want = New-Object System.Collections.Generic.List[string]
foreach ($stepArg in $Steps) {
    foreach ($part in ([string]$stepArg -split ',')) {
        $stepName = $part.Trim(' ').ToLowerInvariant()
        if (-not $stepName) { continue }
        if ($script:AllSteps -notcontains $stepName) { Exit-Usage ('unknown step "' + $stepName + '" (known: ' + ($script:AllSteps -join ', ') + '; -KillRenderer adds killrenderer)') }
        $want.Add($stepName)
    }
}
if ($want.Count -eq 0) { $script:StepsReq = @($script:DefaultSteps) }
else { $script:StepsReq = @($script:AllSteps | Where-Object { $want -contains $_ }) }
if ($KillRenderer) { $script:StepsReq = @($script:StepsReq) + @('killrenderer') }
# Batch walktools2 (item 2): coldstart-watch restarts the app in every rep. Refused before any adb command with -Calibrate (a calibrate
# runs no step) and with -Flags (the switch state of each new process would not be proven).
if ($want -contains 'coldstart-watch') {
    if ($Calibrate) { Exit-Usage 'the step coldstart-watch cannot be used with -Calibrate' }
    if ($script:FlagsAsked) { Exit-Usage 'the step coldstart-watch cannot be combined with -Flags (every rep restarts the app: the new process has no proven switch state)' }
}
# Batch memtour: mem-tour runs ONE tour of seven states (a proven restart first). Refused before any adb command with -Calibrate (a calibrate
# runs no step). With -Flags it is allowed: the restart of s0 proves the switch state of its new process again.
if ($want -contains 'mem-tour') {
    if ($Calibrate) { Exit-Usage 'the step mem-tour cannot be used with -Calibrate' }
}

# Batch photo1a: -SeedIndex = the dev-seed indexes of open-seed (0..55, 0 = Seed 01; 1 to 8 values, no repeat). A string array
# on purpose: with powershell -File a comma list reaches [int[]] as ONE number (0,50,51 -> 05051), so the script splits
# and checks the text itself. Any other value, -Calibrate, -Flags with open-seed, or no open-seed step: refused here,
# before any adb command. The addresses are derived by this script and armed as masks (<seed-index k>) at once; nothing is
# read from a file and nothing is typed.
if ($PSBoundParameters.ContainsKey('SeedIndex')) {
    if ($Calibrate) { Exit-Usage '-SeedIndex cannot be used with -Calibrate' }
    $seedText = (@($SeedIndex) | ForEach-Object { [string]$_ }) -join ','
    $seedParts = @($seedText -split ',')
    if ($seedParts.Count -lt 1 -or $seedParts.Count -gt 8) { Exit-Usage '-SeedIndex takes 1 to 8 whole numbers 0..55 (the dev-seed index, 0 = Seed 01), as a comma list' }
    $seedCheck = New-Object System.Collections.Generic.List[int]
    foreach ($seedPart in $seedParts) {
        $seedTrim = $seedPart.Trim(' ')
        if ($seedTrim -cnotmatch '\A[0-9]{1,2}\z') { Exit-Usage '-SeedIndex takes only whole numbers 0..55 (the dev-seed index), as a comma list' }
        $seedNum = [int]::Parse($seedTrim, $script:Inv)
        if ($seedNum -lt 0 -or $seedNum -gt 55) { Exit-Usage '-SeedIndex takes only whole numbers 0..55 (the dev-seed index, 0 = Seed 01)' }
        if ($seedCheck.Contains($seedNum)) { Exit-Usage '-SeedIndex names an index twice' }
        $seedCheck.Add($seedNum)
    }
    if ($script:StepsReq -notcontains 'open-seed') { Exit-Usage '-SeedIndex needs the step open-seed in -Steps' }
    if ($script:FlagsAsked) { Exit-Usage '-SeedIndex (open-seed) cannot be combined with -Flags (every index restarts the app: the new process has no proven switch state)' }
    $script:SeedIdx = @($seedCheck.ToArray())
    foreach ($seedNum in $script:SeedIdx) { $script:OpenSeedAddr[[string]$seedNum] = Get-DevSeedAddress $seedNum }
}

# Batch fixb3 (item 4): -HistorySeed = ONE dev-seed index (a whole number 0..55, 55 = Seed 56) for the step history. A string array on
# purpose, as -SeedIndex (a -File comma list is joined and refused here). Refused before any adb command: with -Calibrate, with -Flags
# (every rep restarts the app: the new process has no proven switch state), without history named in -Steps, and any value that is not
# exactly one number 0..55. The address is derived by this script (Get-DevSeedAddress) and armed as a mask (<seed-index k>) at once.
if ($PSBoundParameters.ContainsKey('HistorySeed')) {
    if ($Calibrate) { Exit-Usage '-HistorySeed cannot be used with -Calibrate' }
    $histText = (@($HistorySeed) | ForEach-Object { [string]$_ }) -join ','
    if ($histText -cnotmatch '\A[0-9]{1,2}\z') { Exit-Usage '-HistorySeed takes ONE whole number 0..55 (the dev-seed index, 0 = Seed 01, 55 = Seed 56)' }
    $histNum = [int]::Parse($histText, $script:Inv)
    if ($histNum -lt 0 -or $histNum -gt 55) { Exit-Usage '-HistorySeed takes ONE whole number 0..55 (the dev-seed index, 0 = Seed 01, 55 = Seed 56)' }
    if ($want -notcontains 'history') { Exit-Usage '-HistorySeed needs the step history named in -Steps' }
    if ($script:FlagsAsked) { Exit-Usage '-HistorySeed cannot be combined with -Flags (every rep restarts the app: the new process has no proven switch state)' }
    $script:HistSeedIdx = $histNum
    $script:HistorySeedStep = 'history-seed-k' + $histNum.ToString('00', $script:Inv)
    $script:OpenSeedAddr[[string]$histNum] = Get-DevSeedAddress $histNum
}

$cfgPath = Join-Path $PSScriptRoot 'a52s.json'
if (-not (Test-Path -LiteralPath $cfgPath)) { Exit-Usage 'a52s.json is missing next to this script' }
if ((New-Object System.IO.FileInfo($cfgPath)).Length -gt 65536) { Exit-Usage 'a52s.json is larger than 64 KB' }
try { $script:Cfg = Read-JsonFile $cfgPath } catch { Exit-Usage ('a52s.json is not valid JSON (' + $_.Exception.GetType().Name + ')') }
if ((Get-Field $script:Cfg 'schema') -ne 1) { Exit-Usage 'a52s.json schema is not 1' }
$cfgPkg = [string](Get-Field $script:Cfg 'package')
# The store app holds a real account: only the pinned package is ever driven.
if ($cfgPkg -cne $script:PinnedPackage) { Exit-Usage ('a52s.json package "' + (Get-SafeNote $cfgPkg) + '" is not the pinned ' + $script:PinnedPackage + ': refused') }
$script:Pkg = $script:PinnedPackage
# Batch walktools (item 2): the sets form is for screens.chat and screens.viewer ONLY (batch walktools2 item 3: and screens.home). Any other
# screen with a sets key (accountScrolled included: it keeps its old form and its own rule below) is a usage error before any adb command.
$scrAll = Get-Field $script:Cfg 'screens'
if ($scrAll -is [System.Management.Automation.PSCustomObject]) {
    foreach ($scrKey in @($scrAll.PSObject.Properties.Name)) {
        if ((Test-HasField (Get-Field $scrAll $scrKey) 'sets') -and (@('home', 'chat', 'viewer') -cnotcontains $scrKey)) { Exit-Usage ('a52s.json screens.' + $scrKey + ' has sets: only screens.home, screens.chat and screens.viewer may use sets') }
    }
}
foreach ($scrName in @('home', 'chat', 'chatinfo', 'viewer', 'downloads')) {
    if (@(Get-Field (Get-Field (Get-Field $script:Cfg 'screens') $scrName) 'probes').Count -gt 16) { Exit-Usage ('a52s.json screens.' + $scrName + ' has more than 16 probes') }
    # Batch walktools (item 2): the same limit for every set of chat / viewer (and home, walktools2) (more than 4 sets is a gap in Get-ScreenGap, so the loop stays short).
    foreach ($limSet in @(Get-Field (Get-Field (Get-Field $script:Cfg 'screens') $scrName) 'sets' | Select-Object -First 4)) {
        if (@(Get-Field $limSet 'probes').Count -gt 16) { Exit-Usage ('a52s.json screens.' + $scrName + ' has a set with more than 16 probes') }
    }
}
# Batch fixb3 (item 3): the new screen of the Account hub has the same probe limit.
if (@(Get-Field (Get-Field (Get-Field $script:Cfg 'screens') 'accountScrolled') 'probes').Count -gt 16) { Exit-Usage 'a52s.json screens.accountScrolled has more than 16 probes' }
$cdev = Get-Field $script:Cfg 'device'
if (-not [string](Get-Field $cdev 'model')) { Exit-Usage 'a52s.json device.model is missing' }
if (-not (Test-IsInt (Get-Field $cdev 'width')) -or -not (Test-IsInt (Get-Field $cdev 'height'))) { Exit-Usage 'a52s.json device.width/height are not integers' }
$script:W = [int](Get-Field $cdev 'width')
$script:H = [int](Get-Field $cdev 'height')
if ($script:W -lt 1 -or $script:H -lt 1 -or $script:W -gt 10000 -or $script:H -gt 10000) { Exit-Usage 'a52s.json device.width/height must be 1..10000' }
# Batch fixb3 (item 3, review round 2 m2): a screens.accountScrolled that is PRESENT but invalid is a usage error (fail closed, before any adb
# command): "key set" must mean a valid key, and only an ABSENT key keeps the calibrate picture cal-17s.
if ($null -ne (Get-Field (Get-Field $script:Cfg 'screens') 'accountScrolled') -and (Get-ScreenGap 'accountScrolled')) { Exit-Usage ('a52s.json screens.accountScrolled is invalid (' + (Get-ScreenGap 'accountScrolled') + '): fix it, or remove the key (only an absent key keeps the calibrate picture)') }
# Batch fixb3 (item 3, review round 1 m4): the Downloads tap goes out after ONE fixed swipe, so it is safe only when the probes of the scrolled
# hub pin the scroll position. When BOTH screens.accountScrolled and taps.accountDownloads are set (valid), refuse before any adb command
# unless minMatch = the number of probes (every probe must match) and at least ONE probe sits within 60 px (in y) of the Downloads tap
# (the probe ON the Downloads row, e.g. its icon). That a second probe sits on a row edge is written in the header and the calibrate note.
if (-not (Get-ScreenGap 'accountScrolled') -and -not (Get-TapGap 'accountDownloads')) {
    $asScr = Get-Field (Get-Field $script:Cfg 'screens') 'accountScrolled'
    $asProbes = @(Get-Field $asScr 'probes')
    $asTapY = [int](Get-Field (Get-Field (Get-Field $script:Cfg 'taps') 'accountDownloads') 'y')
    $asNear = 0
    foreach ($asPr in $asProbes) { if ([Math]::Abs([int](Get-Field $asPr 'y') - $asTapY) -le 60) { $asNear++ } }
    if ([int](Get-Field $asScr 'minMatch') -lt $asProbes.Count) { Exit-Usage 'a52s.json screens.accountScrolled.minMatch must equal the number of probes (every probe must match: the tap on Downloads is safe only when the probes pin the scroll position)' }
    if ($asNear -lt 1) { Exit-Usage 'a52s.json screens.accountScrolled has no probe within 60 px (in y) of taps.accountDownloads: put one probe ON the Downloads row (its icon) and one on a row edge' }
}
$timing = Get-Field $script:Cfg 'timing'
foreach ($k in $script:TimingKeys) {
    $v = Get-Field $timing $k
    $max = 900
    if ($k.EndsWith('Ms', [System.StringComparison]::Ordinal)) { $max = 60000 }
    if (-not (Test-IsInt $v) -or $v -lt 0 -or $v -gt $max) { Exit-Usage ('a52s.json timing.' + $k + ' is not an integer 0..' + $max) }
    $script:Tm[$k] = [int]$v
}
# Batch memtour (I4): the timing keys of the tour ($script:MemTourKeys), read only when mem-tour is named in -Steps (a run without it reads none of them). An absent
# key stays out of $script:Tm (the step is a gap, Get-StepGap); a present key must be a whole number in its range, else a usage error before
# any adb command. The addresses of the dev-seed chats the tour opens are derived here and armed as masks (<seed-index k>) at once.
if ($script:StepsReq -contains 'mem-tour') {
    foreach ($mk in @($script:MemTourKeys.Keys)) {
        if (-not (Test-HasField $timing $mk)) { continue }
        $mv = Get-Field $timing $mk
        $mr = $script:MemTourKeys[$mk]
        if (-not (Test-IsInt $mv) -or $mv -lt $mr[0] -or $mv -gt $mr[1]) { Exit-Usage ('a52s.json timing.' + $mk + ' is not an integer ' + $mr[0] + '..' + $mr[1]) }
        $script:Tm[$mk] = [int]$mv
    }
    if ($script:Tm.ContainsKey('memTourOpens')) {
        if ($script:Tm['memTourOpens'] -gt $script:MemTourTextSeeds) { Exit-Usage ('a52s.json timing.memTourOpens is more than the ' + $script:MemTourTextSeeds + ' text seed chats') }
        for ($mi = 0; $mi -lt $script:Tm['memTourOpens']; $mi++) { $script:OpenSeedAddr[[string]$mi] = Get-DevSeedAddress $mi }
    }
    $script:OpenSeedAddr[[string]$script:MemTourPhotoSeed] = Get-DevSeedAddress $script:MemTourPhotoSeed
}
Initialize-Allowlist
# Batch walkauto: every map key the cards use must be valid (a gap is a usage error, before any adb command). The first chat row and the chat
# check only when a card needs a chat.
if ($script:Mode -eq 'auto') {
    $autoKeys = @('tap:tabAccount', 'swipe:chatOlder', 'swipe:chatNewer', 'screen:home')
    foreach ($autoCard in $script:AutoPlan.Cards) {
        if ((Get-AutoNeeds $autoCard).ContainsKey('chat')) { $autoKeys = @($autoKeys) + @('tap:chatRow1', 'screen:chat'); break }
    }
    foreach ($autoKey in $autoKeys) {
        $autoKind, $autoName = $autoKey -split ':', 2
        $autoGap = ''
        if ($autoKind -eq 'tap') { $autoGap = Get-TapGap $autoName }
        elseif ($autoKind -eq 'swipe') { $autoGap = Get-SwipeGap $autoName }
        else { $autoGap = Get-ScreenGap $autoName }
        if ($autoGap) { Exit-Usage ('-Plan / -SelfTest need ' + $autoKey + ': ' + $autoGap) }
    }
}

$script:RepoPath = [System.IO.Path]::GetFullPath((Join-Path (Join-Path $PSScriptRoot '..') '..')).TrimEnd([System.IO.Path]::DirectorySeparatorChar)
$script:Root = Join-Path (Join-Path $script:RepoPath 'Claude outputs') 'adbwalk'
$localJson = Join-Path $script:Root 'walk.local.json'
if (Test-Path -LiteralPath $localJson) {
    if ((New-Object System.IO.FileInfo($localJson)).Length -gt 65536) { Exit-Usage 'walk.local.json is larger than 64 KB' }
    $seedCount = 0
    try { $seedCount = @(Get-Field (Read-JsonFile $localJson) 'seedAddresses').Count } catch { }
    if ($seedCount -gt 64) { Exit-Usage 'walk.local.json has more than 64 seed addresses' }
    try {
        $lj = Read-JsonFile $localJson
        $k = 0
        foreach ($seedItem in @(Get-Field $lj 'seedAddresses')) {
            $str = [string]$seedItem
            if ($str -cmatch '^[1-9A-HJ-NP-Za-km-z]{30,60}\z') { $script:Seeds.Add($str) }
            else { $script:Seeds.Add($null); $script:SeedNote[$k] = ('walk.local.json seed ' + $k + ' is not a base58 address') }
            $k++
        }
        $script:SeedAddrCount = $script:Seeds.Count
        # Walk steps 2: the optional address of the image chat (the image seed of speed batch 1a). It is masked like a seed.
        $img = [string](Get-Field $lj 'imageChatAddress')
        if ($img -cmatch '^[1-9A-HJ-NP-Za-km-z]{30,60}\z') { $script:Seeds.Add($img); $script:ImageSeed = $script:Seeds.Count - 1 }
        # Batch filewalk: the optional addresses of the three file chats (the file seed), checked and masked the same way.
        # #46 r1 (S-W-4): each must be the derived address of its seed; another address is masked, never used.
        foreach ($fileKey in @('fileChatAddress', 'voiceChatAddress', 'photoChatAddress')) {
            $fileAddr = [string](Get-Field $lj $fileKey)
            if ($fileAddr -cmatch '^[1-9A-HJ-NP-Za-km-z]{30,60}\z') {
                $script:Seeds.Add($fileAddr)
                $want = Get-DevSeedAddress $script:FileSeedIndex[$fileKey]
                if (Test-Ordinal $fileAddr $want) { $script:FileSeed[$fileKey] = $script:Seeds.Count - 1 }
                else { $script:FileKeyNote[$fileKey] = ('walk.local.json ' + $fileKey + ' is not the address of Seed ' + ($script:FileSeedIndex[$fileKey] + 1) + ': step refused') }
            }
        }
        # viewer only (scroll-image keeps its old check): the image chat must be one of the image seeds 50..52.
        if ($script:ImageSeed -ge 0) {
            foreach ($imgIdx in @(50, 51, 52)) { if (Test-Ordinal ([string]$script:Seeds[$script:ImageSeed]) (Get-DevSeedAddress $imgIdx)) { $script:ImageViewerOk = $true } }
        }
    } catch { Write-Host 'adb-walk: walk.local.json is unreadable: steps that need a seed address are skipped' }
}

if ($Apk) {
    # A relative path is resolved against the PowerShell location, not the process directory.
    try { $script:ApkFull = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Apk) } catch { Exit-Usage '-Apk is not a valid path' }
    $script:ApkDir = [System.IO.Path]::GetDirectoryName($script:ApkFull)
    if (-not (Test-Path -LiteralPath $script:ApkFull -PathType Leaf) -or $script:ApkFull -cnotmatch '\.apk\z') { Exit-Usage '-Apk must name an existing .apk file' }
    # The name guard keeps "install -r" away from the store app (same signature, real account).
    if (-not (Test-ApkName $script:ApkFull)) { Exit-Usage ('the APK name does not start with ' + $script:PinnedPackage + ': refused') }
}

if ($env:ADBWALK_ADB) {
    if (-not (Test-Path -LiteralPath $env:ADBWALK_ADB -PathType Leaf)) { Exit-Usage 'ADBWALK_ADB names no file' }
    $script:AdbPath = $env:ADBWALK_ADB
    $script:Hook = $true
    Say ('TEST HOOK: adb is replaced by ' + [System.IO.Path]::GetFileName($script:AdbPath) + ' - NOT a device run')
    # A hook run never reads, applies or deletes the device run's lock, pending restore or refusal log.
    $script:LockSuffix = '.hook'
} else {
    $cmd = Get-Command 'adb.exe' -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $cmd) { $cmd = Get-Command 'adb' -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1 }
    if (-not $cmd) { Exit-Usage 'adb is not on PATH (install Android platform-tools)' }
    $script:AdbPath = $cmd.Path
}

$script:RefusedSuffix = ''
$pendingName = 'restore-pending.json'
if ($script:Hook) { $script:RefusedSuffix = '.hook'; $pendingName = 'restore-pending.hook.json' }
$script:PendingPath = Join-Path $script:Root $pendingName

$ok = $false
try {
    [void][System.IO.Directory]::CreateDirectory($script:Root)
    Enter-Lock
    $script:StartedIso = [DateTime]::UtcNow.ToString('o', $script:Inv)
    $prefix = ''
    if ($script:Hook) { $prefix = 'hook-' }
    if ($script:Mode -eq 'calibrate') { $prefix += 'calibrate-' }
    elseif ($script:Mode -eq 'auto') { $prefix += 'auto-' }
    $stamp = (Get-Date).ToString('yyyyMMdd-HHmm', $script:Inv)
    $dir = Join-Path $script:Root ($prefix + $stamp)
    $n = 2
    while (Test-Path -LiteralPath $dir) { $dir = Join-Path $script:Root ($prefix + $stamp + '-' + $n); $n++ }
    [void][System.IO.Directory]::CreateDirectory($dir)
    $script:RunDir = $dir
    $script:RunName = Split-Path -Leaf $dir
    $script:WalkLog = Join-Path $dir 'walk.log'
    if ($script:Hook) { Write-WalkLog ('TEST HOOK: adb is replaced by ' + [System.IO.Path]::GetFileName($script:AdbPath) + ' - NOT a device run') }
    Say-Log ('adb-walk ' + $script:Mode + ' ' + $script:RunName + ' (package ' + $script:Pkg + ', seeds ' + @($script:Seeds | Where-Object { $_ }).Count + ')')
    # Batch walkauto: the raw reads of -KeepUiRead hold the page text; the old copy of this batch's results goes before the pre-flight.
    if ($script:Mode -eq 'auto' -and $KeepUiRead) {
        Say-Log 'WARNING: -KeepUiRead: the raw screen reads ui-NN.xml hold the page text (the Account hub data, the app log) and stay in the run folder'
        Write-TextFile (Join-Path $script:RunDir $script:AutoKeepMarker) ('This run kept its raw screen reads (-KeepUiRead): the ui-NN.xml files hold the page text.' + "`r`n")
    }
    if ($script:Mode -eq 'auto') { Clear-AutoTransfer; Clear-AutoOldReads }

    Invoke-Preflight
    if ($script:Mode -eq 'calibrate') { Invoke-Calibrate }
    elseif ($script:Mode -eq 'auto') { Invoke-AutoRun }
    else { Invoke-Walk }
    $ok = $true
} catch {
    $m = [string]$_.Exception.Message
    if ($m.StartsWith('ADBWALK-STOP:')) { Say-Log ('STOP: ' + (Get-ErrText $_)) }
    else { Say-Log ('driver failure: ' + ((Get-ErrText $_) -replace '^driver: ', '')) }
} finally {
    # Batch walkauto: the results with the changed rows on every stop path (a STOP, a driver failure, Ctrl+C) are written FIRST, a local
    # write before the adb calls of the phone restore (a closed window or a second Ctrl+C can end the process during them).
    if ($script:Mode -eq 'auto' -and $script:AutoStarted) { try { Write-AutoResults } catch { try { Say 'WARNING: results.md could not be written' } catch { } } }
    Restore-Phone
    if ($script:Mode -eq 'auto') { try { Add-AutoRestoreLine } catch { } }
    try { Clear-FileStepPngs } catch { }
    if ($script:WalkStarted) { try { Save-RunJson $ok } catch { } }
    # Batch walkauto: the sweep.
    if ($script:Mode -eq 'auto') {
        try { Clear-AutoFiles } catch { }
        if ($KeepUiRead) { try { Say-Log ('-KeepUiRead: ' + @(Get-ChildItem -LiteralPath $script:RunDir -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -cmatch '^ui-[0-9]{2,4}\.xml\z' }).Count + ' raw screen reads kept in the run folder (ui-NN.xml)') } catch { } }
    }
    Exit-Lock
}

function Exit-Final([int]$Code) {
    # A failed restore wins over every other result: the phone is still changed.
    if ($script:RestoreFailed) { Write-Host 'RESTORE FAILED: run the script again with the phone attached, or restore by hand'; exit 1 }
    exit $Code
}

$runShown = ''
if ($script:RunDir) { $runShown = 'Claude outputs' + [System.IO.Path]::DirectorySeparatorChar + 'adbwalk' + [System.IO.Path]::DirectorySeparatorChar + $script:RunName }
# Batch walkauto: no run.json and no parser: 0 = RESULT PASS, 5 = a card failed or did not run, 1 = a driver failure.
if ($script:Mode -eq 'auto') {
    if ($runShown) { Say ('run folder: ' + $runShown) }
    if (-not $ok) { Exit-Final 1 }
    Exit-Final $script:AutoExit
}
if (-not $ok) {
    if ($runShown) { Say ('run folder: ' + $runShown) }
    if ($script:WalkStarted) { Say 'run.json has finished=false; adb-walk-parse.ps1 -RunDir <run folder> still reads it' }
    Exit-Final 1
}
Say ('run folder: ' + $runShown)
if ($script:Mode -eq 'calibrate') { Exit-Final 0 }

$parser = Join-Path $PSScriptRoot 'adb-walk-parse.ps1'
if (-not (Test-Path -LiteralPath $parser)) {
    Say 'the parser adb-walk-parse.ps1 is missing next to this script: the raw files stay in the run folder'
    Exit-Final 1
}
$global:LASTEXITCODE = 0
try { & $parser -RunDir $script:RunDir | Out-Host } catch { Say ('the parser failed: ' + $_.Exception.GetType().Name); Exit-Final 1 }
$code = $LASTEXITCODE
$summary = Join-Path $script:RunDir 'summary.md'
$resultLine = ''
if (Test-Path -LiteralPath $summary) {
    foreach ($l in [System.IO.File]::ReadAllLines($summary)) { if ($l.StartsWith('RESULT: ', [System.StringComparison]::Ordinal)) { $resultLine = Get-Clean $l; break } }
}
if ($resultLine) { Say $resultLine } else { Say 'summary.md has no RESULT line' }
Exit-Final $code
