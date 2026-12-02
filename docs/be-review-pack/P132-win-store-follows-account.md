# P132 · THE WINDOWS PAGE STORE FOLLOWS THE ACCOUNT: `%LOCALAPPDATA%\Spixi\WebView2\<id>`, NOT BESIDE `Spixi.exe` (batch winstore)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (a new WebView2 setting for every WebView of the Windows app: its data folder, given by a process environment variable; a new file the app writes in the data folder; a delete in "Delete all data") | none touched | none (no verb, push, cap or `spixi.*` key) | `WinStoreFlags.WinStoreFolder` (`flagWinStoreFolder`, absent = ON; a stored 0 acts only in dev mode); OFF = nothing is set: the WebView2 default beside `Spixi.exe` (the base), and no external-scheme cancel | 8 min |

**Look here first:** `Spixi/Platforms/Windows/WebViewStoreFolder.cs` (the set-up, the id file, the launch guard, the wipe) ·
`Spixi/Utils/WebViewStoreRules.cs` (pure: the id, the folder, `isInside`, `wipeTargets`, `StoreVarGuard`; csh
`WebViewStoreTests`) · the call sites `WindowsWebViewHandler.cs:14` (`CreatePlatformView`), `:34-35` + `:98`
(`LaunchingExternalUriScheme`), `SFileOperations.cs:18` (`open`), `SettingsPage.xaml.cs:1767` (`wipeEverything` step 0).
`Utils.openExternal` is NOT changed (below). **DECISIONS:** #1969 (option B: the folder, no move), #1972 (1) (the id
follows the account), #2268–#2276 (this batch), #1312 / #1478 (own switch, the old path as the fallback).

