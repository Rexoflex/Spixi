# P144 · WITH "INSTANT DELIVERY VIA ONESIGNAL" OFF, THE ANDROID APP SENDS ONESIGNAL'S OPT-OUT REQUEST ITSELF, ONCE, AND KEEPS THE PROOF (batch pushoff, item 1; no switch)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM — privacy: ONE new outgoing HTTPS request to a third party (`api.onesignal.com`), sent AFTER the user turned the push provider Off, by our own `HttpClient` (Damir ruled the one call: 2395 (1)). It carries the app id, the subscription id and the FCM token as the SDK's local store holds it (normally the three values OneSignal already has; see "Known limits" for a token that Firebase changed while the switch was Off) and the device's IP address. No wallet data, no address, no message data | none | none (no verb, no push, no cap; the Settings verb `ixian:notifPushProvider:` and its caller are unchanged) | none — a fix that closes a hole in our own switch P2 (708) ships with no flag (1321) | 6 min |


**Status (fixb7, P147, ruling 2405):** this code stays in the tree and is NOT reachable while the release switch `flagPushRow` is OFF (every release build): the push preference then reads On, so no unsubscribe is owed and the request cannot start; with the switch ON (dev mode only) it runs as described here. A later version brings the row back when the unsubscribe is proven (`n-20261213-push-unsub-not-sent`).

**Since pushfreeze (P171):** the package is 6.2.5 (Android 5.9.9) and both methods below run on the push worker; the consent gate, the host and the opt-out request of the SDK read the same there. The web request itself stays on its own task.

**Look here first:** `Spixi/Platforms/Android/SPushService.cs` `applyPushProviderPreference()` and
`sendUnsubscribeIfOwed(bool)` below it · `Spixi/Utils/PushUnsubRules.cs` (new, pure: when a try may start, what an answer
proves, the request text) · `Spixi/Meta/SNotificationPrefs.cs` (the stored proof `pushUnsubDone`, beside `pushProviderEnabled`) · the one call in
`initialize()`, in the block of the consent line.

**DECISIONS:** #2431–#2439 (this batch) · rulings 2393, 2395, 2396 (Damir 2026-12-09; quoted in the session prompt, not in
the repo) · #708 (P2, the push provider switch) · #493 (the SDK is initialised in the Application) · #1321 (no flag for a
hole-closing fix).

## Why
A device log of 2026-12-09 (Galaxy A52s) showed a OneSignal push starting Spixi 2 minutes after the user had turned the
switch Off. The cause is in the OneSignal Android SDK 5.9.3 (the core `.aar` of `OneSignalSDK.DotNet` 6.1.9), read in its
source (`OneSignalSDK/onesignal/core/src/main/java/com/onesignal/`):
- `core/internal/http/impl/HttpClient.kt:80-86`: with consent required and not given, every request that has a method
  (POST, PUT, PATCH, DELETE) is refused with status 0. **A GET passes.**
- `core/internal/operations/impl/OperationRepo.kt:426-437`, `:489-502`, `:535-551`: a refused operation goes back to the
  FRONT of the queue and is tried again for ever; everything behind it waits.
- The old code called `OptOut()` and withdrew consent in the next line. The opt-out is a subscription update queued BEHIND a
  user update (a session operation) that the gate refuses, so the opt-out was never even tried, and OneSignal kept the
  subscription enabled. `ConsentGiven = false` clears nothing (`internal/OneSignalImp.kt:96-105`).
- The SDK has no public signal "delivered" for an opt-out, and the C# binding removes the SDK's queue
  (`OneSignalSDK.DotNet.Android.Core.Binding/Transforms/Metadata.xml:30-43`). So "give consent for a moment and wait" has
  no proof, and it lets the SDK send the refused user update, a user GET and more in that window.

## What changes (Android only)
- **Off, at the switch** (`applyPushProviderPreference`): consent is withdrawn FIRST, then the app sends the request the SDK
  would have sent (below), then `OptOut()` sets the SDK's own model (its own request stays in the SDK's queue and cannot
  leave; a failure of `OptOut()` does not stop the app's request):

  `PATCH https://api.onesignal.com/apps/{app id}/subscriptions/{subscription id}` with the body
  `{"subscription":{"type":"AndroidPush","token":"{FCM token}","enabled":false,"notification_types":-2}}` and the headers
  `Content-Type: application/json; charset=utf-8` and a fixed `User-Agent: Spixi` (without it the platform's HTTP stack adds
  its default User-Agent, which names the device model and the OS build). The client follows no redirect and keeps no
  cookie (`AllowAutoRedirect = false`, `UseCookies = false`), so the body goes only to that host and a proof comes only
  from its answer; a 3xx is no proof.

  The same path and the same four fields are in the SDK's own request
  (`user/internal/backend/impl/SubscriptionBackendService.kt:52-66`); ours leaves out the SDK's seven device fields (model, OS
  version, rooted, network type, carrier, app version, SDK version) and its headers `OneSignal-Install-Id`,
  `OneSignal-Subscription-Id`, `SDK-Version`, `SDK-Wrapper` and `Accept: application/vnd.onesignal.v1+json`. No key or secret is sent: the SDK sends none either
  (`core/internal/http/impl/HttpClient.kt:137-193`). The id and the token are read from the SDK's local store
  (`OneSignal.User.PushSubscription.Id` / `.Token`); the rule file refuses an id that is not a UUID and a token with any
  character outside `A-Z a-z 0-9 _ : -`, so no unchecked text reaches a URL or a JSON body.
