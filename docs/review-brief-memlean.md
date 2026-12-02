# Review brief — memlean (memory levers L1 + L2 + L5; #2253–#2267)

File name: `docs/review-brief-memlean.md`. Work order for the #46 adversarial loop. Written BEFORE round 1. The verdict goes
into § 5 when the loop closes (#660). Prompt: the project doc `claude/session-memlean-prompt.md` with
`claude/session-train4-builds-addendum.md` (the addendum wins); contract `docs/contract-memlean.md`.

## 1 · What the batch is
| Item | What landed | Where (files) | Switch · packet |
|---|---|---|---|
| L0 | three switches, absent = ON, a stored 0 acts only in Developer mode; a dev-only state line `[P1] flags memlean memcollect=… cachetrim=… invskipblock=…` | `Spixi/Utils/SpixiFlags.cs` (the `MemoryFlags` block, last), NEW `Spixi/Utils/MemoryFlagsLine.cs` (wholly dev-fenced) | — |
| L1 | one full collection (`GC.Collect(); GC.WaitForPendingFinalizers(); GC.Collect();`) on the thread pool about 3 s after Android `OnPause` (cancelled by `OnResume`), or in the trim hook after its drops at BACKGROUND (40) and above; at most once per background entry (a gate) | NEW `Spixi/Utils/MemCollectRules.cs` (pure: the gate, the trim rule), NEW `Spixi/Utils/BackgroundMemory.cs` (Android: the timer, the platform calls), `Spixi/MauiProgram.cs` (2 calls), `Spixi/Platforms/Android/MainApplication.cs` (1 call) | `MemCollect` · P129 |
| L2 | the cap: `SharedItems.remember` stores the items WITHOUT `thumb` (every platform); the trim (Android, BACKGROUND and above, inside the TrimHook path): the localized shell documents except chat / home, `SharedItems.thumbCache`, the chat preview caches (`chatThumbLru`, `mediaThumbOld`, `chatThumbCache` + order), the avatar data-URI cache | `Spixi/Utils/SharedItems.cs`, `Spixi/Utils/SpixiContentPage.Life.cs` (`cacheTrim`), NEW `Spixi/Pages/Chat/SingleChatPage.Trim.cs`, `Spixi/Utils/Utils.cs` (1 method), NEW `Spixi/Utils/CacheTrimRules.cs` | `CacheTrim` · P130 |
| L5 | in `handleInventory2`, a block item above the last accepted height AND above the network height is not added to Core's `InventoryCache` (before: added, then skipped → pending, unrequested, holding its `RemoteEndpoint` until a header with that checksum arrives or the hash comes again in range) | `Spixi/Network/NetworkProtocol.cs` (one `if` before the add), NEW `Spixi/Utils/InvSkipRules.cs` | `InvSkipBlock` · P131 (the ONE risky item) |
| walk | the switch door for the walk: `scripts/pins-memlean/walk-switches.sh`, run on the phone through `adb shell run-as` (the dev build is debuggable) | `docs/walk-memlean.md` | — |
| re-bases | three pins of earlier batches that hold changed bytes: `pins-fixb1/g-sparekeep` FLAGS_FROZEN (SpixiFlags.cs whole), `pins-coldstart1/a-lines` mpCreate (CreateMauiApp's body), `pins-fixb3/b-delete-history` rememberWhole (the `remember` body) | the three pin files | — |

Not built, and why: `lastScan` (chat info's item list) is NOT capped or dropped — `resolve()` answers the open pane's taps
only from it and nothing refills it on demand (a drop would make taps answer "no such item"); its memory (the thumbnails)
is removed instead. L5's mechanism (#294): the item clears when TIV receives a header with its checksum
(`TransactionInclusion.cs:942-945`, not named by the research) or a re-announce in range; `processCache()` has no caller.

## 2 · How to run
- Tree: the frozen candidate `/home/claude/frozen1/spixi` (= `work/memlean` uncommitted on `redesign/frontend` @ `97fd1459`;
  `../Ixian-Core` @ `097341a`). The whole diff: `/tmp/memlean-r1.diff` (base `97fd1459`). Base files: `git -C
  /home/claude/spixi show 97fd1459:<path>`.
- Pipeline: none (no shell changed). Smoke before: `smoke test CLEAN — 7809 pass`; CSH 1059 → 1086 (+27).
- READ ONLY: no edit anywhere, no node, no dotnet, no sh (the full smoke runs on this 2-core machine; L153). Reads and
  `git show` / `git diff` only.
- ⚠ C# UNCOMPILED here: everything MAUI-, Android- or Core-bound. csh compiles and RUNS the four rule files and
  `SpixiFlags.cs`.

## 3 · Auditor scopes
| Reader | Model | Scope | Focus |
|---|---|---|---|
| S | Claude Fable 5.2 | the whole diff, security only | C# touches no risky parts; the gate triggers (3 new int prefs, 3 dev-only `[P1]` lines, a new walk-time write path into the app's own preference file through `run-as`, a forced collection); no new verb / push / `spixi.*` key / WebView setting / sink / fetch; no store log line; switch OFF = old path; nothing in Ixian-Core; R5 |
| N | Claude Fable 5.2 | `Spixi/Network/NetworkProtocol.cs` WHOLE, `InvSkipRules.cs`, `InvSkipTests.cs`, `pins-memlean/c-invskip.mjs`; Core reads: `Inventory/InventoryCache.cs`, `Network/CoreNetworkProtocol.cs` (`determineHighestNetworkBlockNum`), `Transaction/TransactionInclusion.cs` | is the mechanism proved; does anything that is requested from or sent to the network change for a block the app accepts; the builder's four differences A–D (§ 4); switch OFF = the old order |
| O1 | Claude Opus | L1 + L2 C#: `MemCollectRules.cs`, `BackgroundMemory.cs`, `MauiProgram.cs`, `MainApplication.cs`, `SharedItems.cs`, `SpixiContentPage.Life.cs`, `SingleChatPage.Trim.cs`, `Utils.cs`, `CacheTrimRules.cs`, the `MemoryFlags` block and `MemoryFlagsLine.cs` | lifecycle races (pause / resume / second pause / trim vs timer / never in front), off the UI thread, each cache: refill on demand, the lock / concurrent type, no picture missing; the R6 / size rule; compile risks |
| O2 | Claude Opus | the pins and tests: `scripts/pins-memlean/*`, `scripts/csh/{MemCollect,CacheTrim,InvSkip,MemoryFlags}Tests.cs`, the three re-bases, the smoke registration line, `docs/walk-memlean.md` | does each pin / test fail when its behaviour breaks (derive cases, not the author's list); a source pin states its limits (a gap of the stated class is a NIT, #1735); the walk sheet: every step runnable as written on Damir's PC (Windows PowerShell 5.1), no placeholder in angle brackets, no clipboard after a Copy, a log read takes the whole log into a file, a remove line prints no error when the target is absent, never `adb uninstall` / `pm clear`, `adb -d`, package `com.ixilabs.spixi.dev` |

Severity: MAJOR = a wrong result on a device, a security exposure we introduce, a switch-OFF path that is not the old path, a
pin that cannot fail for its reason. MINOR = a real defect with low cost. NIT = wording, style. Findings carry `file:line`.

## 4 · Non-negotiables and accepted points
- Must hold: the PARAMOUNT isolation invariant · C# touches no risky parts · no URL / address / name / text in a log ·
  #1312 / #1478: each change its own switch, OFF = the old path · R5: no probe outside the dev fence · R6: no line into a
  file over 1,500 lines · Ixian-Core untouched (#2167 (3)).
- Accepted by the prompt (do not re-open): the three switches default ON; L1's "once per entry": the timer and the trim
  hook do not both collect for one entry; the trim hook's work (L1's collection, L2's drops) runs only inside the TrimHook-ON
  path of `OnTrimMemory`; L5 = "do not add such an item" (the prompt's own choice of the two).
- For reader N to judge (the builder's case proofs): A — the header request may go to a smaller set of endpoints (those
  that announced in range; always one the old code could also pick); B — one checksum announced at two heights (a lying or
  broken peer first, an honest one later): the old code kept the first item's height and never requested; the new code
  requests; C — the in-range announcer disconnects before the request: the old code could fall back to the earlier
  announcer, the new one sends nothing and the item stays pending; D — the network height is computed twice (the new check,
  then the old branch).
- Over budget: R1 +206 app C# code lines (budget +120) — recorded with its reason in the status doc; not a finding by itself.

## 5 · Verdict
**CLEAN at round 3 of 5** (#2261). Readers by #1606, each fresh and read-only at high effort, none a builder: the security-only
pass and `NetworkProtocol.cs` whole by Claude Fable 5.2, every other reader Claude Opus. MAJOR per round: 1 · 0 · 0.

| Round | Tree | Readers (verdict · MAJOR / MINOR / NIT) |
|---|---|---|
| 1 | frozen candidate (uncommitted on `97fd1459`) | S Fable 5.2 CLEAN 0/1/2 · N Fable 5.2 CLEAN 0/2/3 · O1 Opus CLEAN 0/1/1 · O2 Opus NOT CLEAN 1/1/6 |
| 2 | after the round-1 fixes | S2 Fable 5.2 CLEAN 0/1/4 · N2 Fable 5.2 CLEAN 0/2/3 · R2 Opus CLEAN 0/2/4 |
| 3 | after the round-2 fixes (the last code change) | S3 Fable 5.2 CLEAN 0/0/4 · R3 Opus CLEAN 0/1/6 |

The one MAJOR: O2-1 — the walk's switch script wrote the MAUI SECURE store (`*.microsoft.maui.essentials.preferences.xml`,
the wallet password), not the file `Preferences.Default` reads (`<package>_preferences.xml`); its pin's fixture had the same
wrong name. Fixed in round 1 (one fixed file name; the pin runs the script beside a secure-store decoy that must stay byte
for byte). Every round-1 and round-2 finding and its disposition: § 6 below.

After round 3 only documents changed (permitted): the walk sheet (R3-1: A-STALL counts every `memgc` line, the trim ones
as information; R3-7: A-END's run-as line after a failed A-SW), P129 (R3-4 wording, the pin a1; R3-5 recorded as a row),
P131 (R3-2), the gate section (R3-3; S3-1 / S3-3 / S3-4 wording). The code files are byte for byte the tree that S3 and R3
read (SHA-256 list in the handoff § 0).

Recorded, not changed (the last round's findings that are not MAJOR, with the direction of a fix):
- S3-1 (NIT): the FAIL arms of `walk-switches.sh` echo before their `rm`; a lost adb connection can end the shell first and
  leave the app-private temporary copy (A-END removes it) — fix: `rm` before `echo`, or PIPE in the trap.
- S3-2 (NIT, open point): if Android's `printf` is toybox's external command, each preference line is briefly a process
  argument (same uid and the adb shell only) — fix: copy the file with `grep -v`, one `printf` for the new lines.
- S3-3 (NIT): the script relies on the card's `am force-stop` — fix: refuse while the package runs.
- R3-5 (NIT): Android 7–9 split screen: a pause while visible arms the collection — fix: skip `onPause` in multi-window, as
  the lock does.
- R3-6 (NIT): exit 7 is also reached after a trapped signal (safe); the check compares line counts; no pin row holds the
  check (a stated limit) — fix: a row that makes the write fail.
- O2-7 (NIT, round 1): csh runs `read()` but not the three properties (FLAGS_FROZEN holds the bytes).

## 6 · Round 1 and round 2 dispositions
Round 1: O2-1 MAJOR fixed (above) · O1-1 (no collection during a call) fixed, pin a8 · S-1 (packets and gate rows) written ·
N-1 card A-INV added · N-2 / N2-1 / R3-2 L5's expected gain stated (none in honest operation; only announces above the
network height are kept out) · O2-2 the build / switch cards make the app read its switches · O1-2 / S onResume first ·
S-2 umask and cleanup · S-3 / N-4 the network height read only above the last accepted height (`Func<ulong>`) · N-3 / N2-4
the clearers named · O2-3 pin b2 · O2-4 `run-as … sh -s v < …` · O2-5 / O2-6 / O2-8 wording and cards · O2-7 recorded.
Round 2: S2-1 / R2-3 P129 · N2-2 A-INV states its limit · R2-1 W-BUILD reads the live log with Get-Content · R2-2 the tour
counts `cachetrim` lines · S2-2 / R2-4 the check before the move · S2-3 anchored patterns · S2-4 the trap and A-END ·
S2-5 / N2-3 / N2-5 wording · R2-5 `logcat -G 16M` · R2-6 markdown.
