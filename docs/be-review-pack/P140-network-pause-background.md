# P140 · THE NETWORK PAUSES 10 S AFTER THE ANDROID APP LEAVES THE SCREEN (batch bgpause; switch `NetPauseFlags.Pause`, default OFF)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM — the send path: while paused, Spixi holds no socket, so a message, a receipt or a call ring in the background travels only by push (or waits for the reopen); no message is dropped | none | none (one Developer row in the existing `ixian:devflash:<name>:<0\|1>` family and the existing second argument of `window.setFlagsDevSafety`) | `NetPauseFlags.Pause` (`flagNetPause`), **default OFF**; ON only by its Developer row with Developer mode on; Android only | 10 min |

**Look here first:** `Spixi/Utils/NetPauseRules.cs` (`NetPauseDriver`: `onBackground`, `onTimer`, `onResume`, the pause and the undo) ·
`Spixi/Platforms/Android/NetPauseAndroid.cs` (the four Core calls, the two presence gates, the clock, the timer) · `Spixi/MauiProgram.cs`
(the four guarded lines in the Android lifecycle: `OnCreate`, `OnResume`, `OnPause`, `OnApplicationCreate`).

**DECISIONS:** #2361–#2368 (this batch) · rulings #2335 (3), #2337 (4), #2341 (quoted in the prompt; not in the repo) · #1312 / #1478 (own
switch, old path = the fallback) · #1972 (3) (one risky thing per batch) · #545 (a pause that nothing resumes = "no network").
Design source: option B of the research `claude/samsung-background-research-2026-12-06.md` (project doc) with its findings M1–M4.

## What changes for your network code, seen from outside
Nothing in Ixian-Core changes. With the switch ON, Spixi calls four existing public members and writes two existing public statics,
from a timer:
| Member | When | Why |
|---|---|---|
| `NetworkClientManager.pause()` · `StreamClientManager.pause()` (`Network/NetworkClientManager.cs:69-72`, `Network/StreamClientManager.cs:64-67`) | 10 s after the activity's `OnPause` (or after a process start with no activity), when no call is set up or active and no file transfer runs; again each 10 s while paused if any client is connected (the sweep) | `paused = true` + `isolate()`: no socket, the reconnect loops idle (`NetworkClientManagerBase.cs:126`) |
| `NetworkClientManager.resume()` · `StreamClientManager.resume()` (`:74-77`, `:69-72`) | first thing in the activity's `OnResume` (after memlean's `BackgroundMemory.onResume()`); also when a call or a transfer starts while paused | `paused = false`; the existing `wakeReconnectLoop()` ×2 + `forceSendKeepAlive` follow in their old order |
| `CoreConfig.requestPresenceTimeout` / `requestPresenceForcedTimeout` (`Meta/CoreConfig.cs:224-225`) | set to `int.MaxValue` at the pause (the values before are saved once); put back at the undo | while paused, `fetchFriendsPresence` (`Streaming/CoreStreamProcessor.cs:2997`, `:3002`) returns at its gate, so the pending-message loop and a receipt do not call `connectTo` (finding M1 of the research). Holds while Unix time < 2^31 (2038) |
**Not used, on purpose:** `NetworkUtils.isolate()` (it also restarts `NetworkServer` with a 1 s sleep and leaves a listening socket,
`Network/NetworkServer.cs:140-144`, `:189-196`); `resumeNetworkOperations()`; a stop or start of the pending-message processor (a
`sendMessage` while stopped drops the message, `Streaming/PendingMessageProcessor.cs:264-271`); `Node.stop()` (the bodies of
`Node.pause()` / `resume()` / `stop()` are unchanged).

## The rules (the pure file, executed by the C# harness: `scripts/csh/NetPauseTests.cs`)
- The pause runs only 10 s (`NetPauseRules.WaitMs`, ONE constant) after the app left the screen, with the app still in the background,
  no call set up or active (`VoIPManager.currentCallInitiated != 0 || currentCallStartedTime > 0`) and no file transfer active (a
  packet within 30 s: `TransferManager.lastTransferActivity()`; an outgoing transfer is stamped in `sendFileData`, one line).
- A hold found while paused undoes the pause (a call that rings by push, a transfer the user started from a notification).
- The thaw rule: at `OnResume`, if the time in the background is over 10 s and the pause did not run (the process was frozen first),
  the pause runs FIRST and the undo right after, so nothing reconnects on top of dead sockets.
- The undo runs on every `OnResume` when a pause was attempted or a gate is held — both managers and both gates, each step in its own
  try, also when a step of the pause failed. No public method of the driver throws.
- The clock: `Android.OS.SystemClock.ElapsedRealtime()` (CLOCK_BOOTTIME: it counts deep sleep and a frozen process). The timer is
  ONE `System.Threading.Timer`; while the phone sleeps it does not fire, and the clock decides at the next fire.
