#!/usr/bin/env node
/* ==== walkauto · B (BY HAND) — runs the REAL scripts/device/adb-walk.ps1 (-Plan / -SelfTest, contract docs/contract-walkauto.md § 3) on
 * PowerShell 7 against the fake adb of scripts/pins-walkauto/fixtures/fake-adb.mjs and prints ok / FAIL per case.
 *
 *   node scripts/pins-walkauto/b-auto-run.mjs [--pwsh pwsh] [--walk <adb-walk.ps1>] [--map <a52s.json>] [--only c1,c5] [--keep]
 *   (--keep: the temp folder stays, for a look at the trace)
 *
 * NEEDS pwsh (PowerShell 7, tested with 7.4.6 on Linux). NOT in the smoke (CI has no PowerShell step): the in-smoke pin is a-auto.mjs (source
 * text). Exit 0 = every case ok, 1 = a FAIL, 2 = no pwsh. Never on Windows PowerShell 5.1, never on a phone. Every run happens in a temp
 * folder (mkdtemp); the repo is never written. The fake replays the two REAL screen reads of the test phone (Galaxy A52s, Android 14,
 * 2026-12-07): fixtures/ui-empty.xml as it is, fixtures/ui-dev.xml with ONLY the text of the log box replaced by two invented lines (the real
 * log text is never committed), a SYNTHETIC Account hub read, and scripted log lines (invented dates, pids 43xx).
 * TEST-TIME ARRANGEMENTS (the only ones): (1) the copy of the walk gets ONE patch: in Test-Probes the System.Drawing bitmap (not on Linux)
 * is replaced by New-TwinBitmap, a reader of the fake's PNG (8-bit RGB, filter 0 rows), and the Initialize-Drawing guard is skipped; the
 * probe decision (Get-ProbeVerdict) and the size check stay the script's own, and the fake's PNG pixels pass the map's home / chat probes;
 * (2) the map of the temp tree has the settle times 0 (coldStartIdleSec, coldStartSettleSec, chatSettleMs, backSettleMs, scrollSettleMs) and
 * tabSettleMs 100; the script's own fixed waits (1500 ms after a row tap, 3 s between empty reads, 3 s in the background) are kept.
 * LIMITS: the fake's screen reads are a model (offsets move by the swipe's dy; the hub is synthetic): it proves the WALK's handling of a
 * read, not the phone's uiautomator; nothing here ran on Windows PowerShell 5.1 or on a phone; the self-test card of a real phone, the
 * real WebView accessibility tree after a scroll and toybox grep -E with the auto pattern are the operator's (the walk sheet's) to prove.
 * Cases (each names its deliberate break, #802: a small mutation in a COPY of adb-walk.ps1, run with --walk <copy> --only <case>, and the
 * keys it turned red when the builder ran it):
 *   c1 selftest     - -SelfTest, v1hints ON: exit 0; results.md exact (two Pass lines with proof and screenshot, the rows line "none",
 *                     RESULT: PASS (2 of 2 cards)); v1hints found by its exact label (a Switch) and tapped twice, each tap at the centre of
 *                     the shown Switch bounds; the row is zero-height at the start, so a chatOlder swipe comes first; every input and every
 *                     dump right after a focus answer "ours"; each dump then focus, the pull to ui-NN.xml, rm -f of the phone file; each
 *                     read deleted at once (no sweep line in walk.log); the state pull = the contract's command whole; the shots and the
 *                     a / b pulls kept, every pulled line passes AUTO_RE; the transfer copy = results.md; the last am commands force-stop
 *                     then am start -W; no unknown command. #46 r1: results.md has 7 lines (the screenshot line before the rows line, also
 *                     once on the console); the hub row is the leaf "How to use Spixi Chats, payments and apps"; every swipe at x = 20 with y /
 *                     ms of the map; no hub / Developer tap above the band (y >= 332 + 150); the auto shot = FOCUS ours, `umask 077; rm -f
 *                     <shot>; screencap -p <shot>`, FOCUS ours (round 3), pull, rm -f, focus; every check PNG is shot-autochk-NN; the transfer folder holds ONLY selftest-auto-results.md; no text
 *                     of the log box in any output but ui-*.xml.  break: Read-AutoDump's finally `if (-not $keep)` -> `if ($keep)` ->
 *                     deletedAtOnce; r1 breaks: the hub prefix ' ' -> '  ' -> hubSubLine (and 10 more); `$lines.Add($script:AutoShotLine)` ->
 *                     `AutoShotLinex` -> resultsExact; the swipe x `+ $script:AutoSwipeInsetPx` -> `+ 0` -> swipeX; the auto screencap without
 *                     `umask 077; ` -> shotRule, shotNames; 'shot-autochk-' -> 'shot-auto-check-' -> shotNames; the dump `umask 077` -> `umask
 *                     022` (refused by the allowlist) -> exit0 and 11 more; '-auto-results.md' -> '.txt' -> transferOnly; a copy of
 *                     shot-auto-*.png into the transfer folder -> transferOnly; walk.log gets the raw read -> noLeak
 *   c2 keepUi       - c1 with -KeepUiRead: one ui-NN.xml per dump, one of them byte-identical to fixtures/ui-dev.xml (the read at the start
 *                     offset); #46 r1: the WARNING line of -KeepUiRead before the pre-flight (console + walk.log) and the count line at the
 *                     end; no log-box text outside ui-*.xml.  break: `$keep = [bool]$KeepUiRead` -> `[bool]$false` -> uiKept, realReadKept;
 *                     r1: `-and $KeepUiRead` -> `-and -not $KeepUiRead` (the WARNING) -> keepWarn
 *   c3 planMg2      - fixtures/walk-mediagate2.plan.json validated and run: PASS (6 of 6); 12 row taps (A-SW-OFF / ON, A-TOUR-OFF-SW / ON),
 *                     none in A-BUILD / A-END-1; the chat trigger (chatRow1), the background trigger (HOME, am start -n), the four count
 *                     polls; transfer copy mediagate2-auto-results.md (and nothing else there); #46 r1: results.md 11 lines; the HOME key
 *                     has its own focus answer (homeOwnFocus); swipe x, band, auto shot, no leak.  break: ContainsKey('background') ->
 *                     ('backgroundx') -> exit0, bgTrigger, ...; r1: Assert-AppFront before the HOME key commented out -> homeOwnFocus
 *   c3b planTop     - the same plan with the Developer page opening at its top (scenario devStart): chatNewer swipes bring each row into
 *                     the box, PASS.  (no break of its own: c1's rule set)
 *   c4 emptyTwice   - the first two reads of each Developer page visit are empty: read again, PASS.  break: AutoReadTries 3 -> 2 -> pass
 *   c5 emptyStays   - every hub read empty: Fail "the screen read stayed empty (3 reads)" after exactly 3 reads, no input after the first
 *                     read, ST-ON Not run, exit 5.  break: AutoReadTries 3 -> 4 -> threeReads, failLine
 *   c6 notOnPage    - a build without the mediaautoword row: Fail "row not on the page: mediaautoword" BEFORE the state pull (no pull a),
 *                     NO tap on the Developer page, A-SW-ON Not run.  break: the page check of Open-AutoDevPage only logs (Stop-AutoCard ->
 *                     Write-WalkLog) -> noPullA
 *   c6b noSwitch    - the label is there, its Switch node is not: the same Fail, no tap.  break: Find-AutoNodes `$SwitchOnly -and` ->
 *                     `$false -and` -> failLine
 *   c7 labelExact   - the s17 row shows a straight apostrophe: Fail "row not on the page: s17", no tap; c7b the real curly label: S17-OFF /
 *                     S17-ON PASS (the row is above the box: scrolled before each tap).  break: the s17 label [char]0x2019 -> 0x0027 -> c7 all
 *   c8 dupRow       - the mediasettings Switch is on the page twice: Fail (ambiguous), no tap.  break: `$m.Count -gt 1` -> `-gt 2` -> ambiguous
 *   c9 disagree     - the app stores no tap: after the proof pull b, Fail with "wanted: <the 2 lines>; logged: <the 2 lines>", the rows line
 *                     "none" (pull b proved them unchanged), A-SW-ON Not run, exit 5.  break: `$tapped -gt 0` -> `-gt 9` -> proofPullB
 *   c9b notProven   - the proof restart after the taps has no pid: the run halts (no input after), the three tapped rows "(start 1, now
 *                     not proven)" in results.md and on the console.  break: 'not proven' -> 'unproven' -> rows
 *   c10 changedStop - A-SW-OFF passes (three rows now 0), V1-OFF fails (no v1hints row): the rows line names the three rows "(start 1, now
 *                     0)" in results.md and on the console.  break: `-or -not (Test-Ordinal $start $now)` -> `-or (Test-Ordinal ...)` -> rowsLine
 *   c11 devOff      - Developer mode off: the ONE stop line (#46 r1: "Developer mode is off (or the app language is not English: the
 *                     script looks for the English texts): ..."; console: the › printed as >), no tap on the hub, no Developer page, the
 *                     rows line "none", exit 5.  break: ADBWALK-AUTOSTOP -> ADBWALK-AUTOFAIL -> stopOnce, inResults
 *   c12 model       - a phone of another model: exit 1 before any input (no input, no uiautomator, no am in the trace).  break: the model
 *                     compare `if ($false -and -not ...)` -> exit1, wrongPhone, noInput
 *   c13 plan        - usage errors (exit 1, one line "adb-walk: ...", NO adb call at all): 28 bad plans (unknown key at the top / in a card,
 *                     unknown row, "0", 2, true, 0.0, an expect that disagrees with rows, a row without its line, a line twice, an unknown
 *                     line, a 2 or a tail in a line, no line, schema 2, bad batch x2, bad / twice id, 0 / 21 cards, 12 lines, duplicate keys
 *                     x2, invalid JSON, more than 64 KB, cards not a list, rows a list) and 9 argument sets (-Plan with -SelfTest /
 *                     -Calibrate / -Flags / -Steps / -Repeats / -SeedIndex / -KillRenderer; -SelfTest -Calibrate; -KeepUiRead alone).
 *                     break: the rows / expect consistency check off -> disagrees. (The duplicate-key check off stays green: the JSON
 *                     reader's Dictionary.Add refuses the second key too.)
 *   c14 foreign     - a dialog of another app takes the focus after the first dump (-KeepUiRead): Fail "foreign window during the screen
 *                     read", no ui-*.xml, no input after the dump.  break: the focus check after the dump off -> failLine, noUiLeft
 *   c15 foreignNode - a node of another package in the read (-KeepUiRead): the read refused ("the screen read was refused (a node of
 *                     another package)"), no ui-*.xml, no input after it (r1 break: 'a node of another package' -> 'another package' -> failLine).
 *                     break: the package check `return @{ Why = ... }` -> `continue` -> exit5, noUiLeft, noInput, ...
 *   c16 crash       - the process is replaced while the Developer page opens: Fail "process changed", no row tap.  break: the pid check of
 *                     Save-AutoPull off -> exit5, failLine, noDevTap, ...
 *   c17 noLine      - the app never writes the mediaword line: Fail "state line missing: mediaword" from pull a, no row tap.  break: the
 *                     missing line of pull a only logged -> noDevTap
 *   c18 endsDiff    - -SelfTest with v1hints OFF at the start: both cards pass, the rows line "v1hints (start 0, now 1)", RESULT FAIL, exit
 *                     not 0.  break: `$diff -ceq 'none'` -> `-cne` -> notZero, resultFail
 *   c19 allowPS     - the real Assert-AdbCommand / Test-ShellAllowed (by AST): 15 shapes accepted today (12 of the first version: the dump, its rm -f, the state pull
 *                     of pid 4301 and 1, the four polls, the pull of the ui file to ui-01 / ui-1234.xml, the old pulls to their old names),
 *                     and 3 of round 1), 45 near misses refused (29 + 16); Get-AutoPullCmd = the contract string.  break: Test-UiPullTarget {2,4} -> {1,4} -> refuses.
 *                     #46 r1: also the dump with umask and rm -f, the auto screencap with umask, a swipe at x = 20 and `umask 077` alone (a piece
 *                     of the split rule: accepted, recorded) accepted; umask 022 / 0077 / 77 / with a tail / && / |, rm -rf, another file, a
 *                     zero-width space refused; Initialize-AutoShapes refuses a shape text with a quote, a dot, a star or a pipe.  r1 breaks:
 *                     '^umask 077\z' -> '^umask [0-7]{3}\z' -> refuses; the fixed-part rule -> '^.+\z' -> shapeLits
 *   c20 hubBare     - the hub row "How to use Spixi" without a sub-line (the exact rule): PASS.  break: Hub dropped from the kept texts ->
 *                     pass, devTap (c1 stays green: the sub-line rule)
 *   c21 devTwo      - two unrelated "Developer" nodes (the row and a header text): Fail ambiguous, NO hub tap.  break: the nesting test
 *                     `if (-not (...))` -> `if ($false -and -not (...))` -> exit5, failLine, noHubTap, ...
 *   c22 dndOff      - zen_mode 0 and an unreadable zen_mode: STOP "Do not disturb is off: ...", exit 1, no input, no results.  break:
 *                     `-cne 'on'` -> `-ceq 'off'` -> unknown.*
 *   c23 safetyWarn  - safeappid and historylock set to 0: the WARNING line after the rows line (results.md + console).  break: historylock
 *                     dropped from $script:AutoSafetyRows -> lines, console
 *   c24 tapFail     - the row tap is delivered and stored, its adb call fails: the row "(start 1, now not proven)".  break: the mark moved
 *                     after the input tap (the old order) -> rows
 *   c25 noScroll    - the Developer page does not move: Fail "row not reachable by scrolling: v1hints" after exactly 2 swipes.  break:
 *                     `$still -ge 2` -> `-ge 3` -> twoSwipes
 *   c26 oldCopy     - an old selftest-auto-results.md and its .tmp are deleted before the pre-flight (a run that stops there leaves none); a
 *                     FOLDER in place of the copy is left alone and the run goes on (round 2: -PathType Leaf; round 4: no row tap, the
 *                     copy WARNING). The STOP path of a FILE whose delete fails has no case: the twin runs as root on Linux, where no file
 *                     can be made undeletable.  break: `-eq 'auto') { Clear-AutoTransfer` -> 'autox' -> gone
 *   c27 planName    - "my plan (Quillon).json" (an invented name) is shown as "(a plan file)", "Plan_s17-v2.json" as it is.  break: the rule -> '^.{1,80}\z' -> hidden
 *   c28 driverStop  - SIGINT (Ctrl+C) at the first row tap: the finally writes results.md (Fail, Not run, the row "not proven", RESULT FAIL)
 *                     and the transfer copy; the lock removed (the exit code after Ctrl+C is the host's: not pinned).  break: the finally's
 *                     `if ($script:AutoStarted)` -> `if ($false)` -> results, rows, ... (c5, c9b, c10, c11, c16 stay green: Invoke-AutoRun
 *                     writes their results itself)
 *   c29 hubBand     - the Developer row inside the box with its top in the band: a swipe first, the tap below the band.  break: the band
 *                     150 -> 0 -> swipedFirst, tapBelowBand, band
 *   c29b hubHeader  - the Developer row behind the header (y 150..300): never tapped there, swiped into the box.  break: the containment
 *                     test `{ return $false }` -> `{ return $true }` -> swipedFirst, tapInBox, noTapAboveBox
 *   c30 offline     - the link lost after the first row tap (every later call exit 1): results.md and the console name the tapped row
 *                     "not proven"; exit 1 with RESTORE FAILED (the stay_on restore fails too).  break: the mark 'not proven' -> 'unproven' -> rows
 *   c31 bandRows    - nativeconfirm (behind the header) and historylock (across the box top) at the default offset: a swipe before the first
 *                     row tap of each card, no tap in the band or above the box (the fake's header takes such a tap), PASS.  break: the
 *                     containment test `{ return $true }` -> pass, fourTaps, noMiss, swipedFirst, band
 *   c13 (#46 r1)    - also a 1-character batch and a 25-character id.  break: the batch rule {2,24} -> {1,24} -> batchOne
 * #46 round 2 (the walk changes; each case with its break):
 *   c1 / c2 / c9b / c19 / c26 (changed) - c1: the auto shot is `umask 077; rm -f <shot>; screencap -p <shot>` (break: the rm -f dropped ->
 *                     shotRule); c2: -KeepUiRead writes keep-ui.txt into its run folder (break: the marker name -> keep-uix.txt -> marker);
 *                     c9b: the Fail line says "logged (pull a, before the tap): ..." (break: `$false -and $res.Tapped ...` -> pullALabel); c19:
 *                     Get-AutoResultText names as "stopped at" the first card that did not pass, a Not run one too, and the provisional
 *                     RESULT line (break: the Not run branch does not set it -> stoppedAt); c26: a FOLDER named <batch>-auto-results.md is
 *                     left alone (Test-Path -PathType Leaf) and the final copy gives the WARNING (break: -PathType Leaf dropped -> folderLeft)
 *   c32 provisional - SIGKILL at the first adb call after the first row tap (no finally): results.md and the copy say RESULT: FAIL (the run
 *                     did not finish: 0 of 2 cards passed so far) and name v1hints "not proven".  break: the provisional writes to
 *                     results-x.md -> results, provisional, rows, ...
 *   c33 finallyOrder - Ctrl+C at the first row tap, then SIGKILL during the stay_on restore of the finally: results.md is the FINAL one.
 *                     break: Write-AutoResults moved after Restore-Phone (the old order) -> final
 *   c34 zeroFar     - the Developer page opens at its bottom: v1hints stays zero height for 3+ swipes while the switches move: PASS.
 *                     break: `if ($node.B -gt $node.T)` -> `if ($true)` (the r1 rule) -> pass
 *   c35 hubNoSpace  - "How to use SpixiChats, payments and apps": the hub is found, PASS.  break: StartsWith(Hub) -> StartsWith(Hub + ' ')
 *   c37 dndMid      - zen_mode 1, 1, 0: ST-OFF passes, ST-ON fails "Do not disturb is off" before any input of its own.  break: the card's
 *                     DND read off (`$false -and`) -> dndFail, stopped, noInput
 *   c38 swipeOutside - the map's chatNewer starts at y 2250, below the hub's box: Fail "the swipe of the map is outside the page box
 *                     (Developer)", no swipe.  break: the y check off -> failLine, noSwipe
 *   c39 oldReads    - the ui-NN.xml of an older hook-auto run folder are deleted; a folder with keep-ui.txt, a sub-folder, an auto-* folder
 *                     (a device run's), a ui-1.xml and another folder are left.  break: the marker test off -> markerKept
 *   c40 floor       - a hub box from y 100 and the Developer row at 260..410: swiped lower first, every tap below y 450.  break: the floor
 *                     450 -> 0 -> swipedFirst, belowFloor, allBelowFloor
 *   c41 freshRead   - the Developer page moves 300 px during pull a: each row tap follows a fresh read and hits its row, PASS.  break:
 *                     `$nodes = $null` after pull a commented out -> pass, rightRows
 * Reader P, round 2:
 *   c42 safetyNotProven - historylock tapped, its proof restart not proven: the WARNING line names it (results.md, console).  break:
 *                     'not proven' -> 'not provenx' in Get-AutoSafetyLine -> warn
 *   c19 transferBase - Write-AutoResults of a device run (by AST): the copy in <above the repo>/Claude outputs/_transfer when that folder
 *                     exists; without it no copy and the note line.  break: `if ($false -and -not $tr.BaseOk)` -> transferBase
 *   c43 shotUnverified - a foreign window right after the ST-OFF screencap; a failed pull with a partial file: "screenshot: none", no PNG.
 *                     breaks: the finally `if (-not $verified)` -> `if ($false)` -> noFile; the foreign branch `return ''` -> `$verified =
 *                     $true` -> foreign.none, foreign.noFile
 *   c3c memleanAtStart - the memlean line right after each cold start: the mediagate2 plan still passes.  break (generic: no code site
 *                     waits for the HOME key's line): `$tapped -gt 0` -> `-gt 99` (no proof pull b) -> pass, offProof
 *   c1 / c2 / c3 noLeak - the leak list also holds the hub sub-lines, the version row text and the invented nickname of the hub card.
 * #46 round 3 (each with its break):
 *   c1 (changed)    - the auto shot has a focus answer right after the screencap (shotRule).  break: that check removed -> c43 noPull
 *   c19 (changed)   - Write-AutoProvisional of a device run without a sibling Claude outputs makes no such folder.  break: `if ($tr.BaseOk)`
 *                     -> `if ($true)` -> transferBase
 *   c30 (changed)   - the RESTORE FAILED line is the last line of results.md and of the copy, once.  break: the line's condition off -> restoreLine
 *   c39 (changed)   - old shot-autochk-NN.png are swept in every folder of the kind; a link named like a run folder keeps its target's files.
 *                     breaks: the folder LinkType skip off -> linkKept; the check-picture pattern -> shot-autochkx -> chkSwept
 *   c43 (changed)   - a foreign window right after the screencap: NO pull of the shot.  break: the focus check after the screencap off -> noPull
 *   c45 swipeInBand - chatOlder y1 = 470 (round 4: in the band, below the floor): Fail "the swipe of the map is outside the page box (v1hints)", no such swipe.  break: `$y -lt $top`
 *                     -> `$y -lt 0` -> failLine, noOlder
 *   c46 focusBeforeRowTap - a foreign window at the focus check right before a row tap: Fail, no tap, the rows line "none".  break: the old
 *                     state not put back -> rowsNone, pullALabel
 *   c47 resultsUnwritable - a folder results.md in the run folder: the card fails with NO tap; the copy and the console get the results.
 *                     breaks: the provisional result ignored -> noDevTap, failCons, ...; the copy only after a written run-folder file -> copy
 *   c48 passProvisional - SIGKILL at the second card's zen read: the provisional results.md has ST-OFF as passed.  break: the provisional
 *                     write after a Pass removed -> pass1, prov
 *   c37b dndReadFail - the second card's zen read fails: "the Do not disturb state could not be read".  break: the read-fail reason ->
 *                     "Do not disturb is off" -> reason
 *   c49 otherWebView - a "Developer" leaf in a second WebView of the dump: the hub row is tapped, PASS.  break: the entry search unscoped
 *                     (-Scope $null) -> pass, hubRowTapped
 * #46 round 4 (each with its break):
 *   c19 (changed)   - provRetry: Write-AutoProvisional with a Write-AutoFile that fails the first try of each path: $true after two tries per
 *                     path.  break: the run-file retry removed -> provRetry
 *   c21 (changed)   - the second "Developer" node is a clickable Button in the header (a TextView is no entry since round 4)
 *   c26 (changed)   - the old .tmp of the copy is deleted too (break: the .tmp left out of the list -> tmpGone); a folder in place of the copy:
 *                     the self-test taps nothing (break: `$ok = ($ok -and $copyOk)` -> `$ok = $ok` -> noTap)
 *   c50 hubTwoWebViews - hub markers in two WebViews (the other first): Fail "the Account hub is ambiguous", no tap.  break: `-gt 1` ->
 *                     `-gt 9` in Get-AutoWvOf -> failLine, noHubTap, ...
 *   c51 hubDevText  - the hub's "Developer" node is a TextView: the STOP line, no tap.  break: the Button filter -> `if ($true)` -> stop, noHubTap
 *   c52 devTwoCards - the card title in two WebViews: Fail "the Developer page is ambiguous", no row tap.  break: the same `-gt 9` -> failLine
 *   c53 putBackOnDisk - killed right after a failed focus check before a row tap: results.md names no row.  break: the provisional write
 *                     after the put-back removed -> rowsNone
 *   c54 noFinalText - neither results.md nor the copy writable: exit 1.  break: the exit-1 line off -> exit1
 *   c45 (changed)   - y1 = 470: the band refuses it, not only the floor.  break: `[Math]::Max(` -> `[Math]::Min(` in Get-AutoSwipeText -> failLine
 *   c39 (changed)   - a FILE link ui-02.xml in an old run folder: the link and its target stay.  break: the file LinkType skip off -> fileLinkKept
 *   c55 swipeFloor  - a hub box from y 100 and the map's chatOlder y1 = 300 (below the band, above the floor): Fail, no such swipe.  break:
 *                     `, $script:AutoTapFloorPx)` -> `, 0)` in Get-AutoSwipeText -> failLine, noSwipe
 *   c56 pageBoxScope - another WebView with a larger scroller, the Developer row at y 400: swiped first, tapped below the band.  break: the
 *                     scope test of Get-AutoPageBox off (`$false -and`) -> swipedFirst, tapBelowBand
 *   c57 killInTap   - SIGKILL while the fake serves the row's input tap: results.md names the row "not proven".  break: the provisional
 *                     write before the tap off (`$false -and -not (Write-AutoProvisional)`) -> rows
 * Deliberate breaks: the builder's report lists each mutation with its red line. */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync, existsSync, readdirSync, chmodSync, statSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AUTO_RE, POLLS, DUMP, RM_UI, PHONE_UI, PHONE_SHOT, SHOT_AUTO, SHOT_OLD, SHOT_LINE, safetyLine, DND_STOP, BAND, FLOOR, SWIPE_INSET, provisional, autoPullCmd, NAV } from './fixtures/contract.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const tree = resolve(here, '..', '..');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const PWSH = opt('--pwsh', 'pwsh');
