# Agent contract — winstore

The lead (Claude Opus) wrote this file before any agent started (`docs/orchestration.md` § 4). Every agent gets this file
plus its own row. An agent that needs a file outside its row stops and asks the lead.

## 0 · Mechanism first (work item 1): how the store folder is set — three graded options

Read in the tree and in the MAUI source of the pinned package (`Microsoft.Maui.Controls` 10.0.71, `Spixi/Spixi.csproj:278`;
dotnet/maui tag `10.0.71`): `WebViewHandler.Windows.cs:19` `CreatePlatformView() => new MauiWebView(this)`;
`MauiWebView.cs:56` (`LoadHtml`) and `:80` (`LoadUrl`, local app-folder URLs) call a plain `EnsureCoreWebView2Async()`;
`:96` sets `Source` for every other URL (WinUI then starts WebView2 by itself). Both use the DEFAULT environment. Every
WebView of the app is made by `Spixi.Platforms.Windows.WindowsWebViewHandler` (`Spixi/MauiProgram.cs:58-60`).

| Option | What | What it proves | What it leaves open | Grade |
|---|---|---|---|---|
| (a) the process variable | `WEBVIEW2_USER_DATA_FOLDER` = the folder, set once in `CreatePlatformView` BEFORE `base.CreatePlatformView()` (so before any environment of any WebView); every default environment reads it | one folder for every WebView, no race with MAUI's own `EnsureCoreWebView2Async()` (the environment reads the variable; Microsoft's MAUI page gives this fix) | the variable is inherited by every process that Spixi starts (finding 3) → each launch route removes it around the call or is proven not to pass it; a user's own value is overwritten (finding 6); the pump window of a synchronous launch (finding 5) | **B+ — built** |
| (b) an explicit environment | `CoreWebView2Environment.CreateWithOptionsAsync(null, folder, options)` and `EnsureCoreWebView2Async(env)` per control | no process variable, so no launch route at all | the environment is ASYNC and `CreatePlatformView` is synchronous: it must be made before the first page (a new await in the start-up path) or raced; MAUI then calls `EnsureCoreWebView2Async()` with NO environment in `LoadUrl` / `LoadHtml`, and `Source` starts WebView2 by itself for other URLs — what WinUI does with a second call, or with `Source` set while our call runs, is not documented (Windows App SDK reference of `EnsureCoreWebView2Async`; the research § 3 (b)); the cloud cannot compile or run it; a wrong guess renders a page as NOTHING (O-03) | C — not provable here |
| (c) (a) with the variable present only around each environment's creation | set it before `base.CreatePlatformView()`, remove it after the control's `CoreWebView2Initialized` | no variable while no environment is being made, so most launches see none | the environment is made later than `CreatePlatformView` and asynchronously (after the mapper's `LoadUrl`), so a launch or a second WebView can fall between; WebView2 also re-creates the browser process after a crash (`ProcessFailed`) with the environment it read first, which is fine, but a NEW control made while the variable is absent gets the default store: a split store, silently | D — more windows than (a) |

Decision: **(a)**, as the prompt orders when (b) cannot be proven. The variable is set ONCE per process (the first
`CreatePlatformView`); every later `CreatePlatformView` puts it back if a launch took it away (the store wins, see the
guard below).

## 1 · Base
- Tree: `work/winstore` @ "Merge pull request #35 from Rexoflex/work/freezeprep" (`97fd1459`) · baseline: `smoke test CLEAN —
  7809 pass` (0 failures, #2192; observed in this session's cloud clone, see the status doc) · CSH 1059 · tools: jsdom 29.1.1 ·
  eslint 10.14.0 · globals 17.14.0 · tree-sitter 0.25.1 · tree-sitter-c-sharp 0.23.5 (`npm ci`; never `npm audit fix`) ·
  .NET SDK 10.0.115 (Ubuntu package) for CSH · `../Ixian-Core` @ `097341a`.
- Must hold for everyone: the PARAMOUNT isolation invariant · C# touches no risky parts (★: no path or name from a WebView
  goes into a file operation; every path here is built by C# from fixed names, the data folder and two system folders) ·
  the frozen bridge (no new verb, push or cap) · own switch, old path = the fallback (#1312, #1478) · the security handover
  gate triggers (a WebView setting, a log line, a file the app writes) · no commit, no push, no full smoke, nothing in
  Ixian-Core · a comment says what or why, never history (R2: no batch or session name, no "★ Session …", at most one
  decision number per line); no probe outside the dev fence (R5); no app C# file grows past 1,500 lines, and
  `SettingsPage.xaml.cs` (2,286 lines) must not grow by one line (R6).
- `src/**`, `Spixi/Resources/Raw/html/**`, `src/shells/chat.html`: 0 lines (the remote-media gate is batch `mediagate`).

## 2 · Items and ownership (file scopes are disjoint)
| Item | Agent | Model (effort high) | Owns (files / folders) | Reads only | Owes | Scratch folder |
|---|---|---|---|---|---|---|
| A — the store folder, the id, the launch guard, the wipe (C#) | builder-a | **Opus** (hard build: the store-folder code) | NEW `Spixi/Utils/WebViewStoreRules.cs` (also `StoreVarGuard` and `WebViewStoreWipe`) · NEW `Spixi/Platforms/Windows/WebViewStoreFolder.cs` · `Spixi/Platforms/Windows/WindowsWebViewHandler.cs` · `Spixi/Platforms/Windows/SFileOperations.cs` (`open` only) · `Spixi/Pages/Settings/SettingsPage.xaml.cs` (the wipe: ONE changed line + the comment lines 1752–1760 rewritten, the physical line count unchanged) · `Spixi/Utils/SpixiFlags.cs` (ONE new block at the end: `WinStoreFlags`) · NEW `scripts/csh/WebViewStoreTests.cs` + its lines in `scripts/csh/csh.csproj` | everything else | the csh tests (§ 3 lists the behaviour each must hold) and one deliberate break per rule, run by hand and reported (a one-token mutation of `WebViewStoreRules.cs` in a copy → the named test red) | `/home/claude/work/a/` |
| B — the pins | builder-b | Sonnet | NEW `scripts/pins-winstore/**` · ONE registration line in `scripts/smoke-test.mjs` (after the `pins-freezeprep` line) · the re-base of `scripts/pins-defaultsb` d8 (the hash of `SettingsPage.xaml.cs`, with a note; its rule unchanged) | item A's files | the pins of § 4, each with an in-memory deliberate break that turns exactly its own key red | `/home/claude/work/b/` |
| C — the export docs | lead | Opus | `docs/be-review-pack/P132-*.md` · `docs/security-handover-gate.md` (own rows; O-03) · `docs/templates/walk-sheet.md` (the Windows paragraph only) · `docs/walk-winstore.md` · `docs/review-brief-winstore.md` · DECISIONS #2268–#2282 · lessons L368–L371 · handoff · status log · `CLAUDE.md` "Where we are now" | everything | — | — |

## 3 · Interfaces (item A provides, item B and the docs read)

`Spixi/Utils/WebViewStoreRules.cs` — `namespace SPIXI; internal static class WebViewStoreRules` — pure (no MAUI, no Core type;
csh compiles it):
| Member | Shape | Rule |
|---|---|---|
| `Variable` | `const string` = `"WEBVIEW2_USER_DATA_FOLDER"` | |
| `IdFileName` | `const string` = `"webview-store.id"` | C# names it; it lives in `Config.spixiUserFolder` |
| `OldStoreName` | `const string` = `"Spixi.exe.WebView2"` | the WebView2 default beside `Spixi.exe` (`{exe file name}.WebView2`; seen on Damir's PC) |
| `IdMaxBytes` | `const int` = 64 | a longer id file is not read (treated as not an id) |
| `isId(string? s)` | → bool | exactly 32 characters `0-9a-f` (lower case), nothing else |
| `readId(string? text)` | → `string?` | the text with leading / trailing white space removed when that is an id, else null |
| `newId(byte[] random)` | → string | 16 bytes → 32 lower-case hex; any other length throws `ArgumentException` |
| `root(string? localAppData)` | → `string?` | `Path.Combine(localAppData, "Spixi", "WebView2")`; null when the argument is null, empty or not rooted |
| `folder(string? localAppData, string? id)` | → `string?` | `Path.Combine(root, id)`; null when `root` is null or `isId(id)` is false (a text that is not an id never reaches a path) |
| `oldStore(string? baseDirectory)` | → `string?` | `Path.Combine(baseDirectory, OldStoreName)`; null when not rooted |
| `isInside(string? path, string? parent, bool ignoreCase)` | → bool | both made full (`Path.GetFullPath`), trailing separators removed; true only when `path` is strictly below `parent` (equal = false; `..` that leaves = false; a sibling with the same prefix, `…\WebView2x`, = false); any throw → false |
| `wipeTargets(string? inUse, string? newFolder, string? oldFolder, string? localAppData, string? baseDirectory, bool ignoreCase)` | → `List<string>` | the store folders "Delete all data" deletes: `newFolder` only when `isInside(newFolder, root(localAppData))`, `oldFolder` only when it equals `oldStore(baseDirectory)` and `isInside(oldFolder, baseDirectory)`; never the one equal to `inUse` (full paths, the case rule); `inUse` null → an EMPTY list (nothing is known: delete nothing) |
| `lineNew` / `lineOld` | `const string` `"[WVSTORE] folder=new"` / `"[WVSTORE] folder=old"` | fixed words; no path, no id |
| `failedLine(Exception ex)` | → string | `"[WVSTORE] folder=failed (" + ex.GetType().Name + ")"` |

`internal sealed class StoreVarGuard` (same file) — the process variable around a launch:
| Member | Rule |
|---|---|
| `StoreVarGuard(Func<string?> get, Action<string?> set)` | the two process-variable calls are injected (csh tests a fake environment) |
| `string? Owned` | the folder this process set, or null |
| `void own(string folder)` | sets the variable to `folder`, then `Owned = folder` |
| `void reassert()` | `Owned != null` and the variable is not `Owned` → set it to `Owned` (every new WebView: the store wins) |
| `void launch(Action start)` | `Owned != null` and the variable equals `Owned` (ordinal) → remove it (`set(null)`), run `start`, and in `finally` set it back to `Owned`; any other state (switch OFF, a failure, a user's own value, a nested launch that finds it removed) → `start()` alone, nothing touched. An exception of `start` propagates after the restore |

`Spixi/Platforms/Windows/WebViewStoreFolder.cs` — `namespace Spixi.Platforms.Windows; public static class WebViewStoreFolder`:
| Member | Rule |
|---|---|
| `ensure()` | the FIRST call in the process does the set-up below and logs ONE line; every later call is `guard.reassert()` only. Never throws |
| set-up | switch `WinStoreFlags.WinStoreFolder` OFF → nothing set (a user's own variable stays, as at the base), `lineOld`, in use = the old store, or NOT KNOWN (null) when a variable that is not ours is set (review round 1, F M-2 / S NIT 8). ON → the id (below) → `folder(LocalApplicationData, id)` (null → `DirectoryNotFoundException`) → `Directory.CreateDirectory` → `guard.own(folder)` (the variable LAST: a throw before it sets nothing) → `lineNew`, in use = that folder. Any exception → `failedLine`, the variable REMOVED when it is not ours (fail closed to the old store beside `Spixi.exe`; a user's own value is overwritten or removed with the switch ON: finding 6), in use = the old store |
| the id | file `Path.Combine(Config.spixiUserFolder, IdFileName)`: absent → `newId(RandomNumberGenerator.GetBytes(16))`, written; present, `Length <= IdMaxBytes` and `readId` gives an id → that id; present but too long or not an id → a NEW id written over it (its text is never used in a path); a read that fails in any other way than FileNotFound (one `FileStream` that shares no write, at most `IdMaxBytes` read, a BOM skipped) → the set-up fails (the old store for this run; the id kept for the next start — review rounds 1–3, changed from "unreadable → a new id"). Written as `IdFileName + ".tmp"` then `File.Move(tmp, file, true)`; a write that fails → the set-up fails (→ the old store; no id without a file, so no store that the next start cannot find) |
| `launch(Action start)` | `guard.launch(start)` |
| `wipeOtherStores()` | for each of `wipeTargets(inUse, the account's new folder, oldStore(AppContext.BaseDirectory), LocalApplicationData, AppContext.BaseDirectory, true)`: `Directory.Exists` → `Directory.Delete(path, true)`; each in its own try; a failure logs `"wipe: page store threw: " + Type` (no path). The account's new folder: with the new store in use it is `inUse`; otherwise the id file is READ only (never written; not an id → none) |

`WebViewStoreWipe` (in `WebViewStoreRules.cs`) — `namespace SPIXI; internal static class WebViewStoreWipe { internal static void run() }`: on Windows
`WebViewStoreFolder.wipeOtherStores()` (which never throws), elsewhere and in csh nothing.

Callers (item A edits):
- `WindowsWebViewHandler`: `protected override WebView2 CreatePlatformView() { WebViewStoreFolder.ensure(); return base.CreatePlatformView(); }`;
  in `AttachWebResourceRequested` (every CoreWebView2): when the variable is ours (`WebViewStoreFolder.owned`), subscribe
  `LaunchingExternalUriScheme` with a handler that sets `args.Cancel = true` (the WebView2 runtime's own external launch
  inherits the browser process's environment, which holds the variable: the route is closed by not launching).
- `SFileOperations.open`: the `Process.Start` (ShellExecute) inside `WebViewStoreFolder.launch(…)`.
- `Utils.openExternal`: NOT changed (lead, after item A's first version): the inline smoke pin "gate 16 THE GATE IS FROZEN"
  holds its body token for token and this batch may add only ONE registration line to `scripts/smoke-test.mjs`. The WinRT
  route (`Browser` / `Launcher` → `Windows.System.Launcher.LaunchUriAsync`) stays OPEN: walk rows W-8 / W-9 (Process
  Explorer) decide; a wrap, if the walk shows the variable in a child of Spixi, is its own change with the gate-16 re-base.
- `SettingsPage.wipeEverything`: `WebViewStoreWipe.run();` appended to the existing last line of step 4 (`IxianHandler.balances.Clear()`,
  after the wallet's delete; review round 1, S NIT 5 — first built on the step-0 line), and the
  comment of step 6 rewritten for Windows in the same lines.

Switch: `SpixiFlags.cs` gets ONE block at the end, `public static class WinStoreFlags` with `WinStoreFolderKey = "flagWinStoreFolder"`
(int, absent = 1), `WinStoreFolder` read lazily once per process (the `ImgurlFlags` shape), a stored 0 acts only in dev mode
(`S16PassRules.effectiveFlag`), a store that throws keeps it ON, ONE `[FLAGS] winstore folder=0|1` line.

## 4 · The pins (item B)
Source pins, limits stated in the first version (#1735). Keys (each with its own in-memory break):
w1 `CreatePlatformView` calls `WebViewStoreFolder.ensure()` BEFORE `base.CreatePlatformView()` (break: swap) ·
w2 `ensure` sets the variable only through `guard.own(folder)` after `Directory.CreateDirectory(folder)` (break: swap) ·
w3 the switch OFF branch sets nothing (break: an `own` in the OFF branch) · w4 the id path is `Path.Combine(Config.spixiUserFolder,
WebViewStoreRules.IdFileName)` and no other text reaches `folder(` (break: the file text passed to `folder(`) · w5 every
`Process.Start` under `Spixi/Platforms/Windows/` runs inside `WebViewStoreFolder.launch(` (break: one call outside) · w6 the external-scheme handler cancels (break: `Cancel = false`) ·
w7 the wipe line of `SettingsPage.xaml.cs` calls `WebViewStoreWipe.run()` and every `Directory.Delete` of `WebViewStoreFolder.cs`
takes a path from `wipeTargets` (break: a delete of `root`) · w8 the csh rows exist (the test names of § 3) · w9 the switch:
key, absent = ON, dev-only 0 (break: default 0) · w10 the switch OFF pin: with OFF the old path = nothing set (the line
`lineOld`, no `own`).

## 5 · What each agent returns
The files it CHANGED · per pin / test: the command, the green line, the break and its red line · what it could not prove
(⚠ C# UNCOMPILED) · notes outside its scope.

## 6 · Stage 2 (R4, #1963 (8))
| Switch | Old path | Plumbing | Pins |
|---|---|---|---|
| `WinStoreFolder` | the OFF branch of `WebViewStoreFolder.ensure` (the store beside `Spixi.exe`); `wipeTargets`' old-store candidate stays (it cleans a store of an earlier build) until a release says none is left | `WinStoreFlags` (the `SpixiFlags.cs` block), its `[FLAGS]` line, the csh flag tests | `pins-winstore` w3, w9, w10 |

## 7 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|
| A | 1 | Opus | built; CSH 1081 (1059 + 22; 1084 = + 3 after review round 1); 4 rule breaks red; R1 +176 app C# code lines (budget +90); 7 existing pin rows red (3 hashed / list pins in scope; `pins-s9/a3-wiring` and 3 inline rows of smoke gate 16 hold `openExternal`) | lead: compacted to +155 (same API and behaviour; the wipe shim folded into the rules file), `openExternal` reverted (gate 16), the overrun → a question for Damir; +159 after the review fixes (rounds 1–3) |
