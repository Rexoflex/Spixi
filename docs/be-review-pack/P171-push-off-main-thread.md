# P171 · PUSH (ANDROID): NO CALL INTO THE PUSH SDK WAITS ON THE MAIN THREAD OR UNDER THE NODE'S START LOCK; THE PUSH PACKAGE STAYS ONESIGNAL .NET 6.1.9; "SEND LOG" GIVES EVERY PART OF THE LOG (batch pushfreeze)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (push delivery) | none (the tag is the public address, as before) | none (no verb, no push) | none: a hole is closed (#1321) | 6 min |

⚠ **Changed by P176 (pushfix):** the package is OneSignal .NET 6.2.3 now; Spixi asks for the permission itself, so the first row of "What the old package leaves open" is closed; the number on the icon is off. The worker is as described here.

**Look here first:** `Spixi/Platforms/Android/SPushService.cs` (six lines `push.toWorker(…)`) · `Spixi/Utils/PushWorker.cs` (whole) · `Spixi/Utils/LogParts.cs` (whole) · "What the old package leaves open" below.
**The rule over all of it:** the main thread and `Node.start` only leave a push call with one worker thread; they never wait for the SDK.

## The fault
On a phone in a Wi-Fi with no way out, the app stood still at the start, on a white or a frozen screen, for 12 s and longer. COUNTED in a device log; the mechanism is READ in the source of the SDK's Android part 5.9.3. Its start sends two web requests on a pool of two threads (`OneSignalDispatchers`), and each getter
(`OneSignal.User`, `.Notifications`, `.InAppMessages`) borrows a thread of the same pool and makes its caller wait for it, also after the start is done. While both requests hang, every caller hangs. OneSignal's SERVER chooses this way of starting per app (`SDK_BACKGROUND_THREADING`); with it off, `Initialize` itself does the work on the caller's thread and the getters answer after it. So the same build can stand still on one day and not on another; the worker is right for both. A process that Android starts with no
screen (a job of the SDK, a push) stood still in the same place, because the Application makes the first call. Reproduced with an SDK that never answers: `scripts/pins-pushfreeze/push-run.mjs --root <the tree before> --sdk <the SDK's .NET source at 6.1.9>`: 45 of 47 checks red; after it 47 of 47 green.

## Which call, on which thread
| Call | Before | Now |
|---|---|---|
| log level, the two handlers, `ConsentRequired` (`registerEarly`) | main (`Application.OnCreate`) | the same: they do not wait, and they must be first |
| `Initialize` | main (`Application.OnCreate`) | worker |
| consent, the permission question, the opt-in at the start (`initialize`) | `Node.start`, under `startLock` | worker (`Node.start` leaves the call) |
| `AddTag` | `Node.start`, under `startLock` | worker |
| `ClearAllNotifications` (`clearRemoteNotifications`) | main, at each tick of the home page; also from the chat page and `Node` | worker; one waiting sweep is enough, and one that nobody asked for in the last 5 s is dropped |
| opt in / opt out, the read of the id and the token (the switch that is out of v1) | main or a pool thread | worker; the web request of P144 stays on its own task |
| our two handlers and the service extension | called by the SDK, on its threads | the same |

One worker, one call at a time, in the order of the calls. A call that does not come back in 5 s is named in `ixian.log` once in a process: `push waits: "start" has not come back after 5000 ms; the app goes on without it`, and `push goes on: …` when it does. The iPhone is not touched: its code and its package are as before.

## A push still reaches our handler
| The app is | Who gets the push | Proof |
|---|---|---|
| started by Android with no screen, for a push or a job | the same as the next row. With the app lock on (or no wallet) nobody asks for consent, the permission or the tag there; with the lock off the node starts there too, as before, and leaves the three with the worker | READ (`App.xaml.cs:480`); RUN (`noscreen`, `noscreen node`) |
| ended by Android | the SDK's receiver starts the native SDK by itself with the app id that it has stored and makes our `SNotificationServiceExtension` from its name in the manifest: no .NET `Initialize` is needed | READ in 5.9.3 (`FCMBroadcastReceiver`, `AppIdResolution`, the constructor of `NotificationLifecycleService`: it makes our extension before any push is worked on); RUN over stand-ins |
| closed or open | the same; our foreground handler is attached before the worker starts anything | READ; RUN |
| in the moment before our `Initialize` came back on the worker | the extension decides, for every push. It leaves the SDK's own text only for a push with no sender address, and our handler in the app leaves that text there too: the row is the same with and without the handler. No push is lost: Android's receiver waits for the same start; a tap waits in the SDK until our click handler is attached (in one instant between its test and its list a tap could open the app without the chat; our own rows do not go this way) | READ (`NotificationGenerationProcessor`, `SPushService.decidePush`) |
On a real phone: cards 3 and 4 of `docs/walk-pushfreeze.md`.

