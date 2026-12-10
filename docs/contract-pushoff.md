# Agent contract — pushoff (the push opt-out reaches OneSignal; the group avatar value, read and test)

Written by the lead BEFORE any builder started (`docs/orchestration.md` § 4). Every agent gets this file plus its own row.
An agent that needs a file outside its row stops and asks the lead.

## 1 · Base
- Tree: `work/pushoff` from `redesign/frontend` @ `279e4c0b` ("Merge pull request 42 from Rexoflex/work/train5") ·
  baseline: `smoke test CLEAN — 8223 pass` · CSH `pass=1191 fail=0` · app C# code lines 65,254 · tools from `npm ci`
  (jsdom 29.1.1 · eslint 10.14.0 · globals 17.14.0 · tree-sitter 0.25.1 · tree-sitter-c-sharp 0.23.5), .NET SDK 10.0.115,
  `../Ixian-Core` @ `097341a`.
- Must hold for everyone: the PARAMOUNT isolation invariant · C# touches no risky parts · the frozen bridge · the
  security handover gate triggers · edit `src/`, never `Spixi/Resources/Raw/html` (this batch edits NEITHER) · no
  commit, no push, no full smoke, nothing in Ixian-Core · a comment says what or why, never history (R2) · no probe
  outside the dev fence (R5) · `SettingsPage.xaml.cs` and `Node.cs` must not grow (R6): this batch does not touch them ·
  the word of the batch name is not used as an identifier, a file name of app code or in a comment of app code.
- R1 budget: app C# code lines **+45** for the batch (the rule file about 15, the push file about 25, the marker about 5);
  `src/**` 0. Count: `node scripts/size-count.mjs --base 279e4c0b --head HEAD` (the lead) — a builder counts its own new
  code lines and reports them.

## 2 · The mechanism (read in the SDK source; OneSignalSDK.DotNet tag 6.1.9, OneSignal Android SDK tag 5.9.3)
The core `.aar` of the 6.1.9 package holds `SDK_VERSION = "5.9.3"` (`com/onesignal/core/BuildConfig.class`). Paths below
are under `OneSignalSDK/onesignal/core/src/main/java/com/onesignal/` of the Android SDK.

