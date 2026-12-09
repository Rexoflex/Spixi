# P140 · THE NETWORK PAUSES 10 S AFTER THE ANDROID APP LEAVES THE SCREEN (batch bgpause; switch `NetPauseFlags.Pause`, default OFF)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM — the send path: while paused, Spixi holds no socket longer than one sweep (about 10 s), so a message, a receipt or a call ring in the background travels by push, by a socket Core reopens, or waits for the reopen; no message is dropped. ⚠ A PAYMENT confirmed in the first seconds after a return can be built with no relay (an inherited missing guard, wider with the switch ON): the reason the switch stays OFF by default (#2369) | none changed; ⚠ the payment window of #2369 | none (one Developer row in the existing `ixian:devflash:<name>:<0\|1>` family and the existing second argument of `window.setFlagsDevSafety`) | `NetPauseFlags.Pause` (`flagNetPause`), **default OFF**; ON only by its Developer row with Developer mode on; Android only | 10 min |

**Look here first:** `Spixi/Utils/NetPauseRules.cs` (`NetPauseDriver`: `onBackground`, `onTimer`, `onResume`, the pause and the undo) ·
`Spixi/Platforms/Android/NetPauseAndroid.cs` (the four Core calls, the two presence gates, the clock, the timer) · `Spixi/MauiProgram.cs`
(the four guarded lines in the Android lifecycle: `OnCreate`, `OnResume`, `OnPause`, `OnApplicationCreate`).

**DECISIONS:** #2361–#2371 (this batch; #2369 the payment window, #2370 the review-round-1 fixes) · rulings #2335 (3), #2337 (4), #2341 (quoted in the prompt; not in the repo) · #1312 / #1478 (own
switch, old path = the fallback) · #1972 (3) (one risky thing per batch) · #545 (a pause that nothing resumes = "no network").
Design source: option B of the research `claude/samsung-background-research-2026-12-06.md` (project doc) with its findings M1–M4.

## What changes for your network code, seen from outside
Nothing in Ixian-Core changes. With the switch ON, Spixi calls four existing public members and writes two existing public statics,
from a timer:
| Member | When | Why |
|---|---|---|
| `NetworkClientManager.pause()` · `StreamClientManager.pause()` (`Network/NetworkClientManager.cs:69-72`, `Network/StreamClientManager.cs:64-67`) | 10 s after the activity's `OnPause` (or after a process start with no activity), when no call is set up or active and no file transfer runs; again each 10 s while paused if any client is connected (the sweep) | `paused = true` + `isolate()`: no socket, the reconnect loops idle (`NetworkClientManagerBase.cs:126`) |
| `NetworkClientManager.resume()` · `StreamClientManager.resume()` (`:74-77`, `:69-72`) | first thing in the activity's `OnResume` (after memlean's `BackgroundMemory.onResume()`); also when a call or a transfer starts while paused | `paused = false`; the existing `wakeReconnectLoop()` ×2 + `forceSendKeepAlive` follow in their old order |
| `CoreConfig.requestPresenceTimeout` / `requestPresenceForcedTimeout` (`Meta/CoreConfig.cs:224-225`) | set to `int.MaxValue` at the pause (the values before are saved once); put back at the undo | while paused, `fetchFriendsPresence` (`Streaming/CoreStreamProcessor.cs:2997`, `:3002`) returns at its gate, so the PRESENCE path (a contact not marked online) does not call `connectTo` (finding M1 of the research). Not held: the pending loop's and a receipt's DIRECT `connectTo(relay)` for a contact marked online (`PendingMessageProcessor.cs:459`, `CoreStreamProcessor.cs:146-147`; the sweep closes those sockets). Holds while Unix time < 2^31 (2038) |
**Not used, on purpose:** `NetworkUtils.isolate()` (it also restarts `NetworkServer` with a 1 s sleep and leaves a listening socket,
`Network/NetworkServer.cs:140-144`, `:189-196`); `resumeNetworkOperations()`; a stop or start of the pending-message processor (a
`sendMessage` while stopped drops the message, `Streaming/PendingMessageProcessor.cs:264-271`); `Node.stop()` (the bodies of
`Node.pause()` / `resume()` / `stop()` are unchanged).

## The rules (the pure file, executed by the C# harness: `scripts/csh/NetPauseTests.cs`)
- The pause runs only 10 s (`NetPauseRules.WaitMs`, ONE constant) after the app left the screen, with the app still in the background,
  no call set up or active (`VoIPManager.currentCallInitiated != 0 || currentCallStartedTime > 0`) and no file transfer active (a
  packet within 30 s: `TransferManager.lastTransferActivity()`; an outgoing transfer is stamped in `sendFileData`, one line).
