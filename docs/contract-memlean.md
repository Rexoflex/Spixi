# Agent contract — memlean

The lead (Claude Opus) wrote this file before any agent started (`docs/orchestration.md` § 4). Prompt: the project doc
`claude/session-memlean-prompt.md` with `claude/session-train4-builds-addendum.md` (the addendum wins). Rulings: #2160 (4),
#2164 (3), #1979 (2), #2167 (3), #2169 (1) — quoted in the prompt / addendum, not in the repo; no row of #2160–#2179 here.

## 1 · Base
- Tree: `work/memlean` @ "Merge pull request #35 from Rexoflex/work/freezeprep" (`97fd1459`) · baseline: `smoke test CLEAN —
  7809 pass` (0 failures) · CSH 1059 · tools: jsdom 29.1.1 (from `npm ci`, the committed lock) · .NET SDK 10.0.115 ·
  `../Ixian-Core` @ `097341a`.
- Must hold for everyone: the PARAMOUNT isolation invariant · C# touches no risky parts · the frozen bridge (no verb, no
  push, no `spixi.*` key, no `executeUiCommand` call) · #1312 / #1478: each lever its OWN switch, OFF = the old path · the
  security handover gate · Ixian-Core is not edited (#2167 (3): a Core cause = one line to the lead) · `src/**` 0 lines ·
  no commit, no push, no full smoke · R2 (a comment says what or why, never history), R5 (no probe outside the dev
  fence), R6 (no line into a file over 1,500 lines: `SingleChatPage.xaml.cs`, `SpixiContentPage.cs`, `ContactDetails.xaml.cs`,
  `HomePage.xaml.cs` …).
- Out (other sessions): `Spixi/Utils/ChatMediaStoreRules.cs`, `scripts/pins-photo1a/b-store.mjs` (s1leanmedia) ·
  `PushFetchProbe.cs`, `SLockDiag.cs`, `AppNewPage.xaml.cs` (s1devfiles) · `scripts/device/**` · `scripts/quality/**`,
  `scripts/pins-s1proof/**` · `.github/**` · `SettingsPage.xaml.cs` (winstore) · Ixian-Core.

## 2 · Items and ownership (file scopes are disjoint)
| Item | Agent | Model (effort high) | Owns | Reads only | Owes | Scratch |
|---|---|---|---|---|---|---|
| L0 switches + walk door | lead | Opus | `Spixi/Utils/SpixiFlags.cs` (the `MemoryFlags` block, appended last), `scripts/csh/csh.csproj` (the three `Compile Include` lines), `scripts/csh/MemoryFlagsTests.cs`, `scripts/pins-memlean/d-flags.mjs`, `scripts/pins-memlean/e-walk.mjs`, `scripts/pins-memlean/walk-switches.sh`, the re-base of `FLAGS_FROZEN` in `scripts/pins-fixb1/g-sparekeep.mjs`, the smoke registration line | — | csh: absent = ON, stored 0 only in dev mode, the line; pin d per switch; the walk script executed on a fake preference file | `/home/claude/scratch-lead` |
| L1 MemCollect (P129) | builder-a | Opus | NEW `Spixi/Utils/MemCollectRules.cs`, NEW `Spixi/Utils/BackgroundMemory.cs`, `Spixi/MauiProgram.cs` (one call in `android.OnPause`, one in `android.OnResume`), `Spixi/Platforms/Android/MainApplication.cs` (one call after `lifeTrim`), NEW `scripts/csh/MemCollectTests.cs`, NEW `scripts/pins-memlean/a-collect.mjs` | `MemProbe.cs`, `TrimRules.cs`, `P1Perf.cs`, `SpixiFlags.cs` | csh: the gate (once per entry, resume cancels, second pause, trim vs timer, never in front); pin a: the calls, the switch OFF = no call / no timer, off the UI thread, no store log | `/home/claude/scratch-a` |
| L2 CacheTrim (P130) | builder-b | Opus | `Spixi/Utils/SharedItems.cs`, `Spixi/Utils/SpixiContentPage.Life.cs`, NEW `Spixi/Pages/Chat/SingleChatPage.Trim.cs`, `Spixi/Utils/Utils.cs` (ONE small method beside `imageUriCache`, ≤ 3 lines), NEW `Spixi/Utils/CacheTrimRules.cs`, NEW `scripts/csh/CacheTrimTests.cs`, NEW `scripts/pins-memlean/b-cachetrim.mjs` | `SpixiContentPage.cs`, `SingleChatPage.xaml.cs`, `SingleChatPage.MediaOrigin.cs`, `ContactDetails.xaml.cs`, `ChatMediaStoreRules.cs` | csh: the rule (levels, switch, the shell keep list); pin b: each drop under its owner's lock / concurrent type, OFF = nothing | `/home/claude/scratch-b` |
| L5 InvSkipBlock (P131, the risky one) | builder-c | Opus | `Spixi/Network/NetworkProtocol.cs` (`handleInventory2` only), NEW `Spixi/Utils/InvSkipRules.cs`, NEW `scripts/csh/InvSkipTests.cs`, NEW `scripts/pins-memlean/c-invskip.mjs` | Ixian-Core `Inventory/InventoryCache.cs`, `Network/CoreNetworkProtocol.cs`, `Transaction/TransactionInclusion.cs` | csh: the rule's truth table; pin c: the check before the add, OFF = the old order byte for byte, nothing else in the file changed | `/home/claude/scratch-c` |

## 3 · Interfaces between items
| Name | Shape | Provider | Consumer |
|---|---|---|---|
| `MemoryFlags.MemCollect` / `.CacheTrim` / `.InvSkipBlock` | `public static bool`, read lazily once per process; keys `flagMemCollect` / `flagCacheTrim` / `flagInvSkipBlock` (int, absent = ON, a stored 0 acts only in dev mode); the dev-only line `[P1] flags memlean memcollect=<0|1> cachetrim=<0|1> invskipblock=<0|1>` (through `P1Perf.line`) | lead (`SpixiFlags.cs`) | L1, L2, L5 |
| `BackgroundMemory.onPause()` / `BackgroundMemory.onResume()` | `internal static void`, Android only (`#if ANDROID`), main thread, never throw; MauiProgram calls onPause as the LAST statement of OnPause and (after #46 r1 O1-2) onResume as the FIRST statement of OnResume | L1 | `MauiProgram.cs` |
| `BackgroundMemory.afterTrim(int level)` | `internal static void`, Android only, main thread, never throws; first `SpixiContentPage.cacheTrim(level)` (L2), then the collection rule (L1) | L1 | `MainApplication.OnTrimMemory`, after the `lifeTrim` line, inside the TrimHook-ON path |
| `SpixiContentPage.cacheTrim(int level)` | `internal static int`, Android only (`#if ANDROID`, in `SpixiContentPage.Life.cs`), main thread, never throws; reads `MemoryFlags.CacheTrim` itself; returns the number of caches it cleared (0 when the switch is OFF or the level is below BACKGROUND) | L2 | L1 (`BackgroundMemory.afterTrim`) |
| `TrimRules.Background` (= 40) | existing const | imgurl | L1, L2 rules |

## 4 · What each agent returns
- The list of files it CHANGED (the lead copies back only these).
- Per pin: the command (`node scripts/run-pins.mjs --root <copy> pins-memlean/<mod>`), the green line, each deliberate break
  (one-token mutation in a full copy, #802) and its red line; the CSH line (`node scripts/run-csh.mjs` in its copy).
- The existing pins that read a file it changed (`grep -rln` of the file name and of the edited tokens in `scripts/`),
  run green in its copy (L84).
- ⚠ C# UNCOMPILED (MAUI-bound files: only Damir's build and CI's Windows compile see them).
- The app C# code lines it added (R1 per lever).
- Anything outside its scope: a note, not a fix.

## 5 · Integration order and checks (the lead)
1. Copy back the changed files per agent; the flags block and the csproj lines are already in the tree (the lead).
2. No shell changed: no generator runs; the `--check` gates. `node scripts/size-check.mjs --base origin/redesign/frontend
   --head HEAD` and `node scripts/size-count.mjs …` (R1 per lever).
3. Grep the smoke for the tokens of every edited line (L84); the full smoke (one at a time, L153) + CSH → the #46 loop
   (Claude Fable 5.2: the security-only pass and `NetworkProtocol.cs` whole; Claude Opus: the other readers) until CLEAN
   → the export docs → commit, ONE push, read back, the compare link (#1546).
4. L5 not CLEAN at round 3 → L5 leaves the batch (its commits and its switch bit out), L1 + L2 are delivered.

## 6 · Stage 2 (R4)
| Switch | Old path (what stage 2 deletes) | Plumbing | Pins |
|---|---|---|---|
| `MemCollect` | none in the app: OFF = no call; stage 2 deletes the switch read in `BackgroundMemory.onPause` / `afterTrim` | key `flagMemCollect`, bit 1 | a-collect a-off |
| `CacheTrim` | `SharedItems.remember`'s full-list store (the thumbs kept) | key `flagCacheTrim`, bit 2 | b-cachetrim b-off |
| `InvSkipBlock` | none: OFF = the check is skipped; stage 2 deletes the `MemoryFlags.InvSkipBlock &&` term | key `flagInvSkipBlock`, bit 4 | c-invskip c-off |

## 7 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|
