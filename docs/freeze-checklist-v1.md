# Freeze checklist — `freeze-v1` (sign-off list for Damir)

Created S13, 2026-10-09. Source: `docs/freeze-inventory-2026-10-08.md` §5 + `docs/release-readiness.md` S6 (+ the pre-freeze
gates that sit before it). Damir ticks each box (a session only writes the state cells; `freezeprep` ticked none); the tag (G-1t) is set only when every box is ticked or a DECISIONS row accepts the gap.

**Measured 2026-10-09** = `grep -rl` over `Spixi/` + `src/`, `Spixi/Resources/Raw`, `obj/`, `bin/` excluded. "demo" = `src/demo/spixi.iife.js`
(the generated demo bundle; it follows its sources). Smoke now **5687** (re-measured before the tag) · CSH **344**.

**Re-measured 2026-11-29 by `freezeprep`** on `redesign/frontend` @ `b812b7a2` (DECISIONS #2196): every "Current state" cell
below is true on that tree plus this batch; a changed cell holds **(fp)** before the new text (at its start, after
the old text that it keeps, or after the state word that stays first); a replaced old text is in git history. The
probe counts: `docs/freeze-probe-census.md`. The tag steps and the baseline record: `docs/freeze-baseline-v1.md`.
Smoke of record **7657** + this batch's rows, 0 failures (`smoke test CLEAN — <n> pass`) · CSH **967**.

## A · Code retire set (S6)

| ☐ | ID | Item | Current state | Owner | Closes it |
|---|---|---|---|---|---|
| [ ] | C-1 | `maxLogCount = 1` + RELEASE BLOCKER marker removed | (fp) still `5` — `Spixi/Meta/Config.cs:105`, marker `:86`; gate 23 `scripts/smoke-test.mjs` (the row `★★ gate 23 THE CONTRACT AS A PAIR`). **At the tag, batch `loglimit`, last train** (#2160 (2), #2194): the LAST change before the tag; the exact edit and what gate 23 prints: `docs/freeze-baseline-v1.md` § 1 | Damir (at the tag) | gate 23 accepts the legal pair (value 1, no marker) |
| [ ] | C-2a | 0 `[CDPERF]` emitters | (fp) **MOVED to stage 2** (#2160 (1), #2193). 15 files (10 C# + 4 src + demo), unchanged; 15 live C# lines that write (`SpixiContentPage.cs` 7 · chat page 3 · Home 3 · `AppNewPage.xaml.cs` 2) + 31 page lines | us (stage 2) | pin flips PRESENT → ABSENT |
| [ ] | C-2b | 0 `[SCROLL]` | (fp) **MOVED to stage 2** (#2193); 1 file — `src/shells/chat.html` (unchanged) | us (stage 2) | pin ABSENT |
| [ ] | C-2e | 0 `[EXCERPTDIAG]` | (fp) **MOVED to stage 2** (#2193); 1 file — `HomePage.xaml.cs` (unchanged) | us (stage 2) | pin ABSENT |
| [ ] | C-2f | 0 `[KBDIAG]` / 0 `[M5]` | (fp) **MOVED to stage 2** (#2193); `[KBDIAG]` 2 files (`message-menu.js` + demo) · `[M5]` 4 files (2 C#) — unchanged | us (stage 2) | pin ABSENT |
| [ ] | C-2g | `[M6]` removed or kept by a row | (fp) **MOVED to stage 2** (#2193); 2 files — `SpixiContentPage.cs`, `src/styles/base.css` (unchanged); no keep row | us (stage 2) | pin ABSENT, or a DECISIONS keep row |
| [ ] | C-2h | 0 `[CALLSWAP]` | (fp) **MOVED to stage 2** (#2193); 1 file — `CallPage.xaml.cs`; F-0b-a still has no closing row | us (stage 2) | F-0b-a closed → pin ABSENT |
| [ ] | C-2j | `[LOCKDIAG]` + `SPIXI_DEV_COEXIST` retired or kept | (fp) **MOVED out of the freeze** (#2193): `[LOCKDIAG]` 2 C# files: the whole file `SLockDiag.cs` goes under the dev fence in **stage 1** (track `s1devfiles`, #2160 (1)); its only emitter, so a store build writes no `[LOCKDIAG]` line after `s1devfiles`; the hit in Android `SPlatformUtils.cs` (`:300`) is a comment, which goes with the stage-2 comment work; the keep / retire of the dev symbol is stage 2 (#2193) · `SPIXI_DEV_COEXIST` now 18 C# files + `Spixi.csproj` + 4 src (+ the demo bundle, 2 lines) — a fence, not a probe: the store-release gate refuses it (O-35) | us + Damir (stage 1 / stage 2) | pin, or a DECISIONS keep row (#916) |
| [ ] | C-2k | KEEP list of the other probe tags | (fp) **MOVED to stage 2** (#2193): still no list; the counts are unchanged (`docs/freeze-probe-census.md` § 4). Files at S13: NOTIFDIAG 8 · RESTOREDIAG 5 · CRASHDIAG 4 · DEVSEED 3 · L14 3 · WEBVIEW 3 · NICK 3 · KBTRAY 2 · DIVIDER 2 · WALLETDIAG 2 · SCANDIAG 2 · PRESENCE 2 · APNSDIAG 1 · MEMDIAG 1 · WV2 1 · SPEAKER 1 · CALLPAINT 1 | Damir → us | DECISIONS row with the KEEP set → one pin asserts the rest at 0 |
| [ ] | C-2l | `[P1]` probes retired or kept | (fp) **MOVED to stage 2** (#2193); now 29 files (19 C# + 10 src) + the demo bundle; 194 store code lines name `P1Perf` (16 files); the whole files `PushFetchProbe.cs` (215 store code lines) and `SLockDiag.cs` (80) are **stage 1** (`s1devfiles`); `P1Perf.cs` keeps its 97 store stub lines | Damir → us | KEEP / retire per probe (row), then pin |
| [ ] | H-10 | The 2 KNOWN smoke failures (#136 · B3) | (fp) **FIXED by `freezeprep`** (Q5 (a) of #2160; #2190–#2192): both rows re-based to their property (`scripts/pins-freezeprep/a-receive-cap.mjs`, `b-clear-entries.mjs`, each with its deliberate breaks); `KNOWN_PREEXISTERS` is empty; a run with 0 failures ends `smoke test CLEAN — <n> pass` | Damir + us | fixed, or a DECISIONS row accepts them for release |

## B · Baseline and tag (S6)

| ☐ | ID | Item | Current state | Owner | Closes it |
|---|---|---|---|---|---|
| [ ] | G-1 | Final smoke count locked WITH the Core sibling + freeze row + full-app #46 CLEAN | (fp) smoke 7657 · CSH 967 on `e3d69266` (train 2; `b812b7a2` is a docs merge) + this batch's rows, 0 failures; the freeze call is planned for Thu 2026-12-03 (the endgame plan § 5; #1971 (5): "Wed or Thu"); no freeze DECISIONS row yet; the full-code review (#46 of the whole app) comes after stage 1 (`m171`) | Damir + us | DECISIONS freeze row naming the counts + a #46 verdict CLEAN |
| [ ] | G-1t | `freeze-v1` + `pre-strip` free on origin; tag + baseline artifacts | (fp) the steps and the record are written: `docs/freeze-baseline-v1.md` (#2195); not checked yet (Damir runs `git ls-remote --tags origin` at the freeze call) | Damir | `git ls-remote --tags origin` clean; tag set; bundle size + hash, shell hashes, smoke output, HEAD recorded |

## C · Walk and quality gates before the tag

| ☐ | ID | Item | Current state | Owner | Closes it |
|---|---|---|---|---|---|
| [ ] | V-* | Every V row WALKED or OUT | (fp) PARTLY: the office walk of 2026-10-15 ran on iPhone + Mac (WALK #1459: iPhone 111 P · 1 F · 7 N/A, Mac 113 P · 1 F · 6 N/A, 4 legs open); the Apple walk is owed again for the newer batches (`CLAUDE.md` "Walk debt"); W + A walked batch by batch up to train 2 (#1976, #1977). No per-V-row sweep of the readiness table since S13 | Damir | `docs/office-walk-sheet-v1.md` + the S13 walk → WALK rows; each fail fixed or ruled |
| [ ] | V-26 | 12-FLASH launch blocker closed | (fp) WALKED on Android (WALK #1275: 13-FLASH-L and 13-FLASH-D pass, 0 blank frames); the iPhone leg has no result in the tree | Damir | recording, 20 opens light + dark, 0 blank frames (frame scan) |
| [ ] | V-32 | 12-BAND ruled | (fp) ACCEPTED for v1 (#1286; #1293 "12-BAND ACCEPTED") | Damir | DECISIONS row: ship with it / wait for the SDK |
| [ ] | V-19 | Quality items: CodeQL · CI · isolation check · bridge contract · property tests | (fp) PARTLY: all five BUILT by `qtools` (#2070–#2079, merged with train 2); the isolation check, the contract check and the gate diff stay REPORTS until Damir rules (#1972 (2), #2077) | us | each item runs green, or moved after the tag by a row |
| [ ] | E-M2 | Mac clone re-synced before the office build | (fp) OPEN — the reminder stays (#1741 (1)); the first Mac step of the Apple phase is that check | Damir | `git log --format=%h --grep="Claude-Session" \| wc -l` → 0; no ahead / behind |

## D · Security and decisions before the tag

| ☐ | ID | Item | Current state | Owner | Closes it |
|---|---|---|---|---|---|
| [ ] | G-6 pre-run | Introduced-vs-inherited sweep over the delta from `0e85a4b8` | DONE S13 — `docs/security-sweep-s13.md`: 38 OK · 4 OURS-OPEN · 5 LEGACY · 2 UNPROVEN (#1273); formal re-run = S10; (fp) the delta grew since (S14 … train 2, gate sections per batch); no re-run yet | us | — (this run); S10 re-run after the strip |
| [ ] | OURS-OPEN 1 | About / How-to links use the generic `ixian:openLink` on SettingsPage | (fp) FIXED: `ixian:aboutLink:<id>` whitelist (#1285; `SettingsPage.xaml.cs` `aboutLinkUrl`) | us | `ixian:aboutLink:<id>` C# whitelist built + pinned, or Damir's accept row |
| [ ] | OURS-OPEN 2 | O-01: the chat document can read the balance via feeQuery | (fp) ACCEPTED for v1, O-01b FIXED (#1286) | us + Damir | fix, or Damir's accept row |
| [ ] | OURS-OPEN 3 | O-40: password form in `settings.html` (second host, parked WebView) | (fp) ACCEPTED (#1293) | us + Damir | fix, or Damir's accept row |
| [ ] | OURS-OPEN 4 | 21 carried ⛔ O-rows | (fp) PICKED (#1293: 10 FIX · 12 ACCEPT); the FIX rows built in S15 (`docs/security-handover-gate.md` "The #1293 FIX rows (built, #1303)"); the table is `:1165-1192` | us + Damir | each fixed, accepted, or moved to BE (A-5) — may run after the tag, before handover |
| [ ] | UNPROVEN | §4.4 Windows mini-app storage partition · 79 new `ex.Message` log lines | (fp) PARTLY: the mini-app marker built (#1469); the one storage partition C-12 parked (#1470, #1744 (1)); the `ex.Message` read has no record | us + Damir | Windows dev-tools line (A-4, `0\|null`) · log-line read: no secret / address in a message |
| [ ] | O-35 | Every STORE build passes `-p:SpixiStoreRelease=true` — e.g. `dotnet publish Spixi/Spixi.csproj -f net10.0-android -c Release -p:SpixiStoreRelease=true` (same flag for `-f net10.0-ios` / Windows); never `-p:SpixiDevCoexist=true` | gate BUILT S15 — target `SpixiStoreReleaseGate` in `Spixi/Spixi.csproj` refuses Debug, `SpixiDevCoexist=true` or `SPIXI_DEV_COEXIST` (#1293) | Damir (each store build) | the build log shows `Spixi store-release gate: passed` |
| [ ] | G-3b | `file:line` proof per SECURITY.md invariant | DONE S13 — `docs/security-sweep-s13.md` Part 2 (#1269 (4)); (fp) the SECURITY.md §3 / §5.1 update that #1273 asks for is not made (last change of `SECURITY.md`: 2026-07-09) | us | — |
| [ ] | G-3e | Every T2 "blocks S5 / S6" row decided | CLOSED S13 from the inventory (#1269 (4)); H-5 · H-20 · H-22 (R-01) stay open as T2 rows | Damir | — |
| [ ] | G-3a / G-3c | Architecture map + refactor inventory | MOVED after `freeze-v1` (#1269 (4)); (fp) not built; the full-code review is the audit of record (#1963 (2)) | us → Damir | runs in S7, before the S8 picks |

## E · Skill checklists (`spixi-finalization-checklists`)

| ☐ | ID | Item | Current state | Owner | Closes it |
|---|---|---|---|---|---|
| [ ] | §4 copy | Copy and claims check over S11 / S12 / S13 copy (hints, About, update card, E2E row) | (fp) not run (no checklist-pass row; later claims rows #1425, #1458, #1548 are not that pass); the site's "No servers" / unconditional PQ claims stay out of the app (#1265); E2E second line dropped (#1269 (1)) | us | checklist pass written into a DECISIONS row |
| [ ] | §1 UI | UI audit: both themes, a11y, 13 locales | (fp) no audit pass recorded; the axe report runs in CI as a REPORT (`qtools`, `scripts/quality/a11y-scan.mjs`); VoiceOver still not run (#1459 F2-VO-I N/A) | us + Damir | audit pass + 9-A11Y / VoiceOver walked or ruled optional (E-I7) |

**Not freeze items (for reference):** C-4 version bump = S12 — still `0.9.22` (`Spixi.csproj`, `ApplicationDisplayVersion`, (fp) `Config.cs:48`). T1 BE rows block S10 / S12,
not the tag; send group (a) B-25 … B-34 before the tag if possible (an unapproved verb changes frozen code).

**Sign-off:** Damir ________ date ________ · tag commit ________
