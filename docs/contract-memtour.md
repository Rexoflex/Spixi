# Agent contract — memtour

File name: `docs/contract-memtour.md`. Written by the lead (Claude Opus) on 2026-11-28 BEFORE any agent starts
(`docs/orchestration.md` § 4). Spec: the project doc `claude/memory-research-2026-11-28.md` § 3 and § 5 (quoted where it
matters below; the prompt is `claude/session-memtour-prompt.md`). Every agent gets this file plus its own row. An agent
that needs a file outside its row stops and asks the lead.

## 1 · Base
- Tree: `work/memtour` from `redesign/frontend` @ `e3d69266` ("Merge pull request 32 from Rexoflex/work/train2") ·
  baseline (cloud twin, Ixian-Core @ `097341a`, `npm ci`, .NET SDK 10.0.115, Node 22.23.5, pwsh 7.4.6,
  `TZ=America/Los_Angeles`, observed 2026-11-28): smoke 7657 rows = 7656 pass + ONE timing row red (`pins-fixb4/a-slide4` 1 (d),
  a fixed 900 ms jsdom wait; that module alone 6 / 6, the class of #1827 (4)) / the 2 KNOWN · CSH `pass=967 fail=0` ·
  cs-syntax-check 296 files · tools: jsdom 29.1.1 and the rest from `npm ci` on the committed lock (L160; never
  `npm audit fix`).
- Must hold for everyone: the PARAMOUNT isolation invariant · C# touches no risky parts · the frozen bridge (this batch
  adds NO verb, NO WebView setting, NO `spixi.*` key, NO network fetch) · the security handover gate (one new dev-only
  log line, `[P1] mem …`, fixed words and integers only) · no commit, no push, no full smoke, nothing in Ixian-Core · a
  comment says what or why, never history (R2) · no probe outside the dev fence (R5) · no app C# file grows past 1,500
  lines (R6) · R1 budget: app C# **+55 code lines in all** (MemProbe.cs + the one call line), `src/**` +0.
- Files of the parallel sessions are OFF LIMITS: `Spixi/Platforms/Android/**` except the ONE line of item A in
  `MainActivity.cs`; `SingleChatPage*.cs`; `SpixiContentPage.cs`; the wallet scripts; `ContactNewPage*`; the dev seed
  (`SDevSeed*.cs`); `scripts/quality/**`; `scripts/pins-qtools/**`; docs owned by `docsb3`.

