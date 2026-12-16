# P134 · C# TELLS THE CHAT PAGE "LOAD PICTURES AND GIFS" (batch mediagate)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW (it only closes: at worst a wrong word loads remote media as an absent page key did before) | none | none new: two fixed cap words on the EXISTING `setCaps` push of the chat page (#242 grammar); no verb, no push name, no argument | `MediaAutoFlags.AutoWord` (`flagMediaAutoWord`, absent = ON; a stored 0 acts only in dev mode), OFF = no word: the page key alone decides, as before | 4 min |

**Look here first:** `src/shells/chat.html:9087-9093` (`mediaWord`, `mediaAutoloadOn()`) and `:7796-7810` (`setCaps`) ·
`Spixi/Pages/Chat/SingleChatPage.xaml.cs:2051` (the caps line) · `Spixi/Utils/SpixiFlags.cs:1053` (`MediaAutoFlags`).

**DECISIONS:** #2283–#2286, #2291 (this batch) · #2168 (Damir: C# gives the value; its own batch; behind a switch) · #2054 (the finding) ·
#1312 / #1478 (own switch, old path = fallback) · #242 (the cap grammar) · #82 (a remote fetch tells the host the reader's IP).

## What the gate protected, and the hole
A received message whose whole text is a media URL of an allow-listed host (tenor / giphy media, `apps.spixi.io`) renders as a tile, and an app invite may carry a remote icon
URL (`chat.html` `buildMediaRow` :2990, `buildAppRow` :3464). Either one FETCHES on render unless "Load pictures and GIFs" is Off
— the fetch tells that host the reader's IP and the moment the chat opened (#82). The chat shell read the setting only from its
page store key `spixi.media.autoload`, and an ABSENT key read ON. An empty page store (a new WebView store, a wiped store, a
lost store; the batch `winstore` adds such routes on Windows) therefore loaded remote media with no tap for an account that set
Off. C# already kept a copy of the setting — `SAutoDownload.loadPictures` (`Spixi/Meta/SAutoDownload.cs`, key
`photoAutoDlLoadPictures`), written by `ixian:photoAutoDl:` (`SettingsPage.xaml.cs:1132`) and Off for a new account
(`LaunchPage.xaml.cs:815`) — but never told the chat page.

## The change
```csharp
// SingleChatPage.onLoad — the one changed line; setCaps is sent once per document, before loadMessages()
caps += mediaOriginCaps() + MediaAutoFlags.capWord(MediaAutoFlags.AutoWord, SAutoDownload.loadPictures);
// MediaAutoFlags.capWord(switchOn, loadPictures) => !switchOn ? "" : loadPictures ? ",mediaAutoOn" : ",mediaAutoOff";
```
The shell keeps ONE state, `mediaWord`, set only from the `setCaps` argument (never from `SPIXI_ENV.capabilities`):

| State | When | `mediaAutoloadOn()` |
|---|---|---|
| `wait` | no `setCaps` yet in this document | **false** — nothing loads by itself; no timer opens it (L157) |
| `off` | a list holds `mediaAutoOff` (Off wins over On in one list) | false — the page key cannot re-open it |
| `on` | a list holds `mediaAutoOn` | the page key's answer: false when it reads `'off'` (the stricter source wins), else true |
| `none` | a list with neither word, from `wait` only (switch OFF, or an older exe) | the page key's answer, exactly as before |

A later list without a word never undoes a word. When a `setCaps` changes the gate's value after the first render, the log
re-renders ONCE (folded with the existing `reply` re-render).

## What a wrong word could do
- A forged or wrong `mediaAutoOn`: the page key still closes it when it reads `'off'`; with an absent key it loads — exactly the
  behaviour before this batch. Nothing loads that did not load before.
