# Review brief — mediagate2 (#2316–#2324)

Work order for the #46 adversarial loop (`docs/process.md`). Written BEFORE round 1. The verdict goes into § 5.

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| A1 — the Settings word | C# adds its copy of "Load pictures and GIFs" (`SAutoDownload.loadPictures`) to the SETTINGS page's existing `setCaps` list as `mediaAutoOn` / `mediaAutoOff`, behind its own switch `MediaWordFlags.SettingsWord` (`flagMediaSettingsWord`, absent = ON; OFF = no word = the old path). The settings shell keeps `mediaWord` (`wait` / `none` / `on` / `off`, from the `setCaps` argument only): the Privacy row shows the word (Off before the first list); every `ixian:photoAutoDl:` send that is not the user's flip carries the word; the user's flip writes the key as before and becomes the word. | `src/shells/settings.html` (+ built), `Spixi/Pages/Settings/SettingsPage.MediaWord.cs` (new), `SettingsPage.xaml.cs:316` (one line edited in place), `Spixi/Utils/SpixiFlags.cs` (`MediaWordFlags`) | #2316 |
| A2 — the re-send | When the `ixian:photoAutoDl:` verb changes C#'s copy (read back after the write), C# sends `setCaps` with the chat word again to every open chat page whose document ran `onLoad`, behind its own switch `MediaWordFlags.Resend` (`flagMediaWordResend`; OFF = no re-send). No chat shell change (the shell already takes a later word, #2284). | `SettingsPage.MediaWord.cs` (`writeLoadPictures`), `SettingsPage.xaml.cs:1132` (one line edited in place), `Spixi/Pages/Chat/SingleChatPage.MediaWord.cs` (new), `MediaWordFlags.resendWord` | #2317 |
| B — the Developer rows | Six rows on the Developer page (`mediaautoword`, `mediasettings`, `mediaresend`, `memcollect`, `cachetrim`, `invskipblock`): ONE table `SwitchRowRules`, one `DevPage` branch before the catch-all `ixian:devflash:` (dev mode on + `parseFlagTail`, then `pushFlagsDev`), the positions as the SECOND argument of the existing push `window.setFlagsDevSafety`; polarity 1 = ON = the new path; fixed English labels that name the key and say "next start". The `run-as` door `walk-switches.sh` is kept with the head "Debug builds only". | `src/shells/dev.html` (+ built), `Spixi/Pages/Dev/DevPage.xaml.cs`, `Spixi/Utils/SwitchRowRules.cs` (new), `scripts/pins-memlean/walk-switches.sh` (head) | #2318, #2319 |
| 0 — the pin that crashed the smoke | `scripts/pins-mediagate/a-shell.mjs`: the fixed 1600 ms boot wait is a condition wait (30 s limit), every row runs in a guard, no throw leaves the module. | `scripts/pins-mediagate/a-shell.mjs` | #2320 |
| tests | pins `scripts/pins-mediagate2/a-settings`, `a-chat`, `a-cs` (helper `a-kit`), `b-dev`, `b-cs` (31 rows, one smoke line); csh `MediaWordTests` (14; 17 after round 1), `SwitchRowTests` (5); break runners `breaks-a` (42; 51 after round 1), `breaks-b` (21; 22 after round 1), `pins-mediagate/breaks.mjs` (24, re-based: p5 edits the moved write; c1–c3 list the `MediaWordTests` that call the same `capWord`); re-based pins `pins-defaultsb/a-defaults` (hash), `pins-fixb1/g-sparekeep` (FLAGSFILE hash), `pins-fixb4/b-defaults`, `pins-s11/c-wiring`, `pins-s4/nav`, `pins-mediagate/b-page` (each with a note, rule unchanged) | `scripts/**` | #2321 |

Not built, and why: no chat shell change (the shell already re-renders once on a later word; pin `a-chat` proves it on the shell as it was). No hook in `LaunchPage.xaml.cs:815` (account creation: no chat page exists). Option A2 / A3 of the contract (§ 0): not chosen.

