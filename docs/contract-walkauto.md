# Agent contract — walkauto

The lead (Claude Opus) wrote this BEFORE any agent started (`docs/orchestration.md` § 4). Every agent gets this file plus its own row.
An agent that needs a file outside its row stops and asks the lead. Prompt: project doc `claude/session-walkauto-prompt.md`
(rulings #2343, #2345 (3), #2346, quoted there; not in the repo).

## 1 · Base
- Tree: `work/walkauto` @ `5b12266b` ("Merge pull request #40 from Rexoflex/work/mediagate2") · baseline: `smoke test CLEAN — 8181 pass`
  (0 failures) · CSH 1142 · tools from `npm ci` (jsdom 29.1.1) · pwsh 7.4.6 (Linux) for the by-hand executing twins · .NET SDK 10.0.115.
- Must hold for everyone: tooling only — NO file under `Spixi/**`, `src/**`, Ixian-Core, any shell or bundle, `.github/**`,
  `scripts/quality/**`, `scripts/csh/**`; the files of the sessions `idlefix` and `bgpause` are not touched (`SpixiFlags.cs`,
  `SwitchRowRules.cs`, `dev.html`, `chat.html`, `MauiProgram.cs`, `App.xaml.cs`, `settings-screens.js`, the strings). No commit, no push,
  no full smoke. A comment says what or why, never history (R2). Each agent works in ITS OWN copy of the tree (below) and runs only its
  own pins (`node scripts/run-pins.mjs --root <copy> <dir/mod>`; the by-hand twins with `--pwsh pwsh`).
- The standing safety rules of `scripts/device/adb-walk.ps1` (its head comment) hold and are NOT weakened: one pinned package
  (`com.ixilabs.spixi.dev`), the model check of `a52s.json` (`SM-A528B`), the allow-list `Assert-AdbCommand`, no `input text`, no uninstall,
  no `pm clear`, no `run-as`, input events and screen reads only when our activity has the focus, phone files only under
  `/data/local/tmp/adbwalk-*`, the log pull filtered ON THE PHONE. No new door into the app (no intent extra, no verb).

## 2 · Items and ownership (file scopes are disjoint)
| Item | Agent | Model (effort high) | Owns | Reads only | Owes | Tree copy / scratch |
|---|---|---|---|---|---|---|
| 1 + 2 (the script) | builder-a | Opus | `scripts/device/adb-walk.ps1` | everything else; `a52s.json` (NOT changed: no new key) | the code of § 3; a smoke of its own on the fake adb of builder-b when the lead hands it over | `/home/claude/wt-a` · `/home/claude/wt-a/_to_delete/a/` |
| pins | builder-b | Opus | NEW `scripts/pins-walkauto/**` (fake adb, fixtures, the plan fixture of mediagate2, the executing twin `b-auto-run.mjs`, the in-smoke source pin `a-auto.mjs`) | everything else | the pins of § 5, each with a deliberate break (#802), reported | `/home/claude/wt-b` · `/home/claude/wt-b/_to_delete/b/` |
| re-base | builder-d (after builder-a) | Sonnet | the old pins that hold the device scripts by hash or text: `scripts/pins-tourfix/**`, `pins-memtour/**`, `pins-walktools/**`, `pins-walktools2/**`, `pins-filewalk/**`, `pins-fixb3/c-walk.mjs`, `pins-perfb1toggle/b-walk.mjs`, `pins-photo1a/c-walk.mjs` | the new script | each pin green on the new script with the SAME rule; a note per changed constant ("re-based by walkauto: <what moved>") | `/home/claude/wt-d` |
| 3 (template, A-CMP) + export | lead | Opus | `docs/templates/walk-sheet.md`, `docs/contract-walkauto.md`, `docs/review-brief-walkauto.md`, P142, the gate doc section, the export docs, the ONE registration line in `scripts/smoke-test.mjs` | — | — | `/home/claude/spixi` |

## 3 · The interface (builder-a provides, builder-b consumes; changes only through the lead)

### 3.1 Parameters (new)
- `-Plan <path>` — a plan file (§ 3.4). Mode `auto`.
- `-SelfTest` — the built-in plan (§ 3.5). Mode `auto`.
- `-KeepUiRead` — debug: keep each raw screen read as `ui-NN.xml` in the run folder. Only with `-Plan` or `-SelfTest`.
- Usage error (exit 1, one line `adb-walk: <why>`, BEFORE any adb command): `-Plan` and `-SelfTest` together; either with `-Calibrate`,
  `-Flags`, `-Steps`, `-SeedIndex`, `-HistorySeed`, `-KillRenderer`, `-Apk` or `-Repeats`; `-KeepUiRead` without one of them; every plan
  fault of § 3.4. `-Serial` is allowed.

### 3.2 Tables in the script (exact variable names; the source pin reads them by text)
- `$script:AutoRows` — an `[ordered]@{ }`, one entry per Developer row of the card "Release flags (a change acts after a restart)",
  in the card's order, each on ONE line: `name = @{ Label = '<exact English label>'; Shape = '<shape key>'; Field = '<field>' }`.
  The 20 names, labels, shapes and fields: `/home/claude/scratch-research/state-lines.md` § 1 (the labels of `src/shells/dev.html`
  :270–277 and :293–310; the curly apostrophe of the S17 row and the em dashes are part of the label).
- `$script:AutoShapes` — an `[ordered]@{ }`, one entry per state line, each on ONE line:
  `key = @{ Text = '<the line with {field} for each 0|1 value>'; Trigger = '<start|chat|account|background>' }`. Keys and texts:
  `start16 '[FLAGS] securepass={securepass} mediagate={mediagate}'` start · `s17bridge '[FLAGS] s17bridge={s17bridge}'` start ·
  `s17moments '[FLAGS] s17moments={s17moments}'` start · `s20filesize '[FLAGS] s20filesize={s20filesize}'` start ·
  `s20g '[FLAGS] s20g={s20g}'` start · `v1ixihelp '[FLAGS] v1ixihelp={v1ixihelp}'` start · `v1hints '[FLAGS] v1hints={v1hints}'` start ·
  `safety '[FLAGS] safeappid={safeappid} safestorage={safestorage} safepick={safepick} nativeconfirm={nativeconfirm} historylock={historylock} winappmarker={winappmarker}'` start ·
  `autoword '[FLAGS] mediagate autoword={autoword}'` chat · `mediaword '[FLAGS] mediaword settings={settings} resend={resend}'` account ·
  `memlean '[P1] flags memlean memcollect={memcollect} cachetrim={cachetrim} invskipblock={invskipblock}'` background.
  Row → Field: securepass→securepass, mediagate→mediagate, s17→s17bridge, s17m→s17moments, s20size→s20filesize, s20g→s20g,
  v1ixihelp→v1ixihelp, v1hints→v1hints, the six safety rows→their own word, mediaautoword→autoword, mediasettings→settings,
  mediaresend→resend, memcollect/cachetrim/invskipblock→their own word.
- `$script:AutoNav` — the fixed navigation texts, the ONLY texts the script ever looks for to tap: `@{ Hub = 'How to use Spixi';
  Entry = 'Developer'; Card = 'Release flags (a change acts after a restart)' }`. No text from a plan file is ever tapped or searched.

### 3.3 Command shapes (exact; the allow-list holds exactly these new shapes and no wider one)
| What | The command |
|---|---|
| screen read | `shell` `uiautomator dump /data/local/tmp/adbwalk-ui.xml` |
| its pull | `pull /data/local/tmp/adbwalk-ui.xml <run folder>/ui-NN.xml` (NN = 2 to 4 digits; a pull of the ui file to any other name, or a pull of the shot / log file to a `ui-` name, is refused) |
| its removal | `shell` `rm -f /data/local/tmp/adbwalk-ui.xml` (after every read, in the pre-flight and in the finally) |
| the state pull | `shell` `logcat -d --pid=<pid> -v threadtime -s DOTNET:I \| grep -E '<AutoRe>' > /data/local/tmp/adbwalk-log.txt` — built by `Get-AutoPullCmd <pid>` and compared as a whole string, like `Get-LogPullCmd`; `$script:LogRe` and the old pull stay byte-identical |
| `<AutoRe>` | `$script:AutoRe` = `'^[0-9]{2}-[0-9]{2} [0-9:.]{12} +[0-9]+ +[0-9]+ [A-Z] DOTNET *: [0-9]{2}-[0-9]{2} [0-9:.]{8,16}\|[A-Za-z]{1,10}\|[0-9]{1,6}: (' + <the 11 shapes, each `{x}` → `[01]`, `[` `]` escaped, joined by `\|`> + ')$'`: fixed words and `[01]` only, no other class |
| four count polls (a count only) | `logcat -d -v threadtime -s DOTNET:I \| grep -c -e FLAGS..s20g=` · `… -e FLAGS..mediagate.autoword=` · `… -e FLAGS..mediaword.settings=` · `… -e P1..flags.memlean` (`$script:FramePoll` keys `autostart`, `autoword`, `automediaword`, `automemlean`; in `$script:PipedCmds`) |
| existing shapes used | `input tap X Y` (taps.chatRow1, taps.tabAccount, taps.tabChats and the centre of a found node), `input swipe` (swipes.chatOlder / chatNewer only), `input keyevent 3` / `4`, `am start -n <comp>`, `am start -W -n <comp>`, `am force-stop <pkg>`, `logcat -c`, `pidof`, the focus line, `screencap`, the shot / log pull and `rm -f` |

### 3.4 The plan file (input; validated strictly before any adb command)
```json
{ "schema": 1, "batch": "mediagate2", "cards": [
  { "id": "A-SW-OFF", "rows": { "mediaautoword": 0, "mediasettings": 0, "mediaresend": 0 },
    "expect": [ "[FLAGS] mediagate autoword=0", "[FLAGS] mediaword settings=0 resend=0" ] } ] }
```
- The file: at most 64 KB, valid JSON (a duplicate key = a usage error), an object with exactly the keys `schema` (the number 1),
  `batch` (`^[a-z0-9]{2,24}\z`), `cards` (1 to 20). A card: exactly `id` (`^[A-Z][A-Z0-9-]{0,23}\z`, unique in the plan), `rows` (an
  object, may be empty; each key a name of `$script:AutoRows`, each value the JSON number 0 or 1 — not "0", not true, not 0.0) and `expect`
  (1 to 11 strings, each exactly one shape of `$script:AutoShapes` with 0 or 1 in every field, each shape at most once in the card).
  Consistent: every row of `rows` has its shape in `expect` and its field there has the wanted value. Anything else = usage error.
- The plan is data: no coordinate, no shell text, no navigation text, no step name.

### 3.5 The self-test (built in)
Batch `selftest`, two cards: `ST-OFF` rows `{ v1hints: 0 }` expect `[FLAGS] v1hints=0`; `ST-ON` rows `{ v1hints: 1 }` expect
`[FLAGS] v1hints=1`. Its RESULT is PASS only when both cards pass AND no row differs from the start. Why v1hints: its line is written at
every start by `SpixiFlags.init` (no chat, no Account, no background needed — the cheapest proof), it has its own one-field line, its label
is the same in every locale, and OFF for a minute only hides the new-word tips.

### 3.6 One card (the mechanism)
1. A PROVEN restart: pid before (none is allowed only before the first card), `am force-stop`, `logcat -c`, `am start -W -n <comp>`,
   `coldStartSettleSec`, exactly one pid after and different from before, our app in front, a home check (screens.home; the PNG deleted).
   Not proven = the card is Fail and the run stops (no further input).
2. The triggers the card's shapes need (the union of the shapes of `expect`): `chat` → the focus check, tap `taps.chatRow1`, `chatSettleMs`,
   the chat check (screens.chat, PNG deleted; a failed check = Fail), BACK, `backSettleMs`, the home check · `background` → `input keyevent 3`,
   3 s, `am start -n <comp>`, our app in front within 5 s (else Fail), the home check · `account` and always: the tab Account (as
   `Invoke-TabRep`: the focus check, the tap, the frames-tab-account and SettingsPage lines within 3 × tabSettleMs). Then the count poll of
   each needed shape (bounded, 15 s each; a missing line is found by the pull below).
3. The Developer page: a screen read (§ 3.7) of the hub; `AutoNav.Hub` absent = Fail "the Account hub is not in the screen read";
   `AutoNav.Entry` absent with the hub there = STOP of the run with ONE line: "Developer mode is off: there is no Account › Developer
   entry. Turn Developer mode on by hand; this script never does the 10 taps."; scroll it into the page box (§ 3.8); tap its centre; read
   until `AutoNav.Entry` (the title) AND `AutoNav.Card` are there (at most 3 reads, 3 s apart) else Fail. Every row named by the card's
   `rows` AND every row whose field is in an `expect` line must be a Switch node of the page with exactly its label (once), else Fail
   "row not on the page: <name>" — and NO tap is sent in that card.
4. Pull a: the state pull of the restart pid (§ 3.3) → `android-walk-auto-<id lower>-a.txt` (pid changed = Fail "process changed").
   Each state line is RE-BUILT from its captured digits (no raw line is kept in memory); the last line of each shape counts. A shape of the
   card with no line = Fail "state line missing: <shape key>". The start state of each row is recorded the first time it is read.
5. Tap ONLY the rows of `rows` whose logged field differs from the wanted value: each one scrolled into the page box and tapped at its
   centre (focus checked before each tap), 1500 ms after each tap. Tapped rows are "changed, not proven" until step 7.
6. The screenshot `shot-auto-<id lower>.png` of the Developer page (focus before and after the screencap; a foreign result deletes it). KEPT
   in the run folder (it shows the page's log box: it never leaves Damir's PC). No tap in step 5: steps 7–8 are skipped and pull a is the proof.
7. A proven restart (step 1), the triggers (step 2, without the Developer page), pull b → `android-walk-auto-<id lower>-b.txt`.
8. Pass only when every `expect` line equals the re-built last line of its shape in the proof pull. One more try is NOT allowed: a
   mismatch = Fail with the wanted and the logged lines.
A Fail stops the run: the cards after it are "Not run". At the end and on every stop path the script prints and writes the rows that now
differ from the start state (and the rows tapped but not proven). The last action of a run that is not halted: `am force-stop`,
`am start -W` (the app on Chats).

### 3.7 The screen read (`Read-AutoScreen`)
Focus check → `uiautomator dump` → focus check again → pull to `ui-NN.xml` → `rm -f` the phone file → a foreign focus after the dump
deletes the local file and is a Fail "foreign window during the screen read". The XML is read with DTD processing prohibited, no resolver,
at most 8 MB; any node whose `package` is not the pinned package = the read is refused (local file deleted). Kept in memory, per node:
class, text, content-desc, bounds, scrollable, clickable — then the local file is deleted at once (a finally), unless `-KeepUiRead`. No
text of a node is written to any file or the console except the fixed navigation texts and the labels of `$script:AutoRows`. An EMPTY
read (no node below the `android.webkit.WebView` node(s), the phone file of 2026-12-07 16:58) → wait 3 s, read again; at most 3 reads,
then Fail "the screen read stayed empty (3 reads)".

### 3.8 Scrolling and the tap point
The page box = the bounds of the scrollable node with the largest area. A node is in view when its bounds have a height ≥ 40 and a width
≥ 40 px and lie wholly inside the page box. Not in view: its bottom ≤ the box top (zero-height bounds at the top edge) → `swipes.chatOlder`;
else → `swipes.chatNewer`; `scrollSettleMs`; read again; at most 12 swipes per node, then Fail "row not reachable by scrolling: <name>".
The tap point = the centre of the node's bounds (a whole number), inside the page box. Labels match by ordinal equality of the WHOLE text
or content-desc; for a row, the node's class must be `android.widget.Switch`; two Switch nodes with the label = Fail (ambiguous).

### 3.9 Output
- Run folder `Claude outputs\adbwalk\auto-<yyyyMMdd-HHmm>\` (hook: `hook-auto-…`): `walk.log`, `results.md`, `shot-auto-<id>.png`,
  `android-walk-auto-<id>-a.txt` / `-b.txt`, `ui-NN.xml` only with `-KeepUiRead`. No run.json, no parser run.
- `results.md`, exact lines:
  `# Automatic cards — <batch>` · `Run: <run name> · plan: <plan file name | the built-in self-test> · <n> cards` · one line per card:
  `- <ID>: Pass · proof: <line>; <line> · screenshot: <file>` | `- <ID>: Fail · <reason> · wanted: <lines>; logged: <lines> · screenshot: <file | none>` |
  `- <ID>: Not run` · `Rows that now differ from the start: none` | `… : <name> (start <0|1|unknown>, now <0|1|not proven>), …` ·
  `RESULT: PASS (<n> of <n> cards)` | `RESULT: FAIL (<k> of <n> cards passed; stopped at <ID>)`.
- The copy: `<parent of the repo>\Claude outputs\_transfer\<batch>-auto-results.md` (hook run: `<adbwalk root>\_transfer-hook\…`).
- Console: `[auto <ID>] Pass` / `[auto <ID>] Fail - <reason>`, the rows line, the RESULT line, `results: <transfer path shown as
  Claude outputs\_transfer\<file>>`.
- Exit: 0 = RESULT PASS · 5 = a card failed or did not run (results.md written) · 1 = usage, driver failure, lock, pre-flight.

## 4 · What each agent returns
- The list of files it CHANGED (the lead copies back only these).
- Per pin: the command, the green line, the break it made (a one-token mutation in a copy, #802) and the red line with the failing key.
- What it could not prove (the phone: uiautomator on Android 14, toybox grep, Windows PowerShell 5.1).
- Anything outside its scope: a note, not a fix.

## 5 · Pins owed (builder-b; the in-smoke pin is the ONLY new smoke registration)
- `a-auto.mjs` (in the smoke, no pwsh): the 20 rows of `$script:AutoRows` = the labels of `src/shells/dev.html` (SWITCH_ROWS and the
  fallback strings) and the names of `SwitchRowRules.Rows`; each shape's fixed words = the C# builder's text; every new allow-list shape
  accepted and its near misses refused (evaluated in JavaScript from the script's own regex text); `$script:AutoRe` passes the 11 shapes
  with 0 / 1 and refuses a line with text, a third digit, an address, `[FLAGS] warmidle=…`, a pid-only line; `$script:LogRe` unchanged; the
  head comment holds the read rule (raw read deleted at once, `-KeepUiRead`), the focus rule of the read and the model check.
- `b-auto-run.mjs` (by hand, needs pwsh; NOT in the smoke): the walk through `ADBWALK_ADB` = `fixtures/fake-adb.mjs`, which replays the two
  real reads (`fixtures/ui-empty.xml` = the 16:58 read as it is; `fixtures/ui-dev.xml` = the 16:59 read with the text of the log box
  replaced by invented lines — the real log text is NEVER committed) and a synthetic hub read, and scripted log lines. Cases, each with a
  deliberate break: a row found by its exact label and by its short name; the tap point inside the row's bounds; an empty first read read
  again (3 reads at most, then the stop line); a zero-height row scrolled into view before the tap; a name not on the screen → Fail and NO
  tap; a state line that disagrees → Fail; the run stops at the first fault (later cards Not run); the changed rows named at the end and
  on every stop path; the allow-list: each new shape accepted, a near miss refused; Developer mode off → the one stop line, no tap; the
  model check (a phone of another model is refused before any input); the plan validator (unknown key, unknown row, "0", 2, an expect
  that disagrees with rows → usage exit, no adb call); the raw read is gone after the read (and kept with -KeepUiRead); a foreign focus
  after the dump deletes the read; the self-test passes on a phone whose v1hints is ON and names the row when it ends different.
- `fixtures/walk-mediagate2.plan.json`: the cards A-BUILD, A-SW-OFF, A-SW-ON, A-TOUR-OFF-SW, A-TOUR-ON-SW, A-END-1 of
  `docs/walk-mediagate2.md` (a fixture of the pins, not a walk); the twin validates it and runs it on the fake phone.

## 6 · Integration order and checks (the lead)
1. builder-a and builder-b in parallel; the lead hands builder-a's script to builder-b for the runs, and fixes interface mismatches.
2. builder-d re-bases the old pins on the final script.
3. Copy back changed files only → the `--check` gates → the one registration line → the full smoke (expected 8181 + the new keys) + CSH →
   the #46 loop (Claude Fable 5.2: the security-only pass; Claude Opus: every other reader) → export → commit → push.

## 6a · Changes after the #46 rounds (they win over § 3 where they differ; the script's head comment is the spec)
- Screen read: ONE command `umask 077; rm -f /data/local/tmp/adbwalk-ui.xml; uiautomator dump /data/local/tmp/adbwalk-ui.xml` (new
  allow-list piece `^umask 077\z`); a foreign focus after the dump pulls nothing and removes the phone file; the `try` starts before the
  pull; only texts equal to a fixed navigation text or a row label are kept in memory; a sweep removes `ui-NN.xml` left in older auto run
  folders that have no `keep-ui.txt`.
- The auto screenshot has its own command `umask 077; rm -f /data/local/tmp/adbwalk-shot.png; screencap -p /data/local/tmp/adbwalk-shot.png`;
  an unverified PNG is deleted; check PNGs are `shot-autochk-NN.png`.
- The hub is there when a node text STARTS WITH "How to use Spixi" (the real row is one leaf Button: label + sub-line); the entry
  "Developer" is a whole-text match; two unrelated "Developer" nodes = ambiguous (Fail, no tap).
- In view: also not inside the 150 px band below the page box top, not above y = 450 px of the screen, and not under another scroller;
  a node above the box or in the band gets chatOlder; every swipe starts at x = page box left + 20 with the map's y and time; a swipe whose
  y lies outside the box is refused; two swipes that do not move the page = Fail at once.
- Do not disturb must be ON (zen_mode 1–3) in the pre-flight and at the start of every card (else STOP / Fail).
- results.md: a fixed line on the kept screenshots; a WARNING line when a safety row ends at 0 or not proven; the self-test form
  `RESULT: FAIL (n of n cards passed; a row differs from the start)`; "stopped at" = the first card that did not pass; a provisional
  results.md (`RESULT: FAIL (the run did not finish …`) after every tap and state pull; in the finally the results are written before the
  phone restore. The transfer copy is written only when `<parent of the repo>\Claude outputs` exists; an old copy of the batch is
  deleted before the pre-flight.
- Developer mode off: exit 5 (a card result), not 1.
- Round 3: a row tap = mark "not proven" → the provisional write (the run-folder file must be written, else the card fails with no
  tap) → the focus check → `input tap` at once → the provisional write again (a failed focus check puts the old state back); a restore
  failure appends ONE "RESTORE FAILED: …" line to results.md and the copy; the results files are written through a temp file and a move;
  the kept screenshot is checked for the focus right after the screencap (foreign = no pull); the old-reads sweep skips links and also
  deletes old `shot-autochk-NN.png`; the Developer entry, the rows and their page boxes are searched only inside the WebView that holds
  the hub marker / the card title; a failed Do not disturb read has its own reason.
- Round 4: hub markers (or card titles) in more than one WebView = the card fails as ambiguous with no tap; the entry is only a clickable
  `android.widget.Button` with the whole text "Developer"; a row tap needs BOTH the run-folder results file and the transfer copy when the
  transfer base folder exists (each write with one retry); the put-back after a failed focus check is written to disk; exit 1 when no
  file got the final text; `Clear-AutoTransfer` also deletes `<batch>-auto-results.md.tmp`.

## 7 · Stage 2 (R4)
| Switch | Old path | Plumbing | Pins |
|---|---|---|---|
| none — tooling; no app switch | — | — | — |

## 8 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|