- A missing word (the switch OFF, an older exe): the old path.
- `setCaps` never arriving (a C# failure in `onLoad` before the push): nothing remote loads by itself; a tap still loads one item.
- The words carry one bit the account already set; no page value, no address, no account data. The new log line is the fixed
  `[FLAGS] mediagate autoword=<0|1>` (once per process); a read of C#'s copy that throws reaches the existing line
  `SAutoDownload.loadPictures get failed: <exception type>` at each chat open (fixed words and a type name).
- A side effect that helps MAJOR #4 (the shared page-store partition: Windows open; MacCatalyst partitioned, device check owed):
  with the switch ON, a mini-app that writes `spixi.media.autoload = 'on'` (or removes it) can no longer re-open remote media in a
  conversation opened after C#'s copy turned Off. A chat document already open at that moment keeps its earlier word; there the
  key still decides until the conversation is opened again (route 5 below).

## What it does not close (a question for Damir, #2286)
The word is only as true as C#'s copy, and the copy is filled from a PAGE value: the Settings shell sends its own reading of the
page key with every `ixian:photoAutoDl:<setting>:<0|1>` (`settings.html:1688`, sent when the media switch flips `:1843` and when
the auto-download pick changes `:1855`; C# stores it, `SettingsPage.xaml.cs:1127-1132`). So "account set Off, word says On" has
at least these routes; in each one the chat loads only what it loaded before this batch (word On + an absent key = the old
expression):
1. an empty store, then the user changes the auto-download pick in Settings → `:1` → the copy turns On;
2. a mini-app that shares the page store (MAJOR #4: Windows) removes or overwrites the key; the Settings row then
   reads On and the next pick change turns the copy On (before this batch the chat opened at once; now only after that action);
3. an Off set under an exe without the `photoAutoDl` cap never wrote the copy: absent = true;
4. a read of the copy that throws returns true (`SAutoDownload.cs:56-60`); a failed write of the copy (`:68-71`), a verb C#
   rejects (`SettingsPage.xaml.cs:1129`) and a media flip before the Settings page knows the `photoAutoDl` cap
   (`settings.html:1843`) leave the old value;
5. a chat document that was open BEFORE the user set Off keeps its word (`on`): C# sends the word once per document and the
   `ixian:photoAutoDl:` handler tells no open chat page (unlike `photoPreviews`, `SettingsPage.xaml.cs:1120`); there the key
   alone closes it, and a mini-app that then writes or removes the key re-opens it until the conversation is opened again.
Routes 1 and 2 need a user action in Settings. The settings shell is outside this batch; the fix (option C of the contract, or C#
seeding the Settings row, C# not raising its copy on a pick-only send, or C# re-sending the word to open chat pages when its copy
changes) is a ruling owed before `winstore` ships (#2286).

Two limits inside the chat page (unchanged mechanisms, now written down): an Off set while a chat is open holds at the next render
for a GIF not loaded yet in that conversation — a URL that already loaded stays open (`loadedMedia`, `chat.html:2990`, inherited);
and an On set while a chat is open does not reach it (C# sends the word once per document): it stays tap-to-load, and an offer
preview C# sends meanwhile is dropped, until the conversation is opened again.

The log tag: `[FLAGS] mediagate autoword=<0|1>` (this switch) is not the `mediagate=` token of the older line
`[FLAGS] securepass=… mediagate=…` (`S16PassRules.cs:52`, the switch `MediaInputGate` of P25). Two switches, two lines. The Developer page row named `mediagate` (`ixian:devflash:mediagate`) is that OLDER switch
(`MediaInputGateKey`, `DevPage.Dev.cs:22`, `:37`), not this one; this switch had no Developer row (#2287) until P137 gave it the row `mediaautoword` (#2318).

## Shape and compatibility
An older shell ignores the two words (`bridge.capabilities[c] = true` for any word; nothing reads them). An older exe sends
neither: the shell waits for the first `setCaps` (every exe since the tip result sends one in `onLoad`), then the key decides.

## Tests
Pins `pins-mediagate/a-shell` (the BUILT chat shell, real pushes, an in-memory page store: 0 remote `<img>` src writes for
`wait` / `off`, one per tile for `on`, both key states for `none`, one tap = one item, the stricter source, the list-only rule,
later lists, a store that throws; in a4, every pending timer and frame run before the closed check, with the clock unmoved — a deadline timer, a timer in the Off state and a string handler are not covered, #2291; an end-state sweep of the
document for remote media) and `b-page` b1–b4 (source text of the call site and the block; limits in its head); 24
deliberate breaks (`pins-mediagate/breaks.mjs`, by hand: each red for exactly its reason); csh `MediaAutoTests` (10: the word
for each mirror value and switch state; absent = ON; a stored 0 only in dev mode; the `[FLAGS]` line).
⚠ `SingleChatPage.xaml.cs:2051` is UNCOMPILED until CI's Windows job; walk `docs/walk-mediagate.md`.

**ONE question for you:** is `SAutoDownload.loadPictures` the right authority for this bit, or should the account's copy move
into a store that "Delete all data" and a restore treat the same way as the page key?
