# BE cutover brief — deferred C# asks

> ★ 2026-10-11 (#1320): **for the BE review, read `docs/be-review-pack/README.md` first** (Core asks: `docs/be-review-pack/core-asks.md`). Where this doc and a packet disagree, the packet is current (checked at 387ca78b).

*The running list of C#/bridge changes intentionally deferred while we wire the redesigned frontend to the FROZEN bridge (zero C# change). Strategy (Damir, 2026-07-07): max out the zero-C# surface → get the whole app working + tested → then ONE focused BE pass against a working app. Nothing here blocks the frontend; each item is an enhancement to raise fidelity or unlock an inline action.*

*Add rows as we hit them; this becomes the BE work order. Sources cited file:line. Related: `docs/chat-batch2-spec.md`, DECISIONS #179.*

---

## ★ STATE VERIFICATION — 2026-09-06 (read this first)

Every row in this file was checked against the tree at commit `e4ae4c4c` plus the uncommitted
handover-sweep fix batch. A row's state is what the code says, not what a doc says. Where a row
had landed elsewhere and was never marked here, it is marked now, with the anchor that settles it.

| marker | meaning |
|---|---|
| `~~ID~~` + ✅ **LANDED** | the C# (or the FE half) is in the tree. Nothing to do. |
| ⚙ **PARTIAL** | part of the row shipped. The residual is named in the row. |
| ⛔ **MOOT** | the surface the row asked for no longer exists. |
| (no marker) | still OPEN. |

**Rows whose state changed at this verification** (all verified by reading the code, not a doc):
C9 · C15 · CH3 · CH4 · W7 · W9 · S5 · S6 · S7 · S13 · CI3 · CI5 · CO2 · L1 · L3 · L4 · L5 · L7 ·
N1 · N3 · §5 repoint · Track C · W10 · NT1 · PV1 · SPLASH-ART. The four `C18` rows are merged into
two. `N3` was truncated mid-word and is written out in full below.

**⚠ The rows this file classes as blockers are LISTED IN ONE PLACE at the end of this file
(§ Blockers).** That section holds **15** rows, and **all 15 are still open**. Two of the 15 were
ADDED at this verification (`CORE-4` and `H-6`). Three rows LEFT the blocker list at the same
verification: `C15` and `MAJOR #6(a)` are fixed, and `CH3` is demoted. The count 13 came from
`docs/release-readiness.md`, which had never enumerated the set. Read § Blockers before any
other section.

---

## Ground rules for the BE pass
- **Every arg-signature change lands JS + C# in the SAME commit** (the WebView handler and the `Utils.sendUiCommand(...)` call site must agree).
- **No signing/broadcast moves into the WebView.** SECURITY.md invariant: shells emit intent, C# signs. Inline-pay etc. stays a confirm-page open unless BE builds a signed path.
- Prefer **additive args** (append to the end of existing `sendUiCommand` signatures) over new commands, to keep the change surface small.

## Chat surface

| # | Type | Ask | Why | C# touch point | Effort |
|---|---|---|---|---|---|
| C1 | **Payments** | Add a stable `statusEnum` (`actionable\|pending\|processing\|failed\|completed\|declined\|canceled`) + `kind` (`request\|sent`) to `addPaymentRequest` / `updatePaymentRequestStatus`. | Today role/status live only in the **localized `title`** + a 2-value `statusIcon` (`fa-clock`/`fa-check-circle`). Mappable but lossy; a real enum lets the redesigned card show correct role + colored status badge. | `SingleChatPage.xaml.cs:1310/1314/1361/1365/1665` (add args, compute from `FriendMessage`/activity status) | ~1–2h |
| C2 | **Payments** | Send `fiat` + an `insufficient` (balance < amount+fee) flag to `addPaymentRequest`. | Card supports a fiat sub-line + a "not enough IXI" disabled-Pay note; both are C#-known, absent from the current args. | same call sites | ~1h |
| ~~C3~~ | **Payments (inline Pay)** | *(✅ LANDED #523 (the wallet pass) — `ixian:payRequest:<msgIdHex>` on SingleChatPage → `SPayments.handlePayRequest`: the extracted WalletContactRequestPage.onSend body + a NATIVE confirm + PA1 + the missing null guard. The in-card Pay acts in place; the confirm screen is the native dialog, so the money-confirm step SURVIVED the inline move. Old exe: cap absent → `ixian:viewPayment` unchanged.)* | done | done | done |
| C4 | **Calls** | *(✅ LANDED batch 1 #208 — args 5–7 `outgoing`/`missed`/`durationSecs` added at SingleChatPage.xaml.cs:1518-1525, VoIPManager untouched; FE derives card side from `outgoing`, duration from raw secs, legacy "(m:ss)" parse = old-exe fallback, nudge kept for missed AND no-answer.)* **OPEN (Damir finding 3, bubble-polish batch):** "Tap to call back" shows while the call is still ACTIVE — the card is built from the initial `voiceCall` message and never learns live state; the nudge should appear only once the call is DONE (needs an active-state signal or defer to `voiceCallEnd`). | `addCall` was lossy: couldn't tell missed vs answered vs duration; card needs them. | `SingleChatPage.xaml.cs` `addCall` call site + `VoIPManager` | ~½ day |
| C5 | **Reactions** | *(✅ LANDED batch 1 #208 — `updateReactions:1624` trailing arg = `;`-joined KEYS the local user reacted with; own address mirrors the like case, blind groups via `GroupChat.DeriveGroupAddress`; FE honors it exclusively when present (#209), `myLikes` = old-exe fallback.)* **CONTRACT (pin for any future exe):** the own arg is `;`-joined reaction KEYS (e.g. `like`), NOT `key:count` — `parseReactions` does `ownKeys.has('like')`; sending `like:1` would break own-state. | Bridge previously sent only `key:count` → pills couldn't show "you reacted". | `updateReactions` (xaml.cs:1602) | done |
| C6 | **Reactions (tips)** | Confirm/normalize the **tip** reaction token. Today it's `tip:<txid>` (xaml.cs:979), aggregated as `tip:<txid>:count` — a txid, not a display amount. | Shell omits tip pills in v1 (won't render money it can't format). Either send a preformatted amount, or document the txid→amount lookup. | `updateReactions` + reaction storage | ~1h + decision |
| C7 | **Apps (decline + Get URL)** | **★ S8 (#1233) SUPERSEDES (a) and the OPEN notify ask:** Decline is now the C# verb `ixian:appDecline:<id>` → Core's EXISTING `appRequestReject` (1:1: silent — pending + server copy, push OFF; group: local only; no new stream message), and the declined state is kept by C# (`SAppDeclines`, one app preference) — NOT localStorage: the shell's `spixi.app.declined.<peer>` list is gone. The text below is the #214 history. *(✅ LANDED batch 3 #214. **(a) decline = FE-LOCAL, NO C# verb** (Damir: "feels weird that it just disappears" → show a persistent "Declined" card, not a vanish). The invite STAYS and flips to a terminal `'declined'` state; declined message-ids are remembered per peer in localStorage (`spixi.app.declined.<peerAddress>`, same pattern as `myLikes`) so it survives a C# re-flush (loadMessages re-pushes the invite) + re-open. FE only: `chat.html` `declinedApps` set + `loadDeclinedApps()` (per-peer reset in `onChatScreenReady`) + `declineApp(id)`; `buildAppRow` renders `'declined'` and withdraws the handler once declined; `typed-bubbles.js createAppBubble` adds the terminal `'declined'` state (sub "You declined this invite", no action buttons). Decline shows on INCOMING invites only ('invite'/'missing' states); own invites keep Cancel. **No sender notification, no message deletion.** (b) `MiniApp` ctor now remembers the source `app_url` in `.url` when no explicit `url=` line was parsed (`url==""&&IsValidUrl(app_url)`) → `getAppInfo` emits `id||url||name`, invite carries a usable install URL; fixes the fetch()/extractAppInfo() paths that dropped the origin. **C7 follow-up (Damir F5 2026-07-09):** (i) **dead "Get app" fixed** — an invite with an EMPTY install URL rendered a Get-app button that silently no-op'd (`installApp` with "" → C# `fetch` rejects); FE now passes `onGet` ONLY when `rec.appInstallURL` is non-empty (`buildAppRow`) and `createAppBubble` renders Get app only when `onGet` present (no dead button; Decline still shows). **Caveat:** C7(b) only populates the URL for apps FETCHED after the fix — an app installed before it has an empty `url` persisted and reloading can't recover it, so its invites stay URL-less until the app is **re-installed from its URL**. (ii) **app-icon nicety** — the invite now also carries the app IMAGE url (`getAppInfo` → `id||url||name||image`, additive/backward-compat; `mini_app.image` is absolute for URL-installed apps); the receiver uses it as the icon for an app it doesn't have (SingleChatPage Missing branch, `http`-prefix gated → excludes relative `icon.png`); FE renders it as `<img>` with a rocket `onerror` fallback. **PRIVACY (gated — Damir "privacy first" 2026-07-09):** rendering that remote icon on invite RECEIPT auto-fetches from the publisher's host → reveals the receiver's IP before install consent (#82 class, a NEW auto-fetch surface). **Gated behind the existing media-autoload pref** (`mediaAutoloadOn()`, `spixi.media.autoload`): a REMOTE (`http(s)`) icon renders only when media autoload is ON (default), else falls back to the rocket; local installed-app icons are never remote so never gated. The single media opt-out now also suppresses the publisher icon. (If app-icons should default OFF even with media ON, that's a further tweak — not done.) **C7 in-session fix (Damir F5 2026-07-09 — "after joining + returning to chat, the card still shows Decline/Join"):** the invite card never reflected an ACTIVE session — C# only reported `app_state ∈ {"", "Missing"}`, so a re-flush after joining still mapped to `invite` (re-offering Join). Fix (JS+C# co-change): `SingleChatPage` installed-branch now sets `app_state="Minimized"` when `am.getAppPage(friend.walletAddress, app_id) != null` (a live session with this friend for this app; `MiniAppPage.hasUser` matches on `friendOrGroup.walletAddress`); FE `appStateFrom` maps `'Minimized'→'in-session'` (Resume card, `onResume`→`joinApp`); `createAppBubble` gates the End-session button (no bridge verb) so no dead button. Round-trips: close the app (`removeAppPage`) → next reload `getAppPage` null → back to `invite`. **Logged (pre-existing, not blocking):** (1) `onJoinApp` always `new MiniAppPage` (no dedupe, MiniAppManager has no reuse path) → Resume spawns a NEW session rather than re-showing the minimized one — same as the old Join; a real "resume existing session" needs a bridge-level reuse in `onJoinApp`. (2) `getAppPage`'s `hasUser` also matches a GROUP session containing this friend for the same app_id → a 1:1 card could show Resume for a non-1:1 session (edge; invites are 1:1). **C7(b)+image+in-session = the C# changes in this row (decline is FE-only).** #46 reviewer CLEAN (all batches), code 0 MAJOR/MINOR.)* **OPEN (future BE, Damir 2026-07-09):** a **decline-notify variant** (signal the inviter so their pending app session/invite reflects the decline) is wanted later — that WILL need a new C# stream message (StreamProcessor / Ixian-Core is read-only) → its own row when built. | (b) `MiniApp.cs` ctor · (a) FE-only: `chat.html` + `typed-bubbles.js createAppBubble` (★ S8: `SingleChatPage.onAppDecline` + `SAppDeclines`) | done · notify = done in S8 #1233 (Core's `appRequestReject`, silent) |
| ~~C9~~ | **Tip in bots (BUG)** | *(✅ **LANDED #348 (W8)** — verified 2026-09-06 in `SingleChatPage.onContextAction`, `case "tip"`: the `friend.bot ||` early return is GONE. A bot or a group now falls into a fail-closed metadata test (`friend.metaData?.botInfo` null → refuse) and then into a `hideParticipantAddresses` test, so a BLIND room still cannot tip while a normal bot room can. The dead sender-resolve branch the row cited is now the branch that carries the bot case. The row's premise — "the early-return is a bug" — is confirmed and closed.)* Original ask: remove `friend.bot ||` from the tip guard so bot-channel messages can be tipped again (legacy parity). | `onContextAction` tip case **returns early for `friend.bot`** (xaml:942), but the very next block (xaml:951–955) resolves `msg.senderAddress` *for bots* — a dead branch that proves bot-tip was intended. The early-return is a bug; Damir F5: "on Bot we now can't tip, legacy could." FE keeps tip hidden in bots (no dead action) until this is removed. | `SingleChatPage.xaml.cs:942` (drop the `friend.bot ||`) | trivial |
| C8 | **Reactions (more emoji) — 🟡 NEEDS IXIAN-CORE (BE recommendation, #215).** | *(⛔ BUILT then REVERTED — arbitrary emoji reactions require an **Ixian-Core change**; kept as a BE rec.* **Empirical finding (Damir 2-state F5, same session on chat re-enter):** the core reaction layer persists ONLY the `like` key for user reactions — `like` survives a reload, every other key (raw emoji AND ASCII shortcodes like `joy`/`fire`) renders LIVE (optimistic pill) but is DROPPED by core, gone on reload. `tip:`/`fileReceived:` persist because they're app/system-added, not user `addReaction` via `contextAction`. So the app-layer `contextAction` + `updateReactions` (already serialize any `key:count`) are NOT the blocker — **`Friend.addReaction`/`ReactionMessage`/reaction storage in Ixian-Core only round-trips `like` for user reactions.** **BE ask:** make the core reaction store persist arbitrary reaction keys (or a defined emoji set) for user `addReaction`, then: C# add a `case "react"` in `SingleChatPage.onContextAction` (`data`=key, mirror `like` incl. blind-group derived address; `addReaction(new ReactionMessage(msg_id, data+":"))` + `sendReaction(...,data+":")`), and flip the FE back on (menu → the 6-emoji set, `reactToMessage(id,emoji)` maps ❤️→`like`/else→ASCII shortcode key, `parseReactions` maps key→emoji). **Full FE+C# implementation was written, #46-CLEAN, and reverted to heart-only pending this core change** — re-apply from DECISIONS #215 when core lands.)* | Damir F5: "can we have more reactions?" | **Ixian-Core** reaction store (persist non-`like` keys) + then `onContextAction` `react` case + `chat.html` | 🟡 BE/core |
| C12 | **Paste-to-send image (§8 verb — DEFERRED to the full Desktop pass, Damir 2026-07-09)** | Add `ixian:attachData:<mime>:<base64>` (or an `ixian:attachClipboard` no-arg variant that reads the OS clipboard C#-side to avoid a huge string arg — see spec §5). C# decodes → writes a temp file → feeds the EXISTING `TransferManager` send (the "I already have the bytes, skip the native picker" variant of `ixian:sendfile`, chat.html:1144); optionally return the assigned `fileid` for the outgoing progress bubble. FE half is zero-C# (paste capture + canvas WebP/JPEG compress + composer thumbnail via `setComposerContext`), desktop-gated. Received image renders inline once the **media flag** lands (already logged **A8**/#81/#82) — until then a normal file bubble (functional). Not architectural; the compression is a plain client-side canvas re-encode, no exotic protocol. **Full spec:** `docs/paste-image-spec.md`. | Desktop users expect to paste a Win+Shift+S snip straight into the composer; today attachments require the native file picker. | `SingleChatPage.xaml.cs` dispatch (new `attachData`/`attachClipboard` branch → temp file → `TransferManager`) + media flag (A8) | ~2–3h + media flag |
| C13 | *(✅ LANDED batch 2 #213, CORRECTED — Damir F5: `addCustomString` does NOT reach these shells. The redesigned self-contained shells build `window.SL` from their BUNDLED dictionary (`window.SpixiStrings.get()`, chat.html:233), NOT from `*SL{}` placeholder substitution — so a C# custom string is a dead end here (theme/config also come via other channels, e.g. `data-theme` from localStorage, and every existing C# datum reaches these shells as a `sendUiCommand` PUSH). Fix = a bridge push, matching every other row: C# `Utils.sendUiCommand(this,"setSelfNick", IxianHandler.localStorage.nickname)` in `SingleChatPage.onLoad` (right after `onChatScreenReady`, :490), + a `setSelfNick(nick)` shell handler that sets `selfNickPushed`, `invalidateMentions()` + `updateMentionFab()`. `selfMentionKeys()` now reads the pushed nick first (SL/env kept as demo fallbacks). Shell-only FE (no component change → build-shells, NO bundle rebuild). **NOTE for future rows:** never use `addCustomString` to feed a redesigned shell — always `sendUiCommand`.)* **Local user's own nickname to the chat (unblocks self-mention + @ FAB)** | Push the LOCAL user's nick so the chat shell can identify "me". Simplest = `SpixiLocalization.addCustomString("SelfNick", IxianHandler.localStorage.nickname)` (baked into `window.SL.SelfNick`, zero runtime, mirrors `devMode`/theme customs) — the shell already reads `window.SL.SelfNick` / `SPIXI_ENV.selfNick`. Unblocks: **self-mention stronger styling** (`data-self` in the bubble highlighter) and the **@ jump-to-mention FAB (#8)** (counts/cycles mentions of the local user). Highlight-all + the composer @-picker work WITHOUT it; only self-identification is gated. End-state = the structured mention payload (CH5) which would carry an explicit self flag, but the nick custom-string is the trivial interim. | The shell has only the PEER identity (`setNickname` = peer nick); `IxianHandler.localStorage.nickname` is never sent to the chat WebView. | `SpixiContentPage`/startup `addCustomString("SelfNick", …)` (or a `setSelfNick` push on chat load) | trivial |
| C11 | *(⚙ CANDIDATE FIX LANDED batch 2 #213 — needs Damir 2-device F5 to confirm.)* **Group delivery ticks (BUG — Damir finding 4, 2026-07-09)** | Own GROUP/bot messages stay on the clock ("sending") and never advance to delivered/read. **Investigation (app-layer, this session):** (b) is CONFIRMED CORRECT — `chat.html updateMessage`→`upsertText`→`statusFrom`→surgical `setMessageStatus` applies ANY pushed status change (and preserves a reacted payment/file row's `kind`, no text-corruption). The GAP is (a): the app-layer `msgReaction` case (`StreamProcessor.cs:464-476`) pushes only `updateReactions` (pills) + `updateChatReaction` (excerpt), **never `updateMessage`** — so when a group `received:`/`seen:` aggregate flips the target message's flags in the model (`Friend.addReaction`→`setMessageReceived`/`setMessageRead`, Ixian-Core Friend.cs:1017-1030, read-only), the OPEN chat's tick never refreshes. 1:1 works because it uses the separate `msgReceived`/`msgRead` codes (`StreamProcessor.cs:447-457`) which DO call `updateMessage`. **Fix landed:** in `SingleChatPage.updateReactions(byte[] msg_id, int channel):1631` (the single funnel for both inbound network reactions via `UIHelpers.updateReactions` and the local like/tip path), after `updateReactions(fm)` also call `updateMessage(fm, channel)` — maps the aggregate to the tick. One line, app-layer only, idempotent for ordinary reactions (unchanged flags → FE no-op), channel-guarded, and covers "stuck on clock" since `statusFrom` promotes to delivered/read the moment a `confirmed`/`read` aggregate lands even if `sent` never flipped. **The ONE assumption Damir must confirm at F5:** that the `received:`/`seen:` aggregate actually FLIPS the model flags by the time `updateReactions` runs (H1). If the ticks now advance on a 2nd-device read → done. If STILL stuck → the flags aren't flipping for group/bot (H2, server-ack model) → that's Ixian-Core work (map the aggregate→tick inside core), out of the app-layer's reach. NOT caused by #208's direction fix. | Group senders get no delivery/read confirmation. | `SingleChatPage.updateReactions:1631` (landed) + confirm `Friend.cs:1017-1030` flag-flip at F5 | landed; F5-confirm |
| C14 | **Link previews — OG thumbnail/title card in bubbles (Damir F5 2026-07-10) — ★ SECURITY-FLAGGED → HUMAN BE REVIEW BEFORE BUILD (#232)** | Damir wants links in chat to show a thumbnail / OG-image card. **Client-side unfurl is a dead end:** `fetch()` of arbitrary origins from the WebView is CORS-blocked (#190 finding) AND auto-fetching a page on RECEIPT leaks the receiver's IP to the link's host (#82 class). Options: **(a) RECOMMENDED — sender-composed preview (§8/#82, Signal model):** the SENDER unfurls at compose time (they're navigating there anyway), embeds `{url, title, domain, image-thumb}` into the message payload; the receiver renders the card with ZERO network fetch. FE card is ALREADY BUILT + gated (`c-bubble__linkpreview`, message-bubble.js `linkPreview` param — title/domain/48px thumb). Needs: C# compose-side unfurl + payload carriage (app-layer message data; confirm Ixian-Core message size headroom for a small thumb) + push args on `addMessage`. Receiver-side render can additionally respect the media-autoload pref. **(b) sender sends title/domain + og:image URL, receiver loads the image** — lighter payload, but the receiver fetches from a sender-chosen host = IP leak on render. NOT a new leak class though: it's exactly the #190/#206 media-autoload posture (remote GIF/image tiles already client-fetch under the default-ON `spixi.media.autoload` pref) — IF the standing #82/#190 sign-off blesses that posture, (b) can ride the SAME pref as an interim. Still weaker than (a): attacker-chosen image host + image-decoder surface in the chat WebView (contained by ★ isolation, but real). **(c) unfurl proxy service — rejected** (a metadata-seeing server contradicts the P2P model). **Why nothing is possible zero-C#:** the receiver cannot even DISCOVER og tags client-side — reading cross-origin HTML is CORS-blocked, so there is no FE-only thumbnail, gated or not. Recommendation stands: **(a)**; (b) only as a BE-blessed interim under the media pref. Spoof note for either: preview content is SENDER-controlled → always render the true domain prominently + keep the confirm modal showing the real URL (shipped #231c). Interim FE state (shipped #231c): linkify catches www./bare domains, long URLs display middle-truncated, confirm modal shows the full target. | Bare links are the #1 shared-content type; a text-only bubble reads unfinished vs TG/Signal. | §8 proposal + `SingleChatPage` compose path + message payload | BE review first |
| ~~C15~~ | *(✅ **LANDED 2026-09-06, the handover-sweep fix batch** — both halves. Verified in `SingleChatPage.onNavigating`, the `ixian:openLink:` branch: (a) the `WebUtility.HtmlDecode` call is DELETED, and the branch comment now states that `link` is parsed once, tested once and opened, byte-identical to the string the confirm modal showed; (b) a FAIL-CLOSED scheme allow-list replaced `link.Contains("://")` — only `Uri.UriSchemeHttp` and `Uri.UriSchemeHttps` reach `Browser.Default.OpenAsync`, and the SAME `Uri` object is tested and opened. The refusal logs the scheme only. **This closes security-review MAJOR #3, which was one of the gate's three "ours" rows.** ⚠ The second host of the same sink on `SettingsPage` got the identical guard — see S13.)* **Link-open confirm-modal SPOOF via HtmlDecode (Opus re-audit #235) — ★ was SECURITY-FLAGGED (#232)** | The chat "click a link → confirm modal shows the true target → open" flow (the #231c anti-spoof mitigation) is DEFEATED at the C# sink. `SingleChatPage.xaml.cs:334-347` handles `ixian:openLink:<url>` by running `WebUtility.HtmlDecode(link)` **after** the FE confirm modal already displayed the pre-decode URL, then `Browser.Default.OpenAsync(new Uri(decoded))`. A hostile contact sends plain text `https://paypal.com&commat;evil.example.com/login` — `URL_RE` matches it, button/title/confirm-modal all show the paypal-leading string, but HtmlDecode turns `&commat;`→`@` so the opened host is `evil.example.com` (userinfo trick). The user's only defense (the modal) shows a string that is NOT where they navigate. **Fix (C#):** (a) do NOT `HtmlDecode` a URL destined for `OpenAsync` (the FE already sends the exact target), OR decode BEFORE the FE shows it so the modal is truthful; (b) add an **http/https scheme allowlist** at the sink (`:337` only checks `.Contains("://")` — a `file://`/`javascript://` from any future FE caller reaches `OpenAsync`; not reachable from linkify today, latent). FE MINORs ride separately (fable brief): `displayUrl` truncation can hide a userinfo host; a ~50KB crafted no-TLD token makes `linkifyInto` O(n²) → chat-pane freeze (length guard). | Damir F5 #231c + Opus re-audit #235 | BE review first (C#) |
| C10 | **Payments (fulfilled request = two cards — UX/link)** | **Scenario confirmed** (Damir F5 2026-07-08, 2 accounts / 2 machines): A sends a payment **request**; B reacts + **pays**. On **A's** screen the request card ("Payment Request Sent", 1.02 incl. fee) then sits **above a second "Payment Received" card** (1, net) — same time, both Pending. Damir: "should be one." Ask: when a request is fulfilled, **collapse into the single request card updated to Paid/Completed** instead of spawning a separate received-funds card. | FE renders **one card per C# message** (`addPaymentRequest`→`upsertPayment`, keyed by unique `hashToString(message.id)`; no optimistic bubble). The request (`requestFunds`, `SingleChatPage.xaml.cs:1268/1332`) and the fulfilling payment (`sentFunds`, `:1340/1387`) are **separate messages with separate ids/txids** and **no linkage** is pushed to the WebView, so the shell can't know card B fulfills card A. `updateRequestFundsStatus(msg_id, txid, status)` already exists (`:1673`) → the intended path is likely to **update the request card in place** on fulfillment and **suppress the standalone `sentFunds` card** for a payment that answers a known request. Needs a BE decision: (a) send the originating request's `msg_id` on the `sentFunds` message so FE can merge, or (b) C# updates the request card + omits the duplicate `sentFunds` push. **No FE-only dedup** (collapsing by amount/time would hide legitimately-distinct payments). | `SingleChatPage.xaml.cs:1268`/`:1340`/`updateRequestFundsStatus:1673` + the `sentFunds`↔originating-request linkage in `FriendMessage` | decision + ~2–3h |
| C16 | **Remote delete is NOT persisted (core keeps the message) — found by the Opus #46 loop over #253 (DECISIONS #255)** | A peer deleting a message reaches us as `SpixiMessageCode.msgDelete` → `StreamProcessor.cs:459-462` → `UIHelpers.deleteMessage:69-77`, which **only pushes UI** (`getChatPage(friend)?.deleteMessage(...)` → `SingleChatPage:1727` = a WebView command) and sets `shouldRefreshContacts`. **`friend.deleteMessage(...)` is never called** — only the LOCAL menu delete does that (`SingleChatPage.xaml.cs:1146/1154`). Consequences: (a) the bubble disappears **but comes back on the next chat open** (`loadMessages` re-reads core); (b) `metaData.lastMessage` still points at the "deleted" message, so the chats-list excerpt keeps showing it. The Q12 handshake deliberately does **not** paper over this (it is latched to LOCAL deletes only — a hint written for a remote delete could never expire, and would fight the message that reappears). **Ask:** call `friend.deleteMessage(...)` (+ recompute `metaData.lastMessage`) in the `msgDelete` path so a remote delete is persisted like a local one; the FE then needs no change (C# re-flushes on `shouldRefreshContacts`). **★ Damir field repro 2026-08-17 (#374 session): multi-delete in a GROUP — the two new-Spixi devices showed the messages removed (UI push), the LEGACY client in the same group kept ALL of them (its core was never mutated; it shows the truth of its store). Expect the new-Spixi PEER device to resurrect them on the next chat open too — consequence (a). This row is now field-confirmed cross-client, not just loop-derived.** | `Spixi/Network/StreamProcessor.cs:459-462` · `Spixi/Utils/UIHelpers.cs:69-77` (mirror `SingleChatPage.xaml.cs:1146-1159`) | ~1h |
| C17 | **Pending (unapproved) contact — no state flag + no cancel-request path** (Opus #46 loop over #253) | M5 lit the contacts-picker "request sent" badge, but a pending contact tapped in the **directory** opens the FULL profile (`ixian:details:` → `contact_details.html`) with **no cancel-request affordance** — `createPendingContact` (the minimal profile with ONE "Cancel request" action, #153) is built but unmounted because C# pushes **no approved/pending flag** on `addContact` (`HomePage.xaml.cs:1150-1183`), and `ixian:undorequest` is a SingleChatPage verb. Rides the existing §9 **addContact type/state-arg** ask (which also fixes the Q5 residual: a zero-message group with a custom avatar is invisible to the FE group filter). **Ask:** add a state/type arg to `addContact` (approved / pending / group / bot) — one arg closes three FE gaps. | `HomePage.xaml.cs:1150-1183` (`addContact` args) + a `cancelRequest` route reachable from ContactDetails | ~1–2h |
| ~~C18~~ | **✅ CLOSED — one row, two stages, in order.** **Stage 1, LANDED #265:** ✅ **LANDED #265** — `SpixiContentPage.getLivePages()/broadcastCallState()/broadcastCallBar()/broadcastHideCallBar()`: call state now pushes to EVERY live WebView (nav stack + overlay stack + detail content) instead of `NavigationStack.Last()`; `updateScreen` clears the one-shot `refreshAppRequests` flag then BROADCASTS (was: first-ticked page consumed it). VoIP's 7 stack-last pushes repointed. Fixes: ring inside a conversation · **C19** (outgoing call from a chat now shows the bar) · stale bars. Desktop = every visible pane rings ⇒ near-full-viewport (a native cover remains the alternative if the seams read badly — Damir dial). **(b) return-to-call address arg → superseded by C22 (#270: the address already rides the native surface's `setCallUi` push; what's missing is a nav ROUTE from CallPage).** **Stage 2, SUPERSEDED #270:** **✅ SUPERSEDED #270 — the per-WebView delivery question is MOOT: calls present on the ONE native CallPage surface; no shell receives call pushes. The return-to-call half became C22 (nav verb — the address already rides `setCallUi`). The desktop full-viewport ring requirement is DELIVERED by the native cover.** *(Historical ask kept below for the audit trail.)* The call UI is now wired FE-side in 12 shells (`call-ui.js`, DECISIONS Batch A) and works zero-C#, but delivery is **single-consumer**: `UIHelpers.refreshAppRequests` is a global one-shot flag and `HomePage.OnUpdateUI` ticks `NavigationStack.Last()` (= HomePage under #225 overlay nav) BEFORE the top overlay (`HomePage.xaml.cs:1828-1866` · `SpixiContentPage.cs:1419-1425`) — so a MID-SESSION incoming call / call-end renders only in home's WebView. On MOBILE with a chat overlay open, home is covered → **the user in a conversation doesn't see the ring card**, and a callbar shown in the chat WebView at open-time can go STALE (VoIP's `hideCallBar` targets stack-last = home, `VoIPManager.cs:252/315/334/345`). Overlay pages get the state once at present time (`SpixiContentPage.cs:1084-1090`) — correct but not live. **Ask (2 parts, both small):** (a) make `displayAppRequests`/`displayCallBar`/`hideCallBar` BROADCAST to every live redesigned WebView (home + overlay stack + detailContent) instead of riding the one-shot flag consumer — the FE handlers are idempotent (singleton overlay per session id, in-place callbar mutate), so multi-delivery is safe by construction; (b) append the call peer's **wallet address** as a trailing arg to `displayCallBar` (additive last arg per row-1 rules) — the FE's "return to call" tap is pre-wired (`call-ui.js onReturn` → `ixian:chat:<addr>`) and stays inert until the arg arrives. **Desktop presentation requirement (Damir 2026-07-12, #263): the incoming-call overlay must read FULL-VIEWPORT on desktop.** One WebView's DOM cannot cover another pane (★ #221 — each pane is its own WebView), so this RIDES C18(a): with broadcast, every visible pane (home + the pinned conversation + any detail) renders its ring simultaneously → the composition covers the whole window. If the seams read badly at F5, the escalation is a NATIVE full-window ring surface (C#-presented, like the lock cover) — decide at the C18 build. *(anchors of the historical ask: `SpixiContentPage.cs:1349-1391` (broadcast) · `:1333` (arg) · `VoIPManager.cs` stack-last call sites · `HomePage.OnUpdateUI`)* | *(merged 2026-09-06: this id appeared FOUR times in this file with two different verdicts. The verdicts were not in conflict — C18 landed at #265 and was then superseded at #270 when the native `CallPage` replaced per-shell call delivery. Verified in the tree: `Spixi/Pages/Call/CallPage.xaml.cs` exists and owns `setCallUi`; `SpixiContentPage.broadcastCallState` / `broadcastCallBar` survive as the drivers of that ONE surface, and the comment beside them records that the `getLivePages()` enumerator they used to fan out to was deleted. Nothing to build.)* | | |
| ~~C18b~~ | **✅ CLOSED — one row, the ask and the fix.** **Fixed #265:** ✅ **LANDED #265** — `rejectCall` now ignores an ALREADY-ACCEPTED session (a stale ring's Decline can no longer tear down a live call); `hangupCall` guards on `hasSession` (a stale bar's Hang-up no longer fires `sendAppEndSession(null, …)` — it just clears the bars). **The original ask, kept for the audit trail (was filed separately as `C18b-old`):** **VoIP teardown has NO state guards — a stale FE card can KILL a live call (Opus #46 loop over Batch A, DECISIONS #258) — ★ ranked with C18, do them together** Two unguarded C# entry points, both reachable from a WebView that is out of sync (exactly the C18 single-consumer gap): **(a) `VoIPManager.rejectCall` (`VoIPManager.cs:298-306`) only checks `hasSession(session_id)` — there is NO accepted/live check.** Repro: home renders the ring; the user opens a chat (present-time hand-off, `SpixiContentPage.cs:1084-1090`) → the chat WebView renders a ring too; the user answers on ONE surface → C# pushes `displayCallBar` to stack-last only and sends **no `clearAppRequests`** → the other surface keeps a live "Decline" button → tapping it fires `ixian:appReject` → `sendAppRequestReject` + `endVoIPSession` → **the live call dies.** FE mitigation landed (`displayCallBar` drops the local ring + latches the answered session), which closes the same-surface and presented-during-a-call cases, but a surface that already rang and never receives `displayCallBar` cannot heal itself without C18(a). **(b) `VoIPManager.hangupCall` (`:319-336`) has no `hasSession` guard at all** — a stale callbar's Hang-up (remote hang-up went to stack-last = home; a chat-shown bar never hears it) calls `StreamProcessor.sendAppEndSession(currentCallContact, session_id)` with `currentCallContact == null` (nulled by `endVoIPSession:223`) → NRE / spurious end-session packet. `sendAppEndSession` is IXICore — **verify on-device before assuming (the #215 rule).** **Ask:** guard `rejectCall` on "not already accepted" (`currentCallAccepted && currentCallCalleeAccepted` → ignore) and `hangupCall` on `hasSession(session_id)` (no session → just hide the bar). Cheap, and they make the whole call surface safe even when a WebView is stale. *(anchors: `Spixi/VoIP/VoIPManager.cs:298-306` · `:319-336` · `:223`)* | *(merged 2026-09-06: `C18b` and `C18b-old` were the same row, filed twice — the ask and its fix. The `sendAppEndSession` verify-on-device note in the original ask is satisfied by the `hasSession` guard, which makes the null-recipient call unreachable.)* | | |
| C21 | **Group typing — sender attribution + relay verify (#264)** | The FE now SENDS `ixian:typing` in non-bot GROUPS (chat.html un-gated the legacy suppression; bots stay suppressed — channel-scale rebroadcast) and shows a GENERIC pill on `showUserTyping` (no name — the push carries no sender, and captioning with the group's name misattributed). Two asks: (a) **on-device 2-client verify that the group relay forwards `msgTyping` at all** (`handleFriendIsTyping` resolves the envelope friend = the group, but the relay hop is IXICore — #215-unverifiable in-tree; if it doesn't forward, re-gate the send + this becomes the carrier ask); (b) append the TYPIST's address/nick to `showUserTyping` (additive arg) → the pill can name them. | `StreamProcessor.cs:384/:546` · `SingleChatPage.showTyping:1735` (+ relay, IXICore) | (a) verify · (b) ~1h |
| ~~C19~~ | ✅ **LANDED #270 (quirks-final ③)** — the native call surface's BAR strip stages over the whole window (all columns + rail) regardless of which pane/overlay is open, so an outgoing call from a chat shows the dialing/in-call strip. Known dial: the strip is NOT presented while a LEGACY page (money flow/mini-app) is pushed above the host — those pages are the last awaiting the §5 repoint. | | |
| C20 | **Mini-app SESSION request — the 4-arg `addAppRequest` push is now REMOVED (#270), the missing UX remains a decision** | The push was dead traffic: legacy never rendered it (`spixi.js:247-260` = commented-out TODO) and every redesigned shell no-op'd it. #270 deleted the per-page `displayAppRequests` pass with the call rewiring, so C# no longer pushes it at all. The FEATURE gap stands: an unaccepted mini-app session has **no UI anywhere** (pre-existing). **Decide:** spec a mini-app session accept/decline surface (NOT the 13-arg app INVITE, which renders) — could ride the native CallPage grammar — or drop the feature. | `SpixiContentPage.cs` (displayAppRequests removed) · `Node.MiniAppManager.getAppPages()` | decision |
| C22 | **Native call bar — return-to-call (new, #270)** | The native CallPage bar deliberately renders its main region INERT (the #257 no-dead-buttons canon): a "return to call" tap must NAVIGATE the app (open that conversation), and CallPage has no nav verb — `ixian:chat:` is a HomePage verb. **Ask:** route a `ixian:callReturn:<addr>` (or forward to HomePage's chat open) from CallPage → open the peer's conversation; the FE bar lights the button the day the route exists (the peer address is already in the `setCallUi` push). | `CallPage.onNavigating` → HomePage chat-open routing | ~1h |
| GJ1 | **"You were added to a group" system message (quirks-final ⑨ — verified ABSENT)** | When this client is added to a group, `StreamProcessor.createGroup:529-533` only sets `shouldRefreshContacts` — NO chat message, no lang key exists. The contact-accept path shows the pattern to copy: `Node.addMessageWithType(…, FriendMessageType.standard, …, string.Format(_SL("global-friend-request-accepted"), nick))` at :337/:354/:368. **Ask:** emit a localized "{0} added you to {group}" (or "You were added to {group}") system message on group-join; the FE's #264 event-chip mechanism (template carrier + `{0}` slot + #211 truncation) renders it the day the key + message exist. | `StreamProcessor.cs:529-533` + a new lang key | ~1h |

*Call-UI shipped-state notes for the release copy (not asks): the incoming ring is **excluded from the lock screen by design** (no caller identity over a locked app) — C# still consumes the ring into HomePage's WebView underneath the lock, so an incoming call **cannot be answered without unlocking**. Damir/BE line, not a bug.*

## Chats list (home tab1)

*Track B depth (DECISIONS #189). The live per-contact status + lone-`addChat` bugs were fixed zero-C# in `src/shells/home.html`; the rows below need a C# change and are gated OFF (built + ready) until the cutover.*

| # | Type | Ask | Why | C# touch point | Effort |
|---|---|---|---|---|---|
| CH1 | **Groups filter** | *(✅ LANDED batch 1 #208 — `addChat` arg 9 = `"group"\|"bot"\|""` from HomePage:1073/1140/1157/1167 via local `chat_kinds` map; F5-verified incl. bot-in-Groups. Kind is a STRING (superseded the bool draft); "bot" counts as a group in the chip.)* | The Groups filter chip was dead (arg 8 `type` = message-STATUS, not group-vs-1:1). FE filter logic was ready. | `HomePage.xaml.cs` both `addChat` call sites; `friend.type == FriendType.Group` | done |
| CH2 | **Contact-request feed** | *(✅ LANDED — CH2a #218 (chip counts + Requests-hide) + CH2b #219 (the feed + verbs). CH2b: `HomePage.loadChats` routes INCOMING requests (`!approved && lastMessage.type==requestAdd && !localSender`) out of `addChat` into a new `clearRequests`/`addRequest(address,nick,avatar,ts)` feed pushed WITHIN the chats flush (clearChatsDone renders both); new verbs `ixian:acceptRequest:<addr>` (mirror `SingleChatPage.onAcceptFriendRequest`: `approved=true`+`sendAcceptAdd`) + `ixian:declineRequest:<addr>` (`FriendList.removeFriend`). FE `home.html`: `clearRequests`/`addRequest` handlers → `state.requests`; `opts.onRequestAccept` (verb + `acceptContactRequest` #109 staged handshake) / `onRequestDecline` (verb + drop); `leaveRequestsFilterIfEmpty` resets the filter to 'all' when the last request clears while Requests is active. `createContactRequest` + handshake staging were BUILT — now fed. #46 reviewer CLEAN 0 MAJOR. **Graceful-degrade (MINOR):** detection keys on the LAST message being the requestAdd — a follow-up before accept falls through to the chat list (in-chat Accept/Decline still works).)* | `HomePage.loadChats` feed + `onAcceptRequest`/`onDeclineRequest` verbs · `home.html` handlers/opts | done |
| CH3 | ⚙ **PARTIAL** — **Delete / mark-read persistence + history/media wipe** | *(✅ **THE DELETE HALF LANDED** — verified 2026-09-06 in `HomePage.onNavigating`: `ixian:removehistory:<addr>` → `onRemoveHistoryFor` · `ixian:removecontact:<addr>:<leave>` → `onRemoveContactFor` · `ixian:leavegroup:<addr>` → `onLeaveGroupFor`, each with a pushed result (`removeHistoryResult` / `removeContactResult` / `leaveGroupResult`); `src/shells/home.html` emits all three from the two-step delete modal, and `capabilities.delete` is ON. So a delete now PERSISTS and no longer resurrects on the next flush. **RESIDUAL, still open: (1) `ixian:markread:<addr>` does not exist** — mark-read still changes only the local model and is wiped on the next `shouldRefreshContacts` re-flush; **(2) the media / downloads purge** the two-step modal offers is not wired to any C# wipe — `onRemoveHistoryFor` clears the history file and the in-memory list, nothing under Downloads.)* *(⚙ FE interim #193: `capabilities.delete` ON + a session TOMBSTONE (`deletedChats`) — delete now STICKS across re-flushes this session and resurrects on a real new-message push; but it's session-only and does NOT wipe history/files/contact. These verbs still needed for true persistence + the deeper wipe.)* Persistence verbs for row-menu actions — `ixian:markread:<addr>` + a delete flow that offers to **also wipe the on-device chat history AND its media/downloads** and remove the contact (Damir 2026-07-07: **two-step** — Delete removes the row; a SECOND choice in the modal opts into also wiping on-device history + its media/downloads AND removing the contact; counterpart's copy untouched for now). Reuse `ixian:removehistory`/`remove` (they exist on SingleChatPage/ContactDetails) + a media/downloads purge. | Row-menu Delete + Mark-read change only the local model (`onPersist:()=>{}`, home.html) and are **wiped on the next `shouldRefreshContacts` re-flush** (loadChats, xaml:1303). Damir F5: "delete only removes from the list." The chats-shell already routes these through `onPersist(action,chat)` — slot the verbs in behind a confirm modal. | `HomePage.xaml.cs` dispatch (delete → history + downloads purge + optional `remove` contact; markRead → clear unread) | ~½ day |
| CH6 | **Excerpt canon (structured kind)** | *(✅ FE best-effort DONE #192 — `excerptFromRaw` in home.html reverse-maps the en-us `_SL` phrases + lone GIF URLs to canon glyphs; this BE row remains the clean end-state for other locales + missed-vs-answered calls.)* *(Damir 2026-07-07: build the zero-C# best-effort NOW; this BE row remains the clean end-state.)* **FE interim (next batch):** hardcode the English C# `_SL` excerpt strings (`index-excerpt-file`/`-payment-*`/`-voice-call`/`chat-app-invite-*`/`chat-waiting-for-response`, + the `index-excerpt-self` "Sent a " prefix) and reverse-match the incoming excerpt → an excerpt KIND, then render the built canon glyphs (chatlist-item supports file/gif/call/call-missed/payment/app-invite/draft/mention). Works in en-us, degrades to plain text in other locales (missed-vs-answered call can't be split — C# collapses both to `index-excerpt-voice-call`). **BE end-state:** add an **excerpt kind** enum + payload to `addChat`/`setContactStatus` (e.g. `file`/`gif`/`payment-req`/`payment`/`voice-call`/`missed-call`/`app-invite`/`reply`/`added`/`mention`/`text`), instead of only a pre-composed localized STRING + a message-STATUS `type`. | The redesigned excerpt canon (Damir's spec: 📄 File.doc · GIF url · Voice call/Missed call icons · Payment request 25 IXI · Invited you to {app} · "Name Replied:" · "Name was added" · @mention · Draft) needs the KIND to pick the icon + descriptive text. C# already KNOWS the kind (`getFriendMessageHelper` switches on `lastmsg.type`, xaml:907-970) but collapses it to a localized string; the shell can't reliably reverse it per-locale. Send the kind (+ e.g. amount, filename, sender for groups) and the FE renders the canon. **Interim (zero-C#, optional):** map the known `_SL` excerpt strings back to kinds via the shell's own dictionary (fragile across locales). | `HomePage.xaml.cs:907-970` (emit a kind alongside the excerpt) | ~2–4h |
| CH7 | **Composer drafts** | *(✅ FE DONE #192 — chat.html saves/restores/clears `spixi.draft.<addr>` in localStorage; home.html renders the "Draft:" excerpt. This BE row stays as the OPTIONAL durable/cross-device draft store.)* *(Damir 2026-07-07: WebView **localStorage** NOW — zero-C#.)* **FE (next batch):** save the composer text (debounced) to `localStorage` keyed by peer address on input/leave, restore it on chat open; the chats list reads the same store (same-origin) to show the **"Draft: …"** excerpt (chatlist-item `draft` type is built). A draft is the user's OWN unsent text (not message history) → acceptable to cache per SECURITY.md; clear the key on successful send. **BE end-state (optional):** a `saveDraft`/`getDraft` bridge pair if a durable/cross-device draft is later wanted. | FE localStorage (chat.html write + home.html read) | ~2–4h |
| CH4 | ⚙ **PARTIAL** — **Pin / mute / favorites** | *(✅ **MUTE LANDED** — verified 2026-09-06: `HomePage.onNavigating` dispatches `ixian:mutechat:<state>:<addr>`, persistence is NATIVE (`SNotificationPrefs.setContactMuted` → `Preferences`, `muteKey`), and the state is echoed back with a `setChatMuted` push at both the chat-row and the contacts-directory sites. `src/shells/home.html` runs `capabilities: { pin: true, mute: true, favorites: false, delete: true }`. **RESIDUAL, still open: (1) PIN is still FE-only** — `src/shells/home.html` `PINS_KEY = 'spixi.pins'` in localStorage, so a pin does not survive a reinstall and is invisible to C#; **(2) FAVORITES** stay gated off, no flag and no verb; **(3) the MUTE-AWARE unread total is NOT done** — `HomePage.loadChats` still sums `friend.getUnreadMessageCount()` over EVERY friend before `setUnreadIndicator`, with no mute test, so now that mutes exist the nav badge and the FE chip DO disagree, which is exactly the badge-semantics hazard this row predicted.)* Original ask: persistence + a per-chat `pinned`/`muted`/`favorite` flag on `addChat` (or a prefs push). **Also:** compute `setUnreadIndicator` (xaml:1046-1053) **muted-excluded** to match the FE badge. | Pin/mute/favorites (+ swipe) are wholly parked behind `capabilities:{}` (home.html) — the UI is built + gated OFF. Rendering needs the state pushed on `addChat`; toggling needs a persist verb. Favorites filter chip is hidden until then. **Badge semantics (audit NIT-2):** the FE nav badge (`chatsUnreadTotal`, #42) excludes muted chats, but C#'s `setUnreadIndicator` sums *all* unread — they agree only because `muted` is always false today; once mutes exist the badge will flicker between the two sources unless C# also excludes muted. | `HomePage.xaml.cs:1030/1091` (add flags) + a persist verb + storage + mute-aware unread total | ~½ day |
| CH5 | **Mention flag** | *(✅ LANDED batch 1 #208 — `addChat` arg 10 = a C# TEXT HEURISTIC (`hasUnreadMention:869`: unread incoming standard msgs in the current channel containing `@<nick>`, case-insensitive, cap-50-scanned-TOTAL, groups/bots only); FE drives the indicator + Unread filter + nav badge, live-tick unread=0 clears it. F5-verified.)* **END-STATE (heuristic limits logged #209):** the substring match has no word-boundary (`@bob` fires on `@bobby` / emails), the cap counts skipped messages, and it scans only the last-message channel — replace with a **structured mention payload** (a real mention protocol) when built. | No bridge signal marked an unread @-mention; the heuristic is the zero-protocol interim. | `HomePage.xaml.cs` (structured payload) | end-state ~1–2h |
| CH8 | **Reaction excerpt signal** | *(✅ LANDED batch 1 #208 — `addChatReaction(addr, nick, key, unixSecs)` pushed from `StreamProcessor:472`→`UIHelpers.updateChatReaction`→`HomePage:1099`, own echoes skipped (`isMyAddress`); FE keeps a sticky `reactionExcerpts` map surviving the C# re-flush, cleared on read / newer real message / drafts win (#209 hardened the tombstone + read-clear paths).)* **OPEN (Damir finding 2):** the excerpt shows the glyph + "Reacted" with **NO nick** whenever the reactor isn't in `friend.users`, the nick is empty, or it's a blind group — `HomePage.updateChatReaction` sends `""`. Fix: a **truncated-address fallback** mirroring the chat bubbles' nameless-sender treatment (#194 `senderIsAddress`); FIRST repro-check what `group_sender_address` carries for a group (StreamProcessor msgReaction case). | Was a lone-heart best-effort (#193); now a structured push, but the reactor name is missing in groups. | `HomePage.updateChatReaction:1090-1097` (address fallback when nick empty) | ~1–2h |

*Chats-list notes (no C# ask, done zero-C# in #189):* live `setContactStatus` (online + unread) is now wired (was a no-op stub) → the online dot / unread badge / nav badge update every tick, not only on a full flush. `addChat` now **upserts by address** and, for a lone `updateChat` push (a message event, xaml:1020 — no surrounding clear/done), schedules a coalesced re-render — previously a lone `updateChat` appended a **duplicate** row and never re-rendered, so a new message's excerpt/timestamp/unread were dropped until the next structural flush. `clearContacts`/`addContact` remain intentional no-ops (they feed the contacts **directory** roster, a separate surface — a friend with no messages appears there but not in the chats list; Track D). The All/Unread/Requests filter chips are wired correctly in code (`setChatsFilter`→re-render); "clicking filters does nothing" (Damir F5) = Groups dead (CH1) + Requests unfed (CH2) + Unread previously stale (now live via the status fix).

## Other shells
*(to be filled as wallet / apps / settings / launch are bridge-wired)*

| # | Shell | Ask | Why | Effort |
|---|---|---|---|---|
| W1 | **Wallet** | **LANDED (#325, 2026-08-10 — iOS-55):** HomePage + WalletSentPage now push the raw epoch (seconds); shells numeric-detect (old-exe string passes verbatim) and format via formatTxTimestamp/docLocale — wallet timestamps now translate like chat rows. Original ask: send the raw unix timestamp instead of a pre-formatted string. | Today `time` = `Utils.unixTimeStampToHumanFormatString(...)` (HomePage:1218) — an absolute display string. The redesign shows relative/locale-aware timestamps (like `addChat`, which already sends epoch); a string forces verbatim display via a `timeText` shim. | `HomePage.xaml.cs:1218` (send `activity.timestamp` raw) | trivial |
| W2 | **Wallet** | ⬇ **OPTIONAL since Batch B (B3, #259)** — the tx tap now routes to the redesigned `wallet_sent.html` detail page/pane (`ixian:txdetails:<txid>`, full parity: address + fee + live status from WalletSentPage's own pushes). Still nice-to-have for richer LIST rows: address + fee (+ a stable status enum) on `addPaymentActivity`. | The in-page sheet that needed this is demo-only now; the detail surface gets all three from WalletSentPage. | `HomePage.xaml.cs:1167–1219` (extend args) | ~1–2h |
| W3 | **Wallet** | ⬇ **OPTIONAL since Batch B (B3, #259)** — tx-level Explorer is served by the detail page's own TX-SCOPED `ixian:viewexplorer`. Only wanted if a tx-level explorer link should ALSO live on the list surface. | The redesigned detail page (wallet_sent.html) exposes "View in Explorer" per tx already. | `HomePage.xaml.cs` dispatch (one `Contains` branch) | trivial |
| W4 | **Wallet** | ⬇ **Largely served since Batch B (B3, #259)** — the detail page personalizes from WalletSentPage's `addEntry` (username + address + avatar, unknown-counterparty detected via the `wallet-unknown-*` `*SL{}` carriers). Residual: the LIST row still can't tell nickname from address (`counterparty` stays ambiguous → B4 truncation canon covers display). | `tx_text` is a friend nickname when known, else a raw address (HomePage:1171–1192). | `HomePage.xaml.cs:1167–1219` (pair nick + address, or a flag) | ~1h |
| ~~W5~~ | **Wallet** | *(✅ LANDED #523 — `ixian:signSend:<addr>:<amount>` on HomePage + SingleChatPage → `SPayments.handleSignSend`: re-validate → own fee + balance → NATIVE confirm (recipient incl. FULL address, amount, fee — all from C#'s parse) → PA1 → `Node.sendTransactionFrom` (null-guarded) → `signSendResult` ok/cancel/fail push. The review sheet resolves ONLY on the push. Caps pushed (`composeSend`); old exe keeps `ixian:sendixi`. ★ #232: the delta ships only after the human BE review — security-review §1c.)* | done | done | done |
| ~~W6~~ | **Wallet** | *(✅ LANDED #523 — as a QUERY, not a broadcast push: `ixian:feeQuery:<addr>:<amount>` → `setSendQuote(addr, amount, fee, balance)`. The fee is size/recipient-dependent (relay payouts ride the toList), so one pushed number would be wrong by construction — the legacy `setFees` shows a stale dust-limit estimate. Amount 0 = balance-only quote. The compose review gates Confirm on a fresh quote; the placeholder-0 is deleted.)* | done | done | done |
| W7 | ⚙ **PARTIAL** — **Wallet** | *(✅ **(a) LANDED** — verified 2026-09-06: `ixian:share` is dispatched by BOTH `HomePage.onNavigating` and `SettingsPage.onNavigating`, so the address share sheet no longer degrades to a clipboard copy on WebView2 / Android WebView. **RESIDUAL: (b) is a CONFIRMATION, not code** — somebody must state whether `setAddress`'s `ExtendedAddress(primary, OfflineTag).ToString()` is the bare base58 address. The shell uses it verbatim before appending `:ixi` for the QR.)* Original ask: (a) add a **native share verb** for the Receive address (share sheet beyond copy), if sharing richer than clipboard is wanted; the Receive takeover uses the Web Share API where present, else a clipboard copy — no verb invented. (b) **Confirm** `setAddress`'s `ExtendedAddress(primary, OfflineTag).ToString()` (HomePage:673) is the bare base58 address; the shell now uses it VERBATIM (legacy parity) before the component appends `:ixi` for the QR. | Receive/Request is wired zero-C# (QR + copy + client-side request-amount); share + the address-format assumption are the only open items. | `HomePage.xaml.cs` (optional share verb); confirm address format | trivial |
| ~~W8~~ | **Wallet** | *(✅ LANDED #268 (quirks-final ⑥) — `HomePage.onNavigating` dispatches `ixian:sendrequest:` via `onSendRequest()`, lifted VERBATIM from WalletReceivePage:93-155 + onRequest:185-196 (same-page-new-host pattern; no popPageAsync). home.html passes the Q5-filtered people-only roster (minus pending-outgoing) + `onSendRequest` → the Receive takeover's contact strip is LIVE. A request is a chat message (requestFunds) — nothing signed in the WebView.)* | done | done |
| ~~W9~~ | **Wallet** | *(✅ **LANDED #334** — verified 2026-09-06 in `WalletSentPage`: (b) `hideBackButton` is now pushed FIRST in `onLoad`, above `checkTransaction()`, with the reason in a comment; (a) the unchanged-status skip is armed only after a burst actually went out — `if (burstPushed && !lastActivityMissing && lastActivityStatus == activity.status)` — and `lastActivityStatus` is latched WITH the arm, so an `ActivityStatus` that equals the `0` seed can no longer swallow the first push and strand the shell on its boot spinner.)* Original ask: **WalletSentPage hardening for the redesigned detail shell (Batch B B3, #259/#260 loop):** (a) confirm IXICore `ActivityStatus.Unknown != 0` — `lastActivityStatus` inits to 0 (WalletSentPage.xaml.cs:20) and `checkTransaction` early-returns on equality AFTER a lone `clearEntries` (:110/:118), so a stored status equal to 0 would mean the FIRST poll never pushes `addEntry`/`setData` → the shell shows its boot spinner indefinitely (legacy rendered blank fields in the same case); if reachable, push the initial burst unconditionally. (b) defense-in-depth: push `hideBackButton` BEFORE `checkTransaction` in `onLoad` (:60-63) — the shell's back button exists from parse, and only the webView `Opacity=0`-until-after-the-push ordering keeps a pane-hosted `ixian:dismiss` (→ `popPageAsync` popping the WRONG page) unreachable. | Loop findings A-1/A-2 (`docs/opus-review-brief-missing-bits-b.md`) | trivial |
| S1 | **Settings** | *(✅ LANDED batch 1 #208 — `SettingsPage.onLoad` → `setAddress` using the PLAIN identity form `getPrimaryAddress().ToString()` (= legacy share HomePage:322), NOT `ExtendedAddress(OfflineTag)` whose `_suffix` is payment-only (Damir caught `_5CQen`). Wallet-receive keeps its extended form (W7). F5-verified: hub QR + copy chip, no suffix.)* | Hub QR/address block needed the own address; must be the identity form, not the payment-extended one. | done | done |
| S2 | **Settings** | Push a **backup status** signal (last-backup date + dirty-since count, or a completion callback). | Hub backup row is the standing nudge (backup-ux-spec §3.1); with no signal it shows the conservative "Not backed up yet / Action needed" always, even for users who HAVE backed up. Same ask as backup-ux §5. | `SettingsPage` / backup flow | ~1–2h |
| S3 | **Settings** | *(✅ LANDED batch 1 #208 — `SettingsPage.onLoad` → `setLanguage` (read shape mirrors `resetLanguage:229`); Language row shows the current pick. F5-verified.)* | The shell defaulted the Language row to `en-us`; this fixes the displayed "current". | done | done |
| S4 | **Settings** | *(✅ LANDED batch 1 #208 — `SettingsPage.onLoad` → `setVersion` (mirrors `LaunchPage:33`); hub/About Version row rendered. F5-verified.)* | The hub's About/Version row was omitted with no push. | done | done |
| ~~S5~~ | **Settings (i18n)** | *(✅ **LANDED #257 (Batch A, item A4)** — verified 2026-09-06: every shell boots its dictionary from a C#-substituted carrier, `window.SL = window.SpixiStrings.get(new URLSearchParams(location.search).get('lang') \|\| '*SL{language-code}')` (`src/shells/settings.html`, `home.html`, `launch.html` and the rest). An un-substituted marker falls back to en-us. The holistic gap this row and L4 both described is closed. ⚠ The RESIDUAL is a different row: **M13**, listed in `docs/release-readiness.md` §2 — several individual surfaces still render English under a chosen locale because their strings were never extracted. That is ours and needs no C#.)* Original ask: after `ixian:language:<code>` C# reloads `settings.html`, but the self-contained shell re-boots from its OWN bundled dictionary (en-us) — so the settings UI doesn't re-render in the picked locale (the choice DOES persist app-wide + translates native/legacy pages). | Holistic i18n live-locale gap (CLAUDE.md, #175): shells need to read the persisted locale on boot (e.g. from `SPIXI_ENV` or a `?lang`/`window.SL` injection) rather than defaulting to en-us. Not settings-specific. | i18n live-locale pass (all shells) | (holistic) |
| ~~S6~~ | **Settings (app lock)** | *(✅ **LANDED** — verified 2026-09-06: `SettingsPage` pushes `setLockEnabled` on the CANCEL/FAIL path as well, and the code comment at that site names this row's gap as the reason. The shell's pending-OFF UX can rely on the signal; a cancelled auth snaps the switch back.)* Original ask: on `ixian:lock:off` auth **cancel/fail**, push `setLockEnabled("True")` (C# only pushes on SUCCESS today). | Lets the shell implement the spec's pending-OFF security UX (switch stays busy until auth resolves, reverts on cancel). Without a cancel signal the shell uses optimistic-OFF (legacy parity), which can briefly show OFF while C# keeps the lock ON until the next load. | `SettingsPage.HandleAuthSucceeded` (:234 — add an else-branch push) | trivial |
| ~~S7~~ | **Settings (change password)** | *(✅ **LANDED #283, extended #341** — verified 2026-09-06: `SettingsPage.onNavigating` dispatches `ixian:encpass`, and a second grammar `ixian:changepass:` drives the in-hub inline sublevel. Both capabilities are pushed (`caps` string carries `encpass,encpassInline`), so the hub's "Change wallet password" row is live on every form factor.)* Original ask: add a **SettingsPage → EncryptionPassword nav verb** (e.g. `ixian:encpass`). | The redesigned `settings_encryption.html` shell is BUILT + wired to the real EncryptionPassword bridge (`mountEncPassPage`), but `SettingsPage.onNavigating` has NO verb that opens it (bridge-audit-B §1/§3) — so the hub's "Change wallet password" row is capability-gated OFF (`capabilities.changePassword`). Adding the verb + flipping the flag lights it up. | `SettingsPage.xaml.cs` dispatch (one branch → `PushAsync(EncryptionPassword)`) | trivial |
| S8 | **Settings (downloads)** | ✅ **LANDED #264** — SettingsPage dispatches `ixian:downloads` → `pushPageLoaded(new DownloadsPage(), …, paneMode ? 1 : -1)` (Backup-row presentation: detail-column pane / takeover); hub row un-gated (`capabilities.downloads:true` + `onDownloads`, settings.html); `DownloadsPage.onBack` → `popPageAsync` (presentation-aware; the dead HomePage modal branch aligned too). ★ The `..`-traversal guard on `ixian:open/delete:<name>` (§9.1 #152⑤) is STILL OWED C#-side. | done (traversal guard remains) | done |
| S9 | **Settings (developer)** | Add a **SettingsPage → DevPage nav verb** (e.g. `ixian:dev`). | Redesigned `dev.html` shell is BUILT + wired (setLog viewer + copy). DevPage is HomePage-driven today; the hub Developer row is gated OFF (`capabilities.dev`). | `SettingsPage.xaml.cs` dispatch (→ `PushModalAsync(DevPage)`) | trivial |
| S10 | **Settings (contributors)** | *(✅ OBSOLETE — resolved FE-side #240: `createSettingsContributors` is a STATIC component screen, so the hub row is UN-GATED and renders in-shell (mobile takeover / pane detail column); no SettingsPage nav verb is needed and none should be added. The separate `ContributorsPage` + `contributors.html` become retire candidates at the §5 repoint — fold into the SetLockPage-retire row.)* | The S10 verb was only ever needed to reach the separate ContributorsPage, which the in-shell view never touches. | none | done |
| S11 | **Settings (peer-tab)** | Make **Account a true home tab** — either HomePage pushes the settings data (so Account can be a client-side home tab like chats/wallet/apps), or add a **home-tab-select verb** so a nav tap lands on the precise tab. | Damir wants Account to feel like a peer bottom-nav screen. The shell now renders a `c-bottomnav` (Account active) for the peer READ, but SettingsPage is a standalone PUSHED page whose data comes from SettingsPage (not HomePage) — so non-Account taps do a best-effort `ixian:back` (pop to home, no precise tab). | HomePage settings-data push, or a `ixian:tab:<id>` select verb | design + ~half-day |
| S12 | **Settings (backup password)** — ⚠ **confirmed still OPEN 2026-09-06** (`BackupPage.backupAccount()` takes no parameter) | *(⚙ FE #199: password prompt DROPPED — backup + wallet-export are now CONSISTENT, neither prompts; C# still encrypts with the stored `walletpass` pref.)* If a real password-protected backup is wanted, have `ixian:backupAccount` **accept + validate a password arg** (the confirm field can then return); today it takes none. | BackupPage encrypts with the STORED `walletpass` preference and takes no password arg (bridge-audit-B §2 Unusual) — the removed confirm-password modal was legacy-parity intent only; the typed value was never transmitted and a wrong entry was uncaught JS-side. Pairs with S2's completion callback. | `BackupPage.xaml.cs:onBackupAccount` (accept a password param) | ~1h |
| S14 | **Settings (save without pop)** | *(✅ LANDED #242 — `ixian:apply:<nick>` branch in `SettingsPage.onNavigating` → `onApplySettings` = the shared `saveSettingsCore` (language/lock/nick persist + avatar-tmp promotion + broadcast + home-reload-on-language, `selectedLanguage` consumed so repeat applies don't re-reload Home) with NO pop. Capability declared via a new `setCaps("settingsApply")` push in `onLoad` → the shell's already-built S14 path lights up: Save stays on the Account pane, topbar "Saved" morph + "Settings saved" toast, dirty flags clear. Exit-saves (`ixian:save`) keep the pop = pane close.)* | Damir F5 #242 issue 5: "Saving should toast and stay in the account tab". Follow-up (small): apply could report success/failure so the morph can reflect a failed save. | done | done |
| S15 | **Settings (backup as a pane SUBLEVEL)** | *(✅ LANDED #243 — `BackupPage.onBackupAccount/onBackupWallet` extracted to static `BackupPage.backupAccount()/backupWallet()` (self-contained; C# names every path, verbs are bare triggers); `SettingsPage.onNavigating` forwards `ixian:backupAccount`/`ixian:backupWallet` + declares cap `backupInline` → the Account pane renders Backup as an in-shell SUBLEVEL (`createSettingsBackup`, same contract as settings_backup.html); mobile keeps the BackupPage push. Retire candidate at the §5 repoint: the standalone BackupPage/settings_backup.html once mobile also goes in-shell.)* | Damir F5 #243: "backup should open in sublevel as other items". | done | done |
| S16 | **Settings (Downloads as a true hub sublevel)** | *(✅ LANDED #267 (quirks-final ②, S16 option a) — the downloads list/open/delete verbs now live on SettingsPage: `ixian:loadDownloads` (→ `loadDownloads()` pushes `clearFiles`+`addFile` into the settings WebView) · `ixian:openDownload:<name>` · `ixian:deleteDownload:<name>` (renamed so no prefix can collide with the delete-account family) + cap `downloadsInline` in the `setCaps` push → the Account PANE renders Downloads as an in-hub SUBLEVEL (`createSettingsDownloads`); mobile/old-exe keeps the DownloadsPage takeover via `ixian:downloads`. ★ The owed `..`-traversal guard LANDED WITH IT: `TransferManager.resolveDownloadPath(name)` — one shared fail-closed guard (empty/`..`/separators/rooted/canonical-escape → null + log) on BOTH hosts' open/delete (SettingsPage new verbs + the shipped DownloadsPage pair) — closes the security-review §1 MAJOR's user-reachable half.)* **Residual BE row — ⚠ CONFIRMED STILL OPEN 2026-09-06.** `TransferManager` composes `Path.Combine(downloadsPath, transfer.fileName)` at the receive/complete site AND `Path.Combine(downloadsPath, transfer.fileName + "." + uid + ".ixipart")` at the accept site, both from a REMOTE PEER's filename, with no `resolveDownloadPath`-class guard. ⚠ The 2026-09-06 handover sweep found this is AMPLIFIED on Android: `provider_paths.xml` publishes `<files-path name="files" path="." />` — the WHOLE files tree — and `SFileOperations.open` builds a `FileProvider` grant URI from whatever path it is handed, so a traversing name does not only write outside Downloads, it also becomes a read grant handed to another app. Fix the two together. *(Original ask below.)* `TransferManager.cs:542` composes `downloadsPath + transfer.fileName` from a REMOTE-PEER-supplied file name at receive time — same traversal class, different entry point; verify + guard at write time. | `TransferManager.cs:542` (receive-time name sanitize) | ~30min |
| ~~S13~~ | **Settings (open external link)** | *(✅ **LANDED** — verified 2026-09-06: `SettingsPage.onNavigating` carries its own `ixian:openLink:` branch, so the About and How-to links open in the system browser and no longer replace `settings.html`. ⚠ The branch was given the SAME two guards as the chat sink at the 2026-09-06 handover sweep (no decode after the caller composed the string; a fail-closed http/https allow-list) — see C15. The four links it can be handed are compile-time constants in `src/components/settings-app.js`, so no peer text reaches this sink today.)* Original ask: make an **open-external-URL verb reachable from SettingsPage** — cleanest = promote the existing `ixian:openLink:<url>` (SingleChatPage-local, `Browser.Default.OpenAsync`, bridge-audit-A:85) into `onNavigatingGlobal` so every page gets it (or add a SettingsPage dispatch branch). | The account hub's About links + the How-to "Learn more" link should be TAPPABLE to open the Spixi website in the system browser (Damir). SettingsPage handles NO open-URL verb (global handler = app/call only; `openLink` is chat-local, `about`/`guide` are HomePage-local), and letting the WebView navigate to an http URL falls through `e.Cancel=false` and REPLACES settings.html (shell breakage). So the links stay SELECTABLE TEXT (`createSettingsAbout`/`createSettingsHowTo` `onOpenLink` deliberately UNWIRED) until the verb is reachable — then wire `onOpenLink` → `ixian:openLink:<url>` and the rows become tappable. | `SpixiContentPage.onNavigatingGlobal` (promote `openLink`) or `SettingsPage.xaml.cs` dispatch | trivial |
| A1 | **Apps (uninstall)** | *(✅ LANDED #216 — new verb `ixian:uninstall:<id>` in `HomePage.onNavigating` (after `appDetails`) → `onUninstallApp(appId)` = `MiniAppManager.remove(appId)` (the SAME removal AppDetailsPage.onUninstall uses) + `shouldRefreshApps=true` + `loadApps(true)` UNCONDITIONALLY (FE optimistic tile-removal + C# authoritative list always converge). FE: `home.html` apps tab `appMenu:true` + `onUninstall:(app)=>ixian:uninstall:<id>` — un-gates the ⋮ menu ("App details" + "Uninstall" w/ confirm modal, all already built in apps-shell/apps-menu/apps-item; the menuBtn is guarded on `onMenu`). #46 reviewer: 0 MAJOR; 2 MINOR fixed (loadApps unconditional; stale home.html:68 comment).)* **Parity NITs (pre-existing in AppDetailsPage, logged not fixed — apply to BOTH paths):** `MiniAppManager.remove` does `Directory.Delete(dir,true)` with NO session teardown → uninstalling a RUNNING app can throw uncaught (no try/catch in `onNavigating`) AND leaves a dangling `MiniAppPage` (never `removeAppPage`). | `HomePage.xaml.cs` dispatch + `onUninstallApp` · `home.html` appsOpts | done |
| A2 | **Apps (Discover) — ✅ RESOLVED (Damir 2026-07-09): keep the banner (website LINK, legacy), drop the IN-APP feed.** | *(Clarified decision: the Explore banner STAYS and LINKS OUT to the Spixi mini-apps WEBSITE in the external browser (`ixian:spixiAppsLink` → `HomePage:278` `Browser.OpenAsync`, legacy parity) — an outbound web link is NOT an in-app app catalog, so it's compliant. The app-store-like part to avoid is an IN-APP browsable Discover FEED (`apps-feed.js` / the standalone apps-shell's catalog view) — that stays PARKED/unused. So the home apps tab = installed-apps launcher + the website-link banner; no in-app feed. **Net: no functional code change** — the banner already rendered (an earlier "hide" edit was reverted); `home.html` keeps `discover:false` (= "no in-app feed") + `onExplore → ixian:spixiAppsLink`. #46 reviewer: CLEAN. Note: `createAppsHeader`'s `discover` param does NOT gate the banner — the banner is always shown; `discover` is reserved for the in-app feed which is never enabled in home.)* | none — banner = legacy website link; in-app feed parked | done |

| ~~L1~~ | **Launch (create)** | *(✅ **LANDED #334** — verified 2026-09-06 in `LaunchPage`: every create/restore failure path pushes `removeLoadingOverlay`, and the code comment at that site states the rule ("every failure path must ALSO push removeLoadingOverlay"). The indefinite loading-morph wedge is gone.)* Original ask: add an explicit **create-failure release** signal (e.g. `removeLoadingOverlay`, or `createFailed(msg)`). | `LaunchCreatePage.onCreateAccount` generates the wallet on a background thread; on FAILURE it shows a native alert but pushes NO UI command → the redesigned "Create my account" button stays in its indefinite loading morph (the wedge, spec §6②). On success C# navigates to Home + tears the page down, so no success signal is needed — only the failure path wedges. | `LaunchCreatePage.xaml.cs:175` (the `else`/wallet-error branch → one `sendUiCommand`) | trivial |
| L2 | **Launch (create)** — ⚠ **still OPEN, and it now has a named security twin** | C#-side guard for the `create:<nick>:<password>` parse. *(Verified 2026-09-06: the branch SELECTION was hardened at #399 — `LaunchPage.onNavigating` anchors every verb with `IndexOf("ixian:")` + `StartsWith`, which killed the `Contains("ixian:create:")` hijack that could have restored into a new empty-password wallet — but the file states in a comment that **the PARSES are deliberately unchanged**, because existing wallets were encrypted under today's decode-and-parse behaviour. So this row stands exactly as written. ⚠ The `HttpUtility.UrlDecode` half is now also filed on its own as **security-review MAJOR #8** (`+` in a wallet password becomes a space), including the warning that the naive fix locks out anyone who already set a `+` password. Fix the two together.)* | C# splits on the FIRST `:` for the nick, then `Replace(nick+":","")` for the password (LaunchCreatePage.xaml.cs:54–60) — a nick containing `:` or a password containing the substring `<nick>:` is silently corrupted. The shell GATES both inline (never sends a bad payload), but the parse itself stays fragile. Same class as the ENC_DELIM ask. **Worse (support-session finding 2026-07-08):** ALL three flows run the password through `HttpUtility.UrlDecode(e.Url)` before parsing, and they parse DIFFERENTLY — create = `split[1].Replace(nick+":","")`, unlock/restore = raw `split[1]`. So a password containing `+` (UrlDecode → space), a `%xx` sequence, a space, or the `<nick>:` substring is transformed differently between where it ENCRYPTS the wallet (create) and where it is CHECKED (unlock/restore) → the user is silently locked out of their own wallet. Fix = one canonical, decode-safe password capture shared by create/unlock/restore/encpass (length-prefixed or a non-colliding delimiter, and DO NOT UrlDecode the password segment). | `LaunchCreatePage.xaml.cs:52–63` (length-prefix or a delimiter that can't collide) | ~1h |
| L3 | ⛔ **MOOT (N76, #391)** — **Launch (tail / onboarding)** | *(The surface this row asked about NO LONGER EXISTS. `OnboardPage`, `onboarding.html`, both onboarding preferences and the `ixian:onboardingComplete` verb were DELETED at #391; `Spixi/Pages/Launch/` now holds only `LaunchPage` and `LockPage`. The tail's two steps moved: the backup nudge is `HomePage.hasBackupWorthyAsset` gated on a real asset, and the join-community step is a CTA in the chat-list empty state on the existing `ixian:joinBot` verb. **Nothing to build. Do not re-open.** The backup hand-off itself lives in S2/S15 now.)* Original ask: give the onboarding tail a **backup hand-off** — either an `ixian:backup` route on `OnboardPage` (onboarding-complete + open the Backup screen) or confirm the tail should just complete and let the settings Backup row carry it. | `OnboardPage.onNavigating` handles only `joinbot`/`finish`/`back` — there is NO backup verb, so the tail's **"Back up now"** can't initiate a backup; v1 just advances to the join step and defers the real backup to the settings Backup row. spec §2.5/§9-2. | `OnboardPage.xaml.cs` dispatch (+ route to Backup, mirror `HomePage` backup) | ~1h |
| ~~L4~~ | **Launch (welcome i18n)** | *(✅ **LANDED #257 (A4)** — the same `*SL{language-code}` boot carrier S5 describes; verified in `src/shells/launch.html`, which also stores it as `window.__SPIXI_LANG__`. The welcome UI re-renders in the picked locale.)* Original ask: same holistic **live-locale** gap as settings S5: `ixian:language:<code>` reloads `intro.html` C#-side, but the self-contained shell re-boots from its OWN bundled dictionary (en-us) → the welcome UI doesn't re-render in the picked locale (the choice DOES persist app-wide + translates native/legacy pages). Appearance is moot on welcome (it's pinned-dark by brand design). | i18n live-locale pass (all shells) — read the persisted locale on boot (`SPIXI_ENV`/`?lang`/`window.SL`) | (holistic) |
| ~~L5~~ | **Launch (create — blank error dialog)** | *(✅ **LANDED #334** — verified 2026-09-06: `intro-new-walleterror-title` / `-text` exist in `Spixi/Resources/Raw/lang/en-us.txt`; the `"global -dialog-ok"` stray-space typo is fixed and the code comment names it; every `_SL` call on this page carries an English `??` fallback so a hidden locale cannot produce a blank dialog again; and the "wallet already exists" case now has its OWN copy on BOTH paths (`intro-new-walletexists-*` and `intro-restore-walletexists-*`, the latter naming the way out).)* Original ask: define the missing `intro-new-walleterror-title`/`intro-new-walleterror-text` strings + fix the `"global -dialog-ok"` typo (LaunchCreatePage.xaml.cs:67, note the stray space), and give the "wallet already exists" case its OWN message. | **Support-session finding 2026-07-08 (Damir's real device):** creating an account showed an EMPTY native alert (just "Ok"). Cause: `Node.generateWallet()` returns false when a wallet ALREADY EXISTS (`getWalletList().Count != 0` / `WalletStorage` won't overwrite `wallet.ixi`), and the failure branch (`LaunchCreatePage.xaml.cs:176`) calls `_SL("intro-new-walleterror-title/-text")` — keys that DON'T EXIST in the lang table → blank dialog. So the app was correctly refusing to clobber an existing account but said nothing intelligible. Pairs with **L1** (also release the button — it stays in the loading morph). | `LaunchCreatePage.xaml.cs:176` + lang table + the :67 typo | trivial |
| L6 | **Launch (restore — destructive BEFORE verify)** — ⚠ **CONFIRMED STILL OPEN 2026-09-06** | *(Re-verified at source: `LaunchPage.onRestore` still runs `Preferences.Default.Remove("lockenabled")`, the `Remove("waletpass")` TYPO, `Set("backupReminderTimestamp", …)`, `Remove("walletCreatedHere")` and `Set("walletpass", pass)` BEFORE `verifyWallet` is reached (`verifyWallet` is called far below, in the restore branches). A wrong password still wipes the lock flag and overwrites the only device-side copy of the password that decrypts the existing wallet.)* Original ask: reorder `onRestore` to VERIFY the password first and only THEN mutate state. | **Support-session finding 2026-07-08:** `LaunchRestorePage.onRestore` (:124–130) runs `Remove("onboardingComplete")` + `Remove("lockenabled")` + `Set("walletpass", pass)` **before** checking the password. A WRONG password therefore (a) wipes the onboarding/lock flags → the app stops booting to the lock screen and drops the user into the welcome/create flow, and (b) overwrites the stored plaintext `walletpass` (the only device-side copy that still decrypts the wallet). Also a `Remove("waletpass")` typo at :126 (removes the wrong key). Verify → then commit. | `LaunchRestorePage.xaml.cs:122–146` | ~1h |
| ~~L7~~ | **Launch (restore — wrong filename shown)** | *(✅ **LANDED #334** — verified 2026-09-06 in `LaunchPage.onSelectFile`: `Utils.sendUiCommand(this, "setUploadedFileName", pickedName ?? filepath)` — the picked display name is pushed, and the staging path is used only when the picker gave no name.)* Original ask: push the user's PICKED filename to `setUploadedFileName`, not the internal staging path. | **Support-session finding 2026-07-08:** the restore screen shows `wallet.ixi.tmp` after the user picks `spixi.account.backup.ixi`, making it look like the wrong file is selected. Cause: `onSelectFile` copies the picked bytes to `<spixiUserFolder>/wallet.ixi.tmp` and pushes THAT path to `setUploadedFileName` (LaunchRestorePage.xaml.cs:118) — the original filename from `SFilePicker.PickFileAsync()` is never sent. The restore itself is CORRECT (reads the .tmp copy); only the label misleads. Pass the picked filename (or add it as a 2nd arg). | `LaunchRestorePage.xaml.cs:80,118` | trivial |
| L8 | **Launch (SECURITY — plaintext wallet password)** | Stop storing the wallet password in CLEARTEXT device Preferences; use secure storage / device keystore (or encrypt at rest). | `walletpass` is written and read in plaintext (`Node.cs:250` `// TODO: decrypt the password`, `LaunchCreatePage.xaml.cs:147`, `LaunchRestorePage.xaml.cs:130` `// Todo: secure this`). SECURITY.md-relevant: anyone with device/file access reads the wallet password. (Its one upside — a plaintext recovery copy — is exactly why it should move to `SecureStorage` with an explicit recovery story.) | `Node.cs` + create/restore/retry `Set("walletpass")` sites | ~2–3h |

*Launch notes (no C# ask):* the redesigned launch-shell absorbs all five legacy pages (`intro`/`intro_new`/`intro_restore`/`intro_retry`/`onboarding`) but wires to them **unchanged** — one shell source (`src/shells/launch.html`) is dropped in over all five filenames by `build-shells.mjs`, each booting its own view (`window.__LAUNCH_VIEW__`). The welcome CTAs emit the NAVIGATION verbs (`ixian:create`/`ixian:restore`) so C# pushes the real create/restore pages (a component hook `onGoCreate`/`onGoRestore`, added additively). `ixian:accept` is recorded once at the first welcome CTA tap (the only page that handles it). Avatars fall back to gradient tiles (`loadAvatar`'s absolute path doesn't resolve in the self-contained shell — the repo-wide avatar flag, not launch-specific). Onboarding illustrations (`images/onboarding/step1–4.svg`/`restore.svg`/`join-community.svg`) fail-soft to hidden until re-export (#174).

*Apps notes (no C# ask):* the 6-arg `addApp(id,name,icon,publisher,isSingleUser,isMultiUser)` **already carries publisher + capability flags** — the apps-shell-spec §7/§8 "add publisher" ask is satisfied (home tab renders the creator subtitle from it). Direct-launch (`ixian:startApp`/`startAppMulti`) + a recents strip + the in-tab details/add surfaces are FE work deferred to the **standalone apps-shell repoint** (DECISIONS + apps handoff), not C#. One FE component bug to fix there: `apps-item.js` renders the ⋮ `menuBtn` even when `onMenu` is undefined (only the click handler is guarded) — home.html hides it via CSS for now; the real fix is to guard `menuBtn` *creation* on `onMenu`.

## Chat info / Contact details (Batch 2 — #196)

*Both surfaces wired zero-C# against the frozen bridge: redesigned `contact_details.html` shell (1:1/bot, ContactDetails page) + an in-chat group/bot info takeover (SingleChatPage). The rows below are gated OFF or best-effort until the cutover.*

| # | Type | Ask | Why | Effort |
|---|---|---|---|---|
| CI1 | **Group roster** | **✅ FE DONE (Damir 2026-07-08) — the roster push ALREADY EXISTED, was just unwired.** `ixian:loadContacts` → `addContact(address, nick, avatar, role)` per member (`SingleChatPage.xaml.cs:451-474`, full `friend.users.contacts`). The chat shell now emits `ixian:loadContacts` on chat-info open + builds the member list from it (was a no-op stub → showed only ~39 seen senders). **Remaining [BE], optional:** (a) a numeric member **count** (the true bot total is `botInfo.userCount`, already in the localized `setOnlineStatus` string shown in the topbar; the roster list = synced participants, which may be fewer); (b) a per-member **admin flag** in the push (kick/ban is gated on `mode.admin` today, so members aren't individually flagged — **and the component's "never kick/ban a fellow admin" guard (`chat-info.js` `!m.admin`) is DORMANT until this lands: only the OWNER is protected (#249 loop C-2). The `role` int is already pushed but its semantics live in Ixian-Core — BE names the admin value(s), FE maps `role→admin`**). | Was best-effort from SEEN senders only. | `SingleChatPage`/`ContactDetails` (optional numeric count + per-member admin flag / role semantics) | ~1–2h |
| CI2 | **Contact activity enum** | `addPaymentActivity(txid,type,time,amount,confirmed)` sends `type` as a LOCALIZED "Sent"/"Received" string (direction is a fragile heuristic) and `confirmed` as `"true"/"error"` (collapses pending vs failed). Send a direction + status enum. | Contact-details payments accordion shows verbatim label + best-effort arrow; pending/failed indistinguishable. | ~1–2h |
| ~~CI3~~ | **1:1 mute** | *(✅ **LANDED (NOTIF-2)** — verified 2026-09-06: `src/shells/contact_details.html` renders the 1:1 surface with `capabilities: { presence: true, notifications: true }` and a comment that says notifications are LIVE for 1:1. The persistence is the same native store CH4's mute uses (`SNotificationPrefs`), reached through `ixian:mutechat:`. The group/bot toggle keeps its own `ixian:enableNotifications` / `ixian:disableNotifications` bot actions.)* Original ask: 1:1 notifications/mute command (today only groups/bots have `en/disableNotifications`). | Contact-details notifications row is `capabilities.notifications:false` (hidden, ready). | ~1–2h (ties §9) |
| CI4 | **Bot destructive** — ⚠ **still a DECISION, but the anchor in this row is now WRONG** | *(Corrected 2026-09-06: `ixian:remove` on `ContactDetails` is RETIRED — the file says so in a comment — and bot info no longer uses an in-chat takeover at all: bots ride the shell-side ContactDetails surface (#249). Contact removal now runs through `HomePage`'s `ixian:removecontact:<addr>:<leave>` (see CH3). So the question is unchanged but it is asked of a different surface: **does a bot room get a destructive row on the ContactDetails pane, and is it "leave" or "remove"?** `ixian:leave` on ContactDetails is still group-only.)* Original ask: a bot chat's info takeover has no in-chat leave/remove verb (`ixian:leave` is group-only; bot removal lives on ContactDetails via `ixian:remove`). Decide: surface a bot "remove/leave" from the chat, or route to ContactDetails. | Bot info takeover currently shows no destructive row. | decision |
| ~~CI5~~ | **Component hero polish** | *(✅ **LANDED #204 / #302** — verified 2026-09-06: `src/components/chat-info.js` takes `avatar` (hero photo src, path or data URI, gradient on `onerror`), `avatarSeed`, and `online` (presence dot on the hero, 1:1 only). This was always an FE gap and it is closed; no C# was ever needed.)* Original ask: `createChatInfo` renders neither a hero avatar IMAGE nor a presence line from `setAvatar`/`showIndicator` (stored, unused; gradient hero + `capabilities.presence` only). FE component gap, not a bridge gap — pair with the repo-wide avatar path-resolution flag. | Hero is gradient-only; presence line hidden. | FE, ~1–2h |
| CI6 | **Shared media / files feed** (Damir 2026-07-10, desktop-pass unit 6) | Chat-info should list shared media + files. NO push contract exists — ContactDetails/SingleChatPage never enumerate a conversation's attachments. Proposed: `clearSharedMedia()` + `addSharedMedia(msgId, kind 'image'\|'gif'\|'file', name, size, ts, thumb?)` on ContactDetails (1:1) and the chat-info roster path (groups), thumbs as data URIs (X1 pattern), tap → the existing open-file/media verbs. FE section is designed in `createChatInfo` (`media[]` + `capabilities.media`, demo-fed) — lands the moment the feed exists; NOT built on a guessed shape (#215 lesson). | Chat-info pane/takeover shows no media/files section (gated). | ~0.5–1d |
| CI7 | **Group ADMIN edit (rename / re-avatar) + shell-side BOT info** | **Group-info-as-a-pane LANDED FE+small-C# (#248):** ContactDetails now carries the full group surface (meta + roster + owner chip + leave/notifications/kick/ban forwards) — groups get the same desktop pane/takeover as 1:1. **REMAINING [BE]:** (a) admin **rename/re-avatar** for groups — VERIFIED absent from the app tree (only `SpixiMessageCode.createGroup`/`leave` exist; a group-meta UPDATE message is an Ixian-Core/protocol addition — #215 class, not built on assumption); FE edit affordances land the moment the verbs exist. (b) **BOT info** stays the in-chat takeover (channel-aware content) — a shell-side bot surface needs the channel/server-desc data routed to ContactDetails (pairs CI4). (c) per-member **admin flag** still missing from the roster push (CI1(b)) — the Admin badge renders only if fed. | Groups: no name/photo edit even for admins; bots: header opens the in-convo takeover. | protocol + ~1–2d |

## Contacts (Batch 3 — #197)

*Contacts wired into the home shell zero-C#: FAB→picker, topbar→directory (fed by HomePage `clearContacts`/`addContact`), add-contact = redesigned `contact_new.html` shell. Below need C#.*

| # | Type | Ask | Why | Effort |
|---|---|---|---|---|
| CO1 | **Roster flags** | Add a `pending`/RequestSent flag + a contact `type` (0 normal/1 group/2 bot) to HomePage's `addContact(address,nickname,avatar,online,unreadCount)`. | Directory/picker rows can't show the "Request sent" badge or gate group-add on type (both built, unfed) — HomePage's 5th arg is unreadCount, no pending/type. | ~1–2h |
| ~~CO2~~ | **Group create host** | *(✅ **LANDED #265** — verified 2026-09-06: `HomePage.onNavigating` dispatches `ixian:creategroup:<'1'\|'0' blind><name>:\|<addr>\|<addr>…` and feeds the same `HandlePickSucceeded` core (`GroupChat.CreateGroup` + avatar promotion + the createGroup message). The redesigned in-shell multi-select → setup flow is the live path; no money picker is involved.)* Original ask: either dispatch `ixian:select:<flag+name>:\|addr…` on HomePage, or accept the native WalletRecipientPage multi-picker for v1 (current). | The in-shell `createGroupSetup` (multi-select→setup→create) is built but its result verb is a WalletRecipientPage verb → v1 routes "Create group" to the native picker (`ixian:newchat`). A HomePage `select` (or a redesigned recipient shell) un-defers it. | decision + ~½ day |
| CO3 | **Add-contact failure push** | Add `onRequestFailed(msg)` (or reuse an error push) after `ixian:request:<addr>` rejection (self / already-a-contact → native alert, no push today). | Send-request is fire-and-forget: success pops the page, failure leaves Send latched. FE interim = a 6s timeout fallback restoring the button with soft copy; a real push replaces the guess. | trivial |
| CO4 | **checkAddress correlation** | `onValidAddress(address)` carrying the validated address. | Live-validation ✓ can't correlate which in-flight check succeeded (silent-on-failure, no address in the reply) → a narrow stale-✓ race; C# re-validates on request so cosmetic. | trivial |
| CO5 | **Dual-nick** | Roster `addContact` sends ONE resolved nickname → can't show a contact's ORIGINAL nick under a user-set custom name; append `originalNick`. | contacts-spec §7①; row subline is the truncated address until then. | ~1h |

## Apps details / add (Batch 4 — #198)

*`app_details.html` (AppDetailsPage) + `app_new.html` (AppNewPage) redesigned as shells, zero-C#. Below need C#.*

| # | Type | Ask | Why | Effort |
|---|---|---|---|---|
| A3 | **App verified flag** | `AppDetailsPage.init`'s `verified` arg is hardcoded `"False"` (+ a hardcoded trailing `"True"`). Send a real signed-app trust flag. | The details page can't show a trustworthy "verified publisher" badge; suppressed until real. | ~1–2h |
| A4 | **App fetch failure push** | Add `onFetchFailed(msg)` (or reuse an error push) after `ixian:fetch:<url>` fails (today only `showUrlError`, no per-cause message). | Add-app "Get app" is indefinite-loading; FE interim = 8s timeout unwedge; a clean push lets the button restore with a real reason. Same class as CO3/L1. | trivial |
| A5b | **installed casing** | `init`'s `installed` arg mixes `"false"` (installing) with `Bool.ToString()` ("True"/"False") — FE handles defensively (`asBool`); normalize server-side. | Fragile bool parse. | trivial |

## Cross-cutting (later)
- **[D1] Desktop: RESIZABLE left pane — ✅ LANDED #240 (fable desktop-pass batch 2, small C#).** Native 6px pan-grip BoxView on `HomePage.xaml` mainGrid col 0's trailing edge (transparent — the visible hairline stays the shell-painted #237 strip): pan resizes col 0 clamped **280–520**, double-tap resets 400, width persisted (`Preferences leftPaneWidth`) + restored clamped on every wide-layout pass; hidden <700px. Overlay/lock stages are added AFTER the grip → takeovers and in-place locks cover it (#230 ordering intact). NIT dials: no col-resize cursor (no cross-platform MAUI cursor API) · RTL pan sign untested (app is LTR). *(Original ask kept below.)* The home pane (rail + chats/apps/wallet list WebView, native grid col 0) should be drag-resizable against the right pane (conversation WebView), like the demo divider (280–520, dbl-click reset). The boundary is between two NATIVE WebViews (#221 isolation model) → the divider must be native: a GridSplitter-equivalent (or pointer-drag strip) on the HomePage grid adjusting col-0 width + persisting it. Zero-FE (the shells already reflow to any width; FE hairline on the home pane's right edge landed in r2). Belongs with the unit-2/6 small-C# desktop batch (Account-as-pane / chat-info pane host). | `HomePage.xaml(.cs)` grid columns + a width setting | small C#
- **Canonical §5 shell filenames + `setRoute`** (ARCHITECTURE item 5) — ⚙ **MOSTLY LANDED.** Verified 2026-09-06 by listing every `.html` name referenced from `Spixi/Pages/`: the drop-in-over-legacy-filenames stage is OVER. The names in use are `chat.html · settings.html · contact_details.html · contact_new.html · app_details.html · app_new.html · downloads.html · dev.html · contributors.html · scan.html · lock.html · call.html · empty_detail.html · settings_backup.html · settings_encryption.html · wallet_sent.html` — all canonical. **RESIDUAL: two legacy names remain** — `index.html` (the home shell) and `intro.html` (the launch shell) — and **`setRoute` was never built**. Renaming those two is cosmetic and can wait; `setRoute` is only wanted if a shell ever has to be told which view to boot by C# rather than by a build-time drop-in (launch does it today with an injected `__LAUNCH_VIEW__`).
- **[Track C] ✅ LANDED — `SetLockPage` + `settings_lock.html` are RETIRED.** Verified 2026-09-06: `Spixi/Pages/Settings/` holds only BackupPage, EncryptionPassword and SettingsPage; `settings_lock.html` is absent from `Spixi/Resources/Raw/html/`; and the bare-`ixian:lock` branch is gone from `HomePage.onNavigating`, which keeps a comment naming this row as the reason. *(Original ask below.)* Retire `SetLockPage` + `settings_lock.html` (DECISIONS #203, resolves the gap-audit [DEC]). The legacy set-app-lock page is ORPHANED in the redesign — App-lock is now an inline hub toggle (`ixian:lock:on|off` → `SettingsPage.xaml.cs:153`) and nothing navigates to `SetLockPage` (only legacy HomePage's bare `ixian:lock`, unused by any redesigned shell). No FE drop-in was built (a redirect to `settings.html` is unsafe — SetLockPage handles only `ixian:back`). Delete `SetLockPage.xaml(.cs)` + `settings_lock.html`, and drop the legacy `HomePage.xaml.cs:243` bare-`ixian:lock` → `PushAsync(new SetLockPage())` branch. | `SetLockPage.*` + `HomePage.xaml.cs:243` + `settings_lock.html` | trivial |
- **[X1] Avatars + app-icons → data-URI push — ✅ LANDED #217 (Option A, DECISIONS #204).** `Utils.imageToDataUri(path)` (Utils.cs) converts a readable LOCAL avatar/app-icon file → `data:image/<mime>;base64,…` (mime by ext; `ConcurrentDictionary` cache keyed on path+last-write-time; try/catch → raw path on IO failure). Passes through UNCHANGED: null/empty, `http(s)` remote URLs, `img/` WebView sentinels, and any non-existent path (shell gradient-fallbacks those). Wrapped at every REDESIGNED-shell avatar/icon push, at the FINALIZED value: **SingleChatPage** (message avatar :1278 → covers message/payment/file/app-request pushes · app_image :1498 · member avatar :463 · loadApps icon :1116), **HomePage** (addContact :866 · getFriendMessageHelper avatar :1037 → both addChat · loadAvatar :676/:1453 · addApp icon :1654), **ContactDetails** setAvatar :194, **SettingsPage** loadAvatar :81/:389/:427 (raw sentinel check at :71 preserved — wrap is at the push arg only), **LaunchCreatePage** loadAvatar :123, **AppDetailsPage** init icon :153 (remote `app.image` http passes through). **EXCLUDED (legacy/native, do at their repoint):** WalletRecipientPage/WalletSend2Page + legacy AppsPage. **⚠ WalletSentPage's repoint LANDED (Batch B B3, #259)** → wrap its `addEntry` avatar arg (xaml.cs:176/:214) with `imageToDataUri` now — the redesigned detail shell threads it into the contact avatar (createAvatar `src`, onerror→gradient); until wrapped, the raw path resolves on WinUI only. **C#-only → NO FE/bundle/shell change** (FE already consumes data-URIs). **#46 reviewer CLEAN 0 MAJOR/0 MINOR.** WinUI unaffected (paths already resolved; a real path now becomes a data-URI WinUI also renders); the actual win is iOS/WKWebView (verify at the iOS pass). *(historical context below.)* C# pushes filesystem PATHS (`getAvatarPath`/`getOwnAvatarPath`; app `icon.png`, MiniAppManager.cs:374) as `<img src>`. Per-platform resolution of a raw path from the Raw-assets origin (`SpixiContentPage.cs:179`): **WinUI/WebView2 resolves** (file://→file//, #190 confirmed) · **Android likely resolves** (`file:///android_asset/` origin + `AllowFileAccess/AllowFileAccessFromFileURLs=true`, WebViewRenderer.cs:356 — UNTESTED, device-check) · **iOS/WKWebView is the prime suspect for BLOCKING** (strict file:// directory sandbox; the avatar dir ≠ the html dir). Legacy used the identical `<img src=path>` mechanism, so wherever legacy showed photos the redesign does too. **Ask:** at each push site, read the image bytes → base64 → push `data:image/png;base64,…` instead of the path (uniform on every platform; small payload — avatars/icons are KB; add a C# encode-cache keyed on file mtime). **FE is ready NOW (zero-C#, #204):** every avatar/icon consumer threads `src` and degrades to the deterministic gradient on `onerror` — validated end-to-end by `src/demo/avatar-datauri.html` + the smoke `avatar-datauri.html` block (a real `data:image/png` renders through c-avatar / c-app-icon / app-invite bubble / createChatInfo hero+members). Consuming Option A needs NO further FE change. | avatar/app-icon push sites (HomePage/SingleChatPage/ContactDetails/Settings/Launch `.xaml.cs`) + a shared `Utils.imageToDataUri(path)` helper | ~2–3h + cache
- **[N1] ✅ LANDED — chat-open blue flash.** Verified 2026-09-06: **Fix A** shipped at #222 (`ThemeManager.getSurfaceColor()` paints the page, the content and the WebView; the legacy launch-blue `getBackgroundColor()` was the flash), and **Fix B — Damir's preload — shipped at #800**: `HomePage` stages a SPARE `SingleChatPage` whose shell is already booted and hands it the friend on tap (`pushSpareChat`), so the user waits on the chats list and lands on a painted conversation. Every refusal falls back to the construct-and-stage push. *(Original ask below.)* Chat-open blue flash (Damir F5, HIGH-visibility). Entering a chat shows a ~½s blue pane before the WebView paints — it's the **native page/WebView background** showing during navigation, BEFORE `chat.html` loads (the shell's own instant-bg + boot spinner only apply once the HTML paints, so they can't cover the pre-paint window). **Fix A (trivial, do first):** set the `SingleChatPage` ContentPage + WebView `BackgroundColor` to the dark surface (`#13171b` / a resource) so the flash is dark→dark, imperceptible, instead of blue. **Fix B (Damir's idea, best for mobile):** preload the chat WebView in the background (offscreen) on chat-row tap, keep the user on the chats list for the ~½s until it signals `ixian:onload`, then present the already-loaded chat — lands them on a populated conversation with no flash. B is a native navigation change; A is a 1–2 line cosmetic. | `SingleChatPage.xaml`/`.cs` + the chats-list tap handler (HomePage) | A: trivial · B: ~½ day |
- **[A8] Media preview + file-open affordance (Damir F5).** (a) A downloaded image/GIF shows as a generic file bubble — the demo's media previewer/`openMediaViewer` can't render because the shell can't tell media from a file: needs a **media flag on `addFile`** (or `addMedia`). [BE] (b) **✅ FE DONE #192** (`typed-bubbles.js` createFileBubble/setFileProgress + typed-bubbles.css): a completed file bubble now shows an explicit accent **"Open file"** label (gated on `onOpen`); tap still fires `ixian:openfile:<fileid>`. (c) **"View in downloads"** (open the folder + briefly highlight the file) has no verb → add e.g. `ixian:revealfile:<fileid>`. [BE] | `SingleChatPage` addFile (media flag) + `file-bubble.js` (open label) + a reveal verb | (b) trivial · (a)/(c) BE |

- **[#82 / N-media] Remote media LOAD-BY-DEFAULT (Damir 2026-07-08 posture, no verb needed).** The chat now auto-loads remote GIFs/images by default (legacy parity) and persists per-peer loaded URLs (`spixi.media.loaded.<addr>`) so they survive leaving + re-entering a chat (fixes the "GIF hidden again on re-open" bug). Auto-loading a remote asset **reveals the reader's IP to the host** (P2P has no proxy). Accepted by Damir as the default; the opt-out is `spixi.media.autoload='off'` → tap-to-load (a settings toggle wires to this key — UI deferred). **BE/security:** confirm the posture; consider a relay/proxy for privacy-sensitive users. OpenGraph link-preview cards stay CORS-blocked client-side (need sender-composed meta or a proxy). Sent remote-media tiles now carry a 2px outgoing-bubble-colour border. [posture/decision]
- **[N2] Call UI — ✅ RESOLVED (#270): calls present on the NATIVE CallPage surface** (ring full-window / in-call top strip, one per window, identity pushed by C#). The Batch-A per-shell call-ui wiring is REMOVED. Remaining call rows: C22 (return-to-call) · the legacy-page bar dial (#270 note) · C20 (mini-app session UX decision). | #270 | done |
- **[i18n-C#] Hardcoded English in C# alerts (Batch A finding; ENUMERATED by the #269 sweep, CORRECTED by the Opus Q3 loop).** Raw-English alert copy that bypasses `_SL`: `HomePage.xaml.cs:1175` "No recipient selected…" / "Please select a recipient to start the chat." (**the #269 row cited :1112 — wrong line, corrected here**) · `HomePage.xaml.cs:194` + `:202-203` + `:208` fatal-exception dialogs — ALL FOUR with a hardcoded "OK" (→ `global-dialog-ok`) · **NEW (missed by the #269 sweep): `Spixi/Pages/Launch/LockPage.xaml.cs:214`** — the biometric-failure dialog localizes its title/body but passes a hardcoded **"Cancel"** as the dismiss button (→ needs a `global-dialog-cancel`-class key). Also latent, not a leak today: `Spixi/Platforms/Windows/SSystemAlert.cs:37` hardcodes `CloseButtonText = "OK"` and **ignores** its `cancel` parameter — currently zero callers, a landmine if ever wired. No raw-English `sendUiCommand` push exists (grep clean — that half of the #269 claim holds). | the five alert sites → `_SL` keys + lang entries | ~1h |
- **[SPLASH-ART] ⚙ MOSTLY LANDED.** Verified 2026-09-06: `MauiSplashScreen` now carries the new brand colour (`Color="#175595"`, `Spixi/Spixi.csproj`), and the Android 12+ theme-aware splash shipped at #534 with the light-mode squircle cause found (a missing `windowSplashScreenAnimatedIcon` in `values-v31/styles.xml`). **RESIDUAL: the iOS LaunchScreen has not been themed**, and the in-app boot moment is a separate FE item. *(Original ask below.)* OS splash = native/platform asset task (Batch A interview, Damir). `MauiSplashScreen` (Spixi.csproj:107, `splash.svg` on #144576) is a build-time rasterization — static, one colour, no theme variants, no animation. Damir's splash ask splits: the **in-app boot moment** = FE zero-C# (lock.html-style boot block + CSS-animated logo — FE batch, not this doc); the **OS splash art refresh** (new mark/brand colour, optional Android 12+ splash API / iOS LaunchScreen theming) = native per-OS asset work for BE/Damir. | `Resources/Splash/splash.svg` + per-OS splash config | design + ~½ day |
- **[N3] ✅ LANDED (#222 · #224 · #225) — pushed-page flash + Account slide-in flicker.** ⚠ **This row was TRUNCATED mid-word in every earlier copy of this file** (it ended at "…covers the bundl"). It is written out here in full from `DECISIONS` #202, which is where it was first recorded, and then closed. **What the row said:** the FE fix removed the two WebView-internal flicker causes on the pushed utility shells (contact_details · app_details · app_new · contact_new · settings_backup · settings_encryption · downloads · dev · contributors, plus home and settings): (1) a head-top synchronous `data-theme` script sets the theme BEFORE any paint, so there is no light↔dark flip, and (2) the instant-background `<style>` keys off `data-theme` and a static themed boot spinner covers the **bundle-load gap**. What was LEFT for C# was the residual NATIVE page-push flash and the Account slide-in — one base-class change: `SpixiContentPage` plus the WebView `BackgroundColor` set to the themed surface, and the push made non-animated. **Why it is closed:** #222 built load-then-move staging plus `ThemeManager.getSurfaceColor()`; #224 fixed the two always-true reloads that stacked a double boot in front of the user; and **#225 removed the mechanism entirely** — redesigned screens are no longer pushed at all. They load invisibly inside HomePage's grid and are made visible in place, so the WebView2 re-attach repaint that caused the flash never happens. Verified 2026-09-06: `SpixiContentPage.pushPageLoaded` and the overlay stack are in the tree, and `HomePage` stages the pre-warmed chat through the same path (#800). **Nothing to build.** | #222/#224/#225 | done |

## Payment auth + privacy (added 2026-08-07, Damir dial: BE rows now)

- ~~[PA1]~~ **✅ LANDED #525 (the wallet pass).** "Confirm payments" toggle (SettingsPage `ixian:paymentAuth:on|off`, instant-persist `paymentauth` preference, cap + echo push) + the biometric step INSIDE `SPayments.confirmAndAuth`, immediately before BOTH sign sites (signSend + payRequest). Reuses the shipped Plugin.Fingerprint exactly like the app lock; WinUI skips biometrics (lock parity) and keeps the plain native confirm; auth errors FAIL CLOSED while the setting is on. Residual for BE: the LEGACY money pages (WalletSend2Page / WalletContactRequestPage) do NOT carry the gate — they retire at the §5 repoint; until then a user can bypass PA1 by... nothing: the redesigned shells no longer route there, only an old exe would, and an old exe has no toggle. Original spec below for reference.  Damir ask (2026-08-07). All signing already lives in C# (SECURITY.md: shells emit intent only), so this is a NATIVE gate inserted at the existing sign/broadcast sites: (a) a settings toggle ("Confirm payments: off / password / biometric" — the legacy §9 payment-auth slot exists in the settings audit); (b) iOS/Mac biometric = `LAContext.EvaluatePolicy(DeviceOwnerAuthenticationWithBiometrics)` (~50 lines platform code, falls back to device passcode), Windows = `UserConsentVerifier`, Android = `BiometricPrompt`; password variant re-uses the wallet-password check the lock machinery already has; (c) the gate lives IMMEDIATELY before the C# sign step for send / contact-request pay — never in the WebView (★ C# TOUCHES NO RISKY PARTS is preserved: this ADDS a native check, moves nothing into the WebView). FE half (small, zero-risk): a settings row + capability gate, buildable any time. Estimate: ~1 day C# incl. per-platform auth glue + toggle persistence; the sign-site insertion is the part that wants BE eyes (enumerate every signing entry point so none bypasses the gate — the security-review doc's site list is the checklist).
- **[PV1] ⚙ PARTIAL — Privacy settings that actually WORK.** Verified 2026-09-06: the hub no longer omits the block. `SettingsPage.onLoad` pushes `globalNotifications` in its caps string, and `pushProvider` where a push provider exists; `src/shells/settings.html` renders a Notifications screen and a Privacy screen against those caps. ✅ **globalNotifications and pushProvider are LIVE.** **RESIDUAL, still gated OFF because no verb exists:** `readReceipts` and `typing` (`capabilities: { readReceipts: bridge.cap('readReceipts'), typing: bridge.cap('typing') }` — a repo-wide search finds no C# handler for either), plus presence visibility and last-seen. Those are still per-toggle C#/core work: name the emission site to suppress, and say whether the protocol tolerates the absence on an old peer. *(Original ask below.)* Privacy settings that actually WORK. Damir ask (2026-08-07). The redesigned hub deliberately OMITTED the legacy §9 privacy/notifications toggles because SettingsPage has no verbs for them (they'd render but do nothing). Making them real is per-toggle C#/core work, not FE: read receipts (suppress `msgRead` emission), typing indicators (suppress `msgTyping` emission), presence visibility (PresenceList participation — Ixian-Core adjacent, pairs with the F4/#300 trust-signal row), last-seen. FE settings rows + capability gates are trivial once each verb exists (`setCaps` grammar, the S14 pattern). Ask per toggle: which signal to suppress at which emission site + whether the protocol tolerates the absence gracefully on old peers. Estimate: ~½ day per toggle C#-side once the emission sites are enumerated; enumerate first with the BE engineer.

## #371 additions (2026-08-17 — Damir's F5 walk)

- **[Q1-ESC] ★★★ THE BOT-ROOM IDENTITY FIX (Table B q1 / D-14, third escalation — now a DAILY-VISIBLE product break).** The public Spixi room renders every recent message with no name, no tappable sender, no tip, and identical avatars. Verified at `097341a`, `FriendList.addMessage`: (1) `if (friend.type == FriendType.Normal) set_sender_address = null;` (5643e5b) nulls the address for every bot-room message at STORE time; (2) the nick is stored only if the sender is already in the 500-cap local roster at receive — almost never in a 10k room; (3) **the built-in nick backfill (FriendList.cs:107-118) is structurally dead in bot rooms** — it keys on `messages[i].senderAddress`, which (1) just nulled, so the `requestBotUser` round-trip repairs nothing, ever. The ask, politely: the one-word guard `&& !friend.bot` on (1). It restores addresses for new messages AND revives the backfill. Please also confirm: rows already stored since 0.9.8k have nothing to key on — is any migration/repair possible, or is that history permanently anonymous (we will say so honestly in release notes)? | `FriendList.addMessage` | one word + a question |
- **[N57?] Group message visibility appears to require a DIRECT connection to the sender** (private groups; "legacy worked without this, owner needed to be connected only"). TRIAGED 2026-08-17 — code pre-read done at `097341a`, repro protocol written: `docs/n57-triage-group-visibility.md`. Three candidate mechanisms, ALL Core-side: (1) silent arrive-then-DROP when the wire sender is absent from the receiver's local group roster (`GroupChat.ValidateAndGetGroup` → `CoreStreamProcessor.cs:818-831`, no storage, no receipt, B's tick stays on clock); (2) direct member-to-member fan-out replaced the legacy owner relay (`sendGroupSpixiMessage:323-413` — the owner relays ONLY on the missingContact path), so B→C needs B to reach C; (3) owner-offline relay gap on that path. The FE and the C# push path are verified NOT the hiding layer. Damir runs the protocol's 4 legs; the fingerprint log lines in the doc decide the mechanism. The MESSAGE twin of q11/N33 — likely one combined relay row. | `CoreStreamProcessor.cs:323-413, :818-831` · `GroupChat.ValidateAndGetGroup` | repro legs → verdict |

- **[NT1] ⚙ PARTIAL — Android notification GROUPING.** ✅ **Tier (a) LANDED.** Verified 2026-09-06 in `Spixi/Platforms/Android/SPushService.cs`: the notification id is now derived from the sender ADDRESS, not the message id, and the code comment says so — `manager.Notify` UPDATES that chat's existing row instead of posting another one beside it. One row per chat. **RESIDUAL: tier (b) is not built** — there is no `MessagingStyle` and no group summary notification, so a row shows only the latest text and cannot expand into the per-message history. It still pairs with the N35 deep-link ask and with AND-15-BE. *(Original ask below.)* Android notification GROUPING (Damir repro: 15 messages from one sender = 15 tray rows). Verified cause in `Spixi/Platforms/Android/SPushService.cs:179`: `manager.Notify(messageId, ...)` posts with a UNIQUE id per message, and `SetGroup(data)` is set with NO group summary notification, so Android never collapses the stack. No FE lever exists (the tray is native). Two tiers, engineer's pick: **(a) cheap interim, ~4 lines** — stable notification id per chat (hash of the sender key) so each new message REPLACES that chat's row + `SetNumber(unreadCount)` (the count already reaches `showLocalNotification`); one row per chat, latest text. **(b) proper fix (the N35 round)** — `MessagingStyle` per chat + a group summary notification: expandable per-message history in one row, and it pairs with the N35 deep-link ask (tap → straight into that chat, not the list) and the AND-15-BE dead-process typing row above. iOS twin: `thread-id` per chat when the OneSignal payload question (AND-15-BE) is settled. | `SPushService.showLocalNotification` (+ per-platform twins) | (a) trivial · (b) small-medium |

## #334 additions (2026-08-11 overnight — the fix session)

- **[FC1] `fileCancel` protocol code — durable sender-side file-offer retraction.** The #334 interim Cancel (own un-accepted offer → the delete grammar + `TransferManager.removeOutgoingTransfer`) is honest sender-side but leaks peer-side: a remote `msgDelete` is UI-only (**C16** — the peer's offer row resurrects on reopen with a live Accept), and a late Accept against a dead transfer spins at 0% forever (`receiveAcceptFile`/`sendFileData` return silently on unknown uid — the SAME failure class as a sender restart, pre-existing). Full fix: (a) land **C16** (remote msgDelete mutates core) so the delete-as-retraction is durable pre-accept; (b) an unknown-uid NACK from `receiveAcceptFile`/`handleRequestFileData` + receiver teardown (drop from incomingTransfers, delete the `.ixipart`, flip the row to 'canceled') — which effectively wants a dedicated `fileCancel` SpixiMessageCode (Ixian-Core enum). | TransferManager + StreamProcessor + core enum | small-medium |
- **[AV1] Avatar HISTORY / carousel (Damir ask 2026-08-11).** Contact details now opens the avatar full-size (FE, #334); a carousel needs avatar history, which neither core nor the bridge carries (one `getAvatarPath` per contact). If wanted: store prior avatars on change + a `getAvatarHistory` push. | core storage + one push | BE dial |
- **[AND-15-BE] Notification payload TYPING for process-dead pushes.** The app-side per-type switch (#334) covers every app-alive case with zero wire change. A DEAD process shows whatever OneSignal renders — typing those (call vs message vs payment) means the push payload carries a type tag = new metadata disclosed to OneSignal + the push server (#232 privacy decision). Calls arguably need it to ring usefully from a dead process (CallStyle/full-screen intent rides the same decision). | push payload + Spixi-PushService | discussion first |
- **[SEC] Security-review MAJORs #8 + #9 (Android mini-app file-XHR read incl. `wallet.ixi` · unconditional WebView permission auto-grant)** — logged in `docs/security-review-for-be-engineer.md` #334 additions; walk the engineer through them with MAJOR #4's Android addendum (containment landed). | see the security doc | A3 walkthrough |

## The wallet pass (#522–#529, 2026-08-23) — new rows

- **[RC1] Request/invite CANCEL family — the protocol has NO withdraw verb (read at source, Ixian-Core `SpixiMessage.cs:20-79`, frozen `097341a`).** One answer for three asks (payment-request cancel · app-invite cancel · contact-request revoke): no `requestFundsCancel`, no revoke code, nothing. What shipped v1 (#529): the SENDER's "Cancel request" on a pending payment-request card = confirm → the EXISTING `msgDelete` path — the bubble is removed on BOTH ends (receiver honors + persists the blanking, `Friend.cs:961/:976`); a blanked re-push renders nothing (FE ghost guard). What needs core/BE: a real **cancel/withdraw stream message** so the receiver can show a "Canceled" STATE instead of a removal — wanted for app invites ("say canceled on both ends", Damir) and as the clean contact-request revoke (today `ixian:undorequest` removes the friend locally and never notifies the peer — the `// TODO` at `SingleChatPage.xaml.cs:405` is the protocol's own admission). One new SpixiMessageCode + handlers; design it once for all three kinds.
- **[W10] ✅ LANDED #640 — the legacy money pages are GONE.** Verified 2026-09-06: `Spixi/Pages/Wallet/` holds only `WalletSentPage` (the view-only detail page the redesigned shell drives). WalletSendPage, WalletSend2Page, WalletRecipientPage and WalletContactRequestPage, and their html, are deleted — which also closes the PA1 residual (they carried no auth gate) and the `WalletContactRequestPage:148` NRE. *(Original ask below.)* Legacy money pages retire at the §5 repoint — WalletSendPage / WalletSend2Page / WalletRecipientPage / WalletContactRequestPage (+ their html). The redesigned shells no longer route to them (`composeSend`/`payRequest` caps); they remain reachable only on an old exe. Retiring them also closes the PA1 residual (they carry no auth gate) and the WalletContactRequestPage:148 NRE (inherited).
- **[W11] `requestFundsResponse` is dropped when the chat page is closed** (`StreamProcessor.cs:231-268` — the whole state mutation sits inside `if (chat_page != null)`). INHERITED, but the new in-card Pay makes it more visible: the requester's card only flips if their conversation is open when the response arrives. Fix = mutate the message + persist even with no page, push only when live.

---

## From the 2026-08-27 iOS device pass (#596–#615) — two rows that cannot be fixed in the app

- **[N-BADGE, was device row C2] The launcher badge resets to 1 on every push while the
  app is KILLED, instead of accumulating.** ★ Not an app defect and not fixable in the
  app. APNs `aps.badge` is an **absolute number** — there is no increment primitive in
  the protocol. OneSignal's "Increase" badge type is implemented **client-side inside the
  NotificationServiceExtension**, which reads a running count from a shared **App Group**;
  our extension is not in the build (`Spixi/Spixi.csproj` — the `Spixi-PushService`
  project reference is commented out) and `Entitlements.plist` carries only
  `aps-environment`, deliberately. While the app is killed no code of ours and no code of
  OneSignal's runs, so the only value that can reach the icon is whatever absolute number
  the server put in the payload — the observed constant `1`. The app's own badge writes
  are absolute and honest (`SPushService.clearNotifications(FriendList.getUnreadMessageCount())`,
  every 2 s while foregrounded), which is why backgrounding and returning corrects it.
  **Two ways out, both outside the app:** the NSE + App Group (already specced in
  `docs/ios-nse-spec.md`, gated on Apple), or the push server sending a correct absolute
  `aps.badge` — which needs per-recipient unread state it does not have today, since it is
  a blind relay of an encrypted blob (`OfflinePushMessages.cs:63-64`). ⚠ Worth one `curl`
  against the OneSignal REST notification-detail endpoint before anyone acts: "Badge +1"
  in the dashboard is the dashboard's description, not the wire.

- **[N-LOCALTAP, the other half of device row C8] On iOS, a tap on a LOCAL notification has
  no owner.** `SPushService` writes `fa` into `content.UserInfo` (`iOS/SPushService.cs:348-352`)
  and **nothing in the repo reads `UserInfo`** — the reader was a custom
  `UNUserNotificationCenterDelegate` and it was deleted in the iOS-27 crash fix, which the
  file's own header records. OneSignal's `Clicked` event fires only for OneSignal
  notifications, so a row we posted ourselves through `UNNotificationRequest` never reaches
  `handleNotificationOpened`. Until 2026-08-25 **every** iOS notification was local, which
  is why C8 has always reproduced there. #612 fixed the half that is now reachable (the
  remote tap: the deep link is no longer consumed before it is delivered). The local half
  needs a delegate owner and must be built with the #280/#281 crash history in front of it
  — a prefixed-selector swizzle against the .NET registrar is what aborted last time.
  Android has had the equivalent since #329 (`PendingIntent` → `MainActivity.handleNotificationIntent`).
  🟡 Its own batch.

## From the 2026-08-29 batch (#624–#637) — Ixian-Core rows

These are the only things in that batch that could not be fixed in the app, and both of
them are **Ixian-Core**, which is frozen at `097341a`.

**CORE-1 · `kickUser` and `banUser` are EMPTY CASES.**
`CoreStreamProcessor.cs:2726-2732`:

```csharp
case SpixiBotActionCode.kickUser:
    return true;
    break;
case SpixiBotActionCode.banUser:
    return true;
    break;
```

Damir, on device: as **owner** of a private group, kicking a member did nothing. The app
sends a well-formed, signed action and every receiving client runs the code above.
A **bot room** works because its action is addressed to the bot **server**, which enforces
membership itself. A private group has no server, so the same message asks every member's
app to drop somebody — and nothing honours it.

Two changes are needed, not one:
1. **Implement the handler** for a `FriendType.Group` room (drop the user from `friend.users`,
   persist, and re-render).
2. **Define who may send it.** `GroupChat.CreateGroup` gives the creator `admin: true` and
   `JoinGroup` gives everyone else `admin: false`, and nothing verifies that flag against an
   incoming action. A kick that other clients honoured without checking would be forgeable
   by any member of the room. This half is the security half and it is the one to design
   first.

⚠ Until both land, the app hides Kick and Ban in private groups (#637, Damir's option A).
Bot rooms keep them — capability and visibility both. Do not "restore" the rows in the
frontend without the Core half; the reason they went is that they lied.

**CORE-2 · a receiver-side "Canceled" for a payment request** (predicted by `#529`, still open).
Cancel rides `msgDelete`, so the counterpart's CARD goes but the chats-list excerpt does
not, and there is no verb that says "this request is withdrawn". A protocol verb is the
honest fix. ⚠ Related and now CLOSED in the app: the white error page a canceled request
produced on Pay is gone with `WalletContactRequestPage` (#635), and the unguarded lookup
in `onViewPayment` is guarded, so a stale card can no longer crash — it just does nothing.

---

**CORE-3 · the SINGLE CHECK has no truthful trigger** (Damir's ruling, 2026-08-29, #649).

He asked for `clock → single check → double check`, and an earlier cut delivered the
single check by setting `sent` at the HAND-OFF — the moment the message entered the send
queue. He then ruled against it, correctly: *"it's a lie, if it hasn't left the device
then it's a clock, we agreed on this."* A message in the queue is on this device, which is
exactly what the clock means, so that tick was the ⑪ delivery lie on the busiest surface
in the app. It has been removed; the bubble goes clock → double check, as it did before.

**Why the app cannot fix this on its own — verified at source, with Core at `097341a`:**

| Candidate signal | Why it does not work |
|---|---|
| `PendingMessageProcessor.onMessageSent` | The only "sent" hook, and it is reached ONLY inside the `send_to_server` branch (`:504`) — the offline PUSH-SERVER path. |
| the direct relay | `sent = true` at `:453` is a local bool. It gates the push block and never leaves the method. |
| `CoreStreamProcessor` | **zero** virtual or abstract members — nothing to override. |
| `StreamClientManager` | a `static class`. No instance, no event, no hook. |
| the pending queue | a message stays queued until the recipient ACKs, so "still queued" ≠ "still on device". |

★ **AND THERE IS A SECOND BUG BEHIND IT.** Even where `onMessageSent` does fire, a GROUP
send is fanned out per MEMBER (`sendGroupSpixiMessage`), so it is called with the member's
`Friend` — whose message list does not contain the group message. `setMessageSent` writes
nowhere. The same defect makes `onMessageExpired` miss (the app works around that one in
`SpixiPendingMessageProcessor.markGroupCopyFailed`, #647).

**The ask, two parts:**

1. Call `onMessageSent` on the DIRECT-RELAY path as well, not only after a push-server
   accept — that is the moment the message actually leaves the device.
2. In a group, resolve and pass the GROUP's `Friend` (or the group address alongside the
   member) so the flag lands on the message the user is looking at.

Until both land, the single check is unreachable and the app is honest about it. ⚠ The
REPORTED defect is already fixed without this: the clock used to sit for ever because Core
only advances at the full member count, and the app now derives "delivered" at one
confirmed member (#643).

---

## From the 2026-08-30 batch (#657–#661) — Ixian-Core rows

Four rows. Three are new. The fourth is a question nobody in this checkout can answer, and
it is the one to read first.

---

**CORE-4 · `onMessageExpired` IS CALLED WITH A HARDCODED 0, AND ITS SIBLING IS NOT.**

`PendingMessageProcessor.cs:326`:

```csharp
onMessageExpired(friend, 0, pm.streamMessage);
```

`PendingMessage` carries a real `channel` field, and the same class passes it to
`onMessageSent` at `:504`. So one hook is told the truth and the other is handed a zero
that means nothing.

**What it costs.** A bot room stores its outgoing messages under
`friend.metaData.botInfo.defaultChannel`, which a BotInfo off the wire sets and which
`SingleChatPage` reads into `selectedChannel`. **Damir's own bot room has three channels.**
With the hardcoded 0:

* `friend.setMessageError(0, id)` finds no message on channel 0 and **writes nothing**;
* `friend.getMessage(0, id)` returns null, so **no UI push is made**;
* the bubble keeps its clock for ever, with no red failed state and no retry affordance.

★ **It cannot heal.** `errorSending` is written in exactly one place in Ixian-Core and
cleared NOWHERE, so a later reload cannot correct it either.

**The app's mitigation, and its limit.** `SpixiPendingMessageProcessor.onMessageExpired`
now resolves the channel from the message id before it writes
(`StreamProcessor.resolveChannelForMessage`). That resolver is fail-soft by contract: it
returns the fallback when no channel holds the id, so a 1:1 chat keeps today's answer
exactly. It **cannot** invent a channel; it only finds one that already holds the message.

**The ask: one word.** Pass the pending message's own `channel` at `:326`, as `:504`
already does. Then the work-around in `SpixiPendingMessageProcessor` becomes a belt instead
of the mechanism.

---

**CORE-5 · IS A REPEAT `connectToNetwork()` SAFE ON AN ALREADY-RUNNING NODE?**

`HomePage` re-enters its start block whenever a second `HomePage` is built — the unlock
path does this through `HomePage.Instance(true)`. The block now takes an "already running"
arm and **deliberately does NOT call `Node.connectToNetwork()` a second time.**

`Node.connectToNetwork()` (`Spixi/Meta/Node.cs:443`) calls
`NetworkUtils.resumeNetworkOperations()`, then **`StreamClientManager.start()`** and
**`NetworkClientManager.start(2)`**. Both managers live in Ixian-Core, which is frozen at
`097341a` and is not in this checkout, so *"is a second `start()` idempotent"* cannot be
answered from the app.

⚠ **There is no precedent in the app to copy.** `grep` finds exactly two
`connectToNetwork()` call sites besides this one — `App.xaml.cs:381` and
`App.xaml.cs:1426` — and both call it **only after a successful `Node.start()` on a node
whose `IxianHandler.status` was `stopped` or `stopping`. No site in this tree reconnects a
node that is already running.

⚠ **An earlier diagnosis was WITHDRAWN, not deleted.** It said the skipped
`connectToNetwork()` left the stream session down and caused a storm of ChaCha decrypt and
`SpixiMessage` parse errors in Damir's log. **Nothing in this tree shows a HomePage rebuild
dropping the stream session.** The errors are real; the causal claim is not established.
Do not re-open the arm on the strength of that sentence.

**The ask.** Read `StreamClientManager.start()` and `NetworkClientManager.start(2)` at
`097341a` and answer one question: **is a second call on a live node safe, a no-op, or
harmful?** If it is safe, the honest fix is to call `connectToNetwork()` on both arms and
delete this row.

---

**CORE-6 · `Node.start()` HAS NO FAILURE UNWIND, AND `running` IS LATCHED BEFORE THE FIRST
FAILURE RETURN.**

`Spixi/Meta/Node.cs:307` assigns `running = true`. The first failure return is at `:312`
(`prepareStorage`). **No failure path clears the flag**, and every statement down to
`return true` can throw. So `running == true` means only *"`start()` got past line 307"*.

★ **This is not hypothetical.** `App.xaml.cs` records the state from a real device log
(`fatalexception.txt`, 2026-08-24 12:28:00): a `KeyNotFoundException` on the wallet read
left a half-started zombie, and the real restore then got *"Cannot start Node, it is
already running"* while `connectToNetwork()` never ran.

**What the app did instead, in three attempts.** The app cannot fix Core, so it stopped
trusting the flag. `Node.startCounter++` is now the **last statement before `return true`**,
and a new `Node.connectCounter++` is the **last statement of `connectToNetwork()`**. The
guard is `Node.isRunning && Node.startCounter > 0 && Node.connectCounter > 0`, which answers
*"is this node up AND did this process connect it"*. A half-started node falls through, gets
`false` from `Node.start()`, and the user is told — which is honest, not silent.

⚠ **Why the app did not clear `running` itself.** An honest unwind is not one assignment. At
the first failure return `IxianHandler.status` is already `warmUp` and `UpdateVerify.start()`
has run; later returns sit above more started subsystems. **A cleared flag admits a SECOND
`start()` over half-started Ixian-Core services** — NetworkQueue, TransferManager,
UpdateVerify. `Node.stop()` cannot unwind it either, because it early-returns on `!running`.

**The ask.** A real failure unwind in `Node.start()`, written against Core: clear `running`
on every failure return **and** tear down whatever that return leaves started. Until it
exists, every consumer must test `startCounter`, never `running` alone.

---

**★★ THE MEMBERSHIP QUESTION — read this one first.**

The app now answers *"does anybody else have this message"* in ONE place,
`UIHelpers.anyOtherMemberHasMessage`. It names **no reaction key**: any reaction from an
address that is not the local user counts as evidence, because you cannot read, download,
like or tip a message you do not have.

⚠ **It answers "any ADDRESS that reacted", not "any MEMBER that reacted."** There is no
`friend.users` membership test in the walk.

Every writer in this tree passes a real member — `handleFileFullyReceived` passes the
downloading peer, and the `received:` / `seen:` receipts come from Core's own receipt path.
But **`Friend.addReaction` is Ixian-Core, frozen at `097341a` and absent from this
checkout**, so nothing here proves Core refuses a reaction from an address that is not in
the room.

**If Core does not refuse one, a single crafted reaction:**

* turns a group bubble to a **double check that no member supports**; and, worse,
* stops `markGroupCopyFailed` from **ever painting an honestly failed message red** — and
  that direction is unrecoverable, because `errorSending` has one writer in Core and no
  clearer.

⚠ **CARRIED, NOT INTRODUCED.** The old two-key list had the same hole: a crafted
`received:` had exactly the same effect. **What changed is the surface**, from two keys to
every key, and by how much cannot be measured from this checkout.

**The ask.** Read `Friend.addReaction` at `097341a` and answer: **does it verify that the
sender is a member of the room before it stores a reaction?** If it does not, that is the
place to fix it — one membership test at the writer closes every reader at once.

⚠ **Do not ask the app to add `friend.users.hasUser(sender)` as a work-around without an
answer first.** `users` semantics for a blind group and for a bot room are not answerable
from this tree, and **a wrong membership test would silently DELETE evidence** (#215) — a
message somebody really received would read as undelivered, and then as failed.

---

**CORE-7 · `OfflinePushMessages.sendPushMessage` RETURNS TRUE ON ITS SKIP PATH — the
"returned true ⇒ posted" invariant has one hole (Session H review, auditor B MINOR-1).**
`OfflinePushMessages.cs:59-61`: `FriendList.getFriend(msg.recipient) == null` → `return
true;` to drop the queue entry WITHOUT posting. Spixi's #650 "one honest check" fires on
that path — the message is marked SENT after the friend was removed with a message still
in the pending queue. Reachable only via removeFriend on a chat with a queued message
(the row + history are gone, so nobody sees the false check), and removeFriend refuses
while the friend is a group participant, so no amplification. Ask: a distinct return
(or an out-param) for "dropped, not posted", OR purge the pending queue in
removeFriend. The Spixi-side comment at `SpixiPendingMessageProcessor.cs` now names the
hole so nothing new is built on the invariant.

**CORE-8 (Session P #802 r7) · `Friend.getMessages(channel, msg_count)` REPLACES the channel
list whenever `msg_count != 100`** (`messages[channel] = readLastMessages(…)`, `Friend.cs`
`getMessages`) — and Spixi's `SingleChatPage.loadMessages` calls it with `messagesToShow`,
which is `Config.messagesToLoad` (50) on an open and 150, 200, … on load-more (the N52 step
skips 100), so EVERY open and load-more replaces the list. A message that arrives while that
read runs (`FriendList.addMessageWithType` fetched the list first, then `lock (messages)` +
`messages.Add`) lands in the ORPHANED old list: `writePendingMessages` later writes
`friend.getMessages(channel)` = the new list, so the arrival **never reaches disk** and is gone
on the next re-open; on the wire its live push is unordered against the load burst. Inherited
(baseline identical); Session P's batch transport serializes the SAME-list case (the pushes
run inside the list lock) but cannot reach the pre-read holder — the dictionary is private.
Ask: do not replace the list on a re-read (merge the read into the existing list under the
dictionary lock, or hand the loader a COPY), and take the write from the live list.
★ Session 5 (#1155, #1160) — CONFIRMED ON DEVICE as a user-visible loss and WIDER than the read race. Three more Core
facts (Ixian-Core @097341a) make it worse; Spixi now guards all three on its own side (`Spixi/Utils/ArrivalGuard.cs`),
but only Core can close them:
- **CORE-8a · the delayed write window.** An arrival is in memory + in the excerpt at once, on disk only after the
  storage tick (1 s loop, written when ≥ 1 s old or idle ≥ 200 ms — `LocalStorage.cs:168`, `:218–226`), so for up to
  ~2 s every re-read drops it — not only an arrival DURING the read. Push items are removed from the server right after
  processing (`OfflinePushMessages.cs:180–185`), before that write. Ask: merge (above), and write before removing.
- **CORE-8b · a write request made during a write is dropped.** `writePendingMessages` copies the list, writes, then
  `Remove(channel)` — a request made in between (an arrival during the write) goes with it (`LocalStorage.cs:229–240`);
  the arrival stays memory-only with NO time bound until the next write of that channel. Ask: remove the request only if
  its `lastRequestTime` is unchanged since the copy.
- **CORE-8c · a window write deletes older same-second rows.** `receivedTimestamp` is whole seconds and `writeMessages`
  drops every on-disk row with ts >= the written list's first ts (`LocalStorage.cs:694–695`). A window that starts
  inside a same-second burst (a push backlog) deletes the burst's older rows on its next write — including Core's own
  default reads (n = 100). Ask: drop by id, or only ts > first.

**CORE-9 (Session AB #907) · a deleted message is a TOMBSTONE that never leaves storage, and
`readLastMessages` counts it.** `Friend.deleteMessage` (`Friend.cs:949`) sets `fm.message = ""` and
writes the list back; the row stays in the `.ixi` file for good, and
`readLastMessages(friend, channel, 0, msg_count)` returns the last N STORED rows, tombstones
included. Spixi skips them at render, so "the last 50" can be five bubbles — Damir's report
2026-09-19: after a multi-select delete the chat opened with five messages and "Show older" on
EVERY open. **Worked around in the app (#907):** `SingleChatPage.loadMessages` widens its window
until it holds `messagesToShow + 1` VISIBLE rows or storage is exhausted (doubling, 8 passes).
⚠ That costs extra storage reads on exactly the chats that have tombstones in their newest rows,
and every widened read is one more CORE-8 replacement of the channel list. It also cannot reclaim
the space: a chat whose history was deleted row by row keeps every row on disk, empty.
Ask, either one: (a) remove the row on delete (and on the remote `msgDelete`), or (b) give
`readLastMessages` a "skip empty standard rows" mode so N means N renderable messages. (a) also
answers a privacy question a user would reasonably assume is already true — that deleting a
message removes its record (id, timestamps, sender) and not only its text. Inherited: the baseline
deletes and counts the same way.
⚠ **Also part of "real deletion" (Damir agreed 2026-09-20):** deleting a FILE message leaves the file
itself in Downloads and its path + size in the row. Delete the file with the message, or ask. App-side
half is possible today (the delete branch in `SingleChatPage` already special-cases own unfinished
offers); it was NOT built, so that "delete" changes meaning once, with CORE-9, not twice.
⚠ **Second consequence, not workable-around in the app:** an EMPTY `voiceCall`/`voiceCallEnd` row
is how Core stores a call nobody answered (`SingleChatPage.insertMessage` renders it as "No
answer" / "Missed call"), so a DELETED call row is indistinguishable from a missed one and
comes back on the next open. Only real deletion, or a tombstone FLAG distinct from the empty
payload, fixes that.
⚠ **Amplified by the workaround:** `SpixiLocalStorageCallbacks.processMessage` opens a `FileStream`
for every unfinished outgoing `fileHeader` on EVERY re-read and `TransferManager.prepareFileTransfer`
returns `null` on a duplicate uid without disposing it — one leaked handle per re-read, now up
to 8 per open on a tombstone-heavy chat (fix belongs in `prepareFileTransfer`).
⚠ **Re-scoped 2026-09-22 (walk AB.17, #911):** the "deleted CALL card returns as No answer" case is UNREACHABLE from Spixi's own UI — call rows are excluded from the long-press menu and from select mode by design (`isMenuableRec`, chat.html). It can only arrive from a modified counterpart client, which is CORE-10's check. Keep it in the rule ("a real delete removes the row"), drop it as a user-facing bug.

**CORE-10 (Session AB #908, a QUESTION) · `handleMsgDelete` does not check authorship.**
`CoreStreamProcessor.cs:1665` calls `friend.deleteMessage(msg_id_to_del, channel)` for whatever id
the peer names (bots verify the signature; nothing verifies that the sender WROTE the target). In a
1:1 chat the other side can therefore blank MY messages on MY device. Intended ("delete for
everyone" of the whole thread) or an oversight? It decides what a disappearing-messages feature
(#908) can honestly promise, and it belongs in `security-review-for-be-engineer.md` if unintended.
⚠ **Proposed rule + two relay questions (2026-09-20, #910 — DEFERRED by Damir to a post-testing update;
nothing here blocks the testing build).** Rule, no setting and no new UI: *you can delete your OWN
messages for everyone; a group's owner/admin can also remove messages in their group.* In
`handleMsgDelete`: look up the target; 1:1 → honour only if the target is NOT `localSender`; group →
only if the target's stored sender == the requester (resolved the way `handleMsgReaction` beside it
already does) or the requester is owner/admin; bot rooms unchanged (signature path). ★ A REFUSED delete
must still be ACKNOWLEDGED, then dropped and logged — a plain `return false` leaves it unconfirmed and
the sender's pending queue retries it for ever. The app already offers "delete for everyone" only on own
messages, so users see no change; this closes a modified client. The Telegram-style "either side clears
anything" was considered and DROPPED as not worth its complexity. **Relay, read not changed:** `msgDelete`
is `add_to_pending_messages + send_to_server`, so the SENDER'S device is a durable mailbox that retries
until confirmed (my earlier "shorter safety net" was overstated — it fails mainly if the sender's device
is wiped first). Questions: (1) how long does the push server hold an undelivered message — the policy
sentence rests on it; (2) a delete that arrives BEFORE its original (both queued offline) — it looks
self-healing because the unconfirmed delete is retried; confirm. (3) `processMessage` fires
`onMessageExpired` at 5 days and then still sends — intended?

**CORE-11 (Session AB #909) · chat history is stored UNENCRYPTED at rest.** `LocalStorage.writeMessages`
serialises every `FriendMessage` straight into `Chats/<address>/<channel>/*.ixi`; the write path carries a
literal `// TODO: encrypt written data`. Messages are end-to-end encrypted in TRANSIT and plain on DISK.
On a phone the app sandbox is the only protection; on Windows the folder is
`%USERPROFILE%\Documents\Spixi\Chats` — readable by any program running as the user, and inside the
folder OneDrive backs up by default (with version history, so a DELETED message's earlier text is
retrievable there). Inherited. **Damir, 2026-09-20: "a tough nut to crack" — logged as a CUTOFF item, not
scheduled.** Why it is hard, so nobody starts it as a small job: the key has to come from somewhere (the
wallet password is the only secret the user has, and it is itself stored in plaintext today — L8 — so
fixing this BEFORE L8 encrypts the diary and tapes the key to the cover); the app auto-unlocks at launch,
so the key must be available with no prompt; every existing install needs a one-way migration of its whole
history with a verify step and a crash-safe resume; `writeMessages` rewrites up to 1000-message files on
every flag change (read receipts), so the cipher sits on a hot path; and the backup/restore format and the
"heal" loop both read these files. Order if it is ever done: L8 → key derivation + storage → migration →
the write path. App-side there is NOTHING to build: the files are written inside Core.

**CORE-12 (Session AD #935) · group TYPING is never fanned out to the members.** `CoreStreamProcessor.sendTyping`
(`:2889`, `097341a`) builds a `StreamMessageCode.info` / `msgTyping` message addressed to `friend.walletAddress` —
for a group that is the GROUP address; on the device a non-blind group of three shows no typing pill on anyone's
screen (walk AD.14), so the host is not forwarding it to the members — the relay path is Core's and was NOT read
line by line here (verify-first before any Core patch). The app half is BUILT and waits:
`StreamProcessor.handle…` passes the typist (`group_sender_address`) and `chat.html` names them in non-blind rooms
(C21, #928). Fix is Core's: relay `msgTyping` like a chat message (rate-limited — it is sent per keystroke burst),
or drop the feature for groups and say so.

**CORE-13 (Session AE #938) · a delivery RECEIPT from a contact who is no longer a contact, for a group we have
left, throws in Core.** Reproduced by Damir on Windows Debug (VS "Exception Thrown", stack pasted): remove a
contact who shares a group → leave the group with "delete media" → the app sends the LEAVE notice to that member
and removes the record in the same call (`SContacts.removeContact`, the order Core wants) → the member's client
answers `msgReceived` for the group message ~1 s later → `CoreStreamProcessor.receiveData` resolves neither the
sender (`FriendList.getFriend` → null, the record is gone) nor the group (`GroupChat.ValidateAndGetGroup` → null,
we left) and its invalid-group branch calls `handleMsgReceived(sender_friend = null, …)` (`:823`, `097341a`) →
`PendingMessageProcessor.removeMessage(friend = null, …)` — Damir's stack shows the `friend.walletAddress` read
inside its `Find` lambda (`:341`), which runs only while `pendingRecipients` is non-empty; with an empty list the
same null `friend` throws a few lines later in `handleMsgReceived` itself (`friend.handshakeStatus` ~`:542`, or
`friend.setMessageReceived` `:606`) — so the NRE is certain, only the frame varies. Core CATCHES it in
`receiveData` (`catch` at `:1593`, the log line `Exception occured in StreamProcessor.receiveData` at `:1595`) — a
Release build continues and only the receipt is dropped; the "freeze" was the debugger's first-chance break.
INHERITED (the branch is unchanged since the fork); our leave-then-remove flow makes it deterministic. Fix is
Core's, one line, and only this one works: `if (sender_friend != null)` before the `:823` call — a null guard inside
`removeMessage` alone would NOT stop it (the later reads throw). No app change — a second removal order (remove
first, then leave) would strand the leave notice, so the flow stays as it is.

**CORE-13 sibling (Session AF #947, Damir's AE walk) · an ACCEPT from a peer whose request we already cancelled.**
Damir cancelled an outgoing contact request on desktop (the contact-details Cancel, since removed by #947) and the
Debug session broke on a `NullReferenceException` at `IXICore.Streaming.CoreStreamProcessor.receiveData` **line 1260**
(← `SPIXI.StreamProcessor.receiveData:211` ← `ProtocolMessage.parseProtocolMessage:127`). Read at `097341a`: `:1260`
is the `acceptAdd2` case, `if (friend.lastReceivedHandshakeMessageTimestamp < message.timestamp)` — `friend` is null
because the cancel ran `FriendList.removeFriend`, and nothing in that case null-checks it (the `acceptAdd` case at
`:1213` reads `friend.walletAddress` the same way). Same class as CORE-13: Core CATCHES it at `:1593` and logs
`Exception occured in StreamProcessor.receiveData` (`:1595`) — a Release build continues and only the late accept is
dropped; the "crash" is the debugger's first-chance break. INHERITED. Fix is Core's: `if (friend == null) return null;`
at the top of both accept cases (a cancelled request should ignore a late accept). The app no longer offers Cancel
from contact details (#947); the chat's waiting strip and the chats row still do, so the path stays reachable.

**APP-1 — ✅ BUILT 2026-09-22 (#912): Android `backup_rules.xml` + `data_extraction_rules.xml` exclude `Spixi/Chats`, `Spixi/MsgQueue` and the six log files; iOS sets `NSURLIsExcludedFromBackupKey` on the same two folders (uncompiled until the next iOS build; since P170 iPhone and Mac: all file names of the Android list). The wallet, `Acc`, the avatar and the preferences are still backed up — so the plaintext `walletpass` preference still travels with a Google backup until L8. Restore test on a second phone still owed.** Original row kept below for the reasoning.

**APP-1 (Session AB #909, OURS, small, not built) · exclude chat history and logs from Android system
backup.** `AndroidManifest.xml` has `android:allowBackup="true"` with no `fullBackupContent` /
`dataExtractionRules`, so Google / ADB backup takes the whole private directory: plaintext chat history
(CORE-11), `ixian.log*`, and the plaintext `walletpass` preference (L8). A backup taken before a delete
keeps the deleted text. Fix is a manifest rule + one XML file, app-side, no Core. Needs a restore test on a
second phone (a restore that brings back `wallet.ixi` without its password must land on the retry screen,
not crash).

**CORE-7b (nicety, same review) · `BotUsers` mutators serialise the WHOLE roster to disk
while holding `lock(contacts)`** (`writeContactsToFile` inside the lock, every setter).
Any UI-thread reader taking that lock (ContactDetails' roster snapshot) can block behind
one file write at the 500-contact cap. Ask: move the write outside the lock (serialise
under the lock into memory, write after).

## From the 2026-09-27 pre-launch engineering audit — Ixian-Core rows

Found in the read-only audit of 2026-09-27 (tracked with status and notes on the "Spixi Pre-Launch
Audit" page, ids in brackets). All four are **INHERITED** Core code at `097341a`; none was introduced
by the redesign. CORE-14 was **observed** by Damir in a Debug session; the other three come from reading
the code and need a test on his side before anyone acts on them.

**CORE-14 (audit C-06, OBSERVED 2026-09-27) · `RemoteEndpoint.sendData` updates its dedup sets from
several threads with no lock.** Damir's Visual Studio broke on
`System.InvalidOperationException: Operations that change non-concurrent collections must have exclusive
access … corrupted its state` at `Network/NetworkRemoteEndpoint.cs:793` (`TryCheckDuplicateMessage`).
Call stack: `CoreStreamProcessor.fetchFriendsPresence` (the `Task.Run` lambda, `:3042`) →
`StreamClientManager.sendToClient:125` → `NetworkClientManagerBase.sendToClient:999` →
`RemoteEndpoint.sendData:754 → :843` → `TryCheckDuplicateMessage:793` → `HashSet<long>.Contains`.
- `recentIds`/`recentIdsSet` (`:101-102`) and `requestedIds`/`requestedIdsSet` (`:105-106`) are a plain
  `Queue<long>` and `HashSet<long>`. `sendData` is public and has about 34 call sites (UI thread, the node
  main loop, the stream processor, the endpoint's own loops). `parseLoop` also reads and removes from
  `requestedIdsSet` on its own task (`:672`, `:681`), and removes only from the set, never the queue.
- Why it is likely, not rare: `fetchAllFriendsPresences` (`:2999`) calls `fetchFriendsPresence` once per
  contact in the same sector, and each call is its own `Task.Run` (`:3005`) that sends `getPresence2` to the
  same sector node. A batch of tasks enters `sendData` on one endpoint together.
- Effect: on this path the exception stays inside the Task (no try in the lambda), so the fetch dies and the
  app only logs an unobserved-task exception; a contact may look offline for longer. The larger risk is that
  **the corrupted set stays corrupted**: the next `sendData` on that relay (for example a chat send from the
  UI thread) can throw too, and that caller may not catch it.
- `TryCheckDuplicateMessage` exists only to log a warning (comment at `:845`), so the failure comes from
  diagnostic code.
- **Ask:** one private lock object around both helpers and the `parseLoop` access (or keep the send-side
  duplicate check in Debug builds only), and remove the id from `requestedIds` when `parseLoop` removes it
  from the set. Add a test that calls `sendData` from several threads at once. About 30 minutes.
- Same pass, smaller: `fetchAllFriendsPresences` iterates `FriendList.friends` with no lock (`:2986`), and
  one task per contact is more work than one batched loop.

**CORE-15 (audit S-01, SECURITY, a QUESTION first) · a failed decryption does not stop `receiveData`.**
`CoreStreamProcessor.receiveData`, the block after `// decrypt the message if necessary` (about `:727-755`):
when `message.decrypt(...)` returns false, only a `FriendType.Temporary` friend gets a retry and a
`return null`. For every other contact there is no return, so processing continues and
`new SpixiMessage(message.data)` parses the bytes that failed to decrypt. The "must be encrypted" guard only
fires for `encryptionType == none`, so a message that claims `spixi2`, carries a plain SpixiMessage in
`data`, and names one of the user's contacts as `sender` passes it. The chat case then returns a response
and Spixi shows the text under that contact's name. docs.ixian.io (StreamMessage envelope) says the
signature is not used for `spixi2`, so the AEAD key is the only proof of the sender. `NetworkProtocol` hands
`s2data` from any endpoint straight to `receiveData`, and `OfflinePushMessages` replays through the same
path. Upstream master has the same block.
- **Ask:** confirm with a two-node test whether a forged message shows. If it does, add `return null` (with a
  log line) after the Temporary retry for every failed decryption, and a Core unit test that feeds a `spixi2`
  message with a bad payload. The fix is one line; the test is the point.
- Treat as a **blocker** until the test says otherwise (listed in § Blockers below).

**CORE-16 (audit S-05) · an unauthenticated `StreamMessageCode.error` marks any contact offline.**
`receiveData`, `if (message.type == StreamMessageCode.error)` (about `:717`), runs before decryption or any
sender check: it removes the contact's presence entry, clears `relayNode`, and sets `online = false`. The
code already carries a TODO about spoofing. If the contact is unknown, `friend.walletAddress` throws (caught
and logged). **Ask:** accept the error only from the relay that serves that contact, and null-check `friend`.

**CORE-17 (audit S-03 root, a DECISION) · Core accepts any `tip:` reaction with no link to a transaction.**
`Friend.addReaction` accepts `tip:`, `like:`, `received:`, `seen:` and `fileReceived:` up to 32 characters
from any member. Since C6 (Session AD) the app sums the amounts in `tip:<amount>` tokens and shows
"Tipped N IXI", so a peer can display any amount without paying. The app-side fix (count only, or verify
against the user's own activity store) is ours and does not need Core. **Question for BE:** should Core
bind a received `tip:` reaction to a transaction id it can verify, or should the app treat tip amounts as
untrusted display text for good?

## Voice messages — two questions for v1.1 (added 2026-09-28, Damir: out of scope for v1.0)

Voice messages are planned for **v1.1, not v1.0**. The composer already carries a flagged, hidden mic slot
(DECISIONS #64). The older §8 proposal in `ARCHITECTURE.md` rides the **file-transfer** pipeline; that
path only works while BOTH apps are open (a direct transfer, "Keep Spixi open until the transfer
completes"), so a voice note would not reach an offline contact and would not survive the sender closing
the app. The preferred design is to send a voice note as a **message**, so it gets the relay/offline queue,
push and history that text already has. A voice note is small: 1 minute of Opus at 16–24 kbit/s is about
120–180 KB, capped at 2–3 minutes. Recording would be native in C# (no microphone access for the WebView).
Two answers are needed before any build starts:

**VN-1 · a voice message TYPE.** Can Core add a `SpixiMessageCode` for a voice note (encrypted audio bytes
+ duration + codec), handled like `chat` for storage, delivery receipts, push and the offline queue?
Or is there an existing type we should reuse? An older client should show a readable fallback ("Voice
message — update Spixi to play") rather than garbage.

**VN-2 · the SIZE limit on the offline path.** What is the largest message the push server (`ipn.ixian.io`),
the offline/pending queue and the S2 relays accept today? Avatar messages up to 500 KB already exist on the
direct path; we need to know whether ~200 KB is safe when the recipient is OFFLINE, and whether a larger
payload is chunked, rejected or silently dropped. This sets the maximum voice-note length.

Not a question, for context: large FILES stay on the direct transfer. Downloading while the app is fully
closed (especially on iOS) would need encrypted server-side file storage — a separate, later project.

---

# § Blockers — the rows a public build should not ship with

Written 2026-09-06 at the state verification. `docs/release-readiness.md` §1 said "the 13 rows
`be-cutover-brief.md` classes as blockers" and named eight of them. **That set was never
enumerated in this file.** It is enumerated here, and every row was re-checked against the tree.
The true count is **15**. `release-readiness.md` was re-synced to 15 on the same day. ⚠ **17 since 2026-09-27:** the pre-launch audit added CORE-14 (observed) and CORE-15 (pending his test); `release-readiness.md` still says 15.

⚠ Read this with `docs/security-review-for-be-engineer.md`. Some blockers are security rows and
live there in full; this table is the index, not the evidence.

| row | still a blocker? | what settles it |
|---|---|---|
| **C16** — a remote delete is never persisted | **YES** | `UIHelpers.deleteMessage` still only calls `Utils.getChatPage(friend)?.deleteMessage(...)` and `HomePage.updateChat`. `friend.deleteMessage(...)` is never called on the `msgDelete` path, so the bubble comes back on the next chat open and `metaData.lastMessage` keeps pointing at it. Field-confirmed cross-client. |
| **W11** — `requestFundsResponse` is dropped when the chat page is closed | **YES** | `StreamProcessor`, `case SpixiMessageCode.requestFundsResponse`: the whole state mutation is still inside `if (chat_page != null)`. A paid request stays "pending" for ever if the requester's conversation was not open. |
| **L6** — restore mutates state BEFORE it verifies the password | **YES** | `LaunchPage.onRestore` still removes `lockenabled`, sets `backupReminderTimestamp`, removes `walletCreatedHere` and writes `walletpass` before any `verifyWallet` call. The `Remove("waletpass")` typo is still there. A wrong password overwrites the only device-side copy of the real one. |
| **A1 / L8** — the wallet password is stored in cleartext | ~~YES~~ **NO for v1 — v1.1 (Damir #1165, H-9); legacy, a stated limit** | `Preferences.Default.Set("walletpass", pass)` on the create and restore paths. There is no `SecureStorage` anywhere in the tree. |
| **S16 residual** — a remote peer's filename is composed into a download path | **YES** | `TransferManager` composes `Path.Combine(downloadsPath, transfer.fileName)` at both the accept and the complete sites. See the S16 row: the 2026-09-06 sweep found Android AMPLIFIES it through the FileProvider. |
| **Q1-ESC** — bot-room messages have no sender identity | **YES** | Ixian-Core, frozen at `097341a`. One-word guard, plus a question about already-stored rows. |
| **N57?** — group message visibility may need a direct connection | **YES** | Ixian-Core. Repro protocol written, legs not run. |
| **CORE-1** — `kickUser` and `banUser` are EMPTY CASES | **YES** | Re-read in the sibling at `097341a`: `CoreStreamProcessor` still has `case SpixiBotActionCode.kickUser: return true;` and the same for `banUser`. The app hides the rows because they lied; do not restore them without the Core half. Two changes are needed, and the "who may send it" half is the security half. |
| **CORE-4** — `onMessageExpired` is called with a hardcoded `0` channel — ⚠ **ADDED at this verification** | **YES** | It was not on the eight `release-readiness.md` names. In a bot room with more than one channel, a failed message can never be marked failed and **cannot heal**, because `errorSending` has one writer in Core and no clearer. That is a message the user believes was sent. |
| **CORE-8** — `Friend.getMessages` REPLACES the channel list on every re-read | **YES** | A message that arrives during a load lands in the orphaned list and never reaches disk. Every chat open and every load-more triggers the read. ★ Session 5: confirmed on device (#1155) + CORE-8a / 8b / 8c (the delayed-write window, the dropped request, the same-second delete); Spixi guards them (#1160), Core closes them. |
| **the membership question** — does `Friend.addReaction` verify room membership? | **YES, and it is a QUESTION, not a fix** | Unanswerable from this checkout. If Core does not verify, one crafted reaction forges a group delivery double-check AND permanently prevents an honestly failed message from ever going red. ⚠ Do not add a membership test in the app without the answer — a wrong one silently DELETES evidence. |
| **MAJOR #8 (Android)** — a mini-app WebView can XHR-read `wallet.ixi` | **YES** | `AllowFileAccessFromFileURLs = true` for every WebView. Inherited, unchanged. |
| **MAJOR #9 (Android)** — `OnPermissionRequest` auto-grants mic and camera to every WebView | **YES** | Inherited, unchanged. ⚠ The 2026-09-06 sweep found the iOS twin was OURS and it has been fixed in that batch; the Android one is his. |
| **#234** — the resume / privacy lock shows Cancel, and Cancel unlocks | **YES** | Confirmed on device. A lock bypass on a self-custodial wallet. |
| **H-6 (NEW)** — a mini-app names a file and the app TRUNCATES it | **YES — ⚠ ADDED at this verification** | `MiniAppStorage.writeStorageData` does `File.Open(Path.Combine(appStoragePath, table), FileMode.Create)` where `table` is the free JSON field `t` from the mini-app. `t = "../../wallet.ixi"` destroys the wallet. Inherited, unfiled until now — full row in `security-review-for-be-engineer.md`. |
| **CORE-14 (NEW 2026-09-27)** — `RemoteEndpoint.sendData` corrupts its dedup sets under parallel sends | **YES — observed** | Damir hit the `InvalidOperationException` in a Debug run (presence-fetch tasks racing on one relay). A corrupted set can make later sends on that connection throw. Small Core lock fix. |
| **CORE-15 (NEW 2026-09-27)** — a failed decryption does not stop `receiveData` | **YES, pending his test** | Read at `097341a`: no `return` after a failed decrypt for a non-Temporary contact, so a forged plaintext message could show under a contact's name. Needs his two-node test first; the fix is one line. |

## Rows that were on the blocker list and are NOT any more

| row | why it comes off |
|---|---|
| **C15** — link-open confirm spoof | ✅ **FIXED** in the 2026-09-06 handover-sweep batch. The decode is gone and a fail-closed http/https allow-list guards the sink. This also closes security-review MAJOR #3, one of the gate's three "ours" rows. |
| **CH3** — delete / mark-read persistence | ⚙ **DEMOTED, not closed.** The DELETE half landed: `ixian:removehistory:` / `ixian:removecontact:` / `ixian:leavegroup:` all exist and are wired, so a deleted chat no longer resurrects. What is left — mark-read persistence and the media/downloads purge — is a visible gap, not a blocker. |
| **MAJOR #6(a)** — the iOS link handoff reached mini-app content | ✅ **FIXED** in the same batch: the handoff now requires a trusted host AND the main frame AND a real link activation, and fails closed on an unidentifiable host. |

---

# § Security rows found by the 2026-09-06 handover sweep — INHERITED, and NOT previously filed

The introduced-vs-inherited sweep ran over the whole delta from the fork point `0e85a4b8`. Rows it
found that are OURS were fixed in the same session. The rows below are **INHERITED** — they exist
at the baseline, byte for byte — so by the gate's own rule they go to the engineer untouched.

**They are written out in full in `docs/security-review-for-be-engineer.md`, in the section
"2026-09-06 handover sweep — INHERITED rows".** This is the index only.

| id | one line | where |
|---|---|---|
| **H-6** | A mini-app's free JSON `t` field reaches `Path.Combine` + `File.Open(FileMode.Create)`. Arbitrary file TRUNCATION inside the sandbox, `wallet.ixi` included. No capability gate, no prompt. | `MiniApps/MiniAppStorage.cs` · `MiniApps/MiniAppActionHandler.cs` |
| **H-7** | The mini-app install filename is the last `/`-segment of a downloaded manifest URL, unvalidated, and it is written to. Reachable from a peer's chat invite. | `MiniApps/MiniAppManager.cs` (`installFromUrl`) |
| **H-8** | The Android file picker's display name is combined into a path and written to, with no `Path.GetFileName`. The other three platforms do apply it. | `Pages/MiniApps/AppNewPage.xaml.cs` · `Platforms/Android/SFilePicker.cs` |
| **H-9** | `MAJOR #10`'s unvalidated `app.id` reaches FOUR more path sinks than the one already filed — the entry point, the icon read, the install destination and the per-app storage directory. | `MiniApps/MiniAppManager.cs` · `MiniApps/MiniAppStorage.cs` |
| **H-10** | The Android FileProvider publishes the WHOLE `files/` tree, which turns the S16 residual from "writes outside Downloads" into "hands another app a read grant". | `Platforms/Android/Resources/xml/provider_paths.xml` · `Platforms/Android/SFileOperations.cs` |
| **G/I-1** | One log line carries a peer's MESSAGE TEXT, their WALLET ADDRESS and a FILE PATH together, in a file the user shares in one tap from the dev screen. | `Meta/SpixiLocalStorageCallbacks.cs` |
| **C-12** | There is no storage partitioning on Windows or MacCatalyst. iOS was partitioned in this batch (it was ours to fix); the other two are not, and Android's gate is `DomStorageEnabled = false`. | `Platforms/Windows/*` · `Platforms/MacCatalyst/*` |
| **D24 / D25** | `NSAllowsArbitraryLoads = true` on both Apple targets, and MacCatalyst registers NO WebView handler at all — so it has neither the resource allow-list nor the http/https navigation block. | `Platforms/iOS/Info.plist` · `Platforms/MacCatalyst/Info.plist` · `MauiProgram.cs` |
| **I-1 (nuget)** | `nuget.config` adds a repo-local folder feed with no `<clear/>`, no `<packageSourceMapping>`, no lock file and no recorded hash, so any `.nupkg` dropped into `local-nuget/` shadows a public package of that id. | `nuget.config` · `local-nuget/` |

⚠ **One question gates four of these.** Whether a mini-app `file://` document and a shell
`ll_*.html` share ONE `localStorage` origin is settled on Android (they do not) and UNSETTLED on
Windows and MacCatalyst. One line in the WebView2 dev tools on an open mini-app decides it:
`localStorage.getItem('spixi.pins')`. Run it before spending effort on the storage rows.

---

# § Verification ledger — 2026-09-06

Every row in this file, and the state the TREE gives it. Anchors are named by file and method or
branch, not by a bare line number (rule #773 — a line number rots).

## Chat

| row | state | anchor |
|---|---|---|
| C1 statusEnum + kind | ✅ LANDED (Session AD, DECISIONS #928) | `SingleChatPage.insertMessage` — all four `addPaymentRequest` pushes append `kind` (`request`/`payment`) + `statusEnum` (`pending`/`completed`/`declined`) as args 16–17; `updateTransactionStatus` (4th) and `updateRequestFundsStatus` (6th) carry the enum; the shell decides by the enum and keeps the icon as the old-exe fallback (`paymentStatusFrom`). The `*SL{}` payment-title carriers are deleted |
| C2 fiat + insufficient | ✅ LANDED (Session AD, #928) | same pushes, args 18–19: `paymentFiatFor` (amount × `Node.fiatPrice`, "" until a price is known) + `paymentInsufficient` (balance < the requested AMOUNT — the fee is deliberately excluded: the native review page prices it; incoming pending unpaid requests only) |
| C3 inline Pay | ✅ LANDED #523 | `ixian:payRequest:` → `SPayments.handlePayRequest` |
| C4 calls enriched | ✅ LANDED #208 + Session AD (#928) | `addCall` pushes 9 args — the 9th `callActive` (`VoIPManager.hasSession(message.id)` on a live, undeclined voiceCall) hides the call-back link on the card. Also fixed in passing: `VoIPManager.endVoIPSession`'s "answered & not last" arm re-added a message under the call's own id, which Core refuses as a duplicate — the duration never reached the store; one in-place branch now |
| C5 reaction own-flag | ✅ LANDED #208 | `updateReactions` trailing own-keys arg |
| C6 tip token | ✅ LANDED (Session AD, #928) | both sites write `tip:<amount>` (`txForTip.amount.ToString()` — the old token was `tip:System.Byte[]`, the `Transaction.id` byte[] stringified); `updateReactions` sums the per-sender amounts into a 4th `addReactions` arg (`tipTotal`, batched and live); the pill reads `Tipped <n> IXI ×N` |
| C7 app decline + install URL | ✅ LANDED #214 · ★ S8 #1233 | ~~the OPEN half is the decline-notify variant; decline is FE-local by design~~ — ★ S8: Decline = `ixian:appDecline:<id>` → Core's existing `appRequestReject` (silent, 1:1), state in C# `SAppDeclines`, not localStorage |
| C8 arbitrary emoji | OPEN — Ixian-Core | frozen at `097341a` |
| C9 tip in bots | ✅ **LANDED #348** — changed at this verification | see the row |
| C10 fulfilled request = two cards | 🟡 VERIFY-FIRST (Session AD read, #928) | the tree ALREADY links them on the newer protocol: `StreamProcessor` (`transactionSend`) and `Node.sendTransaction` (Node.cs, `addMessageWithType(requestId, sentFunds, …)`) store the fulfilling payment UNDER THE REQUEST'S OWN id — and Core's `FriendList.addMessageWithType` REFUSES a duplicate id at an equal sequence, so on the payer side that call returns null (⚠ `friend_message.id` right after it = a possible NRE) and on the requester side the second card can only come from the LEGACY `sentFunds` code path. Damir's 2026-07-08 scenario predates this Core; reproduce on two devices at `097341a` BEFORE any build (#215): either the two-card symptom is gone, or the linkage is silently refused and the payer path throws |
| C11 group delivery ticks | ✅ LANDED #213 | F5-confirmed |
| C12 paste-to-send image | OPEN | no `attachData` / `attachClipboard` branch exists |
| C13 SelfNick | ✅ LANDED #213 | `setSelfNick` push |
| C14 link previews | ⏸ DEFERRED to a later update (Damir by interview 2026-09-23, DECISIONS #931) — the sender-composed (Signal-model) design in the row stays written; nothing built | no `linkPreview` anywhere in the C# or the shell |
| C15 link-open spoof | ✅ **LANDED 2026-09-06** — changed at this verification | see the row and security MAJOR #3 |
| C16 remote delete not persisted | ✅ RE-READ + LANDED (Session AD, #928) | The premise was FALSE: `StreamProcessor.receiveData` calls `base.receiveData` FIRST, and Core's `handleMsgDelete` → `Friend.deleteMessage` tombstones + recomputes `lastMessage` before the app's handler runs. The real gap was the LOCAL delete never refreshing the chats row → `UIHelpers.refreshChatRow(friend)` (a lone `addChat` upsert + the refresh flag), called from the remote path AND the local `deleteMessage` context action. The shells' `spixi.exdel` hint is retired (a one-shot boot sweep removes legacy keys). CORE-10 (authorship) stays open, his |
| C17 pending-contact state flag | ✅ LANDED (Session AD, #928) | `HomePage.loadContacts` pushes `addContact(addr, nick, avatar, online, unread, relation, kind)` — args 6–7 from `contactRelationFor` (contact · pending · pending-in · self · none) and `bot`/`group`/""; `ContactDetails.onLoad` pushes `setRelation` and gained `ixian:undorequest` (1:1 in RequestSent → `removeFriend` → `undoRequestResult`, pop on ok) so the pending pane's Cancel works from the directory — ★ **that verb and the pane's Cancel were REMOVED by Session AF #947** (Damir's ruling on AE.13); the relation push stays |
| C18 / C18b call delivery | ✅ CLOSED — four rows merged into two at this verification | `CallPage` owns the surface |
| C19 outgoing call bar | ✅ LANDED #270 | |
| C20 mini-app session UX | ⛔ DROPPED for v0.9.30 (Damir 2026-09-23, #931) — app INVITES keep working; session requests = a later feature | the 4-arg `addAppRequest` push is gone from `SpixiContentPage`, as the row says |
| C21 group typing attribution | ✅ LANDED app-side (Session AD, #928) — ⚠ walk AD.14 FAIL: a non-blind group shows NO typing pill; the app half is unreachable until Core fans `msgTyping` out to group members → **CORE-12** (#935) | `StreamProcessor` passes `group_sender_address` to `handleFriendIsTyping(friend, typist)` → `SingleChatPage.showTyping(typist)` → `showUserTyping(who, nick)` (nick from `friend.users`, else the contact's nickname; NEVER under `hidesParticipants`); the pill names the typist or its truncated address. ⚠ relay verify (does a typing event reach every member through the creator?) is still an on-device question |
| C22 return-to-call route | OPEN | no `callReturn` string anywhere in the tree |
| GJ1 "added to a group" message | OPEN | the `createGroup` case still only sets `shouldRefreshContacts` |

## Chats list

| row | state | anchor |
|---|---|---|
| CH1 groups filter | ✅ LANDED #208 | `addChat` arg 9 |
| CH2 request feed | ✅ LANDED #218 + #219 | `clearRequests` / `addRequest`, `ixian:acceptRequest:` / `ixian:declineRequest:` |
| CH3 delete / mark-read | ✅ LANDED (Session AD, #928) — mark-read RULED OUT | media purge: the delete modal's "Delete media & files" box rides the SAME verb as a trailing `:media` token (`ixian:removehistory:<addr>[:media]` · `removecontact:<addr>:<leave>[:media]` · `leavegroup:<addr>[:media]`); `HomePage.takeMediaFlag` strips it, `SContacts.collectReceivedMedia` LISTS completed received `fileHeader` rows inside the Downloads root (read-only, whole history) BEFORE the deletion, `purgeFiles` deletes them only AFTER it succeeded. Mark-read persistence was REMOVED by ruling (the #46 loop of 2026-08-27: no markRead verb; a read receipt the counterpart never sent) — this row's mark-read half is closed as ruled, not built |
| CH4 pin / mute / favorites | ✅ LANDED (Session AD, #928) — pin stays FE-local | favorites = an APP preference (`Spixi/Meta/SChatPrefs.cs`, the mute shape): `ixian:favchat:<addr>:on\|off` → `setFavorite` → the `setChatFavorite` echo (also pushed beside `setChatMuted` in the roster flush); `capabilities.favorites` ON. The unread TOTAL is mute-aware at all three sites through `SChatPrefs.unreadTotalForBadge()` (HomePage's flush sum inline, SingleChatPage + SettingsPage) — one predicate, `SNotificationPrefs.isChatMuted`. Pin persistence (`spixi.pins`) is unchanged: a pin is display order, not data |
| CH5 mention flag | ✅ LANDED #208 (heuristic) | the structured payload is still the end-state |
| CH6 excerpt kind | ✅ LANDED (Session AD, #928) | `getFriendMessageHelper(friend, out excerptKind)` names the kind in the branch that picks the phrase (typing · request-sent · request · request-done · payment · app-invite · file · call · call-missed · call-declined · connected · reaction · text); both `addChat` pushes carry it as the 12th arg. The shell's `excerptFromRaw` reverse-map, its 14 `*SL{}` equality carriers and the `#sl-carriers` block are DELETED; `excerptFromPush` keeps only the locale-independent GIF-URL and B4 address/URL canon |
| CH7 drafts | ✅ FE DONE #192 | the durable/cross-device store stays optional |
| CH8 reaction excerpt | ✅ LANDED (Session AD, #928) | `updateChatReaction` appends the reactor ADDRESS as a 5th arg (never under `hidesParticipants`) and falls back to the contact's nickname when `friend.users` has none; the shell renders the nick, else the middle-truncated address (the #194 nameless-sender treatment) |

## Wallet · Settings · Apps · Launch

| row | state | anchor |
|---|---|---|
| W1 raw epoch | ✅ LANDED #325 | |
| W2 · W3 · W4 | OPTIONAL since #259 | unchanged |
| W5 signSend · W6 fee query | ✅ LANDED #523 | ⚠ still gated on the #232 human money review |
| W7 share verb | ✅ CLOSED (Damir 2026-09-23, #931): BARE ADDRESS confirmed — `setAddress` hands the bare base58, the shell shares it verbatim and appends `:ixi` only for the QR | `ixian:share` on both hosts |
| W8 request from contact | ✅ LANDED #268 | |
| W9 WalletSentPage hardening | ✅ **LANDED #334** — changed at this verification | |
| W10 legacy money pages | ✅ **LANDED #640** — changed at this verification | only `WalletSentPage` remains |
| W11 `requestFundsResponse` dropped | ✅ LANDED (Session AD, #928) | `StreamProcessor.receiveData` (requestFundsResponse): the `msg.message` mutation + `requestWriteMessages(friend.walletAddress, 0)` run UNCONDITIONALLY; only `updateRequestFundsStatus` is gated on an open page; `refreshChatRow` follows either way. Nothing signed — the requester records the payer's txid/decline |
| S1 · S3 · S4 | ✅ LANDED #208 | |
| S2 backup status push | ✅ LANDED (Session AD, #928) | `BackupPage.recordBackup()` (`lastBackupTimestamp` preference, set right before the share sheet in both backups) + `pushBackupStatus(page)` → `setLastBackup(<unix secs>\|"")`, pushed at `SettingsPage.onLoad`, after each forwarded backup verb and on the warm re-present (`SpixiContentPage.onRepresentedNative`, new virtual); `HomePage.displayBackupReminder` skips the nudge inside `Config.backupReminder` of it. The `spixi.backup.last` stamp + storage event + focus/visibility fallbacks + 2 s poll are deleted from all three shells. ("dirty-since count" was not built — no signal exists for it) |
| S5 live locale | ✅ **LANDED #257** — changed at this verification | the `*SL{language-code}` boot carrier |
| S6 lock cancel push | ✅ **LANDED** — changed at this verification | |
| S7 change-password verb | ✅ **LANDED #283 / #341** — changed at this verification | |
| S8 downloads | ✅ LANDED #264 | ⚠ and the owed traversal guard LANDED too — `TransferManager.resolveDownloadPath`, used at all four open/delete sites |
| S9 developer verb | ✅ LANDED (Session AD, #928) | `SettingsPage.onNavigating` `ixian:dev` → `HomePage.InstanceOrNull()?.Navigation.PushModalAsync(new DevPage())` (the IN-STACK page presents it — an overlay-presented SettingsPage's own modal never shows, loop r1 MAJOR) ONLY when the persisted `devMode` preference is on (else a refusal log line); the `dev` capability is granted on the same preference and the hub row is offered on the cap |
| S10 contributors | OBSOLETE | static component |
| S11 Account as a peer tab | ✅ LANDED #315 + the hand-off verb (Session AD, #928) | `ixian:tab:` exists and Account parks rather than disposing. The tapped-tab hand-off is a VERB now: `ixian:landtab:<id>` (SettingsPage) → `HomePage.landOnTab` (a fixed id set: chats · wallet · apps · contacts) → the `landOnTab` push into the home document — the `spixi.landtab` localStorage handshake, its storage/focus/visibility listeners, the 15 s guard and the [LANDTAB] probe are deleted |
| S12 backup password arg | OPEN | `BackupPage.backupAccount()` takes no parameter |
| S13 open external link | ✅ **LANDED** — changed at this verification | and hardened with C15's two guards |
| S14 save without pop | ✅ LANDED #242 | |
| S15 backup as a sublevel | ✅ LANDED #243 | |
| S16 downloads sublevel | ✅ LANDED #267 | ⚠ the receive-time residual is CONFIRMED OPEN and is now known to be amplified on Android |
| A1 apps uninstall | ✅ LANDED #216 | |
| A2 discover | RESOLVED — decision | |
| A3 verified flag | ⛔ NOT BUILDABLE — verified at source (Session AD, #928) | there is NO signature or publisher-trust check anywhere in `MiniAppManager`/`MiniApp` — a "verified" flag would be a value with no verifier behind it (the #772 class: a claim the code does not enforce). Needs a trust model (a signed manifest or a publisher allow-list) first — a decision row, not a verb |
| A4 fetch failure push | ✅ LANDED (Session AD, #928) | `MiniAppManager.fetchWithReason` returns `(app, FetchFailure)` (Url · Http · Size · Timeout · Invalid · Error; `HttpClient.Timeout` = 15 s, `TaskCanceledException` → Timeout); `AppNewPage.fetchAppCoreWithReason` threads it; both hosts push `showUrlError(reason)` (the arg appended — an older shell ignores it); the shell maps timeout/http/size to their own copy and its grace timer (20 s) outlasts the timeout |
| A5b installed casing | ✅ ALREADY FIXED (#840; comments were stale — corrected Session AD) | the push normalises the casing; the row had outlived its fix |
| L1 create-failure release | ✅ **LANDED #334** — changed at this verification | |
| L2 password parse | OPEN | branch SELECTION hardened at #399; the PARSES are deliberately unchanged. Pairs with security MAJOR #8 |
| L3 onboarding tail backup | ⛔ **MOOT (N76)** — changed at this verification | the page is deleted |
| L4 welcome i18n | ✅ **LANDED #257** — changed at this verification | |
| L5 blank error dialog | ✅ **LANDED #334** — changed at this verification | |
| L6 restore destroys before verify | **OPEN — BLOCKER** | confirmed at source |
| L7 wrong filename shown | ✅ **LANDED #334** — changed at this verification | |
| L8 cleartext wallet password | **OPEN — BLOCKER** | no `SecureStorage` in the tree |

## Chat info · Contacts · App details

| row | state | anchor |
|---|---|---|
| CI1 group roster | ✅ FE DONE; the two optional halves are OPEN | `addContact` on `SingleChatPage` now carries `role` and `relation`; a numeric member count and the admin SEMANTICS of `role` are still owed |
| CI2 activity enum | ✅ LANDED (Session AD, #928) | `ContactDetails.loadTransactions` pushes `addPaymentActivity(txid, type, time, amount, confirmed, direction)` — `confirmed` is the wallet tab's four-state string (`true` · `false` · `unknown` · `error`), `direction` = `in`\|`out`, both appended LAST; the received amount is the NET (`HomePage.calculateReceivedAmount`), as the wallet tab shows it |
| CI3 1:1 mute | ✅ **LANDED (NOTIF-2)** — changed at this verification | |
| CI4 bot destructive | ✅ BUILT (Batch A: "Leave group" on the bot info pane, `chat-info.js` `kind === 'bot'` = leave notice + local removal) — Damir confirmed 2026-09-23 that is the intended meaning (#931); the row was stale (#660) | |
| CI5 hero polish | ✅ **LANDED** — changed at this verification | it was always an FE row |
| CI6 shared media feed | ✅ FE + C# BUILT (session 1, #1106/#1110) — 🟡 the new push/verbs need BE approval (row SESSION1-API below) | `setSharedItems` / `ixian:sharedItems` / `ixian:sharedOpen` on ContactDetails (`Utils/SharedItems.cs`) |
| CI7 group rename / bot info | ⚙ PARTIAL | the pane landed at #248; rename and re-avatar need a protocol message |
| CO1 roster flags | ✅ LANDED with C17 (Session AD, #928) | args 6–7 = relation + kind |
| CO2 group create host | ✅ **LANDED #265** — changed at this verification | `ixian:creategroup:` |
| CO3 add-contact failure push | ✅ LANDED (Session AD, #928) | `ContactNewPage` pushes `onRequestResult("0", <localized reason>)` before each of its three refusals (invalid · self · exists); the shell un-latches Send on it, the 6 s timer stays as the old-exe belt |
| CO4 checkAddress correlation | ✅ LANDED (Session AD, #928) | `onValidAddress(address)` echoes the checked address; `contacts-page.js addValidAddress(checked)` resolves only the matching pending check |
| CO5 dual-nick | ⛔ CORE (re-filed Session AD) | `Friend` exposes no public getter for the wire nick under a user-set override (`_nick` is private in Ixian-Core) — the app cannot push what it cannot read. His, not ours |

## Cross-cutting

| row | state |
|---|---|
| D1 resizable pane · X1 data-URI avatars · N2 call UI · PA1 payment auth | ✅ LANDED, unchanged |
| §5 canonical filenames | ⚙ **MOSTLY LANDED** — changed at this verification. `index.html` and `intro.html` are the last legacy names; `setRoute` was never built |
| Track C retire `SetLockPage` | ✅ **LANDED** — changed at this verification |
| N1 chat-open flash | ✅ **LANDED (#222 · #800)** — changed at this verification |
| N3 pushed-page flash | ✅ **LANDED (#222 · #224 · #225)** — recovered from truncation and closed at this verification |
| A8 media flag · reveal verb | OPEN — `addFile` carries no media flag; no `revealfile` verb |
| #82 remote media posture | ✅ DECIDED — KEEP AS IS (Damir 2026-09-23, #931): the three-host allow-list (Tenor · Giphy · apps.spixi.io), auto-load ON by default, the Account → Privacy toggle; the policy states it (#914). The 2026-09-06 sweep's two FE fixes (host widening, no writer) stand |
| i18n-C# hardcoded English | ✅ LANDED (Session AD, #928) — both strings read `SpixiLocalization._SL(...)` keys present in all 13 `lang/*.txt` (`HomePage` "No recipient selected"/"OK" · `LockPage` "Cancel") |
| SPLASH-ART | ⚙ **MOSTLY LANDED** — changed at this verification |
| PV1 privacy toggles | ⚙ **PARTIAL** — changed at this verification |
| NT1 notification grouping | ⚙ **PARTIAL (a) landed** — changed at this verification |
| Q1-ESC · N57? | OPEN — Ixian-Core, both BLOCKERS |
| FC1 `fileCancel` | OPEN — the code comment at `TransferManager` says so |
| AV1 avatar history · AND-15-BE payload typing | OPEN — dials, not defects |
| RC1 cancel family | OPEN — `SpixiMessage` at `097341a` has no withdraw code |
| N-BADGE · N-LOCALTAP | OPEN — both correctly filed as "cannot be fixed in the app" |
| CORE-1 … CORE-17 · APP-1 · CORE-7b · the membership question | OPEN — CORE-14…17 added 2026-09-27 from the pre-launch audit (CORE-14 observed in Debug: `sendData` dedup-set race; CORE-15 decrypt fall-through, a blocker pending his test; CORE-16 error-message spoof; CORE-17 tip reactions have no transaction link). CORE-13 (a receipt for a removed contact + left group NREs in `receiveData`, caught and logged; the Debug "freeze", #938) added 2026-09-23. CORE-12 (group typing fan-out, #935) added 2026-09-23. Ixian-Core is frozen at `097341a`. CORE-9 (tombstoned deletes, #907) added 2026-09-19 with an app-side workaround. CORE-1 re-read and confirmed: `kickUser` and `banUser` are still `return true;` |

**Coverage: 116 of 116 rows checked against the tree** — 106 table and bullet rows, plus the ten
prose rows (`PA1`, `CORE-1`…`CORE-8`, `CORE-7b`, and the membership question). `release-readiness.md`
§7 says "~119"; the exact figure is 116, and `id C18` accounted for two of the difference because it
appeared four times.

**26 rows changed state at this verification. Two came off the blocker list; two went on.**

⚠ **What this ledger does NOT do.** It does not re-derive the ASK in each open row. It answers one
question per row — *is the code this row describes still what the tree does* — and where the answer
is no, it says what the tree does instead. An open row's ask is as its author wrote it.

## Session 1 additions (2026-10-01, DECISIONS #1101–#1111)

| Row | Ask | Why | State |
|---|---|---|---|
| SESSION1-API | **Approve the new bridge surface** (frozen protocol, CLAUDE.md): pushes `jumpToMessage(id)` (chat) (`updateTicks` REMOVED with the implied read, #1163 / #1164), `setSharedItems(json)` (contact details), `setDownloadSenders(json)` (settings); verbs `ixian:sharedItems`, `ixian:sharedOpen:<hexId>:<n>`, `ixian:showDownloadInChat:<encoded name>`; trailing args on `setOnlineStatus` / `showIndicator` (last seen) and `addFile` (Downloads size). Every one is additive — an older shell ignores a push it lacks and a trailing arg. Security: `docs/security-handover-gate.md` § Session 1. | release waits for the answer (DoD T1 B-25) | 🟡 ASK |
| R3-N4 | **No "failed" signal for a SENT file** (session 4 #46 R3-N4): once a file transfer is sent, a later failure on the peer side never reaches the sender, so the tile keeps its last tick. Needs a Core signal → **v1.1** by the scope rule (#1137; Damir #1165). | v1.1 | 🟡 ASK |
| SESSION5B-API | **Approve the session-5b bridge surface** (#1166): verbs `ixian:viewImage:<hex msg id>` (chat; C# looks the message up in the shown channel, image + local only) · `ixian:sharedView` / `ixian:sharedDeleteLocal` / `ixian:sharedShowInDownloads` `:<hex id>:<n>` (chat info; C# resolves its OWN scan token — never a WebView path; delete = a RECEIVED download inside the Downloads root only, a sent original never); pushes `viewerImage(token, data:image/jpeg|"")` · `setAvatarFor(address, data URI)` · `addChats(json)` / `addContacts(json)` (one batched flush, allowlisted inner calls) · `highlightDownload(name)`; appended args `setSharedItems` 9th `received`, `addChat` 14th typing marker, `messagesDone(show_more)`; `addMessages(…, "prepend")` is now sent. The viewer decode of a contact's image in the app process (bounded, sniffed, 20 MB source cap, ≤ 1.2 MB JPEG out, one at a time) widens the G-6b exposure. Security: gate "Session 5b". | release waits for the answer (DoD T1 B-28) | 🟡 ASK |
| PRESENCE-OFFLINE | **An explicit "going offline" announce** on a clean close and when the app goes to the background, so the network drops the presence at once (today the contact stays in the PresenceList until the 300 s `clientPresenceExpiration` + cleanup). The app now shows "online" only for a sighting ≤ 150 s old (#1103, display only) — the announce would make it exact. A shorter keepalive (`clientKeepAliveInterval` 100 s) is the Core engineer's call (battery + network cost for every user). Cross-ref: `security-review-for-be-engineer.md` TRUST-SIGNAL (F4). | F4 trust signal; DoD I-16 (v1.1) | 🟡 ASK (v1.1) |
| FIAT-FEED | **Update `https://resources.ixian.io/ixiprice.txt` from NonKYC** on a timer, SAME format `{"ixicash":{"usd":"<n>"}}`, value = the bid/ask MIDPOINT of `GET https://api.nonkyc.io/api/v2/ticker/IXI_USDT` (USDT ≈ USD). Read 2026-10-01: the file 0.00001797 vs NonKYC last 0.0000121299 (bid 0.0000126187 / ask 0.0000126821, ~$37/day volume) — the file is stale since CoinGecko stopped. No app change: every installed app reads this file (`Config.priceServiceUrl`, `Node.updateIxiPrice`; the same URL at `0e85a4b8`), and no new host learns the users' IPs. | the wallet shows a wrong fiat value today (#1108) | 🟡 ASK (server) — DoD T1 B-26 |

