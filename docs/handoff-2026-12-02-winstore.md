# Handoff 2026-12-02 — winstore: the Windows page store follows the account (walk-ready, train 4)

Read this FIRST, then DECISIONS #2268–#2276. Number block of this session: #2268–#2282 (used: #2268–#2276; #2277–#2282
stay empty) · lessons L368–L371 (all used) · packets P132–P133 (used: P132; P133 empty — finding 2 rides in P132). The main
chat gives the next block; it writes the next prompt.

## 0 · State
- Branch: `work/winstore` @ the record commit of this session · base: `redesign/frontend` @ "Merge pull request #36 from
  Rexoflex/work/s1proof" (`135f2127`; merged into the branch by `5611d331`, a merge commit, no rebase) · push: made AFTER this
  commit, each commit read back through the GitHub API (#1546 (3)) · pull request: Damir opens it with the compare link
  `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/winstore?expand=1` (the title and the description are in
  `claude/session-winstore-status.md`) · merge = Damir (a merge commit, #1505).
- CI (`redesign-ci`): not run yet at the time of this commit — it runs on the pull request that Damir opens.
- Smoke: on the merged tree with the final code (`ef89619d`): 8050 pass + 1 miss, the timing row of `pins-fixb1/f-scrollbar` (a jsdom
  boot of the built settings shell, "W.executeUiCommand is not a function"; no file of this batch; the module alone: 7 / 7 twice)
  = 8051 rows = 8031 + 20 · the full run on the push tree (this commit): the status doc ·  cloud twin, `npm ci` → jsdom 29.1.1, Node
  22.23.5, .NET SDK 10.0.115 (Ubuntu package), `../Ixian-Core` @ `097341a`, `TZ=America/Los_Angeles`, `node
  --max-old-space-size=4608` · delta +20 = `pins-winstore/a-store` (10 keys + 10 breaks) · CSH **1084** (= 1059 + 25,
  `WebViewStoreTests`). The base's own line on `135f2127`: 8031 (the addendum's table; not re-run alone).
- Checks: `build-shells --check` ✓ · `build-locales --check` ✓ · cs-syntax-check 309 files ✓ · `size-check` PASS (R2 0 · R5 0
  · R6 0) · `gate-diff` OK (8 items, 8 rows) · the pins that read the changed files: `pins-defaultsb/a-defaults` d8,
  `pins-fixb1/g-sparekeep` FLAGSFILE, `pins-imgurl/d-life` d6 (re-based, notes in each), `pins-qtools/c-isolation` green. Not
  run: `src/**` checks (no web file changed).
- Review: CLEAN at round 4 (#2275; MAJOR per round 2 → 1 → 0 → 0; the code committed exactly as round 4 read it) · brief `docs/review-brief-winstore.md` § 5 · models: lead Claude Opus; builders Claude Opus (C#),
  Claude Sonnet (pins); readers Claude Fable 5.2 (security, the store file) and Claude Opus (pins, walk, docs).
- ⚠ C# UNCOMPILED: `Spixi/Platforms/Windows/WebViewStoreFolder.cs` (new), `WindowsWebViewHandler.cs`, `SFileOperations.cs`,
  the Windows arm of `WebViewStoreWipe.run` (`Spixi/Utils/WebViewStoreRules.cs`), `Spixi/Pages/Settings/SettingsPage.xaml.cs`,
  the `WinStoreFlags` block of `Spixi/Utils/SpixiFlags.cs` (csh compiles the rules file and the flags block).
- R1 / R3: app C# code **+159** (budget +90 — question 1 below) · comments +49 · switches +1 · files over 1,500 lines ±0.
- Still owed: the Windows walk (`docs/walk-winstore.md`, train 4) · the first Windows compile (CI, then the walk build) ·
  W-8 / W-9 decide the WinRT launch route (`Utils.openExternal`) · the remote-media gate is batch `mediagate`.

## 1 · What this session did
| Item | Result | Evidence | DECISIONS |
|---|---|---|---|
| 1 mechanism | option (a), the process variable, set once in `CreatePlatformView` before the base; (b) and (c) graded | `docs/contract-winstore.md` § 0; pin w1 | #2268 |
| 2 folder + id | `%LOCALAPPDATA%\Spixi\WebView2\` + a random id in `webview-store.id` of the data folder; only "not found" is absent, every other read failure fails closed | `WebViewStoreRules.cs`, `WebViewStoreFolder.cs`; csh `is_id_*`, `read_id_*`, `folder_only_for_an_id`; pins w4 | #2269 |
| 3 fail closed | the variable last; a failure removes it; `[WVSTORE] folder=new / old / failed (<Type>)` | pins w2, w3, w10 | #2270 |
| 4 launch routes | `SFileOperations.open` guarded; the runtime's external-scheme launch cancelled; `openExternal` NOT changed (gate 16) → W-8 / W-9; popup, dialogs, Share, download "Open" OPEN in the gate | csh `guard_*`; pins w5, w6; P132 | #2271 |
| 5 the wipe | the store not in use deleted, after the wallet's delete; only `wipeTargets`' paths | csh `wipe_targets_*`, `is_inside_*`; pin w7 | #2272 |
| switch | `WinStoreFolder` (dev-only OFF) | csh `win_store_flag_*`; pin w9 | #2273 |
| 6 packet | P132 (six questions, six findings, routes, empty-store routes, residuals) | `docs/be-review-pack/P132-win-store-follows-account.md` | #2271 |
| 7 walk | 18 cards, Windows | `docs/walk-winstore.md` = the page "Spixi walk — winstore" | #2274 |

## 2 · Walk
Sheet: `docs/walk-winstore.md` = the Artifact "Spixi walk — winstore" (18 cards, Windows). Result: owed (train 4). The card
"W-GATE" lists the empty-store routes for the walk of batch `mediagate`.

## 3 · Questions for Damir (also in the status doc and Mission Control)
1. R1 is +159 app C# code lines against the prompt's +90. (a) accept (recommended: the wipe's containment rules and the launch
   guard are the parts a reviewer asked for; the first build was +176) · (b) a follow-up that drops the wipe's old-store
   candidate at stage 2 · (c) re-scope.
2. The WinRT launch route (`Utils.openExternal`): if W-8 or W-9 shows the variable in the started process, (a) a small batch
   wraps the hand-off and re-bases the inline smoke pin "gate 16" (recommended) · (b) record it for the BE review only.

## 4 · Proposed next steps (the main chat decides)
Outcome: every Windows user keeps pins, drafts, density and appearance across an update and a `Spixi\bin` wipe; a Program
Files install renders its pages. Next: Damir opens the pull request; CI; the train-4 walk with `docs/walk-winstore.md`;
batch `mediagate` closes the remote-media gate on the empty-store routes (W-GATE).

## 5 · PowerShell repo commands for Damir (the walk build)
```
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin; git switch work/winstore; git pull --ff-only; git rev-parse HEAD origin/work/winstore
```
Then the walk sheet's S-1 … S-3 (copy first; wipe `Spixi\bin` and `Spixi\obj`; Ctrl+F5).