## 2 · Items and ownership (file scopes are disjoint)
| Item | Agent | Model (effort high) | Owns (files / folders) | Reads only | Owes (pins + one deliberate break each) | Scratch folder |
|---|---|---|---|---|---|---|
| A · the dev line `[P1] mem` | builder-a | **opus** (an exported-activity intent handler) | NEW `Spixi/Utils/MemProbe.cs`; ONE line in `Spixi/Platforms/Android/MainActivity.cs` (inside the existing `#if SPIXI_DEV_COEXIST` group of `OnNewIntent`); NEW `scripts/csh/MemProbeTests.cs`; ONE `<Compile Include>` line in `scripts/csh/csh.csproj`; NEW `scripts/pins-memtour/a-probe.mjs`; the re-base of `scripts/pins-perfb1toggle/a-extra.mjs` (the OnNewIntent hold) and of any other pin that holds `MainActivity.cs` text and turns red | `P1Perf.cs`, `PerfB1ExtraRules.cs`, `SpixiFlags.cs`, the csh stubs | csh tests (tag list, refusals, gc door rate, the line grammar) + the source pin a-probe (fence, call line, handler shape) | `/home/claude/agents/a/` |
| B · the walk step `mem-tour` | builder-b | **opus** (the allowlist; a new step of a safety-critical driver) | `scripts/device/adb-walk.ps1`; `scripts/device/a52s.json` (new timing keys only); NEW `scripts/pins-memtour/b-walk.mjs` (source pin, smoke); NEW `scripts/pins-memtour/b-walk-run.mjs` (pwsh, by hand) + its fixtures under `scripts/pins-memtour/fixtures/b/` | the parser (to know the run.json contract), `P1Perf.cs`, the filewalk / photo1a / fixb3 / walktools / walktools2 pins | b-walk (allowlist delta, the step's command shapes, no forbidden command) + b-walk-run (allowlist table, a fake-adb tour) | `/home/claude/agents/b/` |
| C · the parser rows, the gates, `-Compare`, `-Hand` | builder-c | **opus** (a hand-written parser) | `scripts/device/adb-walk-parse.ps1`; NEW `scripts/pins-memtour/c-parser.mjs` (source pin, smoke); NEW `scripts/pins-memtour/c-parser-run.mjs` (pwsh, by hand) + fixtures under `scripts/pins-memtour/fixtures/c/` | the walk (to know the run.json contract) | c-parser + c-parser-run (one key per row and per gate, each with a deliberate break) | `/home/claude/agents/c/` |
| E · re-base of the old walk pins | builder-e | sonnet | the existing pins that hold the two walk scripts or `a52s.json` and turn red: `pins-filewalk/b-walk-steps`, `pins-fixb3/c-walk`, `pins-photo1a/c-walk`, `pins-walktools/{b-screens,c-parser,b-screens-run,c-parser-run}`, `pins-walktools2/{b-coldwatch,b-coldwatch-run,c-home-sets}`, `pins-perfb1toggle/b-walk` (only those that are red; each re-base after a look at the diff, the old breaks still red) | the final B and C files | every re-based pin green; each re-based key still red for its own break | `/home/claude/agents/e/` |
| — | lead | opus | `scripts/smoke-test.mjs` (the ONE registration line), the docs, the walk sheet, DECISIONS / lessons / handoff / status-log / CLAUDE.md | all | — | — |

Model by the cost of a wrong result (`docs/orchestration.md` § 2). An agent that fails twice moves one model up.

## 3 · Interfaces between items (the only way two items meet)

### I1 · The dev line (A → C)
One line per event, logged with `P1Perf.line(body)` (the `[P1]` grammar: tokens of `[a-z0-9_.=-]{1,40}`, at most 16):
```
[P1] mem tag=<tag> up=<int> gc0=<int> gc1=<int> heapkb=<int> allockb=<int> commitkb=<int> fragkb=<int> wv=<int> jheapkb=<int>
```
- exactly these 11 tokens in this order; `<tag>` ∈ { `s0`, `s1`, `s2`, `s3`, `s4`, `s5`, `tick` }; every value a whole
  number written in invariant digits; `-1` = could not be read (only `wv`, `jheapkb`, `up` may be `-1`).
- `up` = seconds since the process start · `gc0` / `gc1` = `GC.CollectionCount(0)` / `(1)` · `heapkb` =
  `GC.GetTotalMemory(false) / 1024` · `allockb` = `GC.GetTotalAllocatedBytes(false) / 1024` · `commitkb` / `fragkb` =
  `GC.GetGCMemoryInfo()` `TotalCommittedBytes` / `FragmentedBytes`, `/ 1024` · `wv` = the number of
  `Android.Webkit.WebView` views ATTACHED in the activity's window tree (counted on the UI thread; parked and spare
  views that are not attached are not counted — `dumpsys meminfo`'s `WebViews:` row counts all live objects) ·
  `jheapkb` = Java `Runtime.totalMemory() − freeMemory()`, `/ 1024`.
- It passes the walk's log-pull filter `$script:LogRe` unchanged (no filter change).

### I2 · The intent extras (B → A)
- The walk sends ONLY these two shapes (allowlist, item B):
  `am start -n <the pinned component> --es memtag s<0-5>` and
  `am start -n <the pinned component> --es memtag s<0-5> --es gc 1`.
- The app (item A, dev build only): `MainActivity.OnNewIntent` → `SPIXI.MemProbe.onIntent(intent)`. It reads the string
  extra `memtag`; accepts exactly `s0` … `s5` (ordinal, whole string); anything else (null, `tick`, `S1`, `s6`, `s1 `,
  longer text) = nothing at all. Only with an accepted tag it reads the string extra `gc`; exactly `1` = a forced
  collection is asked. An intent marked `LaunchedFromHistory` is ignored. Every read is inside one catch that does
  nothing (a hostile Parcelable can throw at unparcel). The handler does nothing else than: (1) count `wv` on the UI
  thread, (2) on a pool thread: when asked AND no forced collection ran in the last 5 s (a monotonic clock), run
  `GC.Collect(); GC.WaitForPendingFinalizers(); GC.Collect();`, then log the line of I1 with the accepted tag,
  (3) start the 60 s tick once per process (the FIRST accepted intent starts it; no tick before that). A tick logs
  `tag=tick` and never collects. No value of the intent other than the accepted tag text reaches the line; no path, no
  address, no name.
- The launch intent (`OnCreate`) is NOT read: the walk always sends `memtag` to the running app.

### I3 · run.json and the files (B → C)
The walk writes ONE top-level object `memTour` in run.json when the step ran (absent otherwise; every old run reads as
before). Shape (all integers are JSON numbers; absent = not read, never 0):
```json
"memTour": {
  "status": "ok | error | skipped | stopped",
  "note": "<Get-SafeNote text>",
  "pid": 12345,
  "tap": "memPhotoTile | photoTile",
  "states": [
    { "state": "s0", "status": "ok | error | skipped", "note": "…", "log": "android-walk-mem-tour-s0.txt",
      "reads": [ { "n": 1, "appPid": 12345, "appFile": "meminfo-tour-s0-1-app.txt",
                   "rendererPid": 23456, "rendererFile": "meminfo-tour-s0-1-renderer.txt" }, { "n": 2, … }, { "n": 3, … } ] },
    … one entry each, in this order: s0, s1, s2, s3, s4, s4t, s5
  ],
  "s1": { "asked": 30, "opened": 30 },
  "s2": { "openLog": "android-walk-mem-tour-s2-open.txt", "readRows": 50, "mediaThumbs": 48, "pageRequests": 1,
          "swipes": 6, "viewerAsked": 10, "viewerOpened": 10, "gate": "ok | <one fixed reason word>" }
}
```
- State names: `s0` fresh start · `s1` 30 text-chat opens · `s2` the photo chat to its top + 10 viewer opens · `s3` trim in
  the foreground · `s4` 60 s in the background · `s4t` after the background trim (still in the background) · `s5` the
  forced collection. (`s4t` has no dev tag of its own: the I1 tag list is s0 … s5.)
- Files (direct children of the run folder): `meminfo-tour-<state>-<1|2|3>-app.txt`, `meminfo-tour-<state>-<1|2|3>-renderer.txt`
  (renderer only for a CONFIRMED renderer, `Find-Renderer`), `android-walk-mem-tour-<state>.txt` (the state's filtered log
  pull, taken after its reads; `s4`'s pull is taken after the return to the front and holds both `s4` and `s4t` lines),
  `android-walk-mem-tour-s2-open.txt` (the pull right after the Seed 56 open: the `[P1] chat read` and `[P1] chat media` lines).
- `rendererPid` / `rendererFile` absent = no confirmed renderer for that read.
- The walk itself reads `readRows` (the `rows=` token of the last `[P1] chat read` line) and `mediaThumbs` (the `thumbs=`
  token of the last `[P1] chat media` line) from the LOCAL file `android-walk-mem-tour-s2-open.txt`; absent line =
  absent field. The parser reads the same file again on its own and must agree.

### I4 · Device map keys (B; C reads none)
New keys in `a52s.json` `timing` (all required for `mem-tour`; missing = the step is a gap, "no data", no input):
`memTourSettleSec` 60 (S0 after the collection door) · `memTourReadGapSec` 5 (between the 3 reads) · `memTourTrimSec` 10
(after each trim and after the S5 door) · `memTourBackgroundSec` 60 (S4) · `memTourOpens` 30 (S1) · `memTourViewerOpens`
10 (S2) · `memTourTopSwipes` 8 (S2: `historyOlder` swipes after the page request, to reach the top). Existing keys reused:
`chatSettleMs`, `backSettleMs`, `memQuietSec` (S1 / S2 settle, 20 s), `historySwipeMs`, `historyMaxSwipes`.
Optional tap `taps.memPhotoTile` (absent = `taps.photoTile`; run.json `memTour.tap` names the one used).

## 4 · The step `mem-tour` (item B) — the order is fixed
Opt-in (only when named in `-Steps`); in `AllSteps` / `OptInSteps` after `mem-photos` and before `coldstart-watch`.
ONE tour per run (`-Repeats` does not change it). Usage error before any adb command: with `-Calibrate`. Combines with
`-Flags` (S0 restarts once; the new process must log its own state line equal to the asked state — the S0 pull is read
by `Get-FlagStates` — and becomes `$script:FlagsPid`; every later pull and every read must be of that pid).
Per state: `logcat -c` at its start; its action; its settle; 3 reads `memTourReadGapSec` apart (Find-Renderer +
Save-Meminfo app, renderer when confirmed; a read whose app pid is not the tour pid ENDS the tour, and so does a failed app
read — review r1 T-5); its log pull. Every tap, swipe, BACK and HOME follows a focus answer "ours" (r1 T-2, N-1).
- **S0** a PROVEN restart (the pid read before, `am force-stop`, `am start -W`, one different pid after, our app in front,
  a home check whose PNG is deleted; not proven = the tour stops, no further input) → the door
  `am start -n … --es memtag s0 --es gc 1` → `memTourSettleSec` → reads.
- **S1** `memTourOpens` × (the `fa` intent of the text seed chat index k = 0 … 29 by `Get-DevSeedAddress`, `chatSettleMs`, the
  chat check (PNG deleted), BACK, `backSettleMs`); a failed check sends no BACK at the check and recovers by
  `Invoke-EnsureHome` (one focus-guarded recovery BACK only when our app is in front, r2 T2-3); count
  the opens whose chat check passed → `memQuietSec` → `--es memtag s1` → reads.
- **S2** the `fa` intent of Seed 56 (index 55), `chatSettleMs`, the chat check, a wait (≤ 4 s) for the `chatmedia` count, the
  pull `…-s2-open.txt`, read `readRows` / `mediaThumbs`. **Gate 1:** both present and > 0, else NO swipe and NO tap
  (`gate` = `empty`). Then `historyOlder` swipes (`historySwipeMs` apart) until ONE page request is counted
  (`LoadPollCmd`) or `historyMaxSwipes` (no request = `gate` `nopage`, no tap), then `memTourTopSwipes` more swipes, then
  `memTourViewerOpens` × (the chat check, the tap `memPhotoTile` / `photoTile`, the gate `Wait-FileGate viewimage
  overlayopen` with the counts read before the tap as the base, the viewer check (screens.viewer, PNG deleted), BACK, a
  bounded wait for the close line). **Gate 2:** the first failed open stops the taps (`gate` = `viewer`); a foreign window
  after a tap = `Invoke-FileReset` → a restart = the tour ENDS (`memTour.status` `stopped`). Then home (BACK from the chat,
  checked) → `memQuietSec` → `--es memtag s2` → reads.
  ★ Seed 56 has 100 messages and ONE older page (SDevSeedPlan MaxPlan = 100; the fixb3 text of `-HistorySeed`): the spec's
  "until 2 page requests" cannot happen — ONE request is the rule (DECISIONS row of this batch).
- **S3** home → `am send-trim-memory <pkg> RUNNING_LOW` (existing shape) → `--es memtag s3` → `memTourTrimSec` → reads.
- **S4** the focus check → `input keyevent 3` → `memTourBackgroundSec` → reads (`s4`) → only on a POSITIVE proof that another
  window has the focus (`Get-MemTourFocus` = `foreign`: the focus command exits 0 in time and gives at least one well-formed
  non-null `mCurrentFocus=Window{…}` line, every non-null line well-formed, none of our package; `mCurrentFocus=null` lines are
  ignored — review r1 S-1, r2 T2-1): ★ `am send-trim-memory <pkg> HIDDEN`; any other focus answer = `s4t` `error` with one
  fixed reason word in the note (`timeout`, `exit`, `shape`, `noline`; `ours` has its own note), no trim sent; the trim counts only with exit 0 and no `Exception` / `Error` text (else `s4t` `error`, no reads,
  the tour goes on — r1 T-1) → `memTourTrimSec` → reads (`s4t`) → `am start -n … --es memtag s4` (the return; am's "brought to
  the front" is a fixed note, not a failure — r1 N-3) → the focus check → the `s4` pull.
- **S5** home → `am start -n … --es memtag s5 --es gc 1` → `memTourTrimSec` → reads → the `s5` pull.
- After S5 the app stays on Chats. A tour that stopped leaves the phone as the old steps do (Invoke-EnsureHome).

## 5 · The parser (item C)
- Rows of `summary.csv` / `summary.md` per state: Step `mem-tour <state>`, n = the reads with a value (a value needs all
  3 reads; else "no data" with the reason), Median (of the 3 reads — an integer), Min, Max, Unit `kB` (count rows
  `count`). Rows: `Unknown Pss` · `Unknown Private Dirty` · `Unknown SwapPss` · `Native Heap Pss` · `Native Heap SwapPss` ·
  `Native Heap Alloc` · `Dalvik Heap Pss` · `Stack Pss` · `EGL mtrack Pss` · `GL mtrack Pss` · `Gfx dev Pss` · `Code Pss`
  (App Summary) · `TOTAL PSS` · `TOTAL SWAP PSS` · `TOTAL RSS` · `WebViews` (count) · `renderer TOTAL PSS` ·
  `renderer Unknown Pss` · the dev fields `dev up` (s) `dev gc0` `dev gc1` (count) `dev heapkb` `dev allockb` `dev commitkb`
  `dev fragkb` `dev jheapkb` (kB) `dev wv` (count) — the LAST valid I1 line with `tag=<state>` in that state's pull (n = 1;
  OPTIONAL: absent = n/a, never "no data", never exit 2; `s4t` has no dev rows).
- **Absent table rows (review round 1, P-1):** Android 14 `dumpsys meminfo` (ActivityThread.dumpMemInfoTable) prints an "other" row
  only when one of its values is non-zero. `Stack`, `Gfx dev`, `EGL mtrack`, `GL mtrack` absent = **0** with the note
  `row absent = 0: dumpsys omits a zero row` (the reads named when not all 3), ONLY in a whole table: the file has its single MEMINFO
  header and exactly ONE `TOTAL` row of the table; else (a cut-off file) "no data". `Native Heap`, `Dalvik Heap`, `Unknown` (always
  printed) absent = "no data"; a row twice = not readable. The same rule in `-Hand`.
- Gate rows: `mem-tour s1` `chat opens` (count) · `mem-tour s2` `read rows`, `media thumbs`, `page requests`, `viewer opens`
  (count). The parser re-reads `read rows` / `media thumbs` from `…-s2-open.txt` and counts the viewer opens from the
  `s2` pull (`[P1] shell send viewimage` lines); a value that differs from run.json = NOT VALID (`run.json and the log
  disagree`). `page requests` (review round 1, P-4; round 2, P2-1) has about the START of the walk's `pageRequests` window (its base
  is read at the start of `Invoke-MemTourTop`, just after the open pull and the run.json save; a loadmore line in between also
  makes them disagree — NOT VALID, never silent); it ends at the s2 pull, the walk's at its last top swipe, so a loadmore line after that
  swipe makes them disagree (NOT VALID, never silent): the `[P1] shell send loadmore` lines of the `s2` pull MINUS those of `…-s2-open.txt` (a loadmore sent during
  the open is not counted); the open pull holding more = "no data", NOT VALID (`page requests not readable`).
- **Validity:** the tour is VALID only when `memTour.status` = `ok`, every state is `ok` with 3 reads of the tour pid,
  `s1.opened` = `s1.asked`, and S2: read rows > 0, media thumbs > 0, page requests ≥ 1, viewer opens = viewer asked (both
  from the log and from run.json). summary.md says `Tour: VALID` or `Tour: NOT VALID — <reasons>`. A failed gate of a
  state WITHHOLDS that state and every LATER state (they carry its work): their metric rows say `not valid` in Median /
  Min / Max with the reason; S0 is printed when its own reads are good. NOT VALID = exit 2.
- **`-Compare <other run folder>`:** summary.md gets a section "Difference (this run − the other run)": per state and row
  the difference of the medians, `not valid` when the state is withheld in either run. summary.csv is not changed.
- **Reading rules** (always printed under the tour table): TOTAL PSS includes the zram swap — compare rows, not TOTAL; a
  difference under 30 MB (30,720 kB) counts only if all tours agree; S2 counts only with its gates.
- **`-Hand`** (item 6 of the prompt, the 10-minute test of § 3): `-RunDir` is a folder of
  `meminfo-hand-<r0a|r0b|r0c|r1|r1b|r2|r3|r4|r5>-app.txt` (+ optional `-renderer.txt`), no run.json; the same rows per read
  (Step `mem-hand <read>`, n = 1); absent reads = absent rows.
- Every run WITHOUT `memTour` (and no `-Hand`): summary.csv and summary.md BYTE-IDENTICAL to the base parser's (the `Parsed`
  line aside) — a pin compares them on every old fixture.