const WALK = resolve(opt('--walk', join(tree, 'scripts/device/adb-walk.ps1')));
const MAP = resolve(opt('--map', join(tree, 'scripts/device/a52s.json')));
const ONLY = opt('--only', '').split(',').filter(Boolean);
const want = (k) => ONLY.length === 0 || ONLY.includes(k);
const FIX = join(here, 'fixtures');
const PKG = 'com.ixilabs.spixi.dev';

const probe = spawnSync(PWSH, ['-NoProfile', '-NonInteractive', '-Command', '$PSVersionTable.PSVersion.ToString()'], { encoding: 'utf8' });
if (probe.error || probe.status !== 0) { console.log('b-auto-run: this tool NEEDS pwsh; "' + PWSH + '" did not run. Pass --pwsh <path>.'); process.exit(2); }
console.log('pwsh ' + probe.stdout.trim() + ' · walk ' + WALK + ' · map ' + MAP);
const work = mkdtempSync(join(tmpdir(), 'walkauto-b-'));
if (argv.includes('--keep')) console.log('work folder kept: ' + work);
else process.on('exit', () => { try { rmSync(work, { recursive: true, force: true }); } catch { /* by hand tool */ } });

const results = [];
const ok = (name, cond, detail) => { results.push([name, !!cond]); console.log((cond ? '  ok   ' : '  FAIL ') + name + (cond ? '' : ' — ' + detail)); };
const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
const pw = (args, env = {}, cwd = work) => { const r = spawnSync(PWSH, ['-NoProfile', '-NonInteractive', ...args], { encoding: 'utf8', cwd, env: { ...process.env, ...env }, timeout: 900000, maxBuffer: 64 * 1024 * 1024 }); return { code: r.status, out: (r.stdout || '') + (r.stderr || '') }; };
const AUTORE = new RegExp(AUTO_RE);

