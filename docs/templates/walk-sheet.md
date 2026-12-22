# Walk sheet — template (spec)

**The older form (an HTML sheet; Markdown sheets replaced it from 2026-10, the card page from 2026-11-27; the next section wins):** a walk sheet is ONE self-contained HTML file, `docs/walk-artifact-<batch>[-<platforms>].html`. **Copy the newest
sheet as the model** — today `docs/walk-artifact-1094-win-android.html` (Windows + Android) or
`docs/walk-artifact-1086.html` (Mac + iPhone, the office). Change the header, the `ROWS` array AND every hard-coded
batch value outside them: the `<title>`, the `Walk #…` label in the Copy-results text, the `localStorage` key (a new
key per sheet, or old marks leak in), and the expected smoke count in "Before you start". Then search the file for the
old batch number — 0 hits.
Publish it as an Artifact when Damir walks away from the PC.

## The page and the walk rules up to 2026-11-29 (they win over the older spec of this file where they differ)
Today a walk sheet is a Markdown file `docs/walk-<batch>.md` with the same rows as its page (an Artifact); the HTML spec
below is the older form. The model: `docs/walk-train2.md` and its page "Spixi walk — train 2" (the card format Damir
asked for on 2026-11-27, `claude/talk-rulings-2026-11-27-c.md`; Ctrl+F5 of 2026-11-24, item `n-20261124-walk-ctrlf5-rule`, three walk lessons of 2026-11-28, #1976, #1977, and three of 2026-11-29, WALK #2163).
- **One card per row, no tables.** Each card has numbered steps, a line "You should see: …" under EACH step, a Copy
  button for each command, Pass / Fail / N/A, a note, and the page has "Copy results".
- **Windows rows start Spixi with Ctrl+F5** (Start Without Debugging; Visual Studio still builds, never `dotnet build`,
  #663). F5 only when a row needs the debugger. An F5 end with `0xC000001D` or `ExecutionEngineException` is run again
  with Ctrl+F5 before it is logged as an app fault (#1844 (1), #1904).
- **`adb install` does not start the app.** The card after an install says "Open Spixi on the phone" (#1977 (0), T-4).
- **A log extract that a walk needs goes to a FILE**, never the clipboard: the command writes it under
  `C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer\` and prints its line count, and
  the card asks for that count (#1976: two notes held terminal text in place of the lines).
  A step that reads the log reads the whole log file of THAT run, found by its time: Spixi starts a new log file at each
  start, so a count in the log of the run before finds nothing (WALK #2163, `fixb6` W-4, W-5).
- **No step needs the clipboard after a Copy button of the same card was pressed:** a Copy button replaces what the next
  step must paste (WALK #2163, `imgurl` W-5: the URL was gone).
- **A wipe line does not fail when the folder is not there:** `if (Test-Path $d) { Remove-Item -Recurse -Force $d }`. Else
  a first build shows an error that is not the app's (WALK #2163, A-BUILD-BASE).
- **The dev seed button is pressed ONCE.** A seed run is slow and shows no progress; the card says "press it once and
  wait" and what shows when the run is done (#1977 (2): two presses gave three runs at once).
- ⚠ The model sheet predates some of these rules: its T-4 says "Spixi starts" after `adb install`, Q2-0 / Q2-W7 /
  Q2-S3 copy the log extract to the clipboard, and Q2-S1 does not say "press it once"; its wipe line has no `Test-Path`,
  and its log lines search every `ixian*.log`, not the file of that run. Fix them in your copy.

## Automatic cards (batch walkauto; the Android walk on the Galaxy A52s)
A walk may carry a plan file `docs/walk-<batch>.plan.json` beside its sheet. The script `scripts/device/adb-walk.ps1 -Plan <file>`
then does the switch cards of the plan with no tap and no typed line from Damir: per card it restarts Spixi, reads the rows' state
lines, opens Account › Developer by its fixed texts, taps only the rows whose state differs, saves a screenshot, and (when it tapped a
row) restarts again; it proves each wanted state with the app's own state line. It writes ONE results file and copies it to
`Claude outputs\_transfer\<batch>-auto-results.md`; it stops at the first fault (the cards after it are "Not run").
- **The page has an AUTO card** before the hand cards (one per plan file, see below). Its one step is the command (on the page a full
  line: the batch name in place of `<batch>`, no placeholder):
  ```
  $T = "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Claude outputs\_transfer"; New-Item -ItemType Directory -Force $T | Out-Null; powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\scripts\device\adb-walk.ps1" -Plan "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\docs\walk-<batch>.plan.json" 2>&1 | Tee-Object -FilePath "$T\<batch>-auto-console.txt"; "exit=" + $LASTEXITCODE
  ```
  You should see: the line **RESULT: PASS** and **exit=0** (both: exit=0 alone is not enough). Then: "Tell the main chat that the results
  file is in _transfer". After Ctrl+C or a closed window the results file says `RESULT: FAIL (… stopped at <ID>)` or `RESULT: FAIL
  (the run did not finish …` and names the rows that may be changed; with no results file in _transfer, look for `results.md` in the
  newest run folder `C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi\Claude outputs\adbwalk\auto-…` (the console names it) (none there either = the run changed no row); give the main chat
  `<batch>-auto-console.txt` too, and do the put-back card. The main chat reads
  `<batch>-auto-results.md` and records each card's line; a Fail line names the card, the reason, the wanted and the logged state lines.
- **What may go into a plan:** only Developer rows of the card "Release flags (a change acts after a restart)" set to 0 or 1, by their
  short name (the table `$script:AutoRows` of the script), and the state lines that prove them (the table `$script:AutoShapes`: fixed
  words and 0 / 1). A card with no rows only checks its state lines (a BUILD check).
- **What may NOT go into a plan:** any other tap, text or screen (a chat to read, a picture to look at, Account › Privacy, a send, a
  restore), a row of another card or page, a memory tour, a Windows step. Those stay hand cards. A walk whose switch steps sit between
  hand steps (a tour between OFF and ON) gives each run of switch steps its own plan file (`docs/walk-<batch>-<n>.plan.json`, n = 1, 2, …)
  and its own AUTO card (AUTO-1, AUTO-2, …) at that place; the plan's `batch` is `<batch>a<n>` (e.g. `mediagate2a1`), so each AUTO card
  has its own results file in _transfer. The command of AUTO-n uses `-Plan …\docs\walk-<batch>-<n>.plan.json` and the console file
  `$T\<batch>a<n>-auto-console.txt` (each card its own full line on the page).
- **Before AUTO:** Developer mode is ON (the script never does the 10 taps; with it off the run stops with one line), the Spixi language
  is English (the script looks for the English texts), the phone is on USB, unlocked, Do not disturb ON with no exceptions and no end
  time (the run stops when it is off; a notification could take a tap), App lock Off, Account opened once by hand (a one-time sheet
  such as "How people find you" is then gone), and no contact of the test account calls during the run (close Spixi on the other
  test devices: an incoming call page would lie over the Account hub). The rows the plan sets STAY set after the run: the put-back card sets them back.
- **The proof after a merge of the script:** the self-test line (`-SelfTest` in place of `-Plan <file>` in the command above; batch
  `selftest`: its files are `_transfer\selftest-auto-results.md` and, by the tee, `selftest-auto-console.txt`) turns the
  row "New-word tips (V1A)" OFF and ON again and passes only when the row is as it was at the start: the row must be ON before it (with
  it OFF the self-test ends `RESULT: FAIL (2 of 2 cards passed; a row differs from the start)` and leaves the row ON).
- **Read the exit before you report:** `exit=0` with the line `RESULT: PASS` = every card passed; `exit=5` = a card failed or did not
  run (the results file says which), or the self-test's row differs from the start; `exit=1` = a driver failure, a restore failure (results.md then ends with the line `RESTORE FAILED: …`)
  or the run did not start its cards: read the console; a results file, if there is one, names the cards that ran.

## The count line of a compare card (A-CMP)
The parser writes the heading of the compare section with a minus sign (U+2212): "Difference (this run − the other run)". A count line
searches the part BEFORE the sign, so the same line works whatever sign the heading has (WALK #2344: a search with a hyphen found 0):
```
(Select-String -Path (Join-Path $T '<batch>-compare-summary.md') -SimpleMatch 'Difference (this run ').Count
```
You should see: **1**.

## Structure (keep it)
- Title `Walk #<batch> — <platforms>`, one-line sub: what this walk checks.
- **Before you start** (ordered list): pull / apply → FULL pipeline (bundle BEFORE shells) → smoke, expect
  `smoke test CLEAN — <n> pass` (0 failures, #2192) = "your last count + this round's new checks" → wipe `Spixi\obj` +
  `Spixi\bin` if C# changed — and on iPhone / Mac / Android also when the html changed (incremental builds do not repackage
  Raw html, #320/#449) → the build commands per platform (Windows = Visual Studio builds and the walk starts Spixi with **Ctrl+F5** (#1844 (1)), **never `dotnet build`** #663; Android
  `dotnet build Spixi\Spixi.csproj -f net10.0-android -c Debug` then `-t:Run`; iPhone `devicectl`; Mac
  `-f net10.0-maccatalyst`) → "this is the first compile of this C#; a build error is this batch's bug" →
  "Mark each row, then tap Copy results and paste them in the chat". **The page shows every set-up command of its sheet
  in full** — the commands that make the build, the zip or the seed the rows use, and the commands of a second data
  folder — not only the rows and a file name: a row cannot pass when the page does not say how to make what it needs
  (WALK #1828: A-BUILD of `fixb3` was first N/A because the page did not give the commands that make
  `fixb3-walk-app.zip`; the lesson recorded in WALK #1828).
- **Rows** = a JS array `ROWS` of `{id, t: title, w: where (platform/device), d: Do, p: Pass when, n: NEW 1/0}`.
  - The FIRST row is `BUILD`. Its "Pass when" names something only THIS build shows (a changed screen, a new log line or
    probe tag) — "builds and starts" is not proof, because a stale shell starts too (#663). It is the setup check before
    any row can blame the code. ⚠ The two model sheets predate this rule: `walk-artifact-1086.html` has no BUILD row and
    `walk-artifact-1094-win-android.html` has a weak one ("builds and starts") and no html-wipe step for Android — fix
    both in your copy.
  - One row per item; the id = the finding id or DECISIONS number (`B6w`, `1091f`).
  - "Pass when" is observable on the device (what the eye or a log line shows), never "works".
  - A row that needs a log line names the probe tag (`[CALLSWAP]`, `[CDPERF]`) and what it must read.
  - **A row that needs a NEW account** (a first-run default, a restore, a fresh install) says that the new account is made
    in a SECOND data folder (Windows: `ixian.cfg`, `spixiUserFolder`; the commands are on the page), never by "Delete
    account" + create in the test account. Source: the walk of the Defaults batch (`defaultsb`, `claude/talk-rulings-2026-11-22-walk.md`):
    Damir made the new account by "Delete account" in the MAIN data folder; the create after the delete hit a caught
    `DirectoryNotFoundException` (#584); also not shown by the log: W-3 (10 minutes idle did not fit), W-4 (no restore),
    W-9. On Android a fresh account needs an emulator or a spare phone (`claude/talk-session-status.md`, Sessions,
    `defaultsb`).
    **Windows: where the page store and `ixian.cfg` live** (WALK #1835; L293 as changed by batch `winstore`, #2269, L368):
    with the switch `WinStoreFolder` ON (the default from the build that holds `winstore`) the page store of EVERY data folder is
    outside the build folder, in `%LOCALAPPDATA%\Spixi\WebView2\` in a sub-folder named by the 32 characters of the file
    `webview-store.id` of that data folder (`Documents\Spixi\webview-store.id` for the test account; a second data folder has
    its own). So a wipe of `Spixi\bin` no longer touches the page store, and a second data folder no longer clears the test
    account's keys. `ixian.cfg` is still in the build folder (`Spixi\bin\x64\Debug\net10.0-windows10.0.19041.0\win-x64\ixian.cfg`,
    read from the app's working folder, `Spixi/Meta/Config.cs:112`, `:150-152`, `:258`): the wipe still DELETES it, so every
    `ixian.cfg` step stays a full PowerShell line with the full path and no placeholder (no `<…>`, no "open or create the
    file"): one line each for setting the folder, the restore folder and removing the line. A sheet therefore (1) needs no
    copy and no put-back of the page store for a wipe or for a second data folder any more; L149 stays: a row that changes
    page data copies the data folder AND the page stores with one fixed full line (`$s = "$env:LOCALAPPDATA\Spixi\WebView2";
    if (Test-Path $s) { Copy-Item -Recurse $s ("$env:USERPROFILE\Documents\Spixi-webview2-copy-" + (Get-Date -Format yyyyMMdd-HHmm)) }`);
    (2) a row that needs an EMPTY store for the test account deletes that account's sub-folder on purpose with one full line,
    Spixi closed (the wipe no longer does it by accident); (2a) the NATIVE settings (App lock, Developer mode, the switches)
    are still ONE file for every data folder (`preferences.dat` of MAUI under local app data; the stored password is in a second
    shared store): a create or a "Delete account" in a second data folder changes them for the test account too, so such a row
    copies that file first, keeps its path, and puts it back after (`docs/walk-winstore.md` S-1 / W-13), and says that the test
    account asks for its password once; (3) a build BEFORE `winstore` (or the switch OFF, `[WVSTORE]
    folder=old`) still keeps the store beside `Spixi.exe` (`…\win-x64\Spixi.exe.WebView2\EBWebView`), where the old rule holds:
    the wipe empties it, copy it AFTER the first start from that fixed full path (never by a search), and "start the old build
    first" cannot follow a wipe. The first start of the build that holds `winstore` shows an empty page store ONCE (the old
    store is not moved, #1969 option B): W-1 of that walk says what the page-store values read (Load pictures On, List density
    Comfortable, WALK #1835 W-1); a native value noted at the first start of the new build is the test account's own value
    and serves the put-back row — when the batch changes no native value of an EXISTING account; a batch that changes a
    native value of an existing account compares with the test account's known setting instead; and when an earlier walk
    changed the test account's value, W-1 is information only (note the value, mark P when noted; the put-back row restores
    what W-1 saw; `docs/walk-defaultsb.md` W-1). A row that may be walked alone
    again names the rows it needs first, and the clean-up of the second data folders comes before it. The model sheets: `docs/walk-fixb4.md` (Windows set-up) and
    `docs/walk-defaultsb.md`.
- **Marks**: Pass / Fail / N/A buttons + a note on EVERY row, PASS included (#843). State in `localStorage` under a
  per-sheet key, wrapped in try/catch.
- **Sticky bar**: live tally `n P · n F · n N/A · n left` · Clear (double-tap) · **Copy results**.
- **Copy format**: `Walk #<batch> (<platforms>): p P · f F · n N/A`, then one line per row `ID P|F|N/A|— — note`.
- Tokens on `:root`, dark via `prefers-color-scheme` + `[data-theme]`, 760 px column, 16 px gutter.

## After the walk
1. Damir pastes the copied results.
2. Write the verdict as a DECISIONS row `WALK #<batch> (<platforms>): n P · n F · n N/A` — PASS list, FAIL list with
   first reads (NOT verified, #294), unmarked rows named, what goes to the next session. A big walk also gets
   `docs/walk-verdict-<place>-<date>.md`.
3. Each fail: mechanism first (log, recording, measurement) before a fix. "Did not reproduce" is not fixed.
4. Update the DoD rows the walk closes (`docs/release-readiness.md`).
