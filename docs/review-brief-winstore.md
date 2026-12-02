# Review brief — winstore (#2268–#2282)

Work order for the #46 adversarial loop (`docs/process.md`). Written BEFORE round 1; the verdict goes into § 5 when the loop
closes (#660). Readers by #1606 (the prompt): **Claude Fable 5.2** for the security-only pass (S) and for the file that sets
the store folder (F: `Spixi/Platforms/Windows/WebViewStoreFolder.cs`, the file where an error costs most); **Claude Opus** for
every other reader. Fresh, read-only, high effort; the builder's context never reviews; no fallback below the named model.
The loop stops at round 5 (`docs/orchestration.md` § 5). ONE risky thing in this batch (#1972 (3)): the store folder.

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| 1 mechanism | the process variable `WEBVIEW2_USER_DATA_FOLDER` (option (a)); three graded options in `docs/contract-winstore.md` § 0 | — | #2268 |
| 2 folder + id | `%LOCALAPPDATA%\Spixi\WebView2\` + a random 32-hex id kept in `webview-store.id` of the data folder | `Spixi/Utils/WebViewStoreRules.cs`, `Spixi/Platforms/Windows/WebViewStoreFolder.cs` | #2269 |
| 3 fail closed | the variable set LAST, a failure removes it (the old store beside `Spixi.exe`), one fixed log line | `WebViewStoreFolder.cs` | #2270 |
| 4 launch routes | `SFileOperations.open` inside `WebViewStoreFolder.launch` (`StoreVarGuard`); `LaunchingExternalUriScheme` cancelled while the variable is ours; `Utils.openExternal` NOT changed (gate 16) → OPEN, walk W-8 / W-9 | `SFileOperations.cs`, `WindowsWebViewHandler.cs`, `WebViewStoreRules.cs` | #2271 |
| 5 "Delete all data" | the store folder NOT in use is deleted (`wipeTargets`); the step-6 comment rewritten | `SettingsPage.xaml.cs:1840` (+ comment `:1749-1759`), `WebViewStoreRules.cs`, `WebViewStoreFolder.cs` | #2272 |
| switch | `WinStoreFlags.WinStoreFolder` (`flagWinStoreFolder`, absent ON, a stored 0 acts only in dev mode) | `Spixi/Utils/SpixiFlags.cs` (the last block) | #2273 |
| 6 packet | P132: the six security questions and the six findings, with file:line | `docs/be-review-pack/P132-win-store-follows-account.md`, the gate section | #2271 |
| 7 walk | `docs/walk-winstore.md` = the page "Spixi walk — winstore" (18 cards, Windows) | | #2274 |
| tests | csh `WebViewStoreTests` (22); pins `scripts/pins-winstore/a-store.mjs`; re-based: `pins-defaultsb/a-defaults` d8, `pins-fixb1/g-sparekeep` FLAGSFILE, `pins-imgurl/d-life` d6 | | |

Not built, and why: the remote-media gate (batch `mediagate`, #2168) · a move of the old store (#1969 option B) · a wrap of
`openExternal` (frozen by gate 16; this batch may add one line to `scripts/smoke-test.mjs`) · the mini-app partition (O-03).

## 2 · How to run
- Tree: the container clone, branch `work/winstore` (base `origin/redesign/frontend` = `97fd1459`); range `origin/redesign/frontend..HEAD`.
- Pipeline: none (C# and docs only; `src/**` 0 lines). Smoke before: `smoke test CLEAN — 7809 pass`; CSH 1059 → 1081.
- Readers: git and file reads only (no node, no dotnet: the lead runs those; L317). Ixian-Core @ `097341a` beside the clone.
- MAUI reference (pinned `Microsoft.Maui.Controls` 10.0.71): `/home/claude/ext/maui/WebViewHandler.Windows.cs`, `MauiWebView.cs`.

## 3 · Auditor scopes (disjoint)
| Reader | Model | Scope | Focus |
|---|---|---|---|
| S | Fable 5.2 | the whole C# diff + P132 + the gate section, SECURITY ONLY | ★ C# touches no risky parts: can any text from a WebView, a file or the environment reach a path that is written or deleted? can the wipe delete outside `%LOCALAPPDATA%\Spixi\WebView2\` or the app folder, or the folder in use? the id in a log? does the variable reach a started process on a route the packet calls closed? is every new surface in the gate section? a ★ rule or the PARAMOUNT invariant touched? |
| F | Fable 5.2 | `Spixi/Platforms/Windows/WebViewStoreFolder.cs` + its callers (`WindowsWebViewHandler.cs`, `SFileOperations.cs`) + `WebViewStoreRules.cs` | correctness of the set-up: the order against MAUI's environment creation, once per process, threads, every failure mode (no half-set state), the id file rules (absent / unreadable / junk / too long / write fails), the OFF branch, a user's own variable, the compile on Windows (types, namespaces, the WebView2 event of SDK 1.0.3179.45) |
| O | Opus | the pins (`scripts/pins-winstore/**`, the three re-bases, the registration line), `scripts/csh/WebViewStoreTests.cs`, `docs/walk-winstore.md` (every PowerShell line), the template paragraph, the `SettingsPage.xaml.cs` comment, P132 claims vs code | does each pin fail for its own break? do the csh tests hold the rules? does every walk command work as written in Windows PowerShell 5.1 (paths, quoting, no placeholder, no error when a folder is absent, no clipboard after a Copy button)? does the walk prove each criterion of the prompt? |

## 4 · Non-negotiables and accepted dials
- Must hold: the PARAMOUNT isolation invariant · C# touches no risky parts · no path, id, URL or exception message in a log ·
  own switch, old path = the fallback (#1312, #1478) · `src/**` and `chat.html` 0 lines · R6: `SettingsPage.xaml.cs` does not grow ·
  no new verb, push, cap or `spixi.*` key.
- Accepted (do not re-open): #1969 option B (no move) · #1972 (1) the id follows the account (a random id in a C#-named file in
  the data folder) · #2168 the gate is batch `mediagate` · the folder under local app data, not `Documents` (the research § 3).
- Known and stated: R1 is +155 app C# code lines against the budget +90 (a question for Damir in the status doc); the WinRT
  launch route is OPEN until the walk.

## 5 · Verdict
(written when the loop closes)
