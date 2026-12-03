# Handoff 2026-12-02 memlean — memory levers L1 + L2 + L5 behind three switches (WALK-READY, rides train 4)

File name: `docs/handoff-2026-12-02-memlean.md`. Read this FIRST, then DECISIONS #2253–#2262. Number block of this session:
#2253–#2267 (used: #2253–#2262; #2263–#2267 stay empty) · lessons L364–L367 (used: all four) · packets P129–P131 (used: all
three). The main chat gives the next block; it writes the next prompt.

## 0 · State
- Branch: `work/memlean` @ the record commit (this file) · built on `redesign/frontend` @ `97fd1459` ("Merge pull request #35
  from Rexoflex/work/freezeprep"); the base moved before the push to `135f2127` ("Merge pull request #36 from
  Rexoflex/work/s1proof"), merged into the branch by ONE merge commit `e229d0e1` (conflicts only in the record files and
  the smoke registration line: both sides kept, the base first; two old "Where we are now" bullets folded) · push: made AFTER this commit, each commit read back through
  the GitHub API (#1546 (3)) · pull request: Damir opens it with the compare link
  `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/memlean?expand=1` (the title and the description to
  paste are in `claude/session-memlean-status.md`; the session does not open it, #1546) · merge = Damir (a merge commit, #1505).
- CI (`redesign-ci`): not run at the time of this commit — it runs on the pull request that Damir opens; the main chat reads it.
- Smoke (cloud twin, Ixian-Core @ `097341a`, `npm ci` → jsdom 29.1.1, .NET SDK 10.0.115, Node 22.23.5,
  `TZ=America/Los_Angeles`, `--max-old-space-size=4608`): **the merged tree: `smoke test CLEAN — 8061 pass`** (= 8031 of
  `135f2127` + 30; nothing ran beside it) · before the merge: base `smoke test CLEAN — 7809 pass` · the round-3 tree (the code
  of the push): `smoke test CLEAN — 7838 pass` + 1 load-timing row in that run (`pins-fixb1/f-scrollbar` 1c, 0 states — the class of #1827 (4), the row the `tourfix` base run also saw; that module alone 7 / 7 twice) = 7839 rows = 7809 + 30 · delta +30 = the new pin rows (`pins-memlean` a 8 · b 7 · c 5 · d 4 · e 6) · CSH `pass=1085 fail=0` (= 1059 + 26: MemCollect 9,
  CacheTrim 6, InvSkip 7, MemoryFlags 4) · both `--check` gates ✓ · `size-check` PASS (R2 0, R5 0, R6 0).
- Review: #46 **CLEAN at round 3 of 5** (MAJOR per round 1 · 0 · 0) · brief `docs/review-brief-memlean.md` § 5 (#2261) ·
  models: lead Claude Opus; builders Claude Opus (three, one per lever, and their fix rounds); readers fresh and read-only at
  high effort: Claude Fable 5.2 (the security-only pass and `NetworkProtocol.cs` whole, every round), Claude Opus (the other
  readers).
- ⚠ C# UNCOMPILED: `Spixi/Utils/BackgroundMemory.cs`, `Spixi/MauiProgram.cs`, `Spixi/Platforms/Android/MainApplication.cs`,
  `Spixi/Utils/SpixiContentPage.Life.cs` (Android: Damir's build is the first compile) · `Spixi/Utils/SharedItems.cs`,
  `Spixi/Pages/Chat/SingleChatPage.Trim.cs`, `Spixi/Utils/Utils.cs`, `Spixi/Network/NetworkProtocol.cs` (CI's Windows compile
  first). The four rule files, `SpixiFlags.cs` and `MemoryFlagsLine.cs` compile and run in csh.
- Code files at the push = the tree the round-3 readers read (SHA-256 in § 6).
- Definition of done: `docs/release-readiness.md` WK-MEMLEAN (new, OPEN — the walk is owed).
- Still owed: the walk (train 4; Android A52s + a short Windows part; Apple later) · the first compile of the Android C#.

## 1 · What this session did
| Item | Result | Evidence | DoD row |
|---|---|---|---|
| L0 switches | `MemoryFlags` (`MemCollect`, `CacheTrim`, `InvSkipBlock`), absent = ON, a stored 0 only in dev mode; the dev state line `[P1] flags memlean …` (`MemoryFlagsLine.cs`) | #2253; csh `MemoryFlagsTests`; pin `pins-memlean/d-flags` | WK-MEMLEAN |
| L1 MemCollect (P129) | one collection on the pool ~3 s after `OnPause` (cancelled by `OnResume`, first statement) or in the trim hook at ≥ 40; once per entry; not during a call | #2254; csh `MemCollectTests` 9; pin a-collect a1–a8 | WK-MEMLEAN |
| L2 CacheTrim (P130) | chat info keeps no previews after its push (every platform); the Android trim at ≥ 40 drops four caches that refill on demand; `lastScan` is neither capped nor dropped (no refill) | #2255; csh `CacheTrimTests` 6; pin b-cachetrim b1–b6 + b-off | WK-MEMLEAN |
| L5 InvSkipBlock (P131) | mechanism proved in a narrower form (TIV's header clears an accepted block's item); a block above both heights is not added; the request bytes unchanged | #2256; csh `InvSkipTests` 7; pin c-invskip c1–c5; Fable 5.2 reader N / N2 | WK-MEMLEAN |
| walk door | `scripts/pins-memlean/walk-switches.sh` (`run-as … sh -s 0\|1`), the default preference file only; never the secure store | #2257; pin e-walk e1–e6 | WK-MEMLEAN |
| re-bases | `pins-fixb1/g-sparekeep`, `pins-coldstart1/a-lines`, `pins-fixb3/b-delete-history` | #2258 | — |
| size | R1 +206 app C# code lines against +120 (store-compiled +197; reason in #2259); R2 0 · R5 0 · R6 0 | `size-count`, `size-check` | — |
| Core cause | `processCache()` has no caller (one line, no ask) | #2260 | — |

### The cache table (L2, found in the tree; P130 has the thread-safety column)
| Cache | Owner | Holds | Bound today | Refills | Read on | This batch |
|---|---|---|---|---|---|---|
| `lastScan` | `SharedItems.cs:72` | chat info's item list per friend (incl. the previews) | none | NOT on demand | main thread, `cacheLock` | keeps no previews (the cap); never dropped |
| `thumbCache` | `SharedItems.cs:177` | preview data URIs | 200 | decode | scan's pool thread, `thumbLock` | dropped at ≥ 40 |
| `localizedHtmlCache` | `SpixiContentPage.cs:6416` | localized shell documents (Android) | 18 files | localize | UI thread; concurrent map | dropped at ≥ 40 except chat / home |
| `chatThumbLru` | `SingleChatPage.xaml.cs:8137` | preview JPEG bytes | 128 | the store on disk, decode | drainer / pool; own lock | dropped at ≥ 40 |
| `mediaThumbOld` | `SingleChatPage.MediaOrigin.cs:25` | preview JPEG bytes | 64 | decode | drainer; own lock | dropped at ≥ 40 |
| `chatThumbCache` + order | `SingleChatPage.xaml.cs:7835-7836` | preview data URIs (PhotoThumbStore OFF) | 64 | decode | `chatThumbLock` | dropped at ≥ 40 |
| `imageUriCache` | `Utils.cs:137` | avatar data URIs | 128 | file read | any; concurrent map | dropped at ≥ 40 |

## 2 · Walk
Sheet: `docs/walk-memlean.md` = the page "Spixi walk — memlean" (17 cards: set-up M-0 … M-2, Android A-BUILD … A-END, Windows
W-BUILD, W-1, Apple AP-1 later). The tour needs `tourfix`: card M-2 puts `work/tourfix` into a worktree `Spixi-tourfix` until
tourfix is merged. The switches reach the phone by the script of card A-SW (the dev build is debuggable); if `run-as` is
refused, the fallback is two builds (#2257). Result: owed.

## 3 · Proposed next steps (the main chat decides)
Outcome: on the A52s the background rows of the tour are lower with the switches ON, nothing is missing, nothing stalls.
1. Measure L1 first: it is the lever with the largest expected effect (the sawtooth, up to ~110 MB on an aged process, about
   half on average); the tour's S4 reads show it. L2 (5–15 MB) and L5 (none in honest operation) are smaller.
2. Read A-TOUR-ON's third number: a `cachetrim` line in the tour means L2 also acted in that run.
3. Three tours per switch state (A-MORE) only when the difference is under 30 MB.

## 4 · Open questions
| For | Question | Blocks |
|---|---|---|
| — | none | — |

## 5 · Recorded, not changed
- The last round's NITs (brief § 5): S3-1, S3-2, S3-3 (the walk script), R3-5 (Android 7–9 split screen), R3-6 (exit 7 also
  after a trapped signal; the check has no pin row), O2-7 (csh does not run the three properties).
- R1 over budget (#2259).
- No line under `scripts/device/**`: `-Flags` cannot set these switches without an app-side input (`MainActivity.cs`,
  outside the batch); the door is a script instead (#2257). Nothing is owed to train 4 there.

## 6 · Code files at the push (SHA-256, = the tree of round 3)
| SHA-256 (first 16) | File |
|---|---|
| `aec7a9aaef37b700` | `Spixi/MauiProgram.cs` |
| `2143fee7ced57656` | `Spixi/Network/NetworkProtocol.cs` |
| `a1b5f88a7c458dc3` | `Spixi/Pages/Chat/SingleChatPage.Trim.cs` |
| `abd794f6c7c7a966` | `Spixi/Platforms/Android/MainApplication.cs` |
| `7056ee0fff439450` | `Spixi/Utils/BackgroundMemory.cs` |
| `b275314232de7cff` | `Spixi/Utils/CacheTrimRules.cs` |
| `158d097e946887c3` | `Spixi/Utils/InvSkipRules.cs` |
| `0012b585bff623f5` | `Spixi/Utils/MemCollectRules.cs` |
| `669f77359d0c7c6a` | `Spixi/Utils/MemoryFlagsLine.cs` |
| `47a25380bf097030` | `Spixi/Utils/SharedItems.cs` |
| `6b11495ba8d13006` | `Spixi/Utils/SpixiContentPage.Life.cs` |
| `d5bd9cdcba5a1858` | `Spixi/Utils/SpixiFlags.cs` |
| `ff6599365c9cc5f2` | `Spixi/Utils/Utils.cs` |
| `e047a3df36a4dabd` | `scripts/csh/CacheTrimTests.cs` |
| `c7386c44e5554211` | `scripts/csh/InvSkipTests.cs` |
| `81f19dc71f271c02` | `scripts/csh/MemCollectTests.cs` |
| `973c320909f7560d` | `scripts/csh/MemoryFlagsTests.cs` |
| `171b5589f9e0dce7` | `scripts/csh/csh.csproj` |
| `e0702bf993439771` | `scripts/pins-coldstart1/a-lines.mjs` |
| `01525fbb90489a16` | `scripts/pins-fixb1/g-sparekeep.mjs` |
| `a5792562c33336ff` | `scripts/pins-fixb3/b-delete-history.mjs` |
| `2b1ad95013311b41` | `scripts/pins-memlean/a-collect.mjs` |
| `3870ccb3af4e0c8d` | `scripts/pins-memlean/b-cachetrim.mjs` |
| `81972da244b4e114` | `scripts/pins-memlean/c-invskip.mjs` |
| `93d9b56002ca1d55` | `scripts/pins-memlean/d-flags.mjs` |
| `028f583dd251de29` | `scripts/pins-memlean/e-walk.mjs` |
| `90c002eb529adc3c` | `scripts/pins-memlean/walk-switches.sh` |
| `3849002f9a2f88d1` | `scripts/smoke-test.mjs` |
