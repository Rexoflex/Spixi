# Agent contract — bgpause

File name: `docs/contract-bgpause.md`. Written by the lead (Claude Opus) before any agent started (`docs/orchestration.md` § 4).
Scope: rulings #2335 (3), #2337 (4), #2341 (quoted in the prompt `claude/session-bgpause-prompt.md`, not in the repo) and the
train-5 addendum (`claude/session-train5-builds-addendum.md`, it wins). Mission Control item `n-20261206-battery-wake-reconnect`.
TWO items: 1 (the pause — the ONE risky thing, #1972 (3)) and 2 (the honest note for push off; page text only, no switch).
The design source is option B of `claude/samsung-background-research-2026-12-06.md` (with its findings M1–M4).

## 0 · Mechanism (read in the tree at `5b12266b` and Ixian-Core `097341a`; every premise of the prompt verified, #215)
| Premise | Where | Holds |
|---|---|---|
| Android `OnResume` / `OnPause` handlers; `OnResume` calls `Node.resume()`, `EnsureNodeRunning()`, both `wakeReconnectLoop()`, `forceSendKeepAlive`; memlean's `BackgroundMemory.onResume()` is the FIRST line of `OnResume`, `BackgroundMemory.onPause()` the LAST of `OnPause` | `Spixi/MauiProgram.cs:117-131`, `:133-141` | yes |
| `Node.pause()` / `Node.resume()` (bodies not changed by this batch) | `Spixi/Meta/Node.cs:816`, `:862` | yes |
| `NetworkClientManager.pause()/resume()` (null-safe `clientManagerBase?.`) · `StreamClientManager.pause()/resume()` (NOT null-safe: a null manager throws) | Core `Network/NetworkClientManager.cs:69-77`, `Network/StreamClientManager.cs:64-72` | yes |
| `paused` (field `:36`, loop gate `:126`, `pause()` = `paused = true` + `isolate()` `:249-253`, `resume()` = `paused = false` `:255-258`); `connectTo` does not read it (`:294-420`) | Core `Network/NetworkClientManagerBase.cs` | yes |
| `requestPresenceTimeout = 30`, `requestPresenceForcedTimeout = 3`, public mutable statics; the only readers are the two gates of `fetchFriendsPresence` (`curTimestamp - friend.requestedPresence < gate` → return), before the sector-node fetch and the `connectTo` fall-back | Core `Meta/CoreConfig.cs:224-225`; `Streaming/CoreStreamProcessor.cs:2997`, `:3002` | yes. With `int.MaxValue` the gate holds while Unix time < 2^31 (until 2038): stated in the packet |
| `NetworkServer.pause()` = `paused = true` + `restartNetworkOperations()` (stop, `Thread.Sleep(1000)`, begin) → the reason `NetworkUtils.isolate()` (`Network/Network.cs:646-651`) is not used | Core `Network/NetworkServer.cs:140-144`, `:189-196` | yes |
| `connectToNetwork()` calls `NetworkUtils.resumeNetworkOperations()` first (heals a pause) | `Spixi/Meta/Node.cs:453-468` | yes — a node start after our pause undoes it; the sweep pauses again |
| MAUI order on Android: `OnRestart` → `Window.Resumed()` → `App.OnResume` (Node.resume + both `wakeReconnectLoop`) runs BEFORE the activity `OnResume` lifecycle handler of `MauiProgram.cs`; `OnStop` → `App.OnSleep` → `Node.pause()` runs AFTER `OnPause`. `MauiApplication.OnCreate` raises `OnApplicationCreate` after the `IApplication` (our `App` ctor: `new Node()`, the wallet, `HomePage.Instance()` → `Node.start`) exists | dotnet/maui `src/Core/src/Hosting/LifecycleEvents/AppHostBuilderExtensions.Android.cs:20-59`, `src/Core/src/Platform/Android/MauiApplication.cs:32-52` (read 2026-12-07, `main`) | yes. Consequence: on a thaw where the pause did not run, `App.OnResume` wakes the reconnect loops a few ms before our thaw rule pauses them; stated as a limit |
| A call is set up or active: `VoIPManager.currentCallInitiated != 0 || currentCallStartedTime > 0` (set at an offer sent `:140` / received `:180`, at the start `:337`; both reset `:575-576`) | `Spixi/VoIP/VoIPManager.cs:24`, `:110` | yes (read only) |
| The transfer lists are private statics; an OUTGOING transfer never stamps `lastTimeStamp` (only `receiveFileData` does, `:762`), and an offer the peer never accepts stays in `outgoingTransfers` until the manager stops | `Spixi/Data/TransferManager.cs:244-245`, `:213-217`, `:545-554`, `:629-640` | yes → the read needs ONE stamp in `sendFileData` (below) |
| The Developer row table `SwitchRowRules.Rows`; DevPage reads the positions with `Get(k, 1)` (absent = 1); dev.html accepts EXACTLY six positions (`/^([01]),…six…$/`) | `Spixi/Utils/SwitchRowRules.cs:13-15`; `Spixi/Pages/Dev/DevPage.xaml.cs:429`; `src/shells/dev.html:443-444` | the table line alone is NOT enough: a seventh row needs the dev.html parse to take `SWITCH_ROWS.length` positions and DevPage to read our key with absent = 0 (default OFF). Both edited in place (no line added); named in the status doc for the train |

## 1 · Base
- Tree: `work/bgpause` @ "Merge pull request #40 from Rexoflex/work/mediagate2" (`5b12266b`) · baseline: `smoke test CLEAN — 8181 pass`
  (0 failures) · CSH 1142 · tools: jsdom 29.1.1 · eslint 10.14.0 · globals 17.14.0 · tree-sitter 0.25.1 · tree-sitter-c-sharp 0.23.5
  (from `npm ci`; never `npm audit fix`) · .NET SDK 10.0.115 · `../Ixian-Core` @ `097341a` (READ-ONLY).
- Must hold for everyone: the PARAMOUNT isolation invariant · C# touches no risky parts · the frozen bridge (#1312, #1478: own switch,
  old path = the fallback; NO new `ixian:` verb name, NO new push name, NO new `spixi.*` key) · the security handover gate (no fetch, no
  sink, no key; the new log lines in the dev fence, fixed words and numbers only) · edit `src/`, never `Spixi/Resources/Raw/html` by hand ·
  no commit, no push, no full smoke, nothing in Ixian-Core · NOT `NetworkUtils.isolate()`, NOT a stop / start of the pending-message
  processor, NOT the bodies of `Node.pause()` / `resume()` / `stop()`, NOT `Spixi/VoIP/**` (read two properties only), NOT
  `SpixiPendingMessageProcessor.cs`, `NetworkProtocol.cs`, `SPushService.cs`, `MainActivity.cs`, the manifest · R2: a comment says what or
  why, never history (no batch or session name — `bgpause` and the log tag word are history markers in a COMMENT; identifiers and
  string literals are fine —, no "round", at most ONE decision number per comment line) · R5: the `[BGPAUSE]` lines inside
  `#if SPIXI_DEV_COEXIST` · R6: `Spixi/Meta/Node.cs` (1,632) and `Spixi/App.xaml.cs` (1,878) get NOT ONE added line (this design edits
  neither).
