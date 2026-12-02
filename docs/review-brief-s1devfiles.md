# Review brief — s1devfiles (#2230–#2239)

File name: `docs/review-brief-s1devfiles.md`. Work order for the #46 adversarial loop (docs/process.md). Written BEFORE
round 1. The VERDICT is written back into §5 of this file when the loop closes (#660).

## 1 · What the batch is
Stage 1 of the clean-up (#1963 (1)), track `s1devfiles` of the endgame plan (`claude/endgame-plan-2026-11-28.md` § 2b
steps A, C, D). Damir's answers: Q6 (a) delete `S20FormatRules.cs` (it re-opens #1844 (8) for this one file), Q2 (a) no
move of the dev-only files, Q13 (a) a static proof for the Android store build (ruling #1979, quoted in #2230).

| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| 1 dead code | `S20FormatRules.cs` deleted with its harness test and its `csh.csproj` line; `AppNewPage.fetchAppCore` deleted (no caller; `fetchAppCoreWithReason` stays); the one comment of `LinkRule.cs` and the one row of `scripts/quality/parsers.md` that named the class | `Spixi/Utils/S20FormatRules.cs` (−), `scripts/csh/S20FormatTests.cs` (−), `scripts/csh/csh.csproj`, `Spixi/Pages/MiniApps/AppNewPage.xaml.cs`, `Spixi/Utils/LinkRule.cs`, `scripts/quality/parsers.md`, `scripts/pins-s20/f-vectors.json` (the about text), `scripts/pins-s20/f-grammar.mjs` (a message; round-1 A-NIT-7) | #2231 |
| 2 the stubs | Every member body of `PushFetchProbe` and `SLockDiag` sits inside `#if SPIXI_DEV_COEXIST`; the heads that callers use stay, with an empty store body or the store answer (`note` → `ClsOff`, `touched` → `false`); members, fields and constants that no caller uses are wholly fenced; no caller changes; the two swallowing catches of `SLockDiag` carry a reason | `Spixi/Utils/PushFetchProbe.cs`, `Spixi/Meta/SLockDiag.cs`, `scripts/pins-s8/cs-wiring.mjs` (the re-based guard "S8 P1 probe log rule") | #2232, #2233 |
| 3 the pins + the list | `pins-s1devfiles/a-stubs` (a source pin, its limits in its head) and `pins-s1devfiles/b-devonly` (the dev-only list equals the tree, by the store flag of `scripts/size-lib.mjs`); `docs/review-scope-dev-only.md` | `scripts/pins-s1devfiles/**`, `docs/review-scope-dev-only.md`, ONE registration line in `scripts/smoke-test.mjs` | #2234, #2235 |

Not built, and why: the interleaved probe lines in the callers (step 4, stage 2 by #1963 (1)); a move of the dev-only
files (Q2 (a)); `P1Perf.cs` (its store lines are the heads its 194 calls need, plan § 2b D).

## 2 · How to run
- Tree: container twin of `work/s1devfiles` · round 1 read `e2cc4ca9..f7cbff53` (base "Merge pull request #34 from Rexoflex/work/train3"; four commits: dead code, probes, pins, these docs); round 2 read the fix commit `73b54836`, round 3 the fix commit `8f89e4ff`
- Pipeline: none (C# and scripts only; no `src/` file and no built shell changes) · smoke before: 7796 pass + the 2 KNOWN + 1
  timing false-fail `fixb4 1 (d)` (green alone, 6 / 6; L153) · Ixian-Core @097341a present · .NET SDK 10.0.115
- Pins: `node scripts/run-pins.mjs pins-s1devfiles/a-stubs pins-s1devfiles/b-devonly pins-s8/cs-wiring pins-lockb/b-csharp pins-s6b/cs pins-sizerule/b-checks pins-safety/a-miniapp pins-s20/f-grammar` · CSH `node scripts/run-csh.mjs`
- Known failures: the 2 KNOWN (#136 · B3)

## 3 · Auditor scopes (disjoint)
| Auditor | Model | Scope (files) | Focus |
|---|---|---|---|
| S | Claude Fable 5.2 (security only, #1606) | `PushFetchProbe.cs`, `SLockDiag.cs` and every caller line of both (read only) | A store build compiles no probe body and writes no probe line (`[LOCKDIAG]`, `[P1] push fetch`); no caller changes meaning in a store build (a `bool` / `int` answer = what the store build answered before); nothing the store build keeps can log, allocate a seen-set, hash, or hold a lock; the O-35 gate (`Spixi.csproj:418-432`) is the only road by which `SPIXI_DEV_COEXIST` reaches a store build; no new log line, verb, key or WebView setting (the gate doc triggers) |
| A | Claude Opus | the two probe files (C# correctness), item 1's deletions and `csh.csproj` | Every caller compiles on all four platforms in BOTH builds (heads byte-identical; default values; `#if` shapes the compiler reads as the classifier does); the dev bodies unchanged; nothing else in `csh.csproj` moved; the deletions leave no caller, test or include; `LinkRule.cs` only a comment |
| C | Claude Opus | `scripts/pins-s1devfiles/**`, the re-based guard of `scripts/pins-s8/cs-wiring.mjs`, `docs/review-scope-dev-only.md`, the walk sheet `docs/walk-s1devfiles.md` | Does each pin fail when the behaviour breaks (one body line outside the fence; a head changed; a store answer changed; a listed file gains store code; a new wholly fenced file not listed)? derived, not author-listed cases; the stated limits (#1735: a gap of the stated class is a NIT); the walk cards' commands (no placeholder, whole-log reads, no clipboard after a Copy, wipes silent when absent, the store APK never installed) |

- Measured: CSH `pass=1054 fail=0` (1059 − the 5 S20FormatTests) · size-check PASS (R2 0, R5 0, R6 0) · R1 app C# −161 · store-compiled −402 · store-code lines PushFetchProbe 215 → 47, SLockDiag 80 → 39 · the scratch store compile of the two files (contract I3): 0 warnings, 0 errors, store and dev side

## 4 · Non-negotiables and accepted dials
- Must hold: the PARAMOUNT isolation invariant (#220/#221) · WebView composes, C# signs · no WebView path into a file op ·
  no URL/address/name/text in logs · R2 (no history in a comment) · R5 (no probe outside the dev fence) · R6 · no caller of a probe changes
- Accepted (do not re-open): Q6 (a), Q2 (a), Q13 (a) (#1979, quoted in #2230) · #1963 (1): the interleaved probe lines are stage 2 · #1842: the switches stay · #1844 (7)
- Known and recorded: CI compiles only the DEVELOPER side of the fence (the Windows job and `apple-compile` build Debug,
  `Spixi.csproj:40`); the store side is proven by a scratch compile in the session and by the walk's store-flag builds (#2233)

## 5 · Verdict
**CLEAN at round 3** (#2238). MAJOR per round 0 · 0 · 0. Readers by #1606, fresh, read-only, high effort.

| Round | Tree | Reader | Model | MAJOR · MINOR · NIT | Fixed in |
|---|---|---|---|---|---|
| 1 | `f7cbff53` | S (security only) | Claude Fable 5.2 | 0 · 1 · 4 | `73b54836` (S-MINOR-1: the doc sentence on the O-35 gate) |
| 1 | `f7cbff53` | A (C# correctness) | Claude Opus | 0 · 0 · 7 | `73b54836` (NIT 1–3 comments, NIT 7 f-grammar text; NIT 4–6 stage 2) |
| 1 | `f7cbff53` | C (pins, walk sheet) | Claude Opus | 0 · 4 · 8 | `73b54836` (C-MINOR 1–4 the walk sheet; pin NITs 1, 2, 3, 4, 6, 7, 8) |
| 2 | `73b54836` | S2 (security, the fixes) | Claude Fable 5.2 | 0 · 0 · 5 | `8f89e4ff` (NIT-1 the `.user` road, NIT-4 A-3 step 5) |
| 2 | `73b54836` | R2 (break-my-verdict) | Claude Opus | 0 · 1 · 3 | `8f89e4ff` (M-1: a6 folder skip; NIT 1 the caller lists, NIT 2 the 5 MB roll, NIT 3 stat in the try) |
| 3 | `8f89e4ff` | R3 (the round-2 fix) | Claude Opus | 0 · 0 · 4 | recorded (#2238): project files matched by name, case ignored · "read error" wording · the 5 MB roll not measured · `Directory.Build.props` road |

Recorded, not fixed (owner named in #2238): S-NIT-2 (roads past the O-35 gate), S-NIT-3 / S-NIT-4 (store lock path: no log trace, less work), S-NIT-5 (the BE pack and gate doc citations of `SLockDiag.cs`), A-NIT-4 / 6 (comments that name fenced members: stage 2), C-NIT-5 (a thrown error stops the run).
The code files are committed as the round-3 reader read them (no code change after round 3); the export commit changes only record files. The merge of `redesign/frontend` @ `97fd1459` (`f5992f47`) changed only the record files and the smoke registration; the code files stayed byte-identical (`git diff 8f89e4ff f5992f47` on them is empty).
