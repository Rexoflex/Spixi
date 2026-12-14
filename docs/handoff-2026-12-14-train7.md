# Handoff — merge train 7 (`train7`), 2026-12-14

## 0 · State
- `work/train7` = `redesign/frontend` @ `0152059d` + `work/honesttick` @ `1311d8ef` + `work/fixb7` @ `a8f41f45` (both `--no-ff`, honesttick first), then two commits of values (`a70df40` the csh row tests, `364d23b` the pins), the break suites of § 2 (`267cf5d`, `93e60ea`), the records and the walk (`3ed86aa`, and the last fill of the review lines). Page: https://claude.ai/artifact/D31PVTSE85Uaz18YjcwxgY WALK-READY when pushed: Damir opens ONE pull request (compare link in `claude/session-train7-status.md`), builds once, walks `docs/walk-train7.md` (= the page "Spixi walk — train 7").
- Numbers: smoke **`smoke test CLEAN — 8318 pass`** · CSH **1315** · both `--check` gates · `cs-syntax-check` · `size-check` PASS (app C# +123 → 65,684; switches 63 → 65; `src/**` code +50). DECISIONS #2493–#2496 · L406 · no packet.
- ⚠ C# UNCOMPILED = the lists of both batches (#2493). The first compile: `redesign-ci` on the pull request (Windows), then S-WIN and T-ABUILD of the walk.

## 1 · The merge (#2494)
- 27 files are changed by both branches; 24 had a git conflict, 3 merged by git (`docs/release-readiness.md`, `scripts/smoke-test.mjs` — both registration lines, honesttick first, `CHAT_KB_CEIL` 998 — and `scripts/pins-lockb/b-csharp.mjs`, green alone).
- App source: `SpixiFlags.cs` = both hunks whole (proof: minus honesttick's lines it is byte-equal to the fixb7 file); `SwitchRowRules.cs` = both rows, the ONE new line `Spixi/Utils/SwitchRowRules.cs:20` `("openfail", OpenFailFlags.OnKey),`; `src/shells/dev.html` = both rows (openfail tenth, pushrow eleventh); the built `dev.html` by the generators.
- Proof files (in the session, not in the repo): at the merge commit every file that only one branch changed is byte-identical to that branch (86 honesttick-only, 59 fixb7-only); after the value commits only five `scripts/` files differ from their branch (the exception of § 2).

## 2 · Re-based values (each ONE time, to the merged tree; no rule changed)
| File | Row / name | honesttick | fixb7 | train7 (new) |
|---|---|---|---|---|
| `scripts/pins-fixb1/g-sparekeep.mjs` | `FLAGS_FROZEN` (SHA-256 of `SpixiFlags.cs`) | `cb89351d9de6…` | `5cab75613ab5…` | `dce1e772a096…` (both blocks, both init lines) |
| `scripts/pins-histcs/a-path.mjs` | `BASE.flagsRest` · `BASE.sclRest` | `b3557a2b3d66…` · `1cc67b59112c…` | `8e75e144e10e…` · `bb80f7ab9a79…` (base) | `a782b4c75f04…` · `1cc67b59112c…` (honesttick's; fixb7 does not change the page) |
| `scripts/pins-honesttick/b-cs.mjs` (b6) | `BASE.flags` · `BASE.rows` · block end · `rowsEnd` · `tenRows` · `rowAbsent` | `7e3372d47de9…` · `361e9cfb81ce…` (0152059d) · last `\n}` · …addagain, openfail · 10 · base text | — | `5cab75613ab5…` · `7931cc671cc3…` (= the fixb7 files; proven equal) · the PushRowFlags head · …addagain, openfail, pushrow · 11 · the fixb7 text |
| `scripts/pins-honesttick/a-shell.mjs` (a6) | `DEV_OTHERS` · pushes · positions | 9 others · `1,1,1,1,1,1,1,1,1,0` / `0,0,0,0,0,0,0,0,0,1` · openfail last | — | + `pushrow` · `1,1,1,1,1,1,1,1,1,0,1` / `0,0,0,0,0,0,0,0,0,1,0` · openfail `-2`, pushrow `-1`; count 11 |
| `scripts/pins-fixb7/c-cs.mjs` (c2, c3) | `initRead` · `rowsEnd` · `devLast` | — | `AddAgainFlags.read(); PushRowFlags.read();` · …addagain, pushrow, 10 names · `-2` addagain | `AddAgainFlags.read(); OpenFailFlags.read(); PushRowFlags.read();` · …addagain, openfail, pushrow, 11 · `-2` openfail, `-3` addagain |
| `scripts/pins-bgpause/a-cs.mjs` | `ROW_NAMES` · `tableLast` · `label` · a8c pushes / count · bad widths | …openfail · netpause `-3` · `1,0,1,0,0,1,1,0,1,1`, 10 · 9 / 11 | …pushrow · netpause `-3` · `1,0,1,0,0,1,1,0,1,0`, 10 · 9 / 11 | …openfail, pushrow · netpause `-4` · `1,0,1,0,0,1,1,0,1,1,0`, 11; `0,0,0,0,0,0,0,1,0,0,0` · 10 / 12, `…2,1,1,0` |
| `scripts/pins-idlefix/b-dev.mjs` | `OTHERS` · bad widths · pushes · `e1.last` | …openfail · 9 / 11 · 10 digits · NAME `-4` | …pushrow · 9 / 11 · 10 · NAME `-4` | …openfail, pushrow · 10 / 12 (the 2, x, empty among 11) · 11 digits · NAME `-5` |
| `scripts/pins-mediagate/b-page.mjs` (b3) | classes after MediaAutoFlags | …AddAgain, OpenFail, `}` | …AddAgain, PushRow, `}` | …AddAgain, OpenFail, PushRow, `}` |
| `scripts/pins-mediagate2/b-cs.mjs` | `NAMES` · `KEYS` · pair count | …openfail · 10 | …pushrow · 10 | …openfail, pushrow · 11 |
| `scripts/pins-mediagate2/b-dev.mjs` | `NAMES` · `KEYS` · `DIG` · bad · good push | 10 · `1,0,1,0,0,1,0,1,1,1` · 9 / 11 | 10 · `1,0,1,0,0,1,0,1,1,0` · 9 / 11 | 11 · `1,0,1,0,0,1,0,1,1,1,0` · 10 / 12 · 11 ones |
| `scripts/pins-renewkeys/a-card.mjs` | `DEV_OTHERS` · `NINE` · bad · `e1.ninth` · pushes · count | …openfail · 10 ones · 9 / 11 (bad at the 9th) · DEV_NAME `-2` · 10 | …pushrow · 10 ones · 9 / 11 (bad at the 10th) · DEV_NAME `-2` · 10 | …openfail, pushrow · 11 ones · 10 / 12 (bad at the 9th) · DEV_NAME `-3` · 11 |
| `scripts/pins-renewkeys/b-cs.mjs` | `rowsEnd` · `nineRows` | …addagain, openfail · 10 | …addagain, pushrow · 10 | …addagain, openfail, pushrow · 11 |
| `scripts/pins-walkauto/a-auto.mjs` | `NOT_AUTO` | 4 names, …openfail | 4 names, …pushrow | 5 names, openfail then pushrow (counts derived: 6 + 5 = 11) |
| `scripts/pins-lockb/b-csharp.mjs` | `flags` hash (no text conflict) | cuts the `OpenFailFlags.read();` line | `1ffff5a1e642…` | unchanged: green alone on the merged tree |
| `scripts/csh/SwitchRowTests.cs` | names, keys, refused verbs, digit strings, counts | 10 (openfail) | 10 (pushrow) | 11: both names and keys, both verb near-miss sets, 11 digits (absent: `1,1,1,1,1,1,1,0,1,1,0`), counts 11 |
| `scripts/csh/AddAgainRulesTests.cs` | `rows.Length` · "and only it" | 10 · 9 ones | 10 · 9 ones | 11 · 10 ones (honesttick's expression) |
| `scripts/csh/OpenFailRulesTests.cs` | length · positions | 10 · `1,1,1,1,1,1,1,1,1,0` | — | 11 · `1,1,1,1,1,1,1,1,1,0,1` |
| `scripts/csh/PushRowTests.cs` | index · neighbour · digit | — | 9 · addagain · `[9]` | 10 · openfail · `[10]` |
| `scripts/csh/csh.csproj` | `Compile` lines | `OpenFailRules.cs` | `PushRowRules.cs` | both, honesttick first |
| break suites (rounds 1–2) | honesttick `breaks-b` f6, k13x · fixb7 `breaks-c` x13, s13, s14, s20 · renewkeys `breaks-a` k43 | cut `openfail` as the last pair · — | — · cut `pushrow` after addagain, init after AddAgain | cut where it stands (the next pair follows; s20: NOT_AUTO without pushrow after openfail); red sets + `PushRowTests.developer_row` (k13x, k43), + `OpenFailRulesTests.the_tenth_developer_row` (x13); renewkeys k43 not run |

## 3 · The walk page against its sources (every changed line; #2495)
The sheet and the page are rendered from ONE row list by a local script; it first proved that every one of the 37 source cards renders back byte for byte. Head: new text from both heads. Changes (card (source) · field · why: old → new):
- **S-COPY** (honesttick) · meta: `honesttick set-up` → `train 7 set-up` (fixb7 S-COPY folded: its one line = step 2 with another folder name).
- **S-NOTE** (honesttick) · meta → `train 7 set-up`; s3, s4 = fixb7 S-NOTE s1 (the OneSignal row on the OLD build) and s3 (Developer mode on); s4.a + "On Windows: start Spixi (**Ctrl+F5**, no wipe) for it, then close Spixi." (s1 closed it); fixb7 s2 (the same two notes as s1–s2) not kept.
- **S-BRANCH** (honesttick) · meta → `train 7 set-up`; title, s3.c, s3.e (two places): `work/honesttick` → `work/train7`; y (none) → "The train's branch: honesttick, then fixb7, merged on the merge of train 6. Steps 5 and 6 prove that the base, both batch heads, the new file of each batch and the script of A-PUSH are there. Do NOT build and do NOT install yet: card A-PRE needs the build that is on the phone now."; s5 "checks the base … and the new file of the batch" (`train6=… openfail=… same=…`) → the base and both heads (`train6= honesttick= fixb7= same=`, full hashes `1311d8ef…`, `a8f41f45…`); s6 new: `openfail= pushrow= script=` (fixb7 S-BRANCH s3's file and script checks), `script=False` → tell the main chat.
- **S-WIN** (fixb7) · meta → `train 7 set-up`; y + "The wipe also deletes `ixian.cfg` (OF-NEW writes it again)." (honesttick's); s2.e: the compile list of both batches ("honesttick: … ; fixb7: …"); honesttick S-WIN s3 "Close Spixi." not kept (W-BUILD and W-CHIPS use the open Spixi).
- **W-BUILD** (fixb7) · title: "the tenth Developer row" → "the eleventh Developer row" (its step "the LAST row" stays true).
- **OF-NEW** (honesttick) · s1.a: "Spixi is closed. Run cfgNew." → "Close Spixi on Windows. Wait 5 seconds. Run cfgNew." (W-CHIPS leaves Spixi open).
- **OF-BUILD** (honesttick) · s1.e: "The last row of the card is …, right after the Add again row, and it is ON." → "The tenth row of the card is …, right after the Add again row (the last row is the flagPushRow row of fixb7), and it is ON."
- **T-ABUILD** (fixb7) · meta → `train 7 set-up`; title `work/fixb7` → `work/train7`; y: the first Android compile of both batches; s2.c `fixb7-android-build.txt` → `train7-android-build.txt`. honesttick S-ABUILD not kept: its wipe and build = s1–s2, its log clear and install = s3–s4 (`pushoff-2.ps1 -Step clear` runs `logcat -G 16M` and `-c`), its open-by-hand = A-BUILD s1, its count = A-BUILD s4.
- **OF-A-END** (honesttick) · s3 "Developer mode as S-NOTE noted (A52s) …" not kept: R-END (next) step 1 needs Account › Developer on the A52s; R-END step 2 does the same on both devices.
- **A-BUILD** (fixb7) · s4 new (honesttick S-ABUILD s4): "Run this line. It counts the state line of honesttick in the same log file …" — `(Select-String -Path "…\Spixi\Claude outputs\_transfer\pushoff-2-aon-count.txt" -SimpleMatch "[FLAGS] openfail on=1").Count` → **1** or more.

## 4 · Review (#2496)
- Round 1: Claude Fable 5.2 (security only: the three app files, the built `dev.html`, the gate sections, the proof) CLEAN, 1 NIT (the fixb7 gate section says "the tenth Developer row `pushrow`"; kept: records whole). Claude Opus (the values, the csh tests, the smoke registration, the records, the walk) NOT CLEAN: 2 MAJOR (OF-A-END s3 vs R-END s1; "three commits of values"), 3 MINOR (the finds of six deliberate breaks; the row texts of re-based pins keep "ten" — kept, #2494; S-NOTE s4 on Windows), 2 NIT ("11 pins" → 10; the head comment of `SwitchRowTests.cs`). Fixed in two commits (`267cf5d` the breaks and the comment, `3ed86aa` the walk and the records).
- Round 2: one fresh Claude Opus reader over the fix: NOT CLEAN (1 MINOR: break s20's find not re-based; 2 NIT: the x13 why, "one commit"), fixed (`93e60ea`). Round 3: one fresh Claude Opus reader over `93e60ea`: CLEAN (1 NIT: this § 0 commit list, fixed). **CLEAN at round 3.**
- Deliberate breaks after the clean smoke, one run each: honesttick `breaks-a` 23/23, `breaks-b` 60/60; fixb7 `breaks-a` 22/22 (store), `breaks-b` 22/22 (chips), `breaks-c` 37/37 (switch), `breaks-d` 15/15 (scanner) — each red for exactly its reason. renewkeys `breaks-a` (k43 re-based) not run.

## 5 · Owed
- Damir: open the pull request, build once, walk 32 cards (Windows + Android; Apple later), merge when CI is green and the walk is read. The main chat reads CodeQL ("analyze (javascript-typescript)") and `redesign-ci` on the pull request.
- Open for Damir from the batches (unchanged): fixb7 #2464, #2465, #2467 (G-PRIVACY-ROW); honesttick Core asks OPENFAIL-1 to 4 (P145).

## 6 · Lesson
- L406 — a merge train whose batches re-base the same table: run each batch's own pins and harness tests alone on the merged tree before the full smoke; prove the joined app file against the other branch byte for byte.
