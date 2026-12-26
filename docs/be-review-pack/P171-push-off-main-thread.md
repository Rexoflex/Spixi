# P171 · PUSH (ANDROID): NO CALL INTO THE PUSH SDK WAITS ON THE MAIN THREAD OR UNDER THE NODE'S START LOCK; ONESIGNAL .NET 6.1.9 → 6.2.5; "SEND LOG" GIVES EVERY PART OF THE LOG (batch pushfreeze)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (push delivery; a third party's package) | none (the tag is the public address, as before) | none (no verb, no push) | none: a hole is closed (#1321) | 7 min |

**Look here first:** `Spixi/Platforms/Android/SPushService.cs` (six lines `push.toWorker(…)`) · `Spixi/Utils/PushWorker.cs` (whole) · `Spixi/Utils/LogParts.cs` (whole) · "The question" below.
**The rule over all of it:** the main thread and `Node.start` only leave a push call with one worker thread; they never wait for the SDK.

## The fault
On a phone in a Wi-Fi with no way out, the app stood still at the start, on a white or a frozen screen, for 12 s and longer. COUNTED in a device log; the mechanism is READ in the source of the SDK's Android part 5.9.3. Its start sends two web requests on a pool of two threads (`OneSignalDispatchers`), and each getter
(`OneSignal.User`, `.Notifications`, `.InAppMessages`) borrows a thread of the same pool and makes its caller wait for it, also after the start is done. While both requests hang, every caller hangs. OneSignal's SERVER chooses this way of starting per app (`SDK_BACKGROUND_THREADING`); with it off, `Initialize` itself does the work on the caller's thread and the getters answer after it. So the same build can stand still on one day and not on another; the worker is right for both. A process that Android starts with no
screen (a job of the SDK, a push) stood still in the same place, because the Application makes the first call. Reproduced with an SDK that never answers: `scripts/pins-pushfreeze/push-run.mjs --root <the tree before> --sdk <the SDK's .NET source at 6.1.9>`: 37 of 39 checks red.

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

One worker, one call at a time, in the order of the calls. A call that does not come back in 5 s is named in `ixian.log` once in a process: `push waits: "start" has not come back after 5000 ms; the app goes on without it`, and `push goes on: …` when it does. The iPhone's code is not changed; it gets the new version of the package only.