- **The proof:** only an HTTP answer of OneSignal's server sets the stored marker `pushUnsubDone`: 200–299 (disabled) or
  404 / 410 (the server has no such subscription). After that nothing more is sent by this code.
- **Owed until proven:** with the switch Off and no proof, a try starts at the switch, at the first `initialize()` of a
  process (the node start; a restart of the node inside the same process does not try again once the permission step has
  completed), and when the phone's connectivity changes (one hook per process; an automatic trigger that arrives while a
  try is in flight or within 60 s of the last try is held and runs 60 s later; several held triggers share ONE deferred
  call, and it waits one more gap while a newer try is in flight or younger than 60 s). Offline = no
  try. So a phone that was Off before this build (no marker) is repaired at its first start, and an Off
  made offline goes out when the phone is online again and Spixi runs.
- **On:** consent given, `initialize()` when the permission step has not completed, then `OptIn()` ALWAYS (before, `OptIn()`
  ran only when `isInitialized`). The SDK's `optIn()` always queues an update (`user/internal/PushSubscription.kt:24-28`); its
  `enabled` is true when the SDK's status is subscribed and a token exists, and false with the OS notification permission
  denied (`user/internal/operations/impl/listeners/SubscriptionModelStoreListener.kt:76-87`).
- **Every use of the switch** counts up an epoch and clears the marker under one lock; an answer sets the marker under the
  same lock and only when the epoch did not move. An answer for an older switch state proves nothing.
- **Log lines (three new, fixed words):** in developer builds only (inside `#if SPIXI_DEV_COEXIST`, rule R5):
  `[NOTIFDIAG] push unsubscribe answer=<0 or the HTTP status>` and `[NOTIFDIAG] push unsubscribe owed, not sent` (the switch
  or a start found it owed and could not send: offline, no server id yet, the SDK not up, a try in flight); in every build,
  from the method's catch: `push unsubscribe failed: <exception type name>`. A store build therefore does not log the answer.
  The three existing `[NOTIFDIAG] push provider …` lines are unchanged (one of them still says "SDK transmits nothing":
  with Q-1). Never the id, the token, the URL, the body or an exception
  text (an HTTP exception can repeat the URL).

## What the app sends to OneSignal after the user said Off — plainly
| What | How often | Holds |
|---|---|---|
| The unsubscribe request above (our code) | one per try until one is answered with a proof: normally exactly one. A try that gets no answer (a time-out of 15 s, no route) or an answer that is no proof (400, 401, 403, 409, 429, 5xx) is followed by another try at the next trigger (a connectivity change, a use of the switch, a start of the Spixi process) — no timer repeats it. One more case: a use of the switch DURING a try makes the app ask again as soon as that try is answered, when the switch is Off at that moment (the answer belongs to an older switch state; with the switch On nothing is sent) | app id, subscription id, FCM token, the two fields `enabled:false` and `notification_types:-2`, the fixed User-Agent `Spixi`; the IP address |
| ⚠ NOT ours to stop in this batch: the SDK's own GET requests | at every process start (`apps/{app}/android_params.js?player_id={subscription id}`, `core/internal/backend/impl/ParamsBackendService.kt:32-37`) and the feature-flag GET while the app is in front | the SDK's gate lets every GET pass with consent withheld. This was so since P1 / P2; the comments that said "the SDK transmits nothing" were wrong for GETs. Open question Q-1 of the batch (DECISIONS 2434) |

## Known limits (recorded, not fixed)
- **A switch On while our request is in flight:** the SDK's `enabled:true` can reach the server before our `enabled:false`.
  Then the server is disabled while the switch is On, until the SDK's own check at the next foreground session start (it GETs
  the user and PATCHes `enabled:true` when the server differs, `RefreshUserOperationExecutor.kt:134-171`). The window is one
  HTTP round trip.
- **A switch Off while an `enabled:true` of the SDK has already passed the SDK's gate** (the SDK sends it 5 s or more after an
  On): the server can end enabled with our proof stored. The gate check stands before the SDK's own waits (a `Retry-After`
  sleep, 60 s after a 429: `HttpClient.kt:81`, `:88-89`, `:309-310`), so the window is that request's wait plus its round
  trip; the next use of the switch repairs it.
- **A try with no answer, or with an answer that is no proof, while the phone stays online:** nothing repeats it on a timer.
  The next try comes with the next connectivity change, use of the switch or start of the Spixi process — also a process that a push starts: the device log of 2026-12-09 shows the
  line of `initialize()` four seconds after such a start — (an automatic trigger that
  arrives during that try or within 60 s of it runs 60 s later). Until then OneSignal keeps the subscription enabled.
