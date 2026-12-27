# P176 · PUSH: THE PACKAGE ONESIGNAL .NET 6.2.3 WITH OUR OWN FIXES; DELETE ACCOUNT ENDS THE PUSH; THE PRIVACY TEXT (batch pushfix)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (push delivery; the next account on the same phone) | none; read only: is the wallet FILE there | none (no verb, no push) | none: holes are closed (#1321) | 7 min |

**Look here first:** `Spixi/Platforms/Android/SPushService.cs`: `startWanted`, `forgetAccount`, `signOff`, `signOn`, `setTag` · `Spixi/Utils/PushSignOffRules.cs` (whole) · `Spixi/Meta/SNotificationPrefs.cs` (the three marks).
**The rule over all of it:** no user loses a notification that he gets today. A mark or a file that is missing or cannot be read always means "show the push".

## 1 · The package
OneSignal .NET 6.1.9 → **6.2.3** in both projects (Android 5.9.3 → 5.9.7, iPhone 5.5.2 → 5.5.5). COUNTED in the package files: the library that sends logs and crashes is not in it (`com/onesignal/otel`, `com/onesignal/logger`, `io/opentelemetry`: 0 classes in the four Android files, as in 6.1.9; no such word in the iPhone frameworks). The callers of that library are there, as before, and fail closed without it. The Android manifests of the package did not change, nor its lowest Android version. In 5.9.7 the calls of the SDK no longer wait once its start is done, and its work always runs on the two threads that P171 names. The worker of P171 holds: `push-run.mjs` 47 of 47 with the .NET source of 6.2.3.
**A shrunk Release build:** the rules for the Java shrinker that come with 5.9.7 keep less than before. `Spixi.csproj` turns no Java shrinker on (`AndroidLinkTool` is not set), so nothing is needed today. The rules still keep our service extension (a class that implements `INotificationServiceExtension`, with its constructor). Turn the shrinker on one day: test a push to a killed app again.

## 2 · The small fixes
| What | How | Where |
|---|---|---|
| The SDK starts only when an account is loaded, its file is there, or a sign-off is open | one test before the step to the worker. The handlers and the consent gate stay first, as before. A push to a killed app: Android's receiver starts the native SDK by itself with the id that it stored, and makes our service extension from the manifest | Android `registerEarly` |
| No page of the provider on top of Spixi | paused after each start; one that shows is closed | Android, iPhone |
| No number of the SDK on the icon | `com.onesignal.BadgeCount` = `DISABLE`. From Android 8 on the system counts the rows by itself | manifest |
| A push with no readable sender: our own words ("Spixi" / "New Message"), no picture, no link | Android: our own neutral row, a tap opens the app. iPhone: the extension writes the words and leaves the SDK out | `postOurPushRow`, `SpixiPushGate.neutral` |
| A link in a push is never opened by the SDK | one manifest line, one line in `Info.plist` | both |
| Spixi asks for the notification permission itself (ruling 3114): the open question of P171 | MAUI's permission call, one question in a process, when our page is in front with nothing over it | Android `askPermission` |

## 3 · Delete account
`wipeEverything` has one call more, its last statement: `SPushService.forgetAccount()`. It writes marks, takes the rows away and leaves the rest with the worker; the wipe never waits for the network.
| | Android | iPhone |
|---|---|---|
| Lock | the mark `accountDeleted`, read by the gate of P18: no push is shown | the same mark, and a copy in the shared group for the extension, which empties the push as it does for a mute. ⚠ While Spixi is closed iOS can still show one row with the general words and no name (seen for a mute on 2026-09-24) |
| Rows and number | gone | gone |
| Sign-off at the provider | the tag goes and the phone is opted out, through the SDK's own list of requests, which keeps the order of the requests about one phone | **not built** (below) |

**The Android sign-off.** Consent stays given until the SDK's stored list holds no request of the sign-off any more, and is taken back then. The SDK has no call that says so: the app reads the stored list (`PushSignOffRules.waits`; the names belong to 5.9.7, pin p7 turns red with another version). With no line, or when the process ends, the sign-off stays open and goes on at the next start, also with no account.
**The next account.** `accountDeleted` goes before `addWallet` (created, restored, opened). Consent is given at each start of the node, above the latch that stopped it before. `setTag` takes the old tag away and writes the new one, then opts the phone in. These requests stand behind the sign-off in the one list, so a late sign-off cannot undo them (when the SDK folds two into one, the later value wins). `signOn` looks at the SDK's own state, not only at our mark, and asks a second time at the next call: a wipe or a process that ends half way costs nobody his pushes.
**Why not on the iPhone.** Its SDK sends requests side by side and repeats failed ones. A late sign-off could come after the next account's sign-on and cost it its pushes. So the record at the provider keeps the old address until the next account writes its own over it. A delete of the record by the server would close it, and the row without a name with it.

## 4 · Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| The second account on a phone gets no push | consent above the latch; tag taken away and written again; opt-in; the opt-in follows the SDK's own state and is asked for again before the mark goes | `scripts/pins-pushfix/account-run.mjs`: the real `SPushService.cs`, service extension and `SNotificationPrefs.cs` with the .NET source of 6.2.3 over a stand-in SDK: 105 checks, all orders of delete, no line, end of the process, create, restore |
| A push is hidden although an account is there | the mark counts only while no account file is there; missing or unreadable = show | Android: the same run; iPhone: csh `PushFixTests` for the extension, pins p6 and p8 (source text) for the app |
| Consent stays given for ever after a delete | open sign-off is looked at each 30 s and at each start | the same run |
| The opt-in opens the SDK's own screen | only with the permission; else it waits for the SDK's "permission changed" | pin p4; the same run |
| A sign-off runs with an account on the phone | its first test is the mark that goes before `addWallet`; both run on one worker | pin p7; break a4 |

## 5 · The privacy text
`docs/legal/privacy-policy.md` says now what goes to OneSignal, Google and Apple, when the push component starts and what Delete account does. Two parts wait for a lawyer (§ 7, § 10).

## 6 · Left open
- On Android 8 to 10 of some makers a number that the old library wrote on the icon before the update can stay until the maker's launcher counts again. READ, not seen.
- After "Don't allow" the SDK showed a dialog that led to the system settings; ours does not. The way is Spixi's own notification settings.
- In the run in which the account was deleted, the SDK goes on until the sign-off is through (then consent is gone) and the process ends.
- Android: until the requests of the next account went out, a push for the deleted one can still come and shows "New Message" (the mark is gone by then). An account that is deleted with no line and replaced with no line meets it.
- **Asked of you:** when a phone is signed off, may the push server delete its record at the provider? It would also serve the iPhone.

⚠ C# UNCOMPILED here as an app. `SPushService.cs` (Android), the service extension and `SNotificationPrefs.cs` were compiled and RUN over stand-ins; `SpixiPushGate.cs` and `PushSignOffRules.cs` in the C# harness.