- Budget (R1, the prompt): app C# code lines **+120**, `src/**` **+10**. Measure with `node scripts/size-count.mjs --base
  origin/redesign/frontend --head <tree>` (it needs a git tree; ask the lead).
- Each agent works in its OWN full copy of the tree at its scratch folder and runs only its own pins and csh. A red timing row: run the
  module alone again before you believe it (L153).

## 2 · Items and ownership (file scopes are disjoint)
| Item | Agent | Model (effort high) | Owns | Reads only | Owes | Scratch |
|---|---|---|---|---|---|---|
| 1-code | builder-1 | Claude Opus (the network lifecycle, the send path) | NEW `Spixi/Utils/NetPauseRules.cs` · NEW `Spixi/Platforms/Android/NetPauseAndroid.cs` · `Spixi/MauiProgram.cs` (the four lines of § 3 I-4 only) · `Spixi/Data/TransferManager.cs` (I-5 only) · `Spixi/Utils/SpixiFlags.cs` (ONE new block `NetPauseFlags` after the last type) · `Spixi/Utils/SwitchRowRules.cs` (I-6: one new line, the `};` moved) · `Spixi/Pages/Dev/DevPage.xaml.cs` (`:429`, edited in place) · `src/shells/dev.html` (I-6: one new row line; `:443-444` edited in place) · NEW `scripts/csh/NetPauseTests.cs` + its `csh.csproj` lines · `scripts/csh/SwitchRowTests.cs` (re-base to seven rows) | Core files of § 0, `VoIPManager.cs`, `Node.cs`, `App.xaml.cs`, `S16PassRules.cs` | § 4 | `/home/claude/agents/w1/` |
| 1-pins | builder-3 (after builder-1) | Claude Sonnet | NEW `scripts/pins-bgpause/a-*.mjs`, `scripts/pins-bgpause/breaks-a.mjs` · the re-base of every existing pin that reads a file of item 1 (named, old → new value, rule unchanged; at least `pins-mediagate2/b-cs`, `b-dev`, `breaks-b.mjs`, `pins-fixb1/g-sparekeep` FLAGSFILE, `pins-memlean/d-flags`) | item 1's files | § 4 | `/home/claude/agents/w3/` |
| 2 | builder-2 | Claude Sonnet | `src/components/settings-screens.js` (the note of the push row only, `:1240-1244`) · NEW `scripts/pins-bgpause/b-note.mjs`, `scripts/pins-bgpause/breaks-b.mjs` · the re-base of pins that read `settings-screens.js` or the strings and break | `scripts/extract-strings.mjs`, `scripts/build-*.mjs`, the strings | § 4 | `/home/claude/agents/w2/` |
The lead owns: the full pipeline and every BUILT file (`src/strings/**`, `src/demo/**`, `Spixi/Resources/Raw/html/**`), the ONE
registration line in `scripts/smoke-test.mjs`, the merge of the two `csh.csproj` / pin re-base sets, every doc (`docs/**`,
`DECISIONS.md`, `CLAUDE.md`, lessons, packet P140, gate rows, the walk sheet).

## 3 · Interfaces (the only way two parts meet)
| Name | Shape | Provider | Consumer |
|---|---|---|---|
| I-1 the rules (pure: `using System;` and `System.Threading` only — no MAUI, no Android, no Core type; the harness compiles it) | `public static class NetPauseRules`: `const int WaitMs = 10_000` (N, the ONE constant) · `const long TransferQuietSeconds = 30` · `const bool DefaultOn = false` · `bool effective(bool devMode, int stored)` (stored −1 = absent: `devMode && stored == 1` → true; `devMode && stored == 0` → false; else `DefaultOn`) · `bool transferRuns(long lastActivity, long now)` = `lastActivity > 0 && now - lastActivity < TransferQuietSeconds` · `NetPauseStep step(bool inBg, long bgMs, bool paused, bool hold, int connected)`: `!inBg` → `None` · `bgMs < WaitMs` → `Wait` · `hold` → `paused ? Unpause : Hold` · `!paused` → `Pause` · `connected > 0` → `Sweep` · else `Idle` · `bool thaw(bool inBg, long bgMs, bool paused)` = `inBg && !paused && bgMs >= WaitMs` (since #2370: `thaw(inBg, bgMs, paused, sinceLastRunMs, hold)` = also no hold and `sinceLastRunMs >= WaitMs + ThawSlackMs`, `ThawSlackMs = 2_000`). `public enum NetPauseStep { None, Wait, Hold, Unpause, Pause, Sweep, Idle }` | builder-1 | driver, tests |
| I-2 the effects | `public interface INetPauseEffects { long nowMs(); void arm(int ms); bool callActive(); bool transferActive(); int connected(); void pauseClients(); void pauseStream(); void resumeClients(); void resumeStream(); int gate(bool forced); void setGate(bool forced, int value); void log(string line); }` — `nowMs` a monotonic clock that also counts deep sleep and a frozen process; `arm(ms)` (re)arms the ONE timer, `ms < 0` = off; `connected` = the sockets of both managers (the sweep's only read) | builder-1 (Android: `NetPauseAndroid`; tests: a fake) | the driver |
| I-3 the driver (same file as I-1; never throws out of a public method; ONE lock) | `public sealed class NetPauseDriver(INetPauseEffects fx)`: `onBackground(string why)` (why ∈ `screen` · `start`): not in background yet → in background, stamp `fx.nowMs()`; arm the remaining time to N · `onActivityCreate()`: in background = false (no undo: `OnResume` follows) — since #2370 / #2371: only for a `start` entry younger than `WaitMs` that has not paused · `onTimer()`: `step(...)` with `hold` = `callActive() || transferActive()` (a throw = hold) → `Wait`: arm the rest · `Hold`: log, arm N · `Unpause`: undo, log, arm N · `Pause`: the pause, log, arm N · `Sweep`: `pauseClients()` + `pauseStream()` again, log, arm N · `Idle`: arm N · `None`: nothing · `onResume()`: FIRST `thaw(...)` → log + the pause; THEN the undo when a pause was attempted or a gate is held; in background = false; arm(−1). **The pause:** `paused = true` FIRST; the gates saved once (only when not held already), then both set to `int.MaxValue`; then `pauseClients()`, `pauseStream()` — each step in its own try. **The undo:** `resumeClients()`, `resumeStream()`, the two gates back when held — each in its own try — then `paused = false`; `held` stays true when a gate restore threw (retried at the next undo, #2370). Read-only `bool Paused`, `bool InBackground` for the tests. **Log** (inside `#if SPIXI_DEV_COEXIST`, ONE private method): `[BGPAUSE] <pause\|resume\|hold\|sweep\|thaw> why=<fixed word>` + optional ` bg=<whole seconds in background>`; words: pause `screen`/`start`/`thaw`, resume `screen`/`call`/`transfer`, hold `call`/`transfer`, sweep `socket`, thaw `late` | builder-1 | `NetPauseAndroid`, tests |
| I-4 the hooks (`Spixi/MauiProgram.cs`, inside the existing `#if ANDROID` block; each ONE line `if (SPIXI.NetPauseFlags.Pause) SPIXI.NetPauseAndroid.Driver.<m>(…);`) | `OnCreate`: after `_shutdownCts?.Cancel();` → `onActivityCreate()` · `OnResume`: right after `SPIXI.BackgroundMemory.onResume();` (before every other line) → `onResume()` · `OnPause`: right before `SPIXI.BackgroundMemory.onPause();` (after `Node.pause();`) → `onBackground("screen")` (since #2370 with `&& !SPIXI.NetPauseAndroid.visible(activity)`) · NEW `android.OnApplicationCreate(app => { if (…) …onBackground("start"); });` (the node that a push started: `OnPause` never runs there; no `Node.cs` / `App.xaml.cs` line) | builder-1 | the walk |
| I-5 the transfer read (`Spixi/Data/TransferManager.cs`) | a private static `long lastSentPacketAt` written with `Volatile.Write(…, Clock.getTimestamp())` in `sendFileData` after the transfer is found (the ONE stamp an outgoing transfer gets) · `public static long lastTransferActivity()`: the newest of `lastSentPacketAt` and `lastTimeStamp` of each incoming transfer that is `!completed && fileStream != null` (under its lock); 0 = none. Clock seconds | builder-1 | `NetPauseAndroid.transferActive` |
| I-6 the switch and its Developer row | `NetPauseFlags` in `SpixiFlags.cs`: `PauseKey = "flagNetPause"` (int pref; absent = OFF) · `bool Pause` (read once per process, at the first use; a throwing store = `DefaultOn`; ONE line `[FLAGS] netpause pause=<0\|1>`) · `int rowAbsent(string key)` = our key → `DefaultOn ? 1 : 0`, else 1 · `SwitchRowRules.Rows` gets `("netpause", NetPauseFlags.PauseKey)` on a NEW line after the `invskipblock` pair · DevPage `:429` → `SwitchRowRules.positionsArg(k => Preferences.Default.Get(k, NetPauseFlags.rowAbsent(k)))` · dev.html: the row `['netpause', 'Android: pause the network 10 s after the app leaves the screen — flagNetPause (default OFF; next start)']` on a NEW line after `invskipblock`; `:443-444` take exactly `SWITCH_ROWS.length` positions of `0`/`1` (anything else → no switch rows). Verb `ixian:devflash:netpause:<0\|1>` (1 = ON = the new path), stored only in dev mode | builder-1 | the walk |
| I-7 the Android effects (`Spixi/Platforms/Android/NetPauseAndroid.cs`; the MAUI SDK compiles `Platforms/Android/**` for `net10.0-android` only; `internal sealed class NetPauseAndroid : INetPauseEffects`, `internal static readonly NetPauseDriver Driver`) | `nowMs` = `Android.OS.SystemClock.ElapsedRealtime()` (CLOCK_BOOTTIME: counts deep sleep and a frozen process) · `arm` = ONE `System.Threading.Timer`, `Change(ms, Infinite)` (`Timeout.Infinite` for ms < 0), callback `Driver.onTimer()` · `callActive` = the I-3 VoIP read · `transferActive` = `NetPauseRules.transferRuns(TransferManager.lastTransferActivity(), Clock.getTimestamp())` · `connected` = `NetworkClientManager.getConnectedClients().Length + StreamClientManager.getConnectedClients().Length` (each in its own try, a throw = 0) · the four Core calls · `gate` / `setGate` = `CoreConfig.requestPresenceForcedTimeout` / `requestPresenceTimeout` · `log` = `Logging.info(line)` inside `#if SPIXI_DEV_COEXIST` | builder-1 | — |

## 4 · What each agent owes and returns
**builder-1:** I-1 … I-7, compact (the R1 budget: about 85 code lines for the two new files, 25 for the rest). csh `NetPauseTests`:
the step table row by row; `thaw`; `effective` (default OFF; dev + 1 → ON; dev + 0 → OFF; not dev + 1 → OFF); `transferRuns`; the
driver over a fake: no pause before N, none in the foreground, the pause after N (gates held, both managers, in that order), a hold
(call; transfer) gives no pause, a hold while paused → the undo, the sweep only when `connected > 0`, the thaw at `onResume` (pause
then undo), `onResume` undoes BOTH managers and BOTH gates also when `pauseStream` threw and when `setGate` threw once, `onResume`
never throws when every effect throws, the gates saved once (a second pause does not save `int.MaxValue`), `onActivityCreate` stops a
later timer pause, the log words (fixed, and `bg=` whole seconds). `SwitchRowTests` re-based to seven rows (+ our row's absent = 0 via
`rowAbsent`). Run `node scripts/run-csh.mjs` in the copy.
**builder-3:** `pins-bgpause/a-cs.mjs` (source text, limits in its head): the hooks of I-4 (each guarded line exactly once, in its place;
the handler bodies with the guarded lines taken out are the BASE bodies — the switch-OFF path, word for word; the `OnResume` order:
our line second, before `Node.resume();` and `wakeReconnectLoop`; the `OnPause` order: ours between `Node.pause();` and
`BackgroundMemory.onPause();`) · no `isolate(`, no `resumeNetworkOperations`, no processor `stop(`/`start(`, no `NetworkServer` in the
two new files and the added lines · every use of `NetPauseAndroid` outside `Platforms/Android/` sits inside `#if ANDROID` · the new
files: the rules file pure, the Android file only under `Platforms/Android/` · the log lines inside `#if SPIXI_DEV_COEXIST` · the
`TransferManager` read and its one stamp · the flag block default OFF (`DefaultOn = false`, absent = −1). Breaks in `breaks-a.mjs` (one
per row, red for exactly its reason; a `csh` kind for the driver rows: a mutation of `NetPauseRules.cs` turns exactly the named
NetPauseTests red). Re-base the existing pins (each named in the return, old → new).
**builder-2:** item 2 (the note: Android shows the `notifPushProviderOffIos` text; `notifPushProviderOffAndroid` no longer used);
`b-note.mjs` on the BUILT settings shell (jsdom, the real component; the "off" note is the same text for `platform` `android` and
`ios`, it contains "New messages appear when you open Spixi"; the "on" note unchanged; no built file holds the retired key) + breaks.
**Every agent returns:** the files it CHANGED (the lead copies back only these) · per pin the command, the green line, the break and its
red line · the size of its change · what it could not prove (⚠ C# UNCOMPILED) · anything outside its scope: a note, not a fix.

## 5 · Integration order and checks (the lead)
1. builder-1 and builder-2 in parallel → copy back → the FULL pipeline (bundle BEFORE shells) → the `--check` gates → csh.
2. builder-3 on that tree → copy back → the ONE registration line for `pins-bgpause` after the `pins-mediagate2` line; grep the smoke for
   the tokens of every edited line (L84).
3. The full smoke (detached; nothing beside it, L153) + CSH + both breaks runners + `size-check` → the #46 loop (Claude Fable 5.2: the
   security-only pass, and the pause code and its resume path = `NetPauseRules.cs`, `NetPauseAndroid.cs`, the `MauiProgram.cs` hooks,
   the `TransferManager` read; Claude Opus: the pins, item 2, the records) → the export → commit, ONE push, read back, compare link.

## 6 · Stage 2 (R4, #1963 (8))
| Switch | Old path (what stage 2 deletes) | Plumbing | Pins |
|---|---|---|---|
| `NetPauseFlags.Pause` (`flagNetPause`) | if the measure makes it ON for good (and the payment guard of #2369 exists): the guard of the four hooks (the switch-OFF path = the handlers without our lines); if the measure kills it: the four hooks, `NetPauseRules.cs`, `NetPauseAndroid.cs`, the `TransferManager` read and stamp | the key, the flag block, the Developer row `netpause` (table line, dev.html row, the `rowAbsent` read) | `pins-bgpause/a-cs` switch-OFF rows; csh `NetPauseTests` `effective` rows |
Item 2 has no switch (the text is true with the pause ON and OFF, #2341 (2)).

## 7 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|
| 1-code | 1 (2026-12-07) | Claude Opus | I-1 … I-7 built; csh 1160 / 0 (+18); +135 app C# code lines (budget +120: the per-step tries, the push-started hook); six existing pins red, all expected re-bases; the `if (!held)` guard is unreachable through the public methods (a note, no break; reachable and broken since the fix of round 1) | builder-3 |
| 2 | 1 (2026-12-07) | Claude Sonnet | the note, the pipeline, the 13 drafts by hand (`build-locales` never prunes a draft), three inline smoke rows re-based (they pinned the old Android text on purpose); `b-note` 3 / 3, `breaks-b` 3 / 3 | — |
| 1-pins | 1 (2026-12-07) | Claude Sonnet | `a-cs` (10 rows), `breaks-a` 42 / 42 (10 of them `csh` mutations); six pins and `pins-mediagate2/breaks-b.mjs` re-based; 98 modules `RESULT pass=840 fail=0` | the full smoke, then the #46 loop |
| 1-code | 2 (2026-12-07, review round 1) | Claude Opus | #2370: the thaw only when late and not held; `onActivityCreate` for a start entry only; the split-screen guard; the gates kept held after a restore that threw; a9 holds the Android file; csh +10 (1170); breaks 68 / 68 | review round 2 |
| 1-code | 3 (2026-12-08, review round 2) | Claude Opus | #2371: a start entry older than `WaitMs` is not cancelled; a9 rejects an explicit interface member; comments; `pins-mediagate2/breaks-b.mjs` s1 / s3 re-planned | review round 3 |
| 1-pins | 4 (2026-12-08, review round 3) | Claude Opus (tests only; the agent ended with the cloud restart before its report, the lead checked and finished its files) | the age boundary of `onActivityCreate` (3 csh tests: `WaitMs` − 1, `WaitMs`, 30 s; breaks k21 / k22); a6 holds the whole `lastTransferActivity()` body (break t5); csh 1174; breaks 73 / 73 | review round 4 |
| 1-pins | 5 (2026-12-08, review round 4) | the lead (Claude Opus; the round-5 reader verified both tests: breaks k23–k25 red alone) | the age counted from the entry after a hold run (test + break k24); a paused entry kept with a clock that throws (test + k25); `<=` break k23; the a6 limit names the base writers; csh 1176; breaks 76 / 76 | review round 5 |
