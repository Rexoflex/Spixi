# P142 · THE ADB WALK'S AUTOMATIC CARDS: DEVELOPER ROWS SET BY NAME AND PROVEN BY THE APP'S OWN STATE LINES (batch walkauto)

| Risk | Wallet / keys | Bridge change | Status | Read |
|---|---|---|---|---|
| LOW (tooling on Damir's PC against the TEST phone; no app file; nothing reaches a build) | none | none: no verb, no push, no intent extra, no WebView setting, no `spixi.*` key, no fetch; the allow-list gains new adb command shapes (below) | built · #46 (verdict in `docs/review-brief-walkauto.md` § 5) · no C# | `scripts/device/adb-walk.ps1`: the head paragraph "Batch walkauto" and its four Safety bullets, `$script:AutoRows`, `$script:AutoShapes`, `$script:AutoNav`, `$script:AutoRe`, `Get-AutoPullCmd`, `Read-AutoDump`, `Read-AutoXml`, `Invoke-AutoCard`, `Save-AutoShot`, `Write-AutoResults` |

**DECISIONS:** #1312, #1520–#1522, #2318, #2319 (the Developer rows of `mediagate2`, P137) · this batch: #2376–#2384. Rulings #2343,
#2345 (3), #2346 (Damir 2026-12-07; quoted in the session prompt, not in the repo).

## What changed and why
- An Android walk had about 70 minutes of taps and typed lines per walk. `-Plan <file>` runs the switch cards of a walk in one command:
  per card a proven restart, the triggers that make the app write the state lines, Account › Developer opened by three FIXED texts, a
  screen read (`uiautomator dump`) to find each row by its exact label, a tap ONLY on a row whose logged state differs, a screenshot, a
  proven restart, and the proof by the app's own state line (`[FLAGS] …` / `[P1] flags memlean …`, fixed words and 0 / 1). One results
  file; it stops at the first fault. `-SelfTest` turns "New-word tips (V1A)" OFF and ON again.
- The screen read holds no switch state (every Switch says `checked="false"`, test phone 2026-12-07): the loop closes only through the
  app's line after a restart.

## Security lens (#1312)
| Question | Answer |
|---|---|
| A new verb, push, WebView setting, `spixi.*` key, fetch, intent extra? | none; the app is unchanged |
| A new adb command? | the screen read `umask 077; rm -f /data/local/tmp/adbwalk-ui.xml; uiautomator dump /data/local/tmp/adbwalk-ui.xml` (three pieces of the split rule; the piece `^umask 077\z` is new), its pull ONLY to `ui-NN.xml` in the run folder, `rm -f /data/local/tmp/adbwalk-ui.xml`; the auto screenshot `umask 077; screencap -p /data/local/tmp/adbwalk-shot.png`; the state pull `logcat -d --pid=<pid> -v threadtime -s DOTNET:I \| grep -E '<$script:AutoRe>' > /data/local/tmp/adbwalk-log.txt` (one whole string, rebuilt from the pid); four count polls (`grep -c`). The old shapes, `$script:LogRe` and the old pull are byte-identical |
| What can leave the phone? | the state lines only (`$script:AutoRe`: the Core stamp + 11 shapes of fixed words with `[01]`; every pulled line checked again on the PC); the raw screen read (the page text: the Account hub's account data, the Developer page's app log box) reaches the PC as `ui-NN.xml`, is parsed with DTD processing off and a size cap, and is DELETED at once (kept only with the debug switch `-KeepUiRead`, which prints a warning); in memory only class, bounds, two flags and the texts equal to a fixed navigation text or a row label; the screenshot of the Developer page is KEPT in the run folder — it shows the page's log box (pixels of the test account's app log); results.md says so in a fixed line; it never goes to `_transfer` and is never committed |
| Where do files end? | phone: one file `/data/local/tmp/adbwalk-ui.xml`, mode 0600 by `umask 077`, removed after every read, in the pre-flight and in the finally of an auto run; PC: the git-ignored run folder `Claude outputs\adbwalk\auto-<time>\` (walk.log, results.md, the screenshots, the state pulls); `Claude outputs\_transfer\<batch>-auto-results.md` = a copy of results.md only (the old copy of that batch is deleted before the pre-flight) |
| What can a wrong plan do? | nothing outside the table: a plan names rows of `$script:AutoRows` (the 20 rows of the card "Release flags") with the JSON numbers 0 or 1 and the matching state lines; it is checked strictly before any adb command (a hand-written reader: no duplicate key, raw number tokens, 64 KB, depth 8); no plan text is searched, tapped or typed; batch and id reach only file names. A plan may turn a safety row OFF: the run then ends with a WARNING line naming it |
| Typed input, a new entry? | none: no `input text`; taps only on `taps.chatRow1`, `taps.tabAccount`, the "Developer" entry and the named row switches, each after a focus check and inside the page box below a 150 px band; Developer mode off → one stop line, never the 10 taps |
| The phone | the pinned package only; the model check of `a52s.json` (SM-A528B) before any input (Damir's daily phone is refused); Do not disturb must be ON in mode auto (a notification does not take the focus and could take a tap) |

## Proof
Pins `pins-walkauto/a-auto` (in the smoke, 13 keys: the rows = dev.html and `SwitchRowRules.Rows`, the shapes = the C# builders, the
allow-list delta and its near misses, `$script:AutoRe`, the frozen old pull, the head rules) · by hand (pwsh 7.4.6, Linux):
`pins-walkauto/b-auto-run.mjs` (62 cases on a fake adb that replays the two real screen reads of 2026-12-07, the log box text replaced) ·
the old walk pins re-based (#2382). NOT proven: the phone (the real Account hub read, uiautomator's file mode and exit codes on
Android 14, toybox grep with `$script:AutoRe`), Windows PowerShell 5.1 — the self-test line after the merge is the first device run.
