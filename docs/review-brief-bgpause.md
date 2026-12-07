# Review brief — bgpause (#2361–#2375)

Work order for the #46 adversarial loop (`docs/process.md`). Written BEFORE round 1. The verdict goes into § 5.

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| 1 — the network pause (the ONE risky thing, #1972 (3)) | Android only, behind its own switch `NetPauseFlags.Pause` (`flagNetPause`, **default OFF**, ON only by its Developer row with Developer mode on). 10 s (`NetPauseRules.WaitMs`) after the activity's `OnPause` — or after a process start with no activity (a push) — with no call set up or active and no file transfer active: both presence-request gates of `CoreConfig` saved and set to `int.MaxValue`, then `NetworkClientManager.pause()` and `StreamClientManager.pause()`. Each 10 s while paused: a socket that came back is paused again (the sweep); a call or a transfer found while paused undoes the pause. `OnResume`: FIRST the thaw rule (due but not run → pause, then undo), THEN the undo (both managers, both gates, each step in its own try), then the old calls in their old order. Not `NetworkUtils.isolate()`, no processor stop, the bodies of `Node.pause/resume/stop` unchanged, no Core line. | NEW `Spixi/Utils/NetPauseRules.cs` (the rules + the driver over `INetPauseEffects`, pure), NEW `Spixi/Platforms/Android/NetPauseAndroid.cs` (the effects: `SystemClock.ElapsedRealtime`, ONE `System.Threading.Timer`, the VoIP read, the transfer read, the four Core calls, the two gates, the dev log), `Spixi/MauiProgram.cs` (four guarded lines: `OnCreate`, `OnResume`, `OnPause`, a new `OnApplicationCreate`), `Spixi/Data/TransferManager.cs` (one field, one stamp in `sendFileData`, `lastTransferActivity()`), `Spixi/Utils/SpixiFlags.cs` (block `NetPauseFlags`) | #2361, #2363, #2364 |
| 1 — its Developer row | Row `netpause` in `SwitchRowRules.Rows`; `DevPage` reads the positions with `Get(k, NetPauseFlags.rowAbsent(k))` (our key absent = 0: the default is OFF); `dev.html` takes the second argument of `setFlagsDevSafety` only with exactly `SWITCH_ROWS.length` values (it took exactly six) | `Spixi/Utils/SwitchRowRules.cs`, `Spixi/Pages/Dev/DevPage.xaml.cs` (`:429` in place, two comments), `src/shells/dev.html` + built | #2362 |
| 2 — the honest note for push off (no switch) | On Android the "off" note of "Instant delivery via OneSignal" is the `notifPushProviderOffIos` text ("… New messages appear when you open Spixi. …"); the key `notifPushProviderOffAndroid` retires (sources, built locales, 13 drafts by hand: `build-locales` never prunes a draft) | `src/components/settings-screens.js`, `src/strings/**`, `src/demo/**`, the built bundle and shells; three inline rows of `scripts/smoke-test.mjs` (#708 / #712) re-based | #2365 |
| tests | pins `scripts/pins-bgpause/a-cs` (source text of the hooks, the switch-OFF path by hash, the forbidden calls, the compile guard, the dev fence, the transfer read, the switch block, the Developer row), `b-note` (the BUILT settings shell); csh `NetPauseTests` (18) + `SwitchRowTests` (re-based to seven rows); break runners `pins-bgpause/breaks-a.mjs` (with a `csh` kind for the driver), `breaks-b.mjs`; the re-based pins of § 2 | `scripts/pins-bgpause/**`, `scripts/csh/**` | #2366 |

Not built, and why: lever 7 (one sector-node request per resume, #2341 (3): counted by the walk), the keyless send loop (#2341 (4): v1.0.x), any Core change (the three asks go into P140 / `core-asks.md`), a foreground service / wake lock / permission (out of scope), iOS / Mac / Windows behaviour (Android only, #2337 (4)).

## 2 · How to run
- Tree: `/home/claude/spixi` = `work/bgpause` on base `redesign/frontend` @ `5b12266b` (= the merge of pull request 40) · range `5b12266b..HEAD` (round 1: the committed tree named in § 5).
- Ixian-Core (read-only, for the reader of the pause code): `/home/claude/Ixian-Core` @ `097341a`.
- Pipeline: FULL; both `--check` gates ✓.
- Pins: `node scripts/run-pins.mjs pins-bgpause/a-cs pins-bgpause/b-note` + the re-based modules (§ 5 lists them); the breaks by hand: `node scripts/pins-bgpause/breaks-a.mjs`, `node scripts/pins-bgpause/breaks-b.mjs`; csh `node scripts/run-csh.mjs`.
- Known failures: none (`smoke test CLEAN`, #2192).
- The contract: `docs/contract-bgpause.md` (§ 0 the verified mechanism incl. the MAUI order of `App.OnResume` vs. the activity handler; § 3 the interfaces I-1 … I-7).
- The design source: option B of `claude/samsung-background-research-2026-12-06.md` (a project doc; its findings M1–M4 are in the contract § 0 and the packet P140).

## 3 · Readers (fresh, read-only; by #1606 and the prompt)
| Reader | Model | Scope (files) | Focus |
|---|---|---|---|
| S — security-only pass | Claude Fable 5.2 | the whole diff | the gate lens: no new fetch, sink, verb name, push name, `spixi.*` key, WebView setting; the log lines (dev fence, fixed words, no address / message data); the Developer row (stored only in dev mode; a store build cannot turn the pause ON without Developer mode); the note text (claims rules; does it promise what the code does not do?); anything that could leak, drop or expose a message |
| E — the pause code and its resume path (where an error costs most: a pause that nothing resumes = "no network", #545; a message lost at the pause) | Claude Fable 5.2 | `NetPauseRules.cs`, `NetPauseAndroid.cs`, the `MauiProgram.cs` hooks, `TransferManager.lastTransferActivity` + the stamp, `NetPauseFlags`; Core read-only (`NetworkClientManagerBase.cs`, `StreamClientManager.cs`, `NetworkClientManager.cs`, `CoreConfig.cs`, `CoreStreamProcessor.cs` `fetchFriendsPresence`, `PendingMessageProcessor.cs`); the MAUI order (contract § 0) | can any sequence of lifecycle events, timer fires, throws, a frozen process, a push start, an activity destroyed / recreated, `App.Shutdown` / `EnsureNodeRunning` / `connectToNetwork` leave the managers paused or a gate at `int.MaxValue` while the app is in front? the thread safety (ONE lock; Core calls under it; the timer thread vs. the main thread); the clock; a message queued at the pause, a receipt of a push fetch, a call ring, a transfer — dropped or only delayed? the switch-OFF path word for word; ⚠ UNCOMPILED APIs (`OnApplicationCreate`, `Timer`, `SystemClock`, LINQ / `Interlocked.Read` in `TransferManager`) |
| P — the proofs | Claude Opus | `scripts/pins-bgpause/**`, `scripts/csh/NetPauseTests.cs`, `scripts/csh/SwitchRowTests.cs`, every re-based pin and breaks runner, the three re-based inline rows of `scripts/smoke-test.mjs` | does each pin / test fail when the behaviour breaks (each break red for exactly its reason)? are the re-bases honest (the rule unchanged, each hash after a look at the diff)? the stated limits of the source-text rows (#1735) |
| N — item 2 and the Developer row | Claude Opus | `src/components/settings-screens.js`, the strings and drafts, `src/shells/dev.html`, `DevPage.xaml.cs`, `SwitchRowRules.cs`, the built shells / bundle | the note on every platform, the retired key gone from every built and generated file; the row, its label, its polarity and default, the length-checked parse (an older exe's six values, a newer exe's eight); stale comments |
| D — records | Claude Opus | `docs/contract-bgpause.md`, P140, `core-asks.md` row, the gate section, DECISIONS #2361–#2368, lessons L384–L386, `docs/walk-bgpause.md`, the handoff, the status-log entry, `CLAUDE.md` "Where we are now" | the docs say what the code does (file:line); no claim the pins do not prove; the walk cards against the final code (log words, `am kill` not force-stop for BG-10, `adb -d`, Ctrl+F5, "wait 5 seconds", the 4-minute log buffer, no placeholder, no install on the Motorola) |

## 4 · Non-negotiables and accepted dials
- Must hold: the PARAMOUNT isolation invariant · C# touches no risky parts · no new verb name, push name or `spixi.*` key ·
  own switch, old path = the fallback (#1312 / #1478) · R6: `Node.cs` and `App.xaml.cs` get no line · no Core line · no
  `NetworkUtils.isolate()`, no processor stop · the log lines in the dev fence.
- Accepted (do not re-open): #2335 (3) build it before the launch · #2337 (4) Android only, the default OFF until a measure ·
  #2341 (1) N = 10 s · (2) the pause for every user + the iPhone text on Android · (3) lever 7 not in the batch · (4) the keyless send
  loop is v1.0.x · option B of the research (two client managers, the gates held, the sweep, the thaw rule, the push-started node,
  two holds).

## 5 · Verdict
(written after each round)