## What changes, and why
WebView2's default data folder for an unpackaged app is `<folder of Spixi.exe>\Spixi.exe.WebView2`. On Damir's PC that is
inside `Spixi\bin` (a wipe empties pins, drafts, density and appearance); for a Program Files install it is not writable
(WebView2 does not start: no page renders); for an installer that replaces its folder at an update the page data is lost
(research `claude/wvstore-research-2026-11-26.md` §§ 1–2). With the switch ON every WebView of the app keeps its data in
`%LOCALAPPDATA%\Spixi\WebView2\<id>`:
- **the id** is 16 random bytes as 32 lower-case hex, made once and kept in `webview-store.id`, a file C# names inside the
  data folder (`Config.spixiUserFolder`). So the store follows the ACCOUNT's folder, not its path (a renamed or redirected
  Documents keeps the store; a second data folder has its own; a data folder copied to another PC gets a new empty store
  there). The file's text is used only when it is exactly an id (`WebViewStoreRules.isId`), and only when the file is at most
  64 bytes; absent, unreadable or not an id → a NEW id is written over it (the old `<id>` folder, if any, stays under
  `WebView2\`, out of reach — an empty-store route, below). The id is never logged.
- **how WebView2 gets it:** the process variable `WEBVIEW2_USER_DATA_FOLDER`, set once in the handler's `CreatePlatformView`
  BEFORE `base.CreatePlatformView()` — so before any environment of any WebView (MAUI 10.0.71 creates every environment
  with the default options, `MauiWebView.LoadUrl` / `LoadHtml` / `Source`, and the default environment reads the variable).
  An explicit `CoreWebView2Environment` was not taken: it is asynchronous, MAUI's own `EnsureCoreWebView2Async()` would race
  it, and that race is not documented (option (b), `docs/contract-winstore.md` § 0).
- **fail closed:** the variable is set LAST, after `Directory.CreateDirectory(folder)` succeeded. Any failure (the id file
  cannot be written, the folder cannot be made, no local app data folder) → the variable is REMOVED and WebView2 uses its
  default beside `Spixi.exe` for this run; one log line `[WVSTORE] folder=failed (<Type>)`; no retry; the next start tries
  again.

## The six security questions of the research (§ 3) — answers
| # | Question | Answer |
|---|---|---|
| 1 | (a) the process variable or (b) an explicit environment? | **(a)**, because (b) cannot be proven here (above). The cost of (a) — every started process inherits the variable — is closed per launch route (next table) |
| 2 | `%LOCALAPPDATA%\Spixi\WebView2\<id>` or inside `Documents\Spixi`? | **Local app data.** `Documents` is often synced by OneDrive or another client, which would upload the drafts' plain text (`spixi.draft.<address>`) and a live browser profile (cookies, cache, IndexedDB of mini apps); Microsoft advises against a network or synced drive for the user data folder. Local app data is per user, not roamed, and is where WebView2 hosts usually keep it. The id FILE (32 characters, not a secret) is in the data folder so that the store follows the account |
| 3 | Delete the old store after a move? | No move (#1969 option B). The old store beside `Spixi.exe` is deleted by "Delete all data" when it is not in use (finding 2, below); otherwise it stays as the switch's fallback |
| 4 | C-12 (O-03): a later mini-app partition with (a)? | Accepted constraint: with the variable set, a passed `userDataFolder` is overridden (Microsoft's `CreateAsync` reference), so a separate mini-app partition must be a WebView2 PROFILE (`CoreWebView2ControllerOptions.ProfileName`) in the same folder, or a later move to (b). This batch changes nothing for O-03: the mini app shares the one store exactly as at the base |
| 5 | Uninstall: remove `%LOCALAPPDATA%\Spixi\WebView2`? | For the installer (`m230`): yes, it may remove that folder (page data only); NEVER `Documents\Spixi` (the wallet). Not built here (no installer exists) |
| 6 | The log line enough? | One line per start, fixed words only: `[WVSTORE] folder=new` · `folder=old` (switch OFF) · `folder=failed (<exception type>)`; plus `[FLAGS] winstore folder=0\|1`. Never a path, never the id |

## The six findings of the imgurl reviews (`docs/handoff-2026-11-27-imgurl.md` § 3) — answers
| # | Finding | Answer | Where |
|---|---|---|---|
| 1 | the id must follow the ACCOUNT, not the data-folder PATH | a random id in a C#-named file inside the data folder; never a hash of a path; never a value from a page | `WebViewStoreFolder.cs` `setUp` / `readIdFile` / `writeNewId`; `WebViewStoreRules.cs` `isId`, `readId`, `newId`, `folder` |
| 2 | "Delete all data" reaches only the store it runs in | the SMALLER answer: the wipe also deletes the store folder this run does NOT use — the old store beside `Spixi.exe` (switch ON) or the account's new folder (switch OFF or a failed set-up). The store in use cannot be deleted while its WebViews hold it open; its `spixi.*` keys are cleared by the `wipeLocalState` push as before. Only `wipeTargets`' paths are deleted: the new folder only strictly inside `%LOCALAPPDATA%\Spixi\WebView2\`, the old one only when it is exactly `AppContext.BaseDirectory\Spixi.exe.WebView2`; never the one in use; nothing when the store in use is not known. Not chosen: deleting the old store at the first good start (a delete with no user action, its own switch, more code; it would also remove the switch's fallback data) | `SettingsPage.xaml.cs:1767` → `WebViewStoreWipe.run()` → `WebViewStoreFolder.wipeOtherStores`; csh `wipe_targets_*` |
| 3 | a started app may inherit the variable | every launch route of the Windows app, next table | |
| 4 | the remote-media gate on an empty store | answered by batch `mediagate` (#2168); this batch lists its empty-store routes (below) | `docs/walk-winstore.md` W-GATE |
| 5 | the pump window of ShellExecuteEx | the guard removes the variable only while it holds the folder this process set; a WebView made INSIDE the window (a message pumped during the launch) puts it back in `CreatePlatformView` (`reassert`: the store wins) — that WebView gets the right store; the started app MAY then inherit it (not proven either way; W-7 shows the result) | `StoreVarGuard.reassert`, csh `guard_reassert_wins_during_a_launch` |
| 6 | a user's own pre-set `WEBVIEW2_USER_DATA_FOLDER` | switch ON: overwritten by the account's folder (or removed when the set-up fails); switch OFF: left as it is (the base) | `WebViewStoreFolder.setUp` |

## Launch routes (finding 3, L323)
| Route | How Spixi starts it | State |
|---|---|---|
| `SFileOperations.open` (a received file, Downloads, the backup folder) | `Process.Start` with `UseShellExecute = true` (ShellExecuteEx; the child gets this process's environment) | **closed by the guard**: the variable is removed for the call and set back in `finally` (`WebViewStoreFolder.launch`); the device proof: walk W-7 |
| `Utils.openExternal` web (`Browser.Default.OpenAsync`) and mail (`Launcher.Default.OpenAsync`) | MAUI 10.0.71 → `Windows.System.Launcher.LaunchUriAsync` (`Browser.windows.cs`, `Launcher.windows.cs`; WinRT: whether the started app is a child of Spixi and gets its environment is not documented) | **OPEN, not wrapped in this batch**: `openExternal` is the one external-open method and its body is frozen token for token by the inline smoke pin "gate 16" (a change is its own security review, and this batch may add only one line to `scripts/smoke-test.mjs`). Walk W-8 (web) and W-9 (mail) with Process Explorer › Environment decide: the started process is not under `Spixi.exe` or has no `WEBVIEW2_USER_DATA_FOLDER` → closed; else a follow-up wraps the hand-off in `WebViewStoreFolder.launch` with the gate-16 re-base. The gate row stays open until both pass |
| A link with an external scheme inside a page (`mailto:`, `tel:`, `ms-settings:` …) that the WebView2 runtime launches itself | the WebView2 browser process (started by Spixi WITH the variable) | **closed by cancel**: with the variable ours, every `CoreWebView2.LaunchingExternalUriScheme` is cancelled (`WindowsWebViewHandler.cs:34-35`, `:98`). No shell uses such a link (they use the `ixian:` verbs and `openExternal`); a mini app's `mailto:` stops working on Windows (a narrowing). Walk W-10 |
| `Share.RequestAsync` (Settings, Home, Dev: the Windows share sheet) | WinRT `DataTransferManager`; the target app is activated by the shell broker | not wrapped: the share UI is the OS broker's, not a child of Spixi (not proven; no walk row — a Process Explorer check of a share target is optional) |
| WebView2's own download "Open" | the WebView2 browser process | a mini app's download is cancelled (O-02, `MiniApp_DownloadStarting`); no shell starts a download. Not proven for a shell; no route known |
| The WebView2 browser and renderer processes | started by WebView2 with the variable | intended: they ARE Spixi's store |

## Empty-store routes (for the gate of batch `mediagate`)
(1) the first start with the switch ON — every existing user once (no move) · (2) a failed set-up (`folder=failed`): the old
store, empty after a wipe of `Spixi\bin` or in a new install folder · (3) the id file lost, unreadable or not an id: a new
id and an empty folder · (4) a second data folder, or a data folder copied to another PC · (5) the switch turned OFF or back
ON · (6) "Delete all data": the store in use loses its `spixi.*` keys, the next account in that folder starts with none ·
(7) a Program Files or new-folder install with the switch OFF (no store at all). No longer a route: a wipe of `Spixi\bin`.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A page or a file chooses a path that C# deletes or writes | every path is built from `Config.spixiUserFolder`, `LocalApplicationData`, `AppContext.BaseDirectory` and fixed names; the id file's text reaches a path only when it is exactly 32 `[0-9a-f]`; a delete takes only `wipeTargets`' output | csh `is_id_exactly_32_lower_hex`, `read_id_trims_and_refuses_junk`, `folder_only_for_an_id`, `wipe_targets_*`; pins `pins-winstore/a-store` w4, w7 |
| A delete outside the two folders (`..`, a sibling with the same prefix, a case trick) | `isInside` on full paths, strict child, the case rule of Windows | csh `is_inside_strict_child_only`, `wipe_targets_refuses_*` |
| The store in use is deleted (the app's own pages lose their files while they run) | `wipeTargets` never returns the folder in use; the store in use unknown → nothing | csh `wipe_targets_never_the_one_in_use`, `wipe_targets_nothing_without_in_use` |
| A WebView made before the variable (a split store) | set in `CreatePlatformView` before the base call, the first step of every WebView | pin w1 (break: the two calls swapped) |
| A half-set state (the variable without the folder) | the variable last, after the folder; a failure removes it | pin w2; csh guard tests |
| A started app inherits the store | the routes above (the WinRT route OPEN) | csh `guard_*`; walk W-6 … W-10 |
| The id in a log | the log holds fixed words only | pin w10; csh `constants` (the type only) |

## Limits (stated)
- ⚠ C# UNCOMPILED in the cloud: `WebViewStoreFolder.cs`, `WindowsWebViewHandler.cs`, `SFileOperations.cs`, the Windows arm
  of `WebViewStoreWipe.run`, the call site in `SettingsPage.xaml.cs`; `redesign-ci` compiles Windows on the pull request.
  csh compiles and runs `WebViewStoreRules.cs` (22 tests) and `WinStoreFlags`.
- Not proven before the walk: whether the WinRT launcher hands the variable on (W-8, W-9); that the cancel
  of `LaunchingExternalUriScheme` covers every external launch of the runtime (W-10); a Program Files start (W-11).
- The old store of earlier builds (beside `Spixi.exe`) is not moved: testers see an empty page store once.
