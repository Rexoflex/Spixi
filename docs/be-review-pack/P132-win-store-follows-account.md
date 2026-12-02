# P132 · THE WINDOWS PAGE STORE FOLLOWS THE ACCOUNT: `%LOCALAPPDATA%\Spixi\WebView2\<id>`, NOT BESIDE `Spixi.exe` (batch winstore)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (a new WebView2 setting for every WebView of the Windows app: its data folder, given by a process environment variable; a new file the app writes in the data folder; a delete in "Delete all data") | none touched | none (no verb, push, cap or `spixi.*` key) | `WinStoreFlags.WinStoreFolder` (`flagWinStoreFolder`, absent = ON; a stored 0 acts only in dev mode); OFF = nothing is set: the WebView2 default beside `Spixi.exe` (the base), and no external-scheme cancel | 8 min |

**Look here first:** `Spixi/Platforms/Windows/WebViewStoreFolder.cs` (the set-up, the id file, the launch guard, the wipe) ·
`Spixi/Utils/WebViewStoreRules.cs` (pure: the id, the folder, `isInside`, `wipeTargets`, `StoreVarGuard`; csh
`WebViewStoreTests`) · the call sites `WindowsWebViewHandler.cs:14` (`CreatePlatformView`), `:36-37` + `:102`
(`LaunchingExternalUriScheme`), `SFileOperations.cs:18` (`open`), `SettingsPage.xaml.cs:1840` (`wipeEverything`, the end of step 4).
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
  64 bytes; absent, too long or not an id → a NEW id is written over it (the old `<id>` folder, if any, stays under
  `WebView2\`, out of reach — an empty-store route, below). The file is opened ONCE (`FileStream`, sharing read and delete, never
  write): it counts as absent only on `FileNotFoundException`; every other failure (a lock, a writer that holds the file
  open, an offline cloud placeholder, a path error of a network Documents that drops) does NOT replace the id: the set-up
  fails closed for that run (`folder=failed (<Type>)`, the old store) and the next start reads the same id (review rounds 1–3:
  F M-1; round 2 on `FileInfo.Exists`, which reads a path error as "absent"; round 3 on a shared write handle and on
  `DirectoryNotFoundException`). The length is checked on that handle, at most 64 bytes are read, a leading UTF-8 BOM and surrounding white space are
  removed before the exact-id test. `folder=failed (DirectoryNotFoundException)` has two causes the log cannot tell apart: no
  local app data folder, or a missing data-folder path. A
  PERMANENT fault (e.g. a directory named `webview-store.id`, a deny-read ACL, a link to a device, an id file that must be
  replaced and cannot be written) gives `folder=failed` at every
  start until it is removed by hand (the app runs on the old store; nothing in the UI says so). The id is never logged. A data folder COPIED on the same PC carries the id and
  so shares the store of its source (#1972 (1): the store follows the account's folder); the walk says never to run a copy
  as a second data folder.
- **how WebView2 gets it:** the process variable `WEBVIEW2_USER_DATA_FOLDER`, set once in the handler's `CreatePlatformView`
  BEFORE `base.CreatePlatformView()` — so before any environment of any WebView (MAUI 10.0.71 creates every environment
  with the default options, `MauiWebView.LoadUrl` / `LoadHtml` / `Source`, and the default environment reads the variable
  when it is made). Every page sets `Source` in its constructor, before its handler exists (`SpixiContentPage.cs:279`,
  `MiniAppPage.xaml.cs:67`), so a control's environment starts in the same call as the control (`ConnectHandler` → the
  mapper → `MapSource` → `LoadUrl`).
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
| 2 | "Delete all data" reaches only the store it runs in | the SMALLER answer: the wipe also deletes, AFTER the wallet's delete (step 4), the store folder this run does NOT use — the old store beside `Spixi.exe` (switch ON) or the account's new folder (switch OFF or a failed set-up). The store in use cannot be deleted while its WebViews hold it open; its `spixi.*` keys are cleared by the `wipeLocalState` push as before. Only `wipeTargets`' paths are deleted: the new folder only strictly inside `%LOCALAPPDATA%\Spixi\WebView2\`, the old one only when it is exactly `AppContext.BaseDirectory\Spixi.exe.WebView2`; never the one in use as C# knows it (in the recorded launch-window state, or if a registry policy overrides the variable (not proven), the switch-ON wipe could meet a store a WebView holds: a partial delete, a type-only log line); nothing when the store in use is not known (`ensure` never ran, or the switch is OFF while a variable that is not ours is set: a user's own folder is never guessed). The old store beside `Spixi.exe` was shared by every data folder of that install (as at the base), so the wipe in one account also removes the old-store keys of another — the privacy direction. When the id file cannot be READ at the wipe (switch OFF or a failed set-up), nothing is deleted and one line `wipe: page store threw: <Type>` is logged: the account's folder under local app data keeps its keys until a later wipe (round 2, MINOR-2). The id file itself survives "Delete all data" (the wipe deletes named files only), so the next account of that data folder uses the same, key-cleared store folder. Not chosen: deleting the old store at the first good start (a delete with no user action, its own switch, more code; it would also remove the switch's fallback data) | `SettingsPage.xaml.cs:1840` → `WebViewStoreWipe.run()` → `WebViewStoreFolder.wipeOtherStores`; csh `wipe_targets_*` |
| 3 | a started app may inherit the variable | every launch route of the Windows app, next table | |
| 4 | the remote-media gate on an empty store | answered by batch `mediagate` (#2168); this batch lists its empty-store routes (below) | `docs/walk-winstore.md` W-GATE |
| 5 | the pump window of ShellExecuteEx | the guard removes the variable only while it holds the folder this process set. A WebView MADE inside the window (a message pumped during the launch) puts it back in `CreatePlatformView` (`reassert`: the store wins) — that WebView gets the right store; the started app MAY then inherit it. NOT closed: a control made BEFORE the window whose environment starts INSIDE it (a `Source` first set later from a pumped callback, or a re-creation) gets the default store beside `Spixi.exe` for its life — not reachable today (every page sets `Source` in its constructor, above), not proven either way, no walk row can show it; recorded as a gate row and as empty-store route (8). A direction if it ever matters: `ensure()` before the handler's `Source` mapping | `StoreVarGuard.reassert`, csh `guard_reassert_wins_during_a_launch`, `guard_reassert_not_owned_keeps_a_user_value` |
| 6 | a user's own pre-set `WEBVIEW2_USER_DATA_FOLDER` | switch ON: overwritten by the account's folder (or removed when the set-up fails); switch OFF: left as it is (the base), and the wipe then deletes nothing (the store in use is not known); the log still says `folder=old` (the switch's word, not the folder WebView2 uses) | `WebViewStoreFolder.ensure` / `setUp` |

## Launch routes (finding 3, L323)
| Route | How Spixi starts it | State |
|---|---|---|
| `SFileOperations.open` (a received file, Downloads, the backup folder) | `Process.Start` with `UseShellExecute = true` (ShellExecuteEx; the child gets this process's environment) | **closed by the guard**: the variable is removed for the call and set back in `finally` (`WebViewStoreFolder.launch`); the device proof: walk W-7 |
| `Utils.openExternal` web (`Browser.Default.OpenAsync`) and mail (`Launcher.Default.OpenAsync`) | MAUI 10.0.71 → `Windows.System.Launcher.LaunchUriAsync` (`Browser.windows.cs`, `Launcher.windows.cs`; WinRT: whether the started app is a child of Spixi and gets its environment is not documented) | **OPEN, not wrapped in this batch**: `openExternal` is the one external-open method and its body is frozen token for token by the inline smoke pin "gate 16" (a change is its own security review, and this batch may add only one line to `scripts/smoke-test.mjs`). Walk W-8 (web) and W-9 (mail) with Process Explorer › Environment decide: the started process is not under `Spixi.exe` or has no `WEBVIEW2_USER_DATA_FOLDER` → closed; else a follow-up wraps the hand-off in `WebViewStoreFolder.launch` with the gate-16 re-base. The gate row stays open until both pass |
| A link with an external scheme (`mailto:`, `tel:`, `ms-settings:` …) that the WebView2 runtime launches itself, in a host WebView | the WebView2 browser process (started by Spixi WITH the variable) | a TOP-frame navigation is already cancelled by the page's own navigation handler before the runtime gets to it (`HomePage.xaml.cs:984`, `MiniAppPage.xaml.cs:116`; the event is raised after `NavigationStarting`); a FRAME navigation is not seen by MAUI → **closed by cancel**: with the variable ours, every `CoreWebView2.LaunchingExternalUriScheme` of a host WebView is cancelled (`WindowsWebViewHandler.cs:36-37`, `:102`); the subscription sits in a try, so on a runtime without the event it fails OPEN with no log line (the media server still comes up; the minimum runtime is not proven here). No shell uses such a link. Walk W-10 (an iframe), with its control in W-5 (switch OFF: the prompt appears) |
| The same inside a POPUP window of the runtime (`target="_blank"` of the launch shell's legal links, `src/components/launch-shell.js:1026-1031`; `window.open` in a shell; a mini app with `WinAppMarker` OFF) | the runtime's own popup, which holds no handler of ours | **OPEN, not proven** (review round 1, S MINOR 2): an external link on the remote page in that popup could launch with the variable. Handling `NewWindowRequested` for every WebView would stop the legal links (a product decision). Gate row |
| The Win32 file-open dialog (`SFilePicker.cs:174`, `:404`, `GetOpenFileNameW` in Spixi's process) and the `FileSaver` picker (`SFileOperations.cs:51`) | a program the user starts from inside the dialog (its context menu) is a child of `Spixi.exe` | **OPEN, not proven**; the user's own action inside a system dialog. Gate row |
| The WebView2 runtime's own dialogs: its context menu ("Save as", "Print"), Ctrl+P, a mini app's `<input type=file>` chooser (no file sets `AreDefaultContextMenusEnabled` or `AreBrowserAcceleratorKeysEnabled`) | they run in the browser process, which holds the variable | **OPEN, not proven** (round 2, N2): the same class as the file dialog. Gate row |
| `Share.RequestAsync` (Settings, Home, Dev: the Windows share sheet) | WinRT `DataTransferManager`; the target app is activated by the shell broker | not wrapped: the share UI is the OS broker's, not a child of Spixi (not proven; no walk row — a Process Explorer check of a share target is optional) |
| WebView2's own download "Open" | the WebView2 browser process | a mini app's download is cancelled (O-02, `MiniApp_DownloadStarting`); no shell starts a download. Not proven for a shell; no route known |
| The WebView2 browser and renderer processes | started by WebView2 with the variable | intended: they ARE Spixi's store |

## Empty-store routes (for the gate of batch `mediagate`)
(1) the first start with the switch ON — every existing user once (no move) · (2) a failed set-up (`folder=failed`): the old
store, empty after a wipe of `Spixi\bin` or in a new install folder · (3) the id file lost or not an id: a new
id and an empty folder · (4) a second data folder, or a data folder copied to another PC · (5) the switch turned OFF or back
ON · (6) "Delete all data": the store in use loses its `spixi.*` keys, the next account in that folder starts with none ·
(7) a Program Files install (a folder that is not writable) with the switch OFF, or with a failed set-up (no store at all, no page) · (8) not proven reachable: an environment that starts
inside a launch window (finding 5). An id file that cannot be READ is route (2) for that run and keeps its id. No longer a
route: a wipe of `Spixi\bin`.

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
  csh compiles and runs `WebViewStoreRules.cs` and `WinStoreFlags` (25 tests; CSH 1059 → 1084).
- Not proven before the walk: whether the WinRT launcher hands the variable on (W-8, W-9); that the cancel
  of `LaunchingExternalUriScheme` covers every external launch of the runtime (W-10); a Program Files start (W-11).
- The old store of earlier builds (beside `Spixi.exe`) is not moved: testers see an empty page store once.
- Residuals recorded, not fixed (review rounds 1 and 2): an orphaned `<id>` folder (a lost or damaged id file, or `Documents\Spixi`
  deleted by hand) stays under `%LOCALAPPDATA%\Spixi\WebView2\` for ever, with drafts and pins in plain text — no code path
  deletes it (deleting siblings would hit another data folder's store); its owner is the installer's removal (question 5) ·
  containment is by TEXT (`Path.GetFullPath`, `Path.IsPathFullyQualified`): a same-user junction at `%LOCALAPPDATA%\Spixi` or
  `…\WebView2` redirects the folder and the wipe (no gain for a same-user attacker at one integrity level; with Spixi run
  elevated a medium-integrity junction redirects the elevated writes and the wipe — the class is legacy, the data folder is
  user-writable too; .NET's recursive delete removes a junction or symlink as a link and does not descend into it) · the `.tmp` write of the id follows a planted link (it needs write
  access to the data folder, which holds the wallet) · no write probe: a folder that exists but is not writable lets the set-up
  succeed and WebView2 fail later (what WebView2 shows then: not proven; W-11 is the nearest row) · a power loss right after
  the first write can leave an empty id file → a new id at the next start · with no local app data folder the id file is still
  written before the set-up fails (harmless) · a sync client's handle on the new `.tmp` (or a foreign handle with write access on the id file itself) in a synced
  Documents can fail the replacing move (or the read) (`folder=failed`, retried at the next start; not proven, the walk on a synced Documents shows it) · the
  launch window's "not reachable today" rests on WinUI reading the variable inside the `Source` setter (MAUI's half is
  proven, WinUI's is not in any source here).