## A push still reaches our handler
| The app is | Who gets the push | Proof |
|---|---|---|
| started by Android with no screen, for a push or a job | the same as the next row. With the app lock on (or no wallet) nobody asks for consent, the permission or the tag there; with the lock off the node starts there too, as before, and leaves the three with the worker | READ (`App.xaml.cs:480`); RUN (`noscreen`, `noscreen node`) |
| ended by Android | the SDK's receiver starts the native SDK by itself with the app id that it has stored and makes our `SNotificationServiceExtension` from its name in the manifest: no .NET `Initialize` is needed | READ (5.9.9: `NotificationLifecycleService`, `AppIdResolution`); RUN over stand-ins |
| closed or open | the same; our foreground handler is attached before the worker starts anything | READ; RUN |
| in the moment before the native start is done | the extension decides (a grouped row of ours, or the SDK's own row); a tap waits in the SDK until our click handler is attached (in one instant between its test and its list a tap could open the app without the chat; our own rows do not go this way) | READ |
On a real phone: cards 3 and 4 of `docs/walk-pushfreeze.md`.

## The package: 6.1.9 → 6.2.5 (Android 5.9.3 → 5.9.9, iPhone 5.5.2 → 5.5.6), READ in the source of both
| Change | What it means here |
|---|---|
| Android: the getters give an answer at once after the start; the start itself runs apart | the fault is mended there too; `Initialize` of the .NET part still waits, so the worker stays |
| Android: the number on the app icon is no longer set by an old library on Android 8 and newer | mends a crash on Xiaomi phones; Spixi sets no number through it |
| Android: a push token that cannot be read for a moment no longer unsubscribes the phone | good |
| Android: most receivers and the screen behind a tap are not exported any more; `QUICKBOOT_POWERON` is gone | less is open to other apps (the receiver of Firebase stays exported: the system calls it) |
| Android: a new part `com.onesignal.logger` names Android 8 as its lowest version | one line in our manifest lets it build for Android 7 (`tools:overrideLibrary`). Its log sender stays off below Android 8. Its feature flags run on every version: their classes name no call of Android 8 (READ with `javap`; not run on an Android 7) |
| iPhone: a start before the app is ready is repeated; fewer double requests; a race in the store of its models closed | good |
| The iPhone part is signed with another identity of the maker | the build may name it once |
| Permissions, hosts (`api.onesignal.com`), lowest iPhone version, the consent gate, Firebase's version | no change |
| Size | Android +0.2 MB, iPhone +0.02 MB (files of the package) |
Not 6.2.6 and newer: a new header with the Firebase setup of the app goes with every request, and the iPhone gets the sender of the next section too. Not 6.2.4: a class is missing in it.

## The question (Damir, before the release)
**The new Android part holds a sender for the SDK's own log lines, crashes with OneSignal in them, and stand-stills.** It is OFF, and OneSignal's SERVER can switch it on for our app with two values (`sdk_custom_logging` and a log level); then these go to `api.onesignal.com`: an install id, the app id, maker, model, OS build, package name, app version, OneSignal's ids, the text and the stack of an error. **At a debug level its lines hold whole requests: the push token and our tag, which is the wallet address** (OneSignal has both already). It does not ask the consent gate. In 6.1.9 the same sender stood in the code, but its
classes were not in the package, so it could not run. Our privacy policy says "no … crash-reporting inside the app" (§ 1, § 3, § 4.10).
(a) keep 6.2.5 and ask OneSignal to keep it off for our app, and one sentence in the policy: advice · (b) go back to 6.1.9: the worker alone frees the main thread, the crash on Xiaomi phones stays · (c) 6.2.6: no reason for it.

## "Send log" (Developer page)
One file `spixi-log.zip`, made new at each tap: `ixian.log` and every older part. Before: a copy of the current log only, and after a restart the part with the fault was in the older one. The dev-mode test stays the first statement (#1293). Each part is read whole before it goes into the zip; one that cannot be read is left out and named in the log. The old copy `spixi-log.txt` is deleted. A zip that cannot be written (a full disk) is deleted. Both names stand in the lists of what a system backup leaves out (the new one is added: Android, iPhone, Mac).

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A later call goes around the worker | each method that names the SDK starts with its line for the worker | pins w1, w2, w5; 41 deliberate breaks |
| The SDK sends before consent | `ConsentRequired` stands before every start, on the caller's thread | pins w2, w4; `push-run.mjs` |
| An old sweep takes a new notification | it is dropped after 5 s without a new tick | csh `a_sweep_that_nobody_asked_for_lately_is_dropped` |
| Push code can stop the start of the node | the two calls only leave work; an error is a line with the type of the exception | pin w3; `push-run.mjs` |
| The log leaves the device without dev mode | the test stays first | pin l1 |

## Left open
- One call that never comes back holds every push call behind it for the life of the process: consent, the permission question, the tag, and for the switch that is out of v1 the withdrawal of consent. The app goes on; push starts at the next start with a line that answers.
- `Initialize` can now end after the first screen is there. The SDK is made for that: its own `ActivityLifecycleInitializer` hears each screen from the start of the process (`androidx.startup`, in the manifest of its package). If a build ever dropped that entry, the permission question would wait for the next screen: card A-PUSH asks for it on the phone.
- What waits when the process ends is lost; the next start asks again. A tag whose start failed twice is asked again only at the next start (before: the error ended `Node.start`).
- The first sweep of a start on a dead line comes late or not at all: old notifications stay until the line is back and the home page ticks.
- The old branch `ixian:sendLog` of the home page stays (no page calls it, no dev-mode test: the question of P21).

⚠ C# UNCOMPILED here as an app: `SPushService.cs`, `DevPage.xaml.cs`, `PushWorker.cs`, `LogParts.cs`, `SystemBackupList.cs` (one name), the two project files (the new package was not restored), `AndroidManifest.xml`. `SPushService.cs` and the service extension were compiled and RUN with the real .NET source of OneSignal over stand-ins for Android and its native SDK.