## 2 · How to run
- Tree: `/home/claude/spixi` = `work/mediagate2` (working tree) on base `redesign/frontend` @ `a522c5c6` · range: the working-tree diff against `a522c5c6` (round 1). Rounds 2 and later: the committed tree with `redesign/frontend` @ `a3d501cb` merged in, range `a3d501cb..HEAD` (round 2 `d1f171c9`, round 3 `fc4d5489`, round 4 `b00b7190`).
- Pipeline: FULL (`extract-strings` → `build-locales` → `build-strings-iife` → `build-demo-bundle` → `build-shells`); both `--check` gates ✓.
- Smoke before round 1: see § 5 (the run of the integrated tree). Base: `smoke test CLEAN — 8113 pass` reproduced in two parts (8100 rows to the known crash of `pins-mediagate/a-shell`, 0 red; that module and `b-page` alone 13 / 13 two times of two). CSH `pass=1134 fail=0` (= 1115 + 14 + 5). Round 2: the tree `d1f171c9` (the base `a3d501cb` merged in; range `a3d501cb..d1f171c9`), CSH `pass=1137 fail=0` (= 1115 + 17 + 5). Ixian-Core @097341a at `../Ixian-Core`.
- Pins: `node scripts/run-pins.mjs pins-mediagate2/a-settings pins-mediagate2/a-chat pins-mediagate2/a-cs pins-mediagate2/b-dev pins-mediagate2/b-cs pins-mediagate/a-shell pins-mediagate/b-page`; the breaks by hand: `node scripts/pins-mediagate2/breaks-a.mjs`, `breaks-b.mjs`, `node scripts/pins-mediagate/breaks.mjs`.
- Known failures: none — 0 failures (`smoke test CLEAN`, #2192).
- The contract: `docs/contract-mediagate2.md` (the routes R1–R4, options A1 / A2 / A3, the S20G finding, interfaces I-1 … I-5).

## 3 · Readers (fresh, read-only; by #1606, the prompt and ruling #2331)
| Reader | Model | Scope (files) | Focus |
|---|---|---|---|
| S — security-only pass | Claude Fable 5.2 | the whole diff | does the batch only CLOSE an exposure? no new fetch, sink, key, verb name, push name, `spixi.*` key, log value; can a wrong, missing or forged word raise C#'s copy or open more than before? can a page value reach C#'s copy except by the user's flip? the Developer rows: stored only with dev mode on, no row for another switch, no new push name; C# touches no risky parts; the gate rows |
| E1 — `src/shells/settings.html`, the privacy row | Claude Fable 5.2 | the diff of `src/shells/settings.html` + every caller of `mediaAutoloadPref`, `mediaRowOn`, `sendAutoDl`, `mediaWord` + the built shell | the state machine (`wait` / `none` / `on` / `off`): order of `let mediaWord` vs. its first use; is there ANY path on which the page's key (not the user's flip) reaches an `ixian:photoAutoDl:` send while a word is set? can a read of the row show On before C# said On? the flip's failure path; a mounted screen; pane mode; an older exe (no word) |
| E2 — the C# files that send the word | Claude Fable 5.2 | `Spixi/Pages/Settings/SettingsPage.MediaWord.cs`, `Spixi/Pages/Chat/SingleChatPage.MediaWord.cs`, the two edited lines of `SettingsPage.xaml.cs`, `MediaWordFlags` in `SpixiFlags.cs`, `Utils.getChatPages`, `SingleChatPage.onLoad` around `selfAvatarDoc`, `SAutoDownload.cs` | threading (the verb's thread, `getChatPages` while pages change), exceptions (a page that throws; the copy's write that fails), the read-back, `selfAvatarDoc` as "the document ran onLoad" (reloads, a page reused for another conversation), the word when `AutoWord` is OFF; does it compile by reading (⚠ UNCOMPILED: MAUI) |
| P — pins, csh, item 0 | Claude Opus | `scripts/pins-mediagate2/a-*.mjs`, `breaks-a.mjs`, `scripts/csh/MediaWordTests.cs`, `scripts/pins-mediagate/a-shell.mjs`, `scripts/pins-mediagate/breaks.mjs`, `b-page.mjs`, the re-based pins | does each pin fail when the behaviour breaks? are the re-bases honest (the rule unchanged; each hash re-base after a look at the diff)? the condition waits (no fixed boot sleep; a wait that runs out is a red row, never a throw); a source pin states its limits (#1735) |
| B — item B | Claude Opus | `src/shells/dev.html`, `DevPage.xaml.cs`, `SwitchRowRules.cs`, `SwitchRowTests.cs`, `scripts/pins-mediagate2/b-*.mjs`, `breaks-b.mjs`, `walk-switches.sh` | the branch order (no earlier branch takes a name), dev mode + tail, the echo, the second argument's grammar, the labels, polarity; R1 / R2 / R5 / R6 |
| D — records (export round) | Claude Opus | the export docs: P135–P137, the gate rows, DECISIONS #2316–#2324, lessons L379–L381, the walk sheet, the handoff, the contract | the docs say what the code does (file:line); no claim that the pins do not prove; the walk sheet against the final code (no `run-as`, Ctrl+F5, "wait 5 seconds", the 5 MiB log buffer, the empty store route) |

## 4 · Non-negotiables and accepted dials
- Must hold: the PARAMOUNT isolation invariant · WebView composes, C# signs · no WebView path into a file op · no
  URL/address/name/text in logs · bundle BEFORE shells · no new verb name, push name or `spixi.*` key (#1312 / #1478: each change
  its own switch, old path = the fallback) · fail closed, never freed by a timer (L157) · R6: `SettingsPage.xaml.cs` and
  `SingleChatPage.xaml.cs` get no added line.
- Accepted (do not re-open): ruling #2172 (3) "Settings shows C#'s value" (options (b) + (e) of #2286; C# is the one source of
  truth) · #2172 (4) and #2177 (1) the Developer rows for the four named switches (+ the two of item A) · option A1 of the contract
  (its R4 gap is recorded, A2 is the alternative) · the cap-word carrier (#242 grammar, no new push) · the second argument of
  `setFlagsDevSafety` in place of a new push name.

## 5 · Verdict
**Round 1** (`c95bba3d`, after `smoke test CLEAN — 8144 pass` on that tree; five fresh read-only readers at high effort):

| Reader | Model | MAJOR · MINOR · NIT | Verdict |
|---|---|---|---|
| S security-only | Claude Fable 5.2 | 0 · 3 · 8 | CLEAN |
| E1 `src/shells/settings.html` privacy row | Claude Fable 5.2 | 0 · 4 · 3 | CLEAN |
| E2 the C# that sends the word | Claude Fable 5.2 | 0 · 2 · 6 | CLEAN |
| P pins, csh, item 0 | Claude Opus | 0 · 2 · 4 | CLEAN |
| B the Developer rows | Claude Opus | 0 · 1 · 4 | CLEAN |

Fixed after round 1 (commits `b2bf26ac`, `afa7d054`, `24c1d141` and the export): E2 MINOR-2 / E1 MINOR-1 — a failed read of C#'s
copy made the word On, and a pick could store it (a Claude Fable 5.2 builder: `SAutoDownload.loadPicturesRead`, the fail-closed
`MediaWordFlags.settingsWord` / `resendWord`, ONE word for all pages — also E2 NIT-5) · E2 MINOR-1 / S NIT-1 / NIT-6 (the partial's
header claim) · E1 MINOR-4 / S NIT-5 / E2 NIT-1 / NIT-3 (stale comments in `SAutoDownload.cs`, `SettingsPage.xaml.cs:1123-1126`,
`settings.html`) · B MINOR-1, NIT-1 (labels), NIT-2 (`walk-switches.sh` body), NIT-4 (break s9) · P MINOR-1 (s7 pane layout +
break t14), MINOR-2 (a tap after the in-place move), NIT-1 (p5w → p6w), NIT-2–4 · S MINOR-3 (the old gate rows and the P134 line
corrected) · S MINOR-1 / E1 MINOR-3 (R4 recorded completely: contract § 0, P135, #2316, a question for Damir) · S NIT-2, NIT-3,
NIT-7, NIT-8, E2 NIT-4, NIT-6 (contract, P136). The R1 budget: item B gave back 6 code lines by format (+76 → +71 with the reader).
Recorded, not changed: S MINOR-2 / B NIT-3 (a stored 0 survives leaving Developer mode: `SpixiFlags.leaveDevMode()` is outside the
file areas; P137) · E1 MINOR-2 / E2 NIT-2 (C# sends no word back after the flip's write; P135) · E1 NIT-1–3 (unreachable with C#
at HEAD; the first-switch position, held by pin s7) · S NIT-4 (inherited: a flip whose page-store write throws sends nothing) ·
`src/components/settings-screens.js` comments (outside the file areas).

**Full smoke, try 1 of 2 on `d1f171c9`** (not the final tree: app code changed after it in `d1c8daa6` and `3218064d`; the base `a3d501cb` merged in): the run reached its end — 8176 rows, 8175 pass, 1 red =
`fixb4 1 (d)` (`pins-fixb4/a-slide4`, a fixed-wait timing row of a module this batch did not change; alone `pass=6 fail=0` two times of
two). The split proof of #2179 (2) holds for that tree.

**Round 2** (`d1f171c9`; five fresh read-only readers at high effort; the counts of § 1 and § 2 are those of round 1 — after round 1:
`MediaWordTests` 17, `breaks-a` 51, `breaks-b` 22, CSH 1137):

| Reader | Model | MAJOR · MINOR · NIT | Verdict |
|---|---|---|---|
| S security-only | Claude Fable 5.2 | 0 · 2 · 6 | CLEAN |
| E1 `src/shells/settings.html` privacy row | Claude Fable 5.2 | 0 · 1 · 3 | CLEAN |
| E2 the C# that sends the word | Claude Fable 5.2 | 0 · 0 · 4 | CLEAN |
| F the round-1 fixes, pins, the merge, size | Claude Opus | 0 · 1 · 5 | CLEAN |
| D records | Claude Opus | 0 · 6 · 11 | CLEAN |

Fixed after round 2 (commits `b425848b`, `d1c8daa6`, `c1c4e82c` and the records commit after them): S MINOR-1 / MINOR-2 / E1 NIT-2 —
a parked Account page is shown again without `onLoad`, so its word could stay stale (an On set Off since in another Settings document,
which a pick would send back; the Off of one failed read): C# sends the word again on every re-present (`resendSettingsWord()`,
`SettingsPage.MediaWord.cs`, called on the existing line `SettingsPage.xaml.cs:1458`; a Claude Fable 5.2 builder) · F MINOR — the reader
`loadPicturesRead` in the file's own format (R1 now +94 against +70, counted without packing, #2322) · E2 NIT-3 (the comment) · E1 MINOR
(s11: the in-place move touches no other switch; break t15) · E1 NIT-1 (s11: the old path of a mounted row; break t16) · s12 (a one-word
list of a re-present) · F NIT (breaks c12 and k5e) · E2 NIT-1 (`SAutoDownload.cs` compiled in csh, 5 tests, breaks c13–c16) · the a-cs re-base
(k2, k4, new k6, breaks k6a–d, k2g) · the hash re-base of `pins-defaultsb/a-defaults` (`661fda2f…` → `a4bb7c0e…`, one line in place) ·
D MINOR-1 … 6, NIT-7 … 17, F NIT-1 … 3, S NIT-1 … 6, E2 NIT-2, NIT-4 (records: the R4 wording of the gate row and P135, the walk's Off
steps, the merged base in the handoff and the status log, the codeqlfix sub-block back in its entry, the contract, line numbers, the
counts, the dev-only combinations). Numbers after the fixes: `pins-mediagate2` 34 rows (pass 34), CSH `pass=1142 fail=0`
(= 1115 + 27), `breaks-a` 64 / 64, `breaks-b` 22 / 22, `pins-mediagate/breaks` 24 / 24, both `--check` gates ✓, `size-check` PASS.
Recorded, not changed: F NIT (`scripts/pins-codeqlfix/source-files.mjs` still exempts `pins-mediagate` / `pins-memlean`; outside the
file areas, for a later tooling batch) · S residual of the fix (a pick in the few milliseconds between the reveal and the re-present
script still carries the old word; it needs the auto-download sheet open at that instant; P135) · the walk does not make a parked
re-present with a changed copy; the pins hold it (s12, k6).

**Round 3** (`fc4d5489`; five fresh read-only readers at high effort):

| Reader | Model | MAJOR · MINOR · NIT | Verdict |
|---|---|---|---|
| S security-only | Claude Fable 5.2 | 0 · 1 · 3 | CLEAN |
| E1 `src/shells/settings.html` privacy row | Claude Fable 5.2 | 0 · 2 · 4 | CLEAN |
| E2 the C# that sends the word | Claude Fable 5.2 | 0 · 0 · 4 | CLEAN |
| F the round-2 fixes, pins, size | Claude Opus | 0 · 0 · 5 | CLEAN |
| D records | Claude Opus | 0 · 3 · 7 | CLEAN |

Fixed after round 3 (commits `ad08ef43`, `dca97c4a`, `3218064d`, `90f93269` and the records commit after them): E1 MINOR-1 / NIT-3 /
E2 NIT-2 / F NIT-4 — a word-only `setCaps` list ran `scheduleRebuild()` and `autoSave()`: on the warm-parked phone document (it never
ran its exit) the hub was rebuilt one frame after `onRepresented` and a dirty edit could be flushed with no user act; `setCaps` now
returns after the in-place move for a list of the word alone (a Claude Fable 5.2 builder; `src/**` code +2) · S MINOR / E1 MINOR-2 —
no pin drove a PARKED document: row s13 (the real order exit → word → `setCapDev` → `onRepresented`, both directions, Privacy mounted
or not, with a control that shows the stale word) and breaks t17–t19, t23 · s14 (the warm hub keeps its node and flushes no save;
another cap or an empty list as before) and break t20 · E1 NIT-1 (`listSendsNothing`, break t21) · E1 NIT-4 (`capsKept`, break t22) ·
E2 NIT-1 (k6 `prefix` / `noExit`, break k6e) · E2 NIT-4, F NIT-1 (pin texts) · F NIT-5 (k5 names the five tests, break k5f) · the
records (D MINOR-1 … 3, NIT-1 … 7; S NIT-1 … 3; F NIT-2, NIT-3: three edited lines of `SettingsPage.xaml.cs` everywhere, the log lines
of P135, the proof of the re-present send and its posted order, a flip in the window, the older catch-all log line, the packing
clause of #2322, the escalation log). Numbers after the fixes: `pins-mediagate2` 36 rows (pass 36), CSH `pass=1142 fail=0`,
`breaks-a` 73 / 73 (t15 gained s11 `phone.hub.offKept` by the shell fix), `breaks-b` 22 / 22, `pins-mediagate/breaks` 24 / 24 (both
unchanged by round 3), both `--check` gates ✓, `size-check` PASS, R1 +94, `src/**` code +22. Recorded, not changed: inherited —
while a phone document is parked `setCapDev` cannot rebuild the hub (`scheduleRebuild` stops on `exiting`) and `onRepresented` keeps
a mounted hub, so a dev cap revoked while parked can leave the Developer row until the next rebuild (outside the file areas).

**Round 4** (`b00b7190`; five fresh read-only readers at high effort):

| Reader | Model | MAJOR · MINOR · NIT | Verdict |
|---|---|---|---|
| S security-only | Claude Fable 5.2 | 0 · 1 · 2 | CLEAN |
| E1 `src/shells/settings.html` privacy row | Claude Fable 5.2 | 0 · 1 · 3 | CLEAN |
| E2 the C# that sends the word | Claude Fable 5.2 | 0 · 0 · 3 | CLEAN |
| F the round-3 fixes, pins, size | Claude Opus | 0 · 0 · 4 | CLEAN |
| D records | Claude Opus | 0 · 3 · 8 | CLEAN |

No app code changed after round 4. Fixed after round 4 (pins and records only; commits after `b00b7190`): E1 MINOR (no row held that a
list in C#'s load shape — the word LAST — still rebuilds and flushes: s14 phase and break t24) · E1 NIT / F NIT-4 (the warm path's real
order in s14) · F NIT-2 (s13 pushes `setLastBackup` and `setIgnoredRequests` before the word) · F NIT-3 (a control with a key opposite to
its word) · E1 NIT (the two-entry shape stated in the head) · E2 NIT-1 (k5 reads the tests through the comment strip; break k5g) · E2
NIT-2 (`noExit` stated as a belt) · S MINOR / D MINOR-1 (P135: the word is handed to the WebView before the reveal, the stage is
input-live from the reveal, the guard is script-before-input order in the WebView — for the BE review; the flip case) · D MINOR-2, S
NIT-2, E2 NIT-3, F NIT-1, E1 NIT-3 (P135 cites `:2543-2567`, #2316 and the handoff the early return `:2554-2557`; the proof line names s12–s14
and k6) · D MINOR-3 (§ 5 holds the full run on the final tree at the end, after round 5) · S NIT-1, D NIT-2 (the gate row and the handoff name the flip variant) · D NIT-1,
3–8 (contract, status log, #2323, P136 log, handoff evidence, § 2, the inherited dev-row note in P135).
Numbers after the round 4 fixes (`91ef6239`): `pins-mediagate2` 36 rows (pass 36; the new checks are keys of s13 / s14), `breaks-a`
75 (t24, k5g new; the builder's full run 74 / 75 — break h4 of the untouched `a-chat` row missed two keys: its injected
`setTimeout(renderLog, 0)` is coalesced when the timer runs before the queued frame, a frame-phase order of jsdom (round 5,
reader F); red for exactly its reason alone three times of three, and 75 / 75 in reader F's full run), CSH `pass=1142 fail=0`, `build-shells
--check` ✓. No app code changed after round 4 (the last app change is `3218064d`, after round 3).

**Round 5** (`2b903b11`, the LAST permitted round; five fresh read-only readers at high effort):

| Reader | Model | MAJOR · MINOR · NIT | Verdict |
|---|---|---|---|
| S security-only | Claude Fable 5.2 | 0 · 1 · 3 | CLEAN |
| E1 `src/shells/settings.html` privacy row | Claude Fable 5.2 | 0 · 0 · 4 | CLEAN |
| E2 the C# that sends the word | Claude Fable 5.2 | 0 · 0 · 4 | CLEAN |
| F the round-4 pins, all breaks, size | Claude Opus | 0 · 1 · 1 | CLEAN |
| D records | Claude Opus | 0 · 2 · 6 | CLEAN |

After round 5 no code or pin file changed (the code and pin files equal `2b903b11`, the tree round 5 read; `git diff 2b903b11 HEAD --
Spixi src scripts` is empty). Records fixed (doc corrections, commit `168a9e41` and the commit of this verdict): S MINOR (P137: the rows
compile into every build, a store build too; a stored 0 acts only while Developer mode is on) · S NIT-1–3 (the gate row: the switch keys
are also read by the position push; the reload case of the re-send row; § 5 wording) · E1 NIT-3 (P135: the no-list sentence) · E2
NIT-3 (P135: the inline delivery cite and the MAUI rule as an assumption) · D MINOR-1 (§ 5: "after round 4") · D MINOR-2 (the final
run below; the heading of try 1 names its tree) · D NIT-1–7 (the handoff's flip case and s12–s14, P135 cite, the walk's label ends,
the contract line, the fix-list credit). Recorded, not changed (a code or pin change after the last round is not allowed; each with the
direction of a fix for a later batch): F MINOR — break h4 (`scripts/pins-mediagate2/breaks-a.mjs:192-194`) injects a coalescable
second render, so its red set depends on jsdom's frame phase; it is a fault of the break runner, not of the pin `a-chat` (its row
calls `renderLog()` once and cannot go red by this mechanism on an unchanged tree); direction: inject `{ renderLog();
setTimeout(renderLogNow, 0); }` · F NIT / D NIT (`a-settings.mjs:431` cites `:316-319`; the Declined push is `:320`) · E2 NIT-1 (no
key holds the `[TestClass]` attribute of `MediaWordTests`; `b-cs.mjs:114` reads the raw file; direction: one key on the stripped text
and a break) · E2 NIT-2 (the three composed senders are held by text only — the stated limit; about 25 lines of stubs would let csh
run both partials) · E2 NIT-4 (`SAutoDownload.cs:21` still calls the key "the mirror"; an unchanged line) · E1 NIT-1 (no row holds
what the `wait` state SENDS: unreachable in the app, nothing sets `SPIXI_ENV`) · E1 NIT-2 (s14 `warm.*` starts from a list of neither
word, a pair C# cannot send in one process) · E1 NIT-4 (s14 `realOn` / `realOff` send the load list as a second list).

**The full smoke on the final tree** (`168a9e41`; code and pin files = `2b903b11`; try 2 of 2; cloud twin, `npm ci` → jsdom 29.1.1,
`../Ixian-Core` @ `097341a`, .NET SDK 10.0.115, `TZ=America/Los_Angeles`; one run, 59 minutes, nothing else running):
**`smoke test CLEAN — 8181 pass`** (0 failures; = 8145 of `a3d501cb` + 36 of `pins-mediagate2`). CSH `pass=1142 fail=0`.

**Verdict: CLEAN at round 5** (MAJOR per round 0 · 0 · 0 · 0 · 0).