## What the old package (6.1.9: Android 5.9.3, iPhone 5.5.2) leaves open
Damir's ruling (#3095): the package is not changed until a newer one is examined. The newer ones (6.2.5 and up) hold a sender for the SDK's own log lines and crashes that OneSignal's server can switch on, past the consent gate; in 6.1.9 the classes of that sender are not in the package, so it cannot run.
| Open | What the user has | What mends it |
|---|---|---|
| ⚠ **An invisible screen of the SDK can lie over the app.** The SDK asks for the permission through its own see-through screen (`PermissionsActivity`), and that screen first waits for one of the two web threads. While both hang it takes every tap; Android names no fault, Back closes it (READ, not seen on a phone) | only on Android 13 and newer, on a dead line, for a person who has not allowed notifications (the app asks at each start), from the second start on, and only while OneSignal's server has `SDK_BACKGROUND_THREADING` on for our app (with it off the screen does not use the two threads); until a web request gives up (about 60 s). As before the batch. **In 5.9.9 there is no such switch: that screen waits there for every app, from the first start on.** After Back the question does not come again before the next start | our own call for this permission in place of the SDK's: **a question to Damir**, not built |
| The same wait after a tap on a notification in the SDK's own text (`NotificationOpenedActivityBase`) | the app opens late; our own rows do not go this way | nothing known; a newer package closes that screen also when the start failed |
| After its start, too, each call of the SDK waits for one of its two web threads (web time-outs: 60 s and 120 s) | our calls do not hold the app any more. On a dead line the permission question, the tag and the sweep come late | a newer package (5.9.9 answers at once after the start) |
| The work on a push uses the same two threads | a push that comes while both hang waits. When that lasts longer than 30 s in the SDK's own step, it shows the push in ITS text, also for a muted chat, and our row can come beside it later (`NotificationGenerationProcessor`, its time limit). Rare: a push needs a line, and the threads hang without one. The same as before the batch, and the same in 5.9.9 | nothing known |
| The SDK's own job (`SyncJobService`) | it does not stand still on the main thread for the line: `onStartJob` only hands work over, `onStopJob` reads one service and does not wait for the start (READ; the file is the same in 5.9.9). A process that stood still there did so because of OUR call in the Application, before the job had its turn | this batch |
| With `SDK_BACKGROUND_THREADING` off on OneSignal's server, the SDK does its small work at a change of the screen (its job list, its store) on the main thread | short; on a phone with slow storage it can be seconds, on any line (its maker's own notes) | only a newer package |
| The number on the app icon is set by an old library, which can end the app on Xiaomi phones | that end stays | a newer package; or one line in our manifest that switches the SDK's number off (`com.onesignal.BadgeCount` = `DISABLE`, READ in `BadgeCountUpdater`; not built: it also takes the SDK's number away on other phones) |
| A push token that cannot be read for a moment unsubscribes the phone; the screen behind a tap can stay when the SDK's start failed; some receivers are open to other apps | as before | only a newer package |

## "Send log" (Developer page)
One file `spixi-log.zip`, made new at each tap: `ixian.log` and every older part. Before: a copy of the current log only, and after a restart the part with the fault was in the older one. The dev-mode test stays the first statement (#1293). Each part is read whole before it goes into the zip; one that cannot be read is left out and named in the log. The old copy `spixi-log.txt` is deleted. A zip that cannot be written (a full disk) is deleted. Both names stand in the lists of what a system backup leaves out (the new one is added: Android, iPhone, Mac).

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A later call goes around the worker | each method that names the SDK starts with its line for the worker | pins w1, w2, w5; 40 deliberate breaks |
| The SDK sends before consent | `ConsentRequired` stands before every start, on the caller's thread | pins w2, w4; `push-run.mjs` |
| An old sweep takes a new notification | it is dropped after 5 s without a new tick | csh `a_sweep_that_nobody_asked_for_lately_is_dropped` |
| Push code can stop the start of the node | the two calls only leave work; an error is a line with the type of the exception | pin w3; `push-run.mjs` |
| The log leaves the device without dev mode | the test stays first | pin l1 |

## Left open
- One call that never comes back holds every push call behind it for the life of the process: consent, the permission question, the tag, and for the switch that is out of v1 the withdrawal of consent. The app goes on; push starts at the next start with a line that answers.
- `Initialize` can now end after the first screen is there. The SDK is made for that: its own `ActivityLifecycleInitializer` hears each screen from the start of the process (`androidx.startup`, in the manifest of its package). If a build ever dropped that entry, the permission question would wait for the next screen: card A-PUSH asks for it on the phone. (READ in 5.9.3 too.)
- What waits when the process ends is lost; the next start asks again. A tag whose start failed twice is asked again only at the next start (before: the error ended `Node.start`).
- The first sweep of a start on a dead line comes late or not at all: old notifications in the SDK's own text stay until the line is back and the home page ticks. One sweep that has begun and then waits runs when the line is back, and can take such a row that came meanwhile (as before; our own rows are cleared by our own code, not by it).
- The old branch `ixian:sendLog` of the home page stays (no page calls it, no dev-mode test: the question of P21).

⚠ C# UNCOMPILED here as an app: `SPushService.cs`, `DevPage.xaml.cs`, `PushWorker.cs`, `LogParts.cs`, `SystemBackupList.cs` (one name), the two backup lists of Android. `SPushService.cs` and the service extension were compiled and RUN with the real .NET source of OneSignal over stand-ins for Android and its native SDK.
