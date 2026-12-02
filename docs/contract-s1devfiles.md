# Agent contract — s1devfiles

File name: `docs/contract-s1devfiles.md`. The lead writes it BEFORE any agent starts (`docs/orchestration.md` § 4).
Every agent gets this file plus its own row. An agent that needs a file outside its row stops and asks the lead.
Prompt: the project docs `claude/session-stage1-devfiles-prompt.md` + `claude/session-stage1-devfiles-addendum.md` (the
addendum wins). Plan: `claude/endgame-plan-2026-11-28.md` § 2b steps A, C, D; § 2c track `s1devfiles`.

## 1 · Base
- Tree: `work/s1devfiles` @ "Merge pull request #34 from Rexoflex/work/train3" (`e2cc4ca9`) · baseline: `BASELINE OK 7797 / the 2 KNOWN (#136 · B3)` · CSH 1059 ·
  tools: jsdom 29.1.1 · eslint 10.14.0 · globals 17.14.0 · tree-sitter 0.25.1 · tree-sitter-c-sharp 0.23.5 (L160; they come from `npm ci`, the committed lock; never `npm audit fix`) · .NET SDK 10.0.115 · `../Ixian-Core` @ `097341a`
- Must hold for everyone: the PARAMOUNT isolation invariant · C# touches no risky parts · the frozen bridge (#1312,
  #1478: own switch, old path = the fallback) · the security handover gate triggers · edit `src/`, never
  `Spixi/Resources/Raw/html` · no commit, no push, no full smoke, nothing in Ixian-Core · a comment says what or
  why, never history (R2); no probe outside the dev fence (R5); no app C# file grows past 1,500 lines, and a file already over it must not grow (R6) (#1963 (8))
- This batch adds NO switch, NO verb, NO push, NO `spixi.*` key, NO WebView setting, NO HTML sink, NO network fetch and NO
  log line. It REMOVES log lines from a store build (`[LOCKDIAG]` and the `[P1] push fetch` line); a dev build writes them
  as before.
- **No caller of a probe changes** (`App.xaml.cs`, `LockPage.xaml.cs`, `MainActivity.cs`, `SpixiContentPage.cs`, `Node.cs`,
  `StreamProcessor.cs`, both `SPushService.cs`). If a caller must change: stop that item and tell the lead.