- A hold found while paused undoes the pause (a call that rings by push, a transfer the user started from a notification).
- The thaw rule: at `OnResume`, if the time in the background is over 10 s, the pause did not run, no call or transfer holds, and the
  timer was really late (its last run, or the entry, older than 10 s + `ThawSlackMs` 2 s: the process was frozen or the phone slept),
  the pause runs FIRST and the undo right after, so nothing reconnects on top of dead sockets. A return during a hold never isolates.
- The undo runs on every `OnResume` when a pause was attempted or a gate is held — both managers and both gates, each step in its own
  try, also when a step of the pause failed. No public method of the driver throws.
- The clock: `Android.OS.SystemClock.ElapsedRealtime()` (CLOCK_BOOTTIME: it counts deep sleep and a frozen process). The timer is
  ONE `System.Threading.Timer`; while the phone sleeps it does not fire, and the clock decides at the next fire.
- A node that a push started with no activity: `OnApplicationCreate` (MAUI raises it after our `App` was built, `MauiApplication.OnCreate`)
  arms the same timer; an activity's `OnCreate` cancels that `start` entry only while it is younger than 10 s and not paused (a
  normal start); an overdue one stays for the thaw at `OnResume` (#2371). No `Node.cs` or `App.xaml.cs` line.
- Split-screen or picture in picture: an `OnPause` while Spixi stays visible starts no pause (`NetPauseAndroid.visible`, the rule
  `MainActivity.OnPause` uses for the lock). Limit: the rule cannot tell "stays visible" from "leaves the screen while its window is
  in multi-window mode" (Home or screen off from split-screen, a freeform window): then no pause runs for that stay (the old path); and
  on Android 7–9 an `OnPause` just before the window enters split-screen still starts the entry.

## The send path, case by case (no case drops a message; a delay until the reopen is the accepted cost)
| Case | What happens | The line that decides |
|---|---|---|
| A message queued at the moment of the pause | it stays in Core's pending queue (no processor stop); for a contact NOT marked online the gates hold the presence path, and a later pass hands it to the push server over HTTP; for a contact marked online with streaming nodes under 300 s old the pass calls `connectTo(relay)` directly (no gate on that path): the message is sent over that socket, which the sweep closes within 10 s and the next pass (2.5 s) reopens, until the receipt or the 300 s, then the push server — delivered sooner, not lost, but sockets churn in that window (NETPAUSE-1) | `Streaming/PendingMessageProcessor.cs:436-461` (the online branch), `:232-236` (offline filter), `:481-498` (push); our gates `CoreConfig.cs:224-225` |
| A message typed after the pause | cannot happen while paused: typing needs the activity in front, and its `OnResume` undoes the pause first | `MauiProgram.cs` `OnResume` (our line before every other) |
| The receipt of a message that a push wake fetched | the fetch is HTTP (`OfflinePushMessages`); the receipt goes through `sendMessage` → for a contact marked online with a relay `connectTo` at once, else a forced presence fetch — held by the gate; a socket that `connectTo` opens anyway is closed by the next sweep (≤ 10 s) | `Streaming/CoreStreamProcessor.cs:139-152`; the sweep in `NetPauseDriver.onTimer` |
| A call offer during the pause | it needs push (as today after a freeze); the ring sets `currentCallInitiated`, the next tick (≤ 10 s) undoes the pause | `VoIPManager.cs:180`; `NetPauseRules.step` → `Unpause` |
| A call in progress | held: no pause | `NetPauseRules.step` → `Hold` |
| A file transfer | held while a packet moved in the last 30 s; a stalled transfer is paused and resumes at the reopen (`TransferManager.onUpdate` re-requests after 60 s) | `TransferManager.lastTransferActivity()`, `NetPauseRules.transferRuns` |
| A payment confirmed in the first seconds after a return (#2369) — the mirror case too: no relay when the confirm computes the fee, relays at the send, so the wallet pays more than it showed (`SPayments.cs:332`, `:357`) — also right after the payment confirm's device-credential screen (a separate activity that pauses MainActivity, `SPayments.cs:634-640`; 10 s there start the pause) | the relays are picked from the connected clients with a hello (`Spixi/Meta/Node.cs:1563`); right after the undo the list can be empty: the transaction is kept as pending and sent to nobody, Core's resend sends to nobody, the page says sent; the confirm's fee was computed with no relay (`:1530-1535`). Inherited (the same after any freeze > 10 s); the switch stays OFF until a guard exists | `Node.cs:931-946`; Core `Transaction/TransactionInclusion.cs:1141-1155`; `Spixi/Utils/SPayments.cs:357-365` |
| The user with push off | no message arrives in the background before the reopen unless push or a socket that Core reopens carries it (the main loop that polls the mailbox is already paused by `Node.pause()`); the settings note says so (item 2) | `src/components/settings-screens.js` (the "off" note) |

## Four backend asks (`core-asks.md` rows NETPAUSE-1 … 4); the first three would make the pause clean
1. `connectTo` honours the managers' `paused` flag (`Network/NetworkClientManagerBase.cs:294-420`) — today our gates hold the
   presence path and the sweep closes the rest after the fact; the pending loop's direct `connectTo(relay)` for an online contact
   (`Streaming/PendingMessageProcessor.cs:459`) has no gate; an in-flight `reconnect()` can outlive `isolate()`.
2. A back-off in the reconnect loop and a reset of `totalReconnects` (`:120-156`, `:678-736`; `NetworkClient.cs:97-98`).
3. A monotonic clock (or a ping before the verdict) for the 10-second "no data" rule (`Network/NetworkRemoteEndpoint.cs:459-464`):
   after any freeze longer than 10 s nearly every working socket is dropped at the thaw.
4. A resend with an empty relay list broadcasts (the app-side half — Spixi's `Node.prepareTransactionFrom` returns null with no relay — is the guard batch of #2369).

## Limits (recorded, not hidden)
- MAUI raises `App.OnResume` (Window.Resumed, at the activity's `OnRestart`) BEFORE the activity's `OnResume` handler of
  `MauiProgram.cs`. On a thaw where the pause did not run, `App.OnResume` wakes the two reconnect loops a few milliseconds before our
  thaw rule pauses them; a connect that starts in that window can finish after the isolate (one extra connection, no harm). The
  clean place would be `App.OnResume` itself (`App.xaml.cs` is over 1,500 lines: R6). Also: a `client.reconnect()` that
  `handleDisconnectedClients` already started (`Network/NetworkClientManagerBase.cs:717`) and whose stop phase ends after our
  `isolate()` cleared the list can open a socket that no list holds (`Network/NetworkClient.cs:133-174`) — milliseconds, most likely on
  the thaw path; part of NETPAUSE-1.
- Recorded, equal to the switch-OFF behaviour: a young push-started entry is cancelled by ANY activity create, also one that never
  resumes (a trampoline that finishes in `onCreate`): then no pause runs until a Spixi activity later leaves the screen; a manager resume that throws is not
  retried (`paused` is cleared; not reachable with the Android effects: a null-safe flag write, or a null manager that holds nothing);
  a late SWEEP at the return is not run (only a late pause is); a gate restore that throws is retried only at
  the next return (the Android `setGate` is a plain static write).
- Developer mode is ten taps in any build (`src/shells/home.html:872-888`), so the row is a door for any user who finds it; a stored 1
  survives leaving Developer mode (the perfb1 keys are removed at `ixian:disableDevMode`, `HomePage.xaml.cs:1909-1916`; this key is
  not — a task of the guard batch, #2369).
- With the switch OFF a build still reads `flagNetPause` once (the state line), runs the one transfer stamp (`TransferManager.sendFileData`)
  and the Developer row's `rowAbsent` read; nothing pauses.
- The sweep reads `getConnectedClients()` of both managers every 10 s while paused (two short locks and two small arrays); a client
  that is still connecting is seen at the next tick.
- Core's own idle polling (storage, queues, logging, TIV, keep-alive) keeps running in an unfrozen process (lever 9 of the battery
  research: Core).
- Android only (#2337 (4)): `NetPauseAndroid.cs` is under `Platforms/Android/` (the MAUI SDK compiles it for `net10.0-android` only)
  and every hook sits inside `#if ANDROID`. On Windows, the Mac and the iPhone the Developer row shows but nothing reads the switch.

## Developer surface
The row `netpause` → `flagNetPause` in `SwitchRowRules.Rows` (P137's table); the Developer page reads this key with absent = 0 (the
switch's default is OFF: `NetPauseFlags.rowAbsent`); `dev.html` takes the positions argument when it has exactly as many values as
rows. A stored 1 acts only in Developer mode, read once per process: a user who leaves Developer mode (or wipes the account) gets the
default at the NEXT start; a stored 1 survives leaving Developer mode and acts again after the next "Developer mode on" and a
restart (the class P137 recorded for a stored 0; here the surviving value is the new path). One state line
`[FLAGS] netpause pause=<0|1>` (Android, once per start); dev-build lines `[BGPAUSE] pause|resume|hold|sweep|thaw why=<word>
[bg=<s>]` inside `#if SPIXI_DEV_COEXIST` (fixed words and whole seconds).

## ONE question for you
Is a pause of the two client managers from a timer (with the presence gates held) safe against the internals you know — for
example a `connectTo` in flight when `isolate()` runs, or a `pause()` while `start()` of a manager runs? If one of the four asks
above is cheap for you, which?