- A node that a push started with no activity: `OnApplicationCreate` (MAUI raises it after our `App` was built, `MauiApplication.OnCreate`)
  arms the same timer; an activity's `OnCreate` cancels it (a normal start). No `Node.cs` or `App.xaml.cs` line.

## The send path, case by case (no case drops a message; a delay until the reopen is the accepted cost)
| Case | What happens | The line that decides |
|---|---|---|
| A message queued at the moment of the pause | it stays in Core's pending queue (no processor stop); for an offline contact the next pass hands it to the push server over HTTP; for a contact still marked online it waits for the reopen (the gates hold `connectTo`) | `Streaming/PendingMessageProcessor.cs:232-236` (offline filter), `:481-498` (push); our gates `CoreConfig.cs:224-225` |
| A message typed after the pause | cannot happen while paused: typing needs the activity in front, and its `OnResume` undoes the pause first | `MauiProgram.cs` `OnResume` (our line before every other) |
| The receipt of a message that a push wake fetched | the fetch is HTTP (`OfflinePushMessages`); the receipt goes through `sendMessage` → for a contact marked online with a relay `connectTo` at once, else a forced presence fetch — held by the gate; a socket that `connectTo` opens anyway is closed by the next sweep (≤ 10 s) | `Streaming/CoreStreamProcessor.cs:139-152`; the sweep in `NetPauseDriver.onTimer` |
| A call offer during the pause | it needs push (as today after a freeze); the ring sets `currentCallInitiated`, the next tick (≤ 10 s) undoes the pause | `VoIPManager.cs:180`; `NetPauseRules.step` → `Unpause` |
| A call in progress | held: no pause | `NetPauseRules.step` → `Hold` |
| A file transfer | held while a packet moved in the last 30 s; a stalled transfer is paused and resumes at the reopen (`TransferManager.onUpdate` re-requests after 60 s) | `TransferManager.lastTransferActivity()`, `NetPauseRules.transferRuns` |
| The user with push off | nothing arrives until the reopen (the main loop that polls the mailbox is already paused by `Node.pause()`); the settings note says so (item 2) | `src/components/settings-screens.js` (the "off" note) |

## Three backend asks that would make it clean (`core-asks.md` rows NETPAUSE-1 … 3)
1. `connectTo` honours the managers' `paused` flag (`Network/NetworkClientManagerBase.cs:294-420`) — today our gates and the sweep
   cover it after the fact.
2. A back-off in the reconnect loop and a reset of `totalReconnects` (`:120-156`, `:678-736`; `NetworkClient.cs:97-98`).
3. A monotonic clock (or a ping before the verdict) for the 10-second "no data" rule (`Network/NetworkRemoteEndpoint.cs:459-464`):
   after any freeze longer than 10 s nearly every working socket is dropped at the thaw.

## Limits (recorded, not hidden)
- MAUI raises `App.OnResume` (Window.Resumed, at the activity's `OnRestart`) BEFORE the activity's `OnResume` handler of
  `MauiProgram.cs`. On a thaw where the pause did not run, `App.OnResume` wakes the two reconnect loops a few milliseconds before our
  thaw rule pauses them; a connect that starts in that window can finish after the isolate (one extra connection, no harm). The
  clean place would be `App.OnResume` itself (`App.xaml.cs` is over 1,500 lines: R6).
- The sweep reads `getConnectedClients()` of both managers every 10 s while paused (two short locks and two small arrays); a client
  that is still connecting is seen at the next tick.
- Core's own idle polling (storage, queues, logging, TIV, keep-alive) keeps running in an unfrozen process (lever 9 of the battery
  research: Core).
- Android only (#2337 (4)): `NetPauseAndroid.cs` is under `Platforms/Android/` (the MAUI SDK compiles it for `net10.0-android` only)
  and every hook sits inside `#if ANDROID`. On Windows, the Mac and the iPhone the Developer row shows but nothing reads the switch.

## Developer surface
The row `netpause` → `flagNetPause` in `SwitchRowRules.Rows` (P137's table); the Developer page reads this key with absent = 0 (the
switch's default is OFF: `NetPauseFlags.rowAbsent`); `dev.html` takes the positions argument when it has exactly as many values as
rows. A stored 1 acts only in Developer mode (a user who leaves Developer mode gets the default). One state line
`[FLAGS] netpause pause=<0|1>` (Android, once per start); dev-build lines `[BGPAUSE] pause|resume|hold|sweep|thaw why=<word>
[bg=<s>]` inside `#if SPIXI_DEV_COEXIST` (fixed words and whole seconds).

## ONE question for you
Is a pause of the two client managers from a timer (with the presence gates held) safe against the internals you know — for
example a `connectTo` in flight when `isolate()` runs, or a `pause()` while `start()` of a manager runs? If one of the three asks
above is cheap for you, which?