| Fact | Where |
|---|---|
| The consent gate refuses every request that has a method (POST, PUT, PATCH, DELETE), logs "was called before the user provided privacy consent" and returns status 0. **A GET passes** (`get()` gives `method = null`; the SDK's own comment: "any non-GET request should be blocked") | `core/internal/http/impl/HttpClient.kt:51-54`, `:80-86` |
| Status 0 is "retryable": the operation goes back to the FRONT of the queue and is tried again after `retries × 15 s`, with no limit; the queue always takes its first item, so everything behind a refused operation waits (first tries at +5, +20, +50, +95 s: the device log) | `common/NetworkUtils.kt:14-22`, `core/internal/operations/impl/OperationRepo.kt:426-437`, `:489-502`, `:535-551` |
| The refused call of the log is a USER patch (session start / end, tags, properties: key `…User.<id>`); `optOut()` queues a SUBSCRIPTION update (key `…Subscription.<id>`), a separate request BEHIND it. So the opt-out is not even tried | `user/internal/operations/UpdateSubscriptionOperation.kt:85`, `session/internal/session/impl/SessionListener.kt:45-76` |
| The queue is stored and loaded again at every start; `ConsentGiven = false` clears nothing (not the id, the token, the queue) | `core/internal/operations/impl/OperationModelStore.kt:32`, `internal/OneSignalImp.kt:96-105` |
| The SDK's own opt-out request: `PATCH https://api.onesignal.com/apps/{app}/subscriptions/{id}`, body `{"subscription":{type:"AndroidPush", token, enabled:false, notification_types:-2, sdk, device_model, device_os, rooted, net_type, carrier, app_version}}`; headers `SDK-Version`, `SDK-Wrapper`, `Accept`, `OneSignal-Subscription-Id`, `OneSignal-Install-Id`, `Content-Type`; **no key and no secret** (a JWT only with identity verification, which Spixi does not use: no `Login` call) | `user/internal/backend/impl/SubscriptionBackendService.kt:52-66`, `core/internal/http/impl/HttpClient.kt:137-193`, `core/internal/http/OneSignalService.kt:6` |
| No public signal says "delivered": the `Changed` event fires at the LOCAL change; a successful send does not touch the model; no await, no callback. A log listener exists in the Java SDK (`Debug.addLogListener`) but the .NET wrapper does not expose it; the C# binding removes `com.onesignal.core.*` and the `internal` packages, so the queue is out of reach | `user/internal/subscriptions/impl/SubscriptionManager.kt:166-193`, `debug/IDebugManager.kt:20-30`; `OneSignalSDK.DotNet.Android.Core.Binding/Transforms/Metadata.xml:30-43` |
| The id and the token are read from local storage with no consent check; C# `Initialize` returns after the Java init. `Id` is `""` while the id is local (no server answer yet) | `user/internal/Subscription.kt:14`, `user/internal/PushSubscription.kt:18-22`; `OneSignalSDK.DotNet.Android/AndroidUserManager.cs:119-123`, `AndroidOneSignal.cs:51-68` |
| `optIn()` ALWAYS queues an update (`forceChange = true`; its `enabled` is true when the SDK's status is subscribed and a token exists, `SubscriptionModelStoreListener.kt:76-87`); a stored older update for the same subscription is merged with it and the last value wins. `optOut()` on a model that is already opted out queues nothing | `user/internal/PushSubscription.kt:24-32`, `core/internal/operations/impl/OperationRepo.kt:561-598` |
| With consent given the SDK also sends, on its own: a user PATCH per session start and end, a GET of the user at a foreground session start (and a PATCH `enabled:true` when the server differs from the local model), a subscription PATCH on a token / status / version change, the in-app-message GET, outcomes, receipts | `session/internal/session/impl/SessionListener.kt:45-76`, `user/internal/service/UserRefreshService.kt:26-42`, `user/internal/operations/impl/executors/RefreshUserOperationExecutor.kt:134-171` |
| OneSignal's reference of this endpoint: "primarily used by the OneSignal SDK"; no security requirement in its OpenAPI; inside `subscription` the fields `type` and `token` are required; answer 200 ("asynchronous, may take a few seconds"), 400, 429, 503 | https://documentation.onesignal.com/reference/update-subscription.md (read 2026-12-09) |

### The ways compared (the rule of the prompt: least sent, proven by an answer, no new permission)
| Way | What goes to OneSignal after the user said Off | The proof | Verdict |
|---|---|---|---|
| W1 — give the SDK consent for a window, `OptOut()`, withdraw after the proof | at least 2 requests: the refused user PATCH at the head of the queue goes first (it cannot be removed from C#), then the subscription PATCH with 11 fields; plus whatever starts in the window (the GET of the user, the in-app GET, a session PATCH, receipts). On a 404 the SDK POSTs a NEW subscription | none in the public API: only matching the text of the SDK's debug log through a binding member that no build has shown to exist | not chosen: no proof by an answer, and it sends the most |
| **W2 — the app sends the SDK's own opt-out request itself, with consent withdrawn first** | **exactly 1 request per try**: `PATCH …/apps/{app}/subscriptions/{id}`, body `{"subscription":{"type":"AndroidPush","token":"<the FCM token of the SDK's local store>","enabled":false,"notification_types":-2}}`, headers `Content-Type` and a fixed `User-Agent` (and what TLS and HTTP need); no redirect, no cookie; no device model, OS, carrier, app version, install id | the HTTP status of OneSignal's server | **CHOSEN** |
| W3 — the app sends `DELETE` on the same path | 1 request | the HTTP status | not chosen: the SDK never deletes a push subscription; at the next On its PATCH gets 404 and it creates a new subscription with a new id — more traffic and an untested server path |
| W4 — no `Initialize` while Off | nothing from the SDK at all | — | not ours to choose here: it undoes ★ #493 (the handlers must exist before a push wakes a dead process), and it still needs W2 for the unsubscribe |

**What W2 changes against the words of the prompt (the lead's reading; a 🟡 DECISIONS row carries it):** the prompt's rule
says "consent stays given only until the unsubscribe is PROVEN". With W2 consent is withdrawn AT ONCE (stricter): the
SDK needs no consent because the app sends the one call itself. So the pins hold: no path gives the SDK consent while
the preference is Off; consent is withdrawn before the app's call; the stored proof is written only by an answer.

**Not fixed by this batch (a finding, in the status doc with options):** with consent withheld the SDK still sends its
GET requests (`android_params.js?player_id=<subscription id>` at every start, the feature-flag GET in the foreground).
That is the SDK's gate (`HttpClient.kt:80`), present since P1 / P2; "the SDK transmits nothing" in the comments of
`SPushService.cs` is not true for GETs. Do not change those comments' claims silently: item 1 corrects only the comment
of the block it rewrites.

## 3 · Items and ownership (file scopes are disjoint)
| Item | Agent | Model (effort high) | Owns (files) | Reads only | Owes | Scratch / tree |
|---|---|---|---|---|---|---|
| 1 | builder-a | opus | NEW `Spixi/Utils/PushUnsubRules.cs` · `Spixi/Platforms/Android/SPushService.cs` (`initialize()` at the consent line, `applyPushProviderPreference()` with its comment block, ONE new private method and its fields; nothing else) · `Spixi/Meta/SNotificationPrefs.cs` (the marker beside `pushProviderEnabled`) · NEW `scripts/csh/PushUnsubTests.cs` + ONE `Compile` line in `scripts/csh/csh.csproj` (and the test registration the harness needs) · NEW `scripts/pins-pushoff/a-cs.mjs`, `scripts/pins-pushoff/breaks-a.mjs` · the INLINE pin "★★ #708 [Android]" in `scripts/smoke-test.mjs` (about `:25162-25167`: re-base its two order tests to the new order; the message says the new rule) | the SDK sources under `/home/claude/sdk`, `Spixi/Pages/Settings/SettingsPage.xaml.cs`, `Spixi/Meta/Node.cs`, `Spixi/Platforms/iOS/SPushService.cs` | the state table executed (every row, every refusal) with a deliberate break per row; the source pin `a-cs` with its limits in its head and a deliberate break per key; the list of every other pin that holds a line it changed | `/home/claude/wt-a` |
| 2 | builder-b | sonnet | NEW `scripts/pins-pushoff/b-avatar.mjs`, `scripts/pins-pushoff/breaks-b.mjs` | the report `/home/claude/scratch/avatar/report.md`, `src/shells/chat.html`, the built `Spixi/Resources/Raw/html/chat.html`, `Spixi/Pages/Chat/SingleChatPage.xaml.cs`, `scripts/pins-mediagate/a-shell.mjs`, `scripts/pins-s5/media.mjs` | one behaviour pin on the BUILT chat shell + one source-text pin on the C# side (limits in its head), a deliberate break per key | `/home/claude/wt-b` |
| — | the lead | — | ONE registration line in `scripts/smoke-test.mjs` (after the `pins-bgpause` line), the docs, the walk sheet, P144, the gate rows | | integration, every full smoke, CSH, the size count | `/home/claude/spixi` |

No builder touches: `src/**`, the built shells, `Spixi/Platforms/iOS/**`, `SettingsPage.xaml.cs`, `Node.cs`, `SpixiFlags.cs`,
`SwitchRowRules.cs`, `dev.html`, `decidePush…`, `postOurPushRow`, `.github/**`, `scripts/device/**`.

## 4 · Item 1 — the design (build to it; a doubt = ask the lead, do not widen)

### 4.1 The pure rule file `Spixi/Utils/PushUnsubRules.cs` (namespace `SPIXI`, no MAUI type, no Core type)
```
enum PushUnsubStep { None, Send, Done }
static class PushUnsubRules
  const long GapMs = 60000
  PushUnsubStep atTrigger(bool enabled, bool done, bool ready, bool online, bool busy, bool auto, long sinceLastMs, string id, string token)
  PushUnsubStep atAnswer(int status, bool enabled, bool moved)
  string url(string appId, string id)      // null when a part fails its check
  string body(string token)                // null when the token fails its check
```
`atTrigger` → `Send` only when ALL hold, else `None`:
| Input | Send needs | Why |
|---|---|---|
| `enabled` (the stored preference) | false | On: nothing to unsubscribe |
| `done` (the stored marker "the unsubscribe is proven") | false | proven once = nothing more is sent |
| `ready` (the SDK is up: `oneSignalReady`) | true | the id and the token come from the SDK's local store |
| `online` | true | offline: it stays owed, no try |
| `busy` (a call is in flight) | false | one call at a time |
| `auto` && `sinceLastMs < GapMs` | false | an automatic trigger (the phone is online again) is held for 60 s after the last try; the switch and the process start are never held (`auto = false`) |
| `id` | a UUID: 36 characters, `8-4-4-4-12` hex digits (both cases) | never an unchecked string in a URL; `""` = the SDK has no server id yet: it stays owed |
| `token` | 1 to 4,096 characters, each of `A-Z a-z 0-9 _ : -` | never an unchecked string in a JSON body |

`atAnswer(status, enabled, moved)` (`moved` = the switch was used between the send and the answer):
| Case | Step | Why |
|---|---|---|
| `moved`, the preference is now Off | `Send` | the answer belongs to an older switch state: ask again now (through `atTrigger`, `auto = false`) |
| `moved`, the preference is now On | `None` | nothing is owed |
| not moved, `status` 200–299 | `Done` | OneSignal's server answered: the subscription is disabled |
| not moved, `status` 404 or 410 | `Done` | OneSignal's server answered: it has no such subscription |
| not moved, any other status (0 = no answer: offline, timeout, an exception; 400, 401, 403, 409, 429, 5xx) | `None` | not proven: the marker stays unset; the next trigger tries again |

`url` = `"https://api.onesignal.com/apps/" + appId + "/subscriptions/" + id` when BOTH `appId` and `id` pass the UUID
check, else null. `body` = `{"subscription":{"type":"AndroidPush","token":"<token>","enabled":false,"notification_types":-2}}`
when the token passes, else null. No regular expression is needed (a character loop); if you use one, anchor it whole.

### 4.2 The marker (`Spixi/Meta/SNotificationPrefs.cs`, beside `pushProviderEnabled`)
`pushUnsubDone`: a bool preference, key `notif_push_unsub_done`, default **false**, through `getBool` / `setBool`.
false = the unsubscribe is owed whenever the switch is Off (so a phone that is already Off, with no marker, is repaired at
its next start). true = proven. It survives a restart. EVERY use of the switch (On and Off) writes false: a proof
belongs only to the switch state it was sent in.

### 4.3 `Spixi/Platforms/Android/SPushService.cs`
- `initialize()`: unchanged but for ONE call after the consent line, inside the existing `if (!…pushProviderEnabled)`
  block: the new method with `auto = false` (the repair and the "owed after a restart" path). Consent stays
  `OneSignal.ConsentGiven = …pushProviderEnabled` as it is.
- `applyPushProviderPreference()`:
  - **On:** `OneSignal.ConsentGiven = true` → `initialize()` when `!isInitialized` → **`OptIn()`
    always** (today it runs only when `isInitialized`; `optIn()` always queues `enabled:true`, § 2) → the log line.
  - **Off:** `OneSignal.ConsentGiven = false` **FIRST** → `OneSignal.User.PushSubscription.OptOut()` (the SDK's own
    model says "opted out"; with consent withdrawn its request cannot leave) → the log line (correct its words: it must
    not say more than the code does) → the new method with `auto = false`.
  - Every use of the switch, as its FIRST statement and under the lock of the new method's fields: counts one up in a
    private static field (the "moved" test) AND writes the marker false. The continuation tests "moved" and writes the
    marker true under the SAME lock, so a use of the switch and an answer can never cross (review by the lead before
    round 1: without the lock an answer could set the marker true right after an On cleared it).
  - The existing `try / catch` stays: a failed apply never takes the Settings page down.
- ONE new private static method (name it by what it does, e.g. `sendUnsubscribeIfOwed(bool auto)`), with its fields
  (`HttpClient` with a 15 s timeout, the busy flag, the clock of the last try, the switch counter, a "hooked" flag):
  1. read `enabled`, `done`, `oneSignalReady`, online (`Microsoft.Maui.Networking.Connectivity.Current.NetworkAccess ==
     NetworkAccess.Internet`), busy, `Environment.TickCount64` against the last try, and — only when ready — `Id` and
     `Token` of `OneSignal.User.PushSubscription`;
  2. whenever the unsubscribe is owed (Off and not done), sent or not: hook `Connectivity.ConnectivityChanged` ONCE per
     process (its handler calls this method with `auto = true`); `PushUnsubRules.atTrigger(…)` not `Send` → return;
  3. `Send`: set busy and the clock, remember the switch counter, send ONE `PATCH` (`HttpRequestMessage`,
     `StringContent` UTF-8 `application/json`) to `PushUnsubRules.url(SPIXI.Meta.Config.oneSignalAppId, id)` with
     `PushUnsubRules.body(token)`; a null url or body = no send;
  4. in the continuation: status = the HTTP status code, or 0 when the task did not complete; dispose the response;
     clear busy; `PushUnsubRules.atAnswer(status, enabled now, counter moved)`: `Done` → the marker true; `Send` → call
     this method again with `auto = false`; then ONE log line.
  - It never throws to its caller (its own `try / catch`; busy is cleared on every path).
  - It NEVER sets `ConsentGiven`, never calls `OptIn` / `OptOut`, and no other code builds a OneSignal URL.
- **Log lines (the gate): fixed words and integers only.** Exactly: `[NOTIFDIAG] push unsubscribe answer=<status>`
  (status = 0 or the HTTP code) and, in the method's catch, `[NOTIFDIAG] push unsubscribe failed: <exception TYPE name>`.
  NEVER the exception text or object (an HTTP exception can repeat the URL, and the URL holds the subscription id),
  never the id, the token, the url, the body. The smoke freezes the set of catches that log a bare exception
  (`scripts/smoke-test.mjs` about `:32522`): do not add one.
- Threading: `applyPushProviderPreference` runs on the UI thread, `initialize()` on the node's start thread, the
  continuation and the connectivity handler on other threads. Keep the shared fields safe with the simplest correct
  means (`Interlocked` / `volatile` / one lock); say in a comment what guards what.
- Comments: what and why, never history (R2). The comment block above `applyPushProviderPreference` says today that
  `ConsentGiven=false` "is documented to clear SDK state": § 2 shows it clears nothing — the rewritten block must not
  repeat it.
- ⚠ The cloud cannot compile this file. Name file:line of the SDK for every SDK member you call (in your return, for
  the packet); use only members that § 2 names or that already compile in this file (`OneSignal.User.PushSubscription`
  `.Id`, `.Token`, `.OptIn()`, `.OptOut()`, `OneSignal.ConsentGiven`). `System.Net.Http` types and
  `Microsoft.Maui.Networking.Connectivity` are used elsewhere in the app (`Spixi/MiniApps/MiniAppManager.cs:31`,
  `Spixi/Pages/Chat/SingleChatPage.xaml.cs:4249`): copy their exact spellings.

### 4.4 The tests and pins of item 1
- `scripts/csh/PushUnsubTests.cs` (the shape of `scripts/csh/NetPauseTests.cs` / `UnobservedLogTests.cs`): every row of
  both tables, every refusal of `url` and `body` (an id with a slash, a dot-dot, a query mark, 35 and 37 characters, a
  non-hex letter; a token with a quote, a backslash, a space, a control character, empty, 4,097 characters), the exact
  url and body texts, `GapMs` at its edges. Derive the cases from the tables, not from the code.
- `scripts/pins-pushoff/a-cs.mjs` (the export shape of `scripts/pins-bgpause/a-cs.mjs`; keys `a1 …`): a SOURCE-TEXT pin
  over the comment-stripped `SPushService.cs`, `SNotificationPrefs.cs`, `PushUnsubRules.cs`. It holds at least: (a1) in
  the Off branch `ConsentGiven = false` stands before `OptOut()` and before the call of the new method; (a2) `ConsentGiven
  = true` stands only in the On branch, and the only other write of `ConsentGiven` in the file is the preference line of
  `initialize()`; (a3) the marker is written true in exactly one place, inside the continuation, inside the lock, under `atAnswer(…) ==
  …Done`; written false in exactly one place, the lock at the top of `applyPushProviderPreference`, beside the count-up; (a4) the On branch calls `OptIn()` outside any `isInitialized` test; (a5)
  the text `api.onesignal.com` stands only in `PushUnsubRules.cs`, and `HttpMethod.Patch` once in `SPushService.cs`; (a6)
  the two log lines are the two fixed shapes and no log call of the new method passes the exception object, the id, the
  token, the url or the body; (a7) the marker's key and default; (a8) the new method contains no `ConsentGiven`, `OptIn`
  or `OptOut`; (a9) `Platforms/iOS/SPushService.cs`, `SettingsPage.xaml.cs` and `Node.cs` are byte-equal to the base
  (SHA-256, the values in the pin). **Its head states its LIMITS in its first version** (#1735): a source-text pin reads
  text, not behaviour; it cannot see what the compiler sees (a preprocessor branch, a partial class elsewhere, an alias);
  it holds the order of the named statements, not every path between them.
- `scripts/pins-pushoff/breaks-a.mjs` (the shape of `scripts/pins-bgpause/breaks-a.mjs`: a control, then ONE replacement
  per break in a temp copy, kinds `pins` and `csh`): one break per pin key and one per row of the two tables and per
  refusal class; each must turn exactly its key / its test red. Run it; give the `BREAKS: k/n` line.
- Before you return, read your new scripts for the three CodeQL patterns: an escape that does not escape the backslash;
  a regular expression with a misleading anchor (an alternation that an anchor binds to one side only); a `replace` of a
  multi-character pattern that is not repeated until nothing changes.
- Run only: `node scripts/run-pins.mjs pins-pushoff/a-cs`, `node scripts/run-csh.mjs`, your break runner, and
  `node scripts/cs-syntax-check.mjs` if it exists. NOT the full smoke (the lead runs it).

## 5 · Item 2 — the pins of the group avatar value (no app change)
The read (`/home/claude/scratch/avatar/report.md`): no value of another user reaches a picture address unchecked. C# is
what holds it: every avatar argument that `SingleChatPage.xaml.cs` sends is `""`, a placeholder name, a `data:image/…;base64`
text that C# encodes itself (`Utils.imageToDataUri`), or C#'s own avatar path (`getAvatarPath`: the avatars folder + the
Base58 address + `_128.jpg`); a group row's picture goes through `avatarForRow` → `setAvatarFor`, which the shell checks
with `AVATAR_URI_RE`. The shell does NOT check the row's own avatar argument (`resolveAvatar`), `setAvatar` or
`addContact`: that is inherited from the fork point and is recorded, not fixed here.
- `b-avatar.mjs` keys `b1 …`: **behaviour, on the BUILT chat shell in jsdom** (the shape of `scripts/pins-mediagate/a-shell.mjs`;
  wait for the shell as it does): a group chat with two senders; `setAvatarFor(address, <hostile>)` for each hostile value
  (`javascript:…`, `http://…`, `https://…`, `//host/x`, `file:///…`, `data:text/html,…`, `data:image/svg+xml,…`, a path
  with `..`, a value with quotes and angle brackets) then the rows of that sender with `""` as the avatar argument → no
  `img` in the document has a `src` (attribute or property) made from the hostile value and no element style has a
  `url(` of it; a REAL small PNG `data:image/png;base64,…` given the same way DOES show on that sender's row (so the pin
  cannot pass by drawing nothing). **Source text, on the C# side** (its LIMITS in its head): in the comment-stripped
  `SingleChatPage.xaml.cs` the group-row avatar is made only from the expressions the report names (`getAvatarPath(…)`,
  the two placeholder names, `Utils.imageToDataUri(avatar)`, `avatarForRow(avatar, resolvedSender)`), and `avatarForRow`
  sends `setAvatarFor` only with a value that starts with `data:` — hold the body of `avatarForRow` and the avatar block
  of the row builder by SHA-256 of their comment-stripped, whitespace-normalised text, so that a new source of the value
  cannot land without this pin turning red.
- `breaks-b.mjs`: per key one deliberate break; for the behaviour keys the break is in `src/shells/chat.html` (the
  `AVATAR_URI_RE` test of `setAvatarFor` → always true) followed by `node scripts/build-shells.mjs chat` in the temp copy;
  if the built shell then exceeds `CHAT_KB_CEIL`, choose a break that does not grow the file (for example replace the
  regular expression's test by `!!uri` at the same place). For the hash keys: one token changed in the C# block.
- Run only `node scripts/run-pins.mjs pins-pushoff/b-avatar` and your break runner.

## 6 · Interfaces between items
None: the two items share no file and no symbol. The lead adds ONE line to `scripts/smoke-test.mjs` after the
`pins-bgpause` line: `for (const mod of ['a-cs', 'b-avatar']) await (await import(new URL('./pins-pushoff/' + mod + '.mjs',
import.meta.url))).default({ …the same argument object… });` — so both modules export `default async function (ctx)` and
use only what that object gives.

## 7 · What each agent returns
- The list of files it CHANGED or made (the lead copies back only these).
- Per pin and test: the command, the green line, each break and its red line.
- Its count of new app C# code lines (item 1).
- For item 1: file:line in the SDK source of every SDK member the code calls.
- What it could not prove (⚠ C# UNCOMPILED).
- Anything it saw outside its scope: a note, not a fix.

## 8 · Integration order and checks (the lead)
Copy back per agent, changed files only → no pipeline (C#-only and pins; `build-shells --check` and `build-locales
--check` must still pass) → the registration line → both pin modules, CSH, the two break runners, `cs-syntax-check`,
`size-check`, `size-count` → the full smoke (expected: 8223 + the new keys) → the #46 loop → the export → the commits →
the base check → ONE push.

## 9 · Stage 2 (R4)
None: the batch adds no switch (#1321: a fix that closes a hole in our own switch P2 ships without a flag).

## 10 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|

## 11 · Changed after review round 1 (the contract as built; § 4 above is the first version)
| Finding (reader A, round 1) | Change |
|---|---|
| A held automatic trigger was dropped | `PushUnsubStep.Later`: `atTrigger` gives it when only the gap holds; the caller runs ONE deferred call (`Task.Delay(GapMs)`, one pending at a time), which cannot loop |
| The client followed redirects and kept cookies | `HttpClientHandler { AllowAutoRedirect = false, UseCookies = false }`; a 3xx is no proof |
| The continuation could leave busy set | nothing that can throw stands before the lock block |
| The Off branch skipped the app's call when `OptOut()` threw | the order is consent withdrawn → the app's call → `OptOut()` → the log line |
| Comments said more than the SDK does (`OptIn`, "the SDK transmits nothing" in `initialize()`) | reworded |
| A try that is owed but not sent wrote nothing | one more fixed log line: `[NOTIFDIAG] push unsubscribe owed, not sent` (not for automatic triggers) |
| The size gate (R5: no probe outside the dev fence) failed on the lead's first run on a commit: an added or edited line with the tag `[NOTIFDIAG]` is a probe line | the two diagnostic lines (`answer=`, `owed, not sent`) stand inside `#if SPIXI_DEV_COEXIST`; the catch's error line has no tag and is written in every build; the three existing `push provider …` lines are byte-equal to the base again (§ 4.3 asked to correct their words: withdrawn) |
| Before round 1 (the lead): the request carried the platform's default User-Agent | a fixed `User-Agent: Spixi` |

## 12 · Changed after review round 2 (scope A) and round 1 (scopes B and C)
| Finding | Change |
|---|---|
| Scope A, round 2: an automatic trigger that arrived while a try was in flight was dropped | `atTrigger` gives `Later` for `auto && (busy \|\| sinceLastMs < GapMs)`; a try in flight still gives `None` to the switch and the start |
| Scope B, round 1: the source pin `a-cs` passed 14 real mutations (its statement keys claimed more than they held) | the pin is a TRIPWIRE: `applyPushProviderPreference`, the unsubscribe fields + `sendUnsubscribeIfOwed`, `initialize()` and `registerEarly()` held whole by SHA-256, and exact token counts over every `.cs` file of `Spixi/` (the consent members, the marker and its key, the method name, the host, the HTTP calls); the named keys a1 … a10 only say WHICH rule a change broke; § 4.4 above is the first version of the pin |
| Scope B, round 1: 10 mutants of the rule file survived the tests | the edge characters of the token ranges, non-ASCII letters and digits, the dash positions one by one, a malformed app id, more status values, `GapMs + 1` |
| Scope C, round 1: the avatar pin did not depend on the anchors and the media-type list of the shell's check | 21 near-miss values, five positive controls, the gap key refuses the bare name; § 5 above is the first version |

## 13 · Changed after review round 3 (scope A) and round 2 (scopes B and C) — pins and records only, no app code
| Finding | Change |
|---|---|
| Scope B, round 2 (MAJOR): the pin's block finder took the first `{` after a signature, so an expression-bodied redirect of a held method stayed green | the finder fails closed: anything but white space between the anchor and the `{` gives an empty extract; a break per held method |
| Scope B, round 2: a second request that reuses `PushUnsubRules.url()`, a call spelled with a space before `(`, a write of an unsubscribe field or a new caller of `applyPushProviderPreference` outside the held texts were not counted | exact counts of `PushUnsubRules.url` / `.body`, `HttpClient`, the `…Async` tokens, `OptIn` / `OptOut`, the six unsubscribe fields, `applyPushProviderPreference`, `PushSubscription.Id` / `.Token` and the lower-case word `onesignal`; nine more breaks (161 in all: 113 on the pin, 48 on the rules) |
| Scope B, round 2: the harness helper `stripCode` is blind after a comment token in a quoted interpolation hole | named in the pin's LIMITS (no such hole in `Spixi/` today); the helper is older than this batch and is not changed here |
| Scope C, round 2: the avatar pin's gap key missed a verbatim `@avatar`; four one-character loosenings of the literal head of the shell's check stayed green | the gap key without `@`; four more near misses (26 in all), 34 breaks |
| Scope A, round 3: record details (a third microsecond window, inside the SDK; "runs once" was too strong) | P144, the gate row and the addendum corrected. The C# files are byte-equal to the tree that this reader read |

## 14 · Changed after review round 3 (scopes B and C) — pins only, no app code
| Finding | Change |
|---|---|
| Scope B, round 3 (MAJOR): the three breaks of the block-finder fix held a decoy member and were red with the old finder too | the breaks without the decoy; **the revert proof** for every fix of rounds 3 and 4: with the fix taken out of the pin, its break is no longer red as planned |
| Scope B, round 3: `PushSubscription?.Id` and an alias, the gate flags `oneSignalReady` / `isInitialized` / `isInitializing`, a new writer of `pushProviderEnabled`, a `.CS` file | the word `PushSubscription`, the three flag declarations and their word counts, the writes of the preference counted; ten more breaks (171 in all: 123 on the pin, 48 on the rules); LIMITS states the class "a token that no count names is not held" |
| Scope C, round 3 (MAJOR): the avatar pin's own block finder had the fault that round 2 fixed in `a-cs` only | the finder fails closed, break c15 (the revert proof holds) |
| Scope C, round 3: break c14 did not prove the gap-key fix; combined loosenings of the literal head of the shell's check | c14 as `out @avatar`, c14b the tuple form; six more near misses (32 in all), 42 breaks; LIMITS says what the samples do not hold |
