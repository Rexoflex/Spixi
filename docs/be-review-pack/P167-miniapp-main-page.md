# P167 · MINI APPS: THE BRIDGE LISTENS TO THE MAIN PAGE ONLY (batch revfix7)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (the platform code that every WebView navigation passes on Android, iPhone and Mac) | none (no key, seed, signing or payment code) | none (no verb, no push) | none | 4 min |

**Look here first:** `Spixi/Utils/MiniAppBridgeRules.cs` (the whole rule), then its two callers: `SpixiWebViewClient.ShouldOverrideUrlLoading` with
the request (`Spixi/Platforms/Android/WebViewRenderer.cs`) and `SecureNavigationDelegate.DecidePolicy` (`Spixi/Platforms/iOS/iOSWebViewHandler.cs`).

## What and why
The bridge of a mini app is a navigation of its page: `location.href = "ixian:…"` or `"xa:…"`, as the mini app SDK writes it. The guard drops a
navigation that the platform reports as not of the mini app's main page, unless it is a local file. Why: private note, 2960.

| Platform | How the main page is known | What is refused |
|---|---|---|
| Android | `IsForMainFrame` of the request | the call returns true; no Navigating event |
| iPhone, Mac | the target frame and the source frame | Cancel; no Navigating event |
| Windows | MAUI 10.0.71 raises its event from `CoreWebView2.NavigationStarting`, WebView2's event of the main page | no code in this batch |

The rule reads three facts: is this WebView marked as a mini app (`ClassId="miniapp"`), does the platform report the navigation as
one of its main page, does the address start with `file:`. A local file goes on in every case, so the files of a mini app load as before.

## Check → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A mini app stops working: its own page is not heard | a word that the main page sends as the SDK does is never refused | csh `MiniAppBridgeTests`; `pins-revfix7/bridge-run.mjs`. OWED: walk A-APP, W-APP |
| Our own pages change: a lost, doubled or late event | no marker → never refused; the call goes to the base method | `bridge-run.mjs`: 450 of 450 lines equal to a run over the code before the batch (280 of our own pages, 30 of the main page of a mini app, 140 of a client without a MAUI view). OWED: A-BUILD |
| The files of a mini app do not load | `file:` goes on, by the same test as `MiniAppPage.onNavigating` | csh; `bridge-run.mjs`; pin m4. OWED: A-FRAME |
| WebKit gets no answer, or two | Cancel through the one-shot `decide`, then return, before the base call | `bridge-run.mjs` (exactly one answer per navigation); pin m2 |
| A later edit goes round the rule | the callers, the order and the places that raise the event are pinned | pins m1–m3 |

## The limit that stays
iPhone and Mac name the frame that asks and the frame that is navigated; Android and Windows name only the second one. A web site does not load in a frame of a mini app there, by the rules for remote addresses. What a mini app itself puts into a frame is the author's to
fence: somebody else's HTML is shown as text, or in a frame with `sandbox` and without `allow-top-navigation`.

## As before
Every verb and its answer · Spixi's own dialog before a payment, a name action or a sign-in · the rules for remote addresses · the storage, the network data, Back.

## For authors of mini apps
Send bridge words from the main page of the mini app, as the SDK does (`location.href`).

⚠ C# UNCOMPILED here: `WebViewRenderer.cs`, `iOSWebViewHandler.cs` (the two classes were compiled and executed against stand-ins for the platforms' types). `MiniAppBridgeRules.cs` is compiled and executed.