/* ───────────── the temp tree */
const TWIN_BMP = String.raw`function New-TwinBitmap([byte[]]$Bytes) {
    # b-auto-run TEST PATCH: a reader of the fake's PNG (8-bit RGB or RGBA, filter 0 rows) in place of System.Drawing, which Linux lacks.
    $p = 8; $w = 0; $ct = 2
    $idat = New-Object System.IO.MemoryStream
    while ($p + 8 -le $Bytes.Length) {
        $len = ([int]$Bytes[$p] * 16777216) + ([int]$Bytes[$p + 1] * 65536) + ([int]$Bytes[$p + 2] * 256) + [int]$Bytes[$p + 3]
        $type = [System.Text.Encoding]::ASCII.GetString($Bytes, $p + 4, 4)
        if ($type -ceq 'IHDR') { $w = ([int]$Bytes[$p + 8] * 16777216) + ([int]$Bytes[$p + 9] * 65536) + ([int]$Bytes[$p + 10] * 256) + [int]$Bytes[$p + 11]; $ct = [int]$Bytes[$p + 17] }
        elseif ($type -ceq 'IDAT') { $idat.Write($Bytes, $p + 8, $len) }
        $p += 12 + $len
    }
    $idat.Position = 0
    $z = New-Object System.IO.Compression.ZLibStream($idat, [System.IO.Compression.CompressionMode]::Decompress)
    $raw = New-Object System.IO.MemoryStream
    $z.CopyTo($raw); $z.Dispose()
    $bpp = 3; if ($ct -eq 6) { $bpp = 4 }
    $o = [pscustomobject]@{ Px = $raw.ToArray(); Row = (1 + $w * $bpp); Bpp = $bpp }
    $o | Add-Member -MemberType ScriptMethod -Name GetPixel -Value { param($x, $y) $i = $y * $this.Row; if ($this.Px[$i] -ne 0) { throw 'twin: filter' }; $i += 1 + $x * $this.Bpp; return [pscustomobject]@{ R = $this.Px[$i]; G = $this.Px[$i + 1]; B = $this.Px[$i + 2] } }
    $o | Add-Member -MemberType ScriptMethod -Name Dispose -Value { }
    return $o
}

`;
function patchWalk(text) {
  const g = "if (-not (Initialize-Drawing)) { $o.Note = 'cannot read PNG'; return $o }";
  const b = '$bmp = New-Object System.Drawing.Bitmap($ms)';
  const f = 'function Test-Probes(';
  if (text.split(g).length !== 2 || text.split(b).length !== 2 || text.split(f).length !== 2) throw new Error('Test-Probes not found once in the walk copy');
  return text.replace(g, "if ($false) { $o.Note = 'cannot read PNG'; return $o }").replace(b, '$bmp = New-TwinBitmap $bytes').replace(f, TWIN_BMP + f);
}
const ZERO = ['coldStartIdleSec', 'coldStartSettleSec', 'chatSettleMs', 'backSettleMs', 'scrollSettleMs'];
function fakeRun(scenario, args, plan = null, o = {}) {
  const root = mkdtempSync(join(work, 'tree-'));
  mkdirSync(join(root, 'scripts', 'device'), { recursive: true });
  writeFileSync(join(root, 'scripts', 'device', 'adb-walk.ps1'), patchWalk(readFileSync(WALK, 'utf8')));
  const map = JSON.parse(readFileSync(MAP, 'utf8'));
  for (const k of ZERO) map.timing[k] = 0;
  map.timing.tabSettleMs = 100;
  if (o.mapEdit) o.mapEdit(map);
  const mapPath = join(root, 'scripts', 'device', 'a52s.json');
  writeFileSync(mapPath, JSON.stringify(map, null, 2));
  const fk = join(root, 'fake-adb');
  writeFileSync(fk, '#!/bin/sh\nexec "' + process.execPath + '" "' + join(FIX, 'fake-adb.mjs') + '" "$@"\n'); chmodSync(fk, 0o755);
  const trace = join(root, 'trace.jsonl'); writeFileSync(trace, '');
  const phoneDir = join(root, 'phone'); mkdirSync(phoneDir);
  let planArgs = [];
  if (plan !== null) { const pp = join(root, o.planName || 'plan.json'); writeFileSync(pp, typeof plan === 'string' ? plan : JSON.stringify(plan)); planArgs = ['-Plan', pp]; }
  if (o.pre) o.pre(root);
  const outRoot0 = join(root, 'Claude outputs', 'adbwalk');
  const before = new Set(existsSync(outRoot0) ? readdirSync(outRoot0) : []);
  const env = { ADBWALK_ADB: fk, FAKEADB_SCENARIO: join(FIX, scenario), FAKEADB_STATE: join(root, 'state.json'), FAKEADB_TRACE: trace, FAKEADB_PHONE: join(phoneDir, 'p'), FAKEADB_MAP: mapPath };
  const r = pw(['-File', join(root, 'scripts', 'device', 'adb-walk.ps1'), ...planArgs, ...args], env, root);
  const tr = readFileSync(trace, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((x) => (x[0] === '-s' ? x.slice(2) : x));   // the serial dropped
  const outRoot = join(root, 'Claude outputs', 'adbwalk');
  const runs = existsSync(outRoot) ? readdirSync(outRoot).filter((n) => n.startsWith('hook-') && !before.has(n)) : [];
  const dir = runs.length === 1 ? join(outRoot, runs[0]) : null;
  const rd = (f) => (dir && existsSync(join(dir, f)) && statSync(join(dir, f)).isFile() ? readFileSync(join(dir, f), 'utf8') : '');
  const tdir = join(outRoot, '_transfer-hook');
  return {
    code: r.code, out: r.out, cons: r.out.split(/\r?\n/), tr, dir, runName: runs[0] || '', files: dir ? readdirSync(dir).sort() : [], res: rd('results.md'), walkLog: rd('walk.log'),
    transfer: existsSync(tdir) ? Object.fromEntries(readdirSync(tdir).map((f) => [f, statSync(join(tdir, f)).isFile() ? readFileSync(join(tdir, f), 'utf8') : '<a folder>'])) : {},
    phoneLeft: readdirSync(phoneDir).filter((f) => !f.includes('-png-')), unknown: tr.filter((x) => x[0] === 'UNKNOWN'), root, rd,
  };
}
const shells = (X) => X.tr.filter((x) => x[0] === 'shell').map((x) => x[1]);
const isInput = (c) => /^(date \+%m-%dT%H:%M:%S\.%N; )?input (tap|swipe|keyevent [34]$)/.test(c);
const resLines = (X) => X.res.split(/\r?\n/).filter(Boolean);
const taps = (X, at) => X.tr.filter((x) => x[0] === 'TAP' && (!at || x[1] === at));
const rowTaps = (X) => X.tr.filter((x) => x[0] === 'TAP' && x[1] === 'dev' && x.length === 4).map((x) => x[2].replace('switch:', ''));
// Every input (tap, swipe, BACK) and every dump comes right after a FOCUS "ours" (no other row of the trace between).
const focusRule = (X) => X.tr.every((x, i) => { const c = x[0] === 'shell' ? x[1] : null; if (!c || !(isInput(c) || c === DUMP)) return true; const p = X.tr[i - 1]; return !!p && p[0] === 'FOCUS' && p[1] === 'ours'; });
// Each dump: then FOCUS (its command dropped), the pull of the phone file to <run>/ui-NN.xml, then rm -f of it (nothing else between).
const FOCUS_CMD = 'dumpsys window | grep -e mCurrentFocus=';
const readRule = (X) => { const t = X.tr.filter((x) => x[0] !== 'READ' && !(x[0] === 'shell' && x[1] === FOCUS_CMD)); return t.every((x, i) => { if (!(x[0] === 'shell' && x[1] === DUMP)) return true; const n = t.slice(i + 1, i + 4); return n.length === 3 && n[0][0] === 'FOCUS' && n[1][0] === 'pull' && n[1][1] === PHONE_UI && /[\\/]ui-[0-9]{2,4}\.xml$/.test(n[1][2]) && n[2][0] === 'shell' && n[2][1] === RM_UI; }); };
const lastAm = (X) => { const s = shells(X); const am = s.map((c, i) => [c, i]).filter(([c]) => /^am (force-stop|start)/.test(c)); const l = am.slice(-2).map(([c]) => c); const iL = am.length ? am[am.length - 1][1] : -1; return l.length === 2 && l[0] === 'am force-stop ' + PKG && /^am start -W -n com\.ixilabs\.spixi\.dev\//.test(l[1]) && !s.slice(iL + 1).some(isInput); };
const pullsOk = (X) => X.files.filter((f) => /^android-walk-auto-.*\.txt$/.test(f)).every((f) => X.rd(f).split('\n').filter(Boolean).every((l) => AUTORE.test(l)));
const autoPulls = (X) => shells(X).filter((c) => c.startsWith('logcat -d --pid='));
const pullCmdOk = (X) => autoPulls(X).length > 0 && autoPulls(X).every((c) => { const m = /^logcat -d --pid=([0-9]+) /.exec(c); return !!m && c === autoPullCmd(m[1]); });
const uiLeft = (X) => X.files.filter((f) => /^ui-/.test(f));
const consLine = (X, l) => X.cons.filter((x) => x.trim() === l).length;
const detail = (X) => '\n   exit=' + X.code + ' files=' + JSON.stringify(X.files) + '\n   results.md:\n' + X.res.split('\n').map((l) => '     ' + l).join('\n') + '\n   console tail:\n' + X.cons.slice(-14).map((l) => '     ' + l).join('\n') + (X.unknown.length ? '\n   unknown: ' + JSON.stringify(X.unknown.slice(0, 3)) : '');
const plan = (f) => readFileSync(join(FIX, f), 'utf8');
const MAPJ = JSON.parse(readFileSync(MAP, 'utf8'));
// Every auto swipe: x1 = x2 = the page box left (0 on the fake's hub and Developer page) + 20, y1 / y2 / ms of the map's chatOlder or chatNewer.
const swipeRule = (X) => { const sw = shells(X).filter((c) => /^input swipe /.test(c)); return sw.length > 0 && sw.every((c) => { const v = c.split(' ').slice(2).map(Number); return v[0] === SWIPE_INSET && v[2] === SWIPE_INSET && ['chatOlder', 'chatNewer'].some((k) => { const s = MAPJ.swipes[k]; return v[1] === s.y1 && v[3] === s.y2 && v[4] === s.ms; }); }); };
// The tap points with the screen the fake was on and what it hit.
const tapPts = (X) => { const o = []; X.tr.forEach((x, i) => { if (x[0] !== 'shell') return; const m = /^input tap ([0-9]+) ([0-9]+)$/.exec(x[1]); if (!m) return; const r = X.tr.slice(i + 1).find((y) => y[0] === 'TAP'); o.push({ x: +m[1], y: +m[2], at: r ? r[1] : '', hit: r ? r[2] : '' }); }); return o; };
// No tap on the hub or the Developer page above the band: the box top of both pages is y 332, the band 150 px below it.
const bandRule = (X) => tapPts(X).filter((q) => q.at === 'hub' || q.at === 'dev').every((q) => q.y >= 332 + BAND);
// The auto screenshot: FOCUS ours, `umask 077; rm -f <shot>; screencap -p <shot>`, the focus again (ours), the pull to shot-auto-<id>.png,
// rm -f of the phone file, the focus again.
const shotRule = (X) => { const t = X.tr.filter((x) => x[0] !== 'READ'); const idx = t.map((x, i) => [x, i]).filter(([x]) => x[0] === 'shell' && x[1] === SHOT_AUTO).map(([, i]) => i);
  return idx.length > 0 && idx.every((i) => { const q = t[i - 1], n = t.slice(i + 1, i + 7); return !!q && q[0] === 'FOCUS' && q[1] === 'ours' && n.length === 6 && n[0][0] === 'shell' && n[0][1] === FOCUS_CMD && n[1][0] === 'FOCUS' && n[1][1] === 'ours'
    && n[2][0] === 'pull' && n[2][1] === PHONE_SHOT && /[\\/]shot-auto-[a-z0-9-]+\.png$/.test(n[2][2]) && n[3][0] === 'shell' && n[3][1] === 'rm -f ' + PHONE_SHOT && n[4][0] === 'shell' && n[4][1] === FOCUS_CMD && n[5][0] === 'FOCUS'; }); };
// Every pull of the phone shot: a check PNG shot-autochk-NN.png (the old screencap) or the card's shot-auto-<id>.png (the umask screencap).
const shotNames = (X) => { const sh = X.tr.filter((x) => x[0] === 'shell' && (x[1] === SHOT_AUTO || x[1] === SHOT_OLD)).map((x) => x[1]); const pu = X.tr.filter((x) => x[0] === 'pull' && x[1] === PHONE_SHOT).map((x) => x[2].split(/[\\/]/).pop());
  return pu.length === sh.length && pu.length > 0 && pu.every((f, k) => (sh[k] === SHOT_OLD ? /^shot-autochk-[0-9]{2,4}\.png$/ : /^shot-auto-[a-z][a-z0-9-]*\.png$/).test(f)) && pu.some((f) => f.startsWith('shot-autochk-')); };
// P-F1: the transfer folder holds ONLY <batch>-auto-results.md.
const transferOnly = (X, batch) => JSON.stringify(Object.keys(X.transfer)) === JSON.stringify([batch + '-auto-results.md']);
// P1-5: no text of the Developer page's log box or of its other page text leaves through any output but a kept ui-*.xml: every other
// file of the run folder (not the PNGs), the transfer copy and the console.
// Also the hub's sub-lines, its version row text and the invented nickname of the fake's account card (P round 2).
const LEAK = ['invented line', 'The Spixi log on this device', 'Wait for the chat to paint', 'Chats, payments and apps', 'Links and legal', 'Read receipts, typing', 'Version 0.9.30-fake', 'Fakenick Zeta'];
const leaked = (X) => { const texts = [X.out, ...Object.values(X.transfer), ...X.files.filter((f) => !/^ui-.*\.xml$/.test(f) && !/\.png$/.test(f)).map((f) => X.rd(f))]; return LEAK.filter((w) => texts.some((s) => s.includes(w))); };
const noLeak = (X) => leaked(X).length === 0;

/* ───────────── c1 / c2 the self-test */
const ST = (X, keep) => {
  const L = resLines(X);
  const tapsV1 = X.tr.filter((x) => x[0] === 'TAP' && x[1] === 'dev');
  const firstTap = X.tr.findIndex((x) => x[0] === 'TAP' && x[1] === 'dev');
  const centre = tapsV1.every((x) => { const i = X.tr.indexOf(x); const sh = X.tr.slice(0, i).reverse().find((y) => y[0] === 'shell' && /input tap/.test(y[1])); const m = sh && /input tap ([0-9]+) ([0-9]+)$/.exec(sh[1]); const b = x[3]; return !!m && !!b && Math.abs(Number(m[1]) - (b[0] + b[2]) / 2) <= 0.5 && Math.abs(Number(m[2]) - (b[1] + b[3]) / 2) <= 0.5; });
  return {
    exit0: X.code === 0,
    resultsExact: L.length === 7 && L[0] === '# Automatic cards — selftest' && L[1] === 'Run: ' + X.runName + ' · plan: the built-in self-test · 2 cards'
      && L[2] === '- ST-OFF: Pass · proof: [FLAGS] v1hints=0 · screenshot: shot-auto-st-off.png' && L[3] === '- ST-ON: Pass · proof: [FLAGS] v1hints=1 · screenshot: shot-auto-st-on.png'
      && L[4] === SHOT_LINE && L[5] === 'Rows that now differ from the start: none' && L[6] === 'RESULT: PASS (2 of 2 cards)',
    shotLineConsole: consLine(X, SHOT_LINE) === 1,
    swipeX: swipeRule(X), band: bandRule(X), shotRule: shotRule(X), shotNames: shotNames(X), transferOnly: transferOnly(X, 'selftest'),
    hubSubLine: X.tr.some((x) => x[0] === 'READ' && x[1] === 'hub' && x[2] === 'full') && taps(X, 'hub').some((x) => x[2] === 'developer'),
    noLeak: noLeak(X),
    twoRowTaps: JSON.stringify(rowTaps(X)) === JSON.stringify(['v1hints', 'v1hints']) && tapsV1.length === 2,
    tapAtCentre: centre,
    scrolledFirst: firstTap > 0 && X.tr.slice(0, firstTap).some((x) => x[0] === 'SCROLL' && x[1] === 'dev' && x[2] < 0),
    focusRule: focusRule(X),
    readRule: readRule(X),
    pullCmd: pullCmdOk(X),
    noUiLeft: keep || uiLeft(X).length === 0,
    deletedAtOnce: keep || !/sweep: ui-[0-9]{2,4}\.xml deleted/.test(X.walkLog),
    kept: ['shot-auto-st-off.png', 'shot-auto-st-on.png', 'android-walk-auto-st-off-a.txt', 'android-walk-auto-st-on-a.txt', 'android-walk-auto-st-on-b.txt', 'android-walk-auto-st-off-b.txt', 'results.md', 'walk.log'].every((f) => X.files.includes(f)),
    pulledLines: pullsOk(X) && /\[FLAGS\] v1hints=0$/m.test(X.rd('android-walk-auto-st-off-b.txt')) && /\[FLAGS\] v1hints=1$/m.test(X.rd('android-walk-auto-st-on-b.txt')),
    transfer: X.transfer['selftest-auto-results.md'] === X.res,
    console: consLine(X, '[auto ST-OFF] Pass') === 1 && consLine(X, '[auto ST-ON] Pass') === 1 && consLine(X, 'RESULT: PASS (2 of 2 cards)') === 1 && X.cons.some((l) => /^results: Claude outputs[\\/](adbwalk[\\/]_transfer-hook|_transfer)[\\/]selftest-auto-results\.md$/.test(l.trim())),
    lastAm: lastAm(X),
    noUnknown: X.unknown.length === 0,
    phoneClean: !X.phoneLeft.includes('p-ui.xml'),
  };
};
let C1 = null;
if (want('c1')) { const X = fakeRun('scenario-default.json', ['-SelfTest']); C1 = X; const t = ST(X, false); ok('c1 selftest (v1hints ON: PASS, 2 row taps at the Switch centre after a scroll, focus and read rules, no ui file left)', F(t).length === 0, JSON.stringify(F(t)) + ' leaked=' + JSON.stringify(leaked(X)) + detail(X)); }
if (want('c2')) {
  const X = fakeRun('scenario-default.json', ['-SelfTest', '-KeepUiRead']);
  const t = ST(X, true);
  const ui = uiLeft(X), dumps = shells(X).filter((c) => c === DUMP).length;
  const real = readFileSync(join(FIX, 'ui-dev.xml'));
  t.uiKept = ui.length === dumps && dumps > 0 && ui.every((f) => /^ui-[0-9]{2,4}\.xml$/.test(f));
  t.realReadKept = ui.some((f) => readFileSync(join(X.dir, f)).equals(real));
  const KW = 'WARNING: -KeepUiRead: the raw screen reads ui-NN.xml hold the page text (the Account hub data, the app log) and stay in the run folder';
  t.keepWarn = consLine(X, KW) === 1 && X.walkLog.includes(KW) && X.cons.findIndex((l) => l.trim() === KW) < X.cons.findIndex((l) => l.trim().startsWith('pre-flight'));
  t.keepCount = consLine(X, '-KeepUiRead: ' + dumps + ' raw screen reads kept in the run folder (ui-NN.xml)') === 1;
  t.noLeak = noLeak(X);
  t.marker = X.files.includes('keep-ui.txt');
  ok('c2 keepUi (-KeepUiRead: one ui-NN.xml per dump, the read at the start offset = fixtures/ui-dev.xml byte for byte)', F(t).length === 0, JSON.stringify(F(t)) + ' ui=' + ui.length + ' dumps=' + dumps + detail(X));
}

/* ───────────── c3 the mediagate2 plan */
if (want('c3')) {
  const X = fakeRun('scenario-default.json', [], plan('walk-mediagate2.plan.json'));
  const L = resLines(X), s = shells(X);
  const ids = ['A-BUILD', 'A-SW-OFF', 'A-SW-ON', 'A-TOUR-OFF-SW', 'A-TOUR-ON-SW', 'A-END-1'];
  const t = {
    exit0: X.code === 0,
    head: L[0] === '# Automatic cards — mediagate2' && L[1] === 'Run: ' + X.runName + ' · plan: plan.json · 6 cards',
    passLines: ids.every((id, k) => (L[2 + k] || '').startsWith('- ' + id + ': Pass · proof: ') && L[2 + k].endsWith(' · screenshot: shot-auto-' + id.toLowerCase() + '.png')),
    proofs: (L[2] || '').includes('[FLAGS] mediagate autoword=1; [FLAGS] mediaword settings=1 resend=1; [P1] flags memlean memcollect=1 cachetrim=1 invskipblock=1') && (L[3] || '').includes('[FLAGS] mediagate autoword=0; [FLAGS] mediaword settings=0 resend=0'),
    tail: L[8] === SHOT_LINE && L[9] === 'Rows that now differ from the start: none' && L[10] === 'RESULT: PASS (6 of 6 cards)' && L.length === 11,
    swipeX: swipeRule(X), band: bandRule(X), shotRule: shotRule(X), transferOnly: transferOnly(X, 'mediagate2'),
    homeAfterFocus: s.includes('input keyevent 3') && focusRule(X), noLeak: noLeak(X),
    // The HOME key has its OWN focus answer: the focus query right before it follows another focus answer (the home check's), not a command.
    homeOwnFocus: (() => { const ix = X.tr.map((x, i) => [x, i]).filter(([x]) => x[0] === 'shell' && x[1] === 'input keyevent 3').map(([, i]) => i); return ix.length > 0 && ix.every((i) => X.tr[i - 1][0] === 'FOCUS' && X.tr[i - 1][1] === 'ours' && X.tr[i - 2][0] === 'shell' && X.tr[i - 2][1] === FOCUS_CMD && X.tr[i - 3][0] === 'FOCUS'); })(),
    rowTaps: JSON.stringify(rowTaps(X)) === JSON.stringify(['mediaautoword', 'mediasettings', 'mediaresend', 'mediaautoword', 'mediasettings', 'mediaresend', 'memcollect', 'cachetrim', 'invskipblock', 'memcollect', 'cachetrim', 'invskipblock']),
    chatTrigger: taps(X, 'home').some((x) => x[2] === 'chatRow1'),
    bgTrigger: s.includes('input keyevent 3') && s.includes('am start -n ' + PKG + '/crc64e0b33a801f5f9986.MainActivity'),
    polls: Object.values(POLLS).every((p) => s.includes(p)),
    focusRule: focusRule(X), readRule: readRule(X), pullCmd: pullCmdOk(X), pulledLines: pullsOk(X),
    noUiLeft: uiLeft(X).length === 0, transfer: X.transfer['mediagate2-auto-results.md'] === X.res, lastAm: lastAm(X), noUnknown: X.unknown.length === 0,
  };
  ok('c3 planMg2 (the mediagate2 plan: PASS 6 of 6, 12 row taps, chat / background / account triggers, the four polls)', F(t).length === 0, JSON.stringify(F(t)) + ' taps=' + JSON.stringify(rowTaps(X)) + detail(X));
}

if (want('c3b')) {
  // The Developer page opens at its TOP (as a fresh page does on the phone): every row of the plan is below the box first.
  const X = fakeRun('scenario-devtop.json', [], plan('walk-mediagate2.plan.json'));
  const t = { pass: X.code === 0 && resLines(X).includes('RESULT: PASS (6 of 6 cards)'), rowTaps: rowTaps(X).length === 12, newer: X.tr.some((x) => x[0] === 'SCROLL' && x[1] === 'dev' && x[2] > -2582),
    startTop: X.tr.some((x) => x[0] === 'READ' && x[1] === 'dev' && x[3] === -2582), focusRule: focusRule(X), noUnknown: X.unknown.length === 0 };
  ok('c3b planTop (the mediagate2 plan with the Developer page opening at its top: the rows scrolled up into the box with chatNewer, PASS)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}

/* ───────────── c4 / c5 empty reads */
if (want('c4')) {
  const X = fakeRun('scenario-empty2.json', ['-SelfTest']);
  const reads = X.tr.filter((x) => x[0] === 'READ' && x[1] === 'dev').map((x) => x[2]);
  const t = { pass: X.code === 0 && resLines(X).includes('RESULT: PASS (2 of 2 cards)'), emptyThenFull: reads.filter((r) => r === 'empty').length === 4 && /^(empty,empty,full(,full)*,?)+$/.test(reads.join(',') + ','), noUiLeft: uiLeft(X).length === 0 };
  ok('c4 emptyTwice (two empty reads per Developer page visit are read again; PASS)', F(t).length === 0, JSON.stringify(F(t)) + ' reads=' + reads.join(',') + detail(X));
}
const failCase = (key, label, scenario, args, planText, idFail, reason, more = () => ({})) => {
  if (!want(key)) return;
  const X = fakeRun(scenario, args, planText);
  const L = resLines(X);
  const fl = L.find((l) => l.startsWith('- ' + idFail + ': ')) || '';
  const t = {
    exit5: X.code === 5,
    failLine: fl.startsWith('- ' + idFail + ': Fail · ' + reason),
    consoleFail: X.cons.some((l) => l.trim() === '[auto ' + idFail + '] Fail - ' + reason || l.trim().startsWith('[auto ' + idFail + '] Fail - ' + reason)),
    resultFail: L.some((l) => /^RESULT: FAIL \([0-9]+ of [0-9]+ cards passed; stopped at /.test(l) && l.endsWith('stopped at ' + idFail + ')')),
    laterNotRun: (() => { const i = L.indexOf(fl); return L.slice(i + 1).filter((l) => /^- [A-Z]/.test(l)).every((l) => / Not run$/.test(l)); })(),
    noUiLeft: uiLeft(X).length === 0, lastAm: lastAm(X), noUnknown: X.unknown.length === 0,
    ...more(X, L),
  };
  ok(key + ' ' + label, F(t).length === 0, JSON.stringify(F(t)) + detail(X));
  return X;
};
const noInputAfter = (X, pred) => { const i = X.tr.findIndex(pred); const s = X.tr.slice(i + 1); const iAm = s.findIndex((x) => x[0] === 'shell' && x[1] === 'am force-stop ' + PKG); return i >= 0 && !s.slice(0, iAm < 0 ? s.length : iAm).some((x) => x[0] === 'shell' && isInput(x[1])); };
failCase('c5', 'emptyStays (every hub read empty: Fail after exactly 3 reads, no input after the first read)', 'scenario-emptyhub.json', ['-SelfTest'], null, 'ST-OFF', 'the screen read stayed empty (3 reads)',
  (X) => ({ threeReads: X.tr.filter((x) => x[0] === 'READ').length === 3, noInput: noInputAfter(X, (x) => x[0] === 'READ'), noDevPage: !X.tr.some((x) => x[0] === 'READ' && x[1] === 'dev') }));
failCase('c6', 'notOnPage (no mediaautoword row: Fail, NO tap on the Developer page, A-SW-ON Not run)', 'scenario-droprow.json', [], plan('plan-two.json'), 'A-SW-OFF', 'row not on the page: mediaautoword',
  (X, L) => ({ noDevTap: taps(X, 'dev').length === 0, noPullA: autoPulls(X).length === 0 && !X.files.includes('android-walk-auto-a-sw-off-a.txt'), rowsNone: L.includes('Rows that now differ from the start: none') }));
failCase('c6b', 'noSwitch (the mediaautoword label is there but not its Switch node: Fail, NO tap on the Developer page)', 'scenario-noswitch.json', [], plan('plan-two.json'), 'A-SW-OFF', 'row not on the page: mediaautoword',
  (X) => ({ noDevTap: taps(X, 'dev').length === 0, noPullA: autoPulls(X).length === 0 }));
failCase('c7', 'labelExact (a straight apostrophe in the s17 label: Fail, no tap on the page)', 'scenario-label.json', [], plan('plan-s17.json'), 'S17-OFF', 'row not on the page: s17', (X) => ({ noDevTap: taps(X, 'dev').length === 0 }));
if (want('c7b')) {
  const X = fakeRun('scenario-default.json', [], plan('plan-s17.json'));
  const t = { pass: X.code === 0 && resLines(X).includes('RESULT: PASS (2 of 2 cards)'), twoTaps: JSON.stringify(rowTaps(X)) === '["s17","s17"]', scrolled: X.tr.some((x) => x[0] === 'SCROLL' && x[1] === 'dev' && x[2] < 0), focusRule: focusRule(X) };
  ok('c7b labelCurly (the real curly label of s17: found, scrolled into view, PASS)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
failCase('c8', 'dupRow (two Switch nodes with the mediasettings label: Fail (ambiguous), no tap on the page)', 'scenario-dup.json', [], plan('plan-two.json'), 'A-SW-OFF', '',
  (X, L) => ({ noDevTap: taps(X, 'dev').length === 0, ambiguous: /^- A-SW-OFF: Fail · [^·]*mediasettings[^·]*ambiguous/.test(L.find((l) => l.startsWith('- A-SW-OFF: ')) || '') }));
const W2 = 'wanted: [FLAGS] mediagate autoword=0; [FLAGS] mediaword settings=0 resend=0; logged: [FLAGS] mediagate autoword=1; [FLAGS] mediaword settings=1 resend=1';
failCase('c9', 'disagree (the app stores no tap: Fail after the proof pull b with the wanted and the logged lines; rows none)', 'scenario-nostore.json', [], plan('plan-two.json'), 'A-SW-OFF', '',
  (X, L) => ({ wantedLogged: (L.find((l) => l.startsWith('- A-SW-OFF: Fail · ')) || '').includes(' · ' + W2 + ' · screenshot: shot-auto-a-sw-off.png'),
    rows: L.includes('Rows that now differ from the start: none'), threeTaps: rowTaps(X).length === 3, proofPullB: X.files.includes('android-walk-auto-a-sw-off-b.txt') }));
failCase('c9b', 'notProven (the proof restart after the taps is not proven: the run halts, the three tapped rows "now not proven")', 'scenario-noproof.json', [], plan('plan-two.json'), 'A-SW-OFF', 'restart not proven',
  (X, L) => ({ rows: L.includes('Rows that now differ from the start: mediaautoword (start 1, now not proven), mediasettings (start 1, now not proven), mediaresend (start 1, now not proven)')
    && X.cons.some((l) => l.trim().startsWith('Rows that now differ from the start: mediaautoword (start 1, now not proven)')), noPullB: !X.files.includes('android-walk-auto-a-sw-off-b.txt'),
    pullALabel: (L.find((l) => l.startsWith('- A-SW-OFF: ')) || '').includes('; logged (pull a, before the tap): [FLAGS] mediagate autoword=1; [FLAGS] mediaword settings=1 resend=1 · '),
    halted: (() => { const sh = shells(X); const k = sh.map((c, n) => [c, n]).filter(([c]) => /^input tap /.test(c)).pop(); const rest = k ? sh.slice(k[1] + 1) : []; return !!k && rest.filter((c) => c === 'am force-stop ' + PKG).length === 1 && rest.filter((c) => /^am start /.test(c)).length === 1 && !rest.some(isInput); })() }));
const R3 = 'Rows that now differ from the start: mediaautoword (start 1, now 0), mediasettings (start 1, now 0), mediaresend (start 1, now 0)';
failCase('c10', 'changedStop (A-SW-OFF passes, V1-OFF fails: the three changed rows named in results.md and on the console)', 'scenario-dropv1.json', [], plan('plan-swthenv1.json'), 'V1-OFF', 'row not on the page: v1hints',
  (X, L) => ({ firstPass: (L[2] || '').startsWith('- A-SW-OFF: Pass · '), rowsLine: L.includes(R3) && X.cons.some((l) => l.trim() === R3), transferOnly: transferOnly(X, 'swthenv1') }));
if (want('c11')) {
  const X = fakeRun('scenario-devoff.json', ['-SelfTest']);
  // The console is printable ASCII: the › of the line may be printed as > (or ?); results.md keeps it.
  const STOP = (c) => 'Developer mode is off (or the app language is not English: the script looks for the English texts): there is no Account ' + c + ' Developer entry. Turn Developer mode on by hand; this script never does the 10 taps.';
  const t = { stopOnce: X.cons.filter((l) => ['›', '>', '?'].some((c) => l.includes(STOP(c)))).length === 1, inResults: resLines(X).some((l) => l.startsWith('- ST-OFF: Fail · ' + STOP('›'))), exit5: X.code === 5,
    rowsNone: resLines(X).includes('Rows that now differ from the start: none') && consLine(X, 'Rows that now differ from the start: none') === 1, noHubTap: taps(X, 'hub').length === 0, noDev: !X.tr.some((x) => x[0] === 'READ' && x[1] === 'dev'), lastAm: lastAm(X), noUiLeft: uiLeft(X).length === 0 };
  ok('c11 devOff (Developer mode off: the ONE stop line, no tap on the hub)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
if (want('c12')) {
  const X = fakeRun('scenario-model.json', ['-SelfTest']);
  const s = shells(X);
  const t = { exit1: X.code === 1, wrongPhone: X.cons.some((l) => l.includes('wrong phone')), noInput: !s.some((c) => /^(input|uiautomator|am )/.test(c) || c.includes('; input')) };
  ok('c12 model (a phone of another model: exit 1 before any input)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}

/* ───────────── c13 the plan validator and the usage errors */
if (want('c13')) {
  const good = JSON.parse(plan('walk-mediagate2.plan.json'));
  const clone = () => JSON.parse(JSON.stringify(good));
  const mut = (f) => { const p = clone(); f(p); return JSON.stringify(p); };
  const card = (o) => JSON.stringify({ schema: 1, batch: 'bad', cards: [o] });
  const BAD = {
    topKey: mut((p) => { p.extra = 1; }), cardKey: mut((p) => { p.cards[0].note = 'x'; }), unknownRow: card({ id: 'X', rows: { v1hint: 0 }, expect: ['[FLAGS] v1hints=0'] }),
    rowString: card({ id: 'X', rows: { v1hints: '0' }, expect: ['[FLAGS] v1hints=0'] }), rowTwo: card({ id: 'X', rows: { v1hints: 2 }, expect: ['[FLAGS] v1hints=0'] }),
    rowTrue: card({ id: 'X', rows: { v1hints: true }, expect: ['[FLAGS] v1hints=1'] }),
    rowFloat: '{ "schema": 1, "batch": "bad", "cards": [ { "id": "X", "rows": { "v1hints": 0.0 }, "expect": [ "[FLAGS] v1hints=0" ] } ] }',
    disagrees: card({ id: 'X', rows: { v1hints: 0 }, expect: ['[FLAGS] v1hints=1'] }), noShape: card({ id: 'X', rows: { v1hints: 0 }, expect: ['[FLAGS] s20g=1'] }),
    shapeTwice: card({ id: 'X', rows: {}, expect: ['[FLAGS] v1hints=1', '[FLAGS] v1hints=1'] }), unknownShape: card({ id: 'X', rows: {}, expect: ['[FLAGS] warmidle=1 sparerearm=1 sparekeep=1 noemptydetail=1'] }),
    lineTwo: card({ id: 'X', rows: {}, expect: ['[FLAGS] v1hints=2'] }), lineTail: card({ id: 'X', rows: {}, expect: ['[FLAGS] v1hints=1 '] }), expectEmpty: card({ id: 'X', rows: {}, expect: [] }),
    schema2: mut((p) => { p.schema = 2; }), batchUpper: mut((p) => { p.batch = 'Mediagate2'; }), batchLong: mut((p) => { p.batch = 'a'.repeat(25); }),
    idLower: mut((p) => { p.cards[0].id = 'a-build'; }), idDup: mut((p) => { p.cards[1].id = 'A-BUILD'; }), cards0: mut((p) => { p.cards = []; }),
    cards21: mut((p) => { p.cards = Array.from({ length: 21 }, (_, k) => ({ id: 'C' + k, rows: {}, expect: ['[FLAGS] v1hints=1'] })); }),
    expect12: card({ id: 'X', rows: {}, expect: Array.from({ length: 12 }, () => '[FLAGS] v1hints=1') }),
    dupKey: '{ "schema": 1, "batch": "bad", "batch": "bad", "cards": [ { "id": "X", "rows": {}, "expect": [ "[FLAGS] v1hints=1" ] } ] }',
    dupRowKey: '{ "schema": 1, "batch": "bad", "cards": [ { "id": "X", "rows": { "v1hints": 1, "v1hints": 0 }, "expect": [ "[FLAGS] v1hints=0" ] } ] }',
    badJson: '{ "schema": 1, "batch": "bad", "cards": [ ', big: JSON.stringify({ schema: 1, batch: 'big', cards: [{ id: 'X', rows: {}, expect: ['[FLAGS] v1hints=1'] }] }) + ' '.repeat(65537),
    cardsNotList: mut((p) => { p.cards = {}; }), rowsList: card({ id: 'X', rows: [], expect: ['[FLAGS] v1hints=1'] }),
    batchOne: mut((p) => { p.batch = 'a'; }), id25: mut((p) => { p.cards[0].id = 'A' + 'B'.repeat(24); }),
  };
  const ARGS = { planSelf: [['-SelfTest'], true], planCal: [['-Calibrate'], true], planFlags: [['-Flags', 'warmidle=1,sparerearm=1,sparekeep=1,noemptydetail=1'], true], planSteps: [['-Steps', 'coldstart'], true],
    planRepeats: [['-Repeats', '2'], true], planSeed: [['-SeedIndex', '1'], true], planKill: [['-KillRenderer'], true], selfCal: [['-SelfTest', '-Calibrate'], false], keepAlone: [['-KeepUiRead'], false] };
  const bad = [];
  for (const [k, txt] of Object.entries(BAD)) { const X = fakeRun('scenario-default.json', [], txt); const one = X.cons.filter((l) => l.startsWith('adb-walk: ')).length === 1; if (!(X.code === 1 && X.tr.length === 0 && one)) bad.push(k + ':' + X.code + ':' + X.tr.length + ':' + one); }
  for (const [k, [args, withPlan]] of Object.entries(ARGS)) { const X = fakeRun('scenario-default.json', args, withPlan ? plan('walk-mediagate2.plan.json') : null); const one = X.cons.filter((l) => l.startsWith('adb-walk: ')).length === 1; if (!(X.code === 1 && X.tr.length === 0 && one)) bad.push(k + ':' + X.code + ':' + X.tr.length + ':' + one); }
  ok('c13 plan (' + Object.keys(BAD).length + ' bad plans and ' + Object.keys(ARGS).length + ' bad argument sets: exit 1, one "adb-walk:" line, NO adb call)', bad.length === 0, JSON.stringify(bad));
}

/* ───────────── c14 .. c18 */
failCase('c14', 'foreign (a foreign focus after the dump, -KeepUiRead: Fail, the local read deleted, no input after)', 'scenario-foreign.json', ['-SelfTest', '-KeepUiRead'], null, 'ST-OFF', 'foreign window during the screen read',
  (X) => ({ noInput: noInputAfter(X, (x) => x[0] === 'shell' && x[1] === DUMP) }));
failCase('c15', 'foreignNode (a node of another package in the read, -KeepUiRead: refused, the local read deleted, no input after)', 'scenario-foreignnode.json', ['-SelfTest', '-KeepUiRead'], null, 'ST-OFF', 'the screen read was refused (a node of another package)',
  (X) => ({ noInput: noInputAfter(X, (x) => x[0] === 'shell' && x[1] === DUMP) }));
failCase('c16', 'crash (the Developer page open restarts the app: Fail "process changed")', 'scenario-crash.json', ['-SelfTest'], null, 'ST-OFF', 'process changed', (X) => ({ noDevTap: taps(X, 'dev').length === 0 }));
failCase('c17', 'noLine (no mediaword line: Fail "state line missing: mediaword", no row tap)', 'scenario-noline.json', [], plan('plan-two.json'), 'A-SW-OFF', 'state line missing: mediaword', (X) => ({ noDevTap: taps(X, 'dev').length === 0 }));
if (want('c18')) {
  const X = fakeRun('scenario-v1off.json', ['-SelfTest']);
  const L = resLines(X);
  const t = { notZero: X.code !== 0, twoPass: (L[2] || '').startsWith('- ST-OFF: Pass · ') && (L[3] || '').startsWith('- ST-ON: Pass · '), oneTap: JSON.stringify(rowTaps(X)) === '["v1hints"]',
    rows: L.includes('Rows that now differ from the start: v1hints (start 0, now 1)'), resultFail: L.some((l) => l.startsWith('RESULT: FAIL ')) };
  ok('c18 endsDiff (v1hints OFF at the start: both cards pass, the row is named, RESULT FAIL)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}

/* ───────────── c19 the real allowlist (by AST) */
const HARNESS = String.raw`param([string]$Script, [string]$CasesFile, [string]$OutFile, [string]$PullDir)
# PullDir, not RunDir: the constants block sets $script:RunDir, which IS a script parameter of that name.
$ErrorActionPreference = 'Stop'
$text = [System.IO.File]::ReadAllText($Script)
$i0 = $text.IndexOf('$script:PinnedPackage = ')
$i1 = [regex]::Match($text, '(?m)^function ').Index
Invoke-Expression $text.Substring($i0, $i1 - $i0)
$tokens = $null; $errs = $null
$ast = [System.Management.Automation.Language.Parser]::ParseInput($text, [ref]$tokens, [ref]$errs)
foreach ($f in $ast.FindAll({ param($n) $n -is [System.Management.Automation.Language.FunctionDefinitionAst] }, $false)) {
    if ($f.Name -cmatch '^(Get-LogPullCmd|Get-AutoPullCmd|Get-TourPullCmd|Test-IsInt|Initialize-Allowlist|Test-Ordinal|Test-ShellAllowed|Test-LocalPullTarget|Test-UiPullTarget|Test-ApkName|Assert-AdbCommand|Stop-Walk|Get-Field|Get-AutoShapeParts|Initialize-AutoShapes|Get-AutoResultText|Write-AutoResults|Write-AutoProvisional|Write-AutoFile|Protect-Text|Test-RootedDir|Get-AutoTransfer|Get-AutoLines|Get-AutoDiffText|Get-AutoSafetyLine|Read-AutoPlanText|ConvertTo-AutoPlan|Read-AutoJson|Read-AutoJsonValue|Read-AutoJsonString|Skip-AutoJsonWs|Assert-AutoKeys|Stop-AutoPlan)$') { Invoke-Expression $f.Extent.Text }
}
$script:Said = New-Object System.Collections.Generic.List[string]
function Say-Log([string]$t) { $script:Said.Add($t) }
function Write-WalkLog([string]$t) { }
$script:Pkg = $script:PinnedPackage
$script:RunDir = $PullDir
$script:Tm['memTourPullSec'] = 45
Initialize-Allowlist
$out = [ordered]@{ autoPull = (Get-AutoPullCmd '4301'); autoBad = (Get-AutoPullCmd '43a1'); res = @(); shapes = @() }
# Initialize-AutoShapes: '' on the script's own tables; a why for a shape whose fixed part holds a quote, a dot, a star or a pipe.
$out.shapes += (Initialize-AutoShapes)
$keep = $script:AutoShapes['v1hints'].Text
foreach ($bad in @("[FLAGS] v1hint's={v1hints}", '[FLAGS] v1.hints={v1hints}', '[FLAGS] v1hints*={v1hints}', '[FLAGS] v1|hints={v1hints}')) {
    $script:AutoShapes['v1hints'].Text = $bad
    $out.shapes += (Initialize-AutoShapes)
}
$script:AutoShapes['v1hints'].Text = $keep
[void](Initialize-AutoShapes)
# Get-AutoResultText: card 1 Pass, card 2 never started (Not run), card 3 Fail -> "stopped at" names card 2 (the first card that did not pass).
$script:AutoPlan = Read-AutoPlanText '{ "schema": 1, "batch": "stop", "cards": [ { "id": "C1", "rows": {}, "expect": [ "[FLAGS] v1hints=1" ] }, { "id": "C2", "rows": {}, "expect": [ "[FLAGS] v1hints=1" ] }, { "id": "C3", "rows": {}, "expect": [ "[FLAGS] v1hints=1" ] } ] }'
$script:RunName = 'auto-test'
$script:AutoResults.Add(@{ Id = 'C1'; Status = 'Pass'; Reason = ''; Logged = @{ v1hints = '[FLAGS] v1hints=1' }; Shot = '' })
$script:AutoResults.Add(@{ Id = 'C3'; Status = 'Fail'; Reason = 'x'; Logged = $null; Shot = ''; Tapped = $false; PullB = $false })
$out.stopped = (Get-AutoResultText $false).Result
$out.prov = (Get-AutoResultText $true).Result
# Write-AutoResults of a DEVICE run ($script:Hook = $false): the copy goes to <the folder above the repo>/Claude outputs/_transfer only when
# that Claude outputs folder exists; else the note line and no copy.
function Write-TextFile([string]$Path, [string]$Text) { [System.IO.File]::WriteAllText($Path, $Text) }
$script:Hook = $false
foreach ($side in @('with', 'without')) {
    $top = Join-Path $PullDir ('tr-' + $side)
    $script:RepoPath = Join-Path $top 'repo'
    $script:RunDir = Join-Path $script:RepoPath 'run'
    [void][System.IO.Directory]::CreateDirectory($script:RunDir)
    if ($side -ceq 'with') { [void][System.IO.Directory]::CreateDirectory((Join-Path $top 'Claude outputs')) }
    $script:AutoWritten = $false
    $script:Said.Clear()
    if ($side -ceq 'without') { [void](Write-AutoProvisional) }
    Write-AutoResults
    $out['tr_' + $side] = [ordered]@{ copy = (Test-Path -LiteralPath (Join-Path $top 'Claude outputs/_transfer/stop-auto-results.md') -PathType Leaf); outFolder = (Test-Path -LiteralPath (Join-Path $top 'Claude outputs')); said = @($script:Said) }
}
# Write-AutoProvisional retries each file once: a Write-AutoFile that fails the FIRST try of each path (the run file and, with the base
# folder there, the copy) still gives $true, after exactly two tries per path.
$script:RepoPath = Join-Path (Join-Path $PullDir 'tr-with') 'repo'
$script:RunDir = Join-Path $script:RepoPath 'run'
$script:AutoWritten = $false
$script:Tries = @{}
function Write-AutoFile([string]$Path, [string]$Text) { $script:Tries[$Path] = 1 + [int]$script:Tries[$Path]; return ($script:Tries[$Path] -gt 1) }
$out.provRetry = [ordered]@{ ok = [bool](Write-AutoProvisional); tries = @($script:Tries.Values | Sort-Object) }
$script:RunDir = $PullDir
$cases = Get-Content -Raw -LiteralPath $CasesFile | ConvertFrom-Json
foreach ($c in @($cases)) {
    $a = @($c)
    $threw = $false
    try { Assert-AdbCommand ([string[]]$a) } catch { $threw = $true }
    $out.res += (-not $threw)
}
[System.IO.File]::WriteAllText($OutFile, (ConvertTo-Json -InputObject $out -Depth 6))
`;
if (want('c19')) {
  const hp = join(work, 'harness.ps1'); writeFileSync(hp, HARNESS);
  const rd = join(work, 'rundir-c19'); mkdirSync(rd);
  const P = (f) => join(rd, f);
  const SHOT = '/data/local/tmp/adbwalk-shot.png', LOGF = '/data/local/tmp/adbwalk-log.txt';
  const A = autoPullCmd('4301');
  // The new shapes of #46 round 1: the dump with umask and rm -f in ONE command, the auto screenshot with umask, the swipe at x = box left + 20.
  // `umask 077` passes as a PIECE of the split rule, so it is accepted alone and in front of any other allowed piece (recorded, not wanted).
  const OK = [['shell', DUMP], ['shell', SHOT_AUTO], ['shell', 'input swipe 20 900 20 1700 350'], ['shell', 'umask 077'], ['shell', RM_UI], ['shell', A], ['shell', autoPullCmd('1')], ...Object.values(POLLS).map((p) => ['shell', p]),
    ['pull', PHONE_UI, P('ui-01.xml')], ['pull', PHONE_UI, P('ui-1234.xml')], ['pull', LOGF, P('android-walk-auto-a-sw-off-a.txt')], ['pull', SHOT, P('shot-auto-a-sw-off.png')]];
  const NEAR = [['shell', 'uiautomator dump'], ['shell', 'uiautomator dump /sdcard/ui.xml'], ['shell', 'uiautomator dump --compressed ' + PHONE_UI], ['shell', DUMP + '.x'], ['shell', DUMP + '; rm -rf /'],
    ['shell', 'uiautomator events'], ['shell', 'rm -f ' + PHONE_UI + 'x'], ['shell', 'rm -rf ' + PHONE_UI], ['shell', 'rm -f /data/local/tmp/adbwalk-*.xml'], ['shell', 'input text 1234'],
    ['shell', A.replace('s20g=', 's20h=')], ['shell', A.replace("' > /data", " ' > /data")], ['shell', A.replace('--pid=4301', '--pid=4301 --pid=1')], ['shell', A + ' ; rm -rf /'], ['shell', A.replace(AUTO_RE, AUTO_RE.replace('[01]', '[012]'))],
    ['shell', Object.values(POLLS)[0].replace('s20g=', 's20g')], ['shell', Object.values(POLLS)[3] + ' -e x'],
    ['pull', PHONE_UI, P('ui-1.xml')], ['pull', PHONE_UI, P('ui-12345.xml')], ['pull', PHONE_UI, P('ui-01.txt')], ['pull', PHONE_UI, P('x-01.xml')], ['pull', PHONE_UI, join(rd, 'sub', 'ui-01.xml')],
    ['pull', PHONE_UI, rd + '/../ui-01.xml'], ['pull', SHOT, P('ui-01.xml')], ['pull', LOGF, P('ui-01.xml')], ['pull', PHONE_UI, P('android-walk-auto-x.txt')], ['pull', PHONE_UI, P('shot-auto-x.png')],
    ['pull', '/data/local/tmp/adbwalk-ui.xml.bak', P('ui-01.xml')], ['pull', PHONE_UI, P('ui-01.xml'), 'x'],
    ['shell', DUMP.replace('umask 077', 'umask 022')], ['shell', DUMP.replace('umask 077', 'umask 0077')], ['shell', DUMP.replace('umask 077', 'umask 77')], ['shell', DUMP.replace('umask 077', 'umask 077 x')],
    ['shell', DUMP.replace('umask 077;', 'umask 077 &&')], ['shell', DUMP.replace('umask 077;', 'umask 077 |')], ['shell', DUMP.replace('; rm -f ', '; rm -rf ')], ['shell', DUMP.replace(/uiautomator dump .*$/, 'uiautomator dump /sdcard/ui.xml')], ['shell', DUMP + '; rm -rf /'],
    ['shell', 'umask 077; rm -rf /'], ['shell', 'umask -S 077'], ['shell', SHOT_AUTO.replace('umask 077', 'umask 000')], ['shell', SHOT_AUTO.replace(PHONE_SHOT, '/sdcard/x.png')], ['shell', 'umask 077; screencap -p ' + PHONE_SHOT + ' x'],
    ['shell', 'UMASK 077'], ['shell', 'umask 077' + String.fromCharCode(0x200b)]];
  const cf = join(work, 'c19.json'); writeFileSync(cf, JSON.stringify([...OK, ...NEAR]));
  const of = join(work, 'c19-out.json');
  const r = pw(['-File', hp, '-Script', WALK, '-CasesFile', cf, '-OutFile', of, '-PullDir', rd]);
  let o = null; try { o = JSON.parse(readFileSync(of, 'utf8')); } catch { o = null; }
  const res = o ? [].concat(o.res) : [];
  const sh = o ? [].concat(o.shapes) : [];
  const t = { harness: !!o, autoPull: !!o && o.autoPull === A && o.autoBad === '', accepts: res.slice(0, OK.length).every((x) => x === true) && res.length === OK.length + NEAR.length,
    refuses: res.slice(OK.length).every((x) => x === false),
    stoppedAt: !!o && o.stopped === 'RESULT: FAIL (1 of 3 cards passed; stopped at C2)' && o.prov === provisional(1, 3),
    provRetry: !!o && !!o.provRetry && o.provRetry.ok === true && JSON.stringify([].concat(o.provRetry.tries)) === '[2,2]',
    transferBase: !!o && !!o.tr_with && o.tr_with.copy === true && [].concat(o.tr_with.said).some((l) => /^results: Claude outputs[\\/]_transfer[\\/]stop-auto-results\.md$/.test(l))
      && !!o.tr_without && o.tr_without.copy === false && o.tr_without.outFolder === false && [].concat(o.tr_without.said).includes('no transfer copy: the folder Claude outputs is not beside the repo'),
    shapeLits: sh.length === 5 && sh[0] === '' && sh.slice(1).every((w) => w === 'the state line v1hints has a fixed part outside A-Z a-z 0-9 space = [ ]') };
  const open = res.slice(OK.length).map((x, i) => [i, x]).filter(([, x]) => x !== false).map(([i]) => JSON.stringify(NEAR[i]).slice(0, 120));
  ok('c19 allowPS (the real Assert-AdbCommand accepts ' + OK.length + ' new shapes, refuses ' + NEAR.length + ' near misses; Get-AutoPullCmd = the contract command; Initialize-AutoShapes refuses a shape text with a quote, a dot, a star or a pipe)', F(t).length === 0, JSON.stringify(F(t)) + ' acc=' + JSON.stringify(res.slice(0, OK.length)) + ' open=' + JSON.stringify(open) + ' shapes=' + JSON.stringify(sh) + (o ? (o.autoPull === A ? '' : '\n   got:  ' + String(o.autoPull).slice(0, 300) + '\n   want: ' + A.slice(0, 300)) : '\n' + r.out.slice(0, 1500)));
}

/* ───────────── c20 .. c29: #46 round 1 of walkauto */
if (want('c20')) {
  // The hub row "How to use Spixi" WITHOUT its sub-line: the exact rule (c1 runs the sub-line rule: the default hub has "How to use Spixi
  // Chats, payments and apps").
  const X = fakeRun('scenario-hubbare.json', ['-SelfTest']);
  const t = { pass: X.code === 0 && resLines(X).includes('RESULT: PASS (2 of 2 cards)'), devTap: taps(X, 'hub').some((x) => x[2] === 'developer'), noUnknown: X.unknown.length === 0 };
  ok('c20 hubBare (the hub marker as the whole text "How to use Spixi", no sub-line: found, PASS)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
failCase('c21', 'devTwo (two unrelated "Developer" nodes on the hub, the row and a header text: Fail ambiguous, NO tap on the hub)', 'scenario-hubdupdev.json', ['-SelfTest'], null, 'ST-OFF', 'the Developer entry is ambiguous in the screen read',
  (X) => ({ noHubTap: taps(X, 'hub').length === 0, noDev: !X.tr.some((x) => x[0] === 'READ' && x[1] === 'dev') }));
if (want('c22')) {
  // Do not disturb off (zen_mode 0) and unknown (an answer that is not 0..3): the pre-flight stops, exit 1, one line, no input of any kind.
  const one = (zenScenario) => {
    const X = fakeRun(zenScenario, ['-SelfTest']);
    const s = shells(X);
    return { exit1: X.code === 1, oneLine: consLine(X, 'STOP: ' + DND_STOP) === 1, noInput: !s.some((c) => /^input /.test(c) || c.includes('uiautomator') || /^am /.test(c) || c === 'wm dismiss-keyguard'),
      zenRead: s.includes('settings get global zen_mode'), noResults: !X.files.includes('results.md') && Object.keys(X.transfer).length === 0, X };
  };
  const a = one('scenario-dndoff.json'), b = one('scenario-dndnull.json');
  const t = {}; for (const [k, v] of Object.entries(a)) if (k !== 'X') t['off.' + k] = v; for (const [k, v] of Object.entries(b)) if (k !== 'X') t['unknown.' + k] = v;
  ok('c22 dndOff (Do not disturb off or unknown: the pre-flight STOPS with one line, exit 1, no input, no results file)', F(t).length === 0, JSON.stringify(F(t)) + detail(F(t).some((k) => k.startsWith('off.')) ? a.X : b.X));
}
if (want('c23')) {
  // A plan that turns two safety rows OFF: both pass; the rows line names them; the WARNING line follows it (results.md and console).
  const P = JSON.stringify({ schema: 1, batch: 'safeoff', cards: [{ id: 'SAFE-OFF', rows: { safeappid: 0, historylock: 0 }, expect: ['[FLAGS] safeappid=0 safestorage=1 safepick=1 nativeconfirm=1 historylock=0 winappmarker=1'] }] });
  const X = fakeRun('scenario-default.json', [], P);
  const L = resLines(X);
  const W = safetyLine(['safeappid', 'historylock']);
  const R = 'Rows that now differ from the start: safeappid (start 1, now 0), historylock (start 1, now 0)';
  const t = { exit0: X.code === 0, lines: L[3] === SHOT_LINE && L[4] === R && L[5] === W && L[6] === 'RESULT: PASS (1 of 1 cards)' && L.length === 7,
    console: consLine(X, W) === 1 && X.cons.findIndex((l) => l.trim() === R) < X.cons.findIndex((l) => l.trim() === W), noneInSelfTest: !C1 || !C1.res.includes('WARNING: a safety row') };
  ok('c23 safetyWarn (two safety rows end at 0: the WARNING line after the rows line, in results.md and on the console; none in c1)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
failCase('c24', 'tapFail (the row tap is delivered and stored, then its adb call fails: Fail, the row named "not proven")', 'scenario-tapfail.json', ['-SelfTest'], null, 'ST-OFF', '',
  (X, L) => ({ tapReason: /^- ST-OFF: Fail · .input tap [0-9]+ [0-9]+. failed \(exit 1\)/.test(L.find((l) => l.startsWith('- ST-OFF: ')) || ''), rows: L.includes('Rows that now differ from the start: v1hints (start 1, now not proven)') && X.cons.some((l) => l.trim() === 'Rows that now differ from the start: v1hints (start 1, now not proven)'), oneTap: rowTaps(X).length === 1 }));
failCase('c25', 'noScroll (the Developer page does not move: Fail "row not reachable by scrolling" after exactly 2 swipes, no row tap)', 'scenario-noscroll.json', ['-SelfTest'], null, 'ST-OFF', 'row not reachable by scrolling: v1hints',
  (X) => ({ twoSwipes: X.tr.filter((x) => x[0] === 'SCROLL' && x[1] === 'dev').length === 2, noDevTap: taps(X, 'dev').length === 0 }));
if (want('c26')) {
  // An old copy selftest-auto-results.md in the transfer folder: deleted before the pre-flight; a run that stops in the pre-flight (Do not
  // disturb off) then leaves no results file for that batch; its .tmp goes too. A FOLDER of that name is left alone: the run goes on, taps
  // no row (the copy cannot be written) and gives the copy WARNING. (A FILE whose delete fails = exit 1: not reachable here, root on Linux.)
  const OLD = (root) => { const d = join(root, 'Claude outputs', 'adbwalk', '_transfer-hook'); mkdirSync(d, { recursive: true }); writeFileSync(join(d, 'selftest-auto-results.md'), 'RESULT: PASS (an old run)\n'); writeFileSync(join(d, 'selftest-auto-results.md.tmp'), 'half'); };
  const X = fakeRun('scenario-dndoff.json', ['-SelfTest'], null, { pre: OLD });
  const STUCK = (root) => { const d = join(root, 'Claude outputs', 'adbwalk', '_transfer-hook', 'selftest-auto-results.md'); mkdirSync(d, { recursive: true }); writeFileSync(join(d, 'x'), 'x'); };
  const Y = fakeRun('scenario-default.json', ['-SelfTest'], null, { pre: STUCK });
  const t = { gone: X.code === 1 && Object.keys(X.transfer).length === 0 && /the old copy selftest-auto-results\.md in the transfer folder was deleted/.test(X.walkLog) && X.tr.some((x) => x[0] === 'shell'),
    // #46 r2 (S2-7): a FOLDER of that name is not deleted (Test-Path -PathType Leaf): the run goes on, the copy cannot be written (WARNING).
    tmpGone: !existsSync(join(X.root, 'Claude outputs', 'adbwalk', '_transfer-hook', 'selftest-auto-results.md.tmp')) && /the old copy selftest-auto-results\.md\.tmp in the transfer folder was deleted/.test(X.walkLog),
    folderLeft: existsSync(join(Y.root, 'Claude outputs', 'adbwalk', '_transfer-hook', 'selftest-auto-results.md', 'x')) && !Y.cons.some((l) => l.includes('could not be deleted'))
      && Y.cons.filter((l) => /^WARNING: the copy .*selftest-auto-results\.md could not be written: results\.md is in the run folder$/.test(l.trim())).length === 1,
    // #46 r4 (C4-m1): with the base folder there the copy is needed before a row tap: the self-test taps nothing and fails.
    noTap: Y.code === 5 && taps(Y, 'dev').length === 0 && consLine(Y, '[auto ST-OFF] Fail - the results file could not be written: no tap') === 1 };
  ok('c26 oldCopy (the old transfer copy and its .tmp are deleted before the pre-flight; a run that stops there leaves none; a folder of that name is left alone, no row is tapped, the copy WARNING follows)', F(t).length === 0, JSON.stringify(F(t)) + detail(t.gone ? Y : X));
}
if (want('c27')) {
  // The plan file name reaches results.md and the console only when it matches [A-Za-z0-9._-]{1,80}; else "(a plan file)".
  const a = fakeRun('scenario-default.json', [], plan('plan-s17.json'), { planName: 'my plan (Quillon).json' });
  const b = fakeRun('scenario-default.json', [], plan('plan-s17.json'), { planName: 'Plan_s17-v2.json' });
  const t = { hidden: resLines(a)[1] === 'Run: ' + a.runName + ' · plan: (a plan file) · 2 cards' && !a.out.includes('my plan') && !a.walkLog.includes('my plan') && a.cons.some((l) => l.includes('(plan: (a plan file))')),
    shown: resLines(b)[1] === 'Run: ' + b.runName + ' · plan: Plan_s17-v2.json · 2 cards' };
  ok('c27 planName (a plan file name outside [A-Za-z0-9._-]{1,80} is shown as "(a plan file)"; a plain name is shown)', F(t).length === 0, JSON.stringify(F(t)) + detail(t.hidden ? b : a));
}
if (want('c28')) {
  // P-F2: a stop INSIDE a card (the fake sends SIGINT to the walk at the first row tap, as Ctrl+C would): the finally writes results.md
  // with the card's Fail line, the rows line (the tapped row "not proven") and a RESULT FAIL line.
  const X = fakeRun('scenario-sigint.json', ['-SelfTest']);
  const L = resLines(X);
  const t = { signalled: X.tr.some((x) => x[0] === 'SIGINT'), results: X.files.includes('results.md'), failLine: (L[2] || '').startsWith('- ST-OFF: Fail · '), notRun: L[3] === '- ST-ON: Not run',
    rows: L.includes('Rows that now differ from the start: v1hints (start 1, now not proven)'), resultFail: L.some((l) => /^RESULT: FAIL \(0 of 2 cards passed; stopped at ST-OFF\)$/.test(l)),
    transfer: X.transfer['selftest-auto-results.md'] === X.res, lockGone: !existsSync(join(X.root, 'Claude outputs', 'adbwalk', '.lock.hook')) };
  // The exit code after Ctrl+C is the host's (pwsh 7.4.6 on Linux gave 0: the script's own exit lines after the finally do not run): not pinned.
  ok('c28 driverStop (Ctrl+C inside a card: the finally writes results.md with the rows line and RESULT FAIL)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
const hubFirst = (X) => { const p = tapPts(X).find((q) => q.at === 'hub' && q.hit === 'developer'); const i = X.tr.findIndex((x) => x[0] === 'TAP' && x[1] === 'hub'); return { p, older: i > 0 && X.tr.slice(0, i).some((x) => x[0] === 'SCROLL' && x[1] === 'hub') }; };
if (want('c29')) {
  // The Developer row inside the page box but its top in the band (40 px below the box top): swiped lower first, tapped only below the band.
  const X = fakeRun('scenario-hubband.json', ['-SelfTest']);
  const h = hubFirst(X);
  const t = { pass: X.code === 0, swipedFirst: h.older, tapBelowBand: !!h.p && h.p.y >= 332 + BAND, band: bandRule(X), onlyHubTapIsDev: taps(X, 'hub').every((x) => x[2] === 'developer') };
  ok('c29 hubBand (the Developer row in the band below the box top: a swipe first, the tap below the band)', F(t).length === 0, JSON.stringify(F(t)) + ' tap=' + JSON.stringify(h.p) + detail(X));
}
if (want('c29b')) {
  // P-F3: the Developer row behind the header (between the screen top and the page box top): never tapped there; swiped into the box first.
  const X = fakeRun('scenario-hubheader.json', ['-SelfTest']);
  const h = hubFirst(X);
  const t = { pass: X.code === 0, swipedFirst: h.older, tapInBox: !!h.p && h.p.y >= 332 + BAND, noTapAboveBox: tapPts(X).filter((q) => q.at === 'hub').every((q) => q.y >= 332) };
  ok('c29b hubHeader (the Developer row behind the header: never tapped there, swiped into the box first)', F(t).length === 0, JSON.stringify(F(t)) + ' tap=' + JSON.stringify(h.p) + detail(X));
}

if (want('c30')) {
  // P1-2: the link is lost right after the first row tap (every later adb call: exit 1 "device offline"). Each failed call is a handled
  // card Fail (the driver path of the finally is c28); results.md names the tapped row "not proven"; the restore of stay_on fails too, so the
  // exit is 1 with the RESTORE FAILED line (Exit-Final: a failed restore wins over the card result).
  const X = fakeRun('scenario-offline.json', [], plan('plan-two.json'));
  const L = resLines(X);
  const R = 'Rows that now differ from the start: mediaautoword (start 1, now not proven)';
  const RL = 'RESTORE FAILED: the phone is still changed (stay_on / Wi-Fi); the next run applies restore-pending.json first.';
  const t = { exit1: X.code === 1 && X.cons.some((l) => l.trim().startsWith('RESTORE FAILED')), results: X.files.includes('results.md'),
    restoreLine: L[L.length - 1] === RL && L.filter((l) => l === RL).length === 1 && resLines({ res: X.transfer['twocards-auto-results.md'] || '' }).pop() === RL, rows: L.includes(R) && consLine(X, R) === 1, oneTap: rowTaps(X).length === 1, notRun: L.includes('- A-SW-ON: Not run'), transferOnly: transferOnly(X, 'twocards') };
  ok('c30 offline (the link lost after the first row tap: results.md and the console name the tapped row "not proven", exit 1 RESTORE FAILED)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
if (want('c31')) {
  // P1-3: rows that sit above the page box top at the default offset (the real read: nativeconfirm [874,172][1015,256] behind the header,
  // historylock [874,329][1015,414] across the box top): each card swipes before its first row tap, no tap lands in the band, PASS. The fake
  // treats a tap above the box top as a miss (the header takes it).
  const P = JSON.stringify({ schema: 1, batch: 'bandrows', cards: [
    { id: 'NC-OFF', rows: { nativeconfirm: 0, historylock: 0 }, expect: ['[FLAGS] safeappid=1 safestorage=1 safepick=1 nativeconfirm=0 historylock=0 winappmarker=1'] },
    { id: 'NC-ON', rows: { nativeconfirm: 1, historylock: 1 }, expect: ['[FLAGS] safeappid=1 safestorage=1 safepick=1 nativeconfirm=1 historylock=1 winappmarker=1'] }] });
  const X = fakeRun('scenario-default.json', [], P);
  const opens = X.tr.map((x, i) => [x, i]).filter(([x]) => x[0] === 'TAP' && x[1] === 'hub' && x[2] === 'developer').map(([, i]) => i);
  const swipedFirst = opens.length === 2 && opens.every((o) => { const j = X.tr.findIndex((x, i) => i > o && x[0] === 'TAP' && x[1] === 'dev'); return j > o && X.tr.slice(o, j).some((x) => x[0] === 'SCROLL' && x[1] === 'dev'); });
  const t = { pass: X.code === 0 && resLines(X).includes('RESULT: PASS (2 of 2 cards)'), fourTaps: JSON.stringify(rowTaps(X).sort()) === JSON.stringify(['historylock', 'historylock', 'nativeconfirm', 'nativeconfirm']),
    noMiss: !X.tr.some((x) => x[0] === 'TAP' && x[2] === 'miss-above-box'), swipedFirst, band: bandRule(X) };
  ok('c31 bandRows (rows above the page box top at the default offset: a swipe before the first row tap of each card, no tap in the band, PASS)', F(t).length === 0, JSON.stringify(F(t)) + ' taps=' + JSON.stringify(rowTaps(X)) + detail(X));
}

/* ───────────── c32 .. c41: #46 round 2 of walkauto */
if (want('c32')) {
  // C2-M1 (a): the walk is KILLED (SIGKILL: no catch, no finally) at the first adb call after the first row tap: the provisional results.md
  // and transfer copy name the tapped row "not proven" and say the run did not finish.
  const X = fakeRun('scenario-killtap.json', ['-SelfTest']);
  const L = resLines(X);
  const t = { killed: X.tr.some((x) => x[0] === 'SIGKILL'), results: X.files.includes('results.md'), provisional: L.includes(provisional(0, 2)),
    rows: L.includes('Rows that now differ from the start: v1hints (start 1, now not proven)'), cardLine: (L[2] || '').startsWith('- ST-OFF: Fail · the run stopped'), notRun: L[3] === '- ST-ON: Not run',
    transfer: X.transfer['selftest-auto-results.md'] === X.res };
  ok('c32 provisional (killed after the first row tap: results.md says the run did not finish and names the row "not proven")', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
if (want('c33')) {
  // C2-M1 (b): Ctrl+C at the first row tap, then the walk is KILLED during the phone restore of the finally: results.md is already the
  // FINAL one (written before Restore-Phone), not the provisional one.
  const X = fakeRun('scenario-killrestore.json', ['-SelfTest']);
  const L = resLines(X);
  const t = { killedInRestore: X.tr.some((x) => x[0] === 'SIGKILL'), final: L.includes('RESULT: FAIL (0 of 2 cards passed; stopped at ST-OFF)') && !L.some((l) => l.includes('did not finish')),
    rows: L.includes('Rows that now differ from the start: v1hints (start 1, now not proven)') };
  ok('c33 finallyOrder (Ctrl+C in a card, then a kill during the phone restore: results.md is the final one)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
if (want('c34')) {
  // C2-m1: the Developer page opens at its BOTTOM: v1hints stays clamped to zero height above the box for more than two swipes while the
  // other switches move: no "row not reachable" Fail; PASS.
  // Short swipes (300 px) keep the target clamped for more than two swipes on this short page.
  const X = fakeRun('scenario-devbottom.json', ['-SelfTest'], null, { mapEdit: (m) => { m.swipes.chatOlder.y1 = 900; m.swipes.chatOlder.y2 = 1200; } });
  const first = X.tr.findIndex((x) => x[0] === 'TAP' && x[1] === 'dev');
  const t = { pass: X.code === 0 && resLines(X).includes('RESULT: PASS (2 of 2 cards)'), manySwipes: first > 0 && X.tr.slice(0, first).filter((x) => x[0] === 'SCROLL' && x[1] === 'dev').length >= 3 };
  ok('c34 zeroFar (a zero-height target several swipes away is not a still page while the switches move; PASS)', F(t).length === 0, JSON.stringify(F(t)) + ' swipes=' + X.tr.slice(0, first).filter((x) => x[0] === 'SCROLL' && x[1] === 'dev').length + detail(X));
}
if (want('c35')) {
  // C2-m4: the hub text with no space after the marker ("How to use SpixiChats, payments and apps"): the hub is found; PASS.
  const X = fakeRun('scenario-hubnospace.json', ['-SelfTest']);
  const t = { pass: X.code === 0 && resLines(X).includes('RESULT: PASS (2 of 2 cards)'), devTap: taps(X, 'hub').some((x) => x[2] === 'developer') };
  ok('c35 hubNoSpace (the hub marker followed by its sub-line with no space: found, PASS)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
if (want('c37')) {
  // S2-1: Do not disturb turned off between the cards (the zen reads: pre-flight 1, ST-OFF 1, ST-ON 0): ST-OFF passes, ST-ON fails
  // "Do not disturb is off" before any input of its own; stopped at ST-ON.
  const X = fakeRun('scenario-dndmid.json', ['-SelfTest']);
  const L = resLines(X);
  const z3 = X.tr.findIndex((x) => x[0] === 'ZEN' && x[1] === 3);
  const after = z3 < 0 ? [] : X.tr.slice(z3 + 1);
  const iFinal = after.findIndex((x) => x[0] === 'shell' && x[1] === 'am force-stop ' + PKG);
  const t = { exit5: X.code === 5, firstPass: (L[2] || '').startsWith('- ST-OFF: Pass · '), dndFail: (L[3] || '').startsWith('- ST-ON: Fail · Do not disturb is off · '),
    stopped: L.includes('RESULT: FAIL (1 of 2 cards passed; stopped at ST-ON)'), noInput: z3 > 0 && iFinal >= 0 && !after.slice(0, iFinal).some((x) => x[0] === 'shell' && (isInput(x[1]) || x[1].startsWith('am ') || x[1].includes('uiautomator'))) };
  ok('c37 dndMid (Do not disturb off between two cards: the next card fails "Do not disturb is off" before any input)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
if (want('c38')) {
  // S2-5: the map's chatNewer starts at y 2250, below the hub's page box (bottom 2180): the card fails before any swipe.
  const X = fakeRun('scenario-default.json', ['-SelfTest'], null, { mapEdit: (m) => { m.swipes.chatNewer.y1 = 2250; } });
  const L = resLines(X);
  const t = { exit5: X.code === 5, failLine: (L[2] || '').startsWith('- ST-OFF: Fail · the swipe of the map is outside the page box (Developer) · '), noSwipe: !shells(X).some((c) => /^input swipe /.test(c)) };
  ok('c38 swipeOutside (a map swipe whose y lies outside the page box: Fail, no swipe sent)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
if (want('c39')) {
  // S2-6: the sweep of old reads at the start of an auto run (a hook run: hook-auto-<stamp> folders only), before the pre-flight (Do not
  // disturb off ends this run there).
  const ROOT = (root) => join(root, 'Claude outputs', 'adbwalk');
  const PRE = (root) => {
    const mk = (d, f) => { mkdirSync(join(ROOT(root), d, dirname(f)), { recursive: true }); writeFileSync(join(ROOT(root), d, f), '<hierarchy/>'); };
    mk('hook-auto-20260101-0000', 'ui-01.xml'); mk('hook-auto-20260101-0000', 'ui-0042.xml'); mk('hook-auto-20260101-0000', 'walk.log');
    mk('hook-auto-20260101-0001', 'ui-01.xml'); mk('hook-auto-20260101-0001', 'keep-ui.txt');
    mk('hook-auto-20260101-0002', 'sub/ui-01.xml'); mk('auto-20260101-0003', 'ui-01.xml'); mk('hook-auto-20260101-0004', 'ui-1.xml'); mk('notes', 'ui-01.xml');
    // #46 r3: old check pictures go in every folder of the kind (the marker too); a LINK named like a run folder keeps its target's files.
    mk('hook-auto-20260101-0000', 'shot-autochk-01.png'); mk('hook-auto-20260101-0001', 'shot-autochk-02.png'); mk('hook-auto-20260101-0000', 'shot-auto-st-off.png');
    mk('linked', 'ui-01.xml'); mk('linked', 'shot-autochk-03.png'); symlinkSync(join(ROOT(root), 'linked'), join(ROOT(root), 'hook-auto-20260101-0005'), 'dir');
    // A FILE link named ui-02.xml in an old run folder (round 4): the link and its target are left alone.
    mk('linked2', 'target.xml'); symlinkSync(join(ROOT(root), 'linked2', 'target.xml'), join(ROOT(root), 'hook-auto-20260101-0000', 'ui-02.xml'), 'file');
  };
  const X = fakeRun('scenario-dndoff.json', ['-SelfTest'], null, { pre: PRE });
  const has = (d, f) => existsSync(join(ROOT(X.root), d, f));
  const t = { swept: !has('hook-auto-20260101-0000', 'ui-01.xml') && !has('hook-auto-20260101-0000', 'ui-0042.xml') && has('hook-auto-20260101-0000', 'walk.log'),
    markerKept: has('hook-auto-20260101-0001', 'ui-01.xml'), othersKept: has('hook-auto-20260101-0002', 'sub/ui-01.xml') && has('auto-20260101-0003', 'ui-01.xml') && has('hook-auto-20260101-0004', 'ui-1.xml') && has('notes', 'ui-01.xml'),
    chkSwept: !has('hook-auto-20260101-0000', 'shot-autochk-01.png') && !has('hook-auto-20260101-0001', 'shot-autochk-02.png') && has('hook-auto-20260101-0000', 'shot-auto-st-off.png'),
    linkKept: has('linked', 'ui-01.xml') && has('linked', 'shot-autochk-03.png'),
    fileLinkKept: has('linked2', 'target.xml') && (() => { try { return statSync(join(ROOT(X.root), 'hook-auto-20260101-0000', 'ui-02.xml')).isFile(); } catch { return false; } })(),
    logged: /sweep: 4 old files \(screen reads, check pictures\) of earlier auto runs deleted/.test(X.walkLog) };
  ok('c39 oldReads (the ui-NN.xml of an older hook-auto run folder without keep-ui.txt are deleted; nothing else)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
if (want('c40')) {
  // C2-NIT3: a page box whose top is y 100 (band to 250) and the Developer row at y 260..410 (centre 335): above the floor of 450, so it is
  // swiped lower first and tapped below the floor.
  const X = fakeRun('scenario-hubfloor.json', ['-SelfTest']);
  const h = tapPts(X).find((q) => q.at === 'hub' && q.hit === 'developer');
  const i = X.tr.findIndex((x) => x[0] === 'TAP' && x[1] === 'hub');
  const t = { pass: X.code === 0, swipedFirst: i > 0 && X.tr.slice(0, i).some((x) => x[0] === 'SCROLL' && x[1] === 'hub'), belowFloor: !!h && h.y >= FLOOR, allBelowFloor: tapPts(X).filter((q) => q.at === 'hub' || q.at === 'dev').every((q) => q.y >= FLOOR) };
  ok('c40 floor (a row inside the box and below its band but above y 450: swiped lower first, every tap below the floor)', F(t).length === 0, JSON.stringify(F(t)) + ' tap=' + JSON.stringify(h) + detail(X));
}
if (want('c41')) {
  // S2-4: the Developer page moves by 300 px during the state pull a (as a growing log box can): every row tap follows a fresh read, so each
  // tap hits its own row; PASS.
  const X = fakeRun('scenario-devshift.json', [], plan('plan-two.json'));
  const t = { pass: X.code === 0 && resLines(X).includes('RESULT: PASS (2 of 2 cards)'), shifted: X.tr.some((x) => x[0] === 'SHIFT'), rightRows: JSON.stringify(rowTaps(X)) === JSON.stringify(['mediaautoword', 'mediasettings', 'mediaresend', 'mediaautoword', 'mediasettings', 'mediaresend']),
    noMiss: !X.tr.some((x) => x[0] === 'TAP' && x[1] === 'dev' && /^miss/.test(x[2])) };
  ok('c41 freshRead (the page moves during the state pull: each row tap follows a fresh read and hits its row; PASS)', F(t).length === 0, JSON.stringify(F(t)) + ' taps=' + JSON.stringify(rowTaps(X)) + detail(X));
}

/* ───────────── reader P round 2 */
failCase('c42', 'safetyNotProven (historylock tapped, its proof restart not proven: the WARNING line names it "not proven" in results.md and on the console)', 'scenario-noproof.json', [],
  JSON.stringify({ schema: 1, batch: 'safenp', cards: [{ id: 'HL-OFF', rows: { historylock: 0 }, expect: ['[FLAGS] safeappid=1 safestorage=1 safepick=1 nativeconfirm=1 historylock=0 winappmarker=1'] }] }), 'HL-OFF', 'restart not proven',
  (X, L) => ({ rows: L.includes('Rows that now differ from the start: historylock (start 1, now not proven)'), warn: L.includes(safetyLine(['historylock'])) && consLine(X, safetyLine(['historylock'])) === 1 }));
if (want('c43')) {
  // P3: the auto screenshot that is not verified is deleted: (a) a foreign window right after the screencap of ST-OFF; (b) the pull of the
  // ST-OFF screenshot fails after it wrote a partial file. Both: "screenshot: none" for ST-OFF, no shot-auto-st-off.png; the run goes on.
  const one = (sc) => { const X = fakeRun(sc, ['-SelfTest']); const L = resLines(X); return { X, t: { none: (L[2] || '').startsWith('- ST-OFF: Pass · ') && (L[2] || '').endsWith(' · screenshot: none'), noFile: !X.files.includes('shot-auto-st-off.png'), secondKept: X.files.includes('shot-auto-st-on.png'), pass: X.code === 0 } }; };
  const a = one('scenario-foreignshot.json'), b = one('scenario-failshot.json');
  a.t.noPull = !a.X.tr.some((x) => x[0] === 'pull' && x[1] === PHONE_SHOT && /shot-auto-st-off\.png$/.test(x[2]));
  const t = {}; for (const [k, v] of Object.entries(a.t)) t['foreign.' + k] = v; for (const [k, v] of Object.entries(b.t)) t['failPull.' + k] = v;
  ok('c43 shotUnverified (a foreign window after the screencap, a failed pull: "screenshot: none", no PNG left, the run goes on)', F(t).length === 0, JSON.stringify(F(t)) + detail(F(t).some((k) => k.startsWith('foreign.')) ? a.X : b.X));
}
if (want('c3c')) {
  // P6: the memlean line comes right after every cold start (before any HOME key): the mediagate2 plan still passes, each memlean proof
  // with the values of its own process.
  const X = fakeRun('scenario-memleanstart.json', [], plan('walk-mediagate2.plan.json'));
  const L = resLines(X);
  const t = { pass: X.code === 0 && L.includes('RESULT: PASS (6 of 6 cards)'), offProof: (L[5] || '').startsWith('- A-TOUR-OFF-SW: Pass · proof: [P1] flags memlean memcollect=0 cachetrim=0 invskipblock=0 · '),
    homeSent: X.tr.some((x) => x[0] === 'shell' && x[1] === 'input keyevent 3') };
  ok('c3c memleanAtStart (a scenario run with no targeted break: the memlean line right after each cold start, the mediagate2 plan still passes)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}

/* ───────────── #46 round 3 */
if (want('c45')) {
  // P3-1 / P4-1: the map's chatOlder starts at y 470 (inside the Developer page box and in its band, below the 450 floor): Fail before that
  // swipe (so the band, not only the floor, refuses it).
  const X = fakeRun('scenario-default.json', ['-SelfTest'], null, { mapEdit: (m) => { m.swipes.chatOlder.y1 = 470; } });
  const L = resLines(X);
  const t = { exit5: X.code === 5, failLine: (L[2] || '').startsWith('- ST-OFF: Fail · the swipe of the map is outside the page box (v1hints) · '), noOlder: !shells(X).some((c) => /^input swipe [0-9]+ 470 /.test(c)) };
  ok('c45 swipeInBand (a map swipe that starts in the band of the page box: Fail, that swipe never sent)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
failCase('c46', 'focusBeforeRowTap (a foreign window at the focus check right before a row tap: Fail, NO tap, the row back to its old state)', 'scenario-focusrowtap.json', [], plan('plan-two.json'), 'A-SW-OFF', 'foreign window in front (no tap on the row mediaautoword)',
  (X, L) => ({ noDevTap: taps(X, 'dev').length === 0, rowsNone: L.includes('Rows that now differ from the start: none') && consLine(X, 'Rows that now differ from the start: none') === 1, pullALabel: !(L.find((l) => l.startsWith('- A-SW-OFF: ')) || '').includes('pull a, before the tap') }));
if (want('c47')) {
  // S3-6 + S3-5: a FOLDER results.md appears in the run folder at pull a: the provisional write before the row tap fails, so the card fails
  // with NO tap; the final write fails twice, the transfer copy is still written, the console still has the rows and RESULT lines.
  const X = fakeRun('scenario-resultsdir.json', ['-SelfTest']);
  const R0 = 'Rows that now differ from the start: none', RF = 'RESULT: FAIL (0 of 2 cards passed; stopped at ST-OFF)';
  const tr = resLines({ res: X.transfer['selftest-auto-results.md'] || '' });
  const t = { noDevTap: taps(X, 'dev').length === 0, failCons: consLine(X, '[auto ST-OFF] Fail - the results file could not be written: no tap') === 1, consRows: consLine(X, R0) === 1 && consLine(X, RF) === 1,
    copy: tr.includes(R0) && tr.includes(RF) && tr.includes('- ST-OFF: Fail · the results file could not be written: no tap · wanted: [FLAGS] v1hints=0; logged: [FLAGS] v1hints=1 · screenshot: none'),
    warn: consLine(X, 'WARNING: results.md could not be written in the run folder: the lines above are the results') === 1, exit5: X.code === 5 };
  ok('c47 resultsUnwritable (no run-folder results.md can be written: no row tap; the copy and the console still get the results)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
if (want('c48')) {
  // C3-NIT2: the walk is KILLED at the zen read of the second card: the provisional results.md already shows ST-OFF as passed.
  const X = fakeRun('scenario-killzen.json', ['-SelfTest']);
  const L = resLines(X);
  const t = { killed: X.tr.some((x) => x[0] === 'SIGKILL'), pass1: (L[2] || '').startsWith('- ST-OFF: Pass · proof: [FLAGS] v1hints=0 · '), prov: L.includes(provisional(1, 2)), notRun: L[3] === '- ST-ON: Not run' };
  ok('c48 passProvisional (killed at the start of the second card: the provisional results.md has the first card as passed)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
if (want('c37b')) {
  // C3-NIT5: the zen_mode read of the second card fails (exit 1): its own reason.
  const X = fakeRun('scenario-zenfail.json', ['-SelfTest']);
  const L = resLines(X);
  const t = { exit5: X.code === 5, reason: (L[3] || '').startsWith('- ST-ON: Fail · the Do not disturb state could not be read · '), firstPass: (L[2] || '').startsWith('- ST-OFF: Pass · ') };
  ok('c37b dndReadFail (a failed zen_mode read at a card: "the Do not disturb state could not be read")', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
if (want('c49')) {
  // C3-NIT6: a second WebView in the hub dump (a larger scroller and a leaf "Developer" of its own): only the hub's WebView is searched:
  // the hub row is tapped, PASS (unscoped, the two unrelated "Developer" nodes would make the entry ambiguous).
  const X = fakeRun('scenario-otherwv.json', ['-SelfTest']);
  const t = { pass: X.code === 0 && resLines(X).includes('RESULT: PASS (2 of 2 cards)'), hubRowTapped: taps(X, 'hub').length === 2 && taps(X, 'hub').every((x) => x[2] === 'developer') };
  ok('c49 otherWebView (a "Developer" leaf in another WebView of the dump is never used: the hub row is tapped, PASS)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}

/* ───────────── #46 round 4 */
failCase('c50', 'hubTwoWebViews (hub markers in two WebViews, the other one first with a "Developer" TextView: Fail ambiguous, no hub or row tap)', 'scenario-otherwvhub.json', ['-SelfTest'], null, 'ST-OFF', 'the Account hub is ambiguous in the screen read',
  (X) => ({ noHubTap: taps(X, 'hub').length === 0, noDevTap: taps(X, 'dev').length === 0 }));
if (want('c51')) {
  // S4-1 (c): the hub's only "Developer" node is a TextView (not a clickable Button): not the entry: the Developer-mode STOP line, no tap.
  const X = fakeRun('scenario-hubdevtext.json', ['-SelfTest']);
  const t = { stop: X.cons.filter((l) => /^STOP: Developer mode is off /.test(l.trim())).length === 1, noHubTap: taps(X, 'hub').length === 0, notZero: X.code === 5 };
  ok('c51 hubDevText (the hub\'s "Developer" node is a TextView: no entry, the STOP line, no tap)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
failCase('c52', 'devTwoCards (the card title in two WebViews of the Developer page: Fail ambiguous, no row tap)', 'scenario-devtwocard.json', ['-SelfTest'], null, 'ST-OFF', 'the Developer page is ambiguous in the screen read',
  (X) => ({ noDevTap: taps(X, 'dev').length === 0 }));
if (want('c53')) {
  // C4-NIT1: the focus fails right before the row tap and the walk is KILLED at its next adb call: the put-back state is already on disk
  // (the provisional results.md names no row).
  const X = fakeRun('scenario-putbackkill.json', [], plan('plan-two.json'));
  const L = resLines(X);
  const t = { killed: X.tr.some((x) => x[0] === 'SIGKILL'), noDevTap: taps(X, 'dev').length === 0, rowsNone: L.includes('Rows that now differ from the start: none'), prov: L.includes(provisional(0, 2)) };
  ok('c53 putBackOnDisk (killed right after a failed focus check before a row tap: results.md names no row)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
if (want('c54')) {
  // C4-NIT4: neither the run-folder results.md (a folder appears at pull a) nor the copy (a folder in its place) gets the final text: exit 1.
  const STUCK = (root) => { const d = join(root, 'Claude outputs', 'adbwalk', '_transfer-hook', 'selftest-auto-results.md'); mkdirSync(d, { recursive: true }); writeFileSync(join(d, 'x'), 'x'); };
  const X = fakeRun('scenario-resultsdir.json', ['-SelfTest'], null, { pre: STUCK });
  const t = { exit1: X.code === 1, warnRun: consLine(X, 'WARNING: results.md could not be written in the run folder: the lines above are the results') === 1,
    warnCopy: X.cons.some((l) => /^WARNING: the copy .*selftest-auto-results\.md could not be written/.test(l.trim())), noDevTap: taps(X, 'dev').length === 0 };
  ok('c54 noFinalText (neither results.md nor the copy holds the final text: exit 1)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}

/* ───────────── reader P round 4 */
if (want('c55')) {
  // P4-1: a hub box from y 100 (band to 250), the Developer row at 260..410 (it needs chatOlder) and the map's chatOlder starting at y 300:
  // below the band but above the floor of 450: Fail before that swipe.
  const X = fakeRun('scenario-hubfloor.json', ['-SelfTest'], null, { mapEdit: (m) => { m.swipes.chatOlder.y1 = 300; } });
  const L = resLines(X);
  const t = { exit5: X.code === 5, failLine: (L[2] || '').startsWith('- ST-OFF: Fail · the swipe of the map is outside the page box (Developer) · '), noSwipe: !shells(X).some((c) => /^input swipe [0-9]+ 300 /.test(c)) };
  ok('c55 swipeFloor (a map swipe point inside the box and below its band but above y 450: Fail, that swipe never sent)', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}
if (want('c56')) {
  // P4-2: a second WebView with a LARGER scroller (from y 88) and the Developer row at y 400 of the hub: the page box is the hub's own
  // (from 332), so the row is in its band: a swipe first, the tap at y >= 332 + 150.
  const X = fakeRun('scenario-otherwvband.json', ['-SelfTest']);
  const h = tapPts(X).find((q) => q.at === 'hub' && q.hit === 'developer');
  const i = X.tr.findIndex((x) => x[0] === 'TAP' && x[1] === 'hub');
  const t = { pass: X.code === 0, swipedFirst: i > 0 && X.tr.slice(0, i).some((x) => x[0] === 'SCROLL' && x[1] === 'hub'), tapBelowBand: !!h && h.y >= 332 + BAND };
  ok('c56 pageBoxScope (a larger scroller in another WebView is not the page box: the hub row is swiped out of the band first)', F(t).length === 0, JSON.stringify(F(t)) + ' tap=' + JSON.stringify(h) + detail(X));
}
if (want('c57')) {
  // P4-N2: the walk is KILLED while the fake serves the row's input tap (the tap is stored): results.md already names the row "not proven".
  const X = fakeRun('scenario-killintap.json', ['-SelfTest']);
  const L = resLines(X);
  const t = { killed: X.tr.some((x) => x[0] === 'SIGKILL'), stored: rowTaps(X).length === 1, rows: L.includes('Rows that now differ from the start: v1hints (start 1, now not proven)'), prov: L.includes(provisional(0, 2)) };
  ok('c57 killInTap (killed while the row tap is served: results.md names the row "not proven")', F(t).length === 0, JSON.stringify(F(t)) + detail(X));
}

const fails = results.filter(([, v]) => !v).length;
console.log('\nb-auto-run: ' + (results.length - fails) + ' / ' + results.length + ' ok' + (fails ? ' — ' + fails + ' FAIL' : ''));
process.exit(fails ? 1 : 0);
