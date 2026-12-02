# Handoff 2026-11-29 s1devfiles — the two whole-file probes behind the dev fence as stubs; dead code out

File name: `docs/handoff-2026-11-29-s1devfiles.md`. Read this FIRST, then DECISIONS #2230–#2239. Number block of this
session: #2230–#2239 (all used) · lessons L359–L360 (both used) · no packet. The main chat writes the next prompt.

## 0 · State
- Branch: `work/s1devfiles` from `redesign/frontend` @ "Merge pull request #34 from Rexoflex/work/train3" (`e2cc4ca9`) ·
  commits `375033ec` dead code · `d4f03299` the probes · `138ac7e5` the pins and the list · `f7cbff53` contract, brief, walk sheet · `73b54836` and `8f89e4ff` the review fixes · `b8d5c009` the record · `f5992f47` the merge of `redesign/frontend` @ `97fd1459` (pull request 35, `freezeprep`) · the post-merge record commit; ⚠ pushed twice (the first push before the base merge, the lead's error; #2239) · push: made AFTER the export commit, each commit read back through the GitHub API (#1546 (3)) ·
  pull request: Damir opens it with https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/s1devfiles?expand=1
  (title and description: the status doc `claude/session-s1devfiles-status.md`) · it rides **train 4**: the train session
  merges this branch with the others of its train (#1979 (2)) · merge = Damir (a merge commit, #1505).
- CI (`redesign-ci`): not run at the time of this commit — it runs on the pull request.
- Smoke: `BASELINE OK — 7806 pass / the 2 KNOWN (#136 · B3)` (the one full run on the final tree) · cloud twin + Ixian-Core @097341a · `npm ci` (jsdom 29.1.1), Node 22.23.5, .NET SDK 10.0.115,
  `TZ=America/Los_Angeles` · delta +9 = `pins-s1devfiles/a-stubs` 6 + `b-devonly` 3 · merged with `redesign/frontend` @ `97fd1459` (freezeprep: no KNOWN rows): `smoke test CLEAN — 7818 pass` (= 7809 + 9) · CSH **1054** (= 1059 − the 5 tests of
  `S20FormatTests.cs`). The baseline run of the base had one timing false-fail, `fixb4 1 (d)` (#2237).
- Checks: `build-shells --check` ✓ · `build-locales --check` ✓ · `cs-syntax-check` 306 files ✓ · `size-check --base e2cc4ca9`
  PASS (R2 0, R5 0, R6 0) · no pipeline step (no `src/` or shell change).
- Size (`node scripts/size-count.mjs --base e2cc4ca9 --head HEAD`): R1 app C# **−161** (budget ≤ −150) · store-compiled
  **−402** (budget ≤ −380) · files −1 · the two probe files' store lines 215 → 47 and 80 → 39.
- Review: CLEAN at round 3 (MAJOR 0 · 0 · 0) (#2238) · brief `docs/review-brief-s1devfiles.md` · models: lead Claude Opus; builders Claude
  Sonnet (items 1, 3), Claude Opus (item 2); readers Claude Fable 5.2 (security only) and Claude Opus.
- ⚠ C# UNCOMPILED: `Spixi/Utils/PushFetchProbe.cs`, `Spixi/Meta/SLockDiag.cs` and their callers on Android, iPhone and Mac
  in both builds and on Windows in the STORE build — CI compiles only the developer side (Debug), #2233; the store side was
  compiled in a scratch project in the session; `Spixi/Pages/MiniApps/AppNewPage.xaml.cs` (a method with no caller removed).
- Definition of done: no row of `docs/release-readiness.md` changed here. C-2j (`[LOCKDIAG]`) is `freezeprep`'s row in its
  open branch (it moves it to stage 2); after both merge, its evidence can add "the store build compiles no `[LOCKDIAG]`
  emitter (`s1devfiles`, #2232)".
- Still owed: the walk `docs/walk-s1devfiles.md` (Windows + Android BUILD rows) on the train-4 build; the Apple legs in an
  Apple sitting.

## 1 · What this session did
| Item | Result | Evidence | DoD row |
|---|---|---|---|
| 1 dead code | `S20FormatRules.cs` + `scripts/csh/S20FormatTests.cs` + the `csh.csproj` line deleted; `AppNewPage.fetchAppCore` deleted; 4 texts that named the class (`LinkRule.cs:43` comment, `pins-s20/f-vectors.json` about, `scripts/quality/parsers.md`, `pins-s20/f-grammar.mjs` message) | #2231; a6 of `pins-s1devfiles/a-stubs`; CSH 1054 | — |
| 2 the stubs | every member body of `PushFetchProbe` / `SLockDiag` inside `#if SPIXI_DEV_COEXIST`; the caller-used heads stay (store answers `note` → `ClsOff`, `touched` → `false`); the rest wholly fenced; no caller changed; the catches' reasons | #2232, #2233; a1–a5; `pins-s8/cs-wiring` re-based | (C-2j: freezeprep) |
| 3 the pins + the list | `pins-s1devfiles/a-stubs`, `b-devonly`; `docs/review-scope-dev-only.md` (7 dev-only files) | #2234, #2235 | — |

## 2 · Walk
Sheet: `docs/walk-s1devfiles.md` = the Artifact "Spixi walk — s1devfiles" (https://claude.ai/artifact/A6xkWg5UcPZNYhh1RAf13g; 8 cards: S-1, S-2, W-1 … W-3,
A-1 … A-3; Windows + Android). Result: owed (train 4).

## 3 · For the next sessions
- Stage 2 (step 4, the interleaved probes): when every caller of `PushFetchProbe` and `SLockDiag` is fenced or removed, the
  store stubs go with them — one commit per class, the callers first (contract § 6). The caller comments that name fenced
  members (`Node.cs:587` `CooldownMs`, `App.xaml.cs:916` `isLockRelated`, `LockPage.xaml.cs:262-273`) are stage-2 text.
- The BE pack (`pack1` / `pack2`): P01 and P21 and `docs/security-handover-gate.md:2449` cite `SLockDiag.cs` lines and
  "every build"; after this batch the `[LOCKDIAG]` lines are developer builds only (#2238, S-NIT-5).
- `s1rename` renames `PerfB1ExtraRules`: update the row of `docs/review-scope-dev-only.md` (the pin `b-devonly` turns red).
- `s1devscreen`: a new file-fenced `DevPage.Dev.cs` must go into `docs/review-scope-dev-only.md` (the pin says so).
- Every batch that adds a store-only `#else` branch owes a store compile proof (#2233): CI compiles Debug only.
- The owner of `pins-fixb4/a-slide4.mjs` (no session now): wait on the slide count, not a fixed 900 ms (#2237).
