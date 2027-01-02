# Probe census at the freeze prep — `b812b7a2` (2026-11-29)

Session `freezeprep` (DECISIONS #2193). The counts of the endgame plan § 1b (`claude/endgame-plan-2026-11-28.md`,
measured at `b3e20d04`) re-measured on the base of this batch, `redesign/frontend` @ `b812b7a2` ("Merge pull request #33
from Rexoflex/work/docsb3"), per file, with the same method. No code line changed for the census (Q3 (a) of #2160: no
`[CDPERF]` line changes in this session). What the numbers decide: the interleaved probe lines are stage 2, the two
whole-file probes are stage 1 (track `s1devfiles`) — the checklist rows C-2a … C-2l move to stage 2 by #2193.

## 1 · The commands
The marks and this script left the tree with `final1` (#3711): the commands work on a revision from before it.
```
node scripts/pins-freezeprep/census.mjs --rev b812b7a2          # the tables of § 3 (about 3 s; reads git objects only)
node scripts/pins-freezeprep/census.mjs --rev b812b7a2 --json   # the same + one JSON block with every per-file number
node scripts/pins-freezeprep/census.mjs --rev b3e20d04          # the plan's tree: the same tables (see § 2)
git grep -c '\[CDPERF\]' -- src ; git grep -c '\[P1\]' -- src                # the plan's page-script commands
git grep -l -e '\[<TAG>\]' -- Spixi src ':!Spixi/Resources/Raw' ':!src/demo/spixi.iife.js'   # the checklist's file counts (§ 4)
```
Method (the plan's): app C# = the files `isAppCs` of `scripts/size-lib.mjs` accepts, read from the git tree; `classifyCs`
gives each line's kind and the store flag (false inside `#if SPIXI_DEV_COEXIST / DEBUG / SPIXI_CSH`); only code lines
count; R5 = `probeHits` of `scripts/size-check.mjs` on store-compiled code lines; the page script = the hand-written
`src/` files (`isSrcHandWritten`, the generated bundles left out). Limits: a tree-sitter classifier, not the compiler
(5 parse errors in `Meta/SpixiTransactionInclusionCallbacks.cs`, the known limit; no probe in that file); the tool's
own head comment lists the rest.

## 2 · Summary against the plan
`b812b7a2` and `b3e20d04` give the SAME tables (the 37 commits between them add two app C# files, neither holds a store probe line; `SingleChatPage.ReplyMatch.cs` holds the fenced `[QB2]` developer line):
the probes did not change since the plan was measured.

| Probe | Ships (store build) | Fenced | Plan (`b3e20d04`) | Files |
|---|---:|---:|---|---|
| `[CDPERF]` log lines that write | **15** | 0 | 15 / 0 | `SpixiContentPage.cs` 7 · `SingleChatPage.xaml.cs` 3 · `HomePage.xaml.cs` 3 · `AppNewPage.xaml.cs` 2; + 12 `cdperf(…)` calls and 2 definitions (14 lines) |
| `[P1]` literal | 0 | 3 | 0 / 3 | `P1Perf.cs` 2 (`:32`, `:278`) · `SpixiContentPage.cs` 1 (`:579`) — the plan said "`P1Perf.cs` only" |
| `P1Perf` in store code lines | **194** in 16 files | 3 call lines | 194 in 16 | = 193 member-access call lines in 15 files + the `class P1Perf` line; raw grep 211 lines in 21 files outside `P1Perf.cs` (213 in 22 with it) |
| every R5 probe line | **380** in 40 files | 9 | 380 in 40 | `SpixiContentPage.cs` 92 · chat page 49 · Home 48 · `App.xaml.cs` 36 · `LockPage.xaml.cs` 16 · `MainActivity.cs` 13 · Android `SPushService.cs` 13 · … |
| whole file `PushFetchProbe.cs` | 215 code | 0 | 215 | callers: 10 code lines in 4 files (raw grep 11) |
| whole file `SLockDiag.cs` | 80 code | 0 | 80 | callers: 44 code lines in 4 files (raw grep 45) |
| whole file `P1Perf.cs` | 97 store code | 316 of 413 code | 316 of 413 | the stub heads the 194 lines need |
| page script `[CDPERF]` | 31 lines | — | 31 | `chat.html` 24 · `settings.html` 5 · `home.html` 1 · `settings-app.js` 1 (+ 1 in the generated `spixi.iife.js`) |
| page script `[P1]` | 30 lines in 10 files | — | 10 files | every export a no-op unless `<html data-p1>` (dev builds only, `src/components/p1.js:1-5`); + 18 in the generated bundle |

Where the plan's words differ from the count (the numbers hold): (1) "`P1Perf.*` calls 194" counts the code lines that
NAME `P1Perf`, which includes its class declaration — the member-access calls are 193 in 15 files; (2) the 3 fenced
`[P1]` literals are 2 in `P1Perf.cs` and 1 in `SpixiContentPage.cs`, not "`P1Perf.cs` only"; (3) the callers "11 in 4"
(PushFetchProbe) and "45 in 4" (SLockDiag) are raw grep lines (comments included); by code lines they are 10 and 44.

## 3 · The tables (the tool's output at `b812b7a2`, unedited)
### The tool output — rev `b812b7a2` (b812b7a2), 248 app C# files

Plan column = the endgame plan § 1b at `b3e20d04` (`-` = the plan gives none for that row).

Parse errors in 1 file(s): Meta/SpixiTransactionInclusionCallbacks.cs 5

#### 1. [CDPERF] in app C#
| file | writes unfenced | plan | writes fenced | cdperf( calls | cdperf defs |
|---|---:|---:|---:|---:|---:|
| Utils/SpixiContentPage.cs | 7 | 7 | 0 | 0 | 0 |
| Pages/Chat/SingleChatPage.xaml.cs | 3 | 3 | 0 | 10 | 1 |
| Pages/Home/HomePage.xaml.cs | 3 | 3 | 0 | 0 | 0 |
| Pages/MiniApps/AppNewPage.xaml.cs | 2 | 2 | 0 | 2 | 1 |
| **total** | 15 | 15 | 0 | 12 | 2 |
| plan total | 15 |  | 0 | 12 | 2 (calls+defs = 14 lines) |

calls + definitions = 14 lines (plan 14).

#### 2. [P1] literal in app C# code lines
| file | unfenced | fenced | plan fenced |
|---|---:|---:|---:|
| Utils/P1Perf.cs | 0 | 2 | 3 |
| Utils/SpixiContentPage.cs | 0 | 1 | - |
| **total** | 0 | 3 | 3 |
| plan total (unfenced) | 0 |  |  |

#### 3. `P1Perf.` call lines (code lines, member access)
| file | store code call lines (P1Perf.x) | plan | store code lines naming P1Perf | fenced code call lines | raw git grep -c |
|---|---:|---:|---:|---:|---:|
| Utils/SpixiContentPage.cs | 65 | 65 | 65 | 2 | 70 |
| Pages/Chat/SingleChatPage.xaml.cs | 37 | 37 | 37 | 0 | 39 |
| Pages/Home/HomePage.xaml.cs | 34 | 34 | 34 | 0 | 34 |
| App.xaml.cs | 13 | 13 | 13 | 0 | 13 |
| Platforms/Android/MainActivity.cs | 11 | 11 | 11 | 0 | 11 |
| Utils/PushFetchProbe.cs | 7 | - | 7 | 0 | 9 |
| Platforms/Android/WebViewRenderer.cs | 6 | - | 6 | 1 | 7 |
| Network/StreamProcessor.cs | 5 | - | 5 | 0 | 5 |
| Platforms/Android/MainApplication.cs | 4 | - | 4 | 0 | 4 |
| MauiProgram.cs | 2 | - | 2 | 0 | 2 |
| Meta/Node.cs | 2 | - | 2 | 0 | 2 |
| Network/SpixiPendingMessageProcessor.cs | 2 | - | 2 | 0 | 2 |
| Platforms/Android/SPushService.cs | 2 | - | 2 | 0 | 2 |
| Platforms/iOS/SPushService.cs | 2 | - | 2 | 0 | 2 |
| Utils/CoreMessageWriter.cs | 1 | - | 1 | 0 | 1 |

(7 more files; --json has all)

**total**: store code call lines 193 in 15 files; store code lines naming P1Perf 194 in 16 files (the plan's 194 in 16 = this one, class declaration line of P1Perf.cs included; plan 194 in 16); fenced code call lines 3; raw grep 213 lines in 22 files; without the class's own file 211 in 21 files (plan 211 in 21).

#### 4. R5 probe lines (store-compiled code lines with probeHits > 0)
| file | store probe lines | plan | fenced probe lines (not R5) |
|---|---:|---:|---:|
| Utils/SpixiContentPage.cs | 92 | 92 | 3 |
| Pages/Chat/SingleChatPage.xaml.cs | 49 | 49 | 0 |
| Pages/Home/HomePage.xaml.cs | 48 | 48 | 0 |
| App.xaml.cs | 36 | 36 | 0 |
| Pages/Launch/LockPage.xaml.cs | 16 | 16 | 0 |
| Platforms/Android/MainActivity.cs | 13 | - | 0 |
| Platforms/Android/SPushService.cs | 13 | - | 0 |
| Network/StreamProcessor.cs | 12 | - | 0 |
| Platforms/iOS/SPushService.cs | 11 | - | 0 |
| Meta/WalletPassStore.cs | 8 | - | 0 |
| Utils/PushFetchProbe.cs | 8 | - | 0 |
| Meta/Node.cs | 7 | - | 0 |
| Pages/Contacts/ContactDetails.xaml.cs | 6 | - | 0 |
| Platforms/Android/WebViewRenderer.cs | 6 | - | 1 |
| Platforms/MacCatalyst/SPushService.cs | 6 | - | 0 |

(25 more files; --json has all)

**total**: 380 lines in 40 files (plan 380 in 40); fenced probe lines 9. Note: R5 also reads the vendored RocksDbSharp folder, which holds 0 store probe lines (not in the total).

#### 5. Whole-file probes
| file (real path) | lines | code lines | fenced code lines | store code lines | plan code | plan fenced |
|---|---:|---:|---:|---:|---:|---:|
| Spixi/Utils/PushFetchProbe.cs | 263 | 215 | 0 | 215 | 215 | - |
| Spixi/Meta/SLockDiag.cs | 149 | 80 | 0 | 80 | 80 | - |
| Spixi/Utils/P1Perf.cs | 482 | 413 | 316 | 97 | 413 | 316 |

Callers in OTHER app C# files (code lines that name the class; strings and comments blanked) vs the raw grep:
| class / file | store code / all code | raw grep lines | plan |
|---|---:|---:|---:|
| **PushFetchProbe** | store code 10 / all code 10 in 4 files | raw grep 11 in 4 files | plan 11 in 4 files |
| &nbsp;&nbsp;Meta/Node.cs | 3 / 3 | 4 |  |
| &nbsp;&nbsp;Network/StreamProcessor.cs | 3 / 3 | 3 |  |
| &nbsp;&nbsp;Platforms/Android/SPushService.cs | 2 / 2 | 2 |  |
| &nbsp;&nbsp;Platforms/iOS/SPushService.cs | 2 / 2 | 2 |  |
| **SLockDiag** | store code 44 / all code 44 in 4 files | raw grep 45 in 4 files | plan 45 in 4 files |
| &nbsp;&nbsp;App.xaml.cs | 22 / 22 | 23 |  |
| &nbsp;&nbsp;Pages/Launch/LockPage.xaml.cs | 16 / 16 | 16 |  |
| &nbsp;&nbsp;Utils/SpixiContentPage.cs | 5 / 5 | 5 |  |
| &nbsp;&nbsp;Platforms/Android/MainActivity.cs | 1 / 1 | 1 |  |
| **P1Perf** | store code 193 / all code 196 in 15 files | raw grep 211 in 21 files | plan 211 in 21 files |
| &nbsp;&nbsp;Utils/SpixiContentPage.cs | 65 / 67 | 70 |  |
| &nbsp;&nbsp;Pages/Chat/SingleChatPage.xaml.cs | 37 / 37 | 39 |  |
| &nbsp;&nbsp;Pages/Home/HomePage.xaml.cs | 34 / 34 | 34 |  |
| &nbsp;&nbsp;App.xaml.cs | 13 / 13 | 13 |  |
| &nbsp;&nbsp;Platforms/Android/MainActivity.cs | 11 / 11 | 11 |  |
| &nbsp;&nbsp;Platforms/Android/WebViewRenderer.cs | 6 / 7 | 7 |  |
| &nbsp;&nbsp;Utils/PushFetchProbe.cs | 7 / 7 | 9 |  |
| &nbsp;&nbsp;Network/StreamProcessor.cs | 5 / 5 | 5 |  |
| &nbsp;&nbsp;Platforms/Android/MainApplication.cs | 4 / 4 | 4 |  |
| &nbsp;&nbsp;MauiProgram.cs | 2 / 2 | 2 |  |
| &nbsp;&nbsp;Meta/Node.cs | 2 / 2 | 2 |  |
| &nbsp;&nbsp;Network/SpixiPendingMessageProcessor.cs | 2 / 2 | 2 |  |
| &nbsp;&nbsp;Platforms/Android/SPushService.cs | 2 / 2 | 2 |  |
| &nbsp;&nbsp;Platforms/iOS/SPushService.cs | 2 / 2 | 2 |  |
| &nbsp;&nbsp;Utils/CoreMessageWriter.cs | 1 / 1 | 1 |  |
| &nbsp;&nbsp;Utils/ColdStartRules.cs | 0 / 0 | 2 |  |
| &nbsp;&nbsp;Utils/PhotoOpenRules.cs | 0 / 0 | 2 |  |
| &nbsp;&nbsp;Utils/PhotoRules.cs | 0 / 0 | 1 |  |
| &nbsp;&nbsp;Utils/S11AppsRules.cs | 0 / 0 | 1 |  |
| &nbsp;&nbsp;Utils/S11ChatRules.cs | 0 / 0 | 1 |  |
| &nbsp;&nbsp;Utils/S15MediaRules.cs | 0 / 0 | 1 |  |

(Raw grep here = lines naming the class in the OTHER files, `git grep -c`, comments included; the class's own file is left out. The plan's "P1Perf 211 lines in 21 files" matches that.)

#### 6. Page script (hand-written src; lines holding the tag, comments included)
[CDPERF]:
| file | hand-written lines | plan | git grep -c src |
|---|---:|---:|---:|
| src/shells/chat.html | 24 | 24 | 24 |
| src/shells/settings.html | 5 | 5 | 5 |
| src/components/settings-app.js | 1 | 1 | 1 |
| src/shells/home.html | 1 | 1 | 1 |
| src/demo/spixi.iife.js | 0 | - | 1 |
| **total** | 31 | 31 | 32 |

[P1]:
| file | hand-written lines | plan | git grep -c src |
|---|---:|---:|---:|
| src/components/overlay.js | 5 | 5 | 5 |
| src/shells/chat.html | 5 | 5 | 5 |
| src/components/shared-items.js | 4 | 4 | 4 |
| src/components/media-bubble.js | 3 | 3 | 3 |
| src/components/p1.js | 3 | 3 | 3 |
| src/components/subscreen-slide.js | 3 | 3 | 3 |
| src/bridge/native.js | 2 | 2 | 2 |
| src/components/bottomnav.js | 2 | 2 | 2 |
| src/components/chat-info.js | 2 | 2 | 2 |
| src/components/v1-flags.js | 1 | 1 | 1 |
| src/demo/spixi.iife.js | 0 | - | 18 |
| **total** | 30 | - | 48 |
| files | 10 | 10 | 11 |

(Plan total for [CDPERF] page script: 24 + 5 + 1 + 1 = 31.)

## 4 · The checklist's own tags (`docs/freeze-checklist-v1.md` C-2a … C-2l; files by `git grep -l`, `Spixi/` + `src/`, without `Spixi/Resources/Raw` and the generated demo bundle; the bundle in brackets)
| Row | Tag | Files at `b812b7a2` | At S13 (2026-10-09) |
|---|---|---|---|
| C-2a | `[CDPERF]` | 14 (10 C# + 4 src) [+ bundle 1] | 15 incl. the bundle — unchanged |
| C-2b | `[SCROLL]` | 1 — `src/shells/chat.html` (3 lines) | 1 |
| C-2e | `[EXCERPTDIAG]` | 1 — `HomePage.xaml.cs` (2 lines) | 1 |
| C-2f | `[KBDIAG]` · `[M5]` | 1 — `message-menu.js` [+ bundle] · 3 — `ContactNewPage.xaml.cs`, `MacCatalyst/AppDelegate.cs`, `message-menu.js` [+ bundle] | 2 · 4 incl. the bundle — unchanged |
| C-2g | `[M6]` | 2 — `SpixiContentPage.cs`, `src/styles/base.css` | 2 |
| C-2h | `[CALLSWAP]` | 1 — `CallPage.xaml.cs` (6 lines) | 1 |
| C-2j | `[LOCKDIAG]` · `SPIXI_DEV_COEXIST` | 2 — `SLockDiag.cs`, Android `SPlatformUtils.cs` · 18 C# files + `Spixi.csproj` + 4 src (+ the demo bundle, 2 lines) | 2 · 12 C# |
| C-2k | the other tags | NOTIFDIAG 8 · RESTOREDIAG 4 [+1] · CRASHDIAG 4 · DEVSEED 3 · L14 3 · WEBVIEW 3 · NICK 3 · KBTRAY 2 · DIVIDER 2 · WALLETDIAG 2 · SCANDIAG 2 · PRESENCE 2 · APNSDIAG 1 · MEMDIAG 1 · WV2 1 · SPEAKER 1 · CALLPAINT 1 | the same |
| C-2l | `[P1]` | 29 (19 C# + 10 src) [+ bundle 18 lines] | 27 (17 C#) |

Not one tag fell since S13; `[P1]` and the dev symbol grew (cold start, photo, file rows, history, the push fetch probe).
`SPIXI_DEV_COEXIST` is not a probe: the store-release gate (O-35, `Spixi/Spixi.csproj:428-432`) refuses it in a store build.