- **Off before the SDK has a server id** (seconds after the very first registration): there is nothing to send yet; the
  log says `owed, not sent`; nothing tries again when the id arrives, only the next trigger.
- **The token can be newer than OneSignal's.** With consent withheld the SDK still reads a changed FCM token into its local
  store at a start (`SubscriptionManager.kt:88-90`) but cannot send it. Our request then carries the new token.
- **A third window of microseconds in the SDK itself (inherited since P2):** the SDK's params fetch copies its whole
  config, consent included, and later replaces the live config with the copy
  (`core/internal/config/impl/ConfigModelStoreListener.kt:74-75`, `:115`; the replace is not atomic against a consent write).
  An Off between the copy and the replace leaves consent given in the SDK, with the switch Off, until the first
  `initialize()` (the node start) of a LATER process or a use of the switch: the SDK keeps the consent in its stored config
  across a restart (`ConfigModel.kt:58-61`), and in one process `initialize()` sets consent again only after a failed
  permission step; the SDK then sends its queue. One fetch per process (it repeats every 30–90 s until
  it succeeds).
- **A token with a character outside `A-Z a-z 0-9 _ : -` is never sent:** the unsubscribe then stays owed, and a store build
  writes no line for it (FCM tokens of today hold only these characters).
- **An answer 404 or 410 is taken as the proof** (OneSignal holds no such subscription under this app id). If the app id
  constant ever changes while the SDK still keeps a subscription id of the old app, the request goes to the new app, the
  answer is 404 and the proof is stored while the old subscription can stay enabled. Not verified: what the SDK does with
  its stored subscription id at a change of the app id. The app id is a static field that nothing in `Spixi/` writes (`Config.oneSignalAppId`).
- **OneSignal's server can switch the SDK's gate off:** every `android_params` answer may carry
  `requires_user_privacy_consent` (`core/internal/config/impl/ConfigModelStoreListener.kt:97`); a `false` there makes the SDK send
  its queue with the switch Off. The device log of 2026-12-09 shows the gate refusing after a start, so the server does not
  send it for this app today. It belongs to question Q-1 (the SDK is live while the switch is Off).
- **404 right after the first registration:** OneSignal can answer 404 for a subscription it created seconds ago (the SDK
  itself retries a 404 for 60 s, `NewRecordsState.kt:29-32`). We take 404 as "not there". A user who turns Off within a
  minute of the very first registration could keep a live subscription until the next use of the switch.
- **The type is fixed to `AndroidPush`** (Google FCM). A device where the SDK registers as Huawei or Amazon would get an
  answer that is no proof (the marker stays unset, a try at each start). Spixi ships no Huawei or Amazon push library.
- **The answer codes of the server are not in the SDK source.** OneSignal's reference for this endpoint names 200 (the
  update is asynchronous), 400, 429, 503 and says `type` and `token` are required. The first run against the real server is
  the walk (card A-BUILD: `answer=`).
- A proof is per switch state: Off, then Off again (a repeated verb) sends one more request.

## Tests
- `scripts/csh/PushUnsubTests.cs` (39 tests, executed by the C# harness): every row of the two rule tables, every refusal of
  the URL and the body (each side of each allowed character range, non-ASCII letters and digits, each dash position), the
  exact request texts, the 60 s gap at its edges.
- `scripts/pins-pushoff/a-cs.mjs` (11 source-text rows; a tripwire against mistakes, not against hiding — its limits are in its
  head): `applyPushProviderPreference`, the unsubscribe fields with `sendUnsubscribeIfOwed`, `initialize()` and
  `registerEarly()` are held whole by SHA-256, and the consent members, the stored proof and its key, the method name, the
  host and the HTTP calls are counted over every C# file of the app. Its named checks say which rule a change broke: consent is withdrawn before our call and
  before `OptOut()`; `ConsentGiven = true` only in the On branch; the marker is written true in one place, inside the lock,
  under the rule's `Done`; cleared in one place beside the epoch; `OptIn()` outside the `isInitialized` test; the host
  `api.onesignal.com` only in the rule file; one PATCH with one fixed header on a handler with no redirect and no cookie;
  the one deferred call; the three log shapes; the new method touches neither consent nor opt-in; iOS,
  `SettingsPage.xaml.cs` and `Node.cs` byte-equal to the base.
- `scripts/pins-pushoff/breaks-a.mjs`: 171 deliberate breaks (123 on the source pin, 48 on the rules), each red for exactly
  its reason.
- ⚠ UNCOMPILED in the cloud: `SPushService.cs` (Android only) and `SNotificationPrefs.cs`. The rule file is compiled and run
  by the harness. The first Android compile is Damir's walk build.

## Your read
1. Is the request above right for your OneSignal app (no identity verification, so no JWT)? If your OneSignal dashboard has
   "identity verification" ON, the server refuses it (401 / 403) and the walk shows `answer=401`.
2. The GET requests of the SDK with consent withheld (the table above): accept, or do not initialise the SDK while Off
   (that undoes #493: a push that wakes a dead process then finds no handler — but with push Off no push should come).