## 2 · Items and ownership (file scopes are disjoint)
| Item | Agent | Model (effort high) | Owns (files / folders) | Reads only | Owes (pins + one deliberate break each) | Scratch folder |
|---|---|---|---|---|---|---|
| 1 dead code | builder-a | sonnet | DELETE `Spixi/Utils/S20FormatRules.cs`, DELETE `scripts/csh/S20FormatTests.cs`; `scripts/csh/csh.csproj` (only its line 86: the S20FormatRules `Compile` line goes; the S19 F6 comment that shares the line moves to the `S19FetchRules.cs` line above it, unchanged); `Spixi/Pages/MiniApps/AppNewPage.xaml.cs` (only `fetchAppCore`, lines 198-202, and the blank line after it); `Spixi/Utils/LinkRule.cs` (ONE comment line, `:43`: drop the name `S20FormatRules`, say what the strip is); `scripts/quality/parsers.md` (the "C# twins" row: drop `S20FormatRules`) | `scripts/pins-s20/**`, `scripts/pins-safety/a-miniapp.mjs`, `scripts/smoke-test.mjs` | `git grep -n -w S20FormatRules -- Spixi src scripts` and `-w S20FormatTests` and `-w fetchAppCore` = nothing (before and after, in the return); the pins that read `AppNewPage.xaml.cs` (`pins-safety/a-miniapp`) green | `/home/claude/agents/a/` |
| 2 the stubs | builder-b | opus | `Spixi/Utils/PushFetchProbe.cs`, `Spixi/Meta/SLockDiag.cs`, `scripts/pins-s8/cs-wiring.mjs` (only the guard "S8 P1 probe log rule" and the header lines that describe it) | every caller (§ 1), `Spixi/Utils/P1Perf.cs`, `scripts/csh/S8RulesTests.cs`, `scripts/csh/Stubs.cs`, `scripts/smoke-test.mjs` (`:14955-15025`, the lock pins), `scripts/pins-lockb/b-csharp.mjs`, `scripts/pins-s6b/cs.mjs`, `scripts/pins-sizerule/b-checks.mjs`, `scripts/size-check.mjs` | CSH `pass=1059 fail=0` minus the S20 tests of item 1 (the lead counts); `pins-s8/cs-wiring` green and its re-based guard red under a break (one body line moved out of the fence); a store-side compile of the two files in a scratch console project (I3) | `/home/claude/agents/b/` |
| 3 the pin | builder-c | sonnet | NEW `scripts/pins-s1devfiles/a-stubs.mjs`, NEW `scripts/pins-s1devfiles/b-devonly.mjs`, NEW `docs/review-scope-dev-only.md` | item 2's two files (after the lead's integration), `scripts/size-lib.mjs`, `scripts/csh/csh.csproj`, `Spixi/**` | `a-stubs` and `b-devonly` green on the integrated tree; each key red under its stated break (the breaks are listed in the pin's header, the red keys observed) | `/home/claude/agents/c/` |
| — | the lead | opus (this session) | `scripts/smoke-test.mjs` (ONE registration line), `docs/walk-s1devfiles.md`, the review brief, the export docs (§ E of the prompt) | everything | the full smoke ONCE on the final tree, CSH, both `--check` gates, `cs-syntax-check`, `size-check`, `size-count` | `/home/claude/stage/` |

Model by the cost of a wrong result (`docs/orchestration.md` § 2): C#, bridge and security-lens items = Opus. Item 2 is
the one risky thing of the batch (#1972 (3)): every caller must keep compiling on four platforms, and CI compiles only
the dev side (see I3).

## 3 · Interfaces between items (the only way two items meet)
| Name | Shape (arguments, types, order, errors) | Provider | Consumer |
|---|---|---|---|
| I1 the fence | In `PushFetchProbe.cs` and `SLockDiag.cs`, every member that a caller outside the file uses keeps its head (modifiers, type, name, parameter list, default values) byte for byte, OUTSIDE any directive; its body is `{`, then `#if SPIXI_DEV_COEXIST`, the old body lines UNCHANGED (a trailing reason comment on a swallowing catch is the only allowed edit), then for a non-void member `#else` + ONE `return <store answer>;`, then `#endif`, then `}` — the `P1Perf.cs` pattern (`P1Perf.cs:47-60`). A property keeps `get` outside the fence and fences the getter's body. Every member, field and constant that no caller outside the file uses (tests in `scripts/csh` excepted) lies WHOLLY inside a `#if SPIXI_DEV_COEXIST … #endif` block (head and body), at its old place in the file; nothing else moves. The `using` lines stay. | item 2 | item 3 (the pin), the lead |
| I2 the store answers | `PushFetchProbe.note` → `return ClsOff;` · `PushFetchProbe.touched` → `return false;` (both = what a store build answered before: `P1Perf.enabled` is `false` there, `P1Perf.cs:39-43`) · every void member → an empty store body. `PushFetchProbe.ClsOff` (= 0) stays OUTSIDE the fence (`StreamProcessor.cs:344`, `:354` read it). SLockDiag has no non-void caller-used member. | item 2 | item 3, the lead |
| I3 the store compile | CI compiles only the DEV side of the fence (`redesign-ci` Windows: Debug, the default; `apple-compile`: `-c Debug`; `Spixi.csproj:40` turns `SpixiDevCoexist` on in Debug). So item 2 proves the STORE side in the session: a scratch console project (`/home/claude/agents/b/storecompile/`, not committed) compiles the two files WITHOUT `SPIXI_DEV_COEXIST`, together with `Spixi/Utils/P1Perf.cs` and one file that calls every caller-used head with the argument types of the real call sites (named in its return), against a stub `IXICore.Meta.Logging` and `IXICore` namespace only. A warning-free (CS errors = 0) build is the proof; the walk's W-BUILD store-flag build is the first real store compile. | item 2 | the lead (status doc, handoff) |
| I4 the dev-only list | `docs/review-scope-dev-only.md` lists every app C# file (`Spixi/**/*.cs`, not the vendored RocksDbSharp folder) whose store-compiled code lines (the store flag of `scripts/size-lib.mjs` `classifyCs`) are directive lines only; `b-devonly` fails when the list and the tree differ in either direction, and its message says how to update the doc. | item 3 | the review brief, the BE pack |

A change to this table goes through the lead; both sides get the new text.

## 4 · What each agent returns
- The list of files it CHANGED (the lead copies back only these).
- Per pin: the command (`node scripts/run-pins.mjs <dir/mod>`), the green output line, the break it made (one-token
  mutation in a full copy, #802), the red line with the failing key.
- What it could not prove (⚠ C# UNCOMPILED, unrun, not rendered).
- Anything it saw outside its scope: a note, not a fix.

## 5 · Integration order and checks (the lead)
1. Copy back per agent, changed files only → no pipeline step (C# and scripts only; no `src/` file changes; the built
   shells do not change) → the `--check` gates.
2. Pin registrations in `scripts/smoke-test.mjs`: ONE line `pins-s1devfiles/<a-stubs | b-devonly>` after the last
   registration line; check the scope it landed in; grep the smoke for the tokens of every edited line (the INLINE pins,
   L84): `S20Format`, `fetchAppCore`, `PushFetchProbe`, `SLockDiag`, `LinkRule.cs`.
3. The full smoke (one at a time, nothing that executes beside it, L153) + CSH → the #46 loop until CLEAN (between
   rounds the pins the fix touches; the full smoke ONCE after the last fix — #1503) → the export docs →
   commit, ONE push of `work/s1devfiles`, read each commit back, the compare link for Damir's pull request (#1546),
   `redesign-ci` is read on that pull request (`docs/orchestration.md` § 4).

## 6 · Stage 2 (R4, #1963 (8))
The batch adds no switch. Stage 2 deletes NOTHING of this batch's own lines. What stage 2 (step 4 of the inventory, the
interleaved probes) may do with them: when every caller of `PushFetchProbe` and `SLockDiag` is fenced or removed, the
store stubs (the heads and the `#else` answers) can go with them — one commit per probe class, the callers first.

| Switch | Old path (file:line ranges) | Plumbing | Pins |
|---|---|---|---|
| none | — | — | — |

## 7 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|
| 1 | 1 | sonnet | built; two names left in `scripts/pins-s20/f-vectors.json` (outside the row) | the lead changed that about text and `pins-s20/f-grammar.mjs`'s message itself (#2231) |
| 2 | 1 | opus | built, CSH 1059, store compile 0 / 0 | — |
| 3 | 1 | sonnet | built, 9 / 9, every break red | review fixes by the lead (#2238) |