- No raw line is copied into any output: numbers and fixed words only.

## 6 · What each agent returns
- The list of files it CHANGED (the lead copies back only these).
- Per pin: the command, the green output line, the break it made (one-token mutation in a full copy, #802), the red line
  with the failing key.
- What it could not prove (⚠ C# UNCOMPILED, unrun, not on a device).
- Anything it saw outside its scope: a note, not a fix.

## 7 · Integration order and checks (the lead)
1. Copy back per agent (changed files only) → no shell or bundle changes (no pipeline step; the `--check` gates still run).
2. The ONE registration line of `pins-memtour` in `scripts/smoke-test.mjs`; grep the smoke for the tokens of every edited line (L84).
3. Item E on the merged tree → the full smoke (one at a time, L153) + CSH + cs-syntax-check + the quality step locally
   (isolation check and bridge contract unchanged) + `size-check` → the #46 loop (≤ 4 rounds; a Fable 5.2 security
   reader over A + the allowlist; Opus readers for B and C) → the export docs → commit, ONE push, read back, the compare link.

## 8 · Stage 2 (R4, #1963 (8))
The batch adds no switch. Stage 2 deletes nothing of it: `MemProbe.cs` is dev-only (compiled only with
`SPIXI_DEV_COEXIST`) and the walk step is tooling.

| Switch | Old path (file:line ranges) | Plumbing | Pins |
|---|---|---|---|
| none | — | — | — |

## 9 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|
